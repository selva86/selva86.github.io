---
title: "Mixed Effects and Longitudinal Models Lesson 5: GEE vs. Mixed-Effects Models"
description: "Learn why GEE and mixed-effects logistic models return different odds ratios on the same clustered binary data, and compute both in base R."
catalog_blurb: "Compare population-averaged and cluster-specific odds ratios on clustered binary data."
post_type: "LESSON"
curriculum_id: "4.90.5"
target_minutes: "22"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "5"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Reading-Variance-Components-and-the-ICC"
course_next: "Correlated-Residuals-Inside-a-Group"
---

=== step === cover
## GEE vs. Mixed-Effects Models

<img src="www/lesson-scenes/GEE-or-Mixed-Model-Two-Different-Questions.svg" alt="Flat vector illustration of a call-center headset, a troubleshooting checklist clipboard, and a small card comparing a steep S-curve with a flatter averaged curve" class="lesson-scene-img">

You lead analytics for a support network of 30 regional call centers. Leadership must decide whether a new troubleshooting checklist justifies a full rollout and training budget. Inside every center, 10 calls used the old script and 10 used the new checklist, giving 600 calls scored as solved on the first try (`1`) or callback needed (`0`).

Two analysts fit valid logistic models to the exact same 600 calls. You would expect both models to report the same odds ratio. Instead, the mixed-effects model reports **5.25**, while the population-averaged model reports **3.03**.

Did one analyst introduce a bug, or are both numbers right because they answer two different questions?

=== step === concept
## Four Centers, One Checklist

To see why those two odds ratios disagree, look at four example centers first. One handles complex billing escalations (`8.3%` resolved with the old script). Another handles simple password resets (`91.7%` already resolved). Inside every single center, the new checklist adds `1.6` log-odds, which multiplies the odds by **4.95**.

In the table below, `u` is each center's baseline log-odds shift above or below the typical center (its random intercept `u_i`):

| Center type | Old script | New checklist | Probability gain (percentage points) | Odds ratio inside center |
|---|---:|---:|---:|---:|
| Very tough (`u = -2.4`) | 8.3% | 31.0% | +22.7 | 4.95 |
| Moderately tough (`u = -0.8`) | 31.0% | 69.0% | +38.0 | 4.95 |
| Moderately easy (`u = +0.8`) | 69.0% | 91.7% | +22.7 | 4.95 |
| Very easy (`u = +2.4`) | 91.7% | 98.2% | +6.5 | 4.95 |

Run this tiny calculation in R to check the four centers and their overall averages under each script.

```r
# Compare inside-center odds ratios with pooled average rates
u <- c(-2.4, -0.8, 0.8, 2.4)
p_old <- plogis(u)
p_new <- plogis(1.6 + u)
center_or <- (p_new / (1 - p_new)) / (p_old / (1 - p_old))
round(data.frame(u, p_old, p_new, gain = p_new - p_old, center_or), 3)
#>      u p_old p_new  gain center_or
#> 1 -2.4 0.083 0.310 0.227     4.953
#> 2 -0.8 0.310 0.690 0.380     4.953
#> 3  0.8 0.690 0.917 0.227     4.953
#> 4  2.4 0.917 0.982 0.065     4.953
round(c(mean_old = mean(p_old), mean_new = mean(p_new)), 3)
#> mean_old mean_new 
#>    0.500    0.725
```

Across all four centers combined, average resolution climbs from `50.0%` (`mean_old = 0.500`) to `72.5%` (`mean_new = 0.725`). Every center multiplied its odds by **4.95**, yet the easiest center only gained `6.5` percentage points because it was already near the ceiling of `100%`.

=== step === quiz
## Predict the Pooled Odds Ratio

Using the four-center averages from the previous slide (`0.500` old script, `0.725` new checklist), predict the network-wide odds ratio computed from those pooled averages.

::predict {"correct":1, "gate":true, "code":"(0.725 / 0.275) / (0.500 / 0.500)", "ok":"Right. Averaging first gives 2.63 exact (2.64 from rounded 0.725), much smaller than the 4.95 odds ratio inside every single center. Neither number is wrong.", "no":"Convert each average probability to odds with p / (1 - p). Old odds are 0.500 / 0.500 = 1.00, and new odds are 0.725 / 0.275."}
- About 2.63 (smaller than 4.95)
- Exactly 4.95 (matches every center)
- About 7.20 (larger than 4.95)
::hint Old-script average odds equal 0.50 / 0.50 = 1.00.
::hint Divide the new-checklist odds (0.725 / 0.275) by 1.00.

=== step === concept
## Averaging S-Curves Flattens the Slope

The four-center calculation just revealed why those two odds ratios disagree. The logistic curve bends near `0%` and `100%`, so averaging four steep S-curves across centers with different baselines produces a visibly flatter curve.

<img src="www/lesson-diagrams/GEE-or-Mixed-Model-Two-Different-Questions/s-curve-averaging.svg" alt="Four individual steep logistic S-curves for four call centers averaged into one flatter curve; moving from 0 to 1 gives 83.2 percent and OR 4.95 inside a typical center versus 72.5 percent and OR 2.63 for the four-center average." class="lesson-diagram">

Inside a typical center (baseline `50%`), adding `+1.6` log-odds pushes resolution to `83.2%` (`OR = 4.95`). Averaged across all four centers, the curve rises only from `50.0%` to `72.5%` (`OR = 2.63`).

=== step === concept
## Cluster-Specific vs. Population-Averaged Targets

That curve-flattening geometry splits logistic modeling on clustered data into two distinct targets:

- **Cluster-specific (subject-specific) effect:** compares the new checklist to the old script *inside the same center*, holding that center's baseline constant. A mixed-effects logistic model estimates this steeper log-odds slope (`beta_SS`).
- **Population-averaged (marginal) effect:** compares average probabilities across *all centers combined*, as if picking a random call from the network. **GEE (Generalized Estimating Equations)** estimates this flatter log-odds slope (`beta_PA`).

Because curved S-curves flatten when averaged, `|beta_PA|` is always closer to zero than `|beta_SS|` for any nonzero effect whenever centers differ in baseline odds. Statisticians call this **attenuation** (or non-collapsibility of the odds ratio).

=== step === quiz
## Two Different Targets

Match each term or comparison to the plain-English meaning it captures.

::match {"gate":true, "prompt":"Pair each concept with its exact definition.", "pairs":[["Mixed-effects model","Compares new vs. old inside the same center"],["GEE model","Compares average probabilities across the whole network"],["Attenuation","Flattening caused by averaging curved S-shapes"],["u_i (random intercept)","One center shift above or below the typical baseline"]], "ok":"All four paired cleanly. Hold the target question in mind whenever two logistic models disagree.", "no":"Focus on who is being compared: one center against itself (mixed model) versus the average across every center (GEE)."}
::hint "Population-averaged" always describes a network-wide comparison.
::hint Attenuation is the shrinking toward zero created when curved S-curves are averaged.

=== step === concept
## Why Continuous Outcomes Still Agree

Does this gap happen for every outcome type? No. Suppose we measure **handle time in seconds** instead of binary resolution. If the checklist cuts `45` seconds off every call inside every center, every center follows a straight line with slope `-45`.

<img src="www/lesson-diagrams/GEE-or-Mixed-Model-Two-Different-Questions/linear-vs-logistic-avg.svg" alt="Side-by-side comparison: averaging four parallel linear handle-time lines preserves the exact -45 second slope, while averaging four logistic S-curves flattens the odds ratio from 4.95 down to 2.63." class="lesson-diagram">

Straight lines have no flat floor or ceiling, so averaging parallel lines keeps the exact same slope (`-45` seconds) both inside every center and across the whole network.

=== step === concept
## Verifying Linear Agreement in R

Check that agreement on simulated handle times across 30 call centers with `lm()` (acting as the population-averaged linear fit) and `nlme::lme()`. On this balanced design (10 old-script and 10 new-checklist calls inside every center), `lm()` and `lme()` slopes match exactly on this 600-call sample, not just in theory.

Here, indexing a 30-element vector like `u_time[center]` by the 600-row factor `center` repeats each center's shift across all 20 of its calls.

```r
# Linear outcome: lm() and nlme::lme() return the same slope
library(nlme)
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_time <- rnorm(30, 0, 80)
handle_sec <- round(310 - 45 * checklist + u_time[center] + rnorm(600, 0, 30), 1)
time_df <- data.frame(center, checklist, handle_sec)
m_lm <- lm(handle_sec ~ checklist, data = time_df)
m_lme <- lme(handle_sec ~ checklist, random = ~ 1 | center, data = time_df)
round(c(lm_slope = unname(coef(m_lm)[2]), lme_slope = unname(fixef(m_lme)[2]),
        diff = unname(coef(m_lm)[2] - fixef(m_lme)[2])), 4)
#>  lm_slope lme_slope      diff 
#>  -44.6977  -44.6977    0.0000
```

Both models report `-44.6977` seconds to four decimal places. The attenuation gap belongs to **nonlinear link functions** (like the S-curved logistic link), not to clustering by itself.

=== step === quiz
## Linear vs. Binary Check

Fill in both blanks to capture why continuous and binary outcomes behave differently when averaged across clusters.

::fill-blank {"gate":true, "prompt":"Averaging parallel ___ keeps the exact same slope, whereas averaging logistic ___ flattens the odds ratio closer to 1.", "blanks":["straight lines","S-curves"], "bank":["straight lines","S-curves","histograms","residuals"], "ok":"Exactly right. Straight lines average linearly with zero shrinkage, while bent logistic S-curves pull the odds ratio closer to 1.", "no":"Think of the left panel versus the right panel: one shape has constant slope everywhere, and the other flattens near 0% and 100%."}
::hint Handle time followed parallel lines with the same -45 second tilt everywhere.
::hint First-call resolution probabilities are squeezed between 0% and 100%.

=== step === concept
## Building the 30-Center Dataset

Now return to our full binary call-center study. There are 30 centers with 20 calls each (600 calls total). Half the calls inside each center used the old script (`checklist = 0`), and half used the new checklist (`checklist = 1`).

With a typical-center intercept of `-0.2` log-odds (about `45%` resolution under the old script), true center baselines vary with standard deviation `sigma_u = 1.8` on the log-odds scale, and the true inside-center checklist effect is `1.5` log-odds (`exp(1.5) = 4.48`). Build the dataset and check the overall rates plus the spread across centers.

```r
# Simulate 600 calls across 30 regional support centers
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_true <- rnorm(30, 0, 1.8)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + u_true[center]))
calls <- data.frame(center, checklist, resolved)
nrow(calls)
#> [1] 600
round(tapply(calls$resolved, calls$checklist, mean), 3)
#>     0     1 
#> 0.530 0.773
round(range(tapply(calls$resolved, calls$center, mean)), 2)
#> [1] 0.1 1.0
```

Overall first-call resolution jumps from `53.0%` to `77.3%`, while individual centers span the entire range from `10%` to `100%`. With baselines that wide, the S-curve bends sharply between centers.

=== step === concept
## Population-Averaged Fit in R

With the 600-call dataset ready, start with the population-averaged model to reproduce OR = 3.03 and prepare its standard error.

**GEE with independence working correlation** (the assumed correlation pattern plugged in during fitting; independence is the default in `geepack::geeglm()`) estimates the slope by treating calls as uncorrelated, then repairs the standard error afterward. A plain `glm()` returns the exact same point estimate.

```r
# Fit the population-averaged (independence GEE) logistic model
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_true <- rnorm(30, 0, 1.8)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + u_true[center]))
calls <- data.frame(center, checklist, resolved)
m_pa <- glm(resolved ~ checklist, family = binomial, data = calls)
round(cbind(est = coef(m_pa), OR = exp(coef(m_pa))), 3)
#>               est    OR
#> (Intercept) 0.120 1.128
#> checklist   1.107 3.026
```

The slope is `1.107` (**OR = 3.026**), but the naive SE from `glm()` pretends all 600 calls are independent. Next, we unpack the sandwich matrix that repairs it.

=== step === concept
## Call Scores and Center Totals

To stop treating 20 correlated calls as 20 independent votes, we first measure how strongly each call tugs on the intercept and slope. Call `model.matrix(m_pa)` to build the design matrix `X` (column 1 is all `1`s for the intercept; column 2 is `0/1` for `checklist`).

Then call `fitted(m_pa)` to get each call's predicted probability `p`. For this single binary predictor, `fitted(m_pa)` equals the two group resolution rates from the dataset (`0.530` for the old script and `0.773` for the new checklist).

Multiply each call's row of `X` by its residual (`resolved - p`) to get its **score**:

| Example call (`resolved`) | Row of `X` | Residual (`resolved - p`) | Score row (`intercept, slope`) |
|---|---:|---:|---:|
| Old script (`1`, `p = 0.530`) | `[1, 0]` | `+0.470` | `[+0.470, 0.000]` |
| New checklist (`0`, `p = 0.773`) | `[1, 1]` | `-0.773` | `[-0.773, -0.773]` |

The old-script call tugs only on the intercept (its `checklist` entry is `0`), while the new-checklist call tugs on both. Summing the 20 call rows inside each center collapses 600 rows into one `30 x 2` matrix called `scores` (one score row per center).

=== step === quiz
## Why Group Residuals by Center?

Before forming the variance matrix, why do we sum the weighted residuals inside each call center?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Grouping scores by center keeps the 20 correlated calls in each center together instead of counting them as 20 independent votes.", "no":"The slope estimate stays fixed at 1.107 (OR = 3.026). Summing residuals by center only fixes how we measure uncertainty across 30 clusters."}
- So 20 correlated calls in one center count together instead of as 20 independent votes.
- To shift the population-averaged odds ratio from 3.03 up to 5.25.
- To drop the intercept term before computing standard errors.
::hint Does the sandwich adjustment change `coef(m_pa)` or only its standard error?
::hint Think about how many independent call centers exist in the study (30, not 600).

=== step === concept
## Why Summing Before Squaring Catches Clustering

To measure how much the 30 independent center totals fluctuate around zero (their variance), we square each center's total and add them up. Look at two calls in the same center whose individual scores are each `0.5` to see why summing inside each center before squaring detects correlated calls:

- **If both push the same way** (`+0.5` and `+0.5`): summing first gives `+1.0`, and squaring gives `1.0^2 = 1.0`, which is double the naive independent sum `0.5^2 + 0.5^2 = 0.5`.
- **If they push opposite ways** (`+0.5` and `-0.5`): summing first cancels them to `0^2 = 0`.

Summing first lets correlated calls inside the same center reinforce each other instead of pretending they are independent.

=== step === concept
## Turning Center Rows Into the `meat` Matrix

Because each center's score row holds two numbers (an intercept score and a slope score), squaring a row uses its **outer product**, pairing every entry of the row with every entry of the same row laid out as a column to form a `2 x 2` block.

For example, a center score row `[1, 2]` multiplies `[1, 2]` across rows and columns to produce:

| Row entry vs. Column entry | Intercept (`1`) | Slope (`2`) |
|---|---:|---:|
| **Intercept** (`1`) | `1 * 1 = 1` | `1 * 2 = 2` |
| **Slope** (`2`) | `2 * 1 = 2` | `2 * 2 = 4` |

Adding those `2 x 2` blocks across all 30 centers builds the `2 x 2` `meat` matrix (named `meat` because it becomes the middle filling of the variance sandwich on the next slide), and it grows whenever calls inside a center move together.

=== step === concept
## How Bread and Meat Form the Sandwich

To convert `meat` back into parameter variances, sandwich it between two copies of `bread` (`vcov(m_pa)`, the naive `2 x 2` variance-covariance matrix from `glm()`): `bread %*% meat %*% bread` (where `%*%` is matrix multiplication).

Under independence, `meat` and `bread` move in opposite directions: more independent calls make the summed score variability (`meat`) grow larger, while more information shrinks the naive parameter variance (`bread = 1 / meat`). Picture the scaling with plain numbers (`bread = 0.04`, so independent calls give `meat = 1 / 0.04 = 25`):

| Case | `bread` | `meat` | Sandwich (`bread * meat * bread`) |
|---|---:|---:|---:|
| Independent calls | `0.04` | `25` | `0.04 * 25 * 0.04 = 0.04` (matches naive) |
| Clustered calls (`meat` doubles) | `0.04` | `50` | `0.04 * 50 * 0.04 = 0.08` (double variance) |

When calls inside a center are independent, `meat` cancels one copy of `bread` and returns the naive variance. When clustered calls push `meat` higher, the sandwich widens the variance automatically.

=== step === quiz
## Check: When Clustering Doubles `meat`

Suppose a model has naive variance `bread = 0.04`, where independent calls give `meat = 25`. If clustering inside call centers pushes `meat` up to `50`, what happens to the sandwich variance `bread * meat * bread`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. 0.04 times 50 times 0.04 equals 0.08, doubling the variance (so the standard error grows by sqrt(2), about 1.41x).", "no":"Multiply 0.04 times 50 times 0.04 and compare against the naive variance of 0.04."}
- It stays fixed at `0.04` because `bread` did not change.
- It doubles from `0.04` to `0.08` (`0.04 * 50 * 0.04`).
- It drops in half from `0.04` to `0.02`.
::hint Multiply `0.04 * 50 * 0.04` directly.
::hint Compare that result to the independent-call baseline `0.04 * 25 * 0.04 = 0.04`.

=== step === concept
## Computing the Cluster-Robust Sandwich SE

Assemble the cluster-robust sandwich standard error in four base-R steps:

- `X * (calls$resolved - fitted(m_pa))` multiplies each column of `X` by the residual vector.
- `rowsum()` sums rows *by group* (unlike `rowSums()`, which sums across columns).
- `crossprod(scores)` multiplies the transpose `t(scores)` (`2 x 30`) by `scores` (`30 x 2`) to build the `2 x 2` `meat` matrix of squared center score totals and cross-products (not a single scalar).
- `diag()` extracts diagonal entries (pulling parameter variances off the diagonal) before `sqrt()` turns them into standard errors.

```r
# Compute cluster-robust sandwich SE and 95% CI for m_pa
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_true <- rnorm(30, 0, 1.8)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + u_true[center]))
calls <- data.frame(center, checklist, resolved)
m_pa <- glm(resolved ~ checklist, family = binomial, data = calls)
X <- model.matrix(m_pa)
scores <- rowsum(X * (calls$resolved - fitted(m_pa)), calls$center)
bread <- vcov(m_pa)
v_sand <- bread %*% crossprod(scores) %*% bread
se_naive <- sqrt(diag(bread))
se_sand <- sqrt(diag(v_sand))
round(cbind(est = coef(m_pa), OR = exp(coef(m_pa)), naive_se = se_naive, sand_se = se_sand), 3)
#>               est    OR naive_se sand_se
#> (Intercept) 0.120 1.128    0.116   0.227
#> checklist   1.107 3.026    0.180   0.178
round(exp(coef(m_pa)[2] + c(-1.96, 1.96) * se_sand[2]), 2)
#> [1] 2.13 4.29
```

Look closely at both rows. The population-averaged odds ratio is **3.03** (`95% CI: 2.13 to 4.29`). For the balanced *within-center* checklist slope, `sand_se` (`0.178`) stays close to `naive_se` (`0.180`). For the **intercept**, which summarizes baseline rates across centers, the sandwich SE nearly doubles (`0.116` to `0.227`).

=== step === concept
## When Naive SE Breaks Badly

You might wonder whether the sandwich step is really worth the trouble after seeing `0.180` beside `0.178`. Remember why they stayed close: every center contained both old-script and new-checklist calls, so center baselines canceled out when comparing scripts inside the design.

What if management had instead rolled the checklist out to **15 whole centers** and left the other 15 on the old script? Run this check to see how badly the naive `glm()` SE understates uncertainty.

```r
# Whole-center rollout: naive SE ignores clustering and turns far too small
set.seed(202)
center <- factor(rep(1:30, each = 20))
u_true <- rnorm(30, 0, 1.8)
site_treat <- rep(c(0, 1), each = 15)[center]
resolved_site <- rbinom(600, 1, plogis(-0.2 + 1.5 * site_treat + u_true[center]))
m_site <- glm(resolved_site ~ site_treat, family = binomial)
sc_site <- rowsum(model.matrix(m_site) * (resolved_site - fitted(m_site)), center)
bread_s <- vcov(m_site)
se_n <- sqrt(diag(bread_s))[2]
se_r <- sqrt(diag(bread_s %*% crossprod(sc_site) %*% bread_s))[2]
round(c(naive_se = se_n, sand_se = se_r, ratio = se_r / se_n), 3)
#> naive_se.site_treat  sand_se.site_treat    ratio.site_treat 
#>               0.204               0.451               2.213
```

The honest cluster-robust sandwich SE (`0.451`) is more than **2.2 times wider** than the naive SE (`0.204`). Always pair a population-averaged `glm()` with cluster-robust sandwich SEs.

=== step === tryit
## Compute the Sandwich SE

Complete the two blanks to compute the cluster-robust sandwich standard errors for `m_pa`. In the first blank (the first argument of `rowsum(____, calls$center)`, since grouping by `calls$center` is already filled in), weight `X` by each call's residual using `calls$resolved` and `fitted()` on `m_pa`.

In the second blank, assemble the sandwich variance matrix from `bread`, `crossprod()`, and `scores` inside `sqrt()` and `diag()`.

```r
# Finish the cluster-robust sandwich SE for m_pa
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_true <- rnorm(30, 0, 1.8)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + u_true[center]))
calls <- data.frame(center, checklist, resolved)
m_pa <- glm(resolved ~ checklist, family = binomial, data = calls)
X <- model.matrix(m_pa)
bread <- vcov(m_pa)
scores <- rowsum(____, calls$center)
sand_se <- sqrt(diag(____))
round(sand_se, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*scores[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*scores[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sand_se[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sand_se[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sand_se[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bscores\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*scores[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*scores[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?rowsum\\s*[(]\\s*(?:x\\s*=\\s*)?(?:(?:X|[(]\\s*X\\s*[)])\\s*\\*\\s*(?:[(]\\s*(?:calls\\$resolved\\s*-\\s*(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])|(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])\\s*-\\s*calls\\$resolved)\\s*[)]|(?:resid|residuals)\\s*[(]\\s*m_pa\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']\\s*[)])|(?:[(]\\s*(?:calls\\$resolved\\s*-\\s*(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])|(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])\\s*-\\s*calls\\$resolved)\\s*[)]|(?:resid|residuals)\\s*[(]\\s*m_pa\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']\\s*[)])\\s*\\*\\s*(?:X|[(]\\s*X\\s*[)]))\\s*,\\s*(?:group\\s*=\\s*)?calls\\$center(?:\\s*,\\s*reorder\\s*=\\s*(?:FALSE|F|TRUE|T))?\\s*[)]|[(][ \\t]*(?:(?:base::)?rowsum\\s*[(]\\s*(?:x\\s*=\\s*)?(?:(?:X|[(]\\s*X\\s*[)])\\s*\\*\\s*(?:[(]\\s*(?:calls\\$resolved\\s*-\\s*(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])|(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])\\s*-\\s*calls\\$resolved)\\s*[)]|(?:resid|residuals)\\s*[(]\\s*m_pa\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']\\s*[)])|(?:[(]\\s*(?:calls\\$resolved\\s*-\\s*(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])|(?:fitted\\s*[(]\\s*m_pa\\s*[)]|predict\\s*[(]\\s*m_pa\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*[)])\\s*-\\s*calls\\$resolved)\\s*[)]|(?:resid|residuals)\\s*[(]\\s*m_pa\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']\\s*[)])\\s*\\*\\s*(?:X|[(]\\s*X\\s*[)]))\\s*,\\s*(?:group\\s*=\\s*)?calls\\$center(?:\\s*,\\s*reorder\\s*=\\s*(?:FALSE|F|TRUE|T))?\\s*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sand_se[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sqrt\\s*[(]\\s*(?:base::)?diag\\s*[(]\\s*(?:bread\\s*%\\*%\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*%\\*%\\s*bread|[(]\\s*bread\\s*%\\*%\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*[)]\\s*%\\*%\\s*bread|bread\\s*%\\*%\\s*[(]\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*%\\*%\\s*bread\\s*[)])\\s*[)]\\s*[)]|[(][ \\t]*(?:(?:base::)?sqrt\\s*[(]\\s*(?:base::)?diag\\s*[(]\\s*(?:bread\\s*%\\*%\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*%\\*%\\s*bread|[(]\\s*bread\\s*%\\*%\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*[)]\\s*%\\*%\\s*bread|bread\\s*%\\*%\\s*[(]\\s*(?:(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)|[(]\\s*(?:(?:base::)?crossprod\\s*[(]\\s*scores(?:\\s*,\\s*scores)?\\s*[)]|(?:base::)?t\\s*[(]\\s*scores\\s*[)]\\s*%\\*%\\s*scores)\\s*[)])\\s*%\\*%\\s*bread\\s*[)])\\s*[)]\\s*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Spot on. Those two lines match the exact cluster-robust sandwich SE from GEE with independence correlation: 0.227 on the intercept and 0.178 on the checklist slope.","no":"Check both blanks: sum X times (calls$resolved - fitted(m_pa)) inside rowsum(..., calls$center), then wrap the sandwich matrix bread, crossprod(scores), and bread inside sqrt(diag(...))."}
::hint Inside `rowsum()`, multiply the design matrix `X` by the raw residuals `(calls$resolved - fitted(m_pa))`.
::hint Inside `sqrt(diag(...))`, multiply `bread %*% crossprod(scores) %*% bread`.
::solution
```r
# Complete cluster-robust sandwich SE for m_pa
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
u_true <- rnorm(30, 0, 1.8)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + u_true[center]))
calls <- data.frame(center, checklist, resolved)
m_pa <- glm(resolved ~ checklist, family = binomial, data = calls)
X <- model.matrix(m_pa)
bread <- vcov(m_pa)
scores <- rowsum(X * (calls$resolved - fitted(m_pa)), calls$center)
sand_se <- sqrt(diag(bread %*% crossprod(scores) %*% bread))
round(sand_se, 3)
#> (Intercept)   checklist 
#>       0.227       0.178
```

=== step === concept
## Averaging Over Unknown Center Shifts

Now that you have the population-averaged fit and its sandwich SE, let us fit the cluster-specific mixed-effects logistic model. Rather than estimating 30 noisy individual shifts, we treat each center's unknown baseline shift `u_i` as drawn from a bell curve and take a weighted average of how likely that center's 20 calls look across candidate shifts.

Write each center's shift as `u_i = sigma_u * u`, where `u` now denotes a standardized `N(0, 1)` draw (rescaled by `sigma_u`, rather than the unscaled shifts on Slide 2). That lets one fixed standard-normal grid rescale automatically by any candidate `sigma_u` during fitting.

- Instead of evaluating a continuous integral by hand, slice that standard normal bell curve into thin vertical rectangles.
- Each slice's weight is simply curve height (`dnorm(u)`) times step width (say `0.3`), giving the middle slice at `u = 0` a weight of `dnorm(0) * 0.3 = 0.1197`.
- Statisticians call this weighted-grid approximation **quadrature**.

=== step === concept
## Building the 41-Point Grid Weights

Use 41 evenly spaced points from `-6` to `6`, which gives 40 gaps of width `12 / 40 = 0.3` and captures practically the whole standard normal bell curve.

We store the weights on the log scale as `log_w = dnorm(u_grid, log = TRUE) + log(0.3)` so multiplying probabilities later becomes adding log-probabilities (avoiding tiny products). Verify in R that the middle rectangle equals `0.1197` and all 41 weights sum to `1`.

```r
# Verify the middle rectangle and total weight on a 41-point grid
u_grid <- seq(-6, 6, length.out = 41)
log_w <- dnorm(u_grid, log = TRUE) + log(0.3)
round(c(center_rect = dnorm(0) * 0.3, step = u_grid[2] - u_grid[1], weight_sum = sum(exp(log_w))), 4)
#> center_rect        step  weight_sum 
#>      0.1197      0.3000      1.0000
```

Because `weight_sum` hits `1.0`, the 41-point grid captures virtually the entire standard normal bell curve.

=== step === concept
## Packing the Three Parameters

To evaluate the likelihood at each point on that grid, we pack the model's three unknowns into one vector `p = (b0, b_ss, log(sigma_u))` (here `p` holds our three parameters):

- `b0` is the typical-center intercept (baseline log-odds under the old script).
- `b_ss` is the cluster-specific checklist slope (`beta_SS`).
- `p[3] = log(sigma_u)` lets a search routine try any real number freely while `exp(p[3])` guarantees `sigma_u` stays strictly positive.

For a single center with row indices `i` (its 20 calls) and a standardized grid shift `u`, each call has linear predictor `eta = b0 + b_ss * checklist[i] + sigma_u * u`.

=== step === quiz
## Why Store `log(sigma_u)` Inside `p`?

Why does the optimizer search over `log(sigma_u)` in `p[3]` and convert it back with `exp(p[3])` rather than searching over `sigma_u` directly?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because exp(x) is strictly positive for any real number x, optimizing on the log scale guarantees sigma_u can never wander below zero.", "no":"Think about what values a standard deviation sigma_u is allowed to take, and what an unconstrained optimizer might try."}
- To force the cluster-specific slope `b_ss` to equal the population-averaged slope.
- So the optimizer can search any real number freely while `exp(p[3])` keeps `sigma_u` strictly positive.
- Because `dnorm()` only accepts logarithmic inputs.
::hint A standard deviation `sigma_u` must always be greater than 0.
::hint What happens to `exp(x)` even if the optimizer tries `x = -5`?

=== step === concept
## Log-Likelihood of One Call With `log1p()`

Now compute the log-likelihood of a single call at linear predictor `eta`. With `prob = plogis(eta) = exp(eta) / (1 + exp(eta))`, we have `log(prob) = eta - log(1 + exp(eta))` and `log(1 - prob) = -log(1 + exp(eta))`.

Plugging both into the Bernoulli log-likelihood `y * log(prob) + (1 - y) * log(1 - prob)` (with `y = 1` for resolved, `0` for callback) cancels the extra `y` log terms and leaves `y * eta - log1p(exp(eta))`, where `log1p(x)` computes `log(1 + x)` accurately for tiny `x`.

Check one resolved call (`resolved = 1`) at `eta = 0` (`50%` probability) to verify it equals `log(0.5)`.

```r
# Score one resolved call at eta = 0 (50% probability)
one_call_ll <- 1 * 0 - log1p(exp(0))
round(c(one_call_ll = one_call_ll, log_half = log(0.5)), 3)
#> one_call_ll    log_half 
#>      -0.693      -0.693
```

Both print `-0.693`, confirming the simplified formula matches `log(0.5)` at `eta = 0`. Every call inside a center contributes `resolved[i] * eta - log1p(exp(eta))` to that center's total log-likelihood at grid point `u`.

=== step === concept
## Averaging Grid Points Without Underflow

For one center, add its 20 call log-likelihoods at each of the 41 grid points plus `log_w` to get a 41-element vector `llu`. Since `exp(log_w)` already holds weights summing to 1, calling `exp(llu)` puts the grid back on the probability scale to average, and `log(sum(exp(llu)))` returns to the log scale.

During optimizer trial steps with extreme `sigma_u` and `u`, 20 calls can push `llu` below `-745`, where standard 64-bit floating-point numbers underflow `exp()` to `0`.

Test `llu <- c(-800, -801)` to compare the naive formula against shifting by `max(llu)` first (the **log-sum-exp trick**).

```r
# Test log-sum-exp against floating-point underflow
llu <- c(-800, -801)
naive_lse <- log(sum(exp(llu)))
safe_lse <- max(llu) + log(sum(exp(llu - max(llu))))
round(c(exp_first = exp(llu[1]), naive_lse = naive_lse, safe_lse = safe_lse), 3)
#> exp_first naive_lse  safe_lse 
#>     0.000      -Inf  -799.687
```

Shifting by `max(llu)` moves the largest entry to `0` (`exp(0) = 1`) before exponentiating, then adds `max(llu)` right back on the log scale to recover `-799.687`.

=== step === quiz
## Why Shift Before Taking exp()?

Why does the log-sum-exp formula compute `max(llu) + log(sum(exp(llu - max(llu))))` instead of calling `log(sum(exp(llu)))` directly?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Shifting by max(llu) keeps the biggest value at exp(0) = 1 so huge negative log-likelihoods do not underflow to 0 and turn the log into -Inf.", "no":"For llu = c(-800, -801), exp(-800) rounds to 0, making log(sum(exp(llu))) return -Inf, while shifting by max(llu) recovers -799.687."}
- To force every center's random intercept `u_i` to be strictly positive.
- To turn the 41-point normal grid into a straight line.
- To shift huge negative log-likelihoods near zero so `exp()` does not underflow to `0`.
::hint With llu = c(-800, -801), exp(-800) underflows to 0 before sum() or log() ever runs.
::hint Subtracting `max(llu)` makes the largest entry `0` before calling `exp()`.

=== step === concept
## Evaluating One Center on the 41-Point Grid

Before looping over all 30 centers, evaluate **Center 1** (`20` calls) across the 41-point grid at the starting guess `p = c(0, 1, 0)` (`b0 = 0`, `b_ss = 1`, `sigma_u = exp(0) = 1`):

- `split(seq_along(resolved), center)` groups the 600 row indices into a list of 30 centers (`groups[[1]]` holds Center 1's 20 rows).
- `outer(p[1] + p[2] * checklist[i], exp(p[3]) * u_grid, "+")` adds every call's fixed term to every scaled grid shift, creating a `20 x 41` matrix `eta` where cell `[r, c]` is call `r`'s linear predictor at grid point `c`.
- `resolved[i] * eta` recycles the 20 outcomes down every column, and `colSums(...) + log_w` sums the 20 call log-likelihoods inside each grid column before adding the 41 log-weights.

```r
# Evaluate Center 1 on the 41-point grid at starting guess p = c(0, 1, 0)
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + rnorm(30, 0, 1.8)[center]))
u_grid <- seq(-6, 6, length.out = 41)
log_w <- dnorm(u_grid, log = TRUE) + log(0.3)
groups <- split(seq_along(resolved), center)
i <- groups[[1]]
p <- c(0, 1, 0)
eta <- outer(p[1] + p[2] * checklist[i], exp(p[3]) * u_grid, "+")
llu <- colSums(resolved[i] * eta - log1p(exp(eta))) + log_w
c(rows = nrow(eta), cols = ncol(eta), c1_ll = round(max(llu) + log(sum(exp(llu - max(llu)))), 2))
#>   rows   cols  c1_ll 
#>  20.00  41.00 -10.99 
```

`eta` has `20` rows (Center 1's calls) by `41` columns (grid points), and Center 1 contributes `-10.99` to the total log-likelihood at `c(0, 1, 0)`.

=== step === quiz
## Check: What Does `outer(..., "+")` Build?

For a single call center with `20` calls evaluated across `41` grid points, what is inside cell `[r, c]` of the `20 x 41` matrix `eta`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. outer(..., '+') pairs every call's fixed term (row r) with every scaled grid shift (column c), giving call r's linear predictor at grid point c.", "no":"Think of rows as the 20 calls in Center 1 and columns as the 41 candidate grid shifts in u_grid."}
- Call `r`'s linear predictor (`b0 + b_ss * checklist[r] + sigma_u * u_grid[c]`) at grid point `c`.
- The average resolution rate across all 30 call centers.
- The `2 x 2` sandwich variance matrix.
::hint Rows index the `20` calls inside Center 1, and columns index the `41` grid points.
::hint The third argument `"+"` adds row `r`'s fixed part to column `c`'s random shift.

=== step === concept
## Testing `neg_ll(p)` Across All 30 Centers

Now wrap that per-center calculation inside `sapply(groups, function(i) { ... })` (which applies the function once per center) and negate the sum with `-sum(...)` because `optim()` minimizes by default. Evaluate `neg_ll(c(0, 1, 0))` across all 30 centers.

```r
# Build neg_ll(p) and evaluate it at the starting guess c(0, 1, 0)
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + rnorm(30, 0, 1.8)[center]))
u_grid <- seq(-6, 6, length.out = 41)
log_w <- dnorm(u_grid, log = TRUE) + log(0.3)
groups <- split(seq_along(resolved), center)
neg_ll <- function(p) {
  -sum(sapply(groups, function(i) {
    eta <- outer(p[1] + p[2] * checklist[i], exp(p[3]) * u_grid, "+")
    llu <- colSums(resolved[i] * eta - log1p(exp(eta))) + log_w
    max(llu) + log(sum(exp(llu - max(llu))))
  }))
}
round(c(start_nll = neg_ll(c(0, 1, 0)), n_groups = length(groups)), 2)
#> start_nll  n_groups 
#>     305.3      30.0
```

`n_groups = 30` confirms all 30 call centers were grouped cleanly, and `start_nll = 305.3` is the negative log-likelihood at our rough starting guess (lower negative log-likelihood means higher probability of seeing these 600 calls). Next, `optim()` searches for parameter values that push that negative log-likelihood lower.

=== step === concept
## Running optim() to Fit the Mixed Model

Now pass `neg_ll` to `optim(..., method = "BFGS", hessian = TRUE)` (`BFGS` is a gradient-based optimizer) to find the parameter values that minimize the negative log-likelihood.

The **Hessian** is the curvature matrix at the minimum: sharper curvature means tighter certainty. Inverting it with `solve(fit$hessian)` gives the parameter variance-covariance matrix (variances on the diagonal), so `sqrt(diag(solve(fit$hessian)))[2]` pulls out the standard error of `b_ss`.

```r
# Fit the random-intercept logistic MLE with BFGS
set.seed(202)
center <- factor(rep(1:30, each = 20))
checklist <- rep(c(rep(0, 10), rep(1, 10)), times = 30)
resolved <- rbinom(600, 1, plogis(-0.2 + 1.5 * checklist + rnorm(30, 0, 1.8)[center]))
u_grid <- seq(-6, 6, length.out = 41)
log_w <- dnorm(u_grid, log = TRUE) + log(0.3)
groups <- split(seq_along(resolved), center)
neg_ll <- function(p) -sum(sapply(groups, function(i) {
  eta <- outer(p[1] + p[2] * checklist[i], exp(p[3]) * u_grid, "+")
  llu <- colSums(resolved[i] * eta - log1p(exp(eta))) + log_w
  max(llu) + log(sum(exp(llu - max(llu))))
}))
fit <- optim(c(0, 1, 0), neg_ll, method = "BFGS", hessian = TRUE)
se <- sqrt(diag(solve(fit$hessian)))[2]
est <- c(b0 = fit$par[1], b_ss = fit$par[2], se = se,
         OR_ss = exp(fit$par[2]), ci_lo = exp(fit$par[2] - 1.96 * se),
         ci_hi = exp(fit$par[2] + 1.96 * se), sig = exp(fit$par[3]))
round(est, 3)
#>    b0  b_ss    se OR_ss ci_lo ci_hi   sig 
#> 0.185 1.658 0.235 5.248 3.310 8.320 1.771
```

The mixed model recovers **OR_SS = 5.25** (`95% CI: 3.31 to 8.32`) and `sigma_u` = **1.771**, right beside the true `1.80`. Standard packages like `lme4::glmer()` run more refined versions of this same integration (faster, more accurate approximations to this same weighted-grid integral).

=== step === concept
## Integrating Back to the Population Average

To watch the mixed model turn back into GEE, plug those fitted parameters (`b0`, `b_ss`, `sig`; unrounded values from the fitted model on the previous slide) into `plogis()` across `u_grid` and take the normal-weighted average for each script.

```r
# Average the fitted cluster-specific curve over the center distribution
u_grid <- seq(-6, 6, length.out = 41)
log_w <- dnorm(u_grid, log = TRUE) + log(0.3)
b0 <- 0.18482
b_ss <- 1.65780
sig <- 1.77143
p0 <- sum(plogis(b0 + sig * u_grid) * exp(log_w))
p1 <- sum(plogis(b0 + b_ss + sig * u_grid) * exp(log_w))
round(c(p0 = p0, p1 = p1, OR_marg = (p1 / (1 - p1)) / (p0 / (1 - p0))), 3)
#>      p0      p1 OR_marg 
#>   0.530   0.772   3.006
```

The averaged predictions (`p0 = 0.530` and `p1 = 0.772`) match the raw dataset averages (`0.530` and `0.773`), and `OR_marg = 3.01` matches GEE's **3.03**.

=== step === quiz
## Closing the Loop

We just took our fitted mixed-effects model (`OR_SS = 5.25`, `sigma_u = 1.771`), averaged its predicted probabilities over `N(0, 1.771^2)`, and got `OR_marg = 3.01`. What does that agreement prove?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. GEE at 3.03 and the mixed model at 5.25 are mathematically consistent summaries of the same 600 calls, just evaluated before versus after averaging across centers.", "no":"Look at the last output line: averaging the mixed model over center baselines lands right on 3.01, essentially equal to GEE at 3.03."}
- The quadrature grid missed half the data and underfit the slope.
- Both models describe the same data; GEE simply averages over the center spread.
- The sandwich SE should be replaced with the mixed-model Hessian SE.
::hint Compare `p0 = 0.530` and `p1 = 0.772` against the raw rates `0.530` and `0.773` from the dataset.
::hint Think about whether averaging before comparing odds shrinks 5.25 down to 3.01.

=== step === concept
## Connecting Both Numbers With One Formula

You do not need a 41-point integral every time you want to check whether a mixed-model log-odds slope and a GEE slope agree. Zeger, Liang, and Albert (1988) derived a crisp back-of-the-envelope bridge:

`beta_PA ≈ beta_SS / sqrt(1 + c^2 * sigma_u^2)`

Here `c = 16 * sqrt(3) / (15 * pi)` (roughly `0.588`), so `c^2` is **0.346**. That constant adjusts for the slight shape difference between the logistic curve and the normal curve. Notice what happens when `sigma_u = 0` (all centers identical): the denominator becomes `1`, so both models agree.

```r
# Check the Zeger-Liang-Albert attenuation approximation
b_ss <- 1.658
sig_hat <- 1.771
b_pa <- 1.107
c2 <- (16 * sqrt(3) / (15 * pi))^2
b_zla <- b_ss / sqrt(1 + c2 * sig_hat^2)
b_same <- b_ss / sqrt(1 + c2 * 0^2)
round(c(c2 = c2, b_zla = b_zla, OR_zla = exp(b_zla), OR_pa = exp(b_pa), zero_sd = b_same), 3)
#>      c2   b_zla  OR_zla   OR_pa zero_sd 
#>   0.346   1.148   3.153   3.025   1.658
```

With `sigma_u = 1.771`, the shortcut predicts `beta_PA = 1.148` (`OR = 3.15`), just `0.04` log-odds away from the actual GEE fit (`1.107`, `OR = 3.03`). Anytime you see two published odds ratios and a reported random-intercept SD, this single line sanity-checks them in seconds.

=== step === widget
## Watch Heterogeneity Flatten the OR

Hold the intercept at `b0 = 0` and the inside-center effect at `beta_SS = 1.658` (`OR_SS = 5.25`), varying only center baseline spread (`sigma_u`) from `0.0` to `3.0`. This 7-point curve uses exact numerical integration, which sits slightly below the ZLA shortcut as center spread grows.

Toggle between `bar` and `line` below, watch the steep drop between `sd = 0.5` and `sd = 2.0` before the curve tapers, then click Run to plot the 7-point curve with R.

::widget chart-plotter {"data":[{"x":"sd=0.0","y":5.25},{"x":"sd=0.5","y":4.85},{"x":"sd=1.0","y":4.03},{"x":"sd=1.5","y":3.3},{"x":"sd=2.0","y":2.77},{"x":"sd=2.5","y":2.41},{"x":"sd=3.0","y":2.16}],"geoms":["bar","line"],"x":"center_sd","y":"or_pa","code":{"bar":"ggplot(df, aes(factor(center_sd), or_pa)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Center baseline SD\", y = \"Population-averaged OR\")","line":"ggplot(df, aes(center_sd, or_pa, group = 1)) +\n  geom_line(linewidth = 1, color = \"#d97706\") +\n  geom_point(size = 2.5, color = \"#1f7a55\") +\n  labs(x = \"Center baseline SD\", y = \"Population-averaged OR\")"}}

At `sd=0.0`, every center is identical and `OR_PA` equals `OR_SS` (`5.25`). By `sd=3.0`, extreme centers flatten the network-wide odds ratio all the way down to `2.16`, even though the checklist never got weaker inside any single center.

=== step === quiz
## Estimate OR_PA at sd = 2.0

Using the chart on the previous slide or the Zeger-Liang-Albert shortcut (`beta_PA ≈ beta_SS / sqrt(1 + c^2 * sigma_u^2)`, with `b_ss = 1.658` and `c2 = 0.3458`), drag the slider to estimate the population-averaged odds ratio when `sigma_u = 2.0`.

::slider-guess {"gate":true, "min":1.5, "max":5.5, "step":0.05, "start":4.2, "answer":2.8, "tol":0.35, "label":"Estimated population-averaged OR at sigma_u = 2.0", "unit":"", "ok":"Nice estimate. Exact integration gives 2.77 and the ZLA shortcut gives 2.93, both comfortably below 5.25.", "no":"Compute 1.658 / sqrt(1 + 0.3458 times 4) = 1.074, then exponentiate exp(1.074) for an odds ratio just under 3."}
::hint When sigma_u = 2.0, sigma_u^2 is 4, so the denominator is sqrt(1 + 0.3458 * 4) = sqrt(2.383) = 1.544.
::hint Divide 1.658 by 1.544 (about 1.07), then take exp(1.07) to get roughly 2.9.

=== step === tryit
## Check the ZLA Formula in R

Using the Zeger-Liang-Albert shortcut (`beta_PA ≈ beta_SS / sqrt(1 + c^2 * sigma_u^2)`), complete both blanks to compute the log-odds approximation `b_zla` and convert it to an odds ratio `or_zla` from `b_ss`, `sig_hat`, and `c2`.

```r
# Convert a cluster-specific log-odds slope into a population-averaged OR
b_ss <- 1.658
sig_hat <- 1.771
c2 <- 0.3458
b_zla <- ____
or_zla <- ____
round(c(log_odds = b_zla, or = or_zla), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_zla[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_zla[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*or_zla[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*or_zla[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*or_zla[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb_zla\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_zla[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_zla[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)]|[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])|[(][ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*[)])|(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*\\*[ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-0?\\.5|[(][ \\t]*-(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])|[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-0?\\.5|[(][ \\t]*-(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)]|[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])|[(][ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*[)])|(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*\\*[ \\t]*[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-0?\\.5|[(][ \\t]*-(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])|[(][0-9A-Za-z_ \\t*+^.()]+[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-0?\\.5|[(][ \\t]*-(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_zla[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(]|[(][ \\t]*[(]|[(])|(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]|[(])[ \\t]*(?:1[ \\t]*\\+[ \\t]*(?:(?:c2[ \\t]*\\*[ \\t]*(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])|(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*c2|sig_hat[ \\t]*\\*[ \\t]*c2[ \\t]*\\*[ \\t]*sig_hat|sig_hat[ \\t]*\\*[ \\t]*sig_hat[ \\t]*\\*[ \\t]*c2)|[(][ \\t]*(?:c2[ \\t]*\\*[ \\t]*(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])|(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*c2|sig_hat[ \\t]*\\*[ \\t]*c2[ \\t]*\\*[ \\t]*sig_hat|sig_hat[ \\t]*\\*[ \\t]*sig_hat[ \\t]*\\*[ \\t]*c2)[ \\t]*[)])|(?:(?:c2[ \\t]*\\*[ \\t]*(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])|(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*c2|sig_hat[ \\t]*\\*[ \\t]*c2[ \\t]*\\*[ \\t]*sig_hat|sig_hat[ \\t]*\\*[ \\t]*sig_hat[ \\t]*\\*[ \\t]*c2)|[(][ \\t]*(?:c2[ \\t]*\\*[ \\t]*(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])|(?:(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)|[(][ \\t]*(?:(?:sig_hat|[(][ \\t]*sig_hat[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:2|[(][ \\t]*2[ \\t]*[)])|sig_hat[ \\t]*\\*[ \\t]*sig_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*c2|sig_hat[ \\t]*\\*[ \\t]*c2[ \\t]*\\*[ \\t]*sig_hat|sig_hat[ \\t]*\\*[ \\t]*sig_hat[ \\t]*\\*[ \\t]*c2)[ \\t]*[)])[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*(?:(?:[)][ \\t]*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*(?:[)][ \\t]*)?(?:[)][ \\t]*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:\\^|\\*\\*)[ \\t]*(?:-0?\\.5|[(][ \\t]*-(?:0?\\.5|1[ \\t]*/[ \\t]*2)[ \\t]*[)])[ \\t]*(?:\\*[ \\t]*(?:b_ss|[(][ \\t]*b_ss[ \\t]*[)])[ \\t]*)?(?:[)][ \\t]*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*or_zla[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_zla[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_zla[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Exact match. Dividing 1.658 by sqrt(1 + 0.3458 times 1.771^2) gives 1.15 on the log-odds scale, or an odds ratio of 3.15, right beside GEE at 3.03.","no":"Divide b_ss by sqrt(1 + c2 times sig_hat^2) for b_zla, then exponentiate b_zla with exp(b_zla) to get the odds ratio."}
::hint Remember to square sig_hat inside sqrt(1 + c2 * sig_hat^2).
::hint Use exp() to transform log-odds b_zla into an odds ratio.
::solution
```r
# Convert a cluster-specific log-odds slope into a population-averaged OR
b_ss <- 1.658
sig_hat <- 1.771
c2 <- 0.3458
b_zla <- b_ss / sqrt(1 + c2 * sig_hat^2)
or_zla <- exp(b_zla)
round(c(log_odds = b_zla, or = or_zla), 2)
#> log_odds       or 
#>     1.15     3.15
```

=== step === concept
## Which Model Answers Your Question?

Now return to leadership's decision from the opening slide. Neither analyst made an error: both numbers are true, and you should report each one with the exact question it answers.

<img src="www/lesson-diagrams/GEE-or-Mixed-Model-Two-Different-Questions/gee-vs-glmm-decision.svg" alt="Decision table comparing GEE (population-averaged) and Generalized Linear Mixed Model (cluster-specific) across core decision, binary odds ratio, correlation handling, linear outcome, and standard R package." class="lesson-diagram">

Tell the VP plainly: "Inside a given call center switching to the new checklist, the odds of first-call resolution multiply by roughly **5.25x** (`OR = 5.25`). Averaged across the whole support network, overall odds multiply by roughly **3.0x** (`OR = 3.03`)."

=== step === concept
## Standard R Syntax Side by Side

In desktop R scripts and published papers, you will rarely write the sandwich matrix or quadrature grid by hand. Two workhorse packages wrap those exact calculations in one call each (shown here as static syntax to recognize, since neither runs inside this browser lesson):

```r-static
# Population-averaged (GEE) with independence working correlation
geepack::geeglm(resolved ~ checklist, id = center,
                family = binomial, corstr = "independence", data = calls)

# Cluster-specific (mixed-effects logistic model)
lme4::glmer(resolved ~ checklist + (1 | center),
            family = binomial, data = calls)
```

In `geepack::geeglm()`, setting `corstr = "independence"` reproduces our base-R `glm()` plus cluster-robust sandwich SE exactly.

Next in the course, you will handle time-ordered correlation inside a group, followed by mixed-model fit diagnostics.

=== step === quiz
## Pick the Right Model

Select every statement that is **true** for our 30-center binary call-center study.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"All three true statements selected. The smaller GEE odds ratio is not a bug: it reflects averaging across diverse center baselines.", "no":"Re-check whether a smaller GEE odds ratio signals a bug, and compare which model targets network-wide averages versus a single center."}
- Use GEE when budgeting for the expected resolution lift averaged across the whole support network.
- Use a mixed-effects logistic model when coaching a specific call center or predicting one site with its random intercept.
- Both OR = 3.03 and OR = 5.25 can be simultaneously right on the exact same 600 calls.
- Because 3.03 is much smaller than 5.25, the GEE fit must have a coding error or missed clustering.
::hint Ask whether the two models estimate the same parameter or two different parameters.
::hint Remember our quadrature check reproduced OR = 3.01 directly from the mixed-effects model!

=== step === concept
## References

::prose-only the sources are text, not a visual

- Zeger, S. L., Liang, K.-Y., & Albert, P. S. (1988). Models for longitudinal data: A generalized estimating equation approach. *Biometrics*, 44(4), 1049-1060. [https://doi.org/10.2307/2531734](https://doi.org/10.2307/2531734)
- Liang, K.-Y., & Zeger, S. L. (1986). Longitudinal data analysis using generalized linear models. *Biometrika*, 73(1), 13-22. [https://doi.org/10.1093/biomet/73.1.13](https://doi.org/10.1093/biomet/73.1.13)
- Højsgaard, S., Halekoh, U., & Yan, J. *geepack: Generalized Estimating Equation Package* (CRAN). [https://cran.r-project.org/package=geepack](https://cran.r-project.org/package=geepack)
- Bates, D., Mächler, M., Bolker, B., & Walker, S. *lme4: Linear Mixed-Effects Models using Eigen and S4* (CRAN). [https://cran.r-project.org/package=lme4](https://cran.r-project.org/package=lme4)

=== step === complete
## Lesson Complete

You now know why GEE and mixed-effects logistic models return different odds ratios on clustered binary data while linear models agree. Averaging curved S-curves flattens the population slope, so each model answers a distinct practical question.

In base R, you can now compute the population-averaged fit with its cluster-robust sandwich SE and fit the cluster-specific mixed model by quadrature. You can also connect both estimates with the Zeger-Liang-Albert formula and recognize `geepack::geeglm()` and `lme4::glmer()` calls on sight.
