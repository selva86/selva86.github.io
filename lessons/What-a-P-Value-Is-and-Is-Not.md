---
title: "Confidence Intervals and P-Values Lesson 2: What P-Values Mean (and Do Not Mean)"
description: "Learn how to compute exact and simulated p-values in R and avoid the three classic misreadings: flipped questions, tiny p-values from huge samples, and nonsignificant results treated as zero effect."
catalog_blurb: "Compute exact p-values and spot the three classic misinterpretations."
post_type: "LESSON"
curriculum_id: "4.30.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "2"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-Confidence-Interval-Promises.html"
course_next: "Inference-by-Simulation-Instead-of-Formula.html"
target_minutes: "7"
---

=== step === cover
## What P-Values Mean (and Do Not Mean)

<img src="www/lesson-scenes/What-a-P-Value-Is-and-Is-Not.svg" alt="An emerald olive-oil bottle beside two porcelain tasting cups filled with golden oil on a kraft tray, an olive sprig, and a brass coin" class="lesson-scene-img">

Your kitchen buys a $14 pantry olive oil, and a supplier pitches a $38 estate bottle, insisting every cook can taste the difference. Before signing a year-long order, you pour two unlabeled cups for 12 cooks and ask each to pick the estate oil. Ten out of 12 pick right.

Before you nearly triple the oil budget, two practical questions decide what happens next:

- Could 10 out of 12 easily happen by pure guessing?
- When someone computes a p-value from that test, what does the number actually tell you?

=== step === concept
## Pretend the Two Oils Taste Identical

Start with a skeptic's baseline: suppose both bottles taste exactly the same. Then every cook is just flipping a fair coin, with a 50% per-cook guessing chance. Statisticians call that baseline the **null hypothesis**.

Picture 12 cooks guessing blindly:

- **6 out of 12** is dead center, the single most common score (22.6% of guessing panels).
- **10 out of 12** is what your kitchen just saw.
- **11 or 12 out of 12** are even more lopsided streaks of luck.

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/null-tail-bars.svg" alt="Exact binomial bar chart for 12 blind two-cup tastings under 50 percent guessing, highlighting the upper tail of 10, 11, and 12 right picks (79 of 4,096 outcomes, or 1.9 percent) and the mirror lower tail of 0, 1, and 2 right picks." class="lesson-diagram">

With 2 choices per cook across 12 cooks, there are 2^12 = 4,096 equally likely right/wrong sequences. Of those, 79 land in the upper tail (the rare high-end bars, 10 or higher), or 1.93% (rounded to 1.9%).

If you also care about surprises in the other direction, where cooks prefer the cheaper oil, adding the mirror tail (`0`, `1`, `2`) gives 158 of 4,096 outcomes (3.86%, or 3.9% rounded).

=== step === widget
## Run 1,000 Guessing Panels Yourself

To see that 1.9% upper tail emerge by luck, click **Run 1,000** once or twice. Each panel has 12 cooks guessing at 50%, and the amber bars mark panels in the upper tail (10 or more right picks).

::widget luck-simulator {"trials":12, "p":0.5, "observed":10, "unit":"right picks", "seed":42}

Watch the amber fraction settle near 1.9%. That share is a **p-value**: assuming the null hypothesis is true, how often pure chance produces a result at least as extreme as yours.

Checking only the high end makes it **one-sided**; a few steps ahead, we add the mirror tail in R for a two-sided p-value.

=== step === concept
## Simulate the P-Value in R

Run the same 12-cook guessing test 10,000 times in R with `rbinom()` (random binomial, for yes/no coin flips). It takes panels (`10000`), cooks (`size = 12`), and guessing chance (`prob = 0.5`), returning 10,000 right-pick counts.

Calling `set.seed(42)` first locks in the same random draws every time (42 is an arbitrary starting number).

```r
# Simulate 10,000 blind guessing panels of 12 cooks
set.seed(42)
sim_hits <- rbinom(10000, size = 12, prob = 0.5)
sum(sim_hits >= 10)
#> [1] 191
mean(sim_hits >= 10)
#> [1] 0.0191
```

In R, `TRUE` counts as `1` and `FALSE` as `0`, so `sum()` counts the `191` panels scoring 10 or more and `mean()` averages those `1`s and `0`s into `0.0191`, right next to the exact 1.9%.

=== step === quiz
## Predict a Stricter Score

Suppose 11 out of 12 cooks had picked the estate oil instead of 10. Before running the code, predict how the simulated tail share changes.

::predict {"correct":3, "gate":true, "code":"mean(rbinom(10000, size = 12, prob = 0.5) >= 11)", "ok":"Right. Requiring 11 or 12 right picks leaves a much smaller slice of the guessing tail: the exact chance is 13 / 4,096 = 0.0032 (about 0.3%).", "no":"Moving the cutoff from 10 to 11 drops the tall 10 bar out of the tail, leaving only 11 and 12 right picks."}
- It jumps higher than 0.019 because 11 is harder to reach
- It stays near 0.019 because the panel still has 12 cooks
- It drops sharply below 0.019 (near 0.003)
::hint A p-value counts how often pure guessing hits at least that score. Is guessing 11+ out of 12 rarer or more common than guessing 10+?

=== step === concept
## Exact One-Sided P-Value With pbinom()

Simulation builds intuition, and `pbinom()` gives the exact binomial tail in one call. Setting `lower.tail = FALSE` adds up the chance strictly above your first input (`q`, the cutoff): "10 or more" passes `9`, because passing `10` counts only `11` and `12`.

```r
# Exact one-sided p-value for 10 or more right picks out of 12
one_sided <- pbinom(9, size = 12, prob = 0.5, lower.tail = FALSE)
one_sided
#> [1] 0.01928711
```

That output (`one_sided`) rounds to `0.0193`, matching the exact `1.93%` upper tail. By default, `lower.tail = TRUE` gives the lower tail (`q` or fewer), so `1 - pbinom(9, size = 12, prob = 0.5)` produces the same upper tail.

=== step === tryit
## Try It: Check a Second Kitchen Batch

A sister restaurant repeats the blind two-cup test with **16 cooks**, and **13** pick the estate oil right. Use `pbinom()` to compute the exact **one-sided** p-value (the chance that pure 50% guessing gets 13 or more right picks).

```r
# Compute the exact one-sided p-value for 13 or more out of 16
n_cooks <- 16
right_picks <- 13

```

::check {"regex":"^(?![\\s\\S]*#>)(?:[ \\t]*(?:(?:n_cooks[ \\t]*(?:<-|=)[ \\t]*16|right_picks[ \\t]*(?:<-|=)[ \\t]*13)[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n)*(?:[ \\t]*(?:(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])|round\\s*[(]\\s*(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)\\s*[)]|print\\s*[(]\\s*(?:(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])|round\\s*[(]\\s*(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)\\s*[)])\\s*[)])[ \\t]*(?:#[^\\r\\n]*)?|[ \\t]*([A-Za-z._][A-Za-z0-9._]*)[ \\t]*(?:<-|=)[ \\t]*(?:(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])|round\\s*[(]\\s*(?:pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]|1[ \\t]*-[ \\t]*pbinom\\s*[(]\\s*(?:q\\s*=\\s*)?(?:12|(?:right_picks|13)[ \\t]*-[ \\t]*1)\\s*,\\s*(?:size\\s*=\\s*)?(?:16|n_cooks)\\s*,\\s*(?:(?:prob|p)\\s*=\\s*)?(?:0?\\.50*|1[ \\t]*/[ \\t]*2)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)\\s*[)])[ \\t]*(?:#[^\\r\\n]*)?(?:\\r?\\n(?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*(?:\\1|round\\s*[(]\\s*\\1\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)\\s*[)]|print\\s*[(]\\s*(?:\\1|round\\s*[(]\\s*\\1\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)\\s*[)])\\s*[)])[ \\t]*(?:#[^\\r\\n]*)?)?)(?:\\r?\\n[ \\t]*(?:#[^\\r\\n]*)?)*$","gate":true,"ok":"Spot on. Passing 12 with lower.tail = FALSE gives 0.0106 (about 1.1%), the exact chance of 13 to 16 right picks by guessing alone.","no":"Use pbinom() for the upper tail starting at 13 right picks. Remember that lower.tail = FALSE counts strictly above your first argument, so pass 12 (or right_picks - 1), size = 16, prob = 0.5, and leave out any 2 * multiplier or console output."}
::hint With `lower.tail = FALSE`, `pbinom(q, size, prob, lower.tail = FALSE)` returns the probability of strictly more than `q` right picks.
::hint Try `pbinom(right_picks - 1, size = n_cooks, prob = 0.5, lower.tail = FALSE)` (or subtract the lower tail from `1`).
::solution
```r
# Exact one-sided p-value for 13 or more right picks out of 16
n_cooks <- 16
right_picks <- 13
pbinom(right_picks - 1, size = n_cooks, prob = 0.5, lower.tail = FALSE)
#> [1] 0.01063538
```

=== step === concept
## Two-Sided P-Values With binom.test()

Back on our 12-cook panel (10 right), 50/50 guessing is symmetric, so doubling the one-sided `pbinom()` tail matches a two-sided `binom.test()` call.

```r
# Compare doubled one-sided pbinom() against two-sided binom.test()
one_sided <- pbinom(9, size = 12, prob = 0.5, lower.tail = FALSE)
2 * one_sided
#> [1] 0.03857422
binom.test(10, 12, p = 0.5)$p.value
#> [1] 0.03857422
```

`binom.test(10, 12, p = 0.5)` names the guessing chance `p` (instead of `prob`), takes the observed `10` out of `12`, and returns a bundle of named results. `$p.value` pulls the two-sided `0.0386`, matching `2 * one_sided` across `10 to 12` and `0 to 2`.

Report a two-sided p-value by default whenever a surprise in either direction would matter (for example, if cooks consistently hated the estate oil and picked the pantry cup instead).

=== step === concept
## Trap 1: Flipping the Question Backward

::prose-only sets up the reversed-question analogy before the 1,000-kit flow diagram next

Now that you can compute a p-value, here is where smart people trip up. A second-grader is almost certainly under age 10, yet someone under age 10 is usually *not* a second-grader. Flipping "given A, how likely is B?" into "given B, how likely is A?" changes the answer completely.

A p-value answers **P(data | null)** (read `|` as "given"): *assuming the oils are identical*, how likely is 10 or more right out of 12 in a one-sided test? It does **not** answer **P(null | data)**: *after seeing 10 right out of 12*, how likely is it that the oils are identical?

=== step === concept
## Why the Flip Matters in 1,000 Kits

To keep the count simple, picture 1,000 blind 12-cook test kits where most supplier pitches are look-alikes, judged with the one-sided "10 or more right" rule:

- **900 identical-oil pairs:** pure guessing scores 10 or higher about 1.9% of the time (about 17 of those 900 kits).
- **100 truly different pairs:** suppose each cook picks the right cup 90% of the time (from `pbinom(9, size = 12, prob = 0.9, lower.tail = FALSE)`, about 88.9%, so roughly 89 of those 100 kits score 10 or higher).

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/flipped-question-kits.svg" alt="Natural-frequency flow for 1,000 blind test kits: 900 identical-oil pairs produce about 17 false alarms at 10 or more right, and 100 genuinely different-oil pairs (illustrative assumption: cooks pick right 90 percent of tries) produce about 89 real detections at 10 or more right, so 17 of 106 winning kits (16 percent) are still identical oil." class="lesson-diagram">

Of the 106 kits that score 10 or higher (`17 + 89`), roughly 17 (16%) are still identical oil. That is over eight times larger than the 1.9% one-sided p-value for 10 out of 12, because the p-value never knew how many identical look-alikes entered the room.

=== step === quiz
## Spot the Reversed Claim

Your kitchen manager reads the one-sided result (`p-value = 0.019` for 10 out of 12) and drafts four lines for a supplier memo. Which single sentence is actually correct?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A p-value always starts by assuming the null is true (identical oils) and asks how surprising the observed score or higher would be under guessing alone.", "no":"Watch the direction of the assumption. A p-value cannot give the probability that the oils are identical or different, nor the fraction of individual cooks who guessed."}
- There is only a 1.9% chance that the two oils taste identical.
- If both oils tasted identical, 10 or more right picks out of 12 would happen about 1.9% of the time.
- There is a 98.1% chance that the estate oil genuinely tastes different.
- Exactly 1.9% of the 12 cooks were guessing blindly.
::hint Ask which sentence begins by *assuming* the null hypothesis is true, rather than judging how likely the null is afterward.

=== step === concept
## Trap 2: Tiny P-Values From Tiny Gaps

A huge sample size can make a trivial difference look dramatic. Imagine a regional food fair tests two oils on **10,000 tasters**, and **5,150** pick the pricier bottle (`51.5%`, just 1.5 percentage points above 50%).

```r
# Large-sample proportion test for 5,150 right out of 10,000
fair_test <- prop.test(5150, 10000, p = 0.5)
fair_test$p.value
#> [1] 0.002789774
round(fair_test$conf.int, 3)
#> [1] 0.505 0.525
#> attr(,"conf.level")
#> [1] 0.95
```

Here `prop.test()` runs a fast large-sample proportion test and stores a bundle of results in `fair_test`; `$p.value` pulls the tiny two-sided `p-value = 0.0028` (`0.003` rounded).

Meanwhile, `round(fair_test$conf.int, 3)` rounds the 95% confidence interval (`conf.level` `0.95`) to three decimals: `0.505` to `0.525` (`50.5%` to `52.5%`).

A crowd picking the pricier bottle `50.5%` to `52.5%` of the time barely differs from a coin flip. A tiny p-value shows the data clash with pure `50/50`, never that the gap is worth paying nearly triple ($38 vs. $14) for.

=== step === concept
## Why Huge Samples Shrink the Guessing Wobble

Why did a tiny `1.5`-point gap (`51.5%` vs. `50%`) look so extreme across `10,000` tasters? Below, we simulate `10,000` pure `50/50` fairs (the first input to `rbinom()`) and divide each count by tasters per fair (`size`, or `n`) to get shares.

Then `sd()` measures the standard deviation (typical spread) of those simulated shares. Here, that spread is the **standard error**:

```r
# Typical 50/50 guessing wobble (standard error) at n = 100 vs. n = 10,000
set.seed(42)
se_100   <- sd(rbinom(10000, size = 100,   prob = 0.5) / 100)
se_10000 <- sd(rbinom(10000, size = 10000, prob = 0.5) / 10000)
round(c(se_100, se_10000), 3)
#> [1] 0.049 0.005
```

With `100` tasters, pure guessing wobbles by about `5` percentage points (`0.049`), so `51.5%` blends right in. With `10,000` tasters, random flips cancel out more closely, shrinking the wobble tenfold to `0.5` percentage points (`0.005`), placing `51.5%` three standard errors (`1.5 / 0.5 = 3`) above `50%`.

=== step === widget
## Slide the Cutoff on the Null Curve

At `10,000` tasters, thousands of tiny guessing bars blend into a smooth bell curve measured in standard errors away from `50%` (a **z-score**, with `z = 0` at `50%`). Many teams flag any p-value below `0.05` (5%) as a reason to reject the null.

The slider starts at our food-fair `z = 3.00` (two-sided `p-value = 0.003`, matching `0.0028` rounded):

::widget null-distribution {"tails":2, "max":4, "start":3.0, "label":"observed z"}

Drag the slider to `2.00` (`p-value = 0.046`), then one notch left to `1.95` (`p-value = 0.051`). Below `0.05` the readout switches to "reject H0" (reject the null); at `0.05` or above it reads "fail to reject H0."

The label flips, yet the orange tail barely budged: `0.05` is a human convention on a smooth curve, not a cliff separating real effects from zero.

=== step === concept
## Trap 3: Large P-Values Do Not Prove Zero

Now flip the sample size back down. Suppose your 12 cooks tasted a different bottle, and **9 out of 12** (`75%`) picked right.

```r
# Small-sample p-values and 95% confidence interval for 9 out of 12
pbinom(8, size = 12, prob = 0.5, lower.tail = FALSE)
#> [1] 0.07299805
panel_test <- binom.test(9, 12, p = 0.5)
panel_test$p.value
#> [1] 0.1459961
round(panel_test$conf.int, 3)
#> [1] 0.428 0.945
#> attr(,"conf.level")
#> [1] 0.95
```

Neither the one-sided (`0.073`) nor the two-sided (`0.146`) p-value falls below `0.05`. Does that prove the two oils taste the same? Look at the two trials side by side:

| Trial | Right picks | Observed % | Two-sided p-value | 95% interval | What it actually says |
|---|---|---|---|---|---|
| Food fair (`n = 10,000`) | 5,150 | 51.5% | 0.003 | 50.5% to 52.5% | Pinpoints a tiny gap |
| Kitchen panel (`n = 12`) | 9 | 75.0% | 0.146 | 42.8% to 94.5% | Too few cooks to tell |

An interval from `42.8%` to `94.5%` fits pure guessing *and* fits a huge difference where nearly everyone tastes the oil. A large p-value simply means the data do not rule out the null; it is not evidence that the effect is zero.

=== step === quiz
## Match Each Memo to Its Trap

Pair each shaky takeaway from a blind taste test with the exact p-value trap behind it.

::match {"gate":true, "prompt":"Match each claim on the left to the misreading on the right:", "pairs":[["Only a 1.9% chance both oils taste identical.", "Confuses P(data | null) with P(null | data)"],["p-value = 0.003, so switching oils transforms the dish.", "Mistakes a small p-value for a big effect"],["p-value = 0.146 proves both oils taste the same.", "Treats a p-value above 0.05 as proof of zero effect"]], "ok":"Clean sweep. Spotting those three habits protects you from overreacting to noisy claims and dismissing undersized tests.", "no":"Look at what each claim tries to conclude: the odds of the null itself, the real-world size of the gap, or proof of zero difference."}
::hint Match the claim about "chance both oils taste identical" to the reversed "given" question.

=== step === quiz
## Check a Fresh Bakery Trial

A bakery runs a blind salt-level tasting with **4,000** shoppers. Exactly **2,080** (`52%`) prefer the lower-salt loaf (`two-sided p-value = 0.012`, 95% confidence interval: `50.4% to 53.6%`). Select the **two** conclusions that hold up.

::multi-select {"correct":[1,3], "gate":true, "ok":"Well judged. You kept the assumption pointed in the right direction (given 50/50 guessing) and read the actual effect size from the interval instead of the p-value.", "no":"Exactly two statements are valid: one gives the true meaning of p-value = 0.012 under the 50/50 null, and the other reads the practical size from the 50.4% to 53.6% interval."}
- If shoppers had no preference, seeing 52% or farther from 50% would happen about 1.2% of the time.
- There is a 98.8% chance that shoppers genuinely prefer the lower-salt loaf.
- The preference gap is small (roughly 0.4 to 3.6 percentage points above guessing), even though the p-value is tiny.
- Because p-value = 0.012 is far below 0.05, shoppers strongly prefer the lower-salt loaf.
::hint A valid reading of a p-value starts with "If shoppers had no preference..." and leaves effect size to the observed percentage and confidence interval.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Wasserstein and Lazar (2016), The ASA's Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108)
- [Greenland et al. (2016), Statistical tests, P values, confidence intervals, and power: a guide to misinterpretations](https://doi.org/10.1007/s10654-016-0149-3)
- [R Documentation: The Binomial Distribution (pbinom, rbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R Documentation: Exact Binomial Test (binom.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html)
- [R Documentation: Test of Equal or Given Proportions (prop.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html)

=== step === complete
## You Can Read a P-Value Straight

You can now simulate a null model in R, compute exact one- and two-sided binomial p-values with `pbinom()` and `binom.test()`, and judge large-sample tests with `prop.test()` alongside a confidence interval.

Just as important, you know how to stop three costly misreadings cold: flipping `P(data | null)` into `P(null | data)`, mistaking a small p-value from a huge sample for a meaningful gap, and treating a p-value above `0.05` as proof of zero effect.
