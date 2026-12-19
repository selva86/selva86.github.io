---
title: "Confidence Intervals and P-Values Lesson 2: What P-Values Mean (and Do Not Mean)"
description: "Learn what a p-value really measures using a blind coffee tasting test, and dismantle the three classic misreadings: base-rate confusion, sample-size hype, and the 0.05 cliff."
keywords: "p-value, null hypothesis, statistical significance, base rate fallacy, effect size, binom.test, rbinom, R tutorial"
mathjax: false
webr: true
curriculum_id: "4.30.2"
post_type: "LESSON"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "2"
course_total: "7"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-Confidence-Interval-Promises.html"
course_next: "Inference-by-Simulation-Instead-of-Formula.html"
lesson_access: "pro"
catalog_blurb: "Interpret p-values honestly and spot base-rate, sample-size, and cutoff traps."
target_minutes: "6"
---

=== step === cover
## What P-Values Mean (and Do Not Mean)

<img src="www/lesson-scenes/What-a-P-Value-Is-and-Is-Not.svg" alt="Two ceramic tasting cups on a wooden tasting board beside a tasting card with three lines and three coffee beans" class="lesson-scene-img">

A neighborhood cafe tests a new seasonal roast against its house roast. Twenty regulars taste both unlabeled cups, and 15 pick the new roast (75%).

Before switching the menu, the owner faces two questions:

- Does the new roast genuinely taste better to customers?
- Or could pure 50/50 guessing hand us 15 wins out of 20?

Learn what a p-value actually answers, and spot three common ways people misread it.

=== step === concept
## Start by Assuming a Tie

To measure surprise, first build a benchmark where nothing special is happening. Statisticians call this benchmark the **null hypothesis** (`H0`).

In the cafe test, `H0` assumes the two roasts taste equally good. Each regular is basically flipping a fair 50/50 coin when picking a cup.

| Outcome out of 20 pairs | Picks for new roast | Distance from tie |
|---|---|---|
| Expected exact tie | 10 | 0 |
| Observed cafe batch | 15 | +5 above tie |
| Equally extreme opposite | 5 | -5 below tie |

Before seeing exact odds, trust your instinct about how often a fair coin streak lands near 15 out of 20.

=== step === quiz
## Predict Pure Chance First

Suppose we ask R to simulate 1,000 batches of 20 fair coin flips with `rbinom(1000, size = 20, prob = 0.5)`. Each value is how many picks went to the new roast.

Then `sum(... >= 15)` counts how many of those 1,000 batches hit 15 or more picks (where R counts `TRUE` as 1 and `FALSE` as 0, checking the high side only).

::predict {"correct":3, "gate":true, "code":"sum(rbinom(1000, size = 20, prob = 0.5) >= 15)", "ok":"Right instinct. Out of 1,000 fair 20-cup batches, pure luck hits 15 or more only about 20 times (roughly 2%).", "no":"Not quite. Twenty coin flips cluster tightly near 10, so 15 or more is fairly rare. Try again."}
- About 500 batches (50%)
- About 250 batches (25%)
- About 20 batches (2%)
- Fewer than 1 batch (0.05%)
::hint With 20 fair flips, the middle sits at 10, and landing 5 picks above 10 takes a noticeable streak.
::hint Half of 20 flips fall between 9 and 11, so 15 or more sits well out in the tail.

=== step === widget
## Run Pure Chance Yourself

Check that prediction by running the cafe tie yourself. Each game flips 20 fair 50/50 coins and drops the count onto the chart.

Press **Run 1,000** twice (2,000 simulated ties). Watch the ochre bars at 15 or more picks: the percentage settles near 2%.

::widget luck-simulator {"trials":20,"p":0.5,"observed":15,"unit":"picks","seed":42}

This simulator checks one direction (15 or more picks). Next, add the mirror side too, because a new roast could also lose badly.

=== step === concept
## What a P-Value Actually Measures

A **two-sided** check counts outcomes at least 5 picks away from 10 in either direction: 15 or more picks, or 5 or fewer picks.

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/null-tail-20.svg" alt="Exact binomial distribution for 20 fair picks showing 2.07 percent in the left tail from 0 to 5 picks and 2.07 percent in the right tail from 15 to 20 picks, summing to 4.14 percent" class="lesson-diagram">

That shaded total defines the **p-value**: the probability of seeing a result at least this extreme, **assuming the null hypothesis** (`H0`) **is true**.

Here, pure 50/50 guessing produces 15+ or 5- picks in `2.07% + 2.07% = 4.14%` of batches, or about 1 in 24 ties (`p = 0.041`).

=== step === concept
## Compute the Exact P-Value in R

Now match that diagram in R. First simulate 10,000 fair 20-cup batches with `rbinom()`, then compute the exact answer with `binom.test()`.

Three quick R details before you run it:

- `set.seed(123)` locks the random draw so you get the exact same numbers each run.
- `binom.test(15, 20, p = 0.5)` takes picks and total pairs, uses `p = 0.5` as the tie rate, and tests both tails by default via `alternative = "two.sided"`.
- `|` means "or", `mean()` averages `TRUE`/`FALSE` as 1s and 0s, and `$p.value` pulls just the p-value.

```r
# Compare one-sided and two-sided tail shares under a fair 50/50 tie
set.seed(123)
picks <- rbinom(10000, size = 20, prob = 0.5)
mean(picks >= 15)
#> [1] 0.0194
mean(picks >= 15 | picks <= 5)
#> [1] 0.0406
binom.test(15, 20, p = 0.5)$p.value
#> [1] 0.04138947
```

The simulation lands at `0.0194` (one-sided) and `0.0406` (two-sided), matching the exact two-sided p-value `0.04138947` (`4.1%`).

That means a true tie can still hand you 15 out of 20 about once every 24 tastings. It is moderate evidence against a tie, not proof.

=== step === tryit
## Your Turn: Test a Second Batch

A second afternoon batch tests 20 more blind pairs, and **16 regulars** pick the new roast. Still assuming a 50/50 tie (`p = 0.5`), compute the exact two-sided p-value.

Use `binom.test()` with `wins`, `total`, and `p = 0.5`, then extract the p-value (using `$p.value` or `[["p.value"]]`).

```r
# Compute the exact two-sided p-value for 16 wins out of 20 pairs
wins <- 16
total <- 20
```

::check {"regex":"(?:^|\\n)[ \\t]*(?:[^#\\n]*;[ \\t]*)?(?:(?:[A-Za-z.][A-Za-z0-9_.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:stats::)?binom[.]test\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:wins|16)\\s*,\\s*(?:n\\s*=\\s*)?(?:total|20)(?:\\s*,\\s*(?:p\\s*=\\s*)?(?:0?[.]50*|1\\s*/\\s*2)(?:\\s*,\\s*(?:alternative\\s*=\\s*)?[\"\\x27]two[.]sided[\"\\x27])?)?(?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?:(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))\\s*,\\s*)*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:wins|16)\\s*,\\s*(?:(?:total|20)\\s*-\\s*(?:wins|16)|4)\\s*[)](?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?=[^)]*\\bx\\s*=\\s*(?:wins|16)\\s*(?:,|[)]))(?=[^)]*\\bn\\s*=\\s*(?:total|20)\\s*(?:,|[)]))(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))))*)\\s*[)]\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)|print\\s*[(]\\s*(?:stats::)?binom[.]test\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:wins|16)\\s*,\\s*(?:n\\s*=\\s*)?(?:total|20)(?:\\s*,\\s*(?:p\\s*=\\s*)?(?:0?[.]50*|1\\s*/\\s*2)(?:\\s*,\\s*(?:alternative\\s*=\\s*)?[\"\\x27]two[.]sided[\"\\x27])?)?(?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?:(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))\\s*,\\s*)*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:wins|16)\\s*,\\s*(?:(?:total|20)\\s*-\\s*(?:wins|16)|4)\\s*[)](?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?=[^)]*\\bx\\s*=\\s*(?:wins|16)\\s*(?:,|[)]))(?=[^)]*\\bn\\s*=\\s*(?:total|20)\\s*(?:,|[)]))(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))))*)\\s*[)]\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)\\s*[)]|(?:round|signif)\\s*[(]\\s*(?:stats::)?binom[.]test\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:wins|16)\\s*,\\s*(?:n\\s*=\\s*)?(?:total|20)(?:\\s*,\\s*(?:p\\s*=\\s*)?(?:0?[.]50*|1\\s*/\\s*2)(?:\\s*,\\s*(?:alternative\\s*=\\s*)?[\"\\x27]two[.]sided[\"\\x27])?)?(?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?:(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))\\s*,\\s*)*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:wins|16)\\s*,\\s*(?:(?:total|20)\\s*-\\s*(?:wins|16)|4)\\s*[)](?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?=[^)]*\\bx\\s*=\\s*(?:wins|16)\\s*(?:,|[)]))(?=[^)]*\\bn\\s*=\\s*(?:total|20)\\s*(?:,|[)]))(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))))*)\\s*[)]\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)(?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]|print\\s*[(]\\s*(?:round|signif)\\s*[(]\\s*(?:stats::)?binom[.]test\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:wins|16)\\s*,\\s*(?:n\\s*=\\s*)?(?:total|20)(?:\\s*,\\s*(?:p\\s*=\\s*)?(?:0?[.]50*|1\\s*/\\s*2)(?:\\s*,\\s*(?:alternative\\s*=\\s*)?[\"\\x27]two[.]sided[\"\\x27])?)?(?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?:(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))\\s*,\\s*)*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:wins|16)\\s*,\\s*(?:(?:total|20)\\s*-\\s*(?:wins|16)|4)\\s*[)](?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?=[^)]*\\bx\\s*=\\s*(?:wins|16)\\s*(?:,|[)]))(?=[^)]*\\bn\\s*=\\s*(?:total|20)\\s*(?:,|[)]))(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))))*)\\s*[)]\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)(?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]\\s*[)])(?:\\s*\\|>\\s*(?:(?:stats|base)::)?(?:print|round|signif)\\s*[(][^)\\n]*[)])*[ \\t]*;?(?:[ \\t]*#[^\\n]*)?(?:\\r?\\n|$)|([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?binom[.]test\\s*[(]\\s*(?:(?:x\\s*=\\s*)?(?:wins|16)\\s*,\\s*(?:n\\s*=\\s*)?(?:total|20)(?:\\s*,\\s*(?:p\\s*=\\s*)?(?:0?[.]50*|1\\s*/\\s*2)(?:\\s*,\\s*(?:alternative\\s*=\\s*)?[\"\\x27]two[.]sided[\"\\x27])?)?(?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?:(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))\\s*,\\s*)*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:wins|16)\\s*,\\s*(?:(?:total|20)\\s*-\\s*(?:wins|16)|4)\\s*[)](?:\\s*,\\s*(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))*|(?=[^)]*\\bx\\s*=\\s*(?:wins|16)\\s*(?:,|[)]))(?=[^)]*\\bn\\s*=\\s*(?:total|20)\\s*(?:,|[)]))(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:wins|16)|n\\s*=\\s*(?:total|20)|(?:p\\s*=\\s*(?:0?[.]50*|1\\s*/\\s*2)|alternative\\s*=\\s*[\"\\x27]two[.]sided[\"\\x27]|conf[.]level\\s*=\\s*(?:0?[.]\\d+|\\d+/\\d+))))*)\\s*[)][ \\t]*(?:(?:[ \\t]*#[^\\n]*)?\\r?\\n(?:[\\s\\S]*?\\n)?[ \\t]*(?:[^#\\n]*;[ \\t]*)?|;[ \\t]*(?:[^#\\n]*;[ \\t]*)*)(?:[A-Za-z.][A-Za-z0-9_.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:\\1\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)|print\\s*[(]\\s*\\1\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)\\s*[)]|(?:round|signif)\\s*[(]\\s*\\1\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)(?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]|print\\s*[(]\\s*(?:round|signif)\\s*[(]\\s*\\1\\s*(?:\\|>\\s*_\\s*)?(?:[$]p[.]value|\\x5b\\x5b\\s*(?:[\"\\x27]p[.]value[\"\\x27]|3)\\s*\\x5d\\x5d)(?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]\\s*[)])(?:\\s*\\|>\\s*(?:(?:stats|base)::)?(?:print|round|signif)\\s*[(][^)\\n]*[)])*[ \\t]*;?(?:[ \\t]*#[^\\n]*)?(?:\\r?\\n|$))","gate":true,"ok":"Nice work. Exact two-sided binom.test(wins, total, p = 0.5)$p.value returns 0.01181793, about a 1.2% chance under a fair tie.","no":"Call binom.test() with wins (or 16), total (or 20), and p = 0.5 (or 1/2), keep it two-sided, and extract $p.value (or [[\"p.value\"]])."}
::hint Call `binom.test(wins, total, p = 0.5)` and pull out the number with `$p.value` (or `[["p.value"]]`).
::hint Leave `alternative` out or set `"two.sided"` so the test stays two-sided.
::solution
```r
# Compute the exact two-sided p-value for 16 wins out of 20 pairs
wins <- 16
total <- 20
binom.test(wins, total, p = 0.5)$p.value
```

=== step === concept
## Mistake 1: Flipping the Question

Now that you can compute a p-value (like `p = 0.041` for the first 15-of-20 tasting), watch out for three traps people fall into when reading it.

First, it is tempting to read `p = 0.041` as "a 4.1% chance the new roast is really a tie." That swaps the condition around.

| Statement | Probability it actually gives |
|---|---|
| What a p-value answers | `P(result this extreme given tie is true)` |
| What people often assume | `P(tie is true given result this extreme)` |

Picture the cafe testing **1,000 recipe tweaks** in a year: 900 are true ties and only 100 are real winners.

Using `p < 0.05` (the common cutoff people use to flag a result as surprising) flags 5% of ties (45 false alarms).

Suppose the test is sensitive enough to catch 80% of real winners (80 true catches).

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/base-rate-tree.svg" alt="Branching tree of 1000 recipe tweaks: 900 ties yield 45 false alarms at 5 percent and 100 real winners yield 80 true catches at 80 percent, so 45 of 125 flagged tweaks or 36 percent are actually ties" class="lesson-diagram">

Of all 125 flagged tweaks, **45 are pure ties** (`45 / 125 = 36%`). When real winners are rare (a low base rate), a `p < 0.05` flag is wrong far more than 5% of the time.

=== step === quiz
## Check the Base-Rate Flip

Suppose one of the cafe's recipe tweaks lands `p = 0.03` (below the `0.05` cutoff).

What does `p = 0.03` honestly tell the owner?

::quiz {"correct":3, "gate":true, "retry":true, "no":"Watch which side goes after the word if. A p-value starts by assuming a tie, not by judging how likely a tie is."}
- There is a 3% chance this tweak is really a tie.
- There is a 97% chance the tweak genuinely beats the house roast.
- If this tweak were a tie, a result at least this extreme happens 3% of the time. ::ok Exact. The p-value assumes the tie is true first and measures how surprising the data are under that tie.
- Customers prefer the tweak by at least 3 percentage points.
::hint Remember the two rows from the table: `P(data given tie)` is not `P(tie given data)`.
::hint A p-value never measures the percentage-point gap in customer preference.

=== step === quiz
## Try the Flip With a Better Base Rate

Now try the same base-rate flip with better odds, before moving to the second trap.

Suppose a roaster tests **200 blends**: 100 are ties (5% flagged = 5 false alarms) and 100 are real winners (80% flagged = 80 true catches).

::slider-guess {"gate":true, "min":0, "max":50, "step":1, "start":25, "answer":6, "tol":2, "label":"Out of all 85 flagged blends, what percent are ties?", "unit":"%", "ok":"Spot on. 5 divided by 85 is 5.9% (about 6%). When half the blends are real winners, false alarms drop sharply compared to 36%.", "no":"Divide the 5 false alarms by all 85 flagged blends (5 + 80), then turn that fraction into a percent."}
::hint Count only the flagged blends: 5 false alarms plus 80 true catches equals 85.
::hint `5 / 85` is just a bit larger than `5 / 100` (5%).

=== step === concept
## Mistake 2: Tiny Effect, Huge Sample

The second trap goes the other way: a small p-value does not mean the new roast is a runaway favorite. With enough taste pairs, even a tiny edge produces a tiny p-value.

Compare two cafe events side by side: a huge festival tasting and a small morning batch.

| Tasting event | Total pairs (`n`) | New roast picks | Share above 50% |
|---|---|---|---|
| Big festival | 10,000 | 5,150 (51.5%) | +1.5 points |
| Small morning batch | 20 | 13 (65.0%) | +15.0 points |

```r
# Compare a tiny edge at huge n against a big gap at small n
binom.test(5150, 10000, p = 0.5)$p.value
#> [1] 0.002787968
binom.test(13, 20, p = 0.5)$p.value
#> [1] 0.263176
```

The festival edge is barely noticeable (51.5%), yet `n = 10,000` drives `p` down to `0.0028`. Meanwhile, 13 of 20 (65.0%) gives `p = 0.2632` because 20 cups carry lots of wobble.

Never judge importance from a p-value alone. Always read the observed preference (51.5% vs 65.0%) right beside it.

=== step === concept
## Mistake 3: The 0.05 Cliff (and "No Effect")

Now look at the third trap: what happens when `p` sits above `0.05`? Does that prove the two roasts are identical?

Run two batches of 100 blind taste pairs separated by **one single customer**.

```r
# See how a single customer moves the p-value across 0.05
binom.test(60, 100, p = 0.5)$p.value
#> [1] 0.05688793
binom.test(61, 100, p = 0.5)$p.value
#> [1] 0.0352002
```

At 60 of 100 (60%), `p = 0.057`, and at 61 of 100 (61%), `p = 0.035`. One single cup flipped the result across `0.05`, yet the actual preference barely moved.

So remember two rules at once:

- `p > 0.05` is **not** proof of zero effect; it only says a tie remains plausible.
- `p = 0.049` and `p = 0.051` carry almost identical evidence; there is no cliff at `0.05`.

=== step === widget
## Slide Across 0.05 Yourself

For larger batches, a smooth bell curve replaces the bars. The horizontal axis `z` counts random swings from a 50/50 tie (`0` = exact tie).

In the readout below, `reject H0` just means `p` slipped under the `0.05` cutoff; `fail to reject H0` means it stayed at or above `0.05`.

The slider starts at `z = 1.95` (`p = 0.051`, `fail to reject H0`). Drag it one notch right to `z = 2.00` (`p = 0.046`, `reject H0 (p < 0.05)`).

::widget null-distribution {"tails":2,"max":4,"start":1.95,"label":"distance from 50/50 tie (z)"}

The shaded orange area barely changes between `1.95` and `2.00`. Only the arbitrary `0.05` label snaps from off to on.

=== step === quiz
## Judge a Result Above 0.05

A cafe runs 100 blind taste pairs and 60 regulars pick the new roast (`60%`, `p = 0.057`).

::multi-select {"correct":[2,4], "gate":true, "ok":"Correct. A p-value of 0.057 describes how often a tie hits 60+ or 40-, and the observed 60% still belongs beside it.", "no":"Re-check both rules: p > 0.05 does not prove zero effect, and 60/100 carries nearly the same evidence as 61/100."}
- It proves the new roast is no different from the house roast.
- If the two roasts were tied, 60+ or 40- picks happen about 5.7% of the time.
- The effect must be much weaker than a batch with 61 of 100 picks (p = 0.035).
- The observed preference (60%) still matters alongside the p-value.
::hint Exactly two statements are true: one states what `p = 0.057` literally measures, and one says what else to report.
::hint A single extra cup separates 60/100 from 61/100, so neither proves a totally different world.

=== step === quiz
## Match Each Claim to the Right Verdict

Tie together all three misreadings by matching each misleading claim on the left to the trap it falls into.

::match {"gate":true, "prompt":"Match each claim to the trap it illustrates:", "pairs":[["p = 0.03 means a 3% chance H0 is true","Base-rate trap: flips the question"],["51.5% wins at n = 10,000 gives p = 0.0028","Tiny effect, huge sample"],["p = 0.057 proves there is zero effect","Not proof of a tie"],["60 vs 61 of 100 flips p past 0.05","No cliff at 0.05"]], "ok":"All four matched. You can spot every classic p-value misreading on sight.", "no":"Check the exact wording: one flips the probability direction, one confuses sample size with effect size, one overreads p > 0.05, and one treats 0.05 as a sharp cliff."}
::hint Compare 51.5% at n = 10,000 to the size of the preference gap; compare 60 vs 61 of 100 to the 0.05 cutoff.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Wasserstein & Lazar (2016), The ASA Statement on p-Values](https://doi.org/10.1080/00031305.2016.1154108): the six core principles for interpreting p-values without bright-line cutoffs.
- [Greenland et al. (2016), Statistical tests, P values, confidence intervals, and power: a guide to misinterpretations](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4877414/): clear catalogue of 25 common p-value misreadings, including base-rate flips and null-proof claims.
- [Amrhein, Greenland & McShane (2019), Scientists rise up against statistical significance](https://www.nature.com/articles/d41586-019-00857-9): why treating `p < 0.05` as a cliff hides effect sizes and uncertainty.
- [Statistical Inference via Data Science (ModernDive), Chapter 9: Hypothesis Testing](https://moderndive.com/9-hypothesis-testing.html): simulation-first introduction to null distributions and tail probabilities in R.
- [R Documentation: Exact Binomial Test (binom.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html): manual page for computing exact two-sided binomial p-values in base R.

=== step === complete
## You Can Read a P-Value Straight

A p-value measures how likely a result at least this extreme is when a tie (`H0`) holds. You checked it with `rbinom()` simulations and exact `binom.test()` calls.

Better yet, you can catch the three traps that fool most readers: flipping `P(data given H0)` into `P(H0 given data)`, mistaking huge-`n` trivia for a big effect, and treating `0.05` as a proof cliff.
