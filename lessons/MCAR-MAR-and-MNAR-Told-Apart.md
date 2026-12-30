---
title: "Multivariate Measurement and Missing Data Lesson 6: Missing-Data Mechanisms: MCAR, MAR, and MNAR"
description: "Distinguish MCAR, MAR, and MNAR on one dataset, see why mean imputation shrinks spread and correlation, test missingness with glm(), and explain why no observed test rules out MNAR."
catalog_blurb: "Tell MCAR, MAR, and MNAR apart and test missingness in R."
post_type: "LESSON"
curriculum_id: "4.150.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "6"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "Item-Response-Theory-and-the-Difficulty-of-a-Question.html"
course_next: "Multiple-Imputation-Done-Properly.html"
target_minutes: "12"
---

=== step === cover
## Missing-Data Mechanisms: MCAR, MAR, and MNAR
<img src="www/lesson-scenes/MCAR-MAR-and-MNAR-Told-Apart.svg" alt="Rooftop solar panel with known kW size linked by a broken amber signal wire to a wall meter showing NA for monthly kWh" class="lesson-scene-img">

The Maplewood Solar Co-op tracks 300 home rooftop solar systems for one summer month. Every home's rated panel size is recorded on its installation permit, so that column is completely full.

When the monthly meter logs arrive, about 30% of the electricity readings are blank. Before quoting an average monthly output or estimating how much extra electricity each kilowatt of panels produces, the co-op has to ask what happened to those silent meters.

Dropping the blank rows looks easy, and filling them with the average looks even tidier. Yet both shortcuts can give misleading answers depending on the reason those readings disappeared.

When does dropping blank rows still give an honest answer, and can the data itself ever prove why they went missing?

=== step === concept
## Start With Four Homes

Picture just four homes from the co-op, where `rated_kw` is the panel size in kilowatts and `kwh` is the monthly electricity reading:

| Home | `rated_kw` | `kwh` |
| --- | --- | --- |
| A | 4.0 | 480 |
| B | 4.0 | `NA` |
| C | 8.0 | 960 |
| D | 8.0 | 940 |

If you drop Home B and average only the three observed readings, you get `(480 + 960 + 940) / 3 = 793.3` kWh. Dropping every row with an `NA` and analyzing only what remains is called **complete-case analysis**.

Is `793.3` kWh fair? If Home B was a typical 4 kW roof producing 470 kWh, the true four-home average is `(480 + 470 + 960 + 940) / 4 = 712.5` kWh. Dropping Home B overstated the average by `80.8` kWh because a small roof disappeared.

=== step === concept
## Simulate the 300-Home Solar Dataset

To test all three missing-data patterns on the exact same homes, we will build a 300-home co-op cohort in R. Here `set.seed(104)` locks the random draw so every run matches, `runif()` picks sizes between `3` and `10` kW, `rnorm()` adds random month-to-month weather noise, and `round()` cleans up decimals.

Each kilowatt produces about `120` kWh per month, plus or minus normal noise with a standard deviation of `120` kWh.

```r
# Build the complete 300-home cohort and inspect the first 5 homes
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

head(data.frame(rated_kw, kwh_true), 5)
#>   rated_kw kwh_true
#> 1      5.6      814
#> 2      8.4      994
#> 3      8.1     1043
#> 4      9.8     1063
#> 5      8.2      959
```

Home 1 has `5.6` kW of panels and produced `814` kWh, while Home 4 has `9.8` kW and produced `1063` kWh.

=== step === concept
## Compute the Full-Data Benchmark

Before any values go missing, fit a straight line with `fit_true <- lm(kwh_true ~ rated_kw)` and record the five full-data numbers we will compare every shortcut against.

Calling `coef(fit_true)` returns both line coefficients: `[1]` is the intercept and `[2]` is the slope. Wrapping each in `unname()` strips R's built-in `(Intercept)` and `rated_kw` labels so `c()` prints clean names.

```r
# Compute full-data benchmark summary statistics and regression line
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

fit_true <- lm(kwh_true ~ rated_kw)
c(mean = round(mean(kwh_true), 1),
  sd = round(sd(kwh_true), 1),
  cor = round(cor(rated_kw, kwh_true), 3),
  intercept = round(unname(coef(fit_true)[1]), 1),
  slope = round(unname(coef(fit_true)[2]), 1))
#>      mean        sd       cor intercept     slope 
#>   776.900   274.600     0.897     1.500   119.900
```

Across all 300 homes, the true average output is `776.9` kWh with a spread (`sd`) of `274.6` kWh. Roof size and output correlate strongly at `0.897`, with an intercept of `1.5` kWh and a slope of `119.9` kWh per kW.

In real work, we never see `kwh_true` for the blank homes. We keep it here purely as a yardstick to watch each shortcut fail or hold up.

=== step === quiz
## Quick Check: The Benchmark Numbers

::fill-blank {"gate":true, "prompt":"Dropping every row with an NA reading is called ___ analysis. On our 300-home benchmark, every extra kilowatt adds about ___ kWh per month.", "blanks":["complete-case","119.9"], "bank":["complete-case","119.9","full-sample","776.9","274.6"], "ok":"Exactly right. Complete-case analysis drops rows with missing values, and the true regression slope is 119.9 kWh per kW.", "no":"Look at the term introduced on the four-home table and the slope value printed in the 300-home benchmark output."}
::hint The average monthly output is 776.9 kWh, while the slope tells you how many kWh each extra kW adds.
::hint The first blank names the shortcut of throwing away rows that contain NA.

=== step === concept
## Mechanism 1: Random Dropouts (MCAR)

First, suppose a cellular tower drops about 30% of meter reports purely by chance. Small roofs and large roofs lose signal at the same rate, and sunny roofs drop out just as often as shaded roofs.

When the chance of `NA` does not depend on `rated_kw` or on the hidden `kwh` value itself, the data are **Missing Completely at Random (MCAR)**.

The code uses `rbinom(n, 1, 0.30)` to flip 300 coins that land `1` (missing) with probability `0.30`. R treats `TRUE` as `1` and `FALSE` as `0`, so `sum(is.na(...))` counts the blanks; `use = "complete.obs"` tells `cor()` to ignore blank pairs, and `lm()` drops `NA` rows automatically.

```r
# Simulate MCAR: 30% random cell-tower dropout independent of x and y
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

set.seed(14)
miss_mcar <- rbinom(n, 1, 0.30)
kwh_mcar <- ifelse(miss_mcar == 1, NA, kwh_true)

c(n_miss = sum(is.na(kwh_mcar)),
  mean = round(mean(kwh_mcar, na.rm = TRUE), 1),
  sd = round(sd(kwh_mcar, na.rm = TRUE), 1),
  cor = round(cor(rated_kw, kwh_mcar, use = "complete.obs"), 3),
  slope = round(unname(coef(lm(kwh_mcar ~ rated_kw))[2]), 1))
#>  n_miss    mean      sd     cor   slope 
#>  89.000 785.000 277.300   0.896 119.500
```

We lost `89` of `300` homes (`29.7%`). Every complete-case estimate barely budged from the benchmark: mean `785.0` vs `776.9`, SD `277.3` vs `274.6`, correlation `0.896` vs `0.897`, and slope `119.5` vs `119.9`.

Under MCAR, complete-case analysis is unbiased. The price you pay is smaller sample size (`211` homes instead of `300`), which adds slight noise rather than pulling answers systematically off course.

=== step === concept
## Why Mean Imputation Breaks Even Under MCAR

Because MCAR leaves the average intact, analysts are often tempted to fill every `NA` with the observed average so they can keep all rows. Try it on our four-home list first: `c(480, 960, 940, NA)`.

The three observed homes have a mean of `793.3` and an SD of `271.5`. Plug `793.3` into the blank spot, and the mean stays `793.3`, yet the SD drops to `221.7` because a number equal to the average adds zero spread.

Replacing every `NA` with the observed mean is called **mean imputation**. Watch what it does to all 300 homes under MCAR:

```r
# Compare complete-case MCAR against naive mean imputation
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))
set.seed(14)
kwh_mcar <- ifelse(rbinom(n, 1, 0.30) == 1, NA, kwh_true)

kwh_imp <- ifelse(is.na(kwh_mcar), mean(kwh_mcar, na.rm = TRUE), kwh_mcar)

c(mean_cc = round(mean(kwh_mcar, na.rm = TRUE), 1), mean_imp = round(mean(kwh_imp), 1),
  sd_cc = round(sd(kwh_mcar, na.rm = TRUE), 1), sd_imp = round(sd(kwh_imp), 1),
  cor_cc = round(cor(rated_kw, kwh_mcar, use = "complete.obs"), 3), cor_imp = round(cor(rated_kw, kwh_imp), 3),
  slope_cc = round(unname(coef(lm(kwh_mcar ~ rated_kw))[2]), 1), slope_imp = round(unname(coef(lm(kwh_imp ~ rated_kw))[2]), 1))
#>   mean_cc  mean_imp     sd_cc    sd_imp    cor_cc   cor_imp  slope_cc slope_imp 
#>   785.000   785.000   277.300   232.400     0.896     0.759   119.500    85.800
```

The mean stays frozen at `785.0`, hiding the damage. Meanwhile the SD shrinks from `277.3` to `232.4`, the correlation plunges from `0.896` to `0.759`, and the regression slope collapses from `119.5` to `85.8` kWh per kW.

Even when missingness is completely random, plugging in one constant average invents `89` identical fake readings at `785.0`. Lifting small roofs up to `785` and pulling large roofs down to `785` tilts the regression line flatter, distorting variance, correlation, and slope.

=== step === widget
## See the Flat Stripe Mean Imputation Creates

Below is a 30-home sample from the MCAR run (every 10th home starting at row 5: `21` observed, `9` filled with the `785.0` average).

Inspect the flat horizontal stripe of nine imputed dots sitting at `785` kWh across the diagonal cloud of `21` observed homes; clicking Run redraws the chart live in R (the chart widget uses ggplot2 under the hood, while all analysis code in this lesson stays pure base R).

::widget chart-plotter {"data":[{"x":8.2,"y":785.0,"fill":"Imputed"},{"x":9.5,"y":785.0,"fill":"Imputed"},{"x":8.0,"y":785.0,"fill":"Imputed"},{"x":3.4,"y":785.0,"fill":"Imputed"},{"x":5.1,"y":488.0,"fill":"Observed"},{"x":8.5,"y":785.0,"fill":"Imputed"},{"x":4.9,"y":521.0,"fill":"Observed"},{"x":7.4,"y":774.0,"fill":"Observed"},{"x":4.1,"y":397.0,"fill":"Observed"},{"x":8.7,"y":785.0,"fill":"Imputed"},{"x":5.0,"y":596.0,"fill":"Observed"},{"x":3.6,"y":90.0,"fill":"Observed"},{"x":4.3,"y":877.0,"fill":"Observed"},{"x":9.5,"y":1011.0,"fill":"Observed"},{"x":5.8,"y":708.0,"fill":"Observed"},{"x":5.2,"y":785.0,"fill":"Imputed"},{"x":9.2,"y":1104.0,"fill":"Observed"},{"x":4.4,"y":537.0,"fill":"Observed"},{"x":4.9,"y":549.0,"fill":"Observed"},{"x":3.8,"y":312.0,"fill":"Observed"},{"x":8.5,"y":1245.0,"fill":"Observed"},{"x":8.2,"y":989.0,"fill":"Observed"},{"x":6.7,"y":785.0,"fill":"Imputed"},{"x":9.8,"y":988.0,"fill":"Observed"},{"x":4.2,"y":570.0,"fill":"Observed"},{"x":4.2,"y":785.0,"fill":"Imputed"},{"x":5.9,"y":531.0,"fill":"Observed"},{"x":8.9,"y":1326.0,"fill":"Observed"},{"x":6.9,"y":658.0,"fill":"Observed"},{"x":3.9,"y":630.0,"fill":"Observed"}],"geoms":["point"],"x":"rated_kw","y":"kwh","code":{"point":"ggplot(df, aes(x = rated_kw, y = kwh, color = status)) + geom_point(size = 2.5)"}}

Those nine imputed homes sit on one rigid horizontal line at `785`, pulling this 30-home sample's correlation down from `0.845` (observed only) to `0.716`.

=== step === quiz
## Predict: Mean Imputation on Spread

Before running this snippet mentally, remember what adding an exact copy of the average does to spread.

::predict {"correct":2, "gate":true, "code":"px <- c(100, 200, 300, NA)\npx_imp <- ifelse(is.na(px), mean(px, na.rm = TRUE), px)\nc(mean = mean(px_imp), sd = round(sd(px_imp), 1))", "ok":"Spot on. The mean stays at 200, and adding a value equal to 200 lowers the SD from 100.0 to 81.6.", "no":"Replacing NA with the observed average (200) keeps the mean at 200, but adds zero distance from the center."}
- mean = 200, sd = 100.0
- mean = 200, sd = 81.6
- mean = 150, sd = 81.6
::hint The average of 100, 200, and 300 is 200, so inserting 200 cannot move the mean.
::hint Dividing a sum of squared deviations by 3 (with n = 4) instead of 2 (with n = 3) shrinks the SD.

=== step === concept
## Mechanism 2: Missingness Driven by Roof Size (MAR)

Now suppose cell towers work fine, but older budget Wi-Fi gateways were installed mostly on smaller roofs (`3` to `5` kW), while large roofs (`8` to `10` kW) received reliable hardware. Small roofs drop out far more often, yet *among two 4 kW roofs*, the dropped roof is no sunnier or shadier than the reporting roof.

<img src="www/lesson-diagrams/MCAR-MAR-and-MNAR-Told-Apart/mar-roof-size.webp" alt="A small gabled house and a taller gabled house beneath one shared sun; the small roof has a broken dashed amber wire to a blank meter while the large roof connects solidly to an active green meter" data-caption="Under equal sunlight, smaller roofs drop readings more often than large roofs, so missingness tracks observed size rather than hidden output." class="lesson-intuition-img">

When the chance of `NA` depends only on **observed** columns (`rated_kw`) and not on the missing value (`kwh`) itself, the data are **Missing at Random (MAR)**. The label trips people up: "at random" means random *within each roof size*, not equal across all homes.

Next, to simulate dropout chances that shrink smoothly as roof size grows, we pass a straight-line score `z` (like `4.2 - 0.85 * rated_kw`) into base R's `plogis()`, which turns any number into a probability between `0` and `1`:

| Linear score `z` | `plogis(z)` | Chance of `NA` |
| --- | --- | --- |
| `-2` | `0.119` | `11.9%` |
| `0` | `0.500` | `50.0%` |
| `2` | `0.881` | `88.1%` |

=== step === concept
## Simulating MAR on the 300 Homes

Using `plogis(4.2 - 0.85 * rated_kw)` gives small `3` kW roofs a high chance of dropping out (`83.9%`) and large `10` kW roofs a tiny chance (`1.3%`).

The code uses bracket checks like `rated_kw <= 5` to measure missing rates by roof size. Because R averages `TRUE` as `1` and `FALSE` as `0`, `mean(is.na(...))` gives the missing fraction, and multiplying by `100` turns it into a percentage.

```r
# Simulate MAR: smaller roofs lose signal far more often than large roofs
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

set.seed(22)
p_mar <- plogis(4.2 - 0.85 * rated_kw)
kwh_mar <- ifelse(rbinom(n, 1, p_mar) == 1, NA, kwh_true)

c(n_miss = sum(is.na(kwh_mar)),
  pct_small = round(100 * mean(is.na(kwh_mar[rated_kw <= 5])), 1),
  pct_large = round(100 * mean(is.na(kwh_mar[rated_kw > 8])), 1),
  mean = round(mean(kwh_mar, na.rm = TRUE), 1),
  slope = round(unname(coef(lm(kwh_mar ~ rated_kw))[2]), 1))
#>    n_miss pct_small pct_large      mean     slope 
#>      87.0      65.2       4.5     858.9     121.3
```

Here `87` homes (`29.0%`) go blank: `65.2%` of small roofs (`3` to `5` kW), compared to just `4.5%` of large roofs (above `8` kW). That drags the complete-case mean up to `858.9` kWh, `82.0` kWh above the true `776.9`.

Look closely at the regression slope: `121.3` kWh per kW, virtually matching the true `119.9`. Because `rated_kw` is in the model and dropout is random within each roof size, the surviving homes at each kW still trace the honest line.

=== step === quiz
## Check: Why Did the MAR Slope Stay Accurate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Controlling for rated_kw keeps the comparison inside each roof size, where missingness is still random.", "no":"Think about what differs between mean(kwh_mar) and lm(kwh_mar ~ rated_kw). One ignores roof size; the other conditions on it."}
- Because 29% missingness is too small to bias any statistic.
- Because the model includes rated_kw, and within each roof size the remaining homes are still a fair sample.
- Because plogis() forces complete-case slopes to match the true slope automatically.
::hint Remember that the mean throws all roof sizes together, so losing small roofs leaves mostly large roofs behind.
::hint Inside a single roof size (say 4 kW), MAR treats high-output and low-output roofs identically.

=== step === concept
## Mechanism 3: Low Output Causes Silence (MNAR)

Now picture a third cause. Every roof has good Wi-Fi hardware, but when a home's actual electricity output drops too low (heavy shade, dust, or a tripped circuit), the inverter enters sleep mode and stops transmitting.

<img src="www/lesson-diagrams/MCAR-MAR-and-MNAR-Told-Apart/mnar-shaded-inverter.webp" alt="Two identical solar houses side by side: the left house sits under a sun with a connected cable and active green meter, while the right house sits under a gray cloud with a dimmed panel, broken amber wire, and blank meter" data-caption="Two identical roofs share the same recorded size, yet low output under shade puts the right inverter offline." class="lesson-intuition-img">

Compare two `6` kW roofs side by side. One produces `740` kWh and has a `15.6%` chance of going blank (`plogis(4.6 - 0.0085 * 740) = 0.156`, where `0.0085` is tiny because `kwh` is in the hundreds).

The shaded `6` kW roof produces `480` kWh and has a `62.7%` chance of going blank (`0.627`). When the chance of `NA` depends on the **missing value itself**, the data are **Missing Not at Random (MNAR)**.

```r
# Simulate MNAR: low actual output puts the inverter to sleep
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

set.seed(33)
p_mnar <- plogis(4.6 - 0.0085 * kwh_true)
kwh_mnar <- ifelse(rbinom(n, 1, p_mnar) == 1, NA, kwh_true)

c(n_miss = sum(is.na(kwh_mnar)),
  mean = round(mean(kwh_mnar, na.rm = TRUE), 1),
  intercept = round(unname(coef(lm(kwh_mnar ~ rated_kw))[1]), 1),
  slope = round(unname(coef(lm(kwh_mnar ~ rated_kw))[2]), 1))
#>    n_miss      mean intercept     slope 
#>      87.0     884.4     120.6     106.7
```

Again `87` homes (`29.0%`) vanish, matching MAR's count. Yet the mean jumps to `884.4` kWh (`107.5` above true `776.9`), the slope flattens from `119.9` to `106.7`, and the intercept leaps from `1.5` to `120.6` because removing low-output readings lifts the left end of the line while high-output large roofs stay anchored.

=== step === concept
## Three Mechanisms Side by Side

Here are all three missingness patterns drawn on the exact same 300 Maplewood homes. Green dots reported their readings; hollow amber rings went blank (`NA`).

<img src="www/lesson-diagrams/MCAR-MAR-and-MNAR-Told-Apart/three-mechanisms-scatter.svg" alt="Three scatterplots of the exact 300-home solar dataset comparing MCAR, MAR, and MNAR missing homes alongside true dashed and complete-case solid regression lines" class="lesson-diagram">

| Mechanism | What drives `NA` | Missing | Complete-case mean (true 776.9) | Complete-case slope (true 119.9) |
| --- | --- | --- | --- | --- |
| MCAR | Pure random chance | 89 | 785.0 (unbiased) | 119.5 (unbiased) |
| MAR | Observed `rated_kw` | 87 | 858.9 (biased up) | 121.3 (unbiased) |
| MNAR | Unobserved `kwh` | 87 | 884.4 (biased up) | 106.7 (flattened) |

Notice the left-to-right visual pattern: MCAR scatters amber rings evenly everywhere, MAR packs them on the left (small roofs), and MNAR shears off the *bottom* edge of the cloud, which bends the solid amber line flatter than the dashed true line.

=== step === quiz
## Match Each Scenario to Its Mechanism

::match {"gate":true, "prompt":"Match each new co-op glitch to MCAR, MAR, or MNAR.", "pairs":[["A software bug deletes every 5th log file regardless of home or output.","MCAR"],["Homes on steep north-facing streets (recorded in permits) lose Wi-Fi most often.","MAR"],["Homeowners unplug their meter only when their own rooftop solar output drops unexpectedly.","MNAR"]], "ok":"Clean match. Random glitches are MCAR, recorded street traits are MAR, and silence driven by the missing value itself is MNAR.", "no":"Ask what actually triggered the blank: pure chance (MCAR), an observed permit column (MAR), or the missing outcome itself (MNAR)."}
::hint If the cause is recorded for every single home, it belongs to MAR.
::hint If two identical homes differ only in the missing outcome itself, that is MNAR.

=== step === concept
## First Check: Compare Observed and Missing Roof Sizes

In the real co-op, we never hold `kwh_true`. We only see `rated_kw` (complete for every home) and `kwh` (about 30% `NA`).

A fast first check compares average `rated_kw` for observed rows against blank rows. Inside brackets, `is.na(y)` selects blank rows, and `!is.na(y)` flips `TRUE`/`FALSE` to select observed rows.

```r
# Compare average rated panel size for observed vs missing homes
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))
set.seed(14)
kwh_mcar <- ifelse(rbinom(n, 1, 0.30) == 1, NA, kwh_true)
set.seed(22)
kwh_mar <- ifelse(rbinom(n, 1, plogis(4.2 - 0.85 * rated_kw)) == 1, NA, kwh_true)

round(c(mcar_obs = mean(rated_kw[!is.na(kwh_mcar)]),
        mcar_miss = mean(rated_kw[is.na(kwh_mcar)]),
        mar_obs = mean(rated_kw[!is.na(kwh_mar)]),
        mar_miss = mean(rated_kw[is.na(kwh_mar)])), 2)
#>  mcar_obs mcar_miss   mar_obs  mar_miss 
#>      6.50      6.40      7.18      4.74
```

Under MCAR, observed and missing roofs average nearly the same size (`6.50` vs `6.40` kW). Under MAR, missing roofs average `4.74` kW versus `7.18` kW for observed roofs, a `2.44` kW gap.

=== step === concept
## Test for MCAR Formally With Base R

To attach a p-value to that gap, fit logistic regression with `glm(is.na(y) ~ rated_kw, family = binomial)`. Setting `family = binomial` tells `glm()` to predict a `TRUE`/`FALSE` outcome (`1` = blank, `0` = observed), and `coef(summary(fit))` prints the estimate, standard error, z-value, and p-value table.

```r
# Test MCAR vs MAR using logistic regression on missingness
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))
set.seed(14)
kwh_mcar <- ifelse(rbinom(n, 1, 0.30) == 1, NA, kwh_true)
set.seed(22)
kwh_mar <- ifelse(rbinom(n, 1, plogis(4.2 - 0.85 * rated_kw)) == 1, NA, kwh_true)

fit_mcar <- glm(is.na(kwh_mcar) ~ rated_kw, family = binomial)
fit_mar <- glm(is.na(kwh_mar) ~ rated_kw, family = binomial)
list(mcar = round(coef(summary(fit_mcar)), 4),
     mar = round(coef(summary(fit_mar)), 4))
#> $mcar
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)  -0.7069     0.4161 -1.6992   0.0893
#> rated_kw     -0.0242     0.0617 -0.3930   0.6943
#> 
#> $mar
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)   3.8867     0.5768  6.7384        0
#> rated_kw     -0.8205     0.1041 -7.8830        0
```

Under MCAR, the `rated_kw` slope is `-0.0242` with `p = 0.6943`, showing no link between roof size and missingness. Under MAR, the slope is `-0.8205` with `z = -7.8830` and `p` rounded to `0` (`3.2e-15` before `round(..., 4)` displays it as `0`), decisively ruling out MCAR because smaller roofs go blank far more often.

=== step === tryit
## Your Turn: Test Whether Missingness Depends on Roof Size

Here is a fresh 30-home rooftop sample with `t_kw` fully recorded and 8 blank values in `t_kwh`. Fit a logistic regression (`glm()` with `family = binomial`) predicting `is.na(t_kwh)` from `t_kw`, and inspect `coef(summary(fit))`.

```r
# 30-home rooftop sample (fully observed kw, 8 blank kwh)
t_kw <- c(3, 3.2, 3.5, 3.7, 3.9, 4.2, 4.4, 4.6, 4.9, 5.1, 5.3, 5.6, 5.8, 6, 6.3, 6.5, 6.8, 7, 7.2, 7.5, 7.7, 7.9, 8.2, 8.4, 8.6, 8.9, 9.1, 9.3, 9.6, 9.8)
t_kwh <- c(NA, NA, NA, 351, NA, NA, 481, 425, NA, 657, 849, 701, NA, 765, 758, 796, NA, 750, 912, 812, 926, 981, 1131, 1040, 1063, 1077, 1059, 1125, 921, 1184)

fit <- ____
coef(summary(fit))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(t_kw|t_kwh)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:stats::)?coef\\s*[(]\\s*(?:base::)?summary\\s*[(]\\s*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)]\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:base::)?(?:print|summary)\\s*[(]\\s*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))|(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]))\\s*[)]|(?:(?:(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)]\\s*[)]|(?:base::)?is\\.na\\s*[(]\\s*t_kwh\\s*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)(?:(?:stats::)?coef\\s*[(]\\s*(?:base::)?summary\\s*[(]\\s*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)]\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:base::)?(?:print|summary)\\s*[(]\\s*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\4[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\4[ \\t]*(?:<-|=)(?![=]))|(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1)\\s*,\\s*(?:family\\s*=\\s*)?(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)|family\\s*=\\s*(?:\"binomial\"|'binomial'|(?:stats::)?binomial(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"logit\"|'logit'))?\\s*[)])?)\\s*,\\s*(?:formula\\s*=\\s*)?\\3\\s*~\\s*(?:(?:1\\s*\\+\\s*)?t_kw|t_kw\\s*\\+\\s*1))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))[\\s\\S]*$","gate":true,"ok":"Nice work. The slope is -1.015 (p = 0.0103), so smaller roofs go missing significantly more often and MCAR is ruled out.","no":"Use glm() with is.na(t_kwh) ~ t_kw as the formula and family = binomial so R fits logistic regression on the missingness flag."}
::hint Put is.na(t_kwh) on the left side of the tilde (~) and t_kw on the right side.
::hint Remember to include family = binomial inside glm().
::solution
```r
# Fit logistic regression predicting missingness from roof size
t_kw <- c(3, 3.2, 3.5, 3.7, 3.9, 4.2, 4.4, 4.6, 4.9, 5.1, 5.3, 5.6, 5.8, 6, 6.3, 6.5, 6.8, 7, 7.2, 7.5, 7.7, 7.9, 8.2, 8.4, 8.6, 8.9, 9.1, 9.3, 9.6, 9.8)
t_kwh <- c(NA, NA, NA, 351, NA, NA, 481, 425, NA, 657, 849, 701, NA, 765, 758, 796, NA, 750, 912, 812, 926, 981, 1131, 1040, 1063, 1077, 1059, 1125, 921, 1184)

fit <- glm(is.na(t_kwh) ~ t_kw, family = binomial)
round(coef(summary(fit)), 4)
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)   4.6691     2.0658  2.2601   0.0238
#> t_kw         -1.0150     0.3954 -2.5672   0.0103
```

=== step === concept
## The Trap: A Significant Test Does Not Prove MAR

It is tempting to see `p = 0.01` (or `p` rounded to `0` on the 300-home MAR run) and say: "MCAR is ruled out, so the data must be MAR!" Run that exact same `glm()` test on our **MNAR** dataset where low actual output put inverters to sleep (`[2, ]` grabs row 2, the slope, and `rbind()` stacks both rows):

```r
# Run the exact same logistic test on MNAR (low output sleeps inverter)
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))
set.seed(22)
kwh_mar <- ifelse(rbinom(n, 1, plogis(4.2 - 0.85 * rated_kw)) == 1, NA, kwh_true)
set.seed(33)
kwh_mnar <- ifelse(rbinom(n, 1, plogis(4.6 - 0.0085 * kwh_true)) == 1, NA, kwh_true)

fit_mar <- glm(is.na(kwh_mar) ~ rated_kw, family = binomial)
fit_mnar <- glm(is.na(kwh_mnar) ~ rated_kw, family = binomial)
rbind(mar = round(coef(summary(fit_mar))[2, ], 4),
      mnar = round(coef(summary(fit_mnar))[2, ], 4))
#>      Estimate Std. Error z value Pr(>|z|)
#> mar   -0.8205     0.1041 -7.8830        0
#> mnar  -0.7788     0.1002 -7.7726        0
```

Look at those two rows: MAR gives slope `-0.8205` (`z = -7.8830`) and MNAR gives slope `-0.7788` (`z = -7.7726`). Both have `p` far below `0.001` (in fact `3.2e-15` for MAR and `7.7e-15` for MNAR, before `round(..., 4)` displays it as `0`).

Why do they look identical? Small roofs naturally produce less electricity, so hiding low `kwh` *also* hides small roofs. A significant `glm()` rules out MCAR, yet leaves MAR and MNAR completely indistinguishable.

=== step === concept
## The Second Trap: A Flat Test Does Not Rule Out MNAR

What about the flip side: if `glm(is.na(y) ~ rated_kw, family = binomial)` comes back flat with a large p-value, does *that* prove MCAR?

Test a fourth scenario on the same 300 homes. Suppose inverters go blank only when a roof suffers an **unexpected shortfall** below the `120 * rated_kw` expected for its size.

Shortfalls span roughly `-200` to `200` kWh, so multiplying by `0.020` shifts the score meaningfully; for example, a `-120` kWh shortfall gives `plogis(-1.45 - 0.020 * (-120)) = 72.1%` dropout chance.

```r
# Simulate MNAR driven by unexpected shortfall (independent of roof size)
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))

set.seed(44)
shortfall <- kwh_true - 120 * rated_kw
p_err <- plogis(-1.45 - 0.020 * shortfall)
kwh_err <- ifelse(rbinom(n, 1, p_err) == 1, NA, kwh_true)

fit_err <- glm(is.na(kwh_err) ~ rated_kw, family = binomial)
c(n_miss = sum(is.na(kwh_err)),
  mean_true = round(mean(kwh_true), 1),
  mean_cc = round(mean(kwh_err, na.rm = TRUE), 1),
  glm_slope = round(unname(coef(fit_err)[2]), 4),
  glm_p = round(coef(summary(fit_err))[2, 4], 4))
#>    n_miss mean_true   mean_cc glm_slope     glm_p 
#>   91.0000  776.9000  825.4000   -0.0046    0.9406
```

Here `91` homes (`30.3%`) go missing, and the logistic slope is `-0.0046` with `p = 0.9406`: completely flat, looking just like MCAR. Yet the complete-case mean is `825.4` kWh, overstated by `48.5` kWh above the true `776.9`.

Because shortfall hits small, medium, and large roofs equally often, `rated_kw` sees nothing suspicious even while most missing homes are secretly underperforming.

=== step === quiz
## Check: Interpreting a Flat Missingness Test

An analyst runs `glm(is.na(kwh) ~ rated_kw, family = binomial)` on a new dataset and gets `slope = -0.01`, `p = 0.42`. They write: "Great, the data are MCAR, so complete-case means are guaranteed unbiased." What is wrong with that conclusion?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. A flat test only fails to detect dependence on rated_kw; MNAR driven by unexpected shortfalls looks just as flat.", "no":"Remember the shortfall simulation: glm(is.na(kwh_err) ~ rated_kw, family = binomial) gave p = 0.94 while the mean was biased up by 48.5 kWh."}
- Nothing is wrong; p = 0.42 proves MCAR beyond doubt.
- The test must be rerun using lm() instead of glm().
- A flat test cannot rule out MNAR, where missingness depends on the hidden kwh value rather than rated_kw.
::hint Ask whether rated_kw can detect a roof that went silent because its own output dipped below expectations.
::hint Think of the two mechanisms that both gave flat slopes near zero.

=== step === concept
## Why No Observed-Data Test Can Rule Out MNAR

Plot all four fitted `glm(is.na(y) ~ rated_kw, family = binomial)` probability curves on one graph and the limit of observed-data testing jumps off the page.

<img src="www/lesson-diagrams/MCAR-MAR-and-MNAR-Told-Apart/logistic-test-curves.svg" alt="Four fitted logistic regression probability curves of missing kWh versus rated panel size kW showing MAR overlapping MNAR low output and MCAR overlapping MNAR shortfall" class="lesson-diagram">

MAR and low-output MNAR sit almost on top of each other as steep downward curves. MCAR and shortfall MNAR sit almost on top of each other as flat lines near `30%`.

Because every observed test only compares observed and missing homes on `rated_kw` (never on the blank `kwh` values), no p-value can separate two curves that overlap.

=== step === concept
## What You Would Need to See (And Cannot)

To actually tell MAR from MNAR (or MCAR from shortfall MNAR), you would need to compare observed and missing `kwh` *among roofs of the same size*. Using `&` ("both conditions true"), our simulation lets us peek inside the `5` to `7` kW band:

```r
# Peek at hidden true kWh inside mid-sized roofs (5 to 7 kW)
set.seed(104)
n <- 300
rated_kw <- round(runif(n, 3, 10), 1)
kwh_true <- round(120 * rated_kw + rnorm(n, 0, 120))
set.seed(22)
kwh_mar <- ifelse(rbinom(n, 1, plogis(4.2 - 0.85 * rated_kw)) == 1, NA, kwh_true)
set.seed(33)
kwh_mnar <- ifelse(rbinom(n, 1, plogis(4.6 - 0.0085 * kwh_true)) == 1, NA, kwh_true)
set.seed(44)
kwh_err <- ifelse(rbinom(n, 1, plogis(-1.45 - 0.020 * (kwh_true - 120 * rated_kw))) == 1, NA, kwh_true)
mid <- rated_kw >= 5 & rated_kw <= 7

rbind(mar = round(c(obs = mean(kwh_true[mid & !is.na(kwh_mar)]), miss = mean(kwh_true[mid & is.na(kwh_mar)])), 1),
      mnar_low = round(c(obs = mean(kwh_true[mid & !is.na(kwh_mnar)]), miss = mean(kwh_true[mid & is.na(kwh_mnar)])), 1),
      mnar_err = round(c(obs = mean(kwh_true[mid & !is.na(kwh_err)]), miss = mean(kwh_true[mid & is.na(kwh_err)])), 1))
#>            obs  miss
#> mar      724.4 735.2
#> mnar_low 775.8 600.2
#> mnar_err 770.6 594.3
```

Among `5` to `7` kW roofs, MAR looks balanced (`724.4` observed vs `735.2` missing kWh). Both MNAR cases hide far lower readings (`775.8` vs `600.2`, and `770.6` vs `594.3`). In real work, those missing values are blank, so ruling out MNAR always requires outside evidence: hardware logs, domain knowledge, or calling a follow-up sample of silent homes.

=== step === quiz
## Check: What glm(is.na(y) ~ x) Can and Cannot Prove

Select all statements that are true about running `glm(is.na(y) ~ x, family = binomial)`.

::multi-select {"correct":[1,4], "gate":true, "ok":"Correct. A strong slope rules out MCAR, and a flat slope never rules out MNAR.", "no":"Only two statements hold: observed tests can rule out MCAR, but no test on observed x can ever rule out MNAR or prove MAR."}
- A strong slope with tiny p rules out MCAR.
- A strong slope with tiny p proves the mechanism is MAR instead of MNAR.
- A flat slope with large p proves the mechanism is MCAR.
- A flat slope with large p does not rule out MNAR.
::hint Remember the two overlapping pairs on the four-curve plot.
::hint What hidden values would you need to see in order to rule out MNAR?

=== step === tryit
## Your Turn: Inspect Missing Roof Sizes and Mean Imputation

Before the final summary, combine two earlier base R checks on a fresh 10-home sample: comparing missing roof sizes and seeing mean imputation shrink the spread.

Here is a 10-home sample where `3` small roofs are missing `kwh`. Complete the two lines to (1) find the average `kw10` among the missing rows (`mean_miss_kw`), and (2) build `kwh_imp10` by replacing every `NA` with the observed mean of `kwh10` using `ifelse()`.

```r
# 10-home sample (3 small roofs missing kWh)
kw10 <- c(3.2, 4.0, 4.5, 5.2, 6.0, 6.8, 7.5, 8.1, 8.9, 9.6)
kwh10 <- c(NA, NA, 560, NA, 710, 825, 890, 980, 1055, 1170)

mean_miss_kw <- ____
kwh_imp10 <- ____

c(mean_miss_kw = round(mean_miss_kw, 2),
  sd_cc = round(sd(kwh10, na.rm = TRUE), 1),
  sd_imp = round(sd(kwh_imp10), 1))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(mean_miss_kw|kwh_imp10|kw10|kwh10)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mean_miss_kw[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kw10[ \\t]*\\x5B[ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])\\s*[)]|(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kw10[ \\t]*\\x5B[ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)])\\s*[)]|(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)mean_miss_kw[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kw10[ \\t]*\\x5B[ \\t]*\\2[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])\\s*[)]|(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kw10[ \\t]*\\x5B[ \\t]*\\2[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*kwh_imp10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kwh_imp10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\3[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\3)[ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\3[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\3)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)])\\s*[)]|(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\4[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\4[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kwh_imp10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\4[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\4[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\4[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\4[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\4[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\4[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\4[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\4[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)])\\s*[)]|(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\5[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\5[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\5[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*\\5[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\6[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\6[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kwh_imp10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\5[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\6[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\5[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\6)[ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\5[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\6[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\5[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\6)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?kwh10[ \\t]*\\x5B[ \\t]*![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)][ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\7[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\7[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)])\\s*[)]|(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*kwh10[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\8[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\8[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kwh_imp10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\8[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\7[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\8[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\7)[ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:test[ \\t]*=[ \\t]*)?\\8[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?\\7[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?kwh10|(?:test[ \\t]*=[ \\t]*)?![ \\t]*\\8[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?kwh10[ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?\\7)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Well done. Missing roofs average 4.13 kW, and mean imputation shrinks the SD from 207.8 down to 169.6 kWh.","no":"Subset kw10 with is.na(kwh10) inside mean() for the first blank, and use ifelse(is.na(kwh10), mean(kwh10, na.rm = TRUE), kwh10) for the second."}
::hint Inside mean(), pass kw10[is.na(kwh10)] to pick only the roof sizes with blank readings.
::hint Remember na.rm = TRUE inside mean(kwh10, na.rm = TRUE) so the imputed replacement is not NA.
::solution
```r
# Compute missing-group mean roof size and mean-imputed spread
kw10 <- c(3.2, 4.0, 4.5, 5.2, 6.0, 6.8, 7.5, 8.1, 8.9, 9.6)
kwh10 <- c(NA, NA, 560, NA, 710, 825, 890, 980, 1055, 1170)

mean_miss_kw <- mean(kw10[is.na(kwh10)])
kwh_imp10 <- ifelse(is.na(kwh10), mean(kwh10, na.rm = TRUE), kwh10)

c(mean_miss_kw = round(mean_miss_kw, 2),
  sd_cc = round(sd(kwh10, na.rm = TRUE), 1),
  sd_imp = round(sd(kwh_imp10), 1))
#> mean_miss_kw        sd_cc       sd_imp 
#>         4.13       207.80       169.60
```

=== step === concept
## Decision Summary: Before You Model Missing Data

Keep this quick audit table in mind whenever blank values appear in an outcome column:

| Mechanism | `glm(is.na(y) ~ x)` | Complete-case mean | Complete-case slope | Mean imputation |
| --- | --- | --- | --- | --- |
| MCAR | Expected flat (null) | Unbiased | Unbiased | Shrinks SD, cor, slope |
| MAR | Significant slope | Biased | Unbiased if `x` is in model | Shrinks SD, cor, slope |
| MNAR | Flat or significant | Biased | Biased (flattens when dropout tracks low `y`) | Shrinks SD, cor, slope |

- Never use naive mean imputation for inference, correlation, or regression; it destroys spread even under MCAR.
- Always inspect missingness against observed covariates first using `glm(is.na(y) ~ x, family = binomial)`.
- Treat every MAR assumption as a domain claim backed by hardware logs or follow-up checks, not by a p-value alone.

=== step === quiz
## Workflow: Auditing Missing Outcomes in Order

::reorder {"gate":true, "prompt":"Put the four missing-data audit steps in practical order, from first to last.", "ok":"Clean workflow. Measure first, test against observed variables, investigate hidden MNAR risks with domain evidence, then pick a method that avoids naive mean imputation.", "no":"Start by measuring what is missing before running any model, and save method selection for after you judge MCAR, MAR, and MNAR risks."}
- Measure the missing rate and inspect the observed columns for blank rows.
- Fit glm(is.na(y) ~ x, family = binomial) to test whether missingness depends on observed variables.
- Investigate domain causes and follow up on silent cases to assess MNAR risk.
- Choose an analysis that models the missingness rather than plugging in a single average.
::hint Before fitting a logistic model, you first need to know how many rows are blank.
::hint Modeling choices come last, after both statistical and domain checks are done.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: glm (stats package)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html)
- [R Documentation: The Logistic Distribution (plogis)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Logistic.html)
- [Rubin, D. B. (1976). Inference and Missing Data. Biometrika, 63(3), 581-592](https://doi.org/10.1093/biomet/63.3.581)
- [Little, R. J. A., and Rubin, D. B. (2019). Statistical Analysis with Missing Data, 3rd ed., Wiley](https://doi.org/10.1002/9781119482260)

=== step === complete
## Complete

You can now tell MCAR, MAR, and MNAR apart on the same dataset and predict how each affects complete-case means and regression slopes. You also saw why naive mean imputation shrinks spread, correlation, and slope even under MCAR.

With base R, you can test whether missingness depends on observed covariates via `glm(is.na(y) ~ x, family = binomial)` to rule out MCAR, while recognizing why no observed-data test can ever prove MAR or rule out MNAR. Next up, multiple imputation puts this understanding to work by replacing each blank with several plausible draws instead of one flat average.
