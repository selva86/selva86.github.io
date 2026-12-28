---
title: "Multivariate Measurement and Missing Data Lesson 1: MANOVA, Discriminant Analysis, and Canonical Correlation"
description: "Test correlated outcomes together with MANOVA, separate groups with Fisher linear discriminant weights, and link two variable sets with canonical correlation in R."
catalog_blurb: "Test correlated outcomes together and separate groups using joint combinations"
post_type: "LESSON"
curriculum_id: "4.150.1"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "1"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: ""
course_next: "PCA-and-Factor-Analysis-Are-Not-the-Same-Question.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "14"
---

=== step === cover
## MANOVA, Discriminant Analysis, and Canonical Correlation

<img src="www/lesson-scenes/Several-Outcomes-at-Once-v2.webp" alt="Two identical-height cylindrical battery cells on a lab tray holding matching lightning charge icons: a kraft-tan cell radiating jagged amber heat waves beside a cool emerald cell next to a low thermometer" class="lesson-scene-img">

A battery lab compares a `Revised` electrolyte recipe against its `Standard` formula using 20 cells per group. On every cell, engineers record two outcomes: **energy stored** (watt-hours, Wh) and **peak heat** (degrees C).

When the lab runs two separate t-tests, `energy` comes back at `p = 0.294` and `heat` comes back at `p = 0.307`. Taken one at a time, both look like random noise.

Yet whenever engineers compare cells that hold the same energy, the `Revised` cells run roughly 1 to 2 C cooler. How can two separate tests both miss a real shift that is staring straight at you?

=== step === concept
## Four Cells Tell the Whole Story

Before looking at all 40 cells, compare four matched cells sitting right around 51 Wh of stored energy:

| Cell | Recipe | Energy (Wh) | Peak heat (C) |
| --- | --- | --- | --- |
| Cell 1 | Standard | 50.7 | 40.0 |
| Cell 20 | Standard | 51.4 | 40.9 |
| Cell 25 | Revised | 50.8 | 38.2 |
| Cell 28 | Revised | 51.5 | 39.9 |

Look across each matched pair. Cell 25 holds virtually the same energy as Cell 1 (`50.8` vs `50.7` Wh), yet it runs **1.8 C cooler**. Cell 28 holds slightly more energy than Cell 20 (`51.5` vs `51.4` Wh), yet it runs **1.0 C cooler**.

<img src="www/lesson-diagrams/Several-Outcomes-at-Once/thickness-drift.webp" alt="Two kraft-tan battery cells inside a shallow lab tray: a slim left cell with a small lightning bolt and a thick right cell with a larger bolt flanked by amber heat waves" data-caption="Inside the same tan recipe, thicker cells store more charge and radiate more amber heat, stretching both columns together." class="lesson-intuition-img">

Inside each batch, cell-to-cell thickness varies a lot: thicker cells store more energy **and** run hotter together. That shared drift masks the recipe improvement whenever you stare at one column alone.

=== step === concept
## Simulate the 40 Cells and Check Their Correlation

Now build all 40 cells (`20` Standard, `20` Revised) in base R (`set.seed(102)` keeps the random draw reproducible, and `rnorm()` draws bell-curve noise). Inside each batch, `z_a` and `z_b` simulate shared cell-thickness drift: a thicker cell pushes both `energy` and `heat` upward together, which creates the strong correlation.

Here `cbind()` pairs columns side by side and `aggregate()` computes a summary for each recipe group:

```r
# Build the 40-cell battery dataset and inspect group means and correlations
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
e_std <- round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1)
h_std <- round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1)
e_rev <- round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1)
h_rev <- round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1)
cells <- data.frame(
  recipe = factor(rep(c("Standard", "Revised"), each = n),
                  levels = c("Standard", "Revised")),
  energy = c(e_std, e_rev), heat = c(h_std, h_rev))
aggregate(cbind(energy, heat) ~ recipe, data = cells, mean)
round(c(cor_std = cor(e_std, h_std), cor_rev = cor(e_rev, h_rev)), 3)
#>     recipe energy  heat
#> 1 Standard  50.80 40.69
#> 2  Revised  51.89 39.84
#> cor_std cor_rev 
#>   0.949   0.970 
```

The group means move in the direction engineers want: `Revised` averages `51.89` Wh and `39.84` C versus `Standard` at `50.80` Wh and `40.69` C (`+1.09` Wh more energy and `-0.85` C less heat). Meanwhile, `cor_std = 0.949` and `cor_rev = 0.970` confirm that `energy` and `heat` rise almost in lockstep inside each batch.

=== step === concept
## Why Two Separate Welch t-Tests Shrug

Now check each column's spread with `sd` (standard deviation) and run two separate Welch `t.test()` calls (R's default unequal-variance t-test), testing `energy` alone and `heat` alone:

```r
# Check within-group SDs and run two separate Welch t-tests
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
e_std <- round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1)
h_std <- round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1)
e_rev <- round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1)
h_rev <- round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1)
cells <- data.frame(
  recipe = factor(rep(c("Standard", "Revised"), each = n),
                  levels = c("Standard", "Revised")),
  energy = c(e_std, e_rev), heat = c(h_std, h_rev))
aggregate(cbind(energy, heat) ~ recipe, data = cells, sd)
round(c(p_energy = t.test(energy ~ recipe, data = cells)$p.value,
        p_heat   = t.test(heat ~ recipe, data = cells)$p.value), 3)
#>     recipe   energy     heat
#> 1 Standard 3.228002 2.554851
#> 2  Revised 3.254778 2.631669
#> p_energy   p_heat 
#>    0.294    0.307 
```

The group SDs reveal wide spread inside both recipes: roughly `3.2` Wh for `energy` (`3.23` and `3.25`) and `2.6` C for `heat` (`2.55` and `2.63`). Unsurprisingly, both separate tests shrug: `p_energy = 0.294` and `p_heat = 0.307` sit far above `0.05`.

Each one-variable test compares a modest average shift (`1.09` Wh or `0.85` C) against that entire `3.2` Wh or `2.6` C of thickness-driven spread inside each recipe. Because it inspects only one column at a time, it misses the tight pairing between `energy` and `heat` and treats the drift as pure noise.

=== step === quiz
## Quick Check: Why Both t-Tests Shrugged

Inside both battery recipes, `energy` and `heat` correlate above `0.94`. What is the main reason separate `t.test()` calls return `p = 0.294` and `p = 0.307`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Each t-test sees only one column, so it treats the wide thickness variation as pure noise and ignores the tight link between energy and heat.", "no":"Look at the averages and the correlation: Revised moved +1.09 Wh and -0.85 C, while each single column varies widely because energy and heat rise together."}
- Both recipes had the exact same average energy and heat.
- Each t-test ignores that energy and heat move tightly together inside each recipe.
- Twenty cells per group is always too small for a t-test.
::hint Ask what information a t-test on `energy` alone throws away about `heat`.

=== step === concept
## The Second Trap: False Alarms Multiply

Missing a combined shift is only half the trouble with separate tests. The other half happens when **nothing** differs between two recipes, yet a lab tests several outcomes one by one at `alpha = 0.05`.

Each test carries a `5%` chance of a false alarm. For `k` independent null tests, the chance of at least one false alarm is `1 - 0.95^k` (1 minus the chance all `k` tests stay quiet, such as `1 - 0.95 * 0.95 = 0.0975` at `k = 2`).

| Outcomes tested (`k`) | Chance of at least one false alarm |
| --- | --- |
| 2 | 9.8% |
| 5 | 22.6% |
| 10 | 40.1% |

If two outcomes are exact linear copies (correlation `+1` or `-1`), the second test simply repeats the first, so the false-alarm rate drops back to `5%`. At correlation `0`, you hit the full `1 - 0.95^k`.

For correlated, normally distributed outcomes in between (with two-sided tests on two outcomes), the true false-alarm rate sits strictly between `5%` and `9.8%` (`1 - 0.95^2`).

=== step === concept
## Watch False Alarms Pile Up (and Try Bonferroni)

Drag `k` from `2` up to `20` below to watch false alarms pile up across 4,000 simulated independent null studies, then toggle the **Bonferroni** correction (which divides the `0.05` cutoff by `k` for every test, such as `0.017` when `k = 3`) and watch the false-alarm rate drop back near `5%` even at `k = 20`:

::widget multiplicity-sim {"kMax":20, "kStart":2, "alpha":0.05, "nStudies":4000, "corrections":["none","bonferroni"], "seed":29, "study":1}

Tightening the cutoff to `0.05 / k` fixes the second trap (false alarms), yet it makes separate t-tests even stricter and even more likely to miss real combined shifts like our battery lab's `p = 0.294` and `0.307`.

=== step === quiz
## Quick Check: Counting False Alarms

Suppose a lab compares two identical battery recipes across `6` independent tests, each at `alpha = 0.05`, with no correction. Move the slider to estimate the chance of seeing at least one false alarm.

::slider-guess {"gate":true, "min":0, "max":60, "step":0.5, "start":10, "answer":26.5, "tol":2.5, "label":"Probability of at least one false alarm across 6 independent tests:", "unit":"%", "ok":"Spot on. 1 - 0.95^6 = 0.265, or 26.5%, which is more than five times the 5% risk advertised on a single test.", "no":"Use the formula 1 - 0.95^6, which lands slightly below 6 times 5% (30%)."}
::hint Try multiplying 0.95 by itself 6 times, then subtract from 1.

=== step === concept
## Seeing the Gap on Both Axes at Once

Now return to our 40 battery cells to see visually why separate t-tests missed the first trap.

Plot every cell together and the mystery disappears instantly:

<img src="www/lesson-diagrams/Several-Outcomes-at-Once/diagonal-separation.svg" alt="Scatter plot of 40 battery cells showing heavy overlap on both single axes yet clear diagonal separation between Standard and Revised recipes" class="lesson-diagram">

Look at the colored bands outside each axis. Along `energy` alone, `Standard` (`45.4` to `55.5` Wh) and `Revised` (`46.6` to `59.2` Wh) overlap almost completely. Along `heat` alone, they overlap almost completely too.

Now look straight across the center. Both clouds tilt sharply upward together, and the `Revised` cloud sits noticeably lower and to the right, leaving a clean diagonal lane between them. A **joint multivariate test** checks whether the two group centers differ together relative to their shared **covariance** (how the outcomes move in step inside each group).

=== step === concept
## Running MANOVA in Base R

**MANOVA** (Multivariate Analysis of Variance) replaces separate t-tests with one joint test on all correlated outcomes at once. Bind the outcome columns with `cbind()` on the left side of the formula and call `summary()` with `test = "Wilks"`:

```r
# Test energy and heat jointly with MANOVA using Wilks lambda
set.seed(102)
n <- 20
z_a <- rnorm(n)
z_b <- rnorm(n)
e_std <- round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1)
h_std <- round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1)
e_rev <- round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1)
h_rev <- round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1)
cells <- data.frame(
  recipe = factor(rep(c("Standard", "Revised"), each = n),
                  levels = c("Standard", "Revised")),
  energy = c(e_std, e_rev),
  heat   = c(h_std, h_rev)
)
fit <- manova(cbind(energy, heat) ~ recipe, data = cells)
summary(fit, test = "Wilks")
#>           Df   Wilks approx F num Df den Df   Pr(>F)    
#> recipe     1 0.40944   26.684      2     37 6.69e-08 ***
#> Residuals 38                                            
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Read three numbers from that single row. **Wilks' lambda** (`0.409`) measures the share of joint variation left *unexplained* by `recipe`: values near `1` mean the groups sit right on top of each other, while values near `0` mean clear separation.

Here roughly `59%` (`1 - 0.409`) is explained jointly, giving `approx F = 26.684` (a signal-to-noise ratio) and **p = 6.69e-08**.

One joint test solves both traps at once: it catches diagonal shifts that single-column tests miss, and it reports one p-value instead of running multiple uncorrected tests.

=== step === concept
## Default Statistic and Three MANOVA Assumptions

Two quick details before you run `manova()` yourself.

R's `summary(fit)` defaults to **Pillai's trace** (another joint test statistic) instead of Wilks' lambda. Whenever there are only two groups, Pillai's trace and Wilks' lambda give the exact same `approx F` and p-value.

Like a classic equal-variance t-test, MANOVA relies on three assumptions:

- **Independent observations:** Each observation is unrelated to the others.
- **Roughly normal outcomes:** Inside each group, the outcomes follow an approximate bell-shaped distribution.
- **Similar spread and tilt across groups:** The groups share comparable variance and within-group correlation.

=== step === quiz
## Predict the Output: Identical Groups

Suppose `Standard` and `Revised` were literally the same formula, so the two clouds sat directly on top of each other with no real shift.

::predict {"correct":3, "gate":true, "code":"fit <- manova(cbind(energy, heat) ~ recipe, data = cells)\nsummary(fit, test = \"Wilks\")", "ok":"Exact. Wilks lambda measures the share of variation left unexplained by group, so zero group difference pushes it toward 1.", "no":"Remember what Wilks lambda captures: 0 means complete separation and 1 means the group label explains nothing."}
- Wilks lambda moves close to 0.0
- Wilks lambda stays fixed at 0.5
- Wilks lambda moves close to 1.0
::hint Earlier, `Wilks = 0.409` meant roughly 59% of the joint variation was explained by `recipe`.

=== step === tryit
## Try It: Run a Joint MANOVA

A second lab test compares `Alpha` and `Beta` battery packs on two correlated outcomes: `capacity` (Ah) and `drop_v` (voltage sag, V). Run separately, both t-tests miss the shift (`p = 0.19` and `p = 0.28`).

Fill in the blanks to fit a joint `manova()` model stored in `fit`, then print `summary()` with `test = "Wilks"`.

```r
# Fit a joint MANOVA for capacity and drop_v by batch and print the Wilks test
set.seed(6)
n <- 18
z1 <- rnorm(n); z2 <- rnorm(n)
cap_a  <- round(100 + 6 * z1 + rnorm(n, 0, 1.5), 1)
drop_a <- round(2.5 + 0.5 * z1 + rnorm(n, 0, 0.14), 2)
cap_b  <- round(102.5 + 6 * z2 + rnorm(n, 0, 1.5), 1)
drop_b <- round(2.25 + 0.5 * z2 + rnorm(n, 0, 0.14), 2)
pack_test <- data.frame(
  batch    = factor(rep(c("Alpha", "Beta"), each = n)),
  capacity = c(cap_a, cap_b),
  drop_v   = c(drop_a, drop_b)
)
fit <- ____
summary(____, test = "Wilks")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?manova\\s*[(]\\s*(?:cbind\\s*[(]\\s*capacity\\s*,\\s*drop_v\\s*[)]|cbind\\s*[(]\\s*drop_v\\s*,\\s*capacity\\s*[)])\\s*~\\s*batch\\s*,\\s*(?:data\\s*=\\s*)?pack_test\\s*[)])|[(]\\s*(?:(?:stats::)?manova\\s*[(]\\s*(?:cbind\\s*[(]\\s*capacity\\s*,\\s*drop_v\\s*[)]|cbind\\s*[(]\\s*drop_v\\s*,\\s*capacity\\s*[)])\\s*~\\s*batch\\s*,\\s*(?:data\\s*=\\s*)?pack_test\\s*[)])\\s*[)])[ \\t]*(?:;[ \\t]*(?:[^#\\n]*;[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)[ \\t]*(?:(?:base::)?print\\s*[(]\\s*(?:base::)?summary\\s*[(]\\s*fit\\s*,\\s*test\\s*=\\s*(?:\"Wilks\"|'Wilks')\\s*[)]\\s*[)]|(?:[A-Za-z.][\\w.]*\\s*(?:<-|=)\\s*)?(?:base::)?summary\\s*[(]\\s*fit\\s*,\\s*test\\s*=\\s*(?:\"Wilks\"|'Wilks')\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Wilks drops to 0.354 with p = 3.69e-08, catching the joint shift that both separate t-tests missed.", "no":"Bind both columns with cbind(capacity, drop_v) ~ batch inside manova(..., data = pack_test), assign it to fit, and call summary(fit, test = \"Wilks\")."}
::hint Put `cbind(capacity, drop_v)` on the left of `~ batch` and pass `data = pack_test`.
::hint Pass `fit` as the first argument to `summary(fit, test = "Wilks")`.
::solution
```r
# Fit a joint MANOVA for capacity and drop_v by batch and print the Wilks test
set.seed(6)
n <- 18
z1 <- rnorm(n); z2 <- rnorm(n)
cap_a  <- round(100 + 6 * z1 + rnorm(n, 0, 1.5), 1)
drop_a <- round(2.5 + 0.5 * z1 + rnorm(n, 0, 0.14), 2)
cap_b  <- round(102.5 + 6 * z2 + rnorm(n, 0, 1.5), 1)
drop_b <- round(2.25 + 0.5 * z2 + rnorm(n, 0, 0.14), 2)
pack_test <- data.frame(
  batch    = factor(rep(c("Alpha", "Beta"), each = n)),
  capacity = c(cap_a, cap_b),
  drop_v   = c(drop_a, drop_b)
)
fit <- manova(cbind(capacity, drop_v) ~ batch, data = pack_test)
summary(fit, test = "Wilks")
#>           Df   Wilks approx F num Df den Df    Pr(>F)    
#> batch      1 0.35439   30.058      2     33 3.686e-08 ***
#> Residuals 34                                             
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

=== step === concept
## Why Canceling Drift Exposes the Gap

Back to our Standard and Revised battery cells: `manova()` proved *that* they differ (`p = 6.69e-08`), yet it stopped short of naming **which combination** of `energy` and `heat` drives the gap.

In our simulation, hidden cell thickness `z` moves `energy` by `2.5` Wh and `heat` by `2.0` C (`2.5 * z` and `2.0 * z`, written as `z_a` and `z_b` in our data setup). Because `2.5 / 2.0 = 1.25`, subtracting `1.25 * heat` from `energy` cancels that shared drift.

<img src="www/lesson-diagrams/Several-Outcomes-at-Once/heat-drift-removed.webp" alt="Two equal-height stacks under a dashed horizontal line on a lab tray: a short kraft-tan cell on a tall amber riser with heat waves beside a tall emerald cell on a short amber riser" data-caption="At equal total energy, removing the amber heat blocks leaves a tall emerald cell and a short tan cell." class="lesson-intuition-img">

| Cell | Recipe | Energy (Wh) | Heat (C) | `energy - 1.25 * heat` |
| --- | --- | --- | --- | --- |
| Cell 1 | Standard | 50.7 | 40.0 | +0.70 |
| Cell 25 | Revised | 50.8 | 38.2 | +3.05 |

Cell 1 and Cell 25 hold almost the same energy, yet their drift-free scores sit `2.35` units apart. Real lab data never hands you those hidden slopes (`2.5` and `2.0`), so next we estimate the best weights directly from the two batches.

=== step === concept
## Inside cov(A) and cov(B): Spread and Tilt

To estimate the best weights from data, place the two batches into 2-column matrices: `A` (`Standard`) and `B` (`Revised`). In R, `cov(A)` returns a 2x2 variance-covariance matrix holding each outcome's variance on the diagonal and their shared covariance off the diagonal:

```r
# Inspect each batch's 2x2 variance-covariance matrix
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
A <- cbind(energy = round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1),
           heat   = round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1))
B <- cbind(energy = round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1),
           heat   = round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1))
round(cov(A), 3)
round(cov(B), 3)
#>        energy  heat
#> energy 10.420 7.825
#> heat    7.825 6.527
#>        energy  heat
#> energy 10.594 8.312
#> heat    8.312 6.926
```

Unlike correlation (capped between `-1` and `1`), covariance equals `correlation * SD1 * SD2` (where `SD1 * SD2 = sqrt(Var1) * sqrt(Var2)`) and keeps the variables' scales (in units of `Wh * C`).

In `A`, the diagonal variances are `10.420` (`energy`) and `6.527` (`heat`), so the off-diagonal ceiling is `sqrt(10.420 * 6.527) = 8.247` and `7.825 / 8.247 = 0.949`. In `B`, `8.312 / sqrt(10.594 * 6.926) = 8.312 / 8.566 = 0.970`. Both batches share nearly the same spread and strong positive tilt.

=== step === concept
## Pooling Into S_pool and d_mean

Because both batches share similar spread and tilt, we pool `cov(A)` and `cov(B)` into one within-group matrix `S_pool` instead of calling `cov()` on all 40 rows combined (combining both recipes would mix the gap between recipes into our estimate of the noise inside a recipe).

The pooling formula `((n - 1) * cov(A) + (n - 1) * cov(B)) / (2 * n - 2)` weights each group by its degrees of freedom (`n - 1`).

Because both batches have `n = 20`, it simplifies to a plain average. When group sizes differ, use `n_A - 1` and `n_B - 1` in the numerator and `n_A + n_B - 2` in the denominator so larger batches carry more weight.

Meanwhile, `colMeans(B) - colMeans(A)` gives the average shift `d_mean`:

```r
# Pool within-group covariance S_pool and compute mean shift d_mean
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
A <- cbind(energy = round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1),
           heat   = round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1))
B <- cbind(energy = round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1),
           heat   = round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1))
S_pool <- ((n - 1) * cov(A) + (n - 1) * cov(B)) / (2 * n - 2)
d_mean <- colMeans(B) - colMeans(A)
round(S_pool, 3)
round(d_mean, 2)
#>        energy  heat
#> energy 10.507 8.069
#> heat    8.069 6.726
#> energy   heat 
#>   1.09  -0.85 
```

In `S_pool`, the off-diagonal ceiling is `sqrt(10.507 * 6.726) = 8.407`, so `8.069 / 8.407 = 0.960` captures the pooled correlation between `energy` (variance `10.507`) and `heat` (variance `6.726`).

Meanwhile, `d_mean` records the average shift from `Standard` to `Revised` (`+1.09` Wh and `-0.85` C).

=== step === quiz
## Quick Check: Reading S_pool

In `S_pool` from the previous step, the diagonal entries are `10.507` and `6.726`, and the off-diagonal entries are `8.069`. What does the positive off-diagonal number `8.069` capture?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The positive off-diagonal covariance captures how strongly energy and heat rise together inside each batch.", "no":"Look at the layout of a 2x2 variance-covariance matrix: variances sit on the diagonal, and the off-diagonal entry measures how the two variables move together inside each group."}
- The difference between the Standard and Revised mean vectors
- How strongly energy and heat move together inside each batch
- The p-value from the joint MANOVA test
::hint Check which entries of `S_pool` hold the variance of each outcome and which entries pair the two outcomes.
::hint A positive off-diagonal value means both outcomes tend to rise and fall together inside a batch.

=== step === concept
## Why Optimal Weights Divide by Variance

Before applying `S_pool` and `d_mean`, see why optimal weights divide each shift by **variance** rather than by **standard deviation** (`SD`). Suppose two uncorrelated variables separate two groups, with shifts `d1, d2` and variances `Var1, Var2`:

| Variable | Shift (`d1`, `d2`) | SD | Variance (`Var1`, `Var2`) |
| --- | --- | --- | --- |
| Variable 1 | 1 | 1 | 1 |
| Variable 2 | 2 | 2 | 4 |

Assign weights `w1` and `w2` to the two variables. The combined shift is `w1 * d1 + w2 * d2`, and for uncorrelated variables the combined variance is `w1^2 * Var1 + w2^2 * Var2` (because scaling a variable by `w` multiplies its variance by `w^2`).

Compare SD-scaled weights (`shift / SD = (1 / 1, 2 / 2) = (1, 1)`) against variance-scaled weights (`shift / variance = (1 / 1, 2 / 4) = (1, 0.5)`) using the signal-to-noise ratio (combined shift divided by combined SD):

- **SD-scaled weights (1, 1):** `(1 * 1 + 1 * 2) / sqrt(1^2 * 1 + 1^2 * 4) = 3 / sqrt(5) = 1.34`.
- **Variance-scaled weights (1, 0.5):** `(1 * 1 + 0.5 * 2) / sqrt(1^2 * 1 + 0.5^2 * 4) = 2 / sqrt(2) = 1.41`.

Dividing by variance keeps the noisier variable from swamping the blend.

=== step === concept
## From d_mean / Variance to Fisher's Linear Discriminant

That variance-weighting rule works directly when variables are uncorrelated. Inside our battery lab, however, `energy` and `heat` move tightly together (roughly `r = 0.96`, pooled from `0.949` and `0.970` inside the two batches), so the weights also have to account for the off-diagonal covariance in `S_pool`.

**Fisher's linear discriminant** generalizes `w = d_mean / variance` to correlated outcomes. Rearranging that one-variable rule gives `variance * w = d_mean`, and its two-variable version replaces `variance` with `S_pool`:

`S_pool %*% w = d_mean`

Here `%*%` is R's matrix multiplication operator: unlike element-wise `*`, it multiplies each row of `S_pool` element-by-element by `w = (w1, w2)` and sums the products. Using our `S_pool` and `d_mean` numbers, that gives two linked equations:

- `10.507 * w1 + 8.069 * w2 = 1.09`
- `8.069 * w1 + 6.726 * w2 = -0.85`

In R, calling `solve(S_pool, d_mean)` solves both equations at once, acting as the matrix version of dividing `d_mean` by `S_pool` so both spread and off-diagonal covariance are divided out together.

=== step === concept
## Computing Fisher's Linear Discriminant in Base R

Pass `S_pool` and `d_mean` to `solve()` to compute the exact optimal weights `w = (w1, w2)` for `w1 * energy + w2 * heat`:

```r
# Compute Fisher linear discriminant weights and rescale to energy = 1.00
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
A <- cbind(energy = round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1),
           heat   = round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1))
B <- cbind(energy = round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1),
           heat   = round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1))
S_pool <- ((n - 1) * cov(A) + (n - 1) * cov(B)) / (2 * n - 2)
d_mean <- colMeans(B) - colMeans(A)
w <- solve(S_pool, d_mean)
round(w, 3)
round(w / w[1], 3)
#> energy   heat 
#>  2.547 -3.182 
#> energy   heat 
#>  1.000 -1.249 
```

The raw weights are `w = (2.547, -3.182)`. Dividing both entries by the same positive number `w[1]` (`2.547`) changes the score scale without changing which cell ranks higher, leaving `1.000 * energy - 1.249 * heat`.

Notice how the opposite signs (`+1.000` and `-1.249`) recover nearly the exact `2.5 / 2.0 = 1.25` drift cancellation straight from the data.

*Good to know:* With three or more groups, R analysts typically call `MASS::lda()` instead to compute all discriminant directions at once.

=== step === quiz
## Quick Check: Why the Weights Have Opposite Signs

Fill in the blanks to summarize why Fisher's discriminant rule subtracts `heat` from `energy`:

::fill-blank {"gate":true, "prompt":"Because energy and heat move ___ inside each batch, Fisher's discriminant gives them ___ signs to cancel out shared cell variation and isolate the recipe gap.", "blanks":["together","opposite"], "bank":["together","opposite","independently","identical"], "ok":"Exactly. Subtracting a multiple of heat from energy cancels the thick-vs-thin drift inside each batch.", "no":"Look at the within-group correlations (0.949 and 0.970) and the signs of w (+2.547 and -3.182)."}
::hint Inside each recipe, `cor(energy, heat)` is around `0.96`.

=== step === concept
## Scoring Each Cell Along the Discriminant Axis

Now score all 40 cells along that discriminant direction to see how cleanly the two recipes separate. Because both batches have the same size (`n = 20`) and similar spread, the natural cutoff is the midpoint halfway between the two group mean scores.

Here we plug in the raw weights `w = (2.547, -3.182)` straight from `solve()`, which are `2.547` times the `(1.000, -1.249)` weights and therefore stretch every score without changing which side of that midpoint any cell lands on.

Four short helpers compute the group averages and midpoint cutoff:

- `rbind(A, B)` stacks the two 20-row matrices into 40 rows.
- `%*%` (matrix multiplication) multiplies each cell's `[energy, heat]` row by `w` and sums the two products.
- `as.numeric()` drops matrix dimensions back to a plain vector.
- `tapply()` computes the mean of `score` inside each group (like `aggregate()` for a single vector).

```r
# Score each cell on the discriminant axis and compute group means and midpoint
set.seed(102)
n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
A <- cbind(energy = round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1),
           heat   = round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1))
B <- cbind(energy = round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1),
           heat   = round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1))
S_pool <- ((n - 1) * cov(A) + (n - 1) * cov(B)) / (2 * n - 2)
w <- solve(S_pool, colMeans(B) - colMeans(A))
grp <- factor(rep(c("Standard", "Revised"), each = n),
              levels = c("Standard", "Revised"))
score <- as.numeric(rbind(A, B) %*% w)
round(tapply(score, grp, mean), 2)
round(mean(tapply(score, grp, mean)), 2)
#> Standard  Revised 
#>    -0.07     5.41 
#> [1] 2.67
```

That single combined score (using the unscaled weights `w = (2.547, -3.182)`) places the two recipe averages 5.48 units apart (`-0.07` vs `5.41`), with the midpoint at `2.67`; next we check how cleanly that cutoff separates all 40 cells.

=== step === concept
## Midpoint Separation and Two Guardrails

Now classify each of the 40 cells using that `2.67` midpoint. Here `ifelse()` assigns `"Revised"` whenever `score > mid` and `"Standard"` otherwise, and `table()` cross-tabulates actual versus predicted recipe counts:

```r
# Classify cells at the midpoint score and tabulate actual vs predicted recipes
set.seed(102); n <- 20
z_a <- rnorm(n); z_b <- rnorm(n)
A <- cbind(energy = round(50.0 + 2.5 * z_a + rnorm(n, 0, 0.7), 1),
           heat   = round(40.0 + 2.0 * z_a + rnorm(n, 0, 0.6), 1))
B <- cbind(energy = round(51.1 + 2.5 * z_b + rnorm(n, 0, 0.7), 1),
           heat   = round(39.0 + 2.0 * z_b + rnorm(n, 0, 0.6), 1))
S_pool <- ((n - 1) * cov(A) + (n - 1) * cov(B)) / (2 * n - 2)
w <- solve(S_pool, colMeans(B) - colMeans(A))
grp <- factor(rep(c("Standard", "Revised"), each = n), levels = c("Standard", "Revised"))
score <- as.numeric(rbind(A, B) %*% w)
mid <- mean(tapply(score, grp, mean))
pred <- factor(ifelse(score > mid, "Revised", "Standard"), levels = c("Standard", "Revised"))
table(Actual = grp, Predicted = pred)
#>           Predicted
#> Actual     Standard Revised
#>   Standard       17       3
#>   Revised         0      20
```

Read the table row by row: `17` of `20` `Standard` cells stay on the `Standard` side (with `3` misclassified as `Revised`), and all `20` `Revised` cells land on the `Revised` side. That is `37 / 40 = 92.5%` correct on this same sample.

Keep two guardrails in mind:

- **No double-dipping:** Do not run a fresh `t.test()` on `score` to claim significance, because `w` was fitted to these same 40 rows, which makes the p-value look artificially too small. Trust `manova()` for the p-value.
- **Standardize mixed units:** When outcomes use very different units (such as joules vs degrees C), standardize them first with `scale()` (subtracting each column's mean and dividing by its SD) before comparing weight sizes.

=== step === quiz
## Quick Check: Interpreting MANOVA and Discriminant Weights

Which statements below accurately describe our battery lab findings? Select **all** that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. MANOVA supplies the single joint p-value, and discriminant weights show the exact blend separating the groups without double-dipping on a second t-test.", "no":"Check which statements match what MANOVA and Fisher's discriminant actually guarantee."}
- MANOVA delivers one joint test across correlated outcomes, avoiding separate uncorrected t-tests.
- After fitting discriminant weights on a dataset, running a fresh t-test on the resulting score gives a valid p-value.
- Dividing Fisher's weights by the first weight keeps the same separating line while making the formula easier to read.
- Wilks lambda near 1 indicates strong separation between two groups.
::hint Remember that `w` was estimated from the same 40 cells, and `Wilks = 0.409` left 40.9% unexplained.

=== step === concept
## No Groups? Two Sets of Variables

Now switch to a new lab question with **no group labels at all**. Across 40 production runs, engineers record two manufacturing dials (set `X`) and two cell outcomes (set `Y`):

- **Set X (factory dials):** `press_bar` (electrode pressure, bar) and `bake_c` (oven drying temp, C)
- **Set Y (cell outcomes):** `energy` (Wh) and `heat` (peak temp, C)

Start by inspecting the ordinary pairwise correlations `cor(X, Y)`:

```r
# Inspect pairwise correlations between factory dials X and cell outcomes Y
set.seed(11)
m <- 40
press <- rnorm(m, 120, 10)
bake  <- rnorm(m, 85, 8)
X <- cbind(press_bar = round(press, 1), bake_c = round(bake, 1))
Y <- cbind(
  energy = round(50 + 0.25 * (press - 120) + 0.25 * (bake - 85) + rnorm(m, 0, 1.0), 1),
  heat   = round(40 + 0.14 * (press - 120) - 0.14 * (bake - 85) + rnorm(m, 0, 1.5), 1)
)
round(cor(X, Y), 3)
#>           energy   heat
#> press_bar  0.644  0.486
#> bake_c     0.681 -0.592
```

Every single number looks only moderate (absolute correlation `|r|` between `0.486` and `0.681`). Turning `press_bar` up boosts *both* energy and heat, while turning `bake_c` up boosts energy *and lowers* heat, so watching one dial at a time blurs how strongly the two sets move together as wholes.

=== step === concept
## Fitting cancor() and Reading the Two Canonical Pairs

**Canonical correlation analysis** (`cancor()` in base R) finds a weighted blend of set `X` and a weighted blend of set `Y` whose correlation is as large as possible. Because both sets hold `2` columns here, `cancor()` returns `min(2, 2) = 2` canonical pairs.

We also call `apply(..., 2, sd)` (computes the SD of each column, where `2` means columns) on both `X` and `Y` to check whether variables within each matrix sit on comparable spreads:

```r
# Fit cancor() between factory dials X and outcomes Y and check column SDs
set.seed(11)
m <- 40
press <- rnorm(m, 120, 10)
bake  <- rnorm(m, 85, 8)
X <- cbind(press_bar = round(press, 1), bake_c = round(bake, 1))
Y <- cbind(
  energy = round(50 + 0.25 * (press - 120) + 0.25 * (bake - 85) + rnorm(m, 0, 1.0), 1),
  heat   = round(40 + 0.14 * (press - 120) - 0.14 * (bake - 85) + rnorm(m, 0, 1.5), 1)
)
cc <- cancor(X, Y)
round(cc$cor, 3)
round(apply(X, 2, sd), 2)
round(apply(Y, 2, sd), 2)
#> [1] 0.946 0.757
#> press_bar    bake_c 
#>      7.74      7.63 
#> energy   heat 
#>   3.06   2.39 
```

Look at that jump in `cc$cor`: no single pairwise correlation exceeded `0.681`, yet Pair 1 hits **0.946**, and Pair 2 hits **0.757**, capturing the remaining cross-set link uncorrelated with Pair 1.

Within each matrix, the spreads are comparable (`7.74` vs `7.63` inside `X`, and `3.06` vs `2.39` inside `Y`), so the weights you inspect next will read cleanly. When variables inside a matrix use wildly different scales, standardize with `scale()` before comparing weight sizes.

=== step === quiz
## Quick Check: Why cancor() Beat Every Single Pair

Every single pairwise correlation between `X` and `Y` stayed at or below `0.681`, yet `cc$cor` jumped to `0.946`. Why did `cancor()` find a much stronger link?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Combining both dials in X and both outcomes in Y lets opposite effects cancel and uncovers the joint link.", "no":"Check what cancor() compares: it pairs a weighted blend of X with a weighted blend of Y, not one raw column at a time."}
- It drops the factory dial with the smaller standard deviation before correlating.
- It pairs a weighted blend of X with a weighted blend of Y instead of checking one column against one column.
- It tests only the largest pairwise correlation and multiplies it by the number of columns.
::hint Compare what `cor(X, Y)` puts on each side versus what `cancor(X, Y)` puts on each side.
::hint Ask how a weighted sum of `press_bar` and `bake_c` behaves differently from checking either dial alone.

=== step === concept
## Reading Canonical Weights (Pair 1 and Pair 2)

Now print the weight matrices `cc$xcoef` and `cc$ycoef`. Column `[,1]` holds **Pair 1** (`r = 0.946`) and column `[,2]` holds **Pair 2** (`r = 0.757`):

```r
# Print canonical weights for Pair 1 ([,1]) and Pair 2 ([,2])
set.seed(11); m <- 40
press <- rnorm(m, 120, 10)
bake  <- rnorm(m, 85, 8)
X <- cbind(press_bar = round(press, 1), bake_c = round(bake, 1))
Y <- cbind(
  energy = round(50 + 0.25 * (press - 120) + 0.25 * (bake - 85) + rnorm(m, 0, 1.0), 1),
  heat   = round(40 + 0.14 * (press - 120) - 0.14 * (bake - 85) + rnorm(m, 0, 1.5), 1)
)
cc <- cancor(X, Y)
round(cc$xcoef, 4)
round(cc$ycoef, 4)
#>              [,1]    [,2]
#> press_bar -0.0146 -0.0147
#> bake_c    -0.0152  0.0145
#>           [,1]    [,2]
#> energy -0.0524 -0.0048
#> heat   -0.0011 -0.0674
```

Look at the two columns printed above:

- **Pair 1** (`[, 1]`): both dials carry matching negative weights (`-0.0146` and `-0.0152`), paired with `-0.0524` on `energy` and almost zero (`-0.0011`) on `heat`.
- **Pair 2** (`[, 2]`): the dials carry opposite signs (`-0.0147` vs `0.0145`), paired with `-0.0674` on `heat` and near-zero (`-0.0048`) on `energy`.

Compare weights within each matrix rather than across `xcoef` and `ycoef`, because `X` and `Y` are separate variable sets scaled independently (`SD ~ 7.7` inside `X` vs `~ 2.7` inside `Y`).

Also note that the overall sign of any column pair is arbitrary: multiplying both `xcoef[, 1]` and `ycoef[, 1]` (or both `[, 2]` columns) by `-1` leaves the positive correlation completely unchanged. Flip both columns' signs on the next slide to read what these weights tell the lab.

=== step === concept
## Interpreting the Sign-Flipped Pairs

Multiplying both columns of `xcoef` and `ycoef` by `-1` makes the positive direction of both pairs read straight off the table:

| Matrix | Variable | Pair 1 (`r = 0.946`) | Pair 2 (`r = 0.757`) |
| --- | --- | --- | --- |
| `X` (dials) | `press_bar` | `+0.0146` | `+0.0147` |
| `X` (dials) | `bake_c` | `+0.0152` | `-0.0145` |
| `Y` (outcomes) | `energy` | `+0.0524` | `+0.0048` |
| `Y` (outcomes) | `heat` | `+0.0011` | `+0.0674` |

Recall the dial pattern: `press_bar` raises both `energy` and `heat`, while `bake_c` raises `energy` and lowers `heat`.

- **Pair 1** (`r = 0.946`): adding `press_bar` (`+0.0146`) and `bake_c` (`+0.0152`) cancels their opposite pulls on `heat` and links straight to `energy` (`+0.0524` vs `+0.0011`).
- **Pair 2** (`r = 0.757`): subtracting `bake_c` (`-0.0145`) from `press_bar` (`+0.0147`) cancels their shared boost on `energy` and links straight to `heat` (`+0.0674` vs `+0.0048`).

=== step === concept
## Verifying cor(u1, v1) = 0.946 in Base R

You can confirm directly that Pair 1's canonical correlation is just an ordinary correlation between two weighted scores, `u1` and `v1`.

Here `scale(X, center = cc$xcenter, scale = FALSE)` subtracts each column's stored mean without dividing by its SD, matching how `cancor()` centers both sets before multiplying by the weights:

```r
# Build first canonical score pair u1 and v1 and verify cor(u1, v1)
set.seed(11); m <- 40
press <- rnorm(m, 120, 10)
bake  <- rnorm(m, 85, 8)
X <- cbind(press_bar = round(press, 1), bake_c = round(bake, 1))
Y <- cbind(
  energy = round(50 + 0.25 * (press - 120) + 0.25 * (bake - 85) + rnorm(m, 0, 1.0), 1),
  heat   = round(40 + 0.14 * (press - 120) - 0.14 * (bake - 85) + rnorm(m, 0, 1.5), 1)
)
cc <- cancor(X, Y)
u1 <- as.numeric(scale(X, center = cc$xcenter, scale = FALSE) %*% cc$xcoef[, 1])
v1 <- as.numeric(scale(Y, center = cc$ycenter, scale = FALSE) %*% cc$ycoef[, 1])
round(cor(u1, v1), 3)
#> [1] 0.946
```

The output prints `[1] 0.946`, matching `cc$cor[1]` exactly. The canonical correlation between `X` and `Y` is simply the correlation between those two weighted linear combinations.

=== step === quiz
## Order the Steps: Inspecting a Canonical Correlation

Put these four actions in the right order for running and reading a canonical correlation analysis on two continuous variable sets `X` and `Y`.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last:", "ok":"Clean workflow. Start with single pairs so you can see how much stronger the joint canonical link really is.", "no":"Inspect raw pairwise correlations first, fit cancor(X, Y), compare cc$cor, then interpret the variable weights."}
- Inspect the single pairwise correlations with cor(X, Y)
- Fit cancor(X, Y) to compute canonical correlations and coefficients
- Compare cc$cor against the largest single pairwise correlation
- Read cc$xcoef and cc$ycoef to see which variables form each blend
::hint Check what baseline you need before calling `cancor(X, Y)`, and what you check before interpreting weights.

=== step === tryit
## Try It: Connect Slurry Dials to Film Metrics

In the coating stage, engineers record two mixing dials (`X_mix`: `mix_rpm` and `chill_c`) and two film measurements (`Y_film`: `thick` and `resist`) across 35 runs. Every single pairwise correlation sits below `0.70`.

Complete the blanks to run `cancor()` on `X_mix` and `Y_film`, save the result in `cc`, and print the rounded canonical correlations from `cc`.

```r
# Link slurry mixing dials X_mix to film metrics Y_film using cancor()
set.seed(1)
m <- 35
mix_rpm <- round(rnorm(m, 300, 30), 1)
chill_c <- round(rnorm(m, 15, 3), 1)
X_mix  <- cbind(mix_rpm = mix_rpm, chill_c = chill_c)
Y_film <- cbind(
  thick  = round(80 + 0.12 * (mix_rpm - 300) + 1.2 * (chill_c - 15) + rnorm(m, 0, 1.6), 1),
  resist = round(12 + 0.04 * (mix_rpm - 300) - 0.4 * (chill_c - 15) + rnorm(m, 0, 0.6), 2)
)
cc <- ____
round(cc$____, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cc[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cc[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cc[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?cancor\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*X_mix\\s*[)]|X_mix)\\s*,\\s*(?:y\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*Y_film\\s*[)]|Y_film)|(?:y\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*Y_film\\s*[)]|Y_film)\\s*,\\s*(?:x\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*X_mix\\s*[)]|X_mix))\\s*[)])|[(]\\s*(?:(?:stats::)?cancor\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*X_mix\\s*[)]|X_mix)\\s*,\\s*(?:y\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*Y_film\\s*[)]|Y_film)|(?:y\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*Y_film\\s*[)]|Y_film)\\s*,\\s*(?:x\\s*=\\s*)?(?:(?:base::)?scale\\s*[(]\\s*X_mix\\s*[)]|X_mix))\\s*[)])\\s*[)])[ \\t]*(?:;[ \\t]*(?:[^#\\n]*;[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)[ \\t]*(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*cc\\$cor(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|cc\\$cor)\\s*[)]|(?:[A-Za-z.][\\w.]*\\s*(?:<-|=)\\s*)?(?:(?:base::)?round\\s*[(]\\s*cc\\$cor(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|cc\\$cor))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! The canonical correlations jump to 0.964 and 0.957, far above every single pairwise correlation (max 0.696).", "no":"Assign cancor(X_mix, Y_film) to cc, then print round(cc$cor, 3)."}
::hint `cancor()` takes two numeric matrices: `X_mix` and `Y_film`.
::hint The correlations live inside the `cor` element of `cc`.
::solution
```r
# Link slurry mixing dials X_mix to film metrics Y_film using cancor()
set.seed(1)
m <- 35
mix_rpm <- round(rnorm(m, 300, 30), 1)
chill_c <- round(rnorm(m, 15, 3), 1)
X_mix  <- cbind(mix_rpm = mix_rpm, chill_c = chill_c)
Y_film <- cbind(
  thick  = round(80 + 0.12 * (mix_rpm - 300) + 1.2 * (chill_c - 15) + rnorm(m, 0, 1.6), 1),
  resist = round(12 + 0.04 * (mix_rpm - 300) - 0.4 * (chill_c - 15) + rnorm(m, 0, 0.6), 2)
)
cc <- cancor(X_mix, Y_film)
round(cc$cor, 3)
#> [1] 0.964 0.957
```

=== step === concept
## Three Lenses on Correlated Outcomes

You now have one unified mental model: whenever variables move together, looking at weighted combinations instead of single columns reveals structure that one-at-a-time checks miss. Pick the lens that matches the shape of your question:

<img src="www/lesson-diagrams/Several-Outcomes-at-Once/three-lenses.svg" alt="Comparison diagram of MANOVA, Discriminant Analysis, and Canonical Correlation showing variable roles and arrows" class="lesson-diagram">

| Method | Input and output shape | Core question | Base R tool |
| --- | --- | --- | --- |
| MANOVA | Groups to multiple outcomes | Do the group centers differ jointly? | `manova(cbind(...) ~ group)` |
| Discriminant Analysis | Multiple outcomes to groups | Which blend best separates the groups? | `solve(S_pool, d_mean)` |
| Canonical Correlation | Continuous set X to continuous set Y | Which pair of blends links two sets? | `cancor(X, Y)` |

=== step === quiz
## Match Each Lab Question to Its Lens

Match each battery lab question to the multivariate method built to answer it.

::match {"gate":true, "prompt":"Pair each question with the right method:", "pairs":[["Do Standard and Revised differ overall across energy, heat, and cycle life?","MANOVA"],["Which weighted mix of energy and heat best separates Standard from Revised?","Discriminant Analysis"],["How strongly do two factory settings connect as a group to two cell outcomes?","Canonical Correlation"]], "ok":"All three matched. Start from the shape of your variables: groups to outcomes, outcomes to groups, or two continuous blocks.", "no":"Look at whether you have group labels (testing differences vs finding separating weights) or two continuous variable sets."}
::hint Ask which question asks for a test, which asks for separating weights, and which has no group labels at all.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation: manova()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/manova.html) for formula syntax and fitting multivariate analysis of variance models in base R.
- [R stats documentation: summary.manova()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/summary.manova.html) for Wilks, Pillai, Hotelling-Lawley, and Roy multivariate test statistics.
- [R stats documentation: cancor()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cancor.html) for computing canonical correlations and coefficients between two numeric matrices.
- [Penn State STAT 505: Applied Multivariate Statistical Analysis](https://online.stat.psu.edu/stat505/) for worked guides on MANOVA, discriminant analysis, and canonical correlation.

=== step === complete
## Lesson Complete

You can now explain why separate t-tests on correlated outcomes both inflate false-positive risk and miss diagonal shifts, and test groups jointly using `manova()` with `test = "Wilks"`. You also computed Fisher's linear discriminant weights in base R to see which outcome blend drives group separation, and ran `cancor()` to reveal strong cross-set links between continuous blocks.
