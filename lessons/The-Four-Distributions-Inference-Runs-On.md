---
title: "Probability and Estimation Lesson 2: Normal and t Distributions"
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
catalog_blurb: "Measure how sample averages wobble and adjust cutoffs when spread is estimated."
description: "Learn why sample averages wobble less than single observations, how z-scores map onto the standard normal curve, and why estimating spread shifts you to Student's t distribution in R."
keywords: "normal distribution, t distribution, standard error, z-score, degrees of freedom, qnorm, qt, R"
---

=== step === cover

## Normal and t Distributions

<img src="www/lesson-scenes/The-Four-Distributions-Inference-Runs-On.svg" alt="Minimalist flat illustration of a kraft crate holding four emerald olive oil bottles, a single bottle resting on a slate balance scale, and a small glass cylinder filled with ochre oil" class="lesson-scene-img">

A bottling line fills olive oil bottles to a target of 500 mL, though individual bottles bounce a few milliliters above or below the mark.

This morning, a 4-bottle tasting crate averages 502 mL. That tiny 2 mL bump looks harmless at first glance, yet averages wobble far less than single bottles, and a brand-new filler nozzle has no past spread record to lean on.

How can you tell whether a 2 mL shift in a small crate is ordinary bounce or a real machine drift, even when the true spread is unknown?

=== step === quiz

## Quick Gut Check

On the main line, individual bottles bounce around `500` mL with a known standard deviation of `4` mL. Suppose instead of weighing single bottles, you weigh 4-bottle crates and record each crate's **average**.

Compared with single bottles, how much should those 4-bottle averages spread out around `500` mL?

::quiz {"correct":1, "gate":true, "retry":true}
- Less than 4 mL, because high and low bottles in the same crate partly cancel out ::ok Right. Averaging pulls random highs and lows toward the middle, so crate averages wobble less than single bottles.
- The same 4 mL, because each bottle inside the crate still bounces by 4 mL ::no Individual bottles still vary by 4 mL, yet averaging four of them cancels part of the up-and-down noise.
- More than 4 mL, because four bottles add four times as much chance to miss the target ::no Totals spread out more when you add bottles, but dividing by 4 shrinks the spread of the average.
::hint Imagine drawing one bottle at 496 mL and three around 504 mL. What happens when you average them?

=== step === concept

## Averages Cancel Out Noise

Look at those four bottles from the morning crate: `496, 505, 503, 504` mL. One bottle landed `4` mL low, while the other three ran `3` to `5` mL high. Their average is `502` mL, smoother than the swings inside the crate.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/sample-average-narrowing.svg" alt="Three stacked normal curves on the same 488 to 512 mL scale showing spread shrinking from 4.0 mL for single bottles to 2.0 mL for averages of 4 and 1.0 mL for averages of 16, with a 502 mL marker sitting 1 SE above 500 for n equals 4 and 2 SE above 500 for n equals 16" class="lesson-diagram">

That typical wobble of a sample average has a name: the **standard error** (SE) of the mean. When single observations have a known standard deviation `sigma` and each sample holds `n` observations, it equals `sigma / sqrt(n)` because averaging divides variance by `n`, so its square root (the standard deviation) shrinks by `sqrt(n)`.

Because `n` sits inside a square root, random noise shrinks steadily rather than all at once. You must quadruple the sample size to cut the wobble in half: `4` bottles drop `4` mL down to `2` mL, and `16` bottles drop it to `1` mL.

=== step === concept

## Turning Milliliters Into a z-Score

Think back to that `502` mL average: a `2` mL bump above the `500` mL target means one thing for a 4-bottle crate (SE = `2` mL) and quite another for a 16-bottle case (SE = `1` mL).

To compare any sample average on one common scale, subtract the target and divide by the standard error. That distance in standard-error units is the **z-score**: `(sample mean - target) / (sigma / sqrt(n))`.

Here we run the calculation in R for both the 4-bottle crate and a 16-bottle case that also averages `502` mL, keeping the main line's known `sigma = 4` mL.

```r
# Compare z-scores when sigma = 4 mL is known
bottles <- c(496, 505, 503, 504)
avg <- mean(bottles)
se_4 <- 4 / sqrt(4)
z_4 <- (avg - 500) / se_4

se_16 <- 4 / sqrt(16)
z_16 <- (502 - 500) / se_16

c(mean = avg, se_4 = se_4, z_4 = z_4, se_16 = se_16, z_16 = z_16)
#>  mean  se_4   z_4 se_16  z_16 
#>   502     2     1     1     2 
```

Same `2` mL gap, two different readings: `z = 1` is one ordinary wobble for 4 bottles, while `z = 2` is two wobbles for a 16-bottle case.

=== step === quiz

## Estimate the z-Score

A 64-bottle pallet from the same main line (`sigma = 4` mL, target `500` mL) averages `501.5` mL.

Slide to its **z-score** (how many standard errors above `500` mL it sits).

::slider-guess {"gate":true, "min":0, "max":5, "step":0.1, "start":1.5, "answer":3.0, "tol":0.2, "label":"z-score for n = 64 and mean = 501.5 mL", "unit":"SE", "ok":"Spot on. With 64 bottles, SE = 4 / sqrt(64) = 0.5 mL, so a 1.5 mL gap is 1.5 / 0.5 = 3.0 standard errors.", "no":"First find SE = 4 / sqrt(64), then divide the 1.5 mL gap (501.5 - 500) by that SE."}
::hint Start with sqrt(64) = 8, so the standard error is 4 / 8 = 0.5 mL.
::hint Now compute (501.5 - 500) / 0.5.

=== step === concept

## The Standard Normal Curve

Whether you weighed `4` bottles, `16` bottles, or the `64`-bottle pallet (`z = 3.0`), turning each average into a `z`-score puts them all on the same ruler.

When single observations follow a bell curve (or `n` is large enough for averages to settle into one) and `sigma` is known, those `z`-scores follow the **standard normal distribution**: a symmetric bell centered at `0` with standard deviation `1`.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/standard-normal-cutoffs.svg" alt="Standard normal bell curve centered at 0 with middle 95 percent shaded emerald between minus 1.960 and plus 1.960, outer 2.5 percent tails shaded ochre, and markers at z equals plus 1.0 for 4 bottles and z equals plus 2.0 for 16 bottles" class="lesson-diagram">

The middle `95%` of all `z`-scores fall between `-1.960` and `+1.960`, leaving `2.5%` in each outer tail. Look where our three samples land on that curve:

- **4-bottle crate (`502` mL, `z = +1.0`):** squarely inside typical noise.
- **16-bottle case (`502` mL, `z = +2.0`):** just past `+1.960` into the upper tail.
- **64-bottle pallet (`501.5` mL, `z = +3.0`):** far out in the tail.

=== step === concept

## Finding the 95% Cutoff in R

Where does `1.960` come from? In R, `qnorm()` stands for **quantile of the normal distribution**: you pass a probability measured from the far left of the bell curve up to a cutoff, and it returns that cutoff `z`-score.

For the middle `95%`, the remaining `100% - 95% = 5%` sits outside the band, split evenly into `2.5%` in the left tail and `2.5%` in the right tail.

Adding the left tail to the middle gives `2.5% + 95% = 97.5%` to the left of the upper cutoff. That is why we pass `0.975` instead of `0.95`.

```r
# Upper cutoff leaving 2.5% in the right tail (95% in the middle)
qnorm(0.975)
#> [1] 1.959964
```

Rounded to three decimals, that standard normal middle-95% cutoff is `1.960`.

=== step === concept

## When You Do Not Know Sigma

Now switch to a brand-new nozzle just installed on the line. No historical log exists, so you do not know its true single-bottle spread `sigma`.

All you have is a 4-bottle test draw: `c(501, 502, 502, 503)` mL. Its mean is `502` mL, the exact same `2` mL bump we saw earlier.

Without `sigma`, your only substitute is the sample's own standard deviation, `s = sd(new_bottles)`. Below, `length(new_bottles)` counts the `4` bottles, and `round(..., 3)` rounds each result to three decimal places.

```r
# New nozzle: 4 bottles that happen to cluster tightly
new_bottles <- c(501, 502, 502, 503)
s <- sd(new_bottles)
se_est <- s / sqrt(length(new_bottles))
gap_in_se <- (mean(new_bottles) - 500) / se_est

round(c(mean = mean(new_bottles), s = s, se_est = se_est, ratio = gap_in_se), 3)
#>    mean       s  se_est   ratio 
#> 502.000   0.816   0.408   4.899 
```

::prose-only concrete 4-bottle numeric example transitioning to the t distribution visual on the next slides

Look at that surprise. By pure luck, these four bottles clustered tightly together, giving `s = 0.816` mL instead of a typical `4` mL.

Even if this nozzle's true spread matched the main line's `4` mL, dividing the `2` mL gap by `se_est = 0.408` mL shoots the ratio to `4.899` instead of `1.0`.

=== step === concept

## Student's t and Heavier Tails

In small samples, `s` bounces wildly from draw to draw. When it lands far below the true spread by chance, like our 4-bottle ratio jumping to `4.899`, the standard normal `±1.960` cutoff is too narrow and flags ordinary wobble too often.

::prose-only introduces the t-statistic and heavier tails before the degrees-of-freedom example and dist-shapes widget

When you replace known `sigma` with sample `s`, you form the **t-statistic**: `(sample mean - target) / (s / sqrt(n))`.

For roughly bell-shaped measurements, that ratio follows **Student's t distribution**: a symmetric bell with **heavier tails** (taller, thicker outer ends than the standard normal) that leave extra room for extreme ratios when `s` lands small by chance.

=== step === concept

## Why Degrees of Freedom Are n - 1

Take our 4-bottle draw: `501, 502, 502, 503` mL. Its mean is `502` mL, so the four deviations from the mean are `-1, 0, 0, +1`.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/df-locked-fourth-bottle.webp" alt="Four corked olive oil bottles in a shallow kraft wooden tray across a dashed horizontal line: three emerald fills sit low, level, and level, while the fourth amber fill sits equally high with a charcoal padlock" data-caption="Once three emerald bottles set their offsets from the mean line, the locked amber bottle must balance them to zero." class="lesson-intuition-img">

Because deviations from a sample mean must always add up to `0`, once the first three (`-1, 0, 0`) are chosen, the fourth is locked to `+1` (`-1 + 0 + 0 + 1 = 0`). That leaves only `3` free choices out of `4`.

That count of free choices is called the **degrees of freedom**, written `df = n - 1` (here `4 - 1 = 3`), and it is the single knob that sets how thick Student's `t` tails are.

=== step === widget

## See What Degrees of Freedom Buy

The plot below opens on the solid **t** curve for our 4-bottle draw (`df = 3`), drawn directly over the dashed **standard normal** curve.

Watch the extra height in both outer tails and read the middle-95% cutoff (`3.182` instead of `1.960`). Drag the `df` slider toward `30` to see how a steadier sample spread `s` pulls the `t` curve right onto the normal.

::widget dist-shapes {"dist":"t","df":3}

=== step === quiz

## Fill in the Shift from z to t

Complete the rule for switching from a `z`-score to a `t`-statistic.

::fill-blank {"gate":true, "prompt":"Estimating spread from a small sample gives the t distribution ___ tails than the standard normal, with degrees of freedom equal to ___.", "blanks":["heavier", "n - 1"], "bank":["heavier", "n - 1", "lighter", "n + 1"], "ok":"Correct. Because s varies from sample to sample (sometimes landing very small), extreme ratios happen more often, giving heavier tails controlled by df = n - 1.", "no":"Think about what happened when our 4-bottle sample gave a tiny s: extreme ratios became more common, and one piece of freedom went into estimating the mean."}
::hint Did the solid t curve sit above or below the dashed normal in the far outer tails?
::hint For 4 bottles, df was 3. Which expression gives 3 when n = 4?

=== step === concept

## Comparing qnorm() and qt() in R

In R, `qnorm(0.975)` needs no degrees of freedom because the standard normal curve never changes shape. For Student's `t`, `qt(0.975, df = n - 1)` takes `df` so it can widen the cutoff when `n` is small.

Here is the middle-95% upper cutoff across four sample sizes from our bottling line, printed side by side with the standard normal cutoff.

Passing the 4-value vector `n` computes all four `qt()` cutoffs at once; `data.frame()` lines them up into a table and repeats the single `qnorm(0.975)` value down every row.

```r
# Compare middle-95% cutoffs across sample sizes
n <- c(4, 16, 31, 101)
data.frame(
  n = n,
  df = n - 1,
  t_cutoff = round(qt(0.975, df = n - 1), 3),
  z_cutoff = round(qnorm(0.975), 3)
)
#>     n  df t_cutoff z_cutoff
#> 1   4   3    3.182     1.96
#> 2  16  15    2.131     1.96
#> 3  31  30    2.042     1.96
#> 4 101 100    1.984     1.96
```

::prose-only table output directly comparing qt and qnorm cutoffs already visualized in the widget

At `n = 4` (`df = 3`), the cutoff leaps to `3.182`. Even at `n = 101` (`df = 100`), `qt()` (`1.984`) still sits slightly above `qnorm()` (`1.960`, printed as `1.96` because R drops trailing zeros), closing in steadily without ever dropping below it.

=== step === quiz

## Predict the 10-Bottle Cutoff

Suppose you draw `n = 10` bottles from the new nozzle, giving `df = 9`. (Earlier, `df = 3` gave `3.182`, `df = 15` gave `2.131`, and the normal limit is `1.960`.) Without running R, predict what this command prints.

::predict {"correct":2, "gate":true, "code":"round(qt(0.975, df = 9), 3)", "ok":"Yes. Since df = 9 sits between df = 3 (3.182) and df = 15 (2.131), its cutoff lands between them at 2.262.", "no":"Compare df = 9 against the table you just saw: df = 3 gave 3.182 and df = 15 gave 2.131."}
- 1.960
- 2.262
- 3.182
::hint Higher df pulls the cutoff closer to 1.960, while lower df pushes it farther out.
::hint Where does df = 9 sit relative to df = 3 and df = 15?

=== step === concept

## Choosing Between z and t

Before running R on the next test batch, keep the dividing line crystal clear: it hinges on whether you know `sigma` or estimate it with `s`.

| What you know | Standard error | Ratio | Distribution | Middle-95% cutoff in R |
|---|---|---|---|---|
| Known `sigma` | `sigma / sqrt(n)` | `z`-score | Standard normal | `qnorm(0.975)` |
| Estimated `s` | `s / sqrt(n)` | `t`-statistic | Student's `t` (`df = n - 1`) | `qt(0.975, df = n - 1)` |

=== step === tryit

## Measure a 5-Bottle Test Batch

You pull `5` bottles from the new nozzle (`sigma` is unknown) and measure them against the `500` mL target.

In the editor below, use `mean()`, `sd()`, `sqrt()`, `length()`, and `qt()` to compute:
1. `t_stat`: how many estimated standard errors the sample mean sits from `500`.
2. `t_cut`: the middle-95% upper cutoff for this 5-bottle sample (`df = n - 1`, where `n` is the 5-bottle sample size).

```r
# Test batch of 5 bottles from the new nozzle (target = 500 mL)
test_batch <- c(498, 500, 501, 503, 503)

# 1. Compute t_stat using mean(), sd(), sqrt(), and length()

# 2. Compute t_cut for the middle 95% using qt() with df = n - 1

```

::check {"regex":"^(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*5\\b[ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b|[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*/[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)]|[(][ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*/[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?:(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:4\\b|(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*-[ \\t]*1\\b)|[(][ \\t]*(?:4\\b|(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*-[ \\t]*1\\b)[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))|)(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*t_stat[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b[ \\t]*[)]|(?=[A-Za-z.])\\5\\b)[ \\t]*(?:/[ \\t]*(?:(?:[(][ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*/[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*[)]|(?=[A-Za-z.])\\6\\b)|(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*\\*[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)])|\\*[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*/[ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b))|sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b[ \\t]*[)]|(?=[A-Za-z.])\\5\\b)[ \\t]*/[ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b))[ \\t]*[)]|(?:(?:[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b[ \\t]*[)]|(?=[A-Za-z.])\\5\\b)[ \\t]*(?:/[ \\t]*(?:(?:[(][ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*/[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*[)]|(?=[A-Za-z.])\\6\\b)|(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)[ \\t]*\\*[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)])|\\*[ \\t]*sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*/[ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b))|sqrt[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\3\\b)[ \\t]*-[ \\t]*500\\b[ \\t]*[)]|(?=[A-Za-z.])\\5\\b)[ \\t]*/[ \\t]*(?:sd[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|(?=[A-Za-z.])\\4\\b)))[ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))(?=[\\s\\S]*(?:^|[\\r\\n;])[ \\t]*t_cut[ \\t]*(?:<-|=)(?![=])[ \\t]*qt[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.975\\b[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:(?:4\\b|(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*-[ \\t]*1\\b)|(?=[A-Za-z.])\\7\\b)|df[ \\t]*=[ \\t]*(?:(?:4\\b|(?:length[ \\t]*[(][ \\t]*test_batch[ \\t]*[)]|5\\b|(?=[A-Za-z.])\\1\\b|(?=[A-Za-z.])\\2\\b)[ \\t]*-[ \\t]*1\\b)|(?=[A-Za-z.])\\7\\b)[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.975\\b)[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:[\\r\\n;]|$))[\\s\\S]*$", "gate":true, "ok":"Nice work. You get t_stat around 1.054 and t_cut around 2.776 for df = 4, noticeably wider than the 1.960 normal cutoff.", "no":"Store both t_stat and t_cut. For t_stat, divide (mean(test_batch) - 500) by (sd(test_batch) / sqrt(length(test_batch))). For t_cut, call qt(0.975, df = n - 1)."}
::hint Define n <- length(test_batch) first so both sqrt(n) and df = n - 1 stay readable.
::hint Wrap numerator and denominator in parentheses: (mean(test_batch) - 500) / (sd(test_batch) / sqrt(n)).
::solution
```r
# Test batch of 5 bottles from the new nozzle (target = 500 mL)
test_batch <- c(498, 500, 501, 503, 503)
n <- length(test_batch)
t_stat <- (mean(test_batch) - 500) / (sd(test_batch) / sqrt(n))
t_cut <- qt(0.975, df = n - 1)
round(c(t_stat = t_stat, t_cut = t_cut), 3)
#> t_stat  t_cut 
#>  1.054  2.776 
```

=== step === quiz

## Match Each Piece to Its Job

Connect each formula or R call to what it computes on the bottling line.

::match {"gate":true, "prompt":"Match each expression on the left with its role on the right.", "pairs":[["sigma / sqrt(n)","Typical wobble of an average when sigma is known"],["s / sqrt(n)","Estimated wobble using the sample spread"],["qnorm(0.975)","Middle-95% cutoff on the standard normal (1.960)"],["qt(0.975, df = n - 1)","Wider middle-95% cutoff when spread is estimated"]], "ok":"Every piece is locked in place: known sigma goes with qnorm(), and sample spread s goes with qt() and df = n - 1.", "no":"Check whether each expression uses known sigma or estimated s, and remember which R function takes degrees of freedom."}
::hint Pair the two standard error formulas first, then the two R cutoff functions.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [R Documentation: The Normal Distribution (qnorm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html)
- [R Documentation: The Student t Distribution (qt)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html)
- [OpenIntro Statistics: Foundations for Inference and the t-distribution](https://www.openintro.org/book/os/)
- [NIST Engineering Statistics Handbook: Student's t-Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3664.htm)

=== step === complete

You can now explain why sample averages wobble less than individual observations (`sigma / sqrt(n)`), convert a gap into a `z`-score on the standard normal curve, and explain why estimating spread with `s` widens the tails into Student's `t` distribution with `df = n - 1`.

In R, you can pull exact middle-95% cutoffs with `qnorm(0.975)` and `qt(0.975, df = n - 1)`, and compute a sample's `t`-statistic from scratch.
