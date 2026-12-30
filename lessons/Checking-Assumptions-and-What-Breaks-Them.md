---
title: "Choosing Statistical Tests Lesson 2: Test Assumptions and Violations"
description: "Test whether normality, equal variance, or independence breaks t.test() coverage most, diagnose each violation in R, and pick the practical safeguard."
catalog_blurb: "Rank test assumptions by damage, diagnose violations, and pick safeguards."
slug: "Checking-Assumptions-and-What-Breaks-Them"
post_type: "LESSON"
curriculum_id: "4.40.2"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "2"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: "Choosing-the-Right-Test.html"
course_next: "Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis.html"
---

=== step === cover
## Test Assumptions and Violations

<img src="www/lesson-scenes/Checking-Assumptions-and-What-Breaks-Them.webp" alt="Two greenhouse basil watering trays side by side, an emerald tray with four uneven white pots and a tan tray with four uniform tan pots, each tray fed by its own separate amber irrigation pipe, valve, and four drip tubes" class="lesson-scene-img">

A commercial basil greenhouse tests a new nutrient mix against plain water by weighing 60 potted plants (30 treated, 30 standard). Because one irrigation line feeds a whole tray, those 60 pots actually sit on just 12 shared watering trays (5 pots per tray).

A standard two-sample t-test prints a reassuringly tight interval and calls the new mix a clear winner. Yet the weights are lopsided, the two mixes have very different spreads, and the win vanishes on a fresh batch of trays the next month.

Which bent rule actually broke the test's promise: lopsided weights, unequal spreads, or shared trays?

=== step === concept
## What a broken test looks like

To test which bent rule breaks the interval hardest, we first need a baseline for what a healthy test looks like when two mixes are identical.

Suppose two nutrient mixes are really **identical** (true difference equals `0`). If you run 20 separate trials and compute a 95% confidence interval each time, a healthy test catches `0` in **19 of 20** trials and raises a false alarm in only **1 of 20**.

We track that health with two mirrored numbers: **coverage** (how often the 95% interval traps the true difference of `0`) and **false-positive rate** (how often the two-sided p-value falls below `0.05`). Because `t.test()` skips `0` exactly when `p` falls below `0.05`, the two numbers always add up to 100%.

| Test health (out of 20 null trials) | Intervals containing 0 (coverage) | False alarms below p = 0.05 |
|---|---|---|
| Healthy test | 19 of 20 (95%) | 1 of 20 (5%) |
| Strained test | 15 of 20 (75%) | 5 of 20 (25%) |
| Collapsed test | 12 of 20 (60%) | 8 of 20 (40%) |

Next, we will bend each of the three classic test assumptions one at a time: **normality**, **equal variance**, and **independence**.

=== step === concept
## Test 1: Skewed weights (normality)

Imagine four basil harvest weights from one tray: `18, 20, 21, 52` grams. Most pots cluster near 20 g, while one giant pot pulls the tail far to the right. That lopsided shape is **right-skewed** data, unlike **normality** (a symmetric **bell curve**, where weights gather near the middle and taper evenly on both sides).

To mimic lopsided pots, we use `rexp(6, rate = 1) * 8 + 14`: `rexp()` draws random right-skewed values starting at `0`, `* 8` stretches their spread, and `+ 14` shifts the floor to 14 g.

Here `set.seed(42)` locks the random draws so everyone sees the same numbers, `sort()` orders them smallest to largest, and `round(..., 1)` keeps one decimal place.

```r
# Preview 6 right-skewed pot weights drawn from one generator (in grams)
set.seed(42)
round(sort(rexp(6, rate = 1) * 8 + 14), 1)
#> [1] 14.3 15.6 16.3 17.8 19.3 25.7
```

Five pots cluster between 14.3 and 19.3 g, while one heavier pot stretches out to 25.7 g. In the simulation next, both mixes draw from this exact same generator, so the true difference between them equals `0`.

=== step === concept
## Does skew break t.test() coverage?

Now run 1,000 no-effect trials where both mixes draw 25 pots from that exact right-skewed generator (true difference = `0`). Before the loop, `set.seed(42)` locks the draws and `logical()` reserves TRUE/FALSE slots (filled with `FALSE` until overwritten); `seq_len()` then drives the `for` loop from `1` to `1000`.

Here `var.equal = TRUE` runs **Student's pooled t-test**, which assumes both groups share one common spread (we will contrast it with Welch's safer default, `var.equal = FALSE`, in Test 2). For each trial, `res$conf.int` pulls the two interval endpoints (`[1]` lower, `[2]` upper), `&&` means "and", and `res$p.value` pulls the p-value.

```r
# Simulate 1,000 no-effect trials with skewed weights (n = 25 per group)
set.seed(42)
n_sims <- 1000
covered <- logical(n_sims)
false_pos <- logical(n_sims)

for (i in seq_len(n_sims)) {
  standard <- rexp(25, rate = 1) * 8 + 14
  new_mix  <- rexp(25, rate = 1) * 8 + 14
  res <- t.test(new_mix, standard, var.equal = TRUE)
  covered[i]   <- res$conf.int[1] <= 0 && 0 <= res$conf.int[2]
  false_pos[i] <- res$p.value < 0.05
}

c(coverage = mean(covered), false_pos = mean(false_pos))
#>  coverage false_pos 
#>     0.951     0.049
```

Calling `mean()` on a TRUE/FALSE vector computes the share of TRUEs. Here coverage is **95.1%** and false positives sit at **4.9%**, right on the promised 95% and 5% targets.

Why did the test shrug off lopsided pots? Because `t.test()` compares **group averages**, not individual plants, and averaging 25 weights smooths out the right tail.

=== step === quiz
## Check: Skewed pots in a new batch

A teammate collects 30 basil pots per mix. Both groups are clearly right-skewed with a few heavy pots, but the true mean difference is zero.

::predict {"correct":2, "gate":true, "code":"t.test(new_mix, standard, var.equal = TRUE)", "ok":"Right. With 30 pots per group, averaging smooths out the skew, so false positives stay very close to 5%.", "no":"Remember what happened at n = 25 per group: averaging individual pots tames moderate skew before the t-test computes its interval."}
- False positives jump above 25% because the raw weights are not a bell curve
- False positives stay close to 5% because the test relies on group averages
- False positives collapse to nearly 0% because the test becomes overly cautious
::hint Check the simulation output from Test 1: 1,000 trials of skewed weights gave 0.049 false positives.
::hint Even when single pots are lopsided, the sampling distribution of their average is close to symmetric by n = 25 to 30.

=== step === concept
## Spot skew visually with a QQ plot

Since moderate skew barely dents `t.test()` at 25 to 30 pots, inspect weight shape visually instead of running formal normality tests.

Compare two sets of 16 basil weights below. On the left, bell-shaped weights stay close to the dashed diagonal line; on the right, a heavy 32.2 g pot bends sharply upward at the high end.

<img src="www/lesson-diagrams/Checking-Assumptions-and-What-Breaks-Them/qq-normality-guide.svg" alt="Side-by-side QQ plots comparing 16 bell-shaped basil pot weights hugging a diagonal reference line against 16 right-skewed weights curving sharply upward at the high end" class="lesson-diagram">

That chart is a **QQ plot**: it lines up your sorted pot weights against where a perfect bell curve would place them. In your own R session, calling `qqnorm(weights)` plots those sorted dots and `qqline(weights)` adds the dashed line.

=== step === concept
## Why blind normality pre-tests backfire

Many guides instead recommend `shapiro.test()` (a formal **Shapiro-Wilk normality test** whose null hypothesis is an exact bell curve). Watch what happens when we run it on two samples drawn from the **same** skewed distribution.

```r
# Compare Shapiro-Wilk p-values at n = 15 vs n = 200 (same skewed generator)
set.seed(7)
small_skew <- rexp(15, rate = 1) * 6 + 16
big_skew   <- rexp(200, rate = 1) * 6 + 16

c(small_n15_p = shapiro.test(small_skew)$p.value,
  big_n200_p  = shapiro.test(big_skew)$p.value)
#>  small_n15_p   big_n200_p 
#> 5.088426e-02 7.574329e-14
```

Read the scientific notation literally: `5.09e-02` is **0.051** (just above 0.05), while `7.57e-14` is **0.000000000000076** (13 zeros after the decimal point).

That is the **Shapiro-Wilk pre-testing trap**: with only 15 pots it misses strong skew, while with 200 pots it screams alarm over skew that barely dents `t.test()` at that sample size. Inspect shape visually for data-entry mistakes or extreme outliers; only at very tiny samples (like 5 to 8 per group) does heavy skew still threaten coverage.

=== step === quiz
## Check: Should a tiny normality p-value stop you?

You weigh 200 pots per mix with no recording errors. A quick histogram shows mild right skew, and `shapiro.test()` prints `p = 0.002`.

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. At n = 200 per group, Shapiro-Wilk detects tiny harmless departures from a perfect bell curve while the t-test stays well calibrated.", "no":"Think about what Shapiro-Wilk tests: it asks whether the data is an exact bell curve, not whether a t-test will break at n = 200."}
- Keep going with the t-test because mild skew at n = 200 barely touches coverage
- Delete the heaviest pots until the normality p-value climbs above 0.05
- Throw out the experiment because a p-value below 0.05 proves the t-test is invalid
::hint Compare what happened at n = 200 in the code block above: a tiny p-value only measures distance from an exact bell curve.
::hint Deleting real plants distorts your true average weight and hides genuine variation.

=== step === concept
## Test 2: Unequal spreads and unequal bay sizes

Now suppose the greenhouse compares a large, calm **Bay A** (`32` pots, `sd = 2` g) against a small, drafty **Bay B** (`8` pots, `sd = 6` g). Notice the mismatch: the **smaller** group has **3 times** the spread.

<img src="www/lesson-diagrams/Checking-Assumptions-and-What-Breaks-Them/unequal-spread-bays.webp" alt="Two basil watering trays side by side: a wide emerald tray packed with nine uniform white pots of even medium basil plants next to a narrow tan tray holding three tan pots with a tiny sprout, a medium plant, and a towering overgrown plant beside two amber breeze swirls" data-caption="When pooled together, a large calm bay (emerald) drowns out a small drafty bay (tan), shrinking estimated uncertainty below reality." class="lesson-intuition-img">

R's `t.test()` accepts `var.equal = TRUE` (**Student's pooled t-test**, which averages both groups' spreads into one shared number) or `var.equal = FALSE` (**Welch's t-test**, R's safer default that keeps each group's spread separate). Let's watch Student's pooled test on 2,000 no-difference trials drawn from bell curves with `rnorm()`.

```r
# Simulate 2,000 no-effect trials: Student's pooled test (var.equal = TRUE)
set.seed(101)
n_sims <- 2000
cov_stu <- logical(n_sims)
fp_stu  <- logical(n_sims)

for (i in seq_len(n_sims)) {
  bay_a <- rnorm(32, mean = 22, sd = 2)
  bay_b <- rnorm(8, mean = 22, sd = 6)
  res <- t.test(bay_b, bay_a, var.equal = TRUE)
  cov_stu[i] <- res$conf.int[1] <= 0 && 0 <= res$conf.int[2]
  fp_stu[i]  <- res$p.value < 0.05
}

c(student_cov = mean(cov_stu), student_fp = mean(fp_stu))
#> student_cov  student_fp 
#>      0.7545      0.2455
```

Coverage dropped from 95% to **75.5%**, and false positives jumped to **24.6%** (nearly **5 times** the promised 5% rate).

Why? Pooling lets the 32 calm pots in Bay A drown out the 8 wild pots in Bay B, shrinking the estimated uncertainty far below reality.

=== step === concept
## Safeguard: Welch's t-test fixes unequal spread

Re-run the **exact same** 2,000 trials, changing only one argument: `var.equal = FALSE` (Welch's t-test, which is R's default when you omit `var.equal`).

```r
# Same 2,000 trials using Welch's t-test (var.equal = FALSE)
set.seed(101)
n_sims <- 2000
cov_wel <- logical(n_sims)
fp_wel  <- logical(n_sims)

for (i in seq_len(n_sims)) {
  bay_a <- rnorm(32, mean = 22, sd = 2)
  bay_b <- rnorm(8, mean = 22, sd = 6)
  res <- t.test(bay_b, bay_a, var.equal = FALSE)
  cov_wel[i] <- res$conf.int[1] <= 0 && 0 <= res$conf.int[2]
  fp_wel[i]  <- res$p.value < 0.05
}

c(welch_cov = mean(cov_wel), welch_fp = mean(fp_wel))
#> welch_cov  welch_fp 
#>    0.9545    0.0455
```

Coverage snapped back to **95.5%**, and false positives returned to **4.6%**. When the two bays happen to hold the **same** number of pots (say 20 each), unequal spreads hurt far less (keeping Student's coverage near 94%), so unequal spread paired with unequal group size is the dangerous combination.

Because Welch's test loses virtually zero power (the ability to detect a real difference) even when spreads are equal, leaving `var.equal = FALSE` is the safe everyday default.

=== step === concept
## Diagnose spread differences with tapply()

Before trusting a pooled test, compare each group's **variance** (`var()`, which is simply `sd()` squared). Because squaring amplifies large differences, comparing `var()` makes a spread gap jump right off the screen.

The helper `tapply(values, groups, fn)` splits `values` by `groups` and runs `fn` inside each group. Here `rep()` repeats each bay label so the vector matches the pot count, and `c()` joins the bay labels into one vector and the weights into a matching second vector.

```r
# Compare group variances for one unbalanced draw from Bay A and Bay B
set.seed(101)
bay_label <- c(rep("Bay_A", 32), rep("Bay_B", 8))
weights   <- c(rnorm(32, mean = 22, sd = 2), rnorm(8, mean = 22, sd = 6))

round(tapply(weights, bay_label, var), 2)
#> Bay_A Bay_B 
#>  2.75 56.87
```

Here Bay B's variance (`56.87`) is more than **20 times** Bay A's variance (`2.75`); in a single random sample of 8 pots, variance easily swings above or below the true value of `6^2 = 36` (versus `2^2 = 4` for Bay A).

Whenever group variances look this lopsided alongside unequal sample sizes, Student's pooled test will distort your interval, and Welch's `var.equal = FALSE` protects you.

=== step === tryit
## Try it: Check variances and run Welch's t-test

You have 12 calm pots from `Bay_A` and 6 noisier pots from `Bay_B`. Complete both blanks:

1. Compute each bay's variance with `tapply()` and store it in `group_vars`.
2. Run Welch's two-sample `t.test()` with `var.equal = FALSE` explicitly set, storing it in `welch_res`. Use R's formula syntax `weight ~ bay`, which means "compare `weight` across groups of `bay`."

```r
# Compare spread in each bay and run Welch's t-test
bay <- c(rep("Bay_A", 12), rep("Bay_B", 6))
weight <- c(20.2, 20.5, 20.8, 21.0, 21.1, 21.2, 21.4, 21.5, 21.6, 21.8, 22.0, 22.3,
            18.8, 21.2, 23.6, 26.0, 28.4, 30.8)

# 1. Store each bay's variance in group_vars using tapply()
group_vars <- ____
group_vars

# 2. Run Welch's two-sample t-test (explicitly set var.equal = FALSE)
welch_res <- ____
welch_res
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(group_vars|welch_res)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*group_vars[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?weight\\s*,\\s*(?:INDEX\\s*=\\s*)?bay\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:stats::)?var|\"var\"|'var')(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?weight\\s*,\\s*(?:INDEX\\s*=\\s*)?bay\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:stats::)?var|\"var\"|'var')(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*welch_res[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?weight\\s*~\\s*bay\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*bay)\\s*[)])\\s*[)]|(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?weight\\s*~\\s*bay\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*bay)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Spot on. Variance is over 50 times larger in the smaller Bay B (20.16 vs 0.37), and Welch's test widens the uncertainty honestly (p = 0.113 vs 0.014 under Student's pooled test).", "no": "Use tapply(weight, bay, var) for group_vars, then t.test(weight ~ bay, var.equal = FALSE) for welch_res. Make sure var.equal is set to FALSE, not TRUE."}
::hint Pass weight, bay, and var (not sd) into tapply(weight, bay, var).
::hint Use the formula syntax t.test(weight ~ bay, var.equal = FALSE).
::solution
```r
# Compare spread in each bay and run Welch's t-test
bay <- c(rep("Bay_A", 12), rep("Bay_B", 6))
weight <- c(20.2, 20.5, 20.8, 21.0, 21.1, 21.2, 21.4, 21.5, 21.6, 21.8, 22.0, 22.3,
            18.8, 21.2, 23.6, 26.0, 28.4, 30.8)

# 1. Store each bay's variance in group_vars using tapply()
group_vars <- tapply(weight, bay, var)
group_vars

# 2. Run Welch's two-sample t-test (explicitly set var.equal = FALSE)
welch_res <- t.test(weight ~ bay, var.equal = FALSE)
welch_res
```

=== step === concept
## Test 3: Shared trays break independence

Now return to the biggest trap in the greenhouse story. The analyst logged **60 pots**, yet those 60 pots did not receive water separately: every 5 pots sit together on one shared watering tray tied to a single valve.

When measurements share a common tray, room, or patient, they violate **independence**: knowing one pot tells you a lot about its 4 tray mates. That hidden grouping is called **clustering**.

<img src="www/lesson-diagrams/Checking-Assumptions-and-What-Breaks-Them/clustered-trays-diagram.svg" alt="Diagram showing 60 basil pots organized into 12 shared watering trays of 5 pots each, 6 standard tan trays and 6 new emerald trays, contrasting naive count of 60 pots with the real independent count of 12 trays" class="lesson-diagram">

Only **12 watering trays** were truly assigned a mix (6 standard, 6 new). Treating 60 linked pots as 60 independent plants fools the test into claiming five times more fresh evidence than actually exists.

=== step === concept
## Why clustering collapses coverage fastest

To simulate shared trays with **zero true nutrient effect**, we build two label vectors with `rep()`: `tray_id` repeats `1` through `12` five times each, and `mix` labels the first 30 pots `"standard"` and the last 30 `"new"`.

Inside the loop, `tray_shift[tray_id]` copies each tray's shared microclimate swing (`sd = 3` g) onto all 5 of its pots, then adds tiny pot-level noise (`sd = 1` g). As before, `weight ~ mix` compares `weight` across groups of `mix`.

```r
# Simulate 1,000 no-effect trials: 12 trays x 5 pots, naive pot-level Welch test
set.seed(202)
n_sims <- 1000
tray_id <- rep(1:12, each = 5)
mix <- rep(c("standard", "new"), each = 30)
cov_naive <- logical(n_sims)
fp_naive  <- logical(n_sims)

for (i in seq_len(n_sims)) {
  tray_shift <- rnorm(12, mean = 0, sd = 3)
  weight <- 22 + tray_shift[tray_id] + rnorm(60, mean = 0, sd = 1)
  res <- t.test(weight ~ mix, var.equal = FALSE)
  cov_naive[i] <- res$conf.int[1] <= 0 && 0 <= res$conf.int[2]
  fp_naive[i]  <- res$p.value < 0.05
}

c(naive_cov = mean(cov_naive), naive_fp = mean(fp_naive))
#> naive_cov  naive_fp 
#>     0.604     0.396
```

Coverage **collapsed to 60.4%**, and false positives exploded to **39.6%** (nearly **8 times** the promised 5% rate).

Notice the critical lesson: **Welch's test did NOT save us** (even with `var.equal = FALSE`). It handles unequal spreads, yet it still assumes every single value in `weight` is independent.

=== step === quiz
## Check: How many independent units?

In a fresh greenhouse trial, you place 4 basil pots onto each of 20 separate watering trays, and each tray receives its own irrigation valve. Every pot on the same tray moves tightly with its tray mates.

::slider-guess {"gate":true, "min":0, "max":80, "step":2, "start":60, "answer":20, "tol":2, "label":"How many truly independent units do you have?", "unit":"units", "ok":"Exactly right. All 4 pots on a tray share one valve, so you have 20 independent trays, not 80 independent pots.", "no":"Look at which level receives the irrigation valve separately: pots share a valve inside a tray, while trays vary independently."}
::hint Count the total number of separate watering valves assigned to the experiment.
::hint Divide 80 total pots by 4 pots per shared tray.

=== step === concept
## Safeguard: Average to the independent unit

When trays have equal numbers of pots and each mix is applied to whole trays, the simplest fix uses `aggregate()`. Writing `aggregate(weight ~ tray + mix, data = pots, mean)` collapses the 60 pot rows into **12 tray averages** (keeping each tray's `mix` label).

```r
# Same 1,000 clustered trials, averaged to 12 independent tray means first
set.seed(202)
tray_id <- rep(1:12, each = 5)
mix <- rep(c("standard", "new"), each = 30)
cov_tray <- logical(1000)

for (i in seq_len(1000)) {
  tray_shift <- rnorm(12, mean = 0, sd = 3)
  weight <- 22 + tray_shift[tray_id] + rnorm(60, mean = 0, sd = 1)
  pots <- data.frame(tray = tray_id, mix = mix, weight = weight)
  tray_means <- aggregate(weight ~ tray + mix, data = pots, mean)
  ci <- t.test(weight ~ mix, data = tray_means, var.equal = FALSE)$conf.int
  cov_tray[i] <- ci[1] <= 0 && 0 <= ci[2]
}

c(tray_cov = mean(cov_tray), tray_fp = 1 - mean(cov_tray))
#> tray_cov  tray_fp 
#>    0.951    0.049
```

Coverage jumped straight back to **95.1%**, and false positives dropped from 39.6% right back to **4.9%**.

One practical boundary: averaging works cleanly when every tray has the same pot count and shares one treatment. For unequal cluster sizes or nested designs, later modeling courses introduce mixed-effects models that keep every row while still respecting the clusters.

=== step === tryit
## Try it: Collapse pots to tray averages

The `pots` data frame holds 18 basil weights across 6 shared watering trays (3 pots per tray, 3 trays per mix). Complete both blanks:

1. Use `aggregate()` to average `weight` by `tray + mix` from `pots`, saving the 6-row result in `tray_means`.
2. Run Welch's `t.test()` on `weight ~ mix` using `data = tray_means`, saving the result in `tray_test`.

```r
# 18 pots across 6 shared watering trays (3 pots per tray)
pots <- data.frame(
  tray = rep(1:6, each = 3),
  mix = rep(c("standard", "new"), each = 9),
  weight = c(
    17.8, 18.2, 18.0, 20.8, 21.2, 21.0, 23.8, 24.2, 24.0,
    21.3, 21.7, 21.5, 24.3, 24.7, 24.5, 27.3, 27.7, 27.5
  )
)

# 1. Average weight to one row per tray (keeping tray and mix)
tray_means <- ____
tray_means

# 2. Run Welch's t-test on tray_means
tray_test <- ____
tray_test
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(tray_means|tray_test)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tray_test[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tray_means[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tray_means[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?aggregate\\s*[(]\\s*(?:(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:data\\s*=\\s*)?pots\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:base::)?mean|\"mean\"|'mean')|(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*data\\s*=\\s*pots|(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*pots|data\\s*=\\s*pots\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:base::)?mean|\"mean\"|'mean')|data\\s*=\\s*pots\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)|FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:data\\s*=\\s*)?pots|FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*data\\s*=\\s*pots\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray))(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:(?:stats::)?aggregate\\s*[(]\\s*(?:(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:data\\s*=\\s*)?pots\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:base::)?mean|\"mean\"|'mean')|(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*data\\s*=\\s*pots|(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*pots|data\\s*=\\s*pots\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:FUN\\s*=\\s*)?(?:(?:base::)?mean|\"mean\"|'mean')|data\\s*=\\s*pots\\s*,\\s*FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)|FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray)\\s*,\\s*(?:data\\s*=\\s*)?pots|FUN\\s*=\\s*(?:(?:base::)?mean|\"mean\"|'mean')\\s*,\\s*data\\s*=\\s*pots\\s*,\\s*(?:x\\s*=\\s*)?weight\\s*~\\s*(?:tray\\s*\\+\\s*mix|mix\\s*\\+\\s*tray))(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tray_test[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:weight\\s*~\\s*mix\\s*,\\s*(?:data\\s*=\\s*)?tray_means(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|formula\\s*=\\s*weight\\s*~\\s*mix\\s*,\\s*data\\s*=\\s*tray_means(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|weight\\s*~\\s*mix\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:data\\s*=\\s*)?tray_means|formula\\s*=\\s*weight\\s*~\\s*mix\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*data\\s*=\\s*tray_means|data\\s*=\\s*tray_means\\s*,\\s*weight\\s*~\\s*mix(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|data\\s*=\\s*tray_means\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*mix|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*mix\\s*,\\s*(?:data\\s*=\\s*)?tray_means|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*data\\s*=\\s*tray_means\\s*,\\s*weight\\s*~\\s*mix)\\s*[)])\\s*[)]|(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:weight\\s*~\\s*mix\\s*,\\s*(?:data\\s*=\\s*)?tray_means(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|formula\\s*=\\s*weight\\s*~\\s*mix\\s*,\\s*data\\s*=\\s*tray_means(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|weight\\s*~\\s*mix\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*(?:data\\s*=\\s*)?tray_means|formula\\s*=\\s*weight\\s*~\\s*mix\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*data\\s*=\\s*tray_means|data\\s*=\\s*tray_means\\s*,\\s*weight\\s*~\\s*mix(?:\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F))?|data\\s*=\\s*tray_means\\s*,\\s*var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*mix|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*weight\\s*~\\s*mix\\s*,\\s*(?:data\\s*=\\s*)?tray_means|var\\.equal\\s*=\\s*(?:FALSE|F)\\s*,\\s*data\\s*=\\s*tray_means\\s*,\\s*weight\\s*~\\s*mix)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work. Collapsing 18 pots to 6 tray averages restores honest degrees of freedom (df = 4), and p rises from 0.012 on naive pots to 0.226 on trays.", "no": "Use aggregate(weight ~ tray + mix, data = pots, mean) to build tray_means, then run t.test(weight ~ mix, data = tray_means, var.equal = FALSE) for tray_test."}
::hint Include both grouping columns in the formula: aggregate(weight ~ tray + mix, data = pots, mean).
::hint Pass data = tray_means (not pots) to t.test(weight ~ mix, data = tray_means, var.equal = FALSE).
::solution
```r
# 18 pots across 6 shared watering trays (3 pots per tray)
pots <- data.frame(
  tray = rep(1:6, each = 3),
  mix = rep(c("standard", "new"), each = 9),
  weight = c(
    17.8, 18.2, 18.0, 20.8, 21.2, 21.0, 23.8, 24.2, 24.0,
    21.3, 21.7, 21.5, 24.3, 24.7, 24.5, 27.3, 27.7, 27.5
  )
)

# 1. Average weight to one row per tray (keeping tray and mix)
tray_means <- aggregate(weight ~ tray + mix, data = pots, mean)
tray_means

# 2. Run Welch's t-test on tray_means
tray_test <- t.test(weight ~ mix, data = tray_means, var.equal = FALSE)
tray_test
```

=== step === concept
## Slide all three violations on one dial

Our basil loops checked two-group averages. This interactive simulator applies the same three assumptions to a straight-line fit (`lm()`), where **R-squared** measures overall fit (0 to 1) and **ICC** (intraclass correlation) measures how strongly items inside one group move together (0 = independent, 1 = identical).

Switch between normality, heteroskedasticity (shown on the Equal variance tab, the regression label for unequal spreads), and independence, then drag the dial from severe back to none. Watch how **interval coverage** (orange line) behaves while the dashed blue fit line barely budges.

::widget assumption-dial {"assumptions":["normality","heteroskedasticity","independence"],"levels":11,"start":10,"seed":17}

=== step === quiz
## Check: Rank the damage from mildest to worst

Based on both our basil simulations and the interactive dial, drag the three assumption violations into order from **least damaging** (top) to **most damaging** (bottom) for 95% CI coverage at moderate sample sizes.

::reorder {"gate":true, "prompt":"Order from mildest damage (1) to worst collapse (3):", "ok":"Correct. At moderate sample sizes, skewed weights barely dent coverage, unequal spreads with unequal sizes distort it sharply, and hidden clustering collapses it worst.", "no":"Compare the three simulated coverages: 95.1% for skew, 75.5% for unequal spread with unequal n, and 60.4% for shared trays."}
- Moderately skewed weights with 25 or more observations per group
- Unequal spreads paired with unequal group sizes under Student's pooled test
- Clustered observations that share a tray, valve, or repeated source
::hint Which violation left coverage sitting right around 95%?
::hint Shared trays pretend you have 60 independent checks when you really have 12.

=== step === concept
## Three checks before you trust a test

Before acting on any `t.test()` interval or p-value, run these three checks from most damaging to least damaging (starting with the assumption that can break coverage hardest).

| Assumption | Damage rank | How to spot it in R | Practical safeguard |
|---|---|---|---|
| Independence | 1 (most severe) | Check study design for shared trays, rooms, or repeated IDs | Average equal-size clusters with `aggregate()` to the independent unit |
| Equal variance | 2 (moderate to severe) | Compare group spreads with `tapply(y, group, var)` and group counts | Keep Welch's `t.test(..., var.equal = FALSE)` as your default |
| Normality | 3 (mild at moderate n) | Inspect a histogram or `qqnorm()` / `qqline()` for extreme skew or errors | Skip blind `shapiro.test()` pre-testing; rely on averages at moderate n |

=== step === quiz
## Check: Match each symptom to its safeguard

Match each finding from the greenhouse logbook to the single best practical action.

::match {"gate":true, "prompt":"Pair each greenhouse finding with its safeguard:", "pairs":[["60 pots share 12 irrigation trays","Average to the 12 tray means before testing"],["Small bay has 20x the variance of the large bay","Run Welch's t.test with var.equal = FALSE"],["Mild right skew at n = 150 with no data errors","Inspect visually and trust t.test, skip blind Shapiro-Wilk"]],"ok":"All three matched. Respect the independent unit first, guard unequal spreads with Welch, and avoid panicking over mild skew in large samples.", "no":"Ask which mechanism fixes the actual flaw: Welch only adjusts spread, averaging restores independent units, and large samples tame mild skew."}
::hint Shared trays are an independence problem, not a variance problem.
::hint Formal normality tests at large n flag tiny, harmless bends from a bell curve.

=== step === quiz
## Check: Which claims survive our tests?

Select **every** statement supported by the basil simulations and interactive dial.

::multi-select {"correct":[1,3], "gate":true, "ok":"Well done. Clustering breaks both Student's and Welch's tests, and unequal spread hits hardest when group sizes are also unequal.", "no":"Double-check the skew and Shapiro-Wilk steps: skew barely dented 95% coverage at n = 25, and blind Shapiro-Wilk pre-testing misfires at both small and large n."}
- Hidden clustering breaks both Student's pooled test and Welch's t-test
- Running shapiro.test() first is the safest gate before any large-sample t-test
- Unequal spreads distort Student's false-positive rate most when group sizes are also unequal
- Right-skewed weights at n = 25 per group collapse coverage below 60%
::hint Check whether Welch's test saved us in the shared-trays simulation.
::hint Remember the skewed-weights simulation output at n = 25: coverage was 0.951.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation for t.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html) - default `var.equal = FALSE` (Welch's adjustment) and pooled Student option.
- [R stats documentation for shapiro.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/shapiro.test.html) - Shapiro-Wilk normality test syntax and sample-size limits.
- [Delacre, Lakens, and Leys (2017): Why Psychologists Should by Default Use Welch's t-test Instead of Student's t-test](https://doi.org/10.5334/irsp.82) - why unequal spreads and unequal sample sizes make Welch's test the safer default.
- [Lumley, Diehr, Emerson, and Chen (2002): The Importance of the Normality Assumption in Large Public Health Data Sets](https://doi.org/10.1146/annurev.publhealth.23.100901.140546) - why sample means stay well calibrated despite skewed raw outcomes.
- [Lazic (2010): The Problem of Pseudoreplication in Neuroscientific Studies](https://doi.org/10.1186/1471-2202-11-5) - why treating clustered observations as independent collapses confidence interval coverage.

=== step === complete
## You can rank what breaks a test

You saw the three classic test assumptions bend under identical no-effect rules: right-skewed weights stayed near **95% coverage**, unequal spreads with unequal bay sizes dragged Student's test down to **75.5%**, and shared watering trays collapsed even Welch's test to **60.4%**.

You also practiced diagnosing each flaw in R and picking its safeguard: inspecting skew visually while skipping blind `shapiro.test()` gates, checking group spreads with `tapply()` and keeping Welch's `var.equal = FALSE`, and collapsing equal-size clusters with `aggregate()` to the independent unit.
