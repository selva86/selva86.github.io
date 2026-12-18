---
title: "Probability and Estimation Lesson 2: Normal and t Distributions"
catalog_blurb: "Compute z and t for a sample mean, and why estimating spread widens tails."
description: "Compute a z statistic with known sigma and a t statistic with estimated sample spread from 16 coffee bags, understand why df equals n - 1, and see why estimating spread widens the tails."
keywords: "normal distribution, z statistic, t distribution, Student t, degrees of freedom, standard error, sample standard deviation, confidence interval, R"
post_type: "LESSON"
curriculum_id: "4.10.2"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "2"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Chi-Squared-and-F-Distributions.html"
course_prev: "What-a-Random-Variable-Really-Is.html"
---

=== step === cover
## Normal and t Distributions

<img src="www/lesson-scenes/The-Four-Distributions-Inference-Runs-On.webp" alt="Minimalist textbook vignette of a countertop balance scale holding a coffee bag flanked by five kraft coffee bags of varying heights and a coffee hopper" class="lesson-scene-img">

Renu runs a small coffee roastery where Machine A packs beans into bags labelled 200 grams. After months on the line, she knows single bags bounce around 200 grams by roughly 5 grams either way.

One morning she pulls 16 bags off the belt and weighs each one. Individual bags landed anywhere from 188.6 grams up to 211 grams, yet putting all 16 together gives an average of 200.675 grams, barely 0.675 grams above the label.

Is a 0.675 gram miss just ordinary morning luck, or is Machine A drifting high, and how does your check change when you have to estimate that 5 gram scatter straight from those 16 bags? Explore her 16 bag weights below to start.

::widget chart-plotter {"data":[{"x":1,"y":204},{"x":2,"y":202.6},{"x":3,"y":208.7},{"x":4,"y":193.6},{"x":5,"y":211},{"x":6,"y":202.2},{"x":7,"y":192.1},{"x":8,"y":195.3},{"x":9,"y":200.3},{"x":10,"y":200},{"x":11,"y":188.6},{"x":12,"y":203.8},{"x":13,"y":197.3},{"x":14,"y":200.9},{"x":15,"y":202.8},{"x":16,"y":207.6}],"geoms":["bar"],"x":"bag","y":"weight","code":{"bar":"ggplot(machineA, aes(factor(bag), weight)) +\n  geom_col() +\n  geom_hline(yintercept = 200, linetype = \"dashed\")"}}

=== step === concept
## Why batch averages wobble less than single bags

Weighing one bag at 204 grams tells Renu very little, because single fills naturally swing by about 5 grams. Averaging a batch of bags changes the picture: heavy bags and light bags pull in opposite directions, so much of the bag-to-bag bounce cancels out.

Because random errors cancel only partway rather than completely, the wobble of a batch average shrinks in proportion to the square root of the batch size, not the batch size itself. Doubling the square root cuts the average's wobble in half, which takes four times as many bags:

| Batch size (`n`) | Square root of `n` | Typical wobble of batch mean (`5 / sqrt(n)`) |
|---|---|---|
| 1 bag | 1 | 5.00 grams |
| 4 bags | 2 | 2.50 grams |
| 16 bags | 4 | 1.25 grams |

Notice that leap to 16 bags: because `sqrt(16) = 4`, a 16-bag average typically wanders by only `5 / 4 = 1.25` grams around the machine's true setting. Statisticians call the long-run bag-to-bag spread (`5` grams here) the **population standard deviation** (written `sigma`), and call that `1.25` gram wobble of the batch average the **standard error**.

=== step === quiz
## Check: how sample size shrinks the standard error

Suppose Renu expands her morning check on Machine A (`sigma = 5` grams) from 16 bags up to 64 bags. Predict what happens to the standard error before running the calculation.

::predict {"correct":1, "gate":true, "code":"sigma <- 5; se_16 <- sigma / sqrt(16); se_64 <- sigma / sqrt(64); round(se_64, 3)", "ok":"Right! Making the batch four times larger (16 to 64) only doubles sqrt(n) from 4 to 8, which cuts the standard error in half from 1.25 to 0.625 grams.", "no":"Look closely at sqrt(64): when n grows by a factor of 4, its square root only doubles, so the standard error is divided by 2 rather than 4."}
- 0.625, because quadrupling n doubles sqrt(n) from 4 to 8 and halves the standard error
- 0.312, because quadrupling n divides the standard error by 4
- 2.5, because weighing four times as many bags spreads the average wider
::hint Compute sqrt(64) first, then divide sigma = 5 by that number.
::hint Moving from 16 bags to 64 bags multiplies n by 4, so sqrt(n) grows from 4 to 8.

=== step === concept
## Measuring a miss with the standard error ruler

A raw gap in grams means almost nothing on its own, because a 1.5 gram miss would be tiny for a single bag (`5` gram wobble) yet huge for a 100-bag batch (`0.5` gram wobble). To judge Renu's 16-bag average fairly, you divide its miss by the 16-bag standard error of `1.25` grams, turning raw grams into a count of standard-error rulers:

- **Ordinary morning (`200.675` g):** the batch misses 200 by `+0.675` grams, which equals `0.675 / 1.25 = 0.54` rulers above target, barely half a notch away.
- **Alarming morning (`203.75` g):** a batch that misses 200 by `+3.75` grams sits `3.75 / 1.25 = 3.00` rulers above target, a massive three-notch jump that points to a drifted machine.

Dividing a sample mean's distance from the target by its known standard error puts any sample on that universal ruler and gives the **z statistic**. Run the code below to recreate Renu's 16 bags and verify `z = 0.54`.

```r
# Draw 16 simulated coffee bags around 200 g (spread 5 g) and compute z
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

sigma_known <- 5
se_known <- sigma_known / sqrt(length(bagsA))
z <- (mean(bagsA) - 200) / se_known

round(mean(bagsA), 3)
#> [1] 200.675
round(se_known, 2)
#> [1] 1.25
round(z, 2)
#> [1] 0.54
```

=== step === widget
## What 200 mornings of 16-bag averages look like

Why is `0.54` rulers routine while `3.00` rulers is alarming? Imagine Machine A stays aimed squarely at 200 grams across 200 separate mornings, with Renu pulling 16 bags each morning. Toggle between the histogram and boxplot below, or press Run to draw the chart in R.

::widget chart-plotter {"data":[{"x":"16-bag mean","y":202.47},{"x":"16-bag mean","y":198.54},{"x":"16-bag mean","y":198.37},{"x":"16-bag mean","y":200.69},{"x":"16-bag mean","y":200.44},{"x":"16-bag mean","y":201.09},{"x":"16-bag mean","y":200.16},{"x":"16-bag mean","y":197.20},{"x":"16-bag mean","y":199.88},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":200.71},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":199.78},{"x":"16-bag mean","y":199.64},{"x":"16-bag mean","y":200.03},{"x":"16-bag mean","y":200.74},{"x":"16-bag mean","y":199.34},{"x":"16-bag mean","y":201.43},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":199.02},{"x":"16-bag mean","y":200.51},{"x":"16-bag mean","y":199.00},{"x":"16-bag mean","y":198.94},{"x":"16-bag mean","y":201.80},{"x":"16-bag mean","y":201.28},{"x":"16-bag mean","y":198.21},{"x":"16-bag mean","y":200.02},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":201.53},{"x":"16-bag mean","y":198.32},{"x":"16-bag mean","y":198.47},{"x":"16-bag mean","y":199.78},{"x":"16-bag mean","y":202.16},{"x":"16-bag mean","y":199.18},{"x":"16-bag mean","y":201.04},{"x":"16-bag mean","y":198.38},{"x":"16-bag mean","y":199.37},{"x":"16-bag mean","y":200.78},{"x":"16-bag mean","y":200.87},{"x":"16-bag mean","y":200.29},{"x":"16-bag mean","y":198.31},{"x":"16-bag mean","y":200.87},{"x":"16-bag mean","y":198.77},{"x":"16-bag mean","y":197.30},{"x":"16-bag mean","y":198.98},{"x":"16-bag mean","y":200.57},{"x":"16-bag mean","y":197.48},{"x":"16-bag mean","y":199.84},{"x":"16-bag mean","y":198.97},{"x":"16-bag mean","y":199.07},{"x":"16-bag mean","y":200.12},{"x":"16-bag mean","y":199.13},{"x":"16-bag mean","y":197.80},{"x":"16-bag mean","y":200.76},{"x":"16-bag mean","y":200.69},{"x":"16-bag mean","y":201.83},{"x":"16-bag mean","y":201.21},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":198.79},{"x":"16-bag mean","y":200.77},{"x":"16-bag mean","y":201.27},{"x":"16-bag mean","y":201.27},{"x":"16-bag mean","y":200.33},{"x":"16-bag mean","y":200.18},{"x":"16-bag mean","y":199.12},{"x":"16-bag mean","y":198.85},{"x":"16-bag mean","y":199.67},{"x":"16-bag mean","y":197.76},{"x":"16-bag mean","y":199.71},{"x":"16-bag mean","y":201.51},{"x":"16-bag mean","y":199.76},{"x":"16-bag mean","y":200.59},{"x":"16-bag mean","y":200.43},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":199.16},{"x":"16-bag mean","y":200.59},{"x":"16-bag mean","y":199.75},{"x":"16-bag mean","y":201.48},{"x":"16-bag mean","y":200.12},{"x":"16-bag mean","y":199.14},{"x":"16-bag mean","y":200.80},{"x":"16-bag mean","y":200.91},{"x":"16-bag mean","y":199.74},{"x":"16-bag mean","y":198.54},{"x":"16-bag mean","y":199.06},{"x":"16-bag mean","y":198.51},{"x":"16-bag mean","y":199.38},{"x":"16-bag mean","y":199.22},{"x":"16-bag mean","y":200.47},{"x":"16-bag mean","y":199.64},{"x":"16-bag mean","y":200.83},{"x":"16-bag mean","y":197.75},{"x":"16-bag mean","y":199.14},{"x":"16-bag mean","y":200.96},{"x":"16-bag mean","y":200.15},{"x":"16-bag mean","y":200.96},{"x":"16-bag mean","y":198.31},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":201.24},{"x":"16-bag mean","y":199.31},{"x":"16-bag mean","y":202.80},{"x":"16-bag mean","y":198.80},{"x":"16-bag mean","y":202.92},{"x":"16-bag mean","y":201.02},{"x":"16-bag mean","y":200.26},{"x":"16-bag mean","y":201.97},{"x":"16-bag mean","y":201.69},{"x":"16-bag mean","y":199.63},{"x":"16-bag mean","y":197.66},{"x":"16-bag mean","y":198.49},{"x":"16-bag mean","y":201.00},{"x":"16-bag mean","y":200.15},{"x":"16-bag mean","y":197.57},{"x":"16-bag mean","y":201.75},{"x":"16-bag mean","y":200.11},{"x":"16-bag mean","y":201.83},{"x":"16-bag mean","y":201.48},{"x":"16-bag mean","y":200.89},{"x":"16-bag mean","y":200.97},{"x":"16-bag mean","y":198.35},{"x":"16-bag mean","y":198.07},{"x":"16-bag mean","y":197.10},{"x":"16-bag mean","y":200.38},{"x":"16-bag mean","y":200.28},{"x":"16-bag mean","y":199.43},{"x":"16-bag mean","y":198.03},{"x":"16-bag mean","y":202.62},{"x":"16-bag mean","y":199.20},{"x":"16-bag mean","y":201.97},{"x":"16-bag mean","y":199.45},{"x":"16-bag mean","y":198.72},{"x":"16-bag mean","y":198.18},{"x":"16-bag mean","y":199.16},{"x":"16-bag mean","y":197.56},{"x":"16-bag mean","y":203.77},{"x":"16-bag mean","y":200.38},{"x":"16-bag mean","y":199.20},{"x":"16-bag mean","y":200.06},{"x":"16-bag mean","y":199.88},{"x":"16-bag mean","y":199.34},{"x":"16-bag mean","y":199.57},{"x":"16-bag mean","y":200.11},{"x":"16-bag mean","y":200.61},{"x":"16-bag mean","y":201.96},{"x":"16-bag mean","y":199.52},{"x":"16-bag mean","y":202.12},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":200.71},{"x":"16-bag mean","y":199.99},{"x":"16-bag mean","y":199.54},{"x":"16-bag mean","y":199.54},{"x":"16-bag mean","y":202.54},{"x":"16-bag mean","y":201.09},{"x":"16-bag mean","y":198.44},{"x":"16-bag mean","y":200.17},{"x":"16-bag mean","y":198.90},{"x":"16-bag mean","y":200.99},{"x":"16-bag mean","y":202.44},{"x":"16-bag mean","y":198.55},{"x":"16-bag mean","y":199.60},{"x":"16-bag mean","y":199.36},{"x":"16-bag mean","y":201.66},{"x":"16-bag mean","y":201.19},{"x":"16-bag mean","y":201.36},{"x":"16-bag mean","y":200.29},{"x":"16-bag mean","y":199.95},{"x":"16-bag mean","y":197.36},{"x":"16-bag mean","y":200.39},{"x":"16-bag mean","y":201.84},{"x":"16-bag mean","y":199.19},{"x":"16-bag mean","y":200.00},{"x":"16-bag mean","y":201.10},{"x":"16-bag mean","y":199.77},{"x":"16-bag mean","y":199.41},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":201.42},{"x":"16-bag mean","y":199.58},{"x":"16-bag mean","y":198.20},{"x":"16-bag mean","y":199.99},{"x":"16-bag mean","y":199.66},{"x":"16-bag mean","y":201.81},{"x":"16-bag mean","y":199.75},{"x":"16-bag mean","y":196.50},{"x":"16-bag mean","y":198.00},{"x":"16-bag mean","y":198.72},{"x":"16-bag mean","y":200.94},{"x":"16-bag mean","y":199.65},{"x":"16-bag mean","y":198.19},{"x":"16-bag mean","y":199.85},{"x":"16-bag mean","y":200.35},{"x":"16-bag mean","y":201.39},{"x":"16-bag mean","y":200.67},{"x":"16-bag mean","y":200.53},{"x":"16-bag mean","y":199.01},{"x":"16-bag mean","y":200.30},{"x":"16-bag mean","y":196.12},{"x":"16-bag mean","y":200.68},{"x":"16-bag mean","y":199.93},{"x":"16-bag mean","y":197.57},{"x":"16-bag mean","y":199.22}],"geoms":["histogram","boxplot"],"x":"batch","y":"mean_weight","code":{"histogram":"ggplot(means_df, aes(mean_weight)) +\n  geom_histogram(bins = 20)","boxplot":"ggplot(means_df, aes(batch, mean_weight)) +\n  geom_boxplot()"}}

Because extreme heavy and light fills mostly balance out inside an average, almost all 200 morning averages pile symmetrically around 200 grams (averaging `199.92` g with a spread of `1.32` g, close to our `1.25` g ruler), while misses past `202.5` or `197.5` grams require most of the 16 bags to err together and rarely happen. That symmetric bell shape is the **normal distribution**. Translated into z rulers centered at `0` with a ruler size of `1`, 95% of ordinary mornings land within roughly two rulers of the center (specifically between `-1.96` and `+1.96`), leaving `z = 0.54` right near the center.

=== step === quiz
## Check: putting the pieces together for z

Lock in the three connected ideas before dropping the assumption that Renu knows `sigma` in advance.

::fill-blank {"gate":true, "prompt":"When single bags bounce around 200 grams with known sigma, repeated 16-bag averages form a bell-shaped ___. Their batch-to-batch ruler is the ___, and dividing a batch miss by that ruler gives a ___.", "blanks":["normal distribution","standard error","z statistic"], "bank":["normal distribution","standard error","z statistic","sample variance","skewed curve"], "ok":"Spot on! Sample means cluster into a normal distribution, their spread is the standard error, and the miss measured in those rulers is a z statistic.", "no":"Check the highlighted blank: match the bell curve, the average-to-average ruler, and the ratio measured in those rulers."}
::hint The symmetric bell shape around 200 grams is the foundational distribution for sample means.
::hint Dividing sigma by sqrt(n) produces the ruler for sample means; dividing the miss by that ruler gives a z score.

=== step === concept
## Estimating spread from the sample: why df equals n - 1

Now switch to a realistic snag: suppose Renu opens a new roast and has no trusted long-run `sigma = 5` handed to her. She has to estimate how erratic the fills are straight from these same 16 bags.

To measure bag-to-bag scatter, you start by finding each bag's gap from the batch average (`bag - mean`). Because the batch average sits right at the balance point of the data, those signed gaps always sum to zero. Once `15` of the gaps are known, the `16th` bag's weight is completely forced so the total stays zero.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/why-df-n-minus-1.svg" alt="Why degrees of freedom equals n minus 1" class="lesson-diagram">

In the 4-bag picture above, fixing the average at 200 g leaves Bag 1 (`+3 g`), Bag 2 (`-2 g`), and Bag 3 (`+4 g`) free to vary, which forces Bag 4 to be `-5 g` (`195 g`). For `n = 16` bags, only `16 - 1 = 15` gaps vary independently, a count called the **degrees of freedom** (`df = 15`), and the scatter computed from them (which R's `sd()` computes by dividing by `n - 1 = 15` automatically) is the **sample standard deviation** (`s`).

Replacing known `sigma` with sample `s` turns the standard error into an estimate (`s / sqrt(n)`) and turns the z ratio into a **t statistic**. Run the code below to compute `s`, the estimated standard error, and Renu's `t_stat`.

```r
# Estimate spread from Renu's 16 bags and compute her t statistic
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

s <- sd(bagsA)
se_est <- s / sqrt(length(bagsA))
t_stat <- (mean(bagsA) - 200) / se_est
df_A <- length(bagsA) - 1

round(s, 3)
#> [1] 6.114
round(se_est, 3)
#> [1] 1.528
round(t_stat, 3)
#> [1] 0.442
df_A
#> [1] 15
```

Because this particular 16-bag batch scattered slightly wider than 5 grams (`s = 6.114`), the estimated standard error widens to `1.528` grams and `t_stat` drops from `0.54` to `0.442` on 15 degrees of freedom.

=== step === widget
## Why estimating s widens the tails into the t curve

Using `s` instead of fixed `sigma` introduces a subtle twist. Across repeated mornings, the batch average moves around AND `s` itself bounces up and down from batch to batch, because 16 bags never lock in the exact long-run spread.

Watch what happens inside the fraction `(mean - 200) / (s / sqrt(n))` when a morning happens to produce an unusually small `s`. Suppose two batches both miss 200 by `+2.5` grams: with fixed `sigma = 5`, `z = 2.5 / 1.25 = 2.0`, yet on a quiet morning where 16 bags happen to cluster tightly at `s = 2.5`, dividing by a tiny denominator (`2.5 / 4 = 0.625`) shoots the ratio out to `t = 2.5 / 0.625 = 4.0`. Because small random denominators stretch occasional ratios far outward, the curve settles slightly flatter in the center and pushes extra probability into both tails, creating the **Student t distribution**.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/z-vs-t-flow.svg" alt="Known sigma gives Normal z while estimated sample s gives Student t with heavier tails" class="lesson-diagram">

Explore the **Student t** curve below starting at `df = 15`. Drag the `df` slider toward `1` to watch the solid t curve spread out into heavy tails, then slide `df` up toward `30` to watch it climb onto the dashed standard normal curve.

::widget dist-shapes {"dist": "t", "df": 15}

=== step === quiz
## Check: estimate the 95% t cutoff at df = 15

Under a standard normal curve, 95% of ordinary z scores fall between `-1.960` and `+1.960` (leaving 2.5% in each tail, so `+1.960` sits at the 97.5th percentile). At `df = 15`, estimating `s` from 16 bags pushes extra probability into the tails and widens that upper 97.5% boundary modestly. Lock in your estimate for `qt(0.975, df = 15)`.

::slider-guess {"gate":true, "min":1.5, "max":3.5, "step":0.05, "start":2.8, "answer":2.13, "tol":0.2, "label":"Estimate the 97.5% cutoff for t with df = 15:", "ok":"Right in the zone! The exact cutoff is qt(0.975, df = 15) = 2.131, roughly 9% wider than the standard normal cutoff of 1.960.", "no":"Remember the standard normal cutoff is 1.960, so estimating s at df = 15 nudges the cutoff slightly higher without exceeding 2.5."}
::hint Compare against the standard normal benchmark of 1.960.
::hint At df = 15, the t cutoff is about 9% wider than 1.960, landing just above 2.1.

=== step === concept
## How sample size pulls Student t back to Normal

How heavy those tails stay depends directly on how many bags went into `s`. With only 6 bags (`df = 5`), `s` swings wildly from batch to batch, pushing the 97.5% cutoff all the way out to `2.571`. Once you weigh 101 bags (`df = 100`), `s` stays close to true `sigma` on nearly every draw, so dividing by `s` stops inflating the tails and the cutoff shrinks to `1.984`, barely above `1.960`.

Notice one constant across every `df`: batch averages fall below 200 grams just as often as they rise above 200 grams, so `t` stays completely symmetric around zero with matching negative and positive tails. Run the code below to compare `qt(0.975, df)` across `df = 5`, `15`, and `100` against `qnorm(0.975)`.

```r
# Compare 97.5% t cutoffs at df = 5, 15, and 100 against the standard normal
round(qt(0.975, df = c(5, 15, 100)), 3)
#> [1] 2.571 2.131 1.984
round(qnorm(0.975), 3)
#> [1] 1.96
```

=== step === quiz
## Check: sorting true properties of the t curve

Select every statement that holds true for the Student t distribution.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on! Small samples widen the tails because noisy s inflates some ratios, and that gap fades as df grows large.", "no":"Re-check each choice carefully: t stays symmetric around zero (so negative values happen just as often as positive ones), and its tails pull back toward the normal as df climbs."}
- Has heavier tails than the standard normal when n is small
- Is skewed to the right because sample spread s is always positive
- Approaches the standard normal bell curve as degrees of freedom grow large
- Can never take negative values
::hint Batch averages fall below 200 just as often as above 200, so think about the sign of the numerator (mean - 200).
::hint Remember how qt(0.975, df) moved from 2.571 down to 1.984 as df grew from 5 to 100.

=== step === quiz
## Quick check: why the t cutoff is wider

Renu weighs 16 bags, computes `s = 6.114`, and sets her 95% bounds using `qt(0.975, df = 15) = 2.131` instead of `1.960`. Why does the t interval require that extra width?

::quiz {"correct": 2, "gate": true, "retry": true}
- Because any sample smaller than 30 bags is skewed rather than symmetric around the target. ::no Not quite. Both z and t stay symmetric around zero; the extra width comes from estimating sigma with a noisy sample s, and it shrinks away as df grows.
- Because s had to be estimated from those same 16 bags, and batch-to-batch noise in s adds extra tail spread to the ratio. ::ok Exactly right. Because s varies from one batch to the next, dividing by an estimated standard error puts extra probability into the tails.
- Because the t cutoff stays noticeably wider than 1.960 even when you weigh several thousand bags. ::no Not quite. Both z and t stay symmetric around zero; the extra width comes from estimating sigma with a noisy sample s, and it shrinks away as df grows.
::hint Contrast what is known ahead of time in a z statistic against what must be estimated from the sample in a t statistic.
::hint Think back to what happened to qt(0.975, df) once df reached 100.

=== step === tryit
## Your turn: compute degrees of freedom and a t cutoff

Renu tests a smaller batch of 9 coffee bags. Fill in `df_small` and complete `qt(0.975, df = ...)` below, then run the code to check the batch t statistic and the 97.5% t cutoff.

```r
# Weigh a small batch of 9 coffee bags, compute its t statistic, and find the 97.5% cutoff
bags_small <- c(197.2, 203.1, 198.4, 206.0, 201.5, 195.8, 204.2, 199.0, 202.9)

df_small <- ____
t_small <- (mean(bags_small) - 200) / (sd(bags_small) / sqrt(length(bags_small)))
t_cutoff <- qt(0.975, df = ____)

round(t_small, 3)
round(t_cutoff, 3)
```
::check {"regex": "df_small\\s*<-\\s*(?:8(?![0-9.])|length[(]\\s*bags_small\\s*[)]\\s*-\\s*1(?![0-9.]))[\\s\\S]*qt[(]\\s*0\\.975\\s*,\\s*(?:df\\s*=\\s*)?(?:df_small|8(?![0-9.])|length[(]\\s*bags_small\\s*[)]\\s*-\\s*1(?![0-9.]))\\s*[)]", "gate": true, "ok": "Exact! With 9 bags, df_small is 8 and qt(0.975, df = 8) = 2.306, comfortably above t_small = 0.781.", "no": "Set df_small to length(bags_small) - 1 (or 8) and pass that degrees of freedom into qt(0.975, df = ...)."}
::hint Degrees of freedom for one sample mean equals n minus 1, where length(bags_small) is 9.
::hint Pass df_small (or 8) as the second argument inside qt(0.975, df = ...).
::solution
```r
# Degrees of freedom and 97.5% t cutoff for the 9-bag batch
bags_small <- c(197.2, 203.1, 198.4, 206.0, 201.5, 195.8, 204.2, 199.0, 202.9)

df_small <- length(bags_small) - 1
t_small <- (mean(bags_small) - 200) / (sd(bags_small) / sqrt(length(bags_small)))
t_cutoff <- qt(0.975, df = df_small)

round(t_small, 3)
#> [1] 0.781
round(t_cutoff, 3)
#> [1] 2.306
```

With 9 bags, `df_small` drops to 8 and the 97.5% cutoff widens to 2.306, compared with 2.131 for 16 bags and 1.960 for the standard normal. Because `t_small = 0.781` stays well inside that threshold, the small batch mean remains in line with 200 grams.

=== step === concept
::prose-only the sources are text, not a visual
## References

Four sources to explore the normal and Student t distributions further:

- [Student (1908), *The Probable Error of a Mean*, Biometrika](https://doi.org/10.2307/2331554) - the original paper deriving the t distribution for small-sample means.
- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 5](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - formal properties of sample means and the normal and t families.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6, Gallery of Distributions](https://www.itl.nist.gov/div898/handbook/eda/section3/eda36.htm) - reference formulas and shapes for standard distributions, free to read.
- [R documentation: the Student t distribution (`TDist`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html) - R Core Team reference for `dt()`, `pt()`, and `qt()`.

=== step === complete
## Two ways to score a sample mean

From Renu's 16 bags, you computed `z = 0.54` with known `sigma = 5`, then switched to `t = 0.442` on `df = 15` using sample `s = 6.114`. Estimating spread from the sample pushes mass into the tails, widening the 95% cutoff from 1.960 to 2.131.

Next, in *Chi-Squared and F Distributions*, you will keep Renu's coffee bags on the scale and shift from checking the mean to testing whether one machine's variance is too high or differs from another machine.
