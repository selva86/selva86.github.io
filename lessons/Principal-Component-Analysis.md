---
title: "Unsupervised Learning Lesson 1: PCA in R"
description: "Learn how Principal Component Analysis rotates correlated numeric columns onto orthogonal axes using prcomp(..., scale. = TRUE), scree plots, loadings, and scores."
catalog_blurb: "Turn correlated measurements into scaled components, scree plots, and scores."
post_type: "LESSON"
curriculum_id: "6.9.1"
course_id: "ds-unsupervised"
course_title: "Unsupervised Learning in R"
course_lesson: "1"
course_total: "8"
course_landing: "R-Unsupervised-Learning-Course.html"
course_prev: ""
course_next: "Factor-Analysis.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## PCA in R

<img src="www/lesson-scenes/Principal-Component-Analysis.webp" alt="An oversized vertical tan bar dwarfing a tiny snow crystal beside a diagonal cloud of dots sliced by a long emerald arrow and a shorter perpendicular amber arrow above a mountain ridge" class="lesson-scene-img">

An alpine ski-resort snow-safety team tracks 6 measurements at 24 ridge stations: fresh slab depth in cm, snow-water equivalent in mm (melted-snow depth), slab density in kg/m^3, crystal grain size in mm, wind speed in km/h, and surface temperature in C.

They want one map showing which stations share similar snowpacks. Feed raw units into Principal Component Analysis (PCA) and its first summary axis (PC1) absorbs 99% of the variation, driven almost entirely by slab density. Crystal grain size nearly vanishes, even though large grains mark weak layers that can trigger slides.

Why does mixing density (kg/m^3) and grain size (mm) in one table bury a real hazard clue when you summarize 6 correlated measurements?

=== step === concept
## Too Many Redundant Numbers

Look at four of the 24 ridge stations right after a storm:

| Station | `depth_cm` | `swe_mm` | `density_kgm3` | `grain_mm` | `wind_kmh` | `temp_c` |
|---|---|---|---|---|---|---|
| S01 | 9.2 | 10.8 | 100 | 1.47 | 8.0 | -3.9 |
| S05 | 10.7 | 17.6 | 149 | 1.84 | 8.0 | -8.5 |
| S18 | 16.3 | 54.7 | 333 | 1.72 | 32.5 | -4.7 |
| S20 | 20.2 | 90.0 | 432 | 0.84 | 29.7 | -4.2 |

Notice how tightly several columns move together. When slab depth rises from 9.2 to 20.2 cm, snow-water equivalent climbs from 10.8 to 90.0 mm, density climbs from 100 to 432 kg/m^3, and wind tends to rise too.

**Principal Component Analysis (PCA)** replaces a set of overlapping numeric columns with new summary axes, ordered so the first axis captures the most variation and each next axis captures the largest share left over.

=== step === concept
## Which Measurements Move Together?

Now check how all 6 columns move together across all 24 stations. Green marks positive correlation and blue marks negative.

Scan the grid below for the strong green cells (positive) and the darkest blue cell (negative):

::widget correlation-heatmap {"vars":["depth_cm","swe_mm","density_kgm3","grain_mm","wind_kmh","temp_c"],"matrix":[[1,0.93,0.85,-0.56,0.82,0.28],[0.93,1,0.95,-0.38,0.82,0.08],[0.85,0.95,1,-0.2,0.84,-0.12],[-0.56,-0.38,-0.2,1,-0.26,-0.81],[0.82,0.82,0.84,-0.26,1,-0.04],[0.28,0.08,-0.12,-0.81,-0.04,1]]}

Four columns (`depth_cm`, `swe_mm`, `density_kgm3`, `wind_kmh`) form a strong green group (`r = 0.82` to `0.95`), while the darkest blue cell links two opposite-moving snowpack traits (`r = -0.81`). That overlap is exactly what PCA compresses.

=== step === quiz
## Check: Reading the Correlation Grid

Below are four correlations from the 24-station grid. Which pair moves strongly in opposite directions?

| Pair | Correlation (`r`) |
|---|---|
| `depth_cm` vs `swe_mm` | `+0.93` |
| `depth_cm` vs `density_kgm3` | `+0.85` |
| `density_kgm3` vs `wind_kmh` | `+0.84` |
| `grain_mm` vs `temp_c` | `-0.81` |

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Larger crystal grains (grain_mm) pair with colder surface temperatures (temp_c), giving r = -0.81.", "no":"Check the sign of each correlation: a minus sign means one value rises while the other falls."}
- depth_cm and swe_mm
- grain_mm and temp_c
- density_kgm3 and wind_kmh
::hint A negative correlation (minus sign) means one measurement rises while the other falls.
::hint Look for the one pair in the table above with a negative r value (-0.81).

=== step === concept
## Two Axes From a Correlated Cloud

Before looking at all 6 columns at once, zoom in on two standardized measurements (put on the same z-score scale, centered at 0): `depth_cm` and `swe_mm` (`r = 0.93`). Most stations stretch along one tilted diagonal stripe rather than filling the whole square.

<img src="www/lesson-diagrams/Principal-Component-Analysis/pca-rotation-2d.svg" alt="Equal-scale scatter plot of 24 standardized stations comparing snow depth and snow-water equivalent, showing a long emerald PC1 arrow along the diagonal, a perpendicular amber PC2 arrow at 90 degrees, and dashed projection lines from S01, S10, and S08 onto PC1" class="lesson-diagram">

Imagine spinning a ruler around the center `(0, 0)` until the spread of points projected onto it (dropping perpendicular lines onto the ruler) is as wide as possible. That winning direction is **PC1**, the first **principal component**.

**PC2** is locked **orthogonal** (at an exact 90-degree angle) to PC1, so the two new axes are completely uncorrelated and never double-count the same pattern.

=== step === concept
## Scores and Spread on Those Two Axes

Drop a perpendicular line from any station onto PC1 (just like the dashed projections on the previous diagram) to read its new coordinate, called a **score**. For this 2-column pair, PC1 alone holds 96.5% of the spread, leaving just 3.5% for PC2 (computed by PCA on these two standardized columns):

| Axis | Direction | Spread captured |
|---|---|---|
| PC1 | Along the diagonal (`depth_cm` and `swe_mm` together) | 96.5% |
| PC2 | 90 degrees across PC1 (leftover spread) | 3.5% |

Under the hood, R finds these perpendicular directions in one step using singular value decomposition (SVD), a method that splits the data table into perpendicular axes and their spreads.

=== step === quiz
## Check: What PC1 and PC2 Mean

Two standardized snowpack variables have a strong positive correlation (`r = 0.93`). Which statement best describes what PC1 and PC2 represent?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. PC1 follows the main diagonal direction of greatest spread, and PC2 sits at 90 degrees to capture the remaining variation without repeating PC1.", "no":"Think about spinning two perpendicular axes over a diagonal cloud: PC1 lines up with the longest spread, and PC2 must stay at 90 degrees to it."}
- PC1 copies the first column unchanged and PC2 copies the second column unchanged.
- PC1 runs along the direction of greatest spread, and PC2 runs at 90 degrees to PC1 capturing leftover spread.
- PC1 and PC2 point in the same direction so both maximize correlation with depth_cm.
- PC2 always captures more spread than PC1 because it accounts for noise in both columns.
::hint Picture the dashed right-angle lines dropping from each station onto PC1.
::hint Orthogonal means 90 degrees apart, so PC2 cannot overlap the direction PC1 already used.

=== step === concept
## Why Unscaled Units Hijack PC1

Now scale up to all 6 columns and watch what broke the ski patrol's first attempt. PCA maximizes numeric **variance** (the average squared distance from the mean), so it has no idea what `kg/m^3` or `mm` mean physically.

Compare the raw variance share of each column against its share after z-score standardization (subtracting each column's mean and dividing by its standard deviation):

<img src="www/lesson-diagrams/Principal-Component-Analysis/unscaled-vs-scaled-bars.svg" alt="Side-by-side horizontal bar chart showing raw variance shares where density_kgm3 takes 93.2 percent and grain_mm takes 0.0 percent, compared with standardized variance shares where all six variables equal 16.7 percent" class="lesson-diagram">

In raw units, `density_kgm3` has variance `9,938.23` (`93.2%` of the sum of all 6 raw variances, `10,658.67`), over 22,000x larger than `grain_mm` at `0.45`. After z-score standardization, every column holds an equal 16.7% share (1/6).

=== step === concept
## Seeing the Damage With prcomp()

Base R runs PCA with `prcomp()`. Notice the trailing dot in `scale.`, and that `scale. = FALSE` is the default. In the object it returns, `$sdev` stores each component's standard deviation, so squaring it and dividing by the sum of all squared `$sdev` values gives each component's variance share.

Compare the raw column variances (with `apply(snow, 2, var)`, where `2` picks columns) and run unscaled PCA:

```r
# Compare raw column variances and unscaled PC variance shares on the 24 stations
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
round(apply(snow, 2, var), 2)
#>     depth_cm       swe_mm density_kgm3     grain_mm     wind_kmh       temp_c 
#>        11.51       592.50      9938.23         0.45       105.84        10.14 
p_raw <- prcomp(snow, scale. = FALSE)
round(p_raw$sdev^2 / sum(p_raw$sdev^2), 4)
#> [1] 0.9904 0.0061 0.0028 0.0006 0.0001 0.0000
```

Read both outputs side by side: `density_kgm3` (`9,938.23`) dwarfs `grain_mm` (`0.45`), and unscaled PC1 grabs **99.04%** of total variance, leaving just **0.61%** for PC2 (`0.0061`).

=== step === concept
## Why Unscaled PC1 Beats 93.2%

To see what PC1 is actually built from, open `p_raw$rotation[, 1]`. These are PC1's direction weights: they show how much each input column pulls on PC1, not percentages summing to 1.

```r
# Inspect PC1 direction weights from unscaled PCA
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_raw <- prcomp(snow, scale. = FALSE)
round(p_raw$rotation[, 1], 3)
#>     depth_cm       swe_mm density_kgm3     grain_mm     wind_kmh       temp_c 
#>        0.028        0.226        0.970       -0.001        0.084       -0.003 
```

That explains why unscaled PC1's **99.04%** beats `density_kgm3`'s standalone **93.2%**: `density_kgm3` dominates (`0.970`), and tilting slightly toward correlated `swe_mm` (`0.226`) and `wind_kmh` (`0.084`) sweeps up their shared spread too, leaving `grain_mm` near zero (`-0.001`).

=== step === quiz
## Check: Spot the Unit Trap

Suppose someone converts `grain_mm` (0.50 to 2.82 mm) into micrometers (`grain_mm * 1000`, so 500 to 2820) and reruns unscaled PCA. What happens to PC1?

::predict {"correct":3, "gate":true, "code":"snow_um <- snow\nsnow_um$grain_mm <- snow_um$grain_mm * 1000\np_um <- prcomp(snow_um, scale. = FALSE)\nround(p_um$rotation[, 1], 3)", "ok":"Spot on. Multiplying a column by 1,000 multiplies its variance by 1,000,000, so grain size suddenly dwarfs density and hijacks PC1 (weight -0.999, and the minus sign only flips the arrow direction) even though no snow changed.", "no":"Unscaled PCA chases whichever column has the biggest numeric variance. Multiplying values by 1,000 scales variance by 1,000 squared (one million)."}
- Nothing changes because the physical grain size is identical.
- All 6 variables become balanced because the units are now closer in size.
- Grain size hijacks unscaled PC1 almost completely because its variance jumps by a million times.
- PC1 becomes zero because multiplying by 1,000 cancels out the correlation.
::hint Remember variance is measured in squared units.
::hint Compare 0.45 * 1,000,000 against density_kgm3 variance of 9,938.

=== step === concept
## Standardizing Fairly with scale. = TRUE

The fix is one argument: **scaling**, written `scale. = TRUE`.

By default, `center = TRUE` subtracts each column's mean, moving the cloud to zero while leaving raw unit spreads untouched. Adding `scale. = TRUE` also divides by each column's standard deviation, so all 6 columns start with variance `1.0`.

Remember that `$sdev` is a standard deviation, so squaring it (`p_sc$sdev^2`) gives each component's variance. Run scaled PCA to compute variance, proportion of variance, and cumulative proportion (`rbind()` stacks them as labeled rows):

```r
# Run scaled PCA and compute variance, proportion, and cumulative share per PC
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_sc <- prcomp(snow, scale. = TRUE)
p_var <- p_sc$sdev^2
prop_var <- p_var / sum(p_var)
round(rbind(var = p_var, prop = prop_var, cum = cumsum(prop_var)), 3)
#>       [,1]  [,2]  [,3]  [,4]  [,5]  [,6]
#> var  3.818 1.748 0.211 0.136 0.061 0.025
#> prop 0.636 0.291 0.035 0.023 0.010 0.004
#> cum  0.636 0.928 0.963 0.986 0.996 1.000
```

Notice two sanity checks right away. First, the six variances sum to `6.0` (one unit per scaled column, exact in unrounded R). Second, PC1 now explains **63.6%** of total variance and PC2 jumps to **29.1%** (up from `0.6%` unscaled), giving **92.8%** together (`cum = 0.928`, rounded from `92.78%`).

=== step === quiz
## Check: Variance From sdev

In the scaled PCA output, `p_sc$sdev[1]` is `1.954` and the 6 scaled columns sum to total variance `6`. Estimate what percentage of total variance **PC1 alone** captures.

::slider-guess {"gate":true, "min":0, "max":100, "step":0.5, "start":50, "answer":63.6, "tol":3, "label":"Estimated variance explained by PC1 (%)", "unit":"%", "ok":"Yes. Squaring sdev gives PC1 variance (1.954^2 = 3.818), and 3.818 / 6 = 63.6%.", "no":"Remember $sdev is a standard deviation, not a variance. Square 1.954 first, then divide by 6."}
::hint Square 1.954 to turn standard deviation into variance (just below 4).
::hint Divide roughly 3.82 by 6 and convert to a percentage.

=== step === tryit
## Practice: Run Scaled PCA and Variance Share

Fill in the two `____` blanks below so `p_sc` standardizes all 6 snowpack columns with `prcomp()`, and `prop_var` computes each component's proportion of total variance from `p_sc$sdev`.

```r
# Run scaled PCA and compute proportion of variance explained per component
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_sc <- prcomp(snow, scale. = ____)
prop_var <- p_sc$sdev^2 / sum(____)
round(prop_var, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*p_sc)(?=[\\s\\S]*prcomp)(?=[\\s\\S]*prop_var)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_sc|prop_var)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prop_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_sc\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_sc[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_sc[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?prcomp[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow|(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)|center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)|center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prop_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)])[ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|ncol[ \\t]*[(][ \\t]*snow[ \\t]*[)]|6(?:\\.0+)?)|[(][ \\t]*(?:(?:(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)])[ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|ncol[ \\t]*[(][ \\t]*snow[ \\t]*[)]|6(?:\\.0+)?))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*p_var)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_var[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_var[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_sc\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_sc[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prop_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_var\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_var[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prop_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:p_var|[(][ \\t]*p_var[ \\t]*[)])[ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*(?:p_var|(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*[)]|ncol[ \\t]*[(][ \\t]*snow[ \\t]*[)]|6(?:\\.0+)?)|[(][ \\t]*(?:(?:p_var|[(][ \\t]*p_var[ \\t]*[)])[ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*(?:p_var|(?:(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)|[(][ \\t]*(?:p_sc\\$sdev|p_sc\\x5B\\x5B[\"']sdev[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*[)]|ncol[ \\t]*[(][ \\t]*snow[ \\t]*[)]|6(?:\\.0+)?))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Nice work. You scaled all 6 columns equally and computed 0.636, 0.291, 0.035, 0.023, 0.010, and 0.004.","no":"Set scale. = TRUE inside prcomp(), then divide p_sc$sdev^2 by sum(p_sc$sdev^2)."}
::hint Replace the first blank with TRUE so every column starts with standard deviation 1.
::hint Divide by the total variance across all components by squaring p_sc$sdev inside sum().
::solution
```r
# Run scaled PCA and compute proportion of variance explained per component
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_sc <- prcomp(snow, scale. = TRUE)
prop_var <- p_sc$sdev^2 / sum(p_sc$sdev^2)
round(prop_var, 3)
#> [1] 0.636 0.291 0.035 0.023 0.010 0.004
```

=== step === concept
## Choosing How Many Components: Scree Plot

When rows outnumber columns, PCA returns as many components as input columns (6 here, with 24 stations), ordered from largest variance share to smallest. To decide how many to keep, plot those shares in a **scree plot**.

Toggle between bar and line views below to spot where the steep drop levels off into a flat shelf. (Pressing Run here uses ggplot2 only to draw the chart.)

::widget chart-plotter {"data":[{"x":"PC1","y":63.6},{"x":"PC2","y":29.1},{"x":"PC3","y":3.5},{"x":"PC4","y":2.3},{"x":"PC5","y":1.0},{"x":"PC6","y":0.4}],"geoms":["bar","line"],"x":"pc","y":"pct_var","code":{"bar":"ggplot(scree, aes(pc, pct_var)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Component\", y = \"Variance explained (%)\")","line":"ggplot(scree, aes(pc, pct_var, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  labs(x = \"Component\", y = \"Variance explained (%)\")"}}

That sharp bend after **PC2** is the **elbow**: PC1 (`63.6%`) and PC2 (`29.1%`) keep **92.8%** (rounded from `92.78%`) of total variance, while PC3 through PC6 add only `7.2%` combined (the six rounded bar values sum to 99.9%). Keeping 2 components turns 6 correlated measurements into one readable 2D map.

=== step === quiz
## Check: Order the Scaled PCA Workflow

Drag the steps into the order you run them when summarizing a multi-unit numeric dataset with PCA.

::reorder {"gate":true, "prompt":"Arrange these four PCA steps from first to last.", "ok":"Exact order. Check units and numeric columns first, scale inside prcomp(), pick the number of PCs from the scree plot, and only then interpret what each axis measures and where each station lands.", "no":"Start with data units before running prcomp(), and choose how many components to keep before interpreting individual axes."}
- Confirm all columns are numeric and check their units and raw variances.
- Standardize each column and run prcomp(snow, scale. = TRUE).
- Square sdev and read the scree plot elbow to choose how many components to keep.
- Interpret what each kept component measures and where each station sits on those axes.
::hint What happens if you run PCA before noticing that columns use mixed units?
::hint You need the scree plot before deciding which components are worth reading.

=== step === concept
## Reading Variable Loadings

A scree plot tells you *how many* components to keep, not *what they mean*. For meaning, open `p_sc$rotation`, the matrix of **loadings**: weights showing how strongly (magnitude) and in which direction (sign) each standardized measurement feeds into each component.

```r
# Inspect PC1 and PC2 loadings from scaled PCA
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_sc <- prcomp(snow, scale. = TRUE)
round(p_sc$rotation[, 1:2], 3)
#>                 PC1    PC2
#> depth_cm      0.500 -0.049
#> swe_mm        0.493  0.115
#> density_kgm3  0.464  0.269
#> grain_mm     -0.275  0.604
#> wind_kmh      0.450  0.203
#> temp_c        0.116 -0.712
```

- **PC1 (63.6%) = Storm load / wind-pack:** `depth_cm` (`+0.500`), `swe_mm` (`+0.493`), `density_kgm3` (`+0.464`), and `wind_kmh` (`+0.450`) all push strongly positive together. High PC1 means a deep, heavy, wind-packed slab.
- **PC2 (29.1%) = Cold weak-layer state:** `temp_c` (`-0.712`) and `grain_mm` (`+0.604`) dominate with opposite signs. High PC2 flags **cold surface temperatures paired with large crystal grains**, the hazard signal unscaled PCA erased. A colder-than-average `temp_c` has a negative z-score, and multiplying that negative value by `-0.712` pushes PC2 up.

=== step === concept
## Loadings Rule 1: Unit Length

Two quick rules keep you from misreading loadings. First, the weights in a column are not percentages: PC1's loadings sum to `0.500 + 0.493 + 0.464 - 0.275 + 0.450 + 0.116 = 1.748`, whereas their squares sum to `0.500^2 + 0.493^2 + 0.464^2 + (-0.275)^2 + 0.450^2 + 0.116^2 = 1.000` (rounded from `0.999926`).

By the Pythagorean rule, an arrow's length is the square root of its summed squared weights, and `sqrt(1) = 1`. Use `colSums()` (which adds down each column) to confirm both PC1 and PC2 have unit length 1:

```r
# Confirm each component's squared loadings sum to 1 (unit arrow length)
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
p_sc <- prcomp(snow, scale. = TRUE)
round(colSums(p_sc$rotation[, 1:2]^2), 3)
#> PC1 PC2 
#>   1   1 
```

Both sums equal `1`, meaning each component arrow has unit length `1`: PCA only rotates the axes without stretching them.

=== step === concept
## Loadings Rule 2: Signs Can Flip

Second, flipping every sign inside one component leaves the exact same line:

| Version | `grain_mm` | `temp_c` |
|---|---|---|
| Original PC2 | `+0.604` | `-0.712` |
| Mirrored PC2 | `-0.604` | `+0.712` |

That reversal applies to the entire component (so both its loadings and station scores flip sign), just mirroring the axis. Cold, large-grain stations move to the opposite end of that line, so compare matching versus opposite signs rather than reading plus as "good" and minus as "bad."

=== step === quiz
## Check: Match PCA Parts to Their Roles

Match each piece of the scaled snowpack PCA output to what it tells the safety team.

::match {"gate":true, "prompt":"Pair each PCA piece with its exact meaning.", "pairs":[["p_sc$sdev^2","Variance captured by each principal component"],["p_sc$rotation","Loadings linking scaled columns to each component"],["PC1 + PC2","Capture 92.8% of total scaled variance"],["grain_mm and temp_c","Main opposing drivers of PC2"]],"ok":"Every piece clicks. Squared sdev measures spread, rotation gives the axis recipes, PC1 + PC2 hold 92.8% of total scaled variance, and grain_mm vs temp_c drive PC2.", "no":"Check the clues: sdev gives spread, rotation stores weights, recall the scree plot elbow for PC1 + PC2, and check the largest magnitudes in column 2 of rotation."}
::hint Remember which two measurements had magnitudes above 0.60 in PC2.
::hint Recall how much total scaled variance the first two components keep together on the scree plot.

=== step === concept
## Reading Station Scores in p_sc$x

Now that we know what PC1 and PC2 measure, let's place each station on those two axes.

R stores every station's rotated coordinates in `p_sc$x`. Below, `rownames()` and `sprintf("S%02d", 1:24)` attach zero-padded two-digit labels `S01` through `S24` to the rows before printing four key stations:

```r
# Label the 24 stations and inspect PC1 and PC2 scores for four key stations
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
# label rows S01 to S24
rownames(snow) <- sprintf("S%02d", 1:24)
p_sc <- prcomp(snow, scale. = TRUE)
round(p_sc$x[c("S01", "S08", "S09", "S20"), 1:2], 2)
#>       PC1   PC2
#> S01 -2.82 -1.92
#> S08  3.61  1.20
#> S09 -2.82  1.22
#> S20  3.14 -0.89
```

`S01` (`-2.82, -1.92`) and `S09` (`-2.82, 1.22`) share the same light storm load on PC1 yet split sharply on PC2's cold weak-layer signal. At the heavy-load end, `S08` (`3.61, 1.20`) pairs peak storm load with a cold weak-layer signal, while `S20` (`3.14, -0.89`) stays heavy yet milder and lower on PC2.

=== step === concept
## Checking One Score by Hand

Where did S08's PC1 score of 3.61 come from? Each station's PC1 score is its standardized row from `scale(snow)` multiplied by PC1's loadings and added up. Below, the trailing comma in `scale(snow)["S08", ]` selects all 6 columns of row S08:

```r
# Verify S08 PC1 score from its standardized row and PC1 loadings
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
# label rows S01 to S24
rownames(snow) <- sprintf("S%02d", 1:24)
p_sc <- prcomp(snow, scale. = TRUE)
round(sum(scale(snow)["S08", ] * p_sc$rotation[, 1]), 2)
#> [1] 3.61
```

That manual sum returns `3.61`, matching S08's PC1 coordinate in `p_sc$x` before we map all 24 stations next.

=== step === concept
## Mapping All 24 Stations

Now plot all 24 stations on `(PC1, PC2)`:

<img src="www/lesson-diagrams/Principal-Component-Analysis/snow-scores-map.svg" alt="2D PCA score map of 24 avalanche stations showing PC1 storm load horizontally and PC2 cold large crystal grains vertically, highlighting S01 and S09 aligned at PC1 -2.82 yet separated by 3.14 units on PC2, and S08 versus S20 at high PC1" class="lesson-diagram">

That shows what the safety team's fixed map finally reveals. **S01** (`-2.82, -1.92`) and **S09** (`-2.82, +1.22`) share virtually the same storm load on PC1 (-2.82), yet PC2 separates them by `3.14` units: S09 is cold (`-12.3 C`) with large grains (`2.56 mm`), whereas S01 is mild (`-3.9 C`) with smaller grains (`1.47 mm`).

At the heavy end, **S08** (`3.61, 1.20`) pairs peak wind load (`48.7 km/h`) with a colder slab (`-8.4 C`) and larger grains (`1.70 mm`), unlike warmer, settled **S20** (`3.14, -0.89`), at `-4.2 C` with `0.84 mm` grains.

=== step === tryit
## Practice: Extract Loadings and Station Scores

Fill in the two `____` blanks so `loadings_12` stores the PC1 and PC2 variable weights and `scores_12` stores the PC1 and PC2 coordinates for all 24 stations.

```r
# Extract PC1 and PC2 loadings and station scores from scaled PCA
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
rownames(snow) <- sprintf("S%02d", 1:24)
p_sc <- prcomp(snow, scale. = TRUE)
loadings_12 <- p_sc$____[, 1:2]
scores_12 <- p_sc$____[, 1:2]
round(scores_12[c("S01", "S08", "S09", "S20"), ], 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*p_sc)(?=[\\s\\S]*prcomp)(?=[\\s\\S]*loadings_12)(?=[\\s\\S]*scores_12)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_sc|loadings_12|scores_12)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:loadings_12|scores_12)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_sc\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_sc[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_sc[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?prcomp[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow|(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)|center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)|center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?snow)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*loadings_12[ \\t]*(?:<-|=)[ \\t]*(?:(?:p_sc\\$rotation|p_sc\\x5B\\x5B[\"']rotation[\"']\\x5D\\x5D)\\x5B[ \\t]*,[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*(?:1[ \\t]*:[ \\t]*2|1[ \\t]*,[ \\t]*2|\"PC1\"[ \\t]*,[ \\t]*\"PC2\"|'PC1'[ \\t]*,[ \\t]*'PC2')[ \\t]*[)])(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D|[(][ \\t]*(?:(?:p_sc\\$rotation|p_sc\\x5B\\x5B[\"']rotation[\"']\\x5D\\x5D)\\x5B[ \\t]*,[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*(?:1[ \\t]*:[ \\t]*2|1[ \\t]*,[ \\t]*2|\"PC1\"[ \\t]*,[ \\t]*\"PC2\"|'PC1'[ \\t]*,[ \\t]*'PC2')[ \\t]*[)])(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*scores_12[ \\t]*(?:<-|=)[ \\t]*(?:(?:p_sc\\$x|p_sc\\x5B\\x5B[\"']x[\"']\\x5D\\x5D)\\x5B[ \\t]*,[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*(?:1[ \\t]*:[ \\t]*2|1[ \\t]*,[ \\t]*2|\"PC1\"[ \\t]*,[ \\t]*\"PC2\"|'PC1'[ \\t]*,[ \\t]*'PC2')[ \\t]*[)])(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D|[(][ \\t]*(?:(?:p_sc\\$x|p_sc\\x5B\\x5B[\"']x[\"']\\x5D\\x5D)\\x5B[ \\t]*,[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*(?:1[ \\t]*:[ \\t]*2|1[ \\t]*,[ \\t]*2|\"PC1\"[ \\t]*,[ \\t]*\"PC2\"|'PC1'[ \\t]*,[ \\t]*'PC2')[ \\t]*[)])(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done. p_sc$rotation holds variable loadings and p_sc$x holds the 24 station scores.","no":"Use rotation for the variable weights and x for the row coordinates, keeping columns 1:2."}
::hint Variable weights are stored in the slot named after rotating the axes.
::hint Station coordinates live in the single-letter slot x.
::solution
```r
# Extract PC1 and PC2 loadings and station scores from scaled PCA
depth_cm <- c(9.2, 13.3, 10.7, 16.8, 10.7, 14.6, 15.5, 20.8, 10.3, 17.1, 13.9, 19.2, 10.7, 15.3, 15.8, 15.8, 10.5, 16.3, 14.0, 20.2, 12.8, 13.1, 11.9, 20.1)
swe_mm <- c(10.8, 40.4, 23.0, 70.5, 17.6, 52.5, 33.0, 93.2, 13.0, 44.0, 31.9, 83.4, 13.1, 37.7, 31.9, 55.7, 18.4, 54.7, 37.0, 90.0, 28.6, 40.6, 33.1, 73.2)
density_kgm3 <- c(100, 326, 206, 376, 149, 360, 229, 430, 166, 263, 208, 400, 122, 262, 196, 369, 169, 333, 272, 432, 202, 323, 264, 391)
grain_mm <- c(1.47, 2.66, 2.36, 1.01, 1.84, 2.02, 0.72, 1.70, 2.56, 0.50, 1.58, 1.27, 2.82, 1.77, 0.73, 2.43, 2.31, 1.72, 2.05, 0.84, 1.43, 2.57, 1.73, 1.27)
wind_kmh <- c(8.0, 16.6, 24.2, 32.7, 8.0, 37.6, 22.3, 48.7, 13.5, 32.7, 30.2, 36.4, 12.5, 29.3, 24.9, 36.7, 19.4, 32.5, 31.4, 29.7, 20.4, 31.0, 23.5, 39.1)
temp_c <- c(-3.9, -12.1, -9.3, -5.3, -8.5, -13.1, -2.6, -8.4, -12.3, -2.4, -7.2, -7.0, -7.0, -5.1, -4.1, -12.1, -9.5, -4.7, -8.9, -4.2, -6.2, -11.5, -5.7, -7.0)
snow <- data.frame(depth_cm, swe_mm, density_kgm3, grain_mm, wind_kmh, temp_c)
rownames(snow) <- sprintf("S%02d", 1:24)
p_sc <- prcomp(snow, scale. = TRUE)
loadings_12 <- p_sc$rotation[, 1:2]
scores_12 <- p_sc$x[, 1:2]
round(scores_12[c("S01", "S08", "S09", "S20"), ], 2)
#>       PC1   PC2
#> S01 -2.82 -1.92
#> S08  3.61  1.20
#> S09 -2.82  1.22
#> S20  3.14 -0.89
```

=== step === quiz
## Check: Before You Trust a PCA Plot

Select **every** true statement about interpreting scaled PCA output.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Standardizing balances mixed units before rotation, and flipping every sign on one component leaves the same axis mirrored.", "no":"Look closely at what scaling does and whether the plus/minus sign of a whole component changes its direction."}
- Setting scale. = TRUE gives every input column variance 1 before PCA rotates the axes.
- Centering alone (center = TRUE, scale. = FALSE) fixes mixed measurement units like kg/m^3 versus mm.
- Flipping every sign inside PC2 (multiplying its loadings and scores by -1) represents the exact same axis, just mirrored.
- A loading of -0.712 on temp_c means temperature is unrelated to PC2.
::hint Remember centering shifts the mean to zero, leaving the spread unchanged.
::hint Strength comes from absolute value, not whether the sign is positive or negative.

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team, [stats::prcomp reference manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prcomp.html), base R function documentation for centering, scaling, loadings, and scores.
- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021), [An Introduction to Statistical Learning: with Applications in R (2nd ed.)](https://www.statlearning.com/), Chapter 12 on Unsupervised Learning and PCA.
- Jolliffe, I. T., & Cadima, J. (2016), [Principal component analysis: a review and recent developments](https://royalsocietypublishing.org/doi/10.1098/rsta.2015.0202), Philosophical Transactions of the Royal Society A.
- Shlens, J. (2014), [A Tutorial on Principal Component Analysis](https://arxiv.org/abs/1404.1100), geometric intuition for variance maximization and orthogonal axes.

=== step === complete
## You Can Read and Run PCA in R

You saw geometrically how PC1 and PC2 capture orthogonal directions of maximum spread, and proved in R why unscaled units let slab density bury crystal grain size.

Using `prcomp(..., scale. = TRUE)`, you computed variance explained from `$sdev^2`, chose two components from the scree plot elbow (`92.8%`), and mapped `$rotation` loadings and `$x` scores across 24 avalanche stations.
