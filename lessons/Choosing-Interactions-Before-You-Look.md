---
title: "Regression Modeling Strategies Lesson 3: Pre-Specifying Regression Interactions"
slug: "Choosing-Interactions-Before-You-Look"
description: "See why scanning all pairwise regression interactions creates false subgroup hits and inflated slopes, and learn to gate a small pre-specified set with a pooled chunk F-test in base R."
catalog_blurb: "Lock key interaction pairs before looking to stop false discoveries"
curriculum_id: "4.70.3"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "3"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "Fitting-a-Curve-Without-Guessing-Its-Shape.html"
course_next: "Paying-a-Penalty-to-Get-a-Better-Model.html"
post_type: "LESSON"
lesson_access: "pro"
webr: true
mathjax: true
target_minutes: "14"
---

=== step === cover
## Pre-Specifying Regression Interactions

<img src="www/lesson-scenes/Choosing-Interactions-Before-You-Look.svg" alt="Minimalist hinged knee-rehab goniometer lying flat with an arc of uniform dots, where a magnifying lens zooms in on one amber dot while the companion cohort arm stays level" class="lesson-scene-img">

Last quarter, an outpatient physical-therapy clinic tracked 180 patients through an 8-week knee-rehab program, recording 10 routine patient and schedule measures alongside final mobility scores.

Without picking any hypothesis beforehand, the analyst scanned all 45 possible two-way combinations, spotlighted a flashy subgroup result (p-value = 0.004), and reorganized clinic scheduling around it.

Six months later, on 180 fresh patients, that subgroup effect vanished completely (p-value = 0.98).

When you search dozens of interaction pairs after looking at the data, how often does pure noise manufacture a convincing discovery, and how do you lock a trustworthy plan before you peek?

=== step === concept
## Meet the Knee-Rehab Dataset

The clinic measures each patient's week-8 **mobility score** on a 0 to 100 scale (higher is better; average near 68) using 10 intake and program predictors:

| Group | Predictors |
|---|---|
| Patient profile | `age` (years), `bmi`, `baseline` (week-0 mobility), `strength` (quad score), `pain` (0 to 10) |
| Habits and schedule | `sleep` (hours/night), `home_ex` (days/week), `sessions` (clinic visits), `brace` (0/1: no/yes), `cohort` (0/1: intake wave) |

A **main effect** assumes each extra clinic session adds the same mobility gain for every patient. A **pairwise interaction** lets that slope change across a second predictor, like `sessions` paired with `sleep`.

For example, suppose an extra session adds 0.9 points for someone sleeping 7 hours. With a negative `sessions:sleep` interaction of -0.5, an 8-hour sleeper gains `0.9 - 0.5 = 0.4` points per extra session, while a 6-hour sleeper gains `0.9 + 0.5 = 1.4` points.

=== step === concept
## Why Pairs Multiply Faster Than Predictors

The `sessions:sleep` example is just one pair out of many; before writing any code, count how many unique pairs emerge from a small list of predictors.

- With 3 predictors (`A`, `B`, `C`), there are **3 pairs**: `AB`, `AC`, `BC`.
- With 4 predictors, there are **6 pairs**.
- With 5 predictors, there are **10 pairs**.

Each new predictor pairs with every predictor already in the model. In general, $p$ predictors create:

$$\text{Pairs} = \frac{p(p - 1)}{2}$$

Notice the symbol separation we will keep all lesson: $p$ counts **predictors**, while we always write **p-value** in full for significance probabilities.

<img src="www/lesson-diagrams/Choosing-Interactions-Before-You-Look/pair-explosion.svg" alt="Line chart comparing linear predictor count p against quadratic pairwise interaction count p times p minus 1 over 2 from 0 to 20 predictors, highlighting 10 predictors yielding 45 pairs and 20 predictors yielding 190 pairs" class="lesson-diagram">

=== step === quiz
## Quick Check: Counting Candidate Pairs

Suppose the clinic adds two intake measurements next year, bringing the total from $p = 10$ to $p = 12$ predictors. Slide to the number of candidate pairwise interactions.

::slider-guess {"gate":true, "min":12, "max":120, "step":2, "start":24, "answer":66, "tol":2, "label":"Candidate pairs for 12 predictors", "unit":" pairs", "ok":"Spot on: 12 times 11 divided by 2 equals 66 pairs. Adding just 2 predictors added 21 extra interaction tests.", "no":"Plug p = 12 into p times (p minus 1) divided by 2. Notice it jumps far past 45."}
::hint Multiply 12 by 11 first, because each predictor cannot pair with itself.
::hint Divide that product by 2 so you do not count A:B and B:A twice.

=== step === concept
## Listing Every Pair in Base R

Two built-in base R functions make the pair count concrete: `choose(p, 2)` counts unique pairs, and `combn(vars, 2)` lists every 2-item pair as a column of a matrix.

In the snippet below, `apply(pairs[, 1:6], 2, paste, collapse = ":")` runs `paste(..., collapse = ":")` down each of the first 6 columns (the `2` selects columns rather than rows).

```r
# Count and list all pairwise interactions across 10 clinic predictors
vars <- c("age", "bmi", "baseline", "sessions", "strength",
          "pain", "sleep", "home_ex", "brace", "cohort")
p <- length(vars)
choose(p, 2)
#> [1] 45

pairs <- combn(vars, 2)
apply(pairs[, 1:6], 2, paste, collapse = ":")
#> [1] "age:bmi"      "age:baseline" "age:sessions" "age:strength" "age:pain"
#> [6] "age:sleep"
```

The printed output confirms **45 unique pairs** in total, starting with `age` paired against the next six predictors (`age:bmi` through `age:sleep`).

Adding `(.)^2` in an `lm()` formula tells R to expand every predictor as a main effect plus all 45 colon-joined pairs (`x1:x2`). For 10 predictors on 180 patients, that single model jumps from 11 parameters (intercept plus 10 main effects) to **56 parameters** (11 plus 45 pairs).

=== step === concept
## Build the Null Clinic Cohort in Base R

Let us recreate the clinic's opening disaster using data with **zero real interactions**. Every patient's mobility score comes strictly from additive main effects plus random noise (`rnorm`), capped inside 0 to 100 with `pmin()` and `pmax()`.

In `make_clinic()`, `beta_bs = 0` acts as a switch for an optional `baseline:sessions` interaction; we keep it turned off at `0` here and flip it on later when we test a real effect.

```r
# Helper to simulate 180 clinic patients (beta_bs = 0 means zero true interactions)
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(4)
clinic1 <- make_clinic(180, beta_bs = 0)
round(head(clinic1, 3), 1)
#>   age  bmi baseline sessions strength pain sleep home_ex brace cohort mobility
#> 1  57 22.9     59.6        8     76.2  3.7   7.5       1     0      0     78.2
#> 2  50 27.3     59.0       12     73.5  6.2   7.3       5     1      1     82.1
#> 3  64 28.5     37.7       12     68.2  5.5   6.6       4     1      1     67.3
```

Patient 1 is 57 years old with baseline mobility `59.6`, attended `8` sessions, and finished at week-8 mobility `78.2`; all 180 rows come from pure additive main effects plus noise.

=== step === concept
## Watch Pure Noise Manufacture a Hit

Now fit the full 45-interaction model `lm(mobility ~ (.)^2, data = clinic1)` on that exact `seed = 4` null cohort and inspect the smallest interaction p-values.

In the code below, `grep(":", rownames(cf1))` picks out only the 45 interaction rows. Then `sum(cf1[rows, 4] < 0.05)` counts how many fall below 0.05 (counting `TRUE` as `1` and `FALSE` as `0`, where column `4` is `Pr(>|t|)`), and `order(...)[1:4]` picks the 4 smallest p-values.

```r
# Rebuild cohort 1 (zero true interactions) and scan all 45 pairs
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(4)
clinic1 <- make_clinic(180, beta_bs = 0)
m_all <- lm(mobility ~ (.)^2, data = clinic1)
cf1 <- summary(m_all)$coefficients
rows <- grep(":", rownames(cf1))
sum(cf1[rows, 4] < 0.05)
#> [1] 4
round(cf1[rows[order(cf1[rows, 4])[1:4]], c(1, 2, 4)], 4)
#>                Estimate Std. Error Pr(>|t|)
#> sessions:sleep  -0.5381     0.1841   0.0041
#> pain:sleep      -0.9825     0.3490   0.0057
#> age:sessions    -0.0485     0.0204   0.0191
#> strength:pain    0.0736     0.0323   0.0246
```

Four separate pairs flash below 0.05 even though **every true interaction is exactly zero**. The loudest fluke, `sessions:sleep`, looks convincing at `-0.5381` (p-value = `0.0041`).

=== step === quiz
## Predict What Happens in the Next Cohort

Now suppose the clinic draws a second, independent cohort of 180 patients from the **exact same** main-effects process (`clinic2 <- make_clinic(180, beta_bs = 0)`) and checks `sessions:sleep` again.

::predict {"correct":3, "gate":true, "code":"cf2 <- summary(lm(mobility ~ (.)^2, data = clinic2))$coefficients\nround(cf2[\"sessions:sleep\", c(1, 2, 4)], 4)", "ok":"Right: the estimated slope collapses to 0.0060 with a p-value of 0.9761. The first-cohort hit was pure noise selected because it looked biggest among 45 tries.", "no":"Remember the true interaction in make_clinic() is zero. A fluke chosen for being extreme in cohort 1 resets back around zero on fresh data."}
- Estimate stays near -0.54 with a p-value below 0.01
- Estimate shrinks roughly in half to about -0.27 with a p-value near 0.05
- Estimate collapses near 0 with a large p-value
::hint Ask yourself what the true value of sessions:sleep equals inside make_clinic() when beta_bs = 0.
::hint In a brand-new sample, the noise that pushed sessions:sleep to -0.5381 is gone.

=== step === concept
## Play With the Multiple-Testing Trap

Cohort 1 handed us 4 false hits at once. To see why, start with the simpler benchmark of $k$ independent null tests; next we will test correlated regression pairs directly.

With 2 independent null tests at a 0.05 cutoff, both stay quiet `0.95 * 0.95 = 0.9025` of the time, leaving a **9.8%** false-alarm chance. With 3 tests, all three stay quiet `0.95^3 = 0.8574` of the time, pushing the false-alarm chance to **14.3%**.

In general, the chance of **at least one false alarm** across $k$ independent null tests is:

$$\text{FWER} = 1 - (1 - 0.05)^k$$

For our 10-predictor clinic, $k = 45$, giving $\text{FWER} = 1 - 0.95^{45} = 0.901$ (90.1%).

Drag the slider below from **k = 45** down to **k = 3** to watch 4,000 simulated studies drop from 89.7% false hits to 13.4%. Then toggle **Bonferroni** or **Holm** to see post-hoc correction pull the error rate back to 5%; inside the runnable R snippet, change `k <- 14` to `45` to compare.

::widget multiplicity-sim {"kMax":45, "kStart":45, "alpha":0.05, "nStudies":4000, "corrections":["none","bonferroni","holm"], "seed":29, "study":1}

=== step === quiz
## Match Test Counts to False-Positive Risk

Assume zero real interactions exist and you run $k$ independent tests at an uncorrected 0.05 cutoff. Match each family size to its theoretical chance of triggering at least one false hit.

::match {"gate":true, "prompt":"Pair each number of interaction tests with its family-wise false-positive chance (1 minus 0.95^k).", "pairs":[["1 pair chosen beforehand","5.0%"],["3 pairs chosen beforehand (uncorrected)","14.3%"],["10 pairs (5 predictors)","40.1%"],["45 pairs (10 predictors)","90.1%"]], "ok":"Clean match. Notice that even 3 uncorrected pairs almost triple your false-alarm risk from 5.0% to 14.3%, which is why we also gate them together.", "no":"Use 1 minus 0.95 raised to k: at k = 1 it is 5.0%, and each jump in k pushes the chance closer to 100%."}
::hint Try k = 10: 0.95 to the 10th power is roughly 0.60, so 1 minus 0.60 is around 40%.
::hint Even 3 separate tests give 1 minus 0.95^3, just over 14%.

=== step === concept
## Two Hundred Simulated Clinics: Hits and Inflated Slopes

The widget assumed independent p-values, while regression terms share one dataset and one noise estimate. Let us simulate **200 simulated clinics** in base R with **10 standardized predictors** (so every interaction slope shares the same unit) and **zero true interactions**.

<img src="www/lesson-diagrams/Choosing-Interactions-Before-You-Look/winners-curse.webp" alt="Six short uniform kraft-tan pegs along a flat emerald baseline with a dashed horizontal line, beside one ochre-amber peg shooting over three times taller under a hinged slate-charcoal caliper arm" data-caption="Winner's curse: selecting the tallest random noise fluctuation (amber) inflates it roughly three times above typical flat-baseline estimates (tan)." class="lesson-intuition-img">

At the end, `mean(hits >= 1)` averages `TRUE` as `1` and `FALSE` as `0`, giving the share of clinics with at least one false hit.

```r
# Simulate 200 null clinics (10 standardized predictors) to measure hits and slope size
set.seed(42)
n_sim <- 200
hits <- numeric(n_sim)
max_est <- numeric(n_sim)
avg_est <- numeric(n_sim)
med_se <- numeric(n_sim)

for (i in 1:n_sim) {
  X <- matrix(rnorm(180 * 10), nrow = 180, ncol = 10)
  colnames(X) <- paste0("x", 1:10)
  d <- data.frame(y = 68 + 2 * X[, 1] - 1.5 * X[, 2] + 3 * X[, 3] + rnorm(180, 0, 5.5), X)
  cf <- summary(lm(y ~ (.)^2, data = d))$coefficients
  idx <- grep(":", rownames(cf))
  hits[i] <- sum(cf[idx, 4] < 0.05)
  max_est[i] <- max(abs(cf[idx, 1]))
  avg_est[i] <- mean(abs(cf[idx, 1]))
  med_se[i] <- median(cf[idx, 2])
}

round(c(mean_hits = mean(hits), any_hit = mean(hits >= 1),
        avg_abs = median(avg_est), max_abs = median(max_est),
        med_se = median(med_se)), 3)
#> mean_hits   any_hit   avg_abs   max_abs    med_se 
#>     2.145     0.845     0.433     1.281     0.543 
```

Two failures hit at once. First, **84.5%** of null clinics report at least one bogus interaction (averaging **2.145** false hits per study, just under the independent 90.1% curve because all 45 tests share one sample).

Second, **winner's curse inflates effect sizes**: the largest noise slope has a median size of **1.281** mobility points, which is nearly **3 times** a typical null slope (`0.433`) and **2.4 times** the typical standard error (`0.543`), even though the truth is zero.

=== step === tryit
## Hands-On: Count Pairs and Compute False-Alarm Risk

Before learning the cure, compute how fast candidate pairs and family-wise false-alarm risk explode when a clinic grows to `p <- 12` predictors (holding per-test `alpha <- 0.05`).

Replace the two `____` blanks: count the candidate pairs for `p` predictors using `choose()` (or the pairwise formula), then compute the family-wise false-alarm chance across `n_pairs` independent null tests using `alpha`.

```r
# Count pairwise interactions for 12 predictors, then compute FWER
p <- 12
alpha <- 0.05
n_pairs <- ____
fwer <- ____
c(n_pairs = n_pairs, fwer = round(fwer, 3))
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n) *> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(p|alpha|n_pairs|fwer) *(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *\\1 *(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(?:fwer *(?:<-|=)(?![=])[^\\r\\n#;]*\\bn_pairs\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *n_pairs *(?:<-|=)(?![=])|n_pairs *(?:<-|=)(?![=])[^\\r\\n#;]*\\bp\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *p *(?:<-|=)(?![=])|fwer *(?:<-|=)(?![=])[^\\r\\n#;]*\\balpha\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *alpha *(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *p *(?:<-|=) *12L? *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *alpha *(?:<-|=) *0?\\.05 *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *n_pairs *(?:<-|=) *(?:(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|(?:[(] *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12))) *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *(?:[(] *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)))|(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2)|[(] *(?:(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|(?:[(] *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12))) *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *(?:[(] *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)))|(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2)) *[)]) *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *fwer *(?:<-|=) *1 *- *(?:(?:[(] *1 *- *(?:alpha|0?\\.05) *[)]|0?\\.95) *(?:\\^|\\*\\*) *(?:n_pairs|66L?|(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|[(] *(?:n_pairs|66L?|(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) */ *2|(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|0?\\.5 *\\* *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12))) *[)])|[(] *(?:[(] *1 *- *(?:alpha|0?\\.05) *[)]|0?\\.95) *(?:\\^|\\*\\*) *(?:n_pairs|66L?|(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|[(] *(?:n_pairs|66L?|(?:base::)?choose *[(] *(?:p|12) *, *2L? *[)]|(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12)) */ *2|(?:[(] *(?:p|12) */ *2 *[)]|(?:p|12) */ *2) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|0?\\.5 *\\* *(?:(?:p|12) *\\* *(?:[(] *(?:p|12) *- *1 *[)]|11)|(?:[(] *(?:p|12) *- *1 *[)]|11) *\\* *(?:p|12))) *[)]) *[)]) *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work! With 12 predictors there are 66 candidate pairs, and scanning all 66 uncorrected drives the false-alarm rate to 0.966 (96.6%).", "no": "Compute n_pairs using choose(p, 2) or p times (p minus 1) divided by 2, and compute fwer as 1 minus (1 minus alpha) raised to n_pairs rather than typing hard-coded numbers."}
::hint For n_pairs, pass p and 2 into choose() so R computes 12 times 11 over 2.
::hint For fwer, raise (1 - alpha) to the power n_pairs using ^, then subtract that quiet-study probability from 1.
::solution
```r
# Count pairwise interactions for 12 predictors, then compute FWER
p <- 12
alpha <- 0.05
n_pairs <- choose(p, 2)
fwer <- 1 - (1 - alpha)^n_pairs
c(n_pairs = n_pairs, fwer = round(fwer, 3))
```

=== step === concept
## Why Pre-Specification Beats Post-Hoc Penalties

If scanning all 45 pairs uncorrected floods you with false hits, why not just scan all 45 and apply **Holm** or **Bonferroni** afterward?

Because dividing your evidence across 45 tests crushes real, modest interactions too. On a simulated clinic cohort with one built-in interaction we will inspect in a moment, `baseline:sessions` has a true clinical interaction and hits a raw p-value of **0.0019** inside the 45-pair model. Under Holm across 45 pairs, that p-value explodes to **0.0849** and disappears.

Instead of paying a 45-test penalty after the fact, you shrink the question **before** looking at any outcomes: **pre-specification** means locking a short list of theory-backed pairs using domain knowledge alone.

::prose-only contrasts post-hoc correction cost against pre-specification using one concrete preview number

=== step === concept
## Locking Three Pre-Specified Pairs

Before inspecting outcomes or subgroup plots, the clinic's physical therapists nominate just **3 biomechanically motivated pairs** out of 45:

1. `baseline:sessions`: patients starting stiffer may gain more per extra clinic visit than patients already near full mobility (a headroom effect).
2. `age:strength`: stronger quads may buffer age-related gaps in recovery.
3. `pain:home_ex`: high initial pain may dampen the payoff of extra home-exercise days.

Everything else (the remaining 42 pairs) stays out of the confirmatory test.

<img src="www/lesson-diagrams/Choosing-Interactions-Before-You-Look/prespec-gate.svg" alt="Two-lane flowchart comparing an unfiltered 45-pair scan causing false positives or losing power under Holm correction, against locking 3 theory-driven pairs and gating them with one pooled anova chunk F-test before inspecting individual terms" class="lesson-diagram">

=== step === concept
## The Pooled Chunk F-Test (When Nothing Is Real)

Even 3 separate uncorrected tests carry a 14.3% false-alarm rate. To hold the entire locked set at **5%**, we fit `m_main` using `mobility ~ .` (the dot stands for all other columns in `clinic_null`), then build `m_pre` with `update(m_main, . ~ . + ...)` (where `. ~ .` keeps the current outcome and predictors as-is and appends new terms).

<img src="www/lesson-diagrams/Choosing-Interactions-Before-You-Look/chunk-gate.webp" alt="A hinged slate-charcoal goniometer-style clamp with a circular left pivot holds two short kraft-tan blocks and one slightly taller ochre-amber block flat beneath an emerald clasp latch" data-caption="Bundling all three locked pairs under one emerald latch stops a single protruding decoy (amber) from opening the pooled chunk gate." class="lesson-intuition-img">

Then **one pooled 3-df chunk F-test**, `anova(m_main, m_pre)` (3 degrees of freedom because all 3 interaction terms are tested together), asks one joint question: *do these 3 interactions improve the fit together more than chance?* Watch it stop a decoy hit on pure main-effect data (`seed = 26`).

```r
# Gate 3 pre-specified pairs on pure main-effect data (seed 26)
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(26)
clinic_null <- make_clinic(180, beta_bs = 0)
m_main <- lm(mobility ~ ., data = clinic_null)
m_pre <- update(m_main, . ~ . + baseline:sessions + age:strength + pain:home_ex)
anova(m_main, m_pre)
#> Analysis of Variance Table
#>
#> Model 1: mobility ~ age + bmi + baseline + sessions + strength + pain + 
#>     sleep + home_ex + brace + cohort
#> Model 2: mobility ~ age + bmi + baseline + sessions + strength + pain + 
#>     sleep + home_ex + brace + cohort + baseline:sessions + age:strength + 
#>     pain:home_ex
#>   Res.Df    RSS Df Sum of Sq      F Pr(>F)
#> 1    169 4757.4                           
#> 2    166 4630.1  3    127.33 1.5217 0.2108
round(summary(m_pre)$coefficients[c("baseline:sessions", "age:strength", "pain:home_ex"), c(1, 2, 4)], 4)
#>                   Estimate Std. Error Pr(>|t|)
#> baseline:sessions  -0.0016     0.0135   0.9069
#> age:strength        0.0015     0.0029   0.6152
#> pain:home_ex        0.3463     0.1671   0.0398
```

Look closely: `pain:home_ex` alone looks tempting at `p-value = 0.0398`. Yet the pooled 3-df chunk test returns `F = 1.5217`, **p-value = 0.2108**. The gate stays shut, protecting you from reporting a fake interaction.

=== step === quiz
## Quick Check: Reading a Non-Significant Chunk Gate

In a pre-specified workflow with 3 locked pairs, `anova(m_main, m_pre)` returns a pooled p-value of 0.21, while one individual row inside `summary(m_pre)` shows a p-value of 0.04. What should you do next?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Because the pooled chunk test did not clear 0.05, you stop, keep m_main, and avoid promoting the single 0.04 row as a real finding.", "no":"The entire job of the pooled chunk F-test is to stop you from cherry-picking one lucky term when the whole locked bundle is compatible with noise."}
- Report the 0.04 term as confirmed and drop the other two terms
- Stop, report no joint interaction evidence, and keep `m_main`
- Replace the two quiet pairs with two stronger pairs from the full 45-pair scan
::hint Ask why you ran anova(m_main, m_pre) before looking at individual p-values.
::hint At least one p-value below 0.05 across 3 null tests happens 14.3% of the time.

=== step === quiz
## Order the Pre-Specification Workflow

Put these four steps in the exact order that prevents data-dredged interactions.

::reorder {"gate":true, "prompt":"Drag the four steps into the right sequence from planning to interpretation.", "ok":"Exact order. Locking before peeking keeps the hypothesis honest, and the pooled chunk F-test keeps your family-wise error at 5% before you read single rows.", "no":"Start before you touch the outcome column, fit both nested models next, run the single pooled gate, and only then read individual locked terms."}
- Lock a small set of theory-driven pairs before looking at outcome patterns
- Fit the main-effects model and a second model adding only those locked pairs
- Run one pooled anova() chunk F-test comparing the two nested models
- Inspect individual pre-specified terms only if the pooled test clears 0.05
::hint Which step must happen before you even open the mobility plots or p-values?
::hint You cannot run the pooled F-test until both m_main and m_pre are fitted, and you never read individual rows before the gate clears.

=== step === concept
## The Pooled Chunk F-Test When One Pair Is Real

Now watch the exact same 3-pair workflow on a new cohort (`seed = 104`) where `baseline:sessions` is **genuinely real** with `beta_bs = -0.045` (every 10-point drop in baseline mobility boosts the per-session gain by `0.45` points), while `age:strength` and `pain:home_ex` remain zero.

Once `anova(m_main, m_pre)` clears 0.05, we inspect the 3 locked rows and apply `p.adjust(..., method = "holm")` across those 3 to guard against picking a second null term.

```r
# Run the locked 3-pair chunk test when baseline:sessions is genuinely active
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(104)
clinic_real <- make_clinic(180, beta_bs = -0.045)
m_main <- lm(mobility ~ ., data = clinic_real)
m_pre <- update(m_main, . ~ . + baseline:sessions + age:strength + pain:home_ex)
anova(m_main, m_pre)
#> Analysis of Variance Table
#>
#> Model 1: mobility ~ age + bmi + baseline + sessions + strength + pain + 
#>     sleep + home_ex + brace + cohort
#> Model 2: mobility ~ age + bmi + baseline + sessions + strength + pain + 
#>     sleep + home_ex + brace + cohort + baseline:sessions + age:strength + 
#>     pain:home_ex
#>   Res.Df    RSS Df Sum of Sq      F   Pr(>F)   
#> 1    169 5124.9                                
#> 2    166 4774.1  3    350.77 4.0656 0.008084 **
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
tab <- summary(m_pre)$coefficients[c("baseline:sessions", "age:strength", "pain:home_ex"), c(1, 2, 4)]
round(cbind(tab, p_holm = p.adjust(tab[, 3], method = "holm")), 4)
#>                   Estimate Std. Error Pr(>|t|) p_holm
#> baseline:sessions  -0.0368     0.0126   0.0040 0.0121
#> age:strength        0.0077     0.0047   0.1055 0.2110
#> pain:home_ex        0.0851     0.1999   0.6708 0.6708
```

The pooled gate clears cleanly (`F = 4.0656`, **p-value = 0.0081**). Inside the Holm-adjusted table, `age:strength` (`0.2110`) and `pain:home_ex` (`0.6708`) stay quiet while `baseline:sessions` clears at **0.0121**.

=== step === concept
## Translate the Interaction Into Clinic Units

A significant interaction coefficient (`-0.0368`) is hard to picture on its own, so translate it into a 95% confidence interval (`confint()`) and concrete per-session slopes.

Because `lm()` fits uncentered `baseline`, `coef(m_pre)` gives the per-session mobility gain at baseline score `x` via `b["sessions"] + b["baseline:sessions"] * x`, which we evaluate at `40` (stiff knee) and `60` (more mobile knee).

```r
# Rebuild the seed = 104 cohort and translate baseline:sessions into clinic units
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(104)
clinic_real <- make_clinic(180, beta_bs = -0.045)
m_main <- lm(mobility ~ ., data = clinic_real)
m_pre <- update(m_main, . ~ . + baseline:sessions + age:strength + pain:home_ex)

round(confint(m_pre)["baseline:sessions", ], 4)
#>   2.5 %  97.5 % 
#> -0.0617 -0.0119 
b <- coef(m_pre)
round(b["sessions"] + b["baseline:sessions"] * c(40, 60), 2)
#> [1] 1.44 0.70
```

The 95% confidence interval spans `-0.0617` to `-0.0119`, confirming a negative interaction. In plain clinic units, one extra session adds **1.44 mobility points** for a stiff knee starting at 40, versus **0.70 points** for a more mobile knee starting at 60.

=== step === concept
## Why Pre-Specifying Rescued the Real Effect

Run the exact same `seed = 104` dataset through an unfiltered 45-pair scan and compare the two results side by side. Note that `unname()` simply strips the variable name label so the summary vector prints cleanly under `raw_p` and `holm_45`.

```r
# Compare an unfiltered 45-pair scan against the locked 3-pair test (seed 104)
make_clinic <- function(n = 180, beta_bs = 0) {
  d <- data.frame(
    age = round(rnorm(n, 55, 10)),
    bmi = round(rnorm(n, 27, 4), 1),
    baseline = round(rnorm(n, 50, 10), 1),
    sessions = round(rnorm(n, 12, 3)),
    strength = round(rnorm(n, 60, 12), 1),
    pain = round(rnorm(n, 5, 1.5), 1),
    sleep = round(rnorm(n, 7, 1), 1),
    home_ex = round(pmin(7, pmax(0, rnorm(n, 4, 1.5)))),
    brace = rbinom(n, 1, 0.5),
    cohort = rbinom(n, 1, 0.5)
  )
  mu <- 68 - 0.12 * (d$age - 55) - 0.25 * (d$bmi - 27) +
    0.55 * (d$baseline - 50) + 0.90 * (d$sessions - 12) +
    0.18 * (d$strength - 60) - 0.80 * (d$pain - 5) +
    0.40 * (d$sleep - 7) + 0.65 * (d$home_ex - 4) +
    d$brace - 0.5 * d$cohort +
    beta_bs * (d$baseline - 50) * (d$sessions - 12)
  d$mobility <- pmin(100, pmax(0, round(mu + rnorm(n, 0, 5.5), 1)))
  d
}

set.seed(104)
clinic_real <- make_clinic(180, beta_bs = -0.045)
cf_all <- summary(lm(mobility ~ (.)^2, data = clinic_real))$coefficients
p_all <- cf_all[grep(":", rownames(cf_all)), 4]
round(sort(p_all[p_all < 0.05]), 4)
#> baseline:sessions        bmi:cohort     baseline:pain 
#>            0.0019            0.0276            0.0386 
round(c(raw_p = unname(p_all["baseline:sessions"]),
        holm_45 = unname(p.adjust(p_all, method = "holm")["baseline:sessions"])), 4)
#>   raw_p holm_45 
#>  0.0019  0.0849 
```

Fitting all 45 interactions together on the same `seed = 104` cohort shifts `baseline:sessions`'s raw p-value slightly from `0.0040` to `0.0019`, yet paying the 45-test Holm penalty still destroys it.

| Workflow on the same cohort | `baseline:sessions` after Holm | Extra uncorrected hits (raw p-value < 0.05, if unadjusted) |
|---|---|---|
| Pre-specified 3-pair gate | **0.0121** (caught!) | 0 |
| All-45 scan with Holm(45) | **0.0849** (missed!) | 2 (`bmi:cohort`, `baseline:pain`) |

Holm(45) clears those 2 false hits only by killing the real effect too. Pre-specification keeps both protection against bogus hits **and** power to spot the real effect.

=== step === tryit
## Hands-On: Run the Pooled Chunk F-Test

Suppose the clinic had locked just **two** pairs before looking at the `seed = 104` cohort (where `baseline:sessions` is active at `-0.045`): `baseline:sessions` and `age:strength`.

Fill the two `____` blanks to fit `m_pre` with `update(m_main, . ~ . + ...)` (or `lm()`), adding only those two interaction terms, and then compare `m_main` against `m_pre` using `anova()`.

```r
# Build the clinic cohort and fit the main-effects baseline model
set.seed(104)
clinic <- data.frame(
  age = round(rnorm(180, 55, 10)),
  bmi = round(rnorm(180, 27, 4), 1),
  baseline = round(rnorm(180, 50, 10), 1),
  sessions = round(rnorm(180, 12, 3)),
  strength = round(rnorm(180, 60, 12), 1),
  pain = round(rnorm(180, 5, 1.5), 1),
  sleep = round(rnorm(180, 7, 1), 1),
  home_ex = round(pmin(7, pmax(0, rnorm(180, 4, 1.5)))),
  brace = rbinom(180, 1, 0.5),
  cohort = rbinom(180, 1, 0.5)
)
mu <- 68 - 0.12 * (clinic$age - 55) - 0.25 * (clinic$bmi - 27) +
  0.55 * (clinic$baseline - 50) + 0.90 * (clinic$sessions - 12) +
  0.18 * (clinic$strength - 60) - 0.80 * (clinic$pain - 5) +
  0.40 * (clinic$sleep - 7) + 0.65 * (clinic$home_ex - 4) +
  clinic$brace - 0.5 * clinic$cohort -
  0.045 * (clinic$baseline - 50) * (clinic$sessions - 12)
clinic$mobility <- pmin(100, pmax(0, round(mu + rnorm(180, 0, 5.5), 1)))
m_main <- lm(mobility ~ ., data = clinic)

# Add the two locked interactions and run one pooled chunk F-test
m_pre <- update(m_main, . ~ . + ____)
____
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n) *> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(m_main|m_pre) *(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *\\1 *(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(?:m_pre *(?:<-|=)(?![=])[^\\r\\n#;]*\\bm_main\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *m_main *(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *m_main *(?:<-|=) *(?:stats::)?lm *[(] *(?:(?:formula *= *)?mobility *~ *\\. *, *(?:data *= *)?clinic|data *= *clinic *, *(?:formula *= *)?mobility *~ *\\.) *[)] *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *m_pre *(?:<-|=) *(?=[^\\r\\n#;]*(?:baseline *[:*] *sessions|sessions *[:*] *baseline))(?=[^\\r\\n#;]*(?:age *[:*] *strength|strength *[:*] *age))(?:(?:stats::)?update *[(] *(?:(?:object *= *)?m_main *, *(?:formula\\. *= *)?\\. *~ *\\. *\\+ *)(?:[(] *(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age))) *[)]|(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)))) *[)]|(?:stats::)?update *[(] *formula\\. *= *\\. *~ *\\. *\\+ *(?:[(] *(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age))) *[)]|(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)))) *, *object *= *m_main *[)]|(?:stats::)?lm *[(] *(?:formula *= *)?mobility *~ *\\. *\\+ *(?:[(] *(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age))) *[)]|(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)))) *, *(?:data *= *)?clinic *[)]|(?:stats::)?lm *[(] *data *= *clinic *, *(?:formula *= *)?mobility *~ *\\. *\\+ *(?:[(] *(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age))) *[)]|(?:(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *\\+ *(?:[(] *(?:(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)) *[)]|(?:baseline *[:*] *sessions|sessions *[:*] *baseline)|(?:age *[:*] *strength|strength *[:*] *age)))) *[)]) *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(?:(?:base::)?print *[(] *(?:stats::)?anova *[(] *(?:m_main *, *m_pre|m_pre *, *m_main)(?: *, *test *= *(?:\"F\"|\\x27F\\x27))? *[)] *[)]|(?:[A-Za-z.][\\w.]* *(?:<-|=) *)?(?:stats::)?anova *[(] *(?:m_main *, *m_pre|m_pre *, *m_main)(?: *, *test *= *(?:\"F\"|\\x27F\\x27))? *[)]) *(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)? *(?:[A-Za-z.][\\w.]* *(?:<-|=) *)?(?:(?:base::)?print *[(] *)?(?:stats::)?anova *[(][^\\r\\n)]*\\bm_pre\\b[^\\r\\n)]*[)](?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?) *m_pre *(?:<-|=)(?![=]))[\\s\\S]*$", "gate": true, "ok": "Great job! The 2-df pooled chunk F-test reports F = 6.0373 with a p-value of 0.0029, cleanly validating that the locked bundle adds real explanatory power.", "no": "Keep m_main defined with lm(mobility ~ ., data = clinic), add exactly baseline:sessions and age:strength inside update(m_main, . ~ . + ...), then call anova() with both m_main and m_pre."}
::hint Join the two interaction terms with a plus sign: baseline:sessions + age:strength.
::hint Pass the baseline model first and the expanded model second into anova().
::solution
```r
# Build the clinic cohort and fit the main-effects baseline model
set.seed(104)
clinic <- data.frame(
  age = round(rnorm(180, 55, 10)),
  bmi = round(rnorm(180, 27, 4), 1),
  baseline = round(rnorm(180, 50, 10), 1),
  sessions = round(rnorm(180, 12, 3)),
  strength = round(rnorm(180, 60, 12), 1),
  pain = round(rnorm(180, 5, 1.5), 1),
  sleep = round(rnorm(180, 7, 1), 1),
  home_ex = round(pmin(7, pmax(0, rnorm(180, 4, 1.5)))),
  brace = rbinom(180, 1, 0.5),
  cohort = rbinom(180, 1, 0.5)
)
mu <- 68 - 0.12 * (clinic$age - 55) - 0.25 * (clinic$bmi - 27) +
  0.55 * (clinic$baseline - 50) + 0.90 * (clinic$sessions - 12) +
  0.18 * (clinic$strength - 60) - 0.80 * (clinic$pain - 5) +
  0.40 * (clinic$sleep - 7) + 0.65 * (clinic$home_ex - 4) +
  clinic$brace - 0.5 * clinic$cohort -
  0.045 * (clinic$baseline - 50) * (clinic$sessions - 12)
clinic$mobility <- pmin(100, pmax(0, round(mu + rnorm(180, 0, 5.5), 1)))
m_main <- lm(mobility ~ ., data = clinic)

# Add the two locked interactions and run one pooled chunk F-test
m_pre <- update(m_main, . ~ . + baseline:sessions + age:strength)
anova(m_main, m_pre)
```

=== step === concept
## Confirmatory Findings vs. Exploratory Leads

Pre-specification does not forbid curiosity. After you finish testing your locked pairs, you may still spot a surprise among the remaining 42 pairs, like `bmi:cohort` (`0.0276`) on our simulated cohort with one true interaction.

What keeps the analysis honest is a hard label separating two kinds of claims in your report:

| Label | How it entered | How you report it |
|---|---|---|
| **Confirmatory** | Locked before viewing outcomes; cleared `anova(m_main, m_pre)` | Report effect size, 95% CI, and Holm p-value; eligible to guide clinic decisions |
| **Exploratory lead** | Noticed among the remaining 42 pairs after peeking | Adjust across all screened pairs if citing a p-value; flag for testing in a **fresh cohort** |

=== step === quiz
## Check: Disciplined Interaction Reporting

Select every practice below that follows a trustworthy pre-specification workflow.

::multi-select {"gate":true, "correct":[1,3], "ok":"Exactly right. Pre-specification is about honesty on timing: lock choices before peeking, and label surprises discovered later as exploratory leads pending a fresh sample.", "no":"Look for the two choices that preserve the boundary between pre-locked confirmatory tests and post-hoc exploratory findings."}
- Lock 2 or 3 domain-motivated pairs before viewing outcome-by-subgroup plots
- Swap out a quiet pre-specified pair for a surprising all-45 hit and still call it confirmatory
- Label an unexpected pair from an all-45 scan as an exploratory lead for the next cohort
- Promote a single 0.03 row even when the pooled chunk F-test returns 0.28
::hint Swapping terms after seeing the p-values turns a confirmatory test back into data dredging.
::hint A pooled chunk F-test above 0.05 means stop on that confirmatory bundle, not cherry-pick.

=== step === quiz
## Final Check: Complete the Core Rule

Fill in the three blanks to complete the pre-specification rule.

::fill-blank {"gate":true, "prompt":"With 10 predictors there are ___ pairwise interactions, so lock a small ___ set before looking and gate it with one ___ F-test before reading individual terms.", "blanks":["45","pre-specified","chunk"], "bank":["45","pre-specified","chunk","10","exploratory","significant"], "ok":"You nailed all three! Counting the 45-pair explosion, locking a small pre-specified set, and gating with one chunk F-test shuts down data-dredged subgroup hits.", "no":"Check the pair count for p = 10, the name for locking terms before peeking, and the name of the single pooled anova() test."}
::hint Remember 10 times 9 divided by 2 equals how many pairs?
::hint We gate the locked set with one pooled ___ F-test before reading individual rows.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Harrell, F. E. (2015). [Regression Modeling Strategies](https://hbiostat.org/rmsc/), Chapter 4: Multivariable Modeling Strategies (pre-specification of interactions and pooled chunk tests).
- R Core Team. [R Stats Documentation: anova.lm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/anova.lm.html), nested linear model F-tests.
- R Core Team. [R Stats Documentation: p.adjust](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html), Holm step-down and Bonferroni multiple-testing adjustments.
- R Core Team. [R Base Documentation: choose](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Special.html), binomial coefficients for counting candidate pairs.

=== step === complete
## Lesson Complete

You just quantified why scanning all pairwise interactions grows as $p(p - 1)/2$ and manufactures convincing false hits and inflated slopes on pure main-effect noise.

More importantly, you now know how to lock a small theory-driven set before peeking, gate it with one pooled `anova()` chunk F-test, and separate confirmatory findings from exploratory leads awaiting a fresh cohort. Next, you will see how adding a deliberate penalty stabilizes noisy models even further.
