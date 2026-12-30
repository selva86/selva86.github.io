---
title: "Multivariate Measurement and Missing Data Lesson 4: Structural Equation Modeling (SEM)"
slug: "Fitting-a-Model-of-How-Things-Relate"
post_type: "LESSON"
curriculum_id: "4.150.4"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "13"
description: "Build a structural equation model in base R, interpret SRMR, RMSEA, and CFI, and prove why a reversed causal chain yields identical covariance fit."
catalog_blurb: "Separate measurement from paths, check fit, and test reversed models."
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "4"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "Does-Your-Scale-Measure-Anything.html"
course_next: "Item-Response-Theory-and-the-Difficulty-of-a-Question.html"
---

=== step === cover
## Structural Equation Modeling (SEM)

<img src="www/lesson-scenes/Fitting-a-Model-of-How-Things-Relate.webp" alt="A level balance scale holding a glowing park street lamp on the left pan and a wooden park bench beside an emerald bush on the right pan" class="lesson-scene-img">

Parks director Nadia studies 300 neighborhood parks where extra lamps go hand in hand with busy evenings. She thinks lamps raise hidden perceived safety, drawing more visitors after dusk.

Because safety cannot be weighed on a scale, she collects three short survey ratings alongside lamp counts and evening visitor logs. She fits a path model from lamps to safety to visits, and the fit looks nearly perfect.

Then a city planner flips every arrow backward, claiming busy evening parks feel safer and earn more lamps, and gets the exact same fit scores down to the last decimal.

If both opposite stories fit the park data equally well, what does a structural equation model actually measure and prove?

=== step === concept
## Meet the Park Data

Nadia measures five columns across 300 parks: `lamps` (street lamps per acre), three survey ratings (`calm` walking alone, `dusk` comfort, and `family` confidence after sunset), and `visits` (evening visitors per acre).

Before comparing those columns, we pass the table through `scale()`. That centers each column at 0 and divides by its standard deviation, putting every variable on one shared unit-variance ruler so `cov(scale(parks))` equals the correlation matrix.

```r
# Simulate 300 parks and inspect the standardized covariance matrix S
set.seed(12)
n <- 300
lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))  # sd keeps variance at 1
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
parks <- data.frame(lamps, calm, dusk, family, visits)
S <- cov(scale(parks))
round(S, 3)
#>        lamps  calm  dusk family visits
#> lamps  1.000 0.580 0.462  0.459  0.651
#> calm   0.580 1.000 0.676  0.606  0.666
#> dusk   0.462 0.676 1.000  0.584  0.583
#> family 0.459 0.606 0.584  1.000  0.550
#> visits 0.651 0.666 0.583  0.550  1.000
```

Read the diagonal first: every `1.000` confirms all five variables share variance 1. Off the diagonal, `lamps` and `visits` correlate at `0.651`, while the three survey ratings move tightly together between `0.584` and `0.676`.

In real park work, `safety_true` stays hidden. Nadia only sees the five observed columns summarized inside `S`.

=== step === concept
## Why One Noisy Rating Misleads lm()

As a quick first try, Nadia plugs just one survey rating, `calm`, into ordinary `lm()`. Because `calm` contains survey noise, it is an imperfect stand-in for hidden safety.

Let us compare that noisy regression against an oracle fit that peeks at the hidden `safety_true` column we simulated.

```r
# Compare regression using noisy calm vs true hidden safety
set.seed(12)
n <- 300
lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
parks_z <- as.data.frame(scale(data.frame(lamps, calm, visits)))
round(coef(lm(visits ~ lamps + calm, data = parks_z)), 3)
#> (Intercept)       lamps        calm 
#>       0.000       0.399       0.435
round(coef(lm(scale(visits) ~ scale(lamps) + scale(safety_true))), 3)
#>        (Intercept)       scale(lamps) scale(safety_true) 
#>              0.000              0.316              0.520
```

With noisy `calm`, the safety slope drops from `0.520` down to `0.435`, and the `lamps` slope jumps from `0.316` up to `0.399`. Measurement error pulls the rating slope toward zero and spills credit onto `lamps`, exactly the reliability trap from Lesson 3.

=== step === quiz
## Check: Spot the Measurement Bias

Suppose Nadia adds extra random survey noise to `calm` and re-runs `lm(visits ~ lamps + calm)` on the standardized columns.

::predict {"correct":2, "gate":true, "code":"coef(lm(visits ~ lamps + calm_noisier, data = parks_z))", "ok":"Right. Extra random noise lowers reliability, so calm drops further toward zero and lamps absorbs even more of the shared link with visits.", "no":"Think about what happens when a predictor becomes noisier: its own slope shrinks toward zero, leaving more unexplained link for correlated lamps to pick up."}
- The calm slope rises and the lamps slope falls
- The calm slope shrinks further and the lamps slope rises
- Both slopes stay unchanged because extra noise averages out
::hint Noisy predictors suffer attenuation bias, meaning their regression slope shrinks toward zero.
::hint When safety is under-counted by calm, lamps sits in the same model and picks up part of that leftover link.

=== step === concept
## Check One Shared Factor First

Before tying ratings to lamps and visits, Nadia checks whether `calm`, `dusk`, and `family` really track one common factor. That uses `factanal()` from Lesson 2.

```r
# Verify the three safety ratings share one latent factor
set.seed(12)
n <- 300
lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
fa <- factanal(data.frame(calm, dusk, family), factors = 1)
round(as.numeric(fa$loadings), 3)
#> [1] 0.838 0.807 0.724
round(fa$uniquenesses, 3)
#>   calm   dusk family 
#>  0.298  0.349  0.476
```

All three loadings are strong (`0.838`, `0.807`, `0.724`), showing one shared `safety` signal behind the survey. Yet each rating still carries 30% to 48% item-specific noise (`uniquenesses`), so averaging or picking just one still blurs the truth.

=== step === concept
## Two Halves of One Model

Instead of running a noisy regression separately from a factor check, Nadia combines both inside one **structural equation model (SEM)**.

- **Measurement part:** hidden `safety` (drawn as an oval) drives the three observed ratings (`calm`, `dusk`, `family`) through loadings `l1`, `l2`, `l3`, while error variances `e1`, `e2`, `e3` absorb each rating's leftover noise.
- **Structural part:** directed arrows link `lamps` to `safety` (`a`), `safety` to `visits` (`b`), and optionally `lamps` straight to `visits` (`c`).

<img src="www/lesson-diagrams/Fitting-a-Model-of-How-Things-Relate/sem-anatomy.svg" alt="Two-zone diagram showing the structural part linking lamps, hidden safety, and visits with paths a, b, and c above the measurement part linking safety to calm, dusk, and family with loadings l1, l2, l3 and errors e1, e2, e3" class="lesson-diagram">

That split lets the model filter out survey noise *at the same time* it estimates the direct path (`c`) and the indirect chain (`a` then `b`).

=== step === quiz
## Check: Measurement vs Structural

Match each piece of Nadia's park model to its exact role in the diagram.

::match {"gate":true, "prompt":"Match each model piece to its role.", "pairs":[["Arrow from safety to calm","Measurement loading"],["Arrow from lamps to safety","Structural path a"],["Arrow straight from lamps to visits","Direct path c"],["Chain from lamps to safety to visits","Indirect effect"]],"ok":"Spot on. Loadings connect the hidden oval to its noisy ratings, while paths a, b, and c connect constructs across the structural part.","no":"Look back at the two zones: arrows pointing from the hidden oval down to survey ratings belong to measurement, and arrows linking lamps, safety, and visits belong to structure."}
::hint Measurement pieces live inside the dashed green box below the oval.
::hint Direct path c bypasses safety; the indirect chain passes through safety.

=== step === concept
## Counting What the Matrix Gives Us

An SEM works by predicting the covariance matrix `S`. First, count the unique numbers `S` gives us: a `2 x 2` matrix has 3 (two variances and one covariance), and a `3 x 3` has 6.

Our `5 x 5` matrix `S` has `5 * 6 / 2 = 15` unique numbers (5 diagonal variances plus 10 pairs).

Next, count the unknowns (**free parameters**, `q`) in Nadia's model:

- 3 factor loadings (`l1`, `l2`, `l3`)
- 3 rating error variances (`e1`, `e2`, `e3`)
- 3 structural paths (`a`, `b`, `c`)
- 2 variances: `lamps` variance and leftover `visits` error variance

Hidden `safety` has no tape measure, and `lamps` leaves unexplained variation in `safety`, so we fix its leftover residual variance to `1` to set its ruler. That leaves `q = 11` unknowns and **degrees of freedom** `df = 15 - 11 = 4`. Those 4 spare numbers are what let us test whether the model actually matches `S`.

=== step === quiz
## Check: Count Degrees of Freedom

Suppose Nadia deletes the direct arrow `c` (forcing `c = 0`), leaving only `10` free parameters to match the `15` unique numbers in `S`. What is the new `df`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. Removing one free parameter frees up one more spare comparison against S, so df rises from 4 to 5.", "no":"Degrees of freedom equal unique cells in S (15) minus free parameters (now 10)."}
- df = 3
- df = 4
- df = 5
- df = 10
::hint Start from the 15 unique entries of a 5 x 5 symmetric matrix.
::hint Fewer unknowns always mean more spare checks, so df moves up by 1.

=== step === concept
## Turning Paths Into a Predicted Matrix

Those `df = 4` spare numbers let us compare the 5 x 5 **model-implied covariance matrix** (`Sigma`) produced by our 11 parameters against observed `S`. Keep the same five-variable column order throughout: `1 = lamps`, `2:4 = calm, dusk, family`, and `5 = visits`.

To predict covariance between two variables in a path diagram, multiply along each arrow and add separate routes. With toy values `a = 0.5`, `b = 0.6`, and `c = 0.2` (unit variances), `lamps` to `visits` via `safety` gives `0.5 * 0.6 = 0.30`, plus direct `0.20` gives `0.50`.

In the real SEM, we fix `safety`'s *residual* variance (not its total variance) to `1`, so total variance rises to `Var(safety) = vs = a^2 * vx + 1`. Writing `Sig` for `Sigma`, `c_dir` for the direct path `c` (avoiding R's `c()`), and `vy` for leftover `visits` error variance, three plain rules build the rest of the matrix:

- `c_xs = a * vx`: covariance between `lamps` and `safety` (arrow `a` scaled by `lamps` variance `vx`).
- `c_sy = b * vs + c_dir * c_xs`: covariance between `safety` and `visits`, combining the direct effect of `safety` (`b * vs`) with the `lamps` common-cause route (`c_dir * c_xs`).
- `Sig[5, 5] = b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy`: total `visits` variance, where the `2 * b * c_dir * c_xs` cross-term accounts for `lamps` and `safety` co-varying rather than moving independently.

The remaining cells follow the same multiplication rule (for example, `Sig[1, 1] = vx` and `Sig[1, 5] = b * c_xs + c_dir * vx`), which we code next using loading vector `l` and error-variance vector `e`.

=== step === concept
## Writing build_sigma() in Base R

We pack all 11 free parameters into one vector `th` for `optim()`:

- `1 = a`, `2 = b`, `3 = c` (structural paths)
- `4:6 = loadings l` (`calm`, `dusk`, `family`)
- `7:9 = log error variances` (`e1`, `e2`, `e3`)
- `10 = log vx` (`lamps` variance) and `11 = log vy` (leftover `visits` error variance)

Setting `fix_c = TRUE` locks `c = 0` for full mediation (where `lamps` reach `visits` only through `safety`) and shifts slots `4:11` down to `3:10`. Starting vector `init_p` wraps each variance in `log()` to pair with `exp()` inside `build_sigma()`, keeping variances strictly positive while `optim()` searches all real numbers.

Inside the matrix, `outer(l, l)` builds the 3 x 3 table of loading pairs and `diag(e)` drops the three rating error variances on its diagonal.

```r
# Build the 5 x 5 model-implied covariance matrix Sigma from parameters th
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]
  b <- th[2]
  if (fix_c) {
    c_dir <- 0
    l <- th[3:5]
    e <- exp(th[6:8])
    vx <- exp(th[9])
    vy <- exp(th[10])
  } else {
    c_dir <- th[3]
    l <- th[4:6]
    e <- exp(th[7:9])
    vx <- exp(th[10])
    vy <- exp(th[11])
  }
  vs <- a^2 * vx + 1
  c_xs <- a * vx
  c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5)
  Sig[1, 1] <- vx
  Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs
  Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx
  Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy
  Sig
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
round(build_sigma(init_p)[1, ], 3)
#> [1] 1.00 0.48 0.48 0.48 0.55
```

Row 1 gives our rough starting sanity check: `lamps` variance is `1.00`, its predicted link with each rating is `0.6 * 0.8 = 0.48`, and its predicted link with `visits` is `0.6 * 0.5 + 0.25 = 0.55`. Next we score how close `Sigma` sits to `S`.

=== step === concept
## Measuring the Gap Between Two Matrices

Start with a `2 x 2` example (`p = 2`) where `S = diag(c(1, 1))` (call this `2 x 2` identity matrix `I2`). Matching `Sigma = I2` gives `0`.

Doubling the diagonal to `Sigma = 2 * I2` raises its spread to `4`, giving `log(4) + (0.5 + 0.5) - log(1) - 2 = 0.386`.

SEM minimizes that **maximum likelihood discrepancy** (`F_ML`) between observed `S` and predicted `Sigma`:

`log(det(Sigma)) + trace(S %*% inverse(Sigma)) - log(det(S)) - p`

Here `det` measures overall matrix spread (for a diagonal matrix like `2 * I2`, simply the diagonal product `2 * 2 = 4`; off-diagonal correlations shrink it), `trace` sums the diagonal (`sum(diag(...))`), and `p` counts variables (`2` here, `5` in the park data).

Base R computes it with `determinant(..., logarithm = TRUE)` (`$modulus` and `$sign`), `solve()` for the inverse, and `%*%` for matrix multiplication.

```r
# Score matrix mismatch using the ML discrepancy F_ML on a 2 x 2 toy example
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE)
  if (d_sig$sign <= 0) return(1e6)
  d_s <- determinant(S, logarithm = TRUE)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(d_s$modulus) - ncol(S)
}
I2 <- diag(c(1, 1))
c(same = round(f_ml(I2, I2), 3), doubled = round(f_ml(2 * I2, I2), 3))
#>    same doubled 
#>   0.000   0.386
```

`F_ML` hits `0` at an exact match and climbs above `0` as `Sigma` drifts. Returning `1e6` when `$sign <= 0` blocks negative-variance guesses.

=== step === quiz
## Check: Zero Discrepancy

Given our 5 x 5 observed park matrix `S`, what does `f_ml(S, S)` return?

::predict {"correct":1, "gate":true, "code":"round(f_ml(S, S), 3)", "ok":"Exactly right. S times its inverse equals the 5 x 5 identity matrix, whose trace is 5, so both log terms cancel and 5 - 5 leaves 0.", "no":"Plug Sig = S into the formula: the two log(det) terms cancel and sum(diag(I)) equals p (5), which subtracts p (5)."}
- 0
- 1
- 5
::hint When Sigma equals S, S %*% solve(Sigma) simplifies to the identity matrix with 1s on the diagonal.
::hint Subtracting ncol(S) removes that diagonal sum of 1s.

=== step === concept
## Fitting the Park SEM in Base R

Now `optim(..., method = "BFGS")` fits our **partial mediation** model (keeping direct arrow `c` alongside the path through `safety`) by shrinking `f_ml(build_sigma(th), S)`.

Because `safety` has variance `a^2 * vx + 1`, apply `standardized slope = raw slope * sd(predictor) / sd(outcome)` to put every estimate on a unit-SD scale.

```r
# Fit the partial-mediation SEM and print standardized estimates
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE)
  if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))

# --- Fit and standardize ---
opt_fwd <- optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")
Sig_fwd <- build_sigma(opt_fwd$par)
tp <- opt_fwd$par
a_raw <- tp[1]
b_raw <- tp[2]
c_raw <- tp[3]
l_raw <- tp[4:6]
vx <- exp(tp[10])
sd_x <- sqrt(vx)
sd_s <- sqrt(a_raw^2 * vx + 1)
sd_y <- sqrt(Sig_fwd[5, 5])
sd_calm <- sqrt(Sig_fwd[2, 2])
sd_dusk <- sqrt(Sig_fwd[3, 3])
sd_family <- sqrt(Sig_fwd[4, 4])
round(c(
  calm = l_raw[1] * sd_s / sd_calm,
  dusk = l_raw[2] * sd_s / sd_dusk,
  family = l_raw[3] * sd_s / sd_family
), 3)
#>   calm   dusk family 
#>  0.868  0.778  0.717
round(c(
  a = a_raw * sd_x / sd_s,
  b = b_raw * sd_s / sd_y,
  c = c_raw * sd_x / sd_y,
  max_resid = max(abs(S - Sig_fwd)),
  f_ml = opt_fwd$value
), 4)
#>         a         b         c max_resid      f_ml 
#>    0.6425    0.5863    0.2742    0.0384    0.0158
```

Loadings hit `0.868`, `0.778`, and `0.717`. With survey noise separated, `lamps -> safety` (`a = 0.6425`) recovers simulated `0.65` (a 1-SD lamp rise predicts a `0.6425`-SD safety rise), while `b = 0.586` beats naive `calm` (`0.435`).

Direct `c = 0.274` drops below naive `lamps` (`0.399`). Across 15 cells, `max_resid` is `0.038` and `f_ml = 0.0158` sits near `0`, showing `Sigma` hugs `S` tightly.

=== step === concept
## Direct, Indirect, and Total Effects

With the standardized paths in hand, Nadia can split the `0.651` correlation between `lamps` and `visits` into two pieces:

- **Indirect effect** (`a * b`): `0.6425 * 0.5863 = 0.377` (about **58%** of the total link flows through perceived safety).
- **Direct effect** (`c`): `0.274` (about **42%** links lamps and visits straight across, such as better footing and visibility).
- **Total effect** (`a * b + c`): `0.377 + 0.274 = 0.651`, matching `S[1, 5]` (`lamps`-`visits`) exactly.

(Quick rounding check: R uses round-half-to-even, so `0.6425` rounds to `0.642`, and exact `0.64249` does too; multiplying 3-decimal `0.642 * 0.586` gives `0.376`, while unrounded `0.6425 * 0.5863` rounds up to `0.377`.)

=== step === quiz
## Check: Compute the Indirect Effect

Suppose another city finds standardized paths `a = 0.50` (lamps to safety) and `b = 0.60` (safety to visits). Slide to the **indirect effect** flowing through safety.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.55, "answer":0.30, "tol":0.02, "label":"Indirect effect (a times b):", "unit":"", "ok":"Yes. Multiply along the chain: 0.50 times 0.60 equals 0.30 standardized units of indirect link through safety.", "no":"For a chain of two arrows, multiply the two path weights (a times b) rather than adding them."}
::hint Indirect effects multiply along consecutive arrows: a times b.
::hint Half of 0.60 is 0.30.

=== step === tryit
## Practice: Fit the Full-Mediation Model

What if Nadia removes the direct arrow `c` so lamps can reach visits *only* through safety? Notice that `init_f` drops the starting guess for `c`, leaving `10` free parameters (slots `1` to `10`).

Complete the two blanks below: lock the direct arrow at zero using `build_sigma()`'s flag, and subtract the full-mediation lamps-visits prediction from observed `S`.

```r
# Fit full mediation (c = 0) and inspect the lamps-visits residual gap
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE)
  if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_f <- c(0.6, 0.5, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))

opt_full <- optim(init_f, function(th) f_ml(build_sigma(th, ____), S), method = "BFGS")
Sig_full <- build_sigma(opt_full$par, fix_c = TRUE)
gap <- ____
round(gap, 3)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:S|init_f|Sig_full|opt_full)(?:[ \\t]*\\x5B[^\\n#]*\\x5D|[ \\t]*\\$[^\\s<#=\\n]+)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(S|f_ml|build_sigma|init_f|opt_full|Sig_full|gap)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:opt_full[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\binit_f\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*init_f[ \\t]*(?:<-|=)(?![=])|Sig_full[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bopt_full\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*opt_full[ \\t]*(?:<-|=)(?![=])|gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bSig_full\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*Sig_full[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*opt_full[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optim\\s*[(]\\s*(?:par\\s*=\\s*)?init_f\\s*,\\s*(?:fn\\s*=\\s*)?(?:function|\\x5C)\\s*[(]\\s*([A-Za-z.][\\w.]*)\\s*[)]\\s*(?:[{]\\s*f_ml\\s*[(]\\s*(?:Sig\\s*=\\s*)?build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?\\2\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:TRUE|T)|fix_c\\s*=\\s*(?:TRUE|T)\\s*,\\s*(?:th\\s*=\\s*)?\\2)\\s*[)]\\s*,\\s*(?:S\\s*=\\s*)?S\\s*[)]\\s*[}]|f_ml\\s*[(]\\s*(?:Sig\\s*=\\s*)?build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?\\2\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:TRUE|T)|fix_c\\s*=\\s*(?:TRUE|T)\\s*,\\s*(?:th\\s*=\\s*)?\\2)\\s*[)]\\s*,\\s*(?:S\\s*=\\s*)?S\\s*[)])(?:\\s*,\\s*(?:method\\s*=\\s*(?:\"BFGS\"|\\x27BFGS\\x27|\"Nelder-Mead\"|\\x27Nelder-Mead\\x27|\"L-BFGS-B\"|\\x27L-BFGS-B\\x27)(?:\\s*,\\s*control\\s*=\\s*list\\s*[(](?:(?!\\bmethod\\s*=)[^)])*[)])?|control\\s*=\\s*list\\s*[(](?:(?!\\bmethod\\s*=)[^)])*[)](?:\\s*,\\s*method\\s*=\\s*(?:\"BFGS\"|\\x27BFGS\\x27|\"Nelder-Mead\"|\\x27Nelder-Mead\\x27|\"L-BFGS-B\"|\\x27L-BFGS-B\\x27))?))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*Sig_full[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?opt_full\\$par\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:TRUE|T)|fix_c\\s*=\\s*(?:TRUE|T)\\s*,\\s*(?:th\\s*=\\s*)?opt_full\\$par)\\s*[)])\\s*[)]|(?:build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?opt_full\\$par\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:TRUE|T)|fix_c\\s*=\\s*(?:TRUE|T)\\s*,\\s*(?:th\\s*=\\s*)?opt_full\\$par)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:S\\x5B\\s*1L?\\s*,\\s*5L?\\s*\\x5D\\s*-\\s*Sig_full\\x5B\\s*(?:1L?\\s*,\\s*5L?|5L?\\s*,\\s*1L?)\\s*\\x5D|S\\x5B\\s*5L?\\s*,\\s*1L?\\s*\\x5D\\s*-\\s*Sig_full\\x5B\\s*(?:5L?\\s*,\\s*1L?|1L?\\s*,\\s*5L?)\\s*\\x5D))\\s*[)]|(?:(?:S\\x5B\\s*1L?\\s*,\\s*5L?\\s*\\x5D\\s*-\\s*Sig_full\\x5B\\s*(?:1L?\\s*,\\s*5L?|5L?\\s*,\\s*1L?)\\s*\\x5D|S\\x5B\\s*5L?\\s*,\\s*1L?\\s*\\x5D\\s*-\\s*Sig_full\\x5B\\s*(?:5L?\\s*,\\s*1L?|1L?\\s*,\\s*5L?)\\s*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Dropping the direct arrow leaves a 0.094 correlation gap between lamps and visits, nearly one-tenth of a full correlation unit missed.", "no":"Pass fix_c = TRUE inside build_sigma(th, fix_c = TRUE), and subtract Sig_full[1, 5] from S[1, 5] to measure the leftover lamps-visits gap."}
::hint The first blank tells build_sigma() to lock the direct path c at zero, matching Sig_full below it.
::hint Both S and Sig_full store lamps at index 1 and visits at index 5; subtract the predicted [1, 5] entry from the observed [1, 5] entry.
::solution
```r
# Complete solution: fit full mediation (c = 0) and measure the lamps-visits gap
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE)
  if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_f <- c(0.6, 0.5, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))

opt_full <- optim(init_f, function(th) f_ml(build_sigma(th, fix_c = TRUE), S), method = "BFGS")
Sig_full <- build_sigma(opt_full$par, fix_c = TRUE)
gap <- S[1, 5] - Sig_full[1, 5]
round(gap, 3)
#> [1] 0.094
```

=== step === concept
## Checking Fit With SRMR, RMSEA, and CFI

Raw `F_ML = 0.0158` is hard to judge by eye, so SEM reports three standard yardsticks side by side:

- **Standardized Root Mean Square Residual (SRMR):** average standardized mismatch across all 15 unique cells.
- **Root Mean Square Error of Approximation (RMSEA):** mismatch per degree of freedom, punishing extra parameters.
- **Comparative Fit Index (CFI):** improvement over a **zero-correlation baseline model** that keeps the 5 variable variances and fixes all 10 off-diagonal correlations to `0`.

| Index | Better when | Close-fit guide | What it watches |
| --- | --- | --- | --- |
| SRMR | Lower | At or below 0.08 | Average standardized mismatch across all 15 cells |
| RMSEA | Lower | At or below 0.06 | Mismatch per degree of freedom, punishing extra parameters |
| CFI | Higher | At or above 0.95 | Improvement over the zero-correlation baseline model |

Close-fit guides follow Hu and Bentler (1999) as flexible rules of thumb rather than rigid cliffs: SRMR at or below `0.08`, RMSEA at or below `0.06`, and CFI at or above `0.95`. An RMSEA above `0.10` is a widely used poor-fit benchmark.

Reading all three together protects you because each one highlights a different failure mode.

=== step === concept
## Computing Fit Indices in Base R

Now let us turn those three yardsticks into one reusable base R function, `sem_fit()`, and score our partial-mediation model.

First, `chi2 <- (n - 1) * f_ml(Sig, S)` scales `F_ML` up by sample size. When a model is true, `chi2` averages around `df`, so `max(chi2 - df, 0)` measures *excess* chi-squared mismatch beyond sampling noise.

Three matrix helpers build the indices cleanly:

- `outer(sqrt(diag(...)), sqrt(diag(...)))` divides each covariance by the two variables' SDs, rescaling covariances into correlations.
- `lower.tri(R_s, diag = TRUE)` selects each unique cell once so SRMR does not double-count off-diagonal pairs.
- `diag(diag(S))` applies `diag()` twice: the inner call extracts the 5 variances as a vector, and the outer call turns them into a diagonal zero-correlation matrix with `df0 = ncol(S) * (ncol(S) - 1) / 2 = 10` (15 moments minus 5 estimated variances).

```r
# Define sem_fit() and score the partial-mediation model
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
sem_fit <- function(Sig, S, n, q) {
  df <- ncol(S) * (ncol(S) + 1) / 2 - q
  chi2 <- (n - 1) * f_ml(Sig, S)
  R_s <- S / outer(sqrt(diag(S)), sqrt(diag(S)))
  R_m <- Sig / outer(sqrt(diag(Sig)), sqrt(diag(Sig)))
  srmr <- sqrt(mean(((R_s - R_m)[lower.tri(R_s, diag = TRUE)])^2))
  rmsea <- sqrt(max(chi2 - df, 0) / (df * (n - 1)))
  chi2_0 <- (n - 1) * f_ml(diag(diag(S)), S)
  df0 <- ncol(S) * (ncol(S) - 1) / 2
  cfi <- 1 - max(chi2 - df, 0) / max(chi2_0 - df0, 0)
  round(c(chi2 = chi2, df = df, srmr = srmr, rmsea = rmsea, cfi = cfi), 3)
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
opt_fwd <- optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")
sem_fit(build_sigma(opt_fwd$par), S, n, 11)
#>  chi2    df  srmr rmsea   cfi 
#> 4.722 4.000 0.014 0.025 0.999
```

With `chi2 = 4.722` sitting right beside `df = 4`, excess mismatch is tiny and all three indices clear the close-fit guides (`SRMR = 0.014`, `RMSEA = 0.025`, `CFI = 0.999`).

=== step === concept
## Scoring Three Competing Models

Next we score three models on `S`: partial mediation (`df = 4`), full mediation with `c = 0` (`df = 5`), and a broken model with no `safety -> visits` arrow (`b = 0`, `df = 5`).

For the broken `no_b0` model, `c(th[1], 0, th[2:10])` splices `b = 0` into slot 2 while keeping `a`, `c`, the loadings, and all variances free inside the 10-element vector `th`.

```r
# Score partial, full mediation (c = 0), and no safety->visits (b = 0), plus full_c0 residuals
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
sem_fit <- function(Sig, S, n, q) {
  df <- ncol(S) * (ncol(S) + 1) / 2 - q
  chi2 <- (n - 1) * f_ml(Sig, S)
  R_s <- S / outer(sqrt(diag(S)), sqrt(diag(S)))
  R_m <- Sig / outer(sqrt(diag(Sig)), sqrt(diag(Sig)))
  srmr <- sqrt(mean(((R_s - R_m)[lower.tri(R_s, diag = TRUE)])^2))
  rmsea <- sqrt(max(chi2 - df, 0) / (df * (n - 1)))
  chi2_0 <- (n - 1) * f_ml(diag(diag(S)), S)
  df0 <- ncol(S) * (ncol(S) - 1) / 2
  cfi <- 1 - max(chi2 - df, 0) / max(chi2_0 - df0, 0)
  round(c(chi2 = chi2, df = df, srmr = srmr, rmsea = rmsea, cfi = cfi), 3)
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
init_f <- c(0.6, 0.5, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
opt_fwd <- optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")
opt_full <- optim(init_f, function(th) f_ml(build_sigma(th, TRUE), S), method = "BFGS")
opt_nob <- optim(init_f, function(th) f_ml(build_sigma(c(th[1], 0, th[2:10])), S), method = "BFGS")
Sig_full <- build_sigma(opt_full$par, TRUE)
rbind(
  partial = sem_fit(build_sigma(opt_fwd$par), S, n, 11),
  full_c0 = sem_fit(Sig_full, S, n, 10),
  no_b0   = sem_fit(build_sigma(c(opt_nob$par[1], 0, opt_nob$par[2:10])), S, n, 10)
)
#>           chi2 df  srmr rmsea   cfi
#> partial  4.722  4 0.014 0.025 0.999
#> full_c0 28.031  5 0.035 0.124 0.968
#> no_b0   98.395  5 0.122 0.250 0.872
R_s <- S / outer(sqrt(diag(S)), sqrt(diag(S)))
R_full <- Sig_full / outer(sqrt(diag(Sig_full)), sqrt(diag(Sig_full)))
round(R_s - R_full, 3)
#>         lamps   calm   dusk family visits
#> lamps   0.000 -0.012 -0.067 -0.035  0.094
#> calm   -0.012  0.000  0.028  0.002 -0.017
#> dusk   -0.067  0.028  0.000  0.045 -0.027
#> family -0.035  0.002  0.045  0.000 -0.018
#> visits  0.094 -0.017 -0.027 -0.018  0.000
```

Read `chi2` against `df` first: `partial` (`4.722` at `df = 4`) sits right near sampling noise, whereas `full_c0` (`28.031` at `df = 5`) and `no_b0` (`98.395` at `df = 5`) jump far past `5`.

Notice the subtle trap on `full_c0`: `lamps`-`visits` (`0.094`) is the *largest* residual, alongside `lamps`-`dusk` (`-0.067`) and `dusk`-`family` (`0.045`).

Those mismatches get diluted across the 15-cell root-mean-square average (including the 5 zero diagonals), so `SRMR = 0.035` and `CFI = 0.968` still look comfortable while `RMSEA = 0.124` flags the excess chi-squared mismatch per degree of freedom immediately. Meanwhile, `partial` passes all three (`0.014`, `0.025`, `0.999`) and `no_b0` fails all three (`0.122`, `0.250`, `0.872`).

=== step === quiz
## Check: Why Read All Three Indices?

Based on the three-model table you just saw, select every true statement.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Yes. Reading SRMR, RMSEA, and CFI together catches localized misses that an average residual like SRMR can dilute, and none of them reveals which way cause flows.", "no":"Check full_c0 in the table: SRMR stayed at 0.035 even though RMSEA spiked to 0.124. Fit indices measure covariance match, not causal direction."}
- SRMR can stay low when only one pair of variables mismatches
- RMSEA scales excess chi-squared mismatch by degrees of freedom
- CFI compares your model against a zero-correlation baseline
- A low SRMR proves that lamps cause higher park visits
::hint Check full_c0: SRMR stayed under 0.08 and CFI cleared 0.95 because a few large mismatches like the 0.094 lamps-visits gap got diluted across 15 cells, while RMSEA jumped to 0.124.
::hint Fit indices only inspect the symmetric matrix S; they never see time order.

=== step === concept
## Flipping Every Arrow Backward

Now return to the city planner from the opening question. What if busy evening parks (`visits`) make people feel safer (`safety`), and popular, safer parks win bigger lighting budgets (`lamps`)?

Compare both causal stories side by side using the exact numbers from our park data.

<img src="www/lesson-diagrams/Fitting-a-Model-of-How-Things-Relate/forward-vs-reversed.svg" alt="Side by side diagram comparing Forward model lamps to safety to visits with indirect 0.377 and direct 0.274 against Reversed model visits to safety to lamps with indirect 0.266 and direct 0.384, both displaying identical SRMR 0.014, RMSEA 0.025, and CFI 0.999" class="lesson-diagram">

Every structural arrow reverses (the measurement arrows still point from `safety` to the three ratings), and the split between indirect and direct flips from 58% / 42% to 41% / 59%, yet both panels sit at the exact same fit strip.

=== step === concept
## Proving Identical Fit in R

Reordering the rows and columns of `S` with `ord <- c(5, 2, 3, 4, 1)` puts `visits` into slot 1 and `lamps` into slot 5 while leaving `calm`, `dusk`, and `family` in slots `2:4`, so the exact same `build_sigma()` fits the reversed causal chain.

```r
# Fit the reversed model visits -> safety -> lamps and compare fit strips
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
sem_fit <- function(Sig, S, n, q) {
  df <- ncol(S) * (ncol(S) + 1) / 2 - q
  chi2 <- (n - 1) * f_ml(Sig, S)
  R_s <- S / outer(sqrt(diag(S)), sqrt(diag(S)))
  R_m <- Sig / outer(sqrt(diag(Sig)), sqrt(diag(Sig)))
  srmr <- sqrt(mean(((R_s - R_m)[lower.tri(R_s, diag = TRUE)])^2))
  rmsea <- sqrt(max(chi2 - df, 0) / (df * (n - 1)))
  chi2_0 <- (n - 1) * f_ml(diag(diag(S)), S)
  df0 <- ncol(S) * (ncol(S) - 1) / 2
  cfi <- 1 - max(chi2 - df, 0) / max(chi2_0 - df0, 0)
  round(c(chi2 = chi2, df = df, srmr = srmr, rmsea = rmsea, cfi = cfi), 3)
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
opt_fwd <- optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")
ord <- c(5, 2, 3, 4, 1)
S_rev <- S[ord, ord]
opt_rev <- optim(init_p, function(th) f_ml(build_sigma(th), S_rev), method = "BFGS")
Sig_fwd <- build_sigma(opt_fwd$par)
Sig_rev <- build_sigma(opt_rev$par)
rbind(forward = sem_fit(Sig_fwd, S, n, 11), reversed = sem_fit(Sig_rev, S_rev, n, 11))
#>           chi2 df  srmr rmsea   cfi
#> forward  4.722  4 0.014 0.025 0.999
#> reversed 4.722  4 0.014 0.025 0.999
round(max(abs(Sig_fwd - Sig_rev[ord, ord])), 5)
#> [1] 0
```

Because swapping slots `1` and `5` is its own inverse, applying `ord` a second time (`Sig_rev[ord, ord]`) puts the reversed matrix right back into original `(lamps, calm, dusk, family, visits)` order.

Every fit index matches identically (`chi2 = 4.722`, `SRMR = 0.014`, `RMSEA = 0.025`, `CFI = 0.999`), and the biggest cell gap rounds to `0` (raw tolerance about `0.000001`; algebraically exactly `0`).

Two distinct path diagrams that imply the exact same covariance matrix across every pair of variables are called **equivalent models**.

=== step === concept
## Reading the Reversed Paths

Now standardize the reversed fit (`opt_rev`) using the same rule (`raw slope * sd(predictor) / sd(outcome)`) to see what story the city planner's arrows tell.

```r
# Standardize the reversed model visits -> safety -> lamps
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
ord <- c(5, 2, 3, 4, 1)
S_rev <- S[ord, ord]
opt_rev <- optim(init_p, function(th) f_ml(build_sigma(th), S_rev), method = "BFGS")
Sig_rev <- build_sigma(opt_rev$par)

# --- Standardize reversed paths (slot 1 = visits, slot 5 = lamps) ---
tr <- opt_rev$par
ra_raw <- tr[1]
rb_raw <- tr[2]
rc_raw <- tr[3]
sd_visits <- sqrt(exp(tr[10]))
sd_safety <- sqrt(ra_raw^2 * exp(tr[10]) + 1)
sd_lamps <- sqrt(Sig_rev[5, 5])
ra <- ra_raw * sd_visits / sd_safety
rb <- rb_raw * sd_safety / sd_lamps
rc <- rc_raw * sd_visits / sd_lamps
round(c(visits_to_safety = ra, safety_to_lamps = rb, direct = rc, indirect = ra * rb), 3)
#> visits_to_safety  safety_to_lamps           direct         indirect 
#>            0.762            0.349            0.384            0.266
```

Even though the fit indices are identical, the reversed causal story looks completely different: `visits_to_safety` jumps to `0.762`, `safety_to_lamps` drops to `0.349`, `direct = 0.384` (about **59%**), and `indirect = 0.266` (about **41%**), summing to `0.651` before rounding (`0.384 + 0.266 = 0.650`).

=== step === quiz
## Check: What Does Strong Fit Prove?

Complete the rule about what a fitted covariance matrix can and cannot tell you.

::fill-blank {"gate":true, "prompt":"A covariance matrix records how pairs of variables move ___, not which variable came ___. Two ___ models with the same implied matrix always share identical fit indices.","blanks":["together","first","equivalent"], "bank":["together","first","equivalent","linear","random","bigger"], "ok":"Exactly right. Strong fit confirms your model matches the observed covariances, but equivalent models with different arrows produce the exact same fit.", "no":"Think about what S actually contains: symmetric pairwise covariances with no time stamp, so equivalent arrow arrangements tie."}
::hint Covariances measure co-movement (moving together), not time ordering.
::hint Models that imply the exact same covariance matrix are called equivalent models.

=== step === widget
## Compare Fit Across All Four Models

Switch between `bar` and `point` views to compare RMSEA across all four park models we fit (lower is better; `0.06` is the close-fit guide).

::widget chart-plotter {"data":[{"x":"Forward","y":0.025},{"x":"Reversed","y":0.025},{"x":"No direct","y":0.124},{"x":"No safety","y":0.25}],"geoms":["bar","point"],"x":"model","y":"rmsea","code":{"bar":"ggplot(df, aes(factor(model, levels = c(\"Forward\", \"Reversed\", \"No direct\", \"No safety\")), rmsea)) +\n  geom_col() +\n  labs(x = \"model\")","point":"ggplot(df, aes(factor(model, levels = c(\"Forward\", \"Reversed\", \"No direct\", \"No safety\")), rmsea)) +\n  geom_point() +\n  labs(x = \"model\")"}}

`Forward` and `Reversed` sit locked at the exact same height (`0.025`), while dropping arrows sends RMSEA climbing fivefold (`0.124`) and tenfold (`0.250`). Fit separates *missing links* from *good matches*, never *forward arrows* from *backward arrows*.

=== step === concept
## Why Reversing Gives the Same Matrix

Even with identical `0.025` RMSEA on the chart, why can equivalent models with flipped arrows produce the exact same covariance matrix? Picture `lamps`, `safety`, and `visits` as the three corners of a triangle with all three sides allowed. Any acyclic (no-loop) assignment of arrows that keeps all three connections spans the exact same covariance matrix:

- **Forward:** `lamps -> safety -> visits` plus `lamps -> visits`
- **Reversed:** `visits -> safety -> lamps` plus `visits -> lamps`
- **Common cause:** `safety -> lamps`, `safety -> visits`, and `lamps -> visits`

Even when Nadia dropped the direct arrow (`c = 0`, `df = 5`), reversing `lamps -> safety -> visits` to `visits -> safety -> lamps` gives the exact same fit (`chi2 = 28.031`, `SRMR = 0.035`, `RMSEA = 0.124`, `CFI = 0.968`) because both claim `lamps` and `visits` are independent once you hold `safety` fixed.

Strong SEM fit proves *consistency with S*, never *causal direction*. To pick one arrow direction, you need study design, time order (lamps installed before surveys and visits), or a field experiment.

=== step === quiz
## Check: Order the SEM Workflow

Put the four steps of checking a structural equation model claim in practical order.

::reorder {"gate":true, "prompt":"Drag the steps into order from first check to final causal check.","ok":"Spot on. Verify the measurement factor first, fit against S, inspect all three fit indices plus residuals, and finally test equivalent reversed models.", "no":"Start with the measurement ratings before fitting the full path model, and save equivalent reversed models for testing your causal interpretation after fit looks good."}
- Check that the noisy ratings share one clean latent factor
- Fit the model by shrinking F_ML between S and predicted Sigma
- Inspect SRMR, RMSEA, and CFI together plus the largest cell residuals
- Test equivalent reversed models and justify direction with time order or design
::hint You cannot trust structural paths until the measurement ratings actually load on one factor.
::hint Fit checks happen after estimation and before defending a causal story.

=== step === tryit
## Practice: Verify the Equivalent Fit Gap

Prove it with your own code. Fill in the two blanks: set `ord` to swap `visits` (column 5) into slot 1 and `lamps` (column 1) into slot 5, then compute `max_gap` as the largest absolute cell difference between `Sig_fwd` and `Sig_rev[ord, ord]`.

```r
# Reorder S to fit the reversed model and check the max cell difference
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
Sig_fwd <- build_sigma(optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")$par)

ord <- c(____)
S_rev <- S[ord, ord]
opt_rev <- optim(init_p, function(th) f_ml(build_sigma(th), S_rev), method = "BFGS")
Sig_rev <- build_sigma(opt_rev$par)
max_gap <- max(abs(____))
round(max_gap, 5)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:S|init_p|Sig_fwd|ord|S_rev|opt_rev|Sig_rev)(?:[ \\t]*\\x5B[^\\n#]*\\x5D|[ \\t]*\\$[^\\s<#=\\n]+)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(S|f_ml|build_sigma|init_p|Sig_fwd|ord|S_rev|opt_rev|Sig_rev|max_gap)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:S_rev[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bord\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ord[ \\t]*(?:<-|=)(?![=])|opt_rev[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bS_rev\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*S_rev[ \\t]*(?:<-|=)(?![=])|opt_rev[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\binit_p\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*init_p[ \\t]*(?:<-|=)(?![=])|Sig_rev[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bopt_rev\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*opt_rev[ \\t]*(?:<-|=)(?![=])|max_gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bSig_rev\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*Sig_rev[ \\t]*(?:<-|=)(?![=])|max_gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bord\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ord[ \\t]*(?:<-|=)(?![=])|max_gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bSig_fwd\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*Sig_fwd[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ord[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:c\\s*[(]\\s*5L?\\s*,\\s*(?:2L?\\s*:\\s*4L?|2L?\\s*,\\s*3L?\\s*,\\s*4L?)\\s*,\\s*1L?\\s*[)])\\s*[)]|(?:c\\s*[(]\\s*5L?\\s*,\\s*(?:2L?\\s*:\\s*4L?|2L?\\s*,\\s*3L?\\s*,\\s*4L?)\\s*,\\s*1L?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*S_rev[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:S\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D)\\s*[)]|(?:S\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*opt_rev[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optim\\s*[(]\\s*(?:par\\s*=\\s*)?init_p\\s*,\\s*(?:fn\\s*=\\s*)?(?:function|\\x5C)\\s*[(]\\s*([A-Za-z.][\\w.]*)\\s*[)]\\s*(?:[{]\\s*f_ml\\s*[(]\\s*(?:Sig\\s*=\\s*)?build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?\\2(?:\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:FALSE|F))?|fix_c\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:th\\s*=\\s*)?\\2)\\s*[)]\\s*,\\s*(?:S\\s*=\\s*)?S_rev\\s*[)]\\s*[}]|f_ml\\s*[(]\\s*(?:Sig\\s*=\\s*)?build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?\\2(?:\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:FALSE|F))?|fix_c\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:th\\s*=\\s*)?\\2)\\s*[)]\\s*,\\s*(?:S\\s*=\\s*)?S_rev\\s*[)])(?:\\s*,\\s*(?:method\\s*=\\s*(?:\"BFGS\"|\\x27BFGS\\x27|\"Nelder-Mead\"|\\x27Nelder-Mead\\x27|\"L-BFGS-B\"|\\x27L-BFGS-B\\x27)(?:\\s*,\\s*control\\s*=\\s*list\\s*[(](?:(?!\\bmethod\\s*=)[^)])*[)])?|control\\s*=\\s*list\\s*[(](?:(?!\\bmethod\\s*=)[^)])*[)](?:\\s*,\\s*method\\s*=\\s*(?:\"BFGS\"|\\x27BFGS\\x27|\"Nelder-Mead\"|\\x27Nelder-Mead\\x27|\"L-BFGS-B\"|\\x27L-BFGS-B\\x27))?))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*Sig_rev[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?opt_rev\\$par(?:\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:FALSE|F))?|fix_c\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:th\\s*=\\s*)?opt_rev\\$par)\\s*[)])\\s*[)]|(?:build_sigma\\s*[(]\\s*(?:(?:th\\s*=\\s*)?opt_rev\\$par(?:\\s*,\\s*(?:fix_c\\s*=\\s*)?(?:FALSE|F))?|fix_c\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:th\\s*=\\s*)?opt_rev\\$par)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*max_gap[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?max\\s*[(]\\s*(?:base::)?abs\\s*[(]\\s*(?:Sig_fwd\\s*-\\s*Sig_rev\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D|Sig_rev\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D\\s*-\\s*Sig_fwd|Sig_fwd\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D\\s*-\\s*Sig_rev|Sig_rev\\s*-\\s*Sig_fwd\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D)\\s*[)](?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)])\\s*[)]|(?:(?:base::)?max\\s*[(]\\s*(?:base::)?abs\\s*[(]\\s*(?:Sig_fwd\\s*-\\s*Sig_rev\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D|Sig_rev\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D\\s*-\\s*Sig_fwd|Sig_fwd\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D\\s*-\\s*Sig_rev|Sig_rev\\s*-\\s*Sig_fwd\\x5B\\s*ord\\s*,\\s*ord\\s*\\x5D)\\s*[)](?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Confirmed! Once you reorder Sig_rev back with ord, every single cell matches Sig_fwd to 0.00000 (within numerical tolerance).", "no":"Set ord to c(5, 2, 3, 4, 1) so columns 2, 3, and 4 stay put while 1 and 5 trade places, then subtract Sig_rev[ord, ord] from Sig_fwd inside max(abs(...))."}
::hint Columns 2, 3, and 4 (calm, dusk, family) stay in the middle; only 1 and 5 swap.
::hint Reordering Sig_rev back to the original layout uses the same index vector: Sig_rev[ord, ord].
::solution
```r
# Complete solution: reorder S and verify forward vs reversed matrix gap
set.seed(12); n <- 300; lamps <- rnorm(n)
safety_true <- 0.65 * lamps + rnorm(n, sd = sqrt(1 - 0.65^2))
calm <- 0.85 * safety_true + rnorm(n, sd = sqrt(1 - 0.85^2))
dusk <- 0.82 * safety_true + rnorm(n, sd = sqrt(1 - 0.82^2))
family <- 0.79 * safety_true + rnorm(n, sd = sqrt(1 - 0.79^2))
visits <- 0.55 * safety_true + 0.28 * lamps + rnorm(n, sd = 0.62)
S <- cov(scale(data.frame(lamps, calm, dusk, family, visits)))
f_ml <- function(Sig, S) {
  d_sig <- determinant(Sig, logarithm = TRUE); if (d_sig$sign <= 0) return(1e6)
  as.numeric(d_sig$modulus) + sum(diag(S %*% solve(Sig))) - as.numeric(determinant(S, logarithm = TRUE)$modulus) - ncol(S)
}
build_sigma <- function(th, fix_c = FALSE) {
  a <- th[1]; b <- th[2]
  if (fix_c) { c_dir <- 0; l <- th[3:5]; e <- exp(th[6:8]); vx <- exp(th[9]); vy <- exp(th[10]) }
  else { c_dir <- th[3]; l <- th[4:6]; e <- exp(th[7:9]); vx <- exp(th[10]); vy <- exp(th[11]) }
  vs <- a^2 * vx + 1; c_xs <- a * vx; c_sy <- b * vs + c_dir * c_xs
  Sig <- matrix(0, 5, 5); Sig[1, 1] <- vx; Sig[2:4, 2:4] <- outer(l, l) * vs + diag(e)
  Sig[1, 2:4] <- Sig[2:4, 1] <- l * c_xs; Sig[5, 5] <- b^2 * vs + c_dir^2 * vx + 2 * b * c_dir * c_xs + vy
  Sig[1, 5] <- Sig[5, 1] <- b * c_xs + c_dir * vx; Sig[2:4, 5] <- Sig[5, 2:4] <- l * c_sy; Sig
}
init_p <- c(0.6, 0.5, 0.25, 0.8, 0.8, 0.8, log(0.3), log(0.3), log(0.3), log(1), log(0.5))
Sig_fwd <- build_sigma(optim(init_p, function(th) f_ml(build_sigma(th), S), method = "BFGS")$par)

ord <- c(5, 2, 3, 4, 1)
S_rev <- S[ord, ord]
opt_rev <- optim(init_p, function(th) f_ml(build_sigma(th), S_rev), method = "BFGS")
Sig_rev <- build_sigma(opt_rev$par)
max_gap <- max(abs(Sig_fwd - Sig_rev[ord, ord]))
round(max_gap, 5)
#> [1] 0
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hu, L.-T., & Bentler, P. M. (1999). [Cutoff criteria for fit indexes in covariance structure analysis: Conventional criteria versus new alternatives](https://doi.org/10.1080/10705519909540118). *Structural Equation Modeling*, 6(1), 1-55.
- MacCallum, R. C., Wegener, D. T., Uchino, B. N., & Fabrigar, L. R. (1993). [The problem of equivalent models in applications of covariance structure analysis](https://doi.org/10.1037/0033-2909.114.1.185). *Psychological Bulletin*, 114(1), 185-199.
- Rosseel, Y. (2012). [lavaan: An R package for structural equation modeling](https://doi.org/10.18637/jss.v048.i02). *Journal of Statistical Software*, 48(2), 1-36.
- UCLA Office of Advanced Research Computing. [Introduction to Structural Equation Modeling in R](https://stats.oarc.ucla.edu/r/seminars/rsem/).

=== step === complete
## Complete

You separated Nadia's park model into a measurement part and a structural part, then fit it in pure base R by shrinking the gap between observed and implied covariance matrices.

You also read SRMR, RMSEA, and CFI together to spot a missing direct arrow, and proved that flipping every structural arrow backward reproduces the exact same matrix and identical fit indices.
