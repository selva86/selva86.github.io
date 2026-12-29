---
title: "ANOVA and Multiple Comparisons Lesson 2: Two-Way ANOVA and Blocking"
description: "How additive two-way ANOVA splits variation into two factors plus residual error, why blocking shrinks residual mean square to reveal hidden effects, and how drop1() gives order-invariant Type II tests on unbalanced data."
post_type: "LESSON"
curriculum_id: "4.50.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "2"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "Comparing-Several-Groups-at-Once.html"
course_next: "When-an-Effect-Depends-on-Another.html"
target_minutes: "13"
catalog_blurb: "Separate signal from nuisance variation and test unbalanced designs cleanly"
---

=== step === cover
## Two-Way ANOVA and Blocking

<img src="www/lesson-scenes/Two-Factors-and-Their-Combined-Effect.webp" alt="A greenhouse potting bench split between a bright diagonal sunbeam on the left and a dark shade overhang on the right, showing two sunny tomato plants towering far above two shaded ones while each amber-tagged plant sits only slightly taller than its plain neighbor" class="lesson-scene-img">

Imagine managing a commercial greenhouse where you test four tomato fertilizers across five benches lined from the sunny south glass wall to the shaded north wall. Each bench holds one tray of each fertilizer.

The top fertilizer truly averages 3 kg more per tray than the control (13 kg vs 10 kg), yet bench sunlight swings yields 12 kg from the sunny wall to the shaded wall (17 kg down to 5 kg).

When you compare the four groups while ignoring which bench each tray sat on, that massive spread within every fertilizer buries a real 3 kg boost inside noise and calls it chance.

How do you remove the bench-to-bench sunlight swing so a real fertilizer effect stops hiding in the noise?

=== step === concept
## A Tiny Six-Tray Example

Start small with just six trays: two fertilizers (`Control` and `Kelp`) placed on three benches (`Sunny`, `Mid`, and `Shaded`). Yields are in kilograms (`kg`):

| Bench | Control (kg) | Kelp (kg) | Bench average |
|---|---:|---:|---:|
| Sunny | 16 | 18 | 17 |
| Mid | 9 | 15 | 12 |
| Shaded | 5 | 9 | 7 |
| **Fertilizer average** | **10** | **14** | **12 overall** |

Look closely at each row. `Kelp` beats `Control` on every single bench (by 2 kg, 6 kg, and 4 kg), yet the 10 kg drop from `Sunny` (17) to `Shaded` (7) dwarfs the 4 kg gap between fertilizers.

=== step === concept
## Why One-Way ANOVA Misses the Signal

Run a one-way `aov()` from Lesson 1 that compares `fert` alone and ignores `bench`. Inside `rep()`, `times = 2` cycles the whole vector twice (unlike `each = 3`, which repeats each label three times in a row), and `levels =` sets the category order inside `factor()`.

```r
# Fit a one-way ANOVA ignoring which bench each tray sat on
tiny <- data.frame(
  fert  = factor(rep(c("Control", "Kelp"), each = 3),
                 levels = c("Control", "Kelp")),
  bench = factor(rep(c("Sunny", "Mid", "Shaded"), times = 2),
                 levels = c("Sunny", "Mid", "Shaded")),
  kg    = c(16, 9, 5, 18, 15, 9)
)
summary(aov(kg ~ fert, data = tiny))
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> fert         1     24      24   0.923  0.391
#> Residuals    4    104      26
```

Read each row carefully:

- `fert`: `Df = 1`, `Sum Sq = 24`, `Mean Sq = 24`.
- `Residuals`: `Df = 4`, `Sum Sq = 104`, `Mean Sq = 26`.
- `F value` and `Pr(>F)`: `24 / 26 = 0.923`, with `p = 0.391`.

Because `bench` is left out of the formula, almost all of the huge bench-to-bench sunlight swing dumps straight into `Residuals`, inflating its `Mean Sq` to `26` and drowning out the fertilizer gap.

=== step === quiz
## Quick Check: Where Did the Sunlight Swing Go?

::fill-blank {"gate":true, "prompt":"When one-way ANOVA ignores bench position, the sunlight swing gets dumped into ___ error, inflating its ___ and shrinking the F-value.", "blanks":["residual","Mean Sq"], "bank":["residual","Mean Sq","treatment","Df"], "ok":"Spot on. Unmodeled bench variation piles into Residuals, raising residual Mean Sq to 26 and dragging the F-value below 1.", "no":"Look at the Residuals row in the one-way table: leaving bench out dumps its variation into unexplained residual error, which inflates Mean Sq (the denominator of F)."}
::hint Which row of the table swelled to Sum Sq = 104 when bench was omitted?
::hint Check the column divided into fert Mean Sq to form F value.

=== step === concept
## Splitting Variation Three Ways

On a **balanced design** (the same number of trays in every factor-by-block cell), an **additive two-way ANOVA** splits total variation ($\text{SS}_{\text{Total}}$) into three non-overlapping pieces:

$$\text{SS}_{\text{Total}} = \text{SS}_{A} + \text{SS}_{B} + \text{SS}_{E}$$

Here Factor A is `fert` (the treatment you care about), Factor B is `bench` (a nuisance **blocking factor** used to absorb predictable background differences), and $E$ is the leftover residual error. In our six-tray table, `128 = 24 + 100 + 4` (splitting Slide 3's `104` residual sum of squares into `100 + 4`), as shown below:

<img src="www/lesson-diagrams/Two-Factors-and-Their-Combined-Effect/ss-decomposition.svg" alt="Two scaled horizontal bars representing total variation 128 in the six-tray example: one-way ANOVA keeps 104 inside Residuals giving MS_E of 26 and F of 0.92, while blocked two-way ANOVA pulls 100 out as SS_Bench leaving SS_E of 4, MS_E of 2, and F of 12.0" class="lesson-diagram">

"Additive" means the model adds one fixed shift for each fertilizer and one fixed shift for each bench, assuming the fertilizer boost is roughly the same across benches. Testing when that assumption fails comes in Lesson 3.

=== step === concept
## Fitting an Additive Two-Way Model in R

To add `bench` as a blocking factor in base R, write `+ bench` inside the formula: `kg ~ fert + bench`.

```r
# Fit an additive two-way ANOVA on the same six trays
tiny <- data.frame(
  fert  = factor(rep(c("Control", "Kelp"), each = 3),
                 levels = c("Control", "Kelp")),
  bench = factor(rep(c("Sunny", "Mid", "Shaded"), times = 2),
                 levels = c("Sunny", "Mid", "Shaded")),
  kg    = c(16, 9, 5, 18, 15, 9)
)
summary(aov(kg ~ fert + bench, data = tiny))
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> fert         1     24      24      12 0.0742 .
#> bench        2    100      50      25 0.0385 *
#> Residuals    2      4       2
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Check every column from left to right:

- `Sum Sq`: `24 + 100 + 4 = 128` (`SS_Total`). `fert` stays `24`, while `bench` pulls `100` out of `Residuals` (leaving only `4`).
- `Df`: `1 + 2 + 2 = 5` (`N - 1 = 6 - 1`). Adding 3 benches spends `3 - 1 = 2` df, dropping residual df from `4` to `2`.
- `Mean Sq` and `F value`: residual `Mean Sq` (`MS_E`) plunges 13x (from `26` to `4 / 2 = 2`), so `fert`'s `F` leaps 13x from `0.923` to `24 / 2 = 12`, and `bench` hits `50 / 2 = 25` (`p = 0.0385`, flagged `*` below 0.05).

Notice `fert`'s `Pr(>F) = 0.0742` (flagged `.` between 0.05 and 0.1) still sits slightly above 0.05. With only 6 trays, just `2` residual df remain, so the test needs more trays to be decisive.

=== step === quiz
## Quick Check: Predict the Residual Sum of Squares

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":30, "answer":15, "tol":0, "label":"A new balanced 12-tray trial has SS_Total = 120, SS_Fert = 20, and SS_Bench = 85. What is SS_E?", "unit":"", "ok":"Exact match. Because 20 + 85 + 15 = 120, only 15 units remain in residual error.", "no":"Use the additive split SS_Total = SS_Fert + SS_Bench + SS_E, so SS_E = 120 - 20 - 85."}
::hint Subtract both factor sums of squares (20 and 85) from 120.

=== step === concept
## The Tradeoff: Smaller MS_E vs Fewer Residual df

Adding a blocking factor always triggers a tradeoff between two numbers in the `Residuals` row:

| Effect of blocking | What moves | Impact on `F` for `fert` |
|---|---|---|
| **Benefit** | Pulls structured background swing into `SS_Bench`, shrinking `MS_E` | Strongly raises `F` |
| **Cost** | Spends `b - 1` degrees of freedom (`b` = number of blocks), shrinking residual `df` | Raises the F-cutoff needed for `p < 0.05` (sharply when residual `df` is very small, slightly when it is larger) |

On the 6-tray trial, spending 2 residual df (`4` down to `2`) more than doubled the 95% cutoff from `7.71` to `18.51` (which is why `F = 12` still had `p = 0.0742`), whereas on the 20-tray trial next (`16` down to `12` residual df) the cutoff shifts only slightly from `3.24` to `3.49`.

When a block like sunlight drives a huge share of total variation, the collapse in `MS_E` pays back those spent degrees of freedom many times over. If a candidate block barely differs from bench to bench, it spends df without shrinking `MS_E` and can slightly weaken sensitivity.

=== step === concept
## Scaling Up to the Full 20-Tray Greenhouse

Now return to the full greenhouse experiment: 4 fertilizers (`Control`, `Compost`, `Kelp`, `Mineral`) across 5 benches (`B1` sunniest to `B5` most shaded), one tray per cell (20 trays total).

Three handy base R helpers inspect the data before fitting:

- `paste0("B", 1:5)` glues `"B"` to `1` through `5` with no space, creating `"B1"` to `"B5"`.
- `table(x, y)` counts how many trays sit in each fertilizer-by-bench cell.
- `tapply(values, group, mean)` computes the average yield inside each group.

```r
# Build the 20-tray greenhouse table and inspect counts and averages
gh <- data.frame(
  fert  = factor(rep(c("Control", "Compost", "Kelp", "Mineral"), times = 5),
                 levels = c("Control", "Compost", "Kelp", "Mineral")),
  bench = factor(rep(paste0("B", 1:5), each = 4),
                 levels = paste0("B", 1:5)),
  kg    = c(18, 14, 17, 19,
            12, 14, 13, 17,
            10, 10, 13, 11,
             6,  7,  8, 11,
             4,  5,  4,  7)
)
table(gh$fert, gh$bench)
#>          
#>           B1 B2 B3 B4 B5
#>   Control  1  1  1  1  1
#>   Compost  1  1  1  1  1
#>   Kelp     1  1  1  1  1
#>   Mineral  1  1  1  1  1
tapply(gh$kg, gh$fert, mean)
#> Control Compost    Kelp Mineral 
#>      10      10      11      13 
tapply(gh$kg, gh$bench, mean)
#> B1 B2 B3 B4 B5 
#> 17 14 11  8  5 
```

Every cell holds exactly `1` tray, so this is a **balanced design**. Fertilizer averages sit fairly close (`10, 10, 11, 13` kg), while bench averages plunge steeply from `17` kg on `B1` down to `5` kg on `B5` (a 12 kg swing).

=== step === quiz
## Quick Check: Predict What Blocking Will Do

In the 20-tray greenhouse, bench averages swing 12 kg (from 17 down to 5) while fertilizer averages span 3 kg (from 10 to 13). What happens to `fert`'s `Mean Sq` and `F value` when you move from `kg ~ fert` to `kg ~ fert + bench`?

::predict {"correct":2, "gate":true, "code":"summary(aov(kg ~ fert + bench, data = gh))", "ok":"Right. Blocking never alters fert Mean Sq on balanced data; it pulls the 12 kg bench swing out of Residuals, shrinking MS_E and driving F upward.", "no":"Remember the 6-tray bar chart: SS_Fert and MS_Fert stay identical on balanced data. Adding bench shrinks the denominator MS_E, pushing F sharply higher."}
- `fert` `Mean Sq` jumps sharply, while residual `Mean Sq` stays unchanged
- `fert` `Mean Sq` stays unchanged, while residual `Mean Sq` plunges and `F` jumps
- Both `fert` `Mean Sq` and residual `Mean Sq` shrink by the same factor
::hint Look back at SS_Fert in the 6-tray example: did it stay at 24 or change when bench was added?

=== step === concept
## One-Way vs Blocked ANOVA on the 20 Trays

Fit both models on the 20 balanced trays and compare their tables side by side:

```r
# Compare one-way ANOVA against blocked two-way ANOVA on 20 trays
gh <- data.frame(
  fert  = factor(rep(c("Control", "Compost", "Kelp", "Mineral"), times = 5),
                 levels = c("Control", "Compost", "Kelp", "Mineral")),
  bench = factor(rep(paste0("B", 1:5), each = 4),
                 levels = paste0("B", 1:5)),
  kg    = c(18, 14, 17, 19,
            12, 14, 13, 17,
            10, 10, 13, 11,
             6,  7,  8, 11,
             4,  5,  4,  7)
)
summary(aov(kg ~ fert, data = gh))
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> fert         3     30      10   0.417  0.743
#> Residuals   16    384      24
summary(aov(kg ~ fert + bench, data = gh))
#>             Df Sum Sq Mean Sq F value   Pr(>F)
#> fert         3     30      10       5   0.0178 *
#> bench        4    360      90      45 3.95e-07 ***
#> Residuals   12     24       2
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

| Model | `fert` `Df`, `Sum Sq`, `Mean Sq` | `Residuals` `Df`, `Sum Sq`, `MS_E` | `fert` `F` | `fert` `Pr(>F)` |
|---|---|---|---|---|
| One-way (`kg ~ fert`) | `3`, `30`, `10` | `16`, `384`, `24` | `0.417` | `0.743` |
| Blocked (`kg ~ fert + bench`) | `3`, `30`, `10` | `12`, `24`, `2` | `5` | `0.0178` |

`bench` pulls `360` out of `384`, cutting `MS_E` **12x** (from `24` to `2`). With `fert` `Mean Sq` (`MS_Fert`) still `10`, `F` leaps **12x** from `0.417` (which gives no evidence against chance in the unblocked test) to `5` (`p = 0.0178`, clear evidence that at least one fertilizer differs).

Meanwhile `bench` records `F = 45` and `Pr(>F) = 3.95e-07` (scientific notation for `0.000000395`).

=== step === quiz
## Quick Check: What Blocking Actually Changes

On our 20 balanced trays (4 fertilizers, 5 benches), one-way `kg ~ fert` gave `df = 16`, `SS_E = 384`, `MS_E = 24`, `MS_Fert = 10`, and `F = 0.417`. Comparing that baseline to blocked `kg ~ fert + bench`, select ALL statements that are true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Sharp reading. Blocking pulls 360 out of Residuals to shrink MS_E 12x, multiplying F by 12 while leaving MS_Fert at 10.", "no":"Check the comparison table: MS_Fert stays 10, residual df drops from 16 to 12 (spending 4 df for 5 benches), MS_E falls from 24 to 2, and F rises from 0.417 to 5."}
- Adding `bench` pulls 360 out of `Residuals`, cutting `MS_E` from 24 to 2.
- Adding `bench` doubles `MS_Fert` from 10 to 20.
- `F` for `fert` rises 12x (from 0.417 to 5) even though `MS_Fert` stays 10.
- Adding `bench` increases residual degrees of freedom from 16 to 20.
::hint Remember adding 5 benches spends 5 - 1 = 4 degrees of freedom from Residuals.

=== step === widget
## Explore the F(3, 12) Curve

Our blocked fertilizer test sits on an F-distribution with `df1 = 3` (fertilizers minus 1) and `df2 = 12` (residual df), where values near `1` reflect typical noise.

Start on the F tab at `df1 = 3` (4 fertilizers, `df2 = 12`) and drag `df1` up toward `10`: watch the sharp left spike soften and the peak slide right toward `1`. Then drag `df1` back to `1` to see why small numerator df skews steeply near zero.

::widget dist-shapes {"dist":"f","df":3}

On this `F(3, 12)` curve, the 95% cutoff sits at `3.49`, so our blocked `F = 5.0` lands far in the right tail (`p = 0.0178`) while the unblocked `F = 0.417` (from `F(3, 16)`, with a nearby cutoff of `3.24`) sits buried near the left peak.

=== step === concept
## Checking Residual Conditions Before Trusting the F-Test

Just like one-way ANOVA, a blocked F-test relies on independent trays, roughly bell-shaped leftover errors, and similar spread across groups. Calling `resid(fit_gh)` extracts each tray's leftover error (observed yield minus predicted additive yield), and `range()` prints the smallest and largest values.

```r
# Check residual spread and extremes on the 20-tray blocked fit
gh <- data.frame(
  fert  = factor(rep(c("Control", "Compost", "Kelp", "Mineral"), times = 5),
                 levels = c("Control", "Compost", "Kelp", "Mineral")),
  bench = factor(rep(paste0("B", 1:5), each = 4),
                 levels = paste0("B", 1:5)),
  kg    = c(18, 14, 17, 19,
            12, 14, 13, 17,
            10, 10, 13, 11,
             6,  7,  8, 11,
             4,  5,  4,  7)
)
fit_gh <- aov(kg ~ fert + bench, data = gh)
round(tapply(resid(fit_gh), gh$fert, sd), 2)
#> Control Compost    Kelp Mineral 
#>    1.22    1.22    1.22    1.22 
range(resid(fit_gh))
#> [1] -2  2
```

Every fertilizer shows the exact same residual standard deviation (`1.22` kg, supporting equal spread), and every single residual sits neatly between `-2` and `2` kg with no extreme outliers. In real analyses, you would also glance at a residual histogram or Q-Q plot to check bell shape directly.

=== step === tryit
## Try It: Block Out Shelf Height for Strawberries

A grower tests 3 potting mixes (`Peat`, `Coir`, `Bark`) across 4 vertical shelves (`Top` to `Bottom`), 12 planters total. Ignoring `shelf` gives a weak one-way result (`F = 1.309, p = 0.317`). Fit an additive two-way ANOVA predicting `kg` from `mix` and `shelf` using `aov()`, store it in `straw_fit`, and print its table with `summary()`.

```r
# Fit a blocked two-way ANOVA for strawberry yield across mixes and shelves
straw_df <- data.frame(
  mix   = factor(rep(c("Peat", "Coir", "Bark"), times = 4),
                 levels = c("Peat", "Coir", "Bark")),
  shelf = factor(rep(c("Top", "Upper", "Lower", "Bottom"), each = 3),
                 levels = c("Top", "Upper", "Lower", "Bottom")),
  kg    = c(17, 17, 20,
            12, 15, 18,
            12, 13, 14,
             7, 11, 12)
)

straw_fit <- ____
____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(straw_df|straw_fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*straw_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?aov[ \\t]*[(]\\s*(?:(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:mix[ \\t]*\\+[ \\t]*shelf|shelf[ \\t]*\\+[ \\t]*mix))\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?straw_df|data[ \\t]*=[ \\t]*straw_df\\s*,\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:mix[ \\t]*\\+[ \\t]*shelf|shelf[ \\t]*\\+[ \\t]*mix)))\\s*[)])\\s*[)]|(?:(?:stats::)?aov[ \\t]*[(]\\s*(?:(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:mix[ \\t]*\\+[ \\t]*shelf|shelf[ \\t]*\\+[ \\t]*mix))\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?straw_df|data[ \\t]*=[ \\t]*straw_df\\s*,\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:mix[ \\t]*\\+[ \\t]*shelf|shelf[ \\t]*\\+[ \\t]*mix)))\\s*[)]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*)(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?straw_fit[ \\t]*[)]|straw_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?straw_fit[ \\t]*[)]|straw_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great work. Blocking out shelf height pulls 102 out of Residuals (shrinking MS_E from 12.22 to 1.33), lifting mix F from 1.309 to 12.0 (p = 0.008).", "no":"Use aov(kg ~ mix + shelf, data = straw_df) to store straw_fit, then call summary(straw_fit) on the next line."}
::hint Connect mix and shelf with + (not times) so the model stays additive.
::hint On the second line, pass straw_fit into summary().
::solution
```r
# Fit a blocked two-way ANOVA for strawberry yield across mixes and shelves
straw_df <- data.frame(
  mix   = factor(rep(c("Peat", "Coir", "Bark"), times = 4),
                 levels = c("Peat", "Coir", "Bark")),
  shelf = factor(rep(c("Top", "Upper", "Lower", "Bottom"), each = 3),
                 levels = c("Top", "Upper", "Lower", "Bottom")),
  kg    = c(17, 17, 20,
            12, 15, 18,
            12, 13, 14,
             7, 11, 12)
)

straw_fit <- aov(kg ~ mix + shelf, data = straw_df)
summary(straw_fit)
```

=== step === concept
## Does Factor Order Matter? Check Balanced Data First

Earlier we typed `fert + bench`. What happens if we flip the formula to `bench + fert` on our balanced 20-tray greenhouse data?

```r
# Flip the factor order on the balanced 20-tray dataset
gh <- data.frame(
  fert  = factor(rep(c("Control", "Compost", "Kelp", "Mineral"), times = 5),
                 levels = c("Control", "Compost", "Kelp", "Mineral")),
  bench = factor(rep(paste0("B", 1:5), each = 4),
                 levels = paste0("B", 1:5)),
  kg    = c(18, 14, 17, 19,
            12, 14, 13, 17,
            10, 10, 13, 11,
             6,  7,  8, 11,
             4,  5,  4,  7)
)
summary(aov(kg ~ bench + fert, data = gh))
#>             Df Sum Sq Mean Sq F value   Pr(>F)
#> bench        4    360      90      45 3.95e-07 ***
#> fert         3     30      10       5   0.0178 *
#> Residuals   12     24       2
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Compare against `kg ~ fert + bench`: `bench` is still `Sum Sq = 360`, `F = 45`, `Pr(>F) = 3.95e-07`, and `fert` is still `Sum Sq = 30`, `F = 5`, `Pr(>F) = 0.0178`. Only the row order swapped.

When every cell holds the exact same number of observations (a **balanced design**), the two factors share zero overlapping variation, so order makes zero difference.

=== step === concept
## When a Repair Leaves Unequal Cell Counts

Now suppose a glass-panel repair knocks out part of the next season's trial, leaving **unbalanced** counts across 8 trays (`Control` vs `Kelp` on `Shaded` vs `Sunny` benches):

| Bench | Control trays (mean) | Kelp trays (mean) | Within-bench gap |
|---|---|---|---|
| Shaded | 7, 8, 9 (3 trays, mean **8**) | 9 (1 tray, mean **9**) | +1 kg for Kelp |
| Sunny | 15 (1 tray, mean **15**) | 15, 16, 17 (3 trays, mean **16**) | +1 kg for Kelp |

Most `Control` trays ended up in the shade (3 of 4), while most `Kelp` trays ended up in the sun (3 of 4). Ignoring benches, `Control` averages `9.75` kg (`(7+8+9+15)/4`) and `Kelp` averages `14.25` kg (`(9+15+16+17)/4`) - a misleading **+4.5 kg** gap inflated by extra sunlight.

=== step === quiz
## Quick Check: Spot the Fair Comparison

In the unbalanced 8-tray table (`Kelp` averages 9 vs `Control` 8 on `Shaded`, and 16 vs 15 on `Sunny`), how much extra yield does `Kelp` actually add when compared inside the same bench?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly. Within each bench Kelp adds just +1 kg; the apparent +4.5 kg gap mixes in the 7 kg sunny-bench boost.", "no":"Compare Kelp against Control on the Shaded bench (9 vs 8) and again on the Sunny bench (16 vs 15)."}
- +1 kg (the rest of the +4.5 kg gap comes from unequal sunlight exposure)
- +4.5 kg (always trust the overall average across all 4 trays of each fertilizer)
- +7 kg (equal to the gap between Sunny and Shaded benches)
::hint Subtract Control's mean from Kelp's mean inside Shaded, then inside Sunny.

=== step === concept
## Sequential (Type I) Sum of Squares on Unbalanced Data

Base R's `summary(aov(...))` and `anova(lm(...))` both compute **Type I (sequential) sums of squares**: they add terms left to right, one after another.

Here we switch to `lm()` so we can run `anova()` now and `drop1()` shortly. For an `lm()` fit, `anova()` prints the same sequential table that `summary()` prints for `aov()`, so watch what happens when `fert` enters first on the unbalanced 8-tray dataset:

```r
# Check cell counts and run Type I ANOVA with fert entered first
unb <- data.frame(
  fert  = factor(c(rep("Control", 4), rep("Kelp", 4)),
                 levels = c("Control", "Kelp")),
  bench = factor(c("Shaded", "Shaded", "Shaded", "Sunny",
                   "Shaded", "Sunny", "Sunny", "Sunny"),
                 levels = c("Shaded", "Sunny")),
  kg    = c(7, 8, 9, 15, 9, 15, 16, 17)
)
table(unb$fert, unb$bench)
#>          
#>           Shaded Sunny
#>   Control      3     1
#>   Kelp         1     3
anova(lm(kg ~ fert + bench, data = unb))
#> Analysis of Variance Table
#> 
#> Response: kg
#>           Df Sum Sq Mean Sq F value    Pr(>F)
#> fert       1   40.5    40.5  50.625 0.0008504 ***
#> bench      1   73.5    73.5  91.875 0.0002094 ***
#> Residuals  5    4.0     0.8
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

`Response: kg` names the outcome column. Look at the first row: `fert` gets `Sum Sq = 40.5`, `F = 50.625`, and `Pr(>F) = 0.0008504`, making `Kelp` look like a massive breakthrough because `fert` entered first and grabbed credit for the sunny benches.

=== step === quiz
## Quick Check: Predict What Happens When You Flip the Order

Using those exact same 8 unbalanced trays, what happens if you flip the formula from `kg ~ fert + bench` to `kg ~ bench + fert` inside `anova(lm(...))`?

::predict {"correct":3, "gate":true, "code":"anova(lm(kg ~ bench + fert, data = unb))", "ok":"Right. Putting bench first hands the shared sunlight-plus-fertilizer overlap to bench, leaving fert with only the tiny +1 kg within-bench effect.", "no":"Remember Kelp only beats Control by +1 kg inside each bench, while getting 3 of the 4 Sunny trays. Entering bench first removes sunlight before fert is tested."}
- Every `Sum Sq` and `Pr(>F)` stays identical; only the two rows swap places
- `fert` `Sum Sq` rises above `40.5` because `bench` cleans up the noise first
- `fert` `Sum Sq` collapses near zero and `Pr(>F)` jumps above 0.05
::hint Earlier on balanced data order did not matter. Here 3 of 4 Kelp trays sit on Sunny benches, so bench explains most of Kelp's raw lead.

=== step === concept
## Why Factor Order Flips the Answer

Run the flipped order `kg ~ bench + fert` on those same 8 trays:

```r
# Flip the formula order on the exact same 8 unbalanced trays
unb <- data.frame(
  fert  = factor(c(rep("Control", 4), rep("Kelp", 4)),
                 levels = c("Control", "Kelp")),
  bench = factor(c("Shaded", "Shaded", "Shaded", "Sunny",
                   "Shaded", "Sunny", "Sunny", "Sunny"),
                 levels = c("Shaded", "Sunny")),
  kg    = c(7, 8, 9, 15, 9, 15, 16, 17)
)
anova(lm(kg ~ bench + fert, data = unb))
#> Analysis of Variance Table
#> 
#> Response: kg
#>           Df Sum Sq Mean Sq F value   Pr(>F)
#> bench      1  112.5   112.5 140.625 7.51e-05 ***
#> fert       1    1.5     1.5   1.875   0.2292
#> Residuals  5    4.0     0.8
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

`fert` collapses from `40.5` (`p = 0.0008504`) down to **1.5** (`F = 1.875`, **p = 0.2292**), while `bench` jumps from `73.5` up to **112.5** (`Pr(>F) = 7.51e-05`, meaning `0.0000751`). Notice `40.5 - 1.5 = 39.0` and `112.5 - 73.5 = 39.0`: Type I hands that **39.0 shared overlap** to whichever factor appears first.

Both Type I orders still partition the exact same total variation `SS_Total = 118.0`: `40.5 + 73.5 + 4.0 = 118.0` when `fert` goes first, and `112.5 + 1.5 + 4.0 = 118.0` when `bench` goes first.

=== step === concept
## Type II (Marginal) Sums of Squares

To avoid order-dependent verdicts, **Type II (marginal) sums of squares** test each factor *after* the other factor is already in the model.

<img src="www/lesson-diagrams/Two-Factors-and-Their-Combined-Effect/type1-vs-type2.svg" alt="Three aligned horizontal bars scaled to 118.0 for the unbalanced eight-tray dataset: Type I fert plus bench credits the 39.0 shared overlap to fert giving 40.5, Type I bench plus fert credits 39.0 to bench giving 112.5 and leaving fert at 1.5, and Type II (marginal) leaves the 39.0 overlap dashed and empty so fert is 1.5 and bench is 73.5 in either order" class="lesson-diagram">

Because Type II leaves the `39.0` shared overlap out of both tests, its reported pieces add up to `1.5 + 73.5 + 4.0 = 79.0` (less than `SS_Total = 118.0`), trading a clean partition for the same honest test in either factor order. On the next slide we will compute these Type II tests directly in base R.

=== step === concept
## Exact Type II Tests in Base R with drop1()

In base R, `drop1(fit, test = "F")` computes exact Type II tests for an additive model. It starts with the full model containing both factors, drops one factor at a time, and tests how much residual sum of squares (`RSS`) jumps up.

```r
# Compute order-invariant Type II F-tests with drop1() in both orders
unb <- data.frame(
  fert  = factor(c(rep("Control", 4), rep("Kelp", 4)),
                 levels = c("Control", "Kelp")),
  bench = factor(c("Shaded", "Shaded", "Shaded", "Sunny",
                   "Shaded", "Sunny", "Sunny", "Sunny"),
                 levels = c("Shaded", "Sunny")),
  kg    = c(7, 8, 9, 15, 9, 15, 16, 17)
)
fit_fb <- lm(kg ~ fert + bench, data = unb)
fit_bf <- lm(kg ~ bench + fert, data = unb)
drop1(fit_fb, test = "F")
#> Single term deletions
#> 
#> Model:
#> kg ~ fert + bench
#>        Df Sum of Sq  RSS     AIC F value    Pr(>F)
#> <none>               4.0  0.4548
#> fert    1       1.5  5.5  1.0025   1.875 0.2292050
#> bench   1      73.5 77.5 22.1667  91.875 0.0002094 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
drop1(fit_bf, test = "F")
#> Single term deletions
#> 
#> Model:
#> kg ~ bench + fert
#>        Df Sum of Sq  RSS     AIC F value    Pr(>F)
#> <none>               4.0  0.4548
#> bench   1      73.5 77.5 22.1667  91.875 0.0002094 ***
#> fert    1       1.5  5.5  1.0025   1.875 0.2292050
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Read each column from left to right:

- `<none>`: the full model with nothing dropped (`RSS = 4.0`, the exact `SS_E`).
- `Sum of Sq` and `RSS`: dropping `fert` lifts `RSS` from `4.0` to `5.5` (`Sum of Sq = 1.5`), while dropping `bench` lifts `RSS` from `4.0` to `77.5` (`Sum of Sq = 73.5`).
- `F value` and `Pr(>F)`: `fert` gives `F = 1.875, p = 0.2292050` and `bench` gives `F = 91.875, p = 0.0002094` - identical in both formula orders! (`AIC` is a separate model-comparison score you can ignore for the F-test.)

If you use the `car` package in other projects, `car::Anova(fit, type = 2)` reports these exact same Type II F-tests; for additive models, `drop1(fit, test = "F")` gives identical answers in pure base R.

=== step === quiz
## Quick Check: Match Each Term to Its Rule

::match {"gate":true, "prompt":"Match each design or ANOVA method to the statement that describes it.", "pairs":[["Balanced design","Type I and Type II give identical Sum Sq and F values"],["Type I (anova() / summary(aov()))","Credits shared overlap to whichever factor appears first"],["Type II (drop1(fit, test = \"F\"))","Tests each factor after the other is already in the model"],["Shared overlap (39.0)","Left out of both Type II tests, so Sum Sq values do not add up to SS_Total (118.0)"]], "ok":"All four rules locked in. You know exactly when order matters and why Type II sums do not always equal SS_Total.", "no":"Remember: balanced designs have zero overlap, Type I works left to right, and Type II tests each term on top of the other term while setting shared overlap aside."}
::hint Start with the pair mentioning 39.0 and 118.0, then match Type I vs Type II.

=== step === concept
## Checking drop1() on Balanced Data

Just to verify there is no downside to running `drop1()` even when your design happens to be balanced, test it on our original 20-tray greenhouse dataset:

```r
# Confirm drop1() matches summary(aov()) identically on balanced data
gh <- data.frame(
  fert  = factor(rep(c("Control", "Compost", "Kelp", "Mineral"), times = 5),
                 levels = c("Control", "Compost", "Kelp", "Mineral")),
  bench = factor(rep(paste0("B", 1:5), each = 4),
                 levels = paste0("B", 1:5)),
  kg    = c(18, 14, 17, 19,
            12, 14, 13, 17,
            10, 10, 13, 11,
             6,  7,  8, 11,
             4,  5,  4,  7)
)
drop1(lm(kg ~ fert + bench, data = gh), test = "F")
#> Single term deletions
#> 
#> Model:
#> kg ~ fert + bench
#>        Df Sum of Sq RSS    AIC F value    Pr(>F)
#> <none>               24 19.646
#> fert    3        30  54 29.865       5   0.01777 *
#> bench   4       360 384 67.098      45 3.949e-07 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

`fert` reports `Sum of Sq = 30`, `RSS = 54` (`24 + 30`), `F = 5`, `Pr(>F) = 0.01777`, and `bench` reports `Sum of Sq = 360`, `RSS = 384` (`24 + 360`), `F = 45`, `Pr(>F) = 3.949e-07`. Because the 20 trays are balanced, Type I and Type II agree identically (with `drop1()` printing one extra digit).

=== step === concept
## A Quick Decision Table for Additive Two-Way Models

Use this compact guide whenever you have one primary factor and one blocking or second factor:

| Cell counts from `table()` | Overlap between factors? | Does formula order change `summary(aov())` / `anova()`? | Safe test for each factor's effect (additive) |
|---|---|---|---|
| **Balanced** (equal per cell) | None | No | `summary(aov())`, `anova(lm())`, or `drop1(fit, test = "F")` (all identical) |
| **Unbalanced** (unequal per cell) | Yes | Yes (Type I shifts overlap to first term) | `drop1(fit, test = "F")` (Type II, order-invariant) |

Keep one boundary in mind: this table covers **additive** models (`y ~ A + B`), testing each factor's individual effect (called a **main effect**). When one factor changes how strongly the other works (an interaction), Lesson 3 covers how to test that interaction first before interpreting main effects.

=== step === quiz
## Quick Check: Order the Two-Way Workflow

::reorder {"gate":true, "prompt":"Put these four steps for analyzing a two-factor additive dataset in the safest order (check whether averages can be skewed before reading them).", "ok":"Clean workflow. Checking balance and group averages before interpreting tests prevents you from getting fooled by unbalanced order dependence.", "no":"Check cell counts with table() first so you know if raw averages could mislead you, inspect averages with tapply(), fit the additive model, and only then pick Type I or Type II tests."}
- Check cell counts with `table()` to see whether the design is balanced.
- Compare group and block averages with `tapply()` to spot large background swings.
- Fit the additive model with both factors (`y ~ factor + block`).
- Read `summary(aov())` if balanced, or `drop1(fit, test = "F")` if unbalanced.
::hint Verify equal cell counts first, because unequal counts can skew the raw group averages you inspect next.

=== step === tryit
## Try It: Order-Invariant Type II Tests on Unbalanced Lettuce Flats

After an irrigation outage, a greenhouse has 10 unbalanced lettuce flats comparing `water` (`Drip` vs `Spray`) across `zone` (`Cool` vs `Warm`): `Drip` has 4 `Cool` and 1 `Warm`, while `Spray` has 1 `Cool` and 4 `Warm`.

Type I `anova(lm(kg ~ water + zone, data = lett_df))` makes `water` look strongly significant (`Sum Sq = 48.4, F = 33.88, p = 0.00065`). Fit an additive `lm()` model in `water_fit` and run `drop1(..., test = "F")` for the true Type II test.

```r
# Fit an additive lm() model and compute Type II F-tests with drop1()
lett_df <- data.frame(
  water = factor(c(rep("Drip", 5), rep("Spray", 5)),
                 levels = c("Drip", "Spray")),
  zone  = factor(c("Cool", "Cool", "Cool", "Cool", "Warm",
                   "Cool", "Warm", "Warm", "Warm", "Warm"),
                 levels = c("Cool", "Warm")),
  kg    = c(10, 11, 12, 13, 18, 12, 17, 18, 19, 20)
)

water_fit <- ____
____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(lett_df|water_fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*water_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:water[ \\t]*\\+[ \\t]*zone|zone[ \\t]*\\+[ \\t]*water))\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?lett_df|data[ \\t]*=[ \\t]*lett_df\\s*,\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:water[ \\t]*\\+[ \\t]*zone|zone[ \\t]*\\+[ \\t]*water)))\\s*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:water[ \\t]*\\+[ \\t]*zone|zone[ \\t]*\\+[ \\t]*water))\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?lett_df|data[ \\t]*=[ \\t]*lett_df\\s*,\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kg[ \\t]*~[ \\t]*(?:water[ \\t]*\\+[ \\t]*zone|zone[ \\t]*\\+[ \\t]*water)))\\s*[)]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*)(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:stats::)?drop1[ \\t]*[(]\\s*(?:(?:object[ \\t]*=[ \\t]*)?water_fit\\s*,\\s*test[ \\t]*=[ \\t]*[\"']F[\"']|test[ \\t]*=[ \\t]*[\"']F[\"']\\s*,\\s*(?:object[ \\t]*=[ \\t]*)?water_fit)\\s*[)]|water_fit\\s*[|]>\\s*(?:stats::)?drop1[ \\t]*[(]\\s*test[ \\t]*=[ \\t]*[\"']F[\"']\\s*[)])[ \\t]*[)]|(?:(?:stats::)?drop1[ \\t]*[(]\\s*(?:(?:object[ \\t]*=[ \\t]*)?water_fit\\s*,\\s*test[ \\t]*=[ \\t]*[\"']F[\"']|test[ \\t]*=[ \\t]*[\"']F[\"']\\s*,\\s*(?:object[ \\t]*=[ \\t]*)?water_fit)\\s*[)]|water_fit\\s*[|]>\\s*(?:stats::)?drop1[ \\t]*[(]\\s*test[ \\t]*=[ \\t]*[\"']F[\"']\\s*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well caught. Once zone is already in the model, water adds only Sum of Sq = 0.4 (F = 0.28, p = 0.613): almost all of the apparent gap was zone temperature.", "no":"Store lm(kg ~ water + zone, data = lett_df) in water_fit, then call drop1(water_fit, test = \"F\")."}
::hint Pass the additive formula (kg predicted by water + zone) and data = lett_df into lm().
::hint Pass water_fit and test = "F" to drop1() on the next line.
::solution
```r
# Fit an additive lm() model and compute Type II F-tests with drop1()
lett_df <- data.frame(
  water = factor(c(rep("Drip", 5), rep("Spray", 5)),
                 levels = c("Drip", "Spray")),
  zone  = factor(c("Cool", "Cool", "Cool", "Cool", "Warm",
                   "Cool", "Warm", "Warm", "Warm", "Warm"),
                 levels = c("Cool", "Warm")),
  kg    = c(10, 11, 12, 13, 18, 12, 17, 18, 19, 20)
)

water_fit <- lm(kg ~ water + zone, data = lett_df)
drop1(water_fit, test = "F")
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: aov()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html) - official reference for fitting additive analysis of variance models in base R.
- [R Documentation: anova.lm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/anova.lm.html) - explains sequential Type I analysis of variance tables for fitted `lm()` objects.
- [R Documentation: add1() and drop1()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/add1.html) - official reference for single-term deletion F-tests (`drop1(fit, test = "F")`) in base R.
- [Diez, Cetinkaya-Rundel, and Barr, OpenIntro Statistics](https://www.openintro.org/book/os/) - open-source textbook covering blocking, experimental design, and ANOVA fundamentals.

=== step === complete
## Lesson Complete

You can now fit an additive two-way ANOVA in base R, trace how `SS_A + SS_B + SS_E = SS_Total` on balanced data, and explain how pulling a strong blocking factor out of `SS_E` shrinks `MS_E` so a real primary effect stops hiding in noise.

You also know how to check cell balance with `table()`, diagnose why sequential Type I tests (`anova()` and `summary(aov())`) change with factor order on unbalanced data, and compute order-invariant Type II F-tests in pure base R using `drop1(fit, test = "F")`.
