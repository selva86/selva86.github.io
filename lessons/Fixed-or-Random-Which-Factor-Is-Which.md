---
title: "ANOVA and Multiple Comparisons Lesson 4: Fixed vs. Random Effects"
description: "Learn how to tell fixed factors from random factors, why treating a random factor as fixed shrinks standard errors, and how to fit mixed-model tests and variance components in base R and nlme."
catalog_blurb: "Classify fixed vs random factors and test effects across sampled groups"
post_type: "LESSON"
curriculum_id: "4.50.4"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "4"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "When-an-Effect-Depends-on-Another.html"
course_next: "Asking-a-Specific-Question-of-Your-Groups.html"
target_minutes: "14"
---

=== step === cover
## Fixed vs. Random Effects
<img src="www/lesson-scenes/Fixed-or-Random-Which-Factor-Is-Which.webp" alt="Two sampled tabletop heat-sealer presses inside a dashed circle producing mismatched clean green and peeling amber snack-pouch seals, backed by five uncolored untested presses" class="lesson-scene-img">

A packaging engineer needs to pick one heat-sealer temperature for flexible snack pouches across an entire factory floor. She tests three temperature settings on 12 sealing machines pulled from a pool of hundreds of machines, running three pouches per setting on each machine.

One standard analysis looks at those 108 pouches and announces that the highest temperature wins with overwhelming certainty. A second analysis on the exact same 108 pouches concludes that the gap could easily be chance once she moves to machines that were not in her sample.

Both analyses are built from the same measurements, yet one pushes her to retool the whole plant while the other tells her to pause.

Why can two tests on the exact same pouch data give such opposite verdicts about which temperature works best across the plant?

=== step === concept
## One Goal Changes What You Count

Start with the two factors inside the packaging plant study. Look at how differently the engineer plans to use each one once the test ends.

| Factor | Levels tested | Used again next month? | What she wants to conclude |
| --- | --- | --- | --- |
| Temperature | Low, Med, High | Yes, those exact 3 settings | Compare Low vs. Med vs. High directly |
| Machine | 12 machines (M01 to M12) | No, future orders run on any plant machine | Generalize to the whole factory floor |

A **fixed factor** has specific levels you chose on purpose and plan to compare directly. A **random factor** is a sample of groups drawn from a larger pool you want to generalize to.

Ask one practical question before modeling: if you repeated the study next month, would you pick the exact same levels, or draw a fresh batch from a larger pool?

=== step === concept
## Check a Tricky Case Before Guessing

The same column name can play either role depending on your goal. If a company only owns 2 warehouses and never plans to open another, warehouse is fixed; if those 2 stand in for 50 regional sites, warehouse is random.

| Study scenario | Factor | Same levels next study? | Role |
| --- | --- | --- | --- |
| Comparing 3 chosen film thicknesses | Film thickness | Yes, exact 3 specs | Fixed |
| Testing 15 pallets pulled from daily stock | Pallet | No, fresh pallets next run | Random |
| Comparing 4 target bake times | Bake time | Yes, exact 4 times | Fixed |
| Timing 10 packers out of 200 staff | Packer | No, fresh staff sample | Random |

One practical limit matters too: to estimate how widely a random pool varies, you usually want roughly 5 or more sampled levels. With only 2 or 3 levels, the spread estimate is too shaky to trust.

=== step === quiz
## Classify the Factors

Select every factor below that should be modeled as a **random factor** when the team wants to generalize beyond the tested units.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Both the 14 trucks and the 9 ovens are samples drawn from larger pools (300 trucks and 120 stores) that you want to generalize to.", "no":"Look for factors whose tested levels are a sample drawn from a larger population, not the exact options you plan to ship or compare."}
- 14 delivery trucks pulled from a fleet of 300 to test fuel efficiency across the fleet
- 3 specific brake-pad compounds the team is choosing between for production
- 9 bakery ovens sampled from a chain of 120 stores to estimate typical crust browning
- The 2 billing plans (monthly vs annual) offered to every customer
::hint Ask: if this study ran again next month, would the team use the exact same levels or pull a new sample?

=== step === concept
## Build the 108 Pouch Seal Tests

Now that `temp` is fixed and `machine` is random, let us inspect the 108 pouch seal strengths to see why two analyses disagree.

First, three base R helpers build the balanced table:

- `expand.grid()` creates all 108 machine, temperature, and replicate rows.
- `sprintf("M%02d", 1:12)` formats machine names (`%02d` pads digits to two places, like `M01`).
- `interaction()` assigns one unique ID to each machine-temperature pair.

Each simulated seal strength adds five pieces in Newtons (N):

- `40`: baseline seal strength at `Low` heat.
- `t_eff`: true temperature lifts (`0`, `0.9`, and `1.8` N for `Low`, `Med`, `High`).
- `b_m`: 12 random machine baseline shifts (SD `2.5` N).
- `b_mt`: 36 random machine-by-temperature shifts (SD `2.2` N).
- `rnorm(108, 0, 0.9)`: random pouch-to-pouch noise (SD `0.9` N).

Note that `t_eff[seals$temp]` and `b_m[seals$machine]` index by each factor's integer level codes (`1..3` and `1..12`).

```r
# Build the 108-row sealing experiment and inspect the first four rows
set.seed(33)
seals <- expand.grid(
  rep = 1:3,
  temp = factor(c("Low", "Med", "High"), levels = c("Low", "Med", "High")),
  machine = factor(sprintf("M%02d", 1:12))
)
b_m <- rnorm(12, 0, 2.5)
b_mt <- rnorm(36, 0, 2.2)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
head(seals, 4)
#>   rep temp machine strength
#> 1   1  Low     M01    45.44
#> 2   2  Low     M01    43.60
#> 3   3  Low     M01    43.30
#> 4   1  Med     M01    39.62
```

In the first four rows, the three `Low` pouches on `M01` cluster tightly near `44 N` (`45.44`, `43.60`, and `43.30 N`, averaging `44.11 N`), while the first `Med` pouch on that same machine drops to `39.62 N`.

=== step === concept
## Preview Overall vs. Machine Averages

Now use `tapply()` to average seal strength in two ways: first across all 12 machines combined, then separately for four example machines (`M01`, `M04`, `M07`, and `M12`).

```r
# Average seal strength overall and for four individual machines
set.seed(33)
seals <- expand.grid(
  rep = 1:3,
  temp = factor(c("Low", "Med", "High"), levels = c("Low", "Med", "High")),
  machine = factor(sprintf("M%02d", 1:12))
)
b_m <- rnorm(12, 0, 2.5)
b_mt <- rnorm(36, 0, 2.2)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
round(tapply(seals$strength, seals$temp, mean), 2)
m_tab <- tapply(seals$strength, list(seals$machine, seals$temp), mean)
round(m_tab[c("M01", "M04", "M07", "M12"), ], 2)
#>   Low   Med  High 
#> 40.40 41.45 41.97 
#>       Low   Med  High
#> M01 44.11 40.61 39.68
#> M04 39.96 45.43 40.56
#> M07 38.47 41.41 43.50
#> M12 41.09 43.98 40.23
```

Overall, `High` averages `41.97 N` versus `40.40 N` for `Low`, a `+1.57 N` lift (`Med` sits at `41.45 N`). Look at the four individual machines, though: `M07` jumps `+5.03 N` from `Low` to `High`, `M04` rises `+0.60 N`, while `M12` dips `-0.86 N` and `M01` drops `-4.43 N`.

=== step === concept
## What Treating Machines as Fixed Prints

Now run the standard two-way interaction model `aov(strength ~ temp * machine, data = seals)`. This treats both temperature and the 12 sampled machines as fixed factors.

<img src="www/lesson-diagrams/Fixed-or-Random-Which-Factor-Is-Which/within-vs-between-machine-noise.webp" alt="One heat-sealer press beside three matching green-sealed snack pouches on the left, contrasted with two presses on the right producing one green seal and one peeling amber seal" data-caption="The fixed model measures tiny within-machine wobble (left) instead of big swings between machines, from intact green to peeling amber seals (right)." class="lesson-intuition-img">

```r
# Fit the wrong model that treats the 12 sampled machines as fixed
set.seed(33)
seals <- expand.grid(
  rep = 1:3,
  temp = factor(c("Low", "Med", "High"), levels = c("Low", "Med", "High")),
  machine = factor(sprintf("M%02d", 1:12))
)
b_m <- rnorm(12, 0, 2.5)
b_mt <- rnorm(36, 0, 2.2)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
summary(aov(strength ~ temp * machine, data = seals))
#>              Df Sum Sq Mean Sq F value   Pr(>F)    
#> temp          2   46.3   23.15   23.16 1.71e-08 ***
#> machine      11  802.1   72.92   72.98  < 2e-16 ***
#> temp:machine 22  258.7   11.76   11.77 5.40e-16 ***
#> Residuals    72   71.9    1.00                     
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Look closely at the `temp` row: `F value = 23.16` and `Pr(>F) = 1.71e-08`, a tiny p-value with three stars. It got that ratio by dividing `temp` Mean Sq (`23.15`) by `Residuals` Mean Sq (`1.00`, written \(MS_E\), where `E` stands for residual error).

Why is that misleading? `Residuals` (`MS_E = 1.00`) only measures pouch-to-pouch wobble inside the *same* machine and temperature. By contrast, `temp:machine` (with `A` = `temp` and `B` = `machine`) shows the `temp:machine` mean square (`11.76`, written \(MS_{AB}\)) is nearly 12 times larger than the `Residuals` mean square (`1.00`, written \(MS_E\)), or about 3.4 times larger on the square-root (SD) scale.

=== step === quiz
## Predict the Real Noise Yardstick

In the fixed-factor output, `temp` has Mean Sq `23.15`, `machine` has Mean Sq `72.92`, `temp:machine` has Mean Sq `11.76`, and `Residuals` has Mean Sq `1.00`. If we judge `High` vs. `Low` for *unseen* machines by dividing `temp` Mean Sq by `temp:machine` Mean Sq instead of `Residuals`, what happens to the `F`-ratio?

::predict {"correct":2, "gate":true, "code":"23.15 / 11.76", "ok":"Spot on. Dividing 23.15 by 11.76 drops the F-ratio from 23.16 down to about 1.97.", "no":"Compare the two denominators: MS_E is 1.00, while MS_AB (temp:machine) is 11.76, almost 12 times larger."}
- It stays near 23 because the pouch data did not change
- It drops sharply to about 2.0
- It falls below 0.5 because machine baseline spread is 72.92
::hint Remember F equals numerator Mean Sq divided by denominator Mean Sq. The new denominator is temp:machine (11.76), not machine (72.92).

=== step === concept
## Test Against the Interaction Denominator

In base R, `machine` moves out of the fixed formula (`temp * machine`) and into `Error(machine / temp)` so `aov()` treats `machine` as a random error source rather than a fixed factor.

Because `machine` is crossed with `temp` (every machine runs all 3 temperatures), the slash `/` splits the error into three separate tables (strata): overall machine baselines (`machine`), the machine-by-temperature interaction (`machine:temp`), and pouch-to-pouch noise (`Within`).

```r
# Fit the proper mixed-model ANOVA treating machine as random
set.seed(33)
seals <- expand.grid(
  rep = 1:3,
  temp = factor(c("Low", "Med", "High"), levels = c("Low", "Med", "High")),
  machine = factor(sprintf("M%02d", 1:12))
)
b_m <- rnorm(12, 0, 2.5)
b_mt <- rnorm(36, 0, 2.2)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
summary(aov(strength ~ temp + Error(machine / temp), data = seals))
#> 
#> Error: machine
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> Residuals 11  802.1   72.92               
#> 
#> Error: machine:temp
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> temp       2  46.29   23.15   1.968  0.164
#> Residuals 22 258.70   11.76               
#> 
#> Error: Within
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> Residuals 72  71.94  0.9992               
```

Read the three strata from top to bottom:

- `Error: machine` (`Df = 11`, `Mean Sq = 72.92`): baseline differences between machines, which cancel out when comparing temperatures inside the same machine.
- `Error: machine:temp` (`Df = 22`, `Residuals = 11.76`): the right denominator (\(MS_{AB}\)) for `temp`. Dividing `23.15` by `11.76` gives `F = 1.968` and `p = 0.164`, no longer significant.
- `Error: Within` (`Df = 72`, `Mean Sq = 0.9992`): pure pouch-to-pouch noise inside one machine-temperature cell (\(MS_E\)).

Every unseen machine brings a new temperature preference, so `MS_AB` is the yardstick that protects you from overconfidence.

=== step === concept
## Why the Wrong Denominator Shrinks Intervals

The same denominator error distorts confidence intervals. Each temperature has `36` pouches (`12` machines times `3` replicates), so the standard error of `High` minus `Low` is \(\sqrt{2 \cdot MS / 36}\) (the `2` appears because two means are subtracted).

To form a 95% confidence interval, multiply that SE by the critical value `qt(0.975, df)` (the 97.5th percentile of the `t` distribution). The fixed model uses `df = 72` (`Within` residuals), while the mixed model uses `df = 22` (`machine:temp` residuals).

<img src="www/lesson-diagrams/Fixed-or-Random-Which-Factor-Is-Which/denominator-ci-comparison.svg" alt="Two 95 percent confidence intervals for the same +1.57 N High minus Low difference: using MS_E gives SE 0.24 N from 1.10 to 2.04 N, while using MS_AB gives SE 0.81 N from -0.10 to 3.25 N crossing zero" class="lesson-diagram">

=== step === concept
## Verify Both Intervals in R

Run the calculation directly in R. The first `aov()` call extracts `ms_e` (`0.9992`, row `4` of the fixed table), and the second extracts `ms_ab` (`11.76`, row `2` of `Error: machine:temp`). In both calls, `[[1]]` unwraps the first table inside `summary(aov(...))`.

```r
# Compare 95% confidence intervals for High minus Low under both denominators
set.seed(33)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
seals <- expand.grid(rep = 1:3, temp = factor(names(t_eff), levels = names(t_eff)),
  machine = factor(sprintf("M%02d", 1:12)))
b_m <- rnorm(12, 0, 2.5)
b_mt <- rnorm(36, 0, 2.2)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
ms_e <- summary(aov(strength ~ temp * machine, data = seals))[[1]][4, "Mean Sq"]
ms_ab <- summary(aov(strength ~ temp + Error(machine / temp), data = seals))[["Error: machine:temp"]][[1]][2, "Mean Sq"]
d_hl <- diff(tapply(seals$strength, seals$temp, mean)[c("Low", "High")])
se <- sqrt(2 * c(fixed = ms_e, mixed = ms_ab) / 36)
t_crit <- qt(0.975, c(72, 22))
round(data.frame(se = se, lo = d_hl - t_crit * se, hi = d_hl + t_crit * se), 2)
#>         se   lo   hi
#> fixed 0.24  1.1 2.04
#> mixed 0.81 -0.1 3.25
```

Read both rows side by side: the fixed model reports `SE = 0.24` with a narrow interval `[1.10, 2.04]` that excludes `0`, whereas the mixed model widens `SE` to `0.81` (3.4 times larger) and shifts the interval to `[-0.10, 3.25]`, which crosses `0`.

=== step === quiz
## Estimate the Wider Standard Error

Suppose another sealing study also tests `12` machines with `3` pouches per cell (`36` pouches per temperature) and finds `MS_AB = 11.76`. Using `sqrt(2 * 11.76 / 36)`, roughly how wide is the standard error in Newtons?

::slider-guess {"gate":true, "min":0.1, "max":2.0, "step":0.05, "start":0.4, "answer":0.81, "tol":0.15, "label":"Estimated mixed-model SE (N):", "unit":" N", "ok":"Close! 2 times 11.76 divided by 36 is 0.65, and its square root is 0.81 N.", "no":"First compute 2 times 11.76 divided by 36 (about 0.65), then take its square root (just below 1)."}
::hint 2 times 11.76 is about 23.5, and 23.5 / 36 is roughly 0.65. Ask which number squared is close to 0.65.

=== step === concept
## One Setting per Machine and ICC

In our pouch study, every machine tested all three temperatures. Now consider a companion layout where each random machine only ever runs *one* setting: `12` machines with `4` pouches each (`48` pouches total, `6` machines on `Low` and `6` on `High`).

<img src="www/lesson-diagrams/Fixed-or-Random-Which-Factor-Is-Which/clustered-vs-independent-pouches.webp" alt="Four dashed machine clusters in a two-by-two grid: the two left clusters mix green and peeling amber snack pouches, while the top-right holds four green seals and bottom-right holds four peeling amber seals" data-caption="Mixed seals inside each machine (left) stay near 48 independent tests; matching seals inside each machine (right) shrink toward 12." class="lesson-intuition-img">

The **intraclass correlation (ICC)** measures the share of total variance that sits between machines instead of between pouches on the same machine. The **design effect**, `1 + (4 - 1) * ICC`, converts `48` clustered pouches into how many independent observations they truly carry.

| ICC | Pouches inside the same machine | Design effect | Effective sample size |
| --- | --- | --- | --- |
| `0.00` | Unrelated (machines are identical) | `1.00` | `48` independent pouches |
| `0.30` | Moderately alike (30% between machines) | `1.90` | About `25` (`48 / 1.90`) |
| `1.00` | 4 identical copies per machine | `4.00` | `12` independent points |

=== step === widget
## Watch Coverage Drop as ICC Climbs

The simulator compares four methods on that `12`-machine, `4`-pouch design, including `Ordinary OLS` (plain `lm()` ignoring which machine ran each pouch) and `Cluster means / mixed model`. It reports **coverage**: the share of 95% confidence intervals that catch the true effect.

Start at `0.30`, then drag the ICC slider from `0.00` up to `0.50` and watch `Ordinary OLS` coverage against `Cluster means / mixed model`.

::widget cluster-icc-sim {"k":12,"m":4,"tau":0.5,"iccMax":0.5,"levels":11,"start":6,"sims":2000,"seed":19}

At `0.00`, all four coverage rates sit near `95%`. As the ICC climbs, ordinary OLS keeps trusting the tiny within-machine error, its interval misses the true effect far more often than 5% of the time, and only the cluster-aware methods keep coverage near `95%`.

=== step === quiz
## Pick the Right Mixed-Model Steps

Put these four actions in order to test a fixed factor `A` across a random sample of units `B` properly.

::reorder {"gate":true, "prompt":"Arrange the steps from study design to confidence interval.", "ok":"Exact order. Classify the generalization target first, verify replication, fit the right Error() stratum, then build intervals from MS_AB.", "no":"Start with the decision about generalizing to unseen units B before checking replication or fitting R models."}
- Decide whether you want to generalize beyond the sampled units B (making B random).
- Confirm each unit B has replicates at each level of A so both A:B interaction and Within noise exist.
- Run aov(y ~ A + Error(B / A)) so R tests A against the A:B interaction mean square (MS_AB).
- Build confidence intervals using MS_AB and its degrees of freedom instead of MS_E.
::hint Design choices come before checking the data structure, which comes before fitting the model and computing intervals.

=== step === tryit
## Lab 1: Test Jaw Type Across 10 Sampled Machines

A second trial at the same plant compares `2` fixed sealing-jaw shapes (`Flat` and `Ribbed`) across `10` randomly sampled machines (`J01` to `J10`), with `3` replicate pouches per cell (`60` rows in `jaws`).

Replace the `____` blanks to fit `mixed_fit` using `aov()` with `jaw` as the fixed factor and `machine` as the random factor crossed with `jaw` (via `Error(machine / jaw)`), then print `summary(mixed_fit)`.

```r
# Build the 10-machine jaw-type dataset and fit the mixed-model ANOVA
set.seed(12)
jaws <- expand.grid(
  rep = 1:3,
  jaw = factor(c("Flat", "Ribbed"), levels = c("Flat", "Ribbed")),
  machine = factor(sprintf("J%02d", 1:10))
)
bm <- rnorm(10, 0, 2.2)
bmj <- rnorm(20, 0, 2.0)
je <- c(Flat = 0, Ribbed = 1.4)
idx <- as.integer(interaction(jaws$machine, jaws$jaw))
jaws$strength <- round(38 + je[jaws$jaw] + bm[jaws$machine] + bmj[idx] + rnorm(nrow(jaws), 0, 0.8), 2)

mixed_fit <- ____
summary(____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(mixed_fit|jaws)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jaws\\$strength[ \\t]*(?:<-|=)[ \\t]*)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*mixed_fit[ \\t]*[)][\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mixed_fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mixed_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?aov[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:strength[ \\t]*~[ \\t]*(?:jaw[ \\t]*\\+[ \\t]*Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)]|Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)][ \\t]*\\+[ \\t]*jaw))[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws|(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:strength[ \\t]*~[ \\t]*(?:jaw[ \\t]*\\+[ \\t]*Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)]|Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)][ \\t]*\\+[ \\t]*jaw)))[ \\t]*[)])\\s*[)]|(?:(?:stats::)?aov[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:strength[ \\t]*~[ \\t]*(?:jaw[ \\t]*\\+[ \\t]*Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)]|Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)][ \\t]*\\+[ \\t]*jaw))[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws|(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:strength[ \\t]*~[ \\t]*(?:jaw[ \\t]*\\+[ \\t]*Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)]|Error[ \\t]*[(][ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*[)][ \\t]*\\+[ \\t]*jaw)))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*mixed_fit[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*mixed_fit[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Using Error(machine / jaw) tests jaw against MS_AB (10.39) with 9 df, giving F = 5.632 and p = 0.0417 instead of a wildly inflated fixed-model F over 100.", "no":"Use aov(strength ~ jaw + Error(machine / jaw), data = jaws) to assign mixed_fit, then pass mixed_fit into summary()."}
::hint Put the fixed factor jaw before the plus sign, and wrap machine / jaw inside Error() on the right.
::hint Pass mixed_fit into summary() on the line after you fit the model.
::solution
```r
# Build the 10-machine jaw-type dataset and fit the mixed-model ANOVA
set.seed(12)
jaws <- expand.grid(
  rep = 1:3,
  jaw = factor(c("Flat", "Ribbed"), levels = c("Flat", "Ribbed")),
  machine = factor(sprintf("J%02d", 1:10))
)
bm <- rnorm(10, 0, 2.2)
bmj <- rnorm(20, 0, 2.0)
je <- c(Flat = 0, Ribbed = 1.4)
idx <- as.integer(interaction(jaws$machine, jaws$jaw))
jaws$strength <- round(38 + je[jaws$jaw] + bm[jaws$machine] + bmj[idx] + rnorm(nrow(jaws), 0, 0.8), 2)

mixed_fit <- aov(strength ~ jaw + Error(machine / jaw), data = jaws)
summary(mixed_fit)
#> 
#> Error: machine
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> Residuals  9  393.2   43.69               
#> 
#> Error: machine:jaw
#>           Df Sum Sq Mean Sq F value Pr(>F)  
#> jaw        1  58.53   58.53   5.632 0.0417 *
#> Residuals  9  93.53   10.39                 
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#> 
#> Error: Within
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> Residuals 40  21.37  0.5343               
```

Notice how `jaw` still clears `0.05` (`p = 0.0417`), yet its `F`-ratio is `5.632` on `9` denominator df instead of the inflated fixed-model `F = 109.54` (`p = 5.11e-13`)!

=== step === concept
## Estimate Variance Components with nlme::lme()

`aov(... + Error(...))` gives the proper `F`-test, but it does not print each random variance directly. To measure how big the machine swings are compared to pouch-to-pouch noise, fit the matching mixed model using `lme()` from R's built-in `nlme` package (many R teams also fit the same model with the `lme4` package).

In `random = ~ 1 | machine / temp`, `~ 1` means a random intercept shift for each group, and `machine / temp` creates one shift per machine and one per temperature inside each machine (the interaction). `VarCorr()` extracts those estimated variances and standard deviations.

```r
# Fit the matching mixed model in nlme and inspect F-test and variance components
library(nlme)
set.seed(33)
t_eff <- c(Low = 0, Med = 0.9, High = 1.8)
seals <- expand.grid(rep = 1:3, temp = factor(names(t_eff), levels = names(t_eff)),
  machine = factor(sprintf("M%02d", 1:12)))
b_m <- rnorm(12, 0, 2.5); b_mt <- rnorm(36, 0, 2.2)
idx <- as.integer(interaction(seals$machine, seals$temp))
seals$strength <- round(40 + t_eff[seals$temp] + b_m[seals$machine] + b_mt[idx] + rnorm(108, 0, 0.9), 2)
fit_lme <- lme(strength ~ temp, random = ~ 1 | machine / temp, data = seals)
anova(fit_lme)
VarCorr(fit_lme)
#>             numDF denDF   F-value p-value
#> (Intercept)     1    72 2522.7343  <.0001
#> temp            2    22    1.9683  0.1635
#>             Variance     StdDev   
#> machine =   pdLogChol(1)          
#> (Intercept) 6.7957860    2.6068728
#> temp =      pdLogChol(1)          
#> (Intercept) 3.5866704    1.8938507
#> Residual    0.9991992    0.9995995
```

Read both tables line by line:

- `anova(fit_lme)`: skip the `(Intercept)` row (it only tests whether overall seal strength equals zero). For `temp`, `numDF = 2`, `denDF = 22`, `F-value = 1.9683`, and `p-value = 0.1635`, matching `aov(strength ~ temp + Error(machine / temp))`.
- `VarCorr(fit_lme)` label: `pdLogChol(1)` is simply `nlme`'s internal label for a single random intercept for each random term (`machine`, and `temp` within `machine`).
- Variance share (`6.80 + 3.59 + 1.00 = 11.39`): `60%` is machine baseline (`machine = 6.80`, `SD = 2.61`), `31%` is machine-by-temperature interaction (`temp` inside `machine = 3.59`, `SD = 1.89`), and only `9%` is pouch-to-pouch noise (`Residual = 1.00`, `SD = 1.00`).

=== step === concept
## How Mean Squares Recover Variance Components

With `a = 3` temperatures and `r = 3` pouches per cell, each mean square stacks variance from below: `MS_AB` (`11.76`) stacks pouch noise (`MS_E = 1.00`) plus `r = 3` copies of interaction variance, and `MS_B` (`72.92`) stacks `MS_AB` plus `a * r = 9` copies of machine baseline variance.

Subtracting adjacent mean squares peels off the lower layer to recover the **variance components** (\(\sigma_B^2\), \(\sigma_{AB}^2\), \(\sigma_E^2\)):

| Random source | Variance component formula | Hand calculation from `aov()` | `VarCorr(fit_lme)` |
| --- | --- | --- | --- |
| Pouch noise (`E`) | \(MS_E = \sigma_E^2\) | `0.9992` | `0.9992` |
| Interaction (`AB`) | \((MS_{AB} - MS_E) / r\) | `(11.76 - 1.00) / 3 = 3.59` | `3.5867` |
| Machine baseline (`B`) | \((MS_B - MS_{AB}) / (a \cdot r)\) | `(72.92 - 11.76) / 9 = 6.80` | `6.7958` |

The two tools agree to two decimals. Even better, treating `machine` as random means adding 100 new machines adds zero extra fixed parameters to estimate: the model only summarizes the spread of the pool they came from.

=== step === quiz
## Fill in the Mixed-Model Pieces

::fill-blank {"gate":true, "prompt":"In a balanced mixed design, the ___ denominator tests the fixed factor across random groups, while VarCorr() reports the ___ of each random source instead of a separate parameter per group.", "blanks":["MS_AB","variance"], "bank":["MS_AB","variance","MS_E","p-value"], "ok":"Exactly right. MS_AB captures group-by-treatment variation for the F-test, and VarCorr() summarizes each random pool with a variance (and SD).", "no":"Remember which mean square accounts for treatments behaving differently across random groups, and what single spread number describes a random pool."}
::hint The first blank is the interaction mean square from Error(machine:temp). The second blank is the squared spread printed in the first column of VarCorr().

=== step === concept
## Small Random Groups Shrink Toward the Mean

Once a mixed model knows how much machines truly differ (\(\sigma_B^2\)) compared to single-pouch noise (\(\sigma_E^2\)), it produces more reliable estimates for each machine.

Consider a baseline audit of `6` machines at `Med` heat with uneven sample sizes: `M1` to `M3` ran only `2` or `3` pouches, while `M4` to `M6` ran `18` to `22` pouches.

Two `nlme` helpers extract the model estimates from `strength ~ 1` (an overall mean with no predictors): `fixef()` returns the pooled grand mean (`41.91 N`), and `ranef()` returns each machine's offset from it. Writing `ranef(fit_a)[names(raw), 1]` reorders those offsets to match `raw` and extracts column `1`.

```r
# Compare raw machine averages to partially pooled nlme::lme() estimates
library(nlme)
set.seed(21)
audit <- data.frame(
  machine = factor(rep(c("M1", "M2", "M3", "M4", "M5", "M6"), times = c(2, 2, 3, 18, 20, 22))),
  strength = round(c(rnorm(2, 46.5, 4.2), rnorm(2, 34.5, 4.2), rnorm(3, 44.0, 4.2),
    rnorm(18, 43.0, 4.2), rnorm(20, 38.0, 4.2), rnorm(22, 41.0, 4.2)), 1)
)
fit_a <- lme(strength ~ 1, random = ~ 1 | machine, data = audit)
round(fixef(fit_a), 2)
VarCorr(fit_a)
raw <- tapply(audit$strength, audit$machine, mean)
pooled <- as.numeric(fixef(fit_a)) + ranef(fit_a)[names(raw), 1]
round(data.frame(n = as.numeric(table(audit$machine)), raw = raw, pooled = pooled, shift = pooled - raw), 2)
#> (Intercept) 
#>       41.91 
#> machine = pdLogChol(1) 
#>             Variance  StdDev  
#> (Intercept)  9.291447 3.048188
#> Residual    22.007560 4.691222
#>     n   raw pooled shift
#> M1  2 49.25  45.27 -3.98
#> M2  2 35.50  38.98  3.48
#> M3  3 45.47  43.90 -1.57
#> M4 18 42.49  42.42 -0.07
#> M5 20 38.85  39.18  0.32
#> M6 22 41.70  41.72  0.02
```

Every row tells a clear story. `M1` (`n = 2`) drops from `49.25` to `45.27` (`-3.98 N`) and `M2` (`n = 2`) climbs from `35.50` to `38.98` (`+3.48 N`), because two pouches are noisy and could easily be lucky or unlucky. Meanwhile, `M4` to `M6` (`n = 18` to `22`) barely move (`0.02` to `0.32 N`).

This automatic pull of noisy small-group means toward the overall mean is called **partial pooling** (or **shrinkage**).

=== step === concept
## See Partial Pooling on One Axis

Watch how strongly the `n = 2` and `n = 3` machines pull toward the `41.91 N` grand mean compared to the well-measured machines (`n = 18` to `22`).

<img src="www/lesson-diagrams/Fixed-or-Random-Which-Factor-Is-Which/partial-pooling-shrinkage.svg" alt="Dumbbell chart of six factory machines showing raw means pulled toward the 41.91 N grand mean: M1 and M2 with n=2 shrink 54 percent, M3 with n=3 shrinks 44 percent, and M4 to M6 with n=18 to 22 shrink only 10 to 12 percent" class="lesson-diagram">

That exact shrinkage fraction comes from one intuitive ratio comparing noise variance to group variance:

\[\text{shrinkage} = \frac{\sigma_E^2}{n\,\sigma_B^2 + \sigma_E^2}\]

In this audit, \(\hat{\sigma}_B^2 = 9.29\) and \(\hat{\sigma}_E^2 = 22.01\) (from `VarCorr(fit_a)` on the previous slide). Plugging in `n = 2` gives `22.01 / (2 * 9.29 + 22.01) = 0.54`, a **54% pull** toward `41.91 N`.

With `n = 20`, the ratio drops to `22.01 / (20 * 9.29 + 22.01) = 0.11`, only an **11% pull**. Large samples mostly speak for themselves; small samples borrow strength from the rest of the pool.

=== step === quiz
## Match Mixed-Model Outputs

::match {"gate":true, "prompt":"Match each R call to what it gives you in a mixed-effects analysis.", "pairs":[["aov(y ~ A + Error(B / A))","F-test for fixed A using MS_AB as denominator"],["VarCorr(fit)","Variance and SD of each random component"],["fixef(fit)","Population-level fixed effect estimates"],["ranef(fit)","Shrunk group offsets from the overall mean"]], "ok":"All four matched. You know which function gives the F-test, the pool variances, the fixed effects, and the shrunk random offsets.", "no":"Separate the F-test formula (aov), variance-component summary (VarCorr), population mean/slope (fixef), and individual group shifts (ranef)."}
::hint Start with the two short nlme extractor names: fixef reads like fixed effects, and ranef reads like random effects.

=== step === tryit
## Lab 2: Fit and Inspect Variance Components

Return to the `jaws` trial (`10` randomly sampled machines, `2` fixed jaw shapes, `3` pouches per cell). Fit the matching mixed model using `lme()` from `nlme`, store it as `jaw_lme` with `random = ~ 1 | machine / jaw`, and pass `jaw_lme` to `VarCorr()` to print the three variance components.

```r
# Fit the matching variance-component model with built-in nlme
library(nlme)
set.seed(12)
jaws <- expand.grid(
  rep = 1:3,
  jaw = factor(c("Flat", "Ribbed"), levels = c("Flat", "Ribbed")),
  machine = factor(sprintf("J%02d", 1:10))
)
bm <- rnorm(10, 0, 2.2)
bmj <- rnorm(20, 0, 2.0)
je <- c(Flat = 0, Ribbed = 1.4)
idx <- as.integer(interaction(jaws$machine, jaws$jaw))
jaws$strength <- round(38 + je[jaws$jaw] + bm[jaws$machine] + bmj[idx] + rnorm(nrow(jaws), 0, 0.8), 2)

jaw_lme <- ____
VarCorr(____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(jaw_lme|jaws)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jaws\\$strength[ \\t]*(?:<-|=)[ \\t]*)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*)?(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*jaw_lme[ \\t]*[)][\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jaw_lme[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jaw_lme[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:nlme::)?lme[ \\t]*[(][ \\t]*(?:(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws|(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw|(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw|(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*,[ \\t]*(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws)[ \\t]*[)])\\s*[)]|(?:(?:nlme::)?lme[ \\t]*[(][ \\t]*(?:(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws|(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw|(?:data[ \\t]*=[ \\t]*)?jaws[ \\t]*,[ \\t]*(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw|(?:random[ \\t]*=[ \\t]*)?~[ \\t]*1[ \\t]*\\|[ \\t]*machine[ \\t]*/[ \\t]*jaw[ \\t]*,[ \\t]*(?:fixed[ \\t]*=[ \\t]*)?strength[ \\t]*~[ \\t]*jaw[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?jaws)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*jaw_lme[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*jaw_lme[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. Machine baseline variance (5.55) and machine-by-jaw interaction variance (3.29) both dwarf the pouch-to-pouch residual variance (0.53).", "no":"Fit jaw_lme with lme(strength ~ jaw, random = ~ 1 | machine / jaw, data = jaws), then call VarCorr(jaw_lme)."}
::hint Supply three arguments to lme(): the fixed formula strength ~ jaw, random = ~ 1 | machine / jaw, and data = jaws.
::hint Pass jaw_lme inside VarCorr() on the line right below.
::solution
```r
# Fit the matching variance-component model with built-in nlme
library(nlme)
set.seed(12)
jaws <- expand.grid(
  rep = 1:3,
  jaw = factor(c("Flat", "Ribbed"), levels = c("Flat", "Ribbed")),
  machine = factor(sprintf("J%02d", 1:10))
)
bm <- rnorm(10, 0, 2.2)
bmj <- rnorm(20, 0, 2.0)
je <- c(Flat = 0, Ribbed = 1.4)
idx <- as.integer(interaction(jaws$machine, jaws$jaw))
jaws$strength <- round(38 + je[jaws$jaw] + bm[jaws$machine] + bmj[idx] + rnorm(nrow(jaws), 0, 0.8), 2)

jaw_lme <- lme(strength ~ jaw, random = ~ 1 | machine / jaw, data = jaws)
VarCorr(jaw_lme)
#>             Variance     StdDev   
#> machine =   pdLogChol(1)          
#> (Intercept) 5.5501284    2.3558710
#> jaw =       pdLogChol(1)          
#> (Intercept) 3.2861954    1.8127866
#> Residual    0.5343222    0.7309735
```

Comparing back to Lab 1 confirms the mean square formula check: `0.5343 + 3 * 3.2862 = 10.39` (Lab 1's `machine:jaw` Mean Sq), matching `MS_AB` from `aov()` identically!

=== step === concept
## Fixed vs. Random at a Glance

Now that each piece is clear, keep this five-row summary handy when setting up your next multi-group experiment.

| Question | Fixed factor | Random factor |
| --- | --- | --- |
| Levels studied | Specific choices you care about directly | A sample drawn from a larger pool |
| Repeat next month? | Pick the exact same levels | Draw a fresh sample of groups |
| What the model estimates | One effect per level | A variance component describing pool spread |
| Test denominator for fixed `A` | `MS_E` (if the other factor is also fixed) | `MS_AB` (treatment by random group) |
| Individual group means | Unshrunk sample averages | Partially pooled (small groups shrink most) |

Whenever your goal reaches beyond the specific batches, sites, or machines you tested, classifying that factor as random keeps your `F`-tests, intervals, and group estimates aligned with reality.

=== step === quiz
## Check One Final Misconception

A food plant tests `4` fixed oven modes across `16` randomly sampled ovens (`3` trays per oven-mode cell) to pick one standard mode for all `200` ovens in its network. Why should the engineer NOT publish a 95% confidence interval for Mode D minus Mode A from `aov(crispness ~ mode * oven)`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Using MS_E ignores how much the mode effect shifts from oven to oven, shrinking the SE and making the interval too narrow for unseen ovens.", "no":"Focus on which variance enters the denominator when generalizing from 16 sampled ovens to all 200 ovens in the network."}
- Because fixed-factor ANOVA cannot compute mean differences when there are more than 10 groups.
- Because it divides by within-cell tray noise (MS_E) instead of the mode-by-oven interaction (MS_AB), shrinking SEs and making intervals too narrow for unseen ovens.
- Because treating oven as random always removes oven baseline variation and makes the F-ratio larger than the fixed-model test.
::hint Ask whether tray-to-tray noise inside the same oven captures how unseen ovens will react to each mode.

=== step === concept
## References
::prose-only the sources are text, not a visual

- R Core Team documentation on `aov` and `Error` strata: [stats::aov manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html)
- Pinheiro, Bates, and R Core Team documentation on linear mixed-effects models: [nlme::lme manual](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/lme.html)
- Gelman, A. (2005). *Analysis of variance: why it is more important than ever*. Annals of Statistics, 33(1), 1-53. [doi:10.1214/009053604000001048](https://doi.org/10.1214/009053604000001048)
- [NIST/SEMATECH Engineering Statistics Handbook: Variance Components (Fixed vs. Random Factors)](https://www.itl.nist.gov/div898/handbook/prc/section4/prc44.htm)

=== step === complete
## You Can Tell Fixed from Random

You can now classify factors as fixed or random from your generalization target, explain why using `MS_E` instead of `MS_AB` inflates `F`-ratios and shrinks confidence intervals, and verify the proper mixed-model test and variance components with `aov(... + Error(...))` and `nlme::lme()`. You also saw how random-effect models shrink noisy small-group estimates toward the overall mean through partial pooling.
