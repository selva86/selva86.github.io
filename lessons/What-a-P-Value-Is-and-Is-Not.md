---
title: "Confidence Intervals and P-Values Lesson 2: What P-Values Mean (and Do Not Mean)"
description: "Compute exact and simulated p-values in R and avoid the three classic misreadings: confusing conditional probabilities, effect size, and non-significance."
keywords: "p-value, null hypothesis, pbinom, rbinom, prop.test, binom.test, statistical significance, effect size, R statistics"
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
target_minutes: "6"
catalog_blurb: "Read p-values accurately, compute them in R, and avoid three classic misreadings."
---

=== step === cover

## What P-Values Mean (and Do Not Mean)

<img src="www/lesson-scenes/What-a-P-Value-Is-and-Is-Not.svg" alt="Flat vector illustration of a ticket checkout card, a tail-shaded distribution card, and two brass coins" class="lesson-scene-img">

A ticket-booking site redesigned its checkout page. In a blind pilot, **15 out of 20** returning buyers picked the new layout over the old one (75%), with page order randomized so neither side got a head start.

Before spending two weeks rebuilding checkout, the team has two practical questions:

- Could 15 out of 20 happen by dumb luck alone if both layouts were equally good?
- If an analyst reports `p-value = 0.04`, what does that number actually promise?

Start by watching pure chance run on the exact same 20-buyer pilot.

=== step === widget

## First, Watch Pure Chance Run

Suppose the new layout is no better than the old one. Every buyer's pick is a fair coin flip: a 50% chance (`p = 0.5`) of choosing the new page.

Here `p = 0.5` is the coin-flip chance, distinct from the p-value we compute from it. Statisticians call that "no real difference" setup the **null model** (or **null hypothesis**, written **H0**).

Press **Run 1,000** below to simulate 1,000 rounds of 20 fair coin flips. The amber bars highlight counts of **15 or more** picks for the new layout.

::widget luck-simulator {"trials":20,"p":0.5,"observed":15,"unit":"picks for the new layout","seed":17}

Notice how rare those amber bars are: in 1,000 fair-coin rounds, luck reaches 15 or more only 21 times (2.1%).

=== step === concept

## Simulate 10,000 Null Rounds in R

Clicking the simulator shows the idea in action. In R, `rbinom()` (binomial, for yes/no counts) runs 10,000 fair 20-buyer pilots under H0 (`prob = 0.5`), returning one count (0 to 20) per simulated pilot.

```r
# Simulate 10,000 fair 20-buyer pilots under H0
set.seed(42)
sims <- rbinom(10000, size = 20, prob = 0.5)
mean(sims >= 15)
#> [1] 0.0203
```

Here `set.seed(42)` makes the random draws repeatable. Calling `mean(sims >= 15)` works because R treats `TRUE` as 1 and `FALSE` as 0, giving the share hitting 15 or more.

Those extreme counts of **15 to 20** form the **upper tail**. The simulation hits it **0.0203** of the time (about 2.0%), a single-end share called a **one-sided p-value**.

=== step === concept

## Check the Exact Upper Tail with pbinom()

Simulation gives **0.0203**; `pbinom()` computes the exact probability for those counts directly.

```r
# Exact upper-tail probability for 15 to 20 picks under H0
pbinom(14, size = 20, prob = 0.5, lower.tail = FALSE)
#> [1] 0.02069473
```

Watch the **14** vs **15** rule. With `lower.tail = FALSE`, R adds only counts **strictly greater than** the first argument (`q`), so passing 14 sums 15 through 20.

The exact one-sided p-value is **0.0207** (about 2.1%). That is roughly half the opening `0.04` p-value because it checks only the high end; next we add the low end too.

=== step === concept

## One Tail vs Both Tails

Before the pilot ran, 15 or more of 20 picking the *old* layout (**5 or fewer** new picks) would surprise the team too. The chart shows every H0 count.

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/binomial-tails.svg" alt="Exact binomial bar chart for 20 fair coin flips with lower tail 0 to 5 and upper tail 15 to 20 each shaded at 2.07 percent" class="lesson-diagram">

Counting both ends gives a **two-sided p-value** (15 to 20 plus mirror 0 to 5). Checking only one end gives a **one-sided** p-value.

Because fair coin flips are symmetric around 10, doubling the upper tail gives both tails (and standard R tests default to two-sided):

```r
# Double the upper tail for the exact two-sided p-value
2 * pbinom(14, size = 20, prob = 0.5, lower.tail = FALSE)
#> [1] 0.04138947
```

That gives **0.0414** (4.1%), matching the opening `0.04` p-value.

=== step === concept

## Get the Same Exact P-Value with binom.test()

For an exact check, `binom.test()` gives the same two-sided p-value in one call:

```r
# Exact two-sided p-value for 15 of 20 picks against p = 0.5
binom.test(15, 20, p = 0.5)$p.value
#> [1] 0.04138947
```

It prints the same exact **0.0414** two-sided p-value (rounded from `0.04138947`).

Two quick details explain that line:

- **Actual count, not cutoff:** `binom.test()` takes your observed **15** picks directly, not `pbinom()`'s strictly-greater cutoff of **14**.
- **Extracting the p-value:** adding `$p.value` pulls just the p-value from the full test output.

=== step === quiz

## Check the Boundary in R

Suppose you change the first argument of `pbinom()` from `14` to `15`. Which probability does this call return?

::predict {"correct":2, "gate":true, "code":"pbinom(15, size = 20, prob = 0.5, lower.tail = FALSE)", "ok":"Right. With lower.tail = FALSE, R adds up only counts strictly above 15 (16 through 20), which shrinks the tail to 0.0059.", "no":"Careful with the cutoff. With lower.tail = FALSE, pbinom(q, ...) excludes q itself and sums strictly greater counts."}
- 0.0207 (the chance of 15 or more picks)
- 0.0059 (the chance of 16 or more picks)
- 0.0414 (both tails combined: 0 to 5 and 15 to 20)
::hint `lower.tail = FALSE` returns the probability of strictly more than the first number you pass.
::hint Counts strictly greater than 15 start at 16, so 15 itself is left out.

=== step === concept

## What a P-Value Actually Measures

You just simulated, plotted, and computed a p-value. Now give it one exact sentence:

[KEY INSIGHT]
A **p-value** is the probability of seeing a result at least as extreme as yours **assuming the null hypothesis is true**.

Pay attention to which side of "assuming" each piece sits on:

- **Assumed true:** H0 (both checkout layouts are tied, `p = 0.5`).
- **Measured:** how often chance alone produces 15 or more, or 5 or fewer, picks (**0.0414**, written `P(data this extreme | H0 is true)`; the bar `|` means "given" or "assuming").

It is a surprise score *under the null model*. It never asks how likely H0 itself is to be true.

=== step === quiz

## Put the Definition Together

::fill-blank {"gate":true, "prompt":"Assuming the ___ holds, a p-value is the chance of seeing a result ___ extreme as ours, purely by ___.", "blanks":["null hypothesis","at least as","chance"], "bank":["null hypothesis","at least as","chance","better layout","strictly less","real lift"], "ok":"Exact. You fix the null hypothesis first, then measure how often chance alone produces data at least as extreme as what you observed.", "no":"Check the direction of the assumption and the tail. Start by assuming no real difference, then count results at least as far out purely from randomness."}
::hint The first blank is the no-difference model you pretend is true before measuring surprise.
::hint The second blank covers your observed outcome plus every outcome even farther in the tail.

=== step === concept

## Trap 1: Flipping the Question Backward

Knowing that exact definition protects you from three classic p-value traps: flipping the question backward, confusing small p-values with big effects, and treating large p-values as proof of zero.

The first mistake reverses the "assuming" arrow: reading `P(data | H0)` as if it meant `P(H0 | data)`.

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/conditional-flip.svg" alt="Two-column comparison showing P(A given B) differs from P(B given A) for both basketball height and the checkout p-value" class="lesson-diagram">

That flip breaks in everyday life too. Nearly every pro basketball player is taller than 6 ft 4 in, yet almost no one taller than 6 ft 4 in plays pro basketball.

For the checkout pilot, saying "`p-value = 0.041` means a 4.1% chance the two layouts are tied" commits that exact flip.

A p-value alone cannot give the probability H0 is true, because it ignores how plausible the redesign was beforehand, like a wild guess vs a proven tweak.

=== step === quiz

## Spot the Backward Reading

After reviewing the checkout pilot, a colleague writes in Slack: "Our pilot returned `p-value = 0.041`. That means there is only a 4.1% chance the two layouts are actually tied."

How should you respond?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The 4.1% tail probability is computed assuming the layouts are tied, not the probability that they are tied.", "no":"Keep the assuming arrow pointing the right way. The 0.041 value assumes H0 is true and measures how often chance alone yields a split at least as lopsided as 15 of 20 (or 5 of 20)."}
- Agree: 4.1% is the probability that the null model is true.
- Disagree: 4.1% is how often tied layouts yield a result at least this lopsided.
- Disagree: 4.1% is the share of buyers who prefer the old checkout layout.
::hint Check which statement is assumed to be true before computing the 4.1% probability.

=== step === concept

## Trap 2: Tiny P-Value, Tiny Effect

Even when you keep the assuming arrow straight, a second trap waits whenever a sample gets huge.

Suppose the site later tests the checkout redesign on **100,000** buyers, and **50,500** pick the new layout. That is **50.5%** vs **50.0%**, just half a percentage point above a tie.

With sample size `n = 100,000`, analysts usually switch to `prop.test()`: its fast bell-curve approximation closely matches exact counting for large A/B tests.

```r
# Run a large-sample two-sided proportion test against p = 0.5
prop.test(50500, 100000, p = 0.5, correct = FALSE)
#>
#> 	1-sample proportions test without continuity correction
#>
#> data:  50500 out of 1e+05, null probability 0.5
#> X-squared = 10, df = 1, p-value = 0.001565
#> alternative hypothesis: true p is not equal to 0.5
#> 95 percent confidence interval:
#>  0.5019010 0.5080986
#> sample estimates:
#>     p
#> 0.505
```

The p-value is **0.0016** (rounded from `0.001565`), which looks strongly surprising under a 50/50 tie.

Yet the 95% confidence interval (CI) runs from **50.2% to 50.8%**, pinning the real checkout gain to under one percentage point.

Passing `correct = FALSE` skips a tiny-sample adjustment unnecessary at this size (ignore `X-squared` and `df = 1` here).

=== step === concept

## Smaller Effect, Smaller P-Value

Look at the contrast between the two tests:

- **Pilot** (`n = 20`): 75.0% (+25.0 points above 50%), `p-value = 0.0414`.
- **Big test** (`n = 100,000`): 50.5% (+0.5 points above 50%), `p-value = 0.0016`.

An effect **50 times smaller** produced a p-value **26 times smaller**. A huge sample turns even a tiny, barely noticeable edge into a tiny p-value.

Always read the **estimate and confidence interval** (here, 50.2% to 50.8%) before calling a win worth shipping.

=== step === concept

## The 0.05 Rule of Thumb

Before Trap 3, see how analysts turn any p-value into a yes/no decision using the conventional **0.05 cutoff**.

When `p-value < 0.05`, analysts say **reject H0** and call the gap statistically significant. When `p-value >= 0.05`, they say **fail to reject H0** (not enough evidence against a tie).

In the two tests you just saw, `0.0414` and `0.0016` both fall below `0.05`, triggering **reject H0** even though one is a 25-point jump and the other is half a point.

Nothing magical changes at `0.05`, either: a result with `p-value = 0.046` and one with `p-value = 0.051` carry almost identical evidence against a tie, even though only the first crosses the threshold.

=== step === concept

## Trap 3: Big P-Value Is Not Proof of Zero

Now for Trap 3, the flip side of a huge sample: a small pilot with a big p-value.

The same ticket site tests a **saved-card button** in a small pilot of **20** buyers, and **13** prefer it (**65%**).

```r
# Exact two-sided test and 95 percent CI for the small saved-card pilot
binom.test(13, 20, p = 0.5)
#>
#> 	Exact binomial test
#>
#> data:  13 and 20
#> number of successes = 13, number of trials = 20, p-value = 0.2632
#> alternative hypothesis: true probability of success is not equal to 0.5
#> 95 percent confidence interval:
#>  0.4078115 0.8460908
#> sample estimates:
#> probability of success
#>                   0.65
```

A teammate scans `p-value = 0.263` and announces: "Over 0.05, so the button has zero effect. Scrap it."

Check the 95% confidence interval instead: **40.8% to 84.6%**. That small pilot is consistent with a **9-point drop**, **no difference at all**, *or* a **nearly 35-point win**.

A large p-value (`fail to reject H0`) means the data are too noisy to rule out zero, not that zero is proven.

=== step === quiz

## Read Two Real Results Honestly

Compare these two outputs from the same ticket site:

- **Test X** (`n = 100,000`): 50.5% prefer the new checkout, 95% CI [50.2%, 50.8%], `p-value = 0.0016`
- **Test Y** (`n = 20`): 65.0% prefer the saved-card button, 95% CI [40.8%, 84.6%], `p-value = 0.263`

::multi-select {"correct":[2,4], "gate":true, "ok":"Spot on. Test X pins down a real but tiny edge, while Test Y leaves the true preference wide open across both losses and big gains.", "no":"Look at each 95 percent confidence interval, not just whether the p-value is below 0.05. Test X rules out 50 percent with a narrow band around 50.5 percent; Test Y spans from 40.8 to 84.6 percent."}
- Test X proves the new checkout produces a large, must-ship business lift.
- Test X rules out an exact 50/50 tie, though the likely lift is under 1 percentage point.
- Test Y proves the saved-card button has zero real effect.
- Test Y is too small to rule out either a modest drop or a big improvement.
::hint For Test X, ask whether a 0.2 to 0.8 percentage-point edge is automatically "large."
::hint For Test Y, check whether 84.6% is still inside the plausible range.

=== step === tryit

## Your Turn: Compute an Exact P-Value

Next, the team tests a **one-tap seat-map zoom** with **16** ticket buyers, and **13** prefer the new zoom.

As a quick upper-tail check, compute the **exact one-sided p-value** for seeing **13 or more** picks out of 16 under a fair 50/50 null model using `pbinom()` with `lower.tail = FALSE`. Store the result in `p_zoom` and print it.

```r
# Compute the exact one-sided p-value for 13 or more out of 16 (p = 0.5)
p_zoom <- 
p_zoom
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|[\\r\\n])> )(?:[ \\t]*(?:#[^\\n]*)?\\r?\\n)*[ \\t]*p_zoom[ \\t]*(?:<-|=)[ \\t]*(?:pbinom\\s*[(](?:\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*)?16\\s*,\\s*(?:prob\\s*=\\s*)?(?:0?\\.50*|1\\s*/\\s*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*|(?=(?:[^(),]*,){0,3}\\s*q\\s*=\\s*(?:12|13\\s*-\\s*1)\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*size\\s*=\\s*16\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*[,)])\\s*(?:(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:FALSE|F)))\\s*,\\s*){3}(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:FALSE|F)))\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,(?=(?:[^(),]*,){0,2}\\s*size\\s*=\\s*16\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*[,)])\\s*(?:(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:FALSE|F))\\s*,\\s*){2}(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:FALSE|F))\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*)?16\\s*,\\s*(?:prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)|lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*,\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2))\\s*)[)]|1\\s*-\\s*pbinom\\s*[(](?:\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*)?16\\s*,\\s*(?:prob\\s*=\\s*)?(?:0?\\.50*|1\\s*/\\s*2)\\s*|(?=(?:[^(),]*,){0,2}\\s*q\\s*=\\s*(?:12|13\\s*-\\s*1)\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*size\\s*=\\s*16\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*[,)])\\s*(?:(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2))\\s*,\\s*){2}(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2))\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*16\\s*,\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*,\\s*size\\s*=\\s*16)\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*)?16\\s*,\\s*(?:prob\\s*=\\s*)?(?:0?\\.50*|1\\s*/\\s*2)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T)\\s*|(?=(?:[^(),]*,){0,3}\\s*q\\s*=\\s*(?:12|13\\s*-\\s*1)\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*size\\s*=\\s*16\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*lower\\.tail\\s*=\\s*(?:TRUE|T)\\s*[,)])\\s*(?:(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:TRUE|T)))\\s*,\\s*){3}(?:q\\s*=\\s*(?:12|13\\s*-\\s*1)|(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:TRUE|T)))\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,(?=(?:[^(),]*,){0,2}\\s*size\\s*=\\s*16\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*lower\\.tail\\s*=\\s*(?:TRUE|T)\\s*[,)])\\s*(?:(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:TRUE|T))\\s*,\\s*){2}(?:size\\s*=\\s*16|prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)|lower\\.tail\\s*=\\s*(?:TRUE|T))\\s*|\\s*(?:q\\s*=\\s*)?(?:12|13\\s*-\\s*1)\\s*,\\s*(?:size\\s*=\\s*)?16\\s*,\\s*(?:prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2)\\s*,\\s*lower\\.tail\\s*=\\s*(?:TRUE|T)|lower\\.tail\\s*=\\s*(?:TRUE|T)\\s*,\\s*prob\\s*=\\s*(?:0?\\.50*|1\\s*/\\s*2))\\s*)[)])(?:[ \\t]*;[ \\t]*(?:p_zoom|print\\s*[(]\\s*p_zoom\\s*[)])|[ \\t]*(?:#[^\\n]*)?(?:\\r?\\n[ \\t]*(?:#[^\\n]*)?)*\\r?\\n[ \\t]*(?:p_zoom|print\\s*[(]\\s*p_zoom\\s*[)]))?(?:[ \\t]*(?:#[^\\n]*)?(?:\\r?\\n[ \\t]*(?:#[^\\n]*)?)*)$", "gate":true, "ok":"Nice work. Passing 12 to pbinom(12, size = 16, prob = 0.5, lower.tail = FALSE) returns 0.0106, the exact chance of 13 to 16 picks under a fair coin model.", "no":"Use pbinom() with size = 16, prob = 0.5, and cutoff 12 (for 13 or more). Either set lower.tail = FALSE or subtract the default lower-tail pbinom() from 1, and assign the call to p_zoom."}
::hint For "13 or more" with `lower.tail = FALSE`, remember to pass `13 - 1 = 12` as the first argument.
::hint Try `p_zoom <- pbinom(12, size = 16, prob = 0.5, lower.tail = FALSE)` and then print `p_zoom`.
::solution
```r
# Exact one-sided p-value for 13 or more picks out of 16 under H0: p = 0.5
p_zoom <- pbinom(12, size = 16, prob = 0.5, lower.tail = FALSE)
p_zoom
```

=== step === concept

## References

::prose-only the sources are text, not a visual

- [The ASA Statement on p-Values: Context, Process, and Purpose (Wasserstein & Lazar, 2016)](https://www.tandfonline.com/doi/full/10.1080/00031305.2016.1154108) - the six core principles clarifying what p-values do and do not measure.
- [Statistical tests, P values, confidence intervals, and power: a guide to misinterpretations (Greenland et al., 2016)](https://link.springer.com/article/10.1007/s10654-016-0149-3) - plain-language explanations of the conditional flip, effect size, and non-significance traps.
- [R Documentation: The Binomial Distribution (pbinom, rbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - exact arguments, including `lower.tail = FALSE`.
- [R Documentation: Exact Binomial Test (binom.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html) - two-sided exact p-values and confidence intervals for proportions.

=== step === complete

## You Can Read P-Values Without the Traps

You can now compute exact and simulated p-values directly from a null model in R using `pbinom()`, `rbinom()`, `binom.test()`, and `prop.test()`.

When a p-value crosses your desk, keep H0 on the "assuming" side (never as what you conclude), check the effect size and 95% confidence interval beside it, and treat `p-value >= 0.05` as inconclusive rather than zero.

Next, you will replace formula assumptions with shuffling simulations when comparing two groups.
