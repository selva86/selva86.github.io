---
title: "ANOVA and Multiple Comparisons Lesson 5: Planned Contrasts and Post-Hoc Tests"
description: "Learn how to write zero-sum and orthogonal planned contrasts in base R, test linear dose trends, and compare planned t-tests against TukeyHSD post-hoc intervals."
catalog_blurb: "Write orthogonal planned contrasts and compare them against Tukey all-pairs tests."
post_type: "LESSON"
curriculum_id: "4.50.5"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "5"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "Fixed-or-Random-Which-Factor-Is-Which.html"
course_next: "Controlling-the-Family-Wise-Error-Rate.html"
target_minutes: "12"
---

=== step === cover
## Planned Contrasts and Post-Hoc Tests
<img src="www/lesson-scenes/Asking-a-Specific-Question-of-Your-Groups.webp" alt="Four battery cells connected by an amber web linking every pair, while a green loop isolates two cells for a single focused comparison" class="lesson-scene-img">

You work in a rechargeable battery lab testing four electrolyte blends: a standard formula and three new additive blends (fluoride, borate, and a combo of both). Before building a single test cell, you write down one focused question: does the combo blend outlast the borate blend?

When the cycling test finishes, the combo blend averages 30 more charge cycles than the borate blend.

A colleague runs an all-pairs comparison across every possible blend pair at once and reports that the gap could still be zero. The battery cells did not change, and the 30-cycle gap did not shrink.

Why did asking every possible question at once make one focused answer disappear?

=== step === concept
## One Dataset, Four Battery Blends

Let us inspect the lab results before choosing any comparison rule. Six battery cells were cycled under each of four blends, measuring charge cycles before capacity faded to 80%.

| Blend | Formulation | Cells (\(n\)) | Mean cycles |
| :--- | :--- | :---: | :---: |
| `Standard` | Baseline liquid | 6 | 480 |
| `AddA` | Fluoride stabilizer | 6 | 520 |
| `AddB` | Borate stabilizer | 6 | 525 |
| `AddC` | Fluoride plus borate combo | 6 | 555 |

Across all 24 cells, the grand mean is 520 cycles. The code below builds the data inline, prints each group mean with `tapply()` (which applies `mean` separately to each blend), and runs the one-way ANOVA from Lesson 1.

```r
# Build the 24-cell battery dataset, print group means, and fit one-way ANOVA
std <- c(452, 469, 478, 484, 493, 504)
a   <- c(494, 505, 518, 527, 534, 542)
b   <- c(498, 512, 521, 528, 536, 555)
c_g <- c(526, 541, 554, 559, 571, 579)
df <- data.frame(
  blend = factor(rep(c("Standard", "AddA", "AddB", "AddC"), each = 6),
                 levels = c("Standard", "AddA", "AddB", "AddC")),
  cycles = c(std, a, b, c_g)
)
tapply(df$cycles, df$blend, mean)
#> Standard     AddA     AddB     AddC
#>      480      520      525      555
fit <- aov(cycles ~ blend, data = df)
summary(fit)
#>             Df Sum Sq Mean Sq F value   Pr(>F)
#> blend        3  17100    5700   15.98 1.55e-05 ***
#> Residuals   20   7134     357
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

In the ANOVA table, `blend` has 3 degrees of freedom (`Df`), a between-group `Sum Sq` of 17100, and `F value = 15.98` (`Pr(>F) = 1.55e-05`). That rejects the hypothesis that all four blends share one mean.

The `Residuals` row stores 20 error degrees of freedom (`N - k = 24 - 4`) and a pooled within-group variance rounded to 357 (its exact stored value is `7134 / 20 = 356.7`). The omnibus `F`-test still cannot tell us *which* blends differ.

=== step === concept
## Turning a Question into Zero-Sum Weights

To answer one specific question before looking at the data, assign one numeric weight to each group mean in factor order: `(Standard, AddA, AddB, AddC)`.

| Pre-data question | Weights `(Standard, AddA, AddB, AddC)` | Sum |
| :--- | :--- | :---: |
| Combo (`AddC`) minus Borate (`AddB`) | `(0, 0, -1, 1)` | 0 |
| Additives average minus `Standard` | `(-1, 1/3, 1/3, 1/3)` | 0 |
| Combo minus single additives average | `(0, -1/2, -1/2, 1)` | 0 |

Every row sums to zero. When a pre-data comparison is written this way, it is called a **planned contrast**, and the numbers multiplying each group mean are its **contrast weights**.

Calling each weight \(c_i\), the **zero-sum rule** (\(\sum c_i = 0\)) guarantees fairness under the null hypothesis. If all four true population means were equal, say 500 cycles each, then \(\sum c_i \cdot 500 = 500 \sum c_i\), which equals zero only when the weights sum to zero.

=== step === quiz
Which of these weight vectors are valid contrasts for the four blends `(Standard, AddA, AddB, AddC)`? Select every vector whose weights sum to zero.

::multi-select {"correct":[1,3], "gate":true, "ok":"Both c(-3, 1, 1, 1) and c(0, -1, 1, 0) sum to zero, so both test fair differences that equal zero when all four true means match.", "no":"Add the four numbers in each vector. A valid contrast always adds up to exactly 0."}
- c(-3, 1, 1, 1)
- c(-1, 1, 1, 1)
- c(0, -1, 1, 0)
- c(1, 0, 0, 1)
::hint Check the sum of each 4-number vector by adding the negative entries and the positive entries separately.
::hint In c(-1, 1, 1, 1) there are three +1 values and only one -1, so the sum is +2 instead of 0.

=== step === concept
## Computing Contrast Estimate L and Standard Error

Take the lab question from Slide 1: does the combo blend (`AddC`, 555 cycles) outlast the borate blend (`AddB`, 525 cycles)? Its weight vector is `c(0, 0, -1, 1)`. Multiply each weight \(c_i\) by its group mean \(\bar{y}_i\) and add:

\[L = \sum c_i \bar{y}_i = 0(480) + 0(520) + (-1)(525) + 1(555) = 30 \text{ cycles}\]

That weighted sum is the **contrast value**, \(L\). Its uncertainty uses the pooled ANOVA error variance \(MS_E = 356.7\) across all 24 cells (leaving `df = 20` residual degrees of freedom, `N - k = 24 - 4`):

\[SE(L) = \sqrt{MS_E \sum \frac{c_i^2}{n_i}} = \sqrt{356.7 \left(\frac{(-1)^2}{6} + \frac{1^2}{6}\right)} = 10.90 \text{ cycles}\]

Notice why the weights are squared: negative weights and positive weights both add sampling noise, so variance never cancels out.

=== step === concept
## Running the Planned t-Test in R

The code below computes `L`, `se`, the `t`-statistic `t_stat = L / se`, and its two-sided p-value on `df_e = 20`. Because the Student `t` curve is symmetric around zero, `pt(-abs(t_stat), df_e)` gives the lower-tail area beyond `-|t|`, and `2 *` doubles it for both tails.

```r
# Compute the planned contrast AddC minus AddB by hand (MS_E = 356.7, df = 20)
means <- c(Standard = 480, AddA = 520, AddB = 525, AddC = 555)
mse <- 356.7
df_e <- 20
w <- c(0, 0, -1, 1)
L <- sum(w * means)
se <- sqrt(mse * sum(w^2 / 6))
t_stat <- L / se
p_val <- 2 * pt(-abs(t_stat), df_e)
round(c(L = L, se = se, t = t_stat, p = p_val), 4)
#>       L      se       t       p
#> 30.0000 10.9041  2.7513  0.0123
```

Read those four numbers directly: `L = 30.0000` cycles estimated gain, `se = 10.9041` cycles standard error, `t = 2.7513` standard errors away from zero, and two-sided `p = 0.0123 (< 0.05)`. Under a planned question written before testing, `AddC` clearly outlasts `AddB`.

=== step === widget
## Seeing How Residual df Shapes the t Cutoff

A planned contrast compares its `t`-statistic against the Student `t` distribution with residual degrees of freedom `df = N - k`. For our 24 battery cells and 4 blends, `df = 20`.

Drag the `df` slider below on the `t` tab from `5` up to `30` and watch the heavy tails pull inward toward the dashed normal curve.

In R, `qt(0.975, df)` (0.975 leaves 2.5% in each tail for a two-sided 95% test) returns that cutoff: 2.571 at `df = 5`, 2.086 at `df = 20`, 2.042 at `df = 30`, approaching 1.960.

::widget dist-shapes {"dist":"t","df":20}

Because our `t = 2.751` exceeds the `df = 20` cutoff of 2.086, a planned 95% confidence interval for `AddC - AddB` stays cleanly above zero. Later we will compare that 2.086 cutoff directly against the wider post-hoc cutoff.

=== step === quiz
Compute the contrast value `L` for the weight vector `c(-1, 0, 0, 1)` applied to the battery blend means `Standard = 480`, `AddA = 520`, `AddB = 525`, and `AddC = 555`.

::slider-guess {"gate":true, "min":0, "max":120, "step":1, "start":40, "answer":75, "tol":2, "label":"Contrast value L (cycles)", "unit":" cycles", "ok":"Spot on: (-1)(480) + 0(520) + 0(525) + 1(555) = 75 cycles, which is simply AddC minus Standard.", "no":"Multiply each weight by its matching mean and sum them. Only Standard (-1) and AddC (+1) contribute."}
::hint The zero weights drop AddA and AddB out of the calculation completely.
::hint Subtract the Standard mean (480) from the AddC mean (555).

=== step === concept
## Same Contrast, Two Scales

Suppose your lab also wants to compare the three new additives as a group against `Standard`. You can write that question with clean integers `c(-3, 1, 1, 1)` or with fractional weights `c(-1, 1/3, 1/3, 1/3)`.

```r
# Compare unscaled integer weights vs unit-scaled weights (MS_E = 356.7, df = 20)
means <- c(Standard = 480, AddA = 520, AddB = 525, AddC = 555)
mse <- 356.7
df_e <- 20
calc_c <- function(cw) {
  est <- sum(cw * means)
  s <- sqrt(mse * sum(cw^2 / 6))
  tv <- est / s
  c(L = est, se = s, t = tv, p = 2 * pt(-abs(tv), df_e))
}
round(rbind(raw = calc_c(c(-3, 1, 1, 1)), scaled = calc_c(c(-1, 1/3, 1/3, 1/3))), 6)
#>                L        se        t     p
#> raw    160.00000 26.709549 5.990367 7e-06
#> scaled  53.33333  8.903183 5.990367 7e-06
```

Both rows produce the exact same `t = 5.990367` and `p = 7e-06` (`0.000007`). Scaling every weight by `1/3` shrinks both `L` (`160` to `53.33`, since `3 * 53.33 = 160`) and `se` (`26.71` to `8.90`) by the same factor, so the `1/3` scaling factor cancels out of `t = L / se`, leaving `t = 5.990367` unchanged.

Use the scaled form whenever you want to report `L` on the per-blend difference scale (average additive minus `Standard`, in cycles): on average, the three additive blends outlast `Standard` by `53.33` charge cycles.

=== step === tryit
Compute the scaled planned contrast comparing `Standard` against the average of the three additive blends. Fill the two `____` blanks for `L` and `se` using `w`, `means`, `mse`, and `n` (do not hardcode the final numbers), then run your code.

```r
# Compute L and SE(L) for Standard vs the average of the 3 additives
means <- c(Standard = 480, AddA = 520, AddB = 525, AddC = 555)
mse <- 356.7
df_e <- 20
n <- 6
w <- c(-1, 1/3, 1/3, 1/3)

L <- ____
se <- ____
t_stat <- L / se
p_val <- 2 * pt(-abs(t_stat), df_e)
round(c(L = L, se = se, t = t_stat, p = p_val), 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(means|mse|df_e|n|w|L|se|t_stat|p_val)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:L[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w[ \\t]*(?:<-|=)(?![=])|L[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmeans\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*means[ \\t]*(?:<-|=)(?![=])|se[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w[ \\t]*(?:<-|=)(?![=])|se[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmse\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mse[ \\t]*(?:<-|=)(?![=])|se[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=])|t_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bL\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*L[ \\t]*(?:<-|=)(?![=])|t_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bse\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*se[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*means[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:c[(][^\\n;]+[)])\\s*[)]|(?:c[(][^\\n;]+[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mse[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:356\\.7)\\s*[)]|(?:356\\.7))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:6)\\s*[)]|(?:6))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w[ \\t]*(?:<-|=)[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:[(]-1[)]|-1)[ \\t]*,[ \\t]*(?:[(]1[ \\t]*/[ \\t]*3[)]|1[ \\t]*/[ \\t]*3)[ \\t]*,[ \\t]*(?:[(]1[ \\t]*/[ \\t]*3[)]|1[ \\t]*/[ \\t]*3)[ \\t]*,[ \\t]*(?:[(]1[ \\t]*/[ \\t]*3[)]|1[ \\t]*/[ \\t]*3)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*L[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(](?:w[ \\t]*\\*[ \\t]*means|means[ \\t]*\\*[ \\t]*w)[)]|(?:w[ \\t]*\\*[ \\t]*means|means[ \\t]*\\*[ \\t]*w))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:mse[ \\t]*\\*[ \\t]*(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)(?:[ \\t]*/[ \\t]*n[ \\t]*[)]|[ \\t]*[)][ \\t]*/[ \\t]*n)|(?:[(][ \\t]*mse[ \\t]*/[ \\t]*n[ \\t]*[)]|mse[ \\t]*/[ \\t]*n)[ \\t]*\\*[ \\t]*(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)[ \\t]*[)]|(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)(?:[ \\t]*/[ \\t]*n[ \\t]*[)]|[ \\t]*[)][ \\t]*/[ \\t]*n)[ \\t]*\\*[ \\t]*mse|(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)[ \\t]*[)][ \\t]*\\*[ \\t]*mse[ \\t]*/[ \\t]*n|(?:base::)?sum[(][ \\t]*mse[ \\t]*\\*[ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)(?:[ \\t]*/[ \\t]*n[ \\t]*[)]|[ \\t]*[)][ \\t]*/[ \\t]*n)|(?:base::)?sum[(][ \\t]*mse[ \\t]*/[ \\t]*n[ \\t]*\\*[ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)[ \\t]*[)]|(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)[ \\t]*\\*[ \\t]*mse(?:[ \\t]*/[ \\t]*n[ \\t]*[)]|[ \\t]*[)][ \\t]*/[ \\t]*n)|(?:base::)?sum[(][ \\t]*(?:w[ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*w[ \\t]*\\^[ \\t]*2[ \\t]*[)]|w[ \\t]*\\*[ \\t]*w)[ \\t]*/[ \\t]*n[ \\t]*\\*[ \\t]*mse[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*t_stat[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:L[ \\t]*/[ \\t]*se)\\s*[)]|(?:L[ \\t]*/[ \\t]*se))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work: L is 53.3333 cycles, se is 8.9032 cycles, and t is 5.9904, matching the table from the previous slide.","no":"Use sum() to combine w times means for L, and wrap mse times sum(w^2 / n) inside sqrt() for se."}
::hint For L, multiply the weights w by means element-wise and wrap the result in sum().
::hint For se, square each weight with w^2, divide by n, sum those terms, multiply by mse, and take sqrt().
::solution
```r
# Compute L and SE(L) for Standard vs the average of the 3 additives
means <- c(Standard = 480, AddA = 520, AddB = 525, AddC = 555)
mse <- 356.7
df_e <- 20
n <- 6
w <- c(-1, 1/3, 1/3, 1/3)

L <- sum(w * means)
se <- sqrt(mse * sum(w^2 / n))
t_stat <- L / se
p_val <- 2 * pt(-abs(t_stat), df_e)
round(c(L = L, se = se, t = t_stat, p = p_val), 4)
```

=== step === concept
## Asking Independent Questions: Orthogonal Contrasts

These three questions split the four blends into nested subgroups without reusing a comparison: `Standard` versus all additives, `AddC` versus single additives, and `AddA` versus `AddB`. Suppose the battery lab writes down that full set of three non-overlapping questions for `(Standard, AddA, AddB, AddC)` before collecting any data:

<img src="www/lesson-diagrams/Asking-a-Specific-Question-of-Your-Groups/orthogonal-nested-splits.webp" alt="Four tan battery cells split by a nested three-level tree: emerald separates cell 1 from cells 2 to 4, amber separates cells 2 and 3 from cell 4, and charcoal separates cell 2 from cell 3" data-caption="Emerald isolates Standard from additives, amber splits AddC from single additives, and charcoal separates AddA from AddB with zero overlap." class="lesson-intuition-img">

| Contrast name | Question asked | Weights |
| :--- | :--- | :--- |
| `Std_vs_Add` | Do the 3 additives beat `Standard`? | `(-3, 1, 1, 1)` |
| `Combo_vs_Single` | Does `AddC` beat `AddA` and `AddB`? | `(0, -1, -1, 2)` |
| `A_vs_B` | Does `AddB` differ from `AddA`? | `(0, -1, 1, 0)` |

Notice that when all group sizes are equal (`n = 6` in every blend), multiplying their matching weights and adding gives zero for every pair:

- `(-3)(0) + (1)(-1) + (1)(-1) + (1)(2) = 0`
- `(-3)(0) + (1)(-1) + (1)(1) + (1)(0) = 0`
- `(0)(0) + (-1)(-1) + (-1)(1) + (2)(0) = 0`

Pairs of contrasts that satisfy the sample-size-weighted rule below are called **orthogonal contrasts**:

\[\sum \frac{c_{1i} c_{2i}}{n_i} = 0\]

With equal group sizes, \(n_i\) cancels and you only need \(\sum c_{1i} c_{2i} = 0\). With unequal sizes like `n = c(4, 8, 6, 6)`, `Std_vs_Add` and `Combo_vs_Single` still have a naive product sum of zero, yet `0/4 + (-1)/8 + (-1)/6 + 2/6 = 0.0417`, so dividing by `n_i` (weighting by `1/n_i`) is required.

With \(k\) groups, you can form at most \(k - 1\) mutually orthogonal contrasts (here `4 - 1 = 3`).

=== step === concept
## Partitioning the Between-Group Variation

Orthogonal contrasts are special because they split the ANOVA between-group `Sum Sq` into completely separate slices, with zero overlap and zero leftover.

<img src="www/lesson-diagrams/Asking-a-Specific-Question-of-Your-Groups/orthogonal-partition.svg" alt="Stacked bar showing ANOVA between-group sum of squares of 17,100 partitioned into 12,800 for Standard vs Additives, 4,225 for Combo vs Single, and 75 for AddA vs AddB." class="lesson-diagram">

Squaring `t = L / SE(L)` gives `t^2 = L^2 / (MS_E * sum(w^2 / n))`, so multiplying `t^2` by `MS_E` isolates `SS_contrast = L^2 / sum(w^2 / n)`. The code below checks all three orthogonality products and computes each contrast's sum of squares with that formula.

```r
# Verify pairwise orthogonality and sum of squares partition across 3 contrasts
means <- c(Standard = 480, AddA = 520, AddB = 525, AddC = 555)
c1 <- c(-3, 1, 1, 1)
c2 <- c(0, -1, -1, 2)
c3 <- c(0, -1, 1, 0)
c(c1_c2 = sum(c1 * c2 / 6), c1_c3 = sum(c1 * c3 / 6), c2_c3 = sum(c2 * c3 / 6))
#> c1_c2 c1_c3 c2_c3
#>     0     0     0
ss_c <- function(cw) (sum(cw * means))^2 / sum(cw^2 / 6)
parts <- c(Std_vs_Add = ss_c(c1), Combo_vs_Single = ss_c(c2), A_vs_B = ss_c(c3))
parts
#>      Std_vs_Add Combo_vs_Single          A_vs_B
#>           12800            4225              75
sum(parts)
#> [1] 17100
```

All three orthogonality checks print `0`, and `12800 + 4225 + 75` equals `17100`, the exact `blend` `Sum Sq` from our original `aov()` table. Nearly 75% of the blend variation comes from additives beating `Standard`, about 25% from `AddC` beating the single additives, and just 0.4% from `AddA` versus `AddB`.

=== step === quiz
Suppose group sizes are equal (`n = 6`), and you want to test `AddA - Standard` and `AddB - Standard` together. Predict what the code below prints and whether those two contrasts are orthogonal.

::predict {"correct":2, "gate":true, "code":"c1 <- c(-1, 1, 0, 0); c2 <- c(-1, 0, 1, 0); sum(c1 * c2 / 6)", "ok":"Right: (-1)(-1) / 6 = 1/6 = 0.167. Because both questions reuse the Standard mean in the same direction, their answers are correlated, not orthogonal.", "no":"Multiply matching positions: position 1 gives (-1) times (-1) = +1, while positions 2, 3, and 4 all give 0. Then divide by 6."}
- 0, so the two contrasts are orthogonal
- 0.167, so the two contrasts are not orthogonal
- -0.167, so the two contrasts are not orthogonal
- 1, so the two contrasts are identical
::hint Only the first slot (Standard) is non-zero in both vectors.
::hint Remember that multiplying two negative numbers yields a positive number.

=== step === concept
## Fitting Orthogonal Contrasts Inside lm()

Attach your contrast columns to the factor so `lm()` tests all three at once: `cbind()` stacks columns, `contrasts(df$blend) <- ...` replaces dummy coding, and `signif(..., 4)` keeps 4 significant digits.

```r
# Attach the 3 orthogonal contrasts to the blend factor and fit with lm()
blend <- factor(rep(c("Standard", "AddA", "AddB", "AddC"), each = 6),
                levels = c("Standard", "AddA", "AddB", "AddC"))
cycles <- c(452, 469, 478, 484, 493, 504, 494, 505, 518, 527, 534, 542,
            498, 512, 521, 528, 536, 555, 526, 541, 554, 559, 571, 579)
df <- data.frame(blend = blend, cycles = cycles)
contrasts(df$blend) <- cbind(
  Std_vs_Add = c(-3, 1, 1, 1),
  Combo_vs_Single = c(0, -1, -1, 2),
  A_vs_B = c(0, -1, 1, 0)
)
fit_lm <- lm(cycles ~ blend, data = df)
signif(summary(fit_lm)$coefficients, 4)
#>                      Estimate Std. Error  t value  Pr(>|t|)
#> (Intercept)            520.00      3.855 134.9000 4.494e-31
#> blendStd_vs_Add         13.33      2.226   5.9900 7.399e-06
#> blendCombo_vs_Single    10.83      3.148   3.4420 2.581e-03
#> blendA_vs_B              2.50      5.452   0.4585 6.515e-01
```

Because every contrast column sums to zero and group sizes are equal, `(Intercept)` equals the grand mean (`520.00` cycles). Every `t value` and `Pr(>|t|)` matches what our by-hand formula `L / SE(L)` gives (`5.9900`, `3.4420`, `0.4585`).

From means `(480, 520, 525, 555)`, raw sums are `L = (160, 65, 5)` with `sum(c_i^2) = (12, 6, 2)` and scaled differences `(53.33, 32.50, 5.00)`. Because these columns are orthogonal and sum to zero, R divides each `L` by \(\sum c_i^2\) (`13.33`, `10.83`, `2.50`), keeping every `t value` and p-value identical (specific to orthogonal contrasts).

For the lab, additives clearly beat `Standard`, `AddC` beats single additives, and `AddA` vs `AddB` shows no clear gap.

=== step === concept
## Linear Trend Contrasts Across Evenly Spaced Levels

After picking the winning additive, suppose the battery lab runs a follow-up sweep at four evenly spaced concentrations: `1%`, `2%`, `3%`, and `4%` (`n = 5` cells per dose, `df = 16`).

| Dose | `1%` | `2%` | `3%` | `4%` |
| :--- | :---: | :---: | :---: | :---: |
| Mean cycles | 520 | 540 | 555 | 560 |

To test whether cycle life rises steadily with dose, use the **linear trend contrast** `c(-3, -1, 1, 3)`. Those are the simplest zero-sum whole numbers stepping by `+2` across the four ordered levels. Plugging in the four means gives `(-3)(520) + (-1)(540) + (1)(555) + (3)(560) = 135`.

In the code below, `summary(aov(cycles ~ dose))[[1]]["Residuals", "Mean Sq"]` extracts the residual `Mean Sq` from the first ANOVA table (`171.625` on `16` degrees of freedom).

```r
# Test the linear dose trend across 4 evenly spaced doses (df = 16)
dose <- factor(rep(c("1pct", "2pct", "3pct", "4pct"), each = 5))
cycles <- c(504, 513, 520, 528, 535, 522, 531, 540, 548, 559,
            538, 546, 556, 563, 572, 544, 552, 561, 569, 574)
dmeans <- tapply(cycles, dose, mean)
dmse <- summary(aov(cycles ~ dose))[[1]]["Residuals", "Mean Sq"]
lin <- c(-3, -1, 1, 3)
L <- sum(lin * dmeans)
se <- sqrt(dmse * sum(lin^2 / 5))
t_stat <- L / se
round(c(dmse = dmse, L = L, se = se, t = t_stat, p = 2 * pt(-abs(t_stat), 16)), 4)
#>     dmse        L       se        t        p
#> 171.6250 135.0000  26.2011   5.1524   0.0001
```

The linear trend test shows a strong upward climb (`t = 5.1524`, `p = 0.0001`), confirming that cycle life rises steadily across `1%` to `4%`.

=== step === concept
## Checking for a Bend With a Quadratic Contrast

Look closely at the step gains between adjacent doses: `+20` (`520` to `540`), `+15` (`540` to `555`), and `+5` (`555` to `560`).

<img src="www/lesson-diagrams/Asking-a-Specific-Question-of-Your-Groups/quadratic-dose-bend.webp" alt="Four tan battery cells rising left to right in smaller steps, with a smooth amber curve arching above a straight dashed green line connecting the first and fourth cell tops" data-caption="When gains flatten across doses, the amber curve bows above the straight green line joining the outer ends, giving a negative quadratic contrast." class="lesson-intuition-img">

To check whether the curve flattens off at higher doses, pair the linear weights with the orthogonal **quadratic** contrast `c(1, -1, -1, 1)`. Plugging in the means compares the outer ends against the middle pair: `(520 + 560) - (540 + 555) = -15`, where a negative value means the ends sit below the middle (downward flattening).

```r
# Check orthogonality and test the quadratic bend across 4 doses (df = 16)
dose <- factor(rep(c("1pct", "2pct", "3pct", "4pct"), each = 5))
cycles <- c(504, 513, 520, 528, 535, 522, 531, 540, 548, 559,
            538, 546, 556, 563, 572, 544, 552, 561, 569, 574)
dmeans <- tapply(cycles, dose, mean)
dmse <- summary(aov(cycles ~ dose))[[1]]["Residuals", "Mean Sq"]
lin <- c(-3, -1, 1, 3)
quad <- c(1, -1, -1, 1)
L <- sum(quad * dmeans)
se <- sqrt(dmse * sum(quad^2 / 5))
t_stat <- L / se
round(c(ortho = sum(lin * quad / 5), L = L, se = se, t = t_stat, p = 2 * pt(-abs(t_stat), 16)), 4)
#>    ortho        L       se        t        p
#>   0.0000 -15.0000  11.7175  -1.2801   0.2187
```

The orthogonality check prints `0`, confirming the linear and quadratic questions are independent. The negative quadratic estimate (`L = -15`, `t = -1.2801`, `p = 0.2187`) hints at flattening from `3%` to `4%`, but `n = 5` cells per dose is not enough evidence to confirm a bend.

=== step === quiz
Match each pre-data research question on four ordered blends or doses to its valid zero-sum contrast vector.

::match {"gate":true, "prompt":"Pair each question with its matching contrast weights:", "pairs":[["Linear rise across 4 evenly spaced doses","c(-3, -1, 1, 3)"],["Control versus average of 3 new blends","c(-3, 1, 1, 1)"],["Group 3 minus Group 2 alone","c(0, -1, 1, 0)"],["Check for a bend across 4 evenly spaced doses","c(1, -1, -1, 1)"]], "ok":"All four contrast vectors match their question cleanly and sum to zero.", "no":"Look at the pattern of signs: zeros skip groups, equal positive weights average groups, evenly spaced steps track a line, and +1/-1/-1/+1 tracks a bend."}
::hint Groups not involved in a comparison always get a weight of 0.
::hint A linear trend climbs by the same step size from each dose to the next.

=== step === concept
## Solving Slide 1: All-Pairs Testing with TukeyHSD()

Now return to your colleague from Slide 1. Instead of testing one question chosen in advance, your colleague tested *every* pair of blends after seeing the data. That exploratory approach is called **post-hoc testing**.

With \(k = 4\) blends, there are \(k(k - 1)/2 = 6\) unique pairs. Base R's `TukeyHSD()` takes an `aov()` object and computes Tukey's Honestly Significant Difference interval and adjusted p-value for all 6 pairs simultaneously.

```r
# Run TukeyHSD all-pairs post-hoc test on the 4 battery blends
std <- c(452, 469, 478, 484, 493, 504)
a   <- c(494, 505, 518, 527, 534, 542)
b   <- c(498, 512, 521, 528, 536, 555)
c_g <- c(526, 541, 554, 559, 571, 579)
df <- data.frame(
  blend = factor(rep(c("Standard", "AddA", "AddB", "AddC"), each = 6),
                 levels = c("Standard", "AddA", "AddB", "AddC")),
  cycles = c(std, a, b, c_g)
)
fit <- aov(cycles ~ blend, data = df)
TukeyHSD(fit)
#>   Tukey multiple comparisons of means
#>     95% family-wise confidence level
#>
#> Fit: aov(formula = cycles ~ blend, data = df)
#>
#> $blend
#>               diff         lwr       upr     p adj
#> AddA-Standard   40   9.4800429  70.51996 0.0076470
#> AddB-Standard   45  14.4800429  75.51996 0.0027090
#> AddC-Standard   75  44.4800429 105.51996 0.0000062
#> AddB-AddA        5 -25.5199571  35.51996 0.9671609
#> AddC-AddA       35   4.4800429  65.51996 0.0210349
#> AddC-AddB       30  -0.5199571  60.51996 0.0550942
```

Each row prints four columns: `diff` (difference in means), `lwr` and `upr` (lower and upper 95% family-wise confidence bounds, meaning 95% confidence that all six intervals hold their true differences at once), and `p adj` (adjusted p-value).

Look at the bottom row, `AddC-AddB`: `diff = 30`, just like our planned contrast, yet the interval runs from `-0.52` to `60.52` (`p adj = 0.0551`, vs planned `p = 0.0123`).

Because it barely crosses zero, an all-pairs test cannot rule out no difference. Meanwhile `AddC-AddA` stays above zero (`p adj = 0.0210`), and `AddB-AddA` is tiny (`diff = 5`, `p adj = 0.9672`).

=== step === concept
## Why Tukey Intervals Are 34% Wider

Neither the data nor the standard error changed between the planned contrast and `TukeyHSD()`. Only the critical multiplier widened.

<img src="www/lesson-diagrams/Asking-a-Specific-Question-of-Your-Groups/planned-vs-tukey-ci.svg" alt="Two horizontal 95% confidence intervals for AddC minus AddB (+30 cycles): the planned contrast spans 7.25 to 52.75 excluding zero, while TukeyHSD spans -0.52 to 60.52 crossing zero." class="lesson-diagram">

Why does `TukeyHSD()` multiply by a larger number? When you search all 6 pairs (or 15 pairs for 6 groups) *after* seeing the data, random noise inflates the gap between the highest and lowest groups.

Base R's `qtukey(0.95, k, df_e)` returns the 95th percentile of the Studentized range, `(max mean - min mean) / sqrt(MS_E / n)`. Because that range is non-negative, `qtukey()` uses one upper tail (`0.95`), whereas two-sided `qt()` uses `0.975`. Dividing by `sqrt(2)` rescales that cutoff to match a pairwise difference's standard error (`sqrt(2 * MS_E / n)`).

```r
# Compare the planned t critical value to the Tukey critical value and 95% CIs
L <- 30
se <- sqrt(356.7 * (1/6 + 1/6))
df_e <- 20
t_crit <- qt(0.975, df_e)
q_crit <- qtukey(0.95, 4, df_e) / sqrt(2)
round(c(t_crit = t_crit, q_crit = q_crit, ratio = q_crit / t_crit), 3)
#> t_crit q_crit  ratio
#>  2.086  2.799  1.342
round(rbind(
  planned = L + c(-1, 1) * t_crit * se,
  tukey = L + c(-1, 1) * q_crit * se
), 2)
#>          [,1]  [,2]
#> planned  7.25 52.75
#> tukey   -0.52 60.52
```

Comparing `q_crit = 2.799` against `t_crit = 2.086` gives `ratio = 1.342`. Every `TukeyHSD()` interval in this 4-group experiment is 34.2% wider than a planned contrast interval, trading away statistical power (the chance of detecting a real difference) on any single pair to guard against cherry-picking across all 6 pairs.

=== step === quiz
::fill-blank {"gate":true, "prompt":"For 4 groups with 20 residual degrees of freedom, a planned contrast multiplies its standard error by ___, whereas TukeyHSD uses ___ to guard all ___ pairs at once, making Tukey intervals wider and lowering ___.", "blanks":["qt()","qtukey() / sqrt(2)","6","power"], "bank":["qt()","qtukey() / sqrt(2)","6","power","4","variance"], "ok":"Exact match: qt() stays narrower for one pre-data question, while qtukey() / sqrt(2) widens every interval to cover all 6 pairs and reduces power.", "no":"Count the unique pairs with k(k - 1) / 2 for k = 4, and remember the tradeoff between wider intervals and detecting real effects."}
::hint For 4 groups, k(k - 1) / 2 equals 4 times 3 divided by 2.
::hint Wider confidence intervals make it harder to reject a false null, which lowers statistical power.

=== step === tryit
Compute the planned two-sided 95% `t` critical value (`t_crit`) and the Tukey all-pairs critical value (`q_crit`) for this 4-blend experiment (`k = 4`, `df_e = 20`). Fill both `____` blanks using `qt()`, `qtukey()`, and `sqrt()`, and leave `TukeyHSD(fit)` in place to verify the table.

```r
# Compare the planned t critical value to the Tukey all-pairs critical value
blend <- factor(rep(c("Standard", "AddA", "AddB", "AddC"), each = 6),
                levels = c("Standard", "AddA", "AddB", "AddC"))
cycles <- c(452, 469, 478, 484, 493, 504, 494, 505, 518, 527, 534, 542,
            498, 512, 521, 528, 536, 555, 526, 541, 554, 559, 571, 579)
df <- data.frame(blend = blend, cycles = cycles)
fit <- aov(cycles ~ blend, data = df)
k <- 4
df_e <- 20

t_crit <- ____
q_crit <- ____
round(c(t_crit = t_crit, q_crit = q_crit, ratio = q_crit / t_crit), 3)
TukeyHSD(fit)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(k|df_e|t_crit|q_crit|fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:t_crit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdf_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*df_e[ \\t]*(?:<-|=)(?![=])|q_crit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bk\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*k[ \\t]*(?:<-|=)(?![=])|q_crit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdf_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*df_e[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?aov[(][^\\n;]+[)])\\s*[)]|(?:(?:stats::)?aov[(][^\\n;]+[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*k[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:4)\\s*[)]|(?:4))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*df_e[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:20)\\s*[)]|(?:20))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*t_crit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?qt[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.025|1[ \\t]*-[ \\t]*0?\\.05[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*(?:stats::)?qt[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?\\.025|0?\\.05[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)][ \\t]*[)]))\\s*[)]|(?:(?:(?:stats::)?qt[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.025|1[ \\t]*-[ \\t]*0?\\.05[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*(?:stats::)?qt[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?\\.025|0?\\.05[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)][ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*q_crit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?qtukey[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.95[ \\t]*,[ \\t]*(?:nmeans[ \\t]*=[ \\t]*)?(?:k|4)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)]|(?:[(]\\s*(?:1[ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)])\\s*[)]|(?:1[ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)]))[ \\t]*\\*[ \\t]*(?:stats::)?qtukey[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.95[ \\t]*,[ \\t]*(?:nmeans[ \\t]*=[ \\t]*)?(?:k|4)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)]))\\s*[)]|(?:(?:(?:stats::)?qtukey[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.95[ \\t]*,[ \\t]*(?:nmeans[ \\t]*=[ \\t]*)?(?:k|4)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)]|(?:[(]\\s*(?:1[ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)])\\s*[)]|(?:1[ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*2[ \\t]*[)]))[ \\t]*\\*[ \\t]*(?:stats::)?qtukey[ \\t]*[(][ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.95[ \\t]*,[ \\t]*(?:nmeans[ \\t]*=[ \\t]*)?(?:k|4)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:df_e|20)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:stats::)?TukeyHSD[ \\t]*[(][ \\t]*fit(?:[ \\t]*,[ \\t]*[^)\\n;]+)?[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:stats::)?TukeyHSD[ \\t]*[(][ \\t]*fit(?:[ \\t]*,[ \\t]*[^)\\n;]+)?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Correct: t_crit is 2.086, q_crit is 2.799, and ratio is 1.342, matching the 34.2% wider interval on AddC-AddB.","no":"Use 0.975 for the two-sided 95% qt() quantile, and divide qtukey(0.95, k, df_e) by sqrt(2)."}
::hint A two-sided 95% interval leaves 2.5% in each tail, so qt() takes 0.975 and df_e.
::hint qtukey() uses cumulative probability 0.95, group count k, and residual df_e, then divides by sqrt(2).
::solution
```r
# Compare the planned t critical value to the Tukey all-pairs critical value
blend <- factor(rep(c("Standard", "AddA", "AddB", "AddC"), each = 6),
                levels = c("Standard", "AddA", "AddB", "AddC"))
cycles <- c(452, 469, 478, 484, 493, 504, 494, 505, 518, 527, 534, 542,
            498, 512, 521, 528, 536, 555, 526, 541, 554, 559, 571, 579)
df <- data.frame(blend = blend, cycles = cycles)
fit <- aov(cycles ~ blend, data = df)
k <- 4
df_e <- 20

t_crit <- qt(0.975, df_e)
q_crit <- qtukey(0.95, k, df_e) / sqrt(2)
round(c(t_crit = t_crit, q_crit = q_crit, ratio = q_crit / t_crit), 3)
TukeyHSD(fit)
```

=== step === concept
## Choosing Legitimately: Planned vs Post-Hoc

The power advantage of a planned contrast comes from a strict promise: you chose the question *before* seeing the outcomes.

| Situation | Method | Consequence |
| :--- | :--- | :--- |
| Specific pair, group-vs-average, or dose trend chosen before data | Planned contrast (`t`-test or `contrasts()`) | Narrower CI, higher power; keep it to at most `k - 1` orthogonal questions |
| Exploring every pair after seeing the data | Post-hoc `TukeyHSD()` | Wider CI (`qtukey() / sqrt(2)`); protects against cherry-picking |
| Picking the largest gap after peeking, then using unadjusted `qt()` | Invalid (p-hacking) | False-positive risk jumps well above 5% |

Both legitimate tools have their place: plan your primary questions in advance, and label any extra comparisons you spot afterward as exploratory with `TukeyHSD()`. When you need to adjust a larger set of non-pair or non-orthogonal tests, Lesson 6 covers family-wise step-down corrections.

=== step === quiz
Put these four steps of a legitimate planned-contrast analysis in order, from before data collection to final reporting.

::reorder {"gate":true, "prompt":"Arrange the workflow steps from first to last:", "ok":"Clean workflow: commit to your zero-sum questions first, fit the ANOVA for MS_E and residual df, test the planned contrasts, and keep unplanned pairs in TukeyHSD().", "no":"The critical rule for a planned contrast is timing: write the questions before inspecting the group means, and leave unplanned exploration for last."}
- Write down specific zero-sum contrast questions before viewing the outcomes
- Collect the data and fit the one-way ANOVA to get MS_E and residual df
- Compute each planned contrast estimate, standard error, and t-test
- Run TukeyHSD separately for any unplanned pairs you notice afterward
::hint Which step must happen before any data are inspected?
::hint You need MS_E and residual degrees of freedom from the ANOVA before calculating SE(L).

=== step === quiz
After inspecting the cycle-life means of six battery blends, you notice that Blend F scored highest and Blend B scored lowest, so you test `Blend F - Blend B` with an unadjusted planned `t`-test using `qt()`. What is the main flaw with that choice?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct: picking the biggest gap out of 15 pairs after seeing the data is exploratory, so using qt() skips the multiplicity penalty and inflates false positives.", "no":"Think about timing and selection bias: you searched all 6 blends (15 pairs) to pick the widest gap, so treating that winner as a pre-planned test breaks the 5% error guarantee."}
- `qt()` cannot compare only two groups from a six-group experiment
- Choosing the widest gap after seeing the data is exploratory, so skipping `TukeyHSD()` inflates your false-positive risk
- You can only run `lm()` contrasts when there are four groups or fewer
- Pooling `MS_E` from all six groups makes the interval artificially too wide
::hint Did you choose `Blend F - Blend B` before seeing the means, or after?
::hint Six groups form 15 unique pairs to cherry-pick from.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: TukeyHSD](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TukeyHSD.html)
- [R Documentation: contrasts (Set and View Contrasts)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/contrasts.html)
- [R Documentation: Studentized Range Distribution (qtukey)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Tukey.html)
- [NIST Engineering Statistics Handbook: Multiple Comparisons (Tukey)](https://www.itl.nist.gov/div898/handbook/prc/section4/prc471.htm)

=== step === complete
## Lesson Complete

You can now translate pre-data questions into zero-sum and orthogonal contrast weights (including group-vs-average and linear trend contrasts), compute each contrast estimate, pooled standard error, and `t`-test in base R, partition the ANOVA between-group sum of squares by hand, and fit orthogonal contrasts simultaneously inside `lm()`.

You also saw why `TukeyHSD()` widens the critical multiplier from `qt()` to `qtukey() / sqrt(2)` across all pairs, trading power for protection when you explore after seeing the data.
