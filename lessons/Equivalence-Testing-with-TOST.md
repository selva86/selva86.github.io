---
title: "Choosing Statistical Tests Lesson 6: Equivalence Testing (TOST)"
description: "Prove two groups are practically equivalent using Two One-Sided Tests (TOST) and a 90% confidence interval in base R instead of misreading a large p-value."
catalog_blurb: "Prove practical equivalence using TOST and a 90% confidence interval."
post_type: "LESSON"
curriculum_id: "4.40.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "6"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: "Reporting-Effect-Size-Not-Just-Significance.html"
course_next: ""
target_minutes: "11"
---

=== step === cover
## Equivalence Testing (TOST)

<img src="www/lesson-scenes/Equivalence-Testing-with-TOST.webp" alt="Two cordless-tool battery packs resting on opposite pans of a tilted mechanical balance scale above a wide dashed arc" class="lesson-scene-img">

Maya manages supply for a small cordless-tool workshop. Her current battery pack averages about 60 minutes per charge, and a cheaper vendor offers a replacement they claim lasts just as long.

Before switching a full factory order, Maya runs a quick bench test on a handful of packs from each vendor and checks a standard two-sided t-test. The p-value comes back over 0.30, nowhere near 0.05.

The vendor smiles and says the test proved the packs match, yet Maya notices the new packs averaged several minutes shorter and swung wildly from pack to pack.

Does a non-significant p-value prove the cheaper battery matches the old one, or was her small test just too noisy to tell?

=== step === concept
## What Maya's Pilot Actually Showed

Maya tested 6 packs from her current supplier and 6 packs from the cheaper vendor, Vendor B. Toggle between `boxplot` and `point` below to inspect both the typical runtime and every individual pack.

::widget chart-plotter {"data":[{"x":"Current","y":61},{"x":"Current","y":58},{"x":"Current","y":63},{"x":"Current","y":59},{"x":"Current","y":60},{"x":"Current","y":59},{"x":"Vendor B","y":52},{"x":"Vendor B","y":63},{"x":"Vendor B","y":50},{"x":"Vendor B","y":64},{"x":"Vendor B","y":57},{"x":"Vendor B","y":59}],"geoms":["boxplot","point"],"x":"vendor","y":"minutes"}

The current packs cluster tightly between 58 and 63 minutes (mean 60.0). Vendor B packs swing from 50 to 64 minutes (mean 57.5), a standard deviation more than three times wider (5.68 vs 1.79 minutes).

=== step === concept
## Two Studies, Same Big p-Value

To compare both groups cleanly, put the new vendor first inside `t.test()` so the difference is always **new minus current**: negative means shorter runtime, positive means longer.

Run the code below to compare Maya's noisy 6-pack pilot against a steady simulated 40-pack batch from another supplier, Vendor C. Here `set.seed()` makes the simulation repeatable, `rnorm()` draws normal runtimes, `round()` trims decimals, `unname()` strips labels for clean printing, and `cat()` prints labeled numbers on one line.

After each `t.test()`, `$statistic`, `$parameter`, and `$p.value` pull the t-statistic, Welch `df`, and p-value.

```r
# Compare Maya's noisy pilot and a larger steady batch using two-sided t-tests
current_6 <- c(61, 58, 63, 59, 60, 59)
pilot_6   <- c(52, 63, 50, 64, 57, 59)
t_pilot   <- t.test(pilot_6, current_6)

set.seed(42)
current_40 <- round(rnorm(40, mean = 60, sd = 3.2), 1)
set.seed(13)
vendor_c   <- round(rnorm(40, mean = 59.3, sd = 2.8), 1)
t_c <- t.test(vendor_c, current_40)

cat("Pilot (n=6):     diff =", round(mean(pilot_6) - mean(current_6), 2),
    " t =", round(unname(t_pilot$statistic), 2), " df =", round(unname(t_pilot$parameter), 2), " p =", round(t_pilot$p.value, 3), "\n")
cat("Vendor C (n=40): diff =", round(mean(vendor_c) - mean(current_40), 2),
    " t =", round(unname(t_c$statistic), 2), " df =", round(unname(t_c$parameter), 2), " p =", round(t_c$p.value, 3), "\n")
#> Pilot (n=6):     diff = -2.5  t = -1.03  df = 5.98  p = 0.344 
#> Vendor C (n=40): diff = -0.77  t = -1.04  df = 67.75  p = 0.301 
```

Both tests land near `t = -1.0` and print almost the same non-significant p-value (`0.344` vs `0.301`), yet they tell completely different stories.

Vendor B averaged 2.5 minutes shorter (diff = -2.5), and the small sample (`n = 6` per group) plus unequal spreads shrink the Welch degrees of freedom to `df = 5.98`, while Vendor C averaged just 0.77 minutes shorter (diff = -0.77) across 80 packs (`df = 67.75`).

**Absence of evidence is not evidence of absence:** a large two-sided p-value never separates "practically equal" from "too noisy to tell."

=== step === quiz
## Quick Check: Reading a Large p-Value

Suppose two separate battery vendor tests both return a standard two-sided `p = 0.32`. What can you conclude from those two p-values alone?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. A large two-sided p-value leaves practical equivalence and high noise completely tangled together.", "no":"Not quite. A large two-sided p-value only means the data failed to rule out zero, not that the packs are truly equal or truly worse."}
- Both vendors are proven to match the current battery.
- Neither vendor can differ from the current pack by even 1 minute.
- You cannot tell whether the packs match or the tests were too noisy.
- Both vendors are significantly worse than the current battery.
::hint Ask whether a tiny sample of 6 packs and a steady sample of 40 packs can produce the exact same p-value.

=== step === concept
## Feel How Noise Keeps p Above 0.05

High noise or a small sample shrinks the t-statistic toward zero, even when a real runtime gap exists.

Drag the slider below to move `|t|` (the size of `t`, ignoring the minus sign) upward in `0.05` steps starting at `1.05` (right next to Maya's pilot `|t| = 1.03`), and watch how far it must travel before a two-sided test rejects zero difference.

::widget null-distribution {"tails": 2, "max": 4, "start": 1.05, "label": "observed |t|"}

On the large-sample normal curve, `|t| = 1.05` gives `p = 0.294` (at exact `|t| = 1.03` it is `0.303`, or `0.304` unrounded), and `p` only drops below `0.05` once the slider reaches `2.00` (just past the exact cutoff `1.96`).

With only `df = 5.98` in Maya's pilot, the t-distribution has heavier tails, so `p = 0.344` is even larger and `|t|` must clear an even higher bar.

=== step === concept
## Set the Margin First

To escape that trap, we stop testing for literal zero and first decide how close counts as "the same."

<img src="www/lesson-diagrams/Equivalence-Testing-with-TOST/margin-stops.webp" alt="Close-up of an upright white mechanical balance-scale pointer centered between two bolted-down amber limit-stop brackets flanking a curved deep emerald safe-zone arc and kraft-tan dashed line" data-caption="Bolting down the two amber stops before testing locks the emerald safe zone in place, keeping the goalposts honest." class="lesson-intuition-img">

No two manufacturing batches have the exact same true mean down to the millisecond. Instead of asking "is the difference literally zero?", Maya asks her tool engineers: "How many minutes of difference would customers actually notice on a 60-minute pack?"

They agree that anything within **3 minutes** shorter or longer (`-3` to `+3` minutes) counts as practically the same. That pre-set boundary is called the **equivalence margin**, written `[-delta, +delta]`, where `delta` is `3` here.

You must choose `delta` **before** looking at your test data. Picking the margin after seeing Maya's pilot gap of `-2.5` minutes would let anyone move the goalposts and declare victory.

=== step === concept
## Flip the Null Hypothesis

Standard testing puts "no difference" as the null hypothesis (`H0`). To prove two groups match, we flip the burden of proof so the data must actively rule out every meaningful difference outside `[-3, +3]`.

<img src="www/lesson-diagrams/Equivalence-Testing-with-TOST/h0-flip.svg" alt="Two stacked number lines comparing a standard two-sided t-test with H0 at zero against an equivalence test where H0 covers values at or below minus 3 and at or above plus 3 and H1 covers the inner band from minus 3 to plus 3" class="lesson-diagram">

In the top track, a big p-value leaves you stuck failing to reject `0`. In the bottom track, **both tails are the null hypothesis**: the new pack is assumed too short (`diff <= -3`) or too long (`diff >= +3`) until your data push past both walls into `(-3, +3)`.

=== step === quiz
## Quick Check: The Flipped Null

Complete the rule for how an equivalence test flips the burden of proof.

::fill-blank {"gate":true, "prompt":"In equivalence testing, the null hypothesis assumes the true difference is ___ the margin, so rejecting it means the groups are ___ within [-delta, +delta].", "blanks":["outside","equivalent"], "bank":["outside","equivalent","inside","identical"], "ok":"Exactly. Assuming the difference sits outside the margin means only tight, consistent evidence inside it can prove equivalence.", "no":"Look at the bottom track of the diagram: the amber H0 regions sit past -3 and +3, and the green H1 sits between them."}
::hint Check which side of the -3 and +3 walls belongs to H0 (the assumption you try to reject).

=== step === concept
## Two One-Sided Tests (TOST)

To prove a number lies strictly *between* `-3` and `+3`, you have to clear two separate gates at once. Imagine cutting a replacement shelf to span two fixed brackets: if it is too short it falls through, and if it is too long it will not fit.

Maya's pilot gap of `-2.5` minutes sits right near the `-3` wall and far from `+3`, so both sides need their own check.

With a margin of `[-3, +3]` minutes, **Two One-Sided Tests (TOST)** splits equivalence into two one-sided `t.test()` calls, where `mu` shifts the null cutoff inside `t.test()`:

- **Lower gate**, `p_low` (`mu = -3`, `alternative = "greater"`): tests `H0: diff <= -3` against `H1: diff > -3` (rules out being 3+ minutes shorter).
- **Upper gate**, `p_high` (`mu = +3`, `alternative = "less"`): tests `H0: diff >= +3` against `H1: diff < +3` (rules out being 3+ minutes longer).

Unlike testing two separate claims where you might double p-values to guard against false alarms, here *both* gates must pass together, so checking `max(p_low, p_high) < 0.05` keeps total false-equivalence risk at `alpha = 0.05` without doubling either p-value.

=== step === quiz
## Quick Check: Match Each TOST Piece

Match each part of Maya's TOST setup (`delta = 3` minutes) to the job it performs.

::match {"gate":true, "prompt":"Pair each TOST setting or rule with its meaning:", "pairs":[["mu = -3, greater","Rules out packs running 3 or more min shorter"],["mu = 3, less","Rules out packs running 3 or more min longer"],["max(p_low, p_high) under 0.05","Confirms both equivalence walls were cleared"],["margin [-3, +3]","Largest gap treated as practically the same"]], "ok":"Clean match. Both one-sided walls must fall below 0.05 before you declare equivalence.", "no":"Remember the order new minus current: negative values mean shorter runtime, and positive values mean longer runtime."}
::hint Think about the sign: if a pack runs shorter, diff is negative (near -3). If it runs longer, diff is positive (near +3).

=== step === concept
## Running TOST on Maya's Pilot in Base R

Using `mu = -3` and `mu = 3` in `t.test()`, we run both one-sided gates on Maya's pilot and use `max()` to return the larger of the two p-values.

```r
# Run Two One-Sided Tests on Maya's pilot with margin [-3, +3] minutes
current_6 <- c(61, 58, 63, 59, 60, 59)
pilot_6   <- c(52, 63, 50, 64, 57, 59)

t_low  <- t.test(pilot_6, current_6, mu = -3, alternative = "greater")
t_high <- t.test(pilot_6, current_6, mu =  3, alternative = "less")
p_tost <- max(t_low$p.value, t_high$p.value)

round(c(p_low = t_low$p.value, p_high = t_high$p.value, p_tost = p_tost), 3)
#>  p_low p_high p_tost 
#>  0.422  0.032  0.422 
```

The upper gate clears (`p_high = 0.032`, below `0.05`), so Maya can rule out Vendor B being 3+ minutes *longer*. The lower gate fails badly (`p_low = 0.422`), so she **cannot** rule out Vendor B being 3+ minutes *shorter*.

Because `p_tost = 0.422` stays above `0.05`, the pilot result is **inconclusive** rather than equivalent.

=== step === quiz
## Quick Check: Predict the TOST Decision

Suppose another vendor passes the lower test with `p_low = 0.012` but gets `p_high = 0.084` on the upper test. What does the line below return?

::predict {"correct":2, "gate":true, "code":"p_vals <- c(p_low = 0.012, p_high = 0.084)\nmax(p_vals) < 0.05", "ok":"Spot on. Both bounds must clear 0.05, so a single failing test (0.084) keeps max(p_vals) above 0.05 and returns FALSE.", "no":"Remember: TOST uses max(), not min(). Even one failing gate means equivalence is not proven."}
- TRUE, because 0.012 is well below 0.05.
- FALSE, because max(p_vals) is 0.084, not below 0.05.
- TRUE, because the average of 0.012 and 0.084 is below 0.05.
::hint What number does max(0.012, 0.084) pick before comparing to 0.05?

=== step === concept
## The 90% CI Shortcut (Why Not 95%?)

You do not always have to run two separate `t.test()` calls: a single two-sided **90% confidence interval** gives the exact same TOST verdict.

Start with Maya's pilot. Earlier, her lower gate failed (`p_low = 0.422`) and her upper gate passed (`p_high = 0.032`). Run the block below to pull the matching 90% confidence interval with `$conf.int`.

```r
# Check the 90% CI on Maya's pilot (compare against margin [-3, +3])
current_6 <- c(61, 58, 63, 59, 60, 59)
pilot_6   <- c(52, 63, 50, 64, 57, 59)
cat("Pilot 90% CI:", round(t.test(pilot_6, current_6, conf.level = 0.90)$conf.int, 2), "\n")
#> Pilot 90% CI: -7.23 2.23 
```

The interval runs from `-7.23` to `2.23`: its upper end stays inside `+3` (matching `p_high = 0.032`), while `-7.23` spills far past `-3` (matching `p_low = 0.422`).

Here is why `90%` matches TOST at `alpha = 0.05`: each one-sided test reserves **5%** risk in its own tail, leaving `100% - 5% - 5% = 90%` in the middle. That creates an exact shortcut: **TOST at alpha = 0.05 passes if and only if the two-sided 90% CI sits completely inside** `[-delta, +delta]`.

=== step === concept
## Why a 95% CI Gives the Wrong Answer

A 95% CI puts only 2.5% in each tail, which is stricter than testing each TOST gate at `alpha = 0.05`. Run this simulated 25-pack borderline batch to see a real case where `90%` and `95%` disagree.

```r
# Contrast 90% CI vs 95% CI on a borderline 25-pack batch
set.seed(8)
cur_25  <- round(rnorm(25, mean = 60, sd = 3.0), 1)
test_25 <- round(rnorm(25, mean = 58.6, sd = 3.0), 1)
p_low_25  <- t.test(test_25, cur_25, mu = -3, alternative = "greater")$p.value
p_high_25 <- t.test(test_25, cur_25, mu =  3, alternative = "less")$p.value
cat("Borderline p_low:", round(p_low_25, 3), " p_high:", round(p_high_25, 4), "\n")
cat("90% CI:", round(t.test(test_25, cur_25, conf.level = 0.90)$conf.int, 2), "\n")
cat("95% CI:", round(t.test(test_25, cur_25, conf.level = 0.95)$conf.int, 2), "\n")
#> Borderline p_low: 0.039  p_high: 0 
#> 90% CI: -2.89 0.04 
#> 95% CI: -3.19 0.33 
```

Both one-sided tests pass (`p_low = 0.039`, `p_high = 0` rounded), and the **90% CI** `[-2.89, 0.04]` stays inside `[-3, +3]`. A **95% CI** `[-3.19, 0.33]` spills past `-3` and would falsely fail to conclude equivalence.

=== step === quiz
## Quick Check: Matching Confidence Level

If each of the two one-sided TOST tests uses `alpha = 0.05`, what two-sided confidence level matches TOST exactly?

::slider-guess {"gate":true, "min":70, "max":99, "step":1, "start":95, "answer":90, "tol":0, "label":"Confidence level (%) matching alpha = 0.05 on both one-sided tails", "unit":"%", "ok":"Exactly 90%. Five percent in the lower tail plus five percent in the upper tail leaves 90% in the middle.", "no":"Do not leave it at 95%: a 95% CI puts only 2.5% in each tail, which corresponds to alpha = 0.025 per one-sided test."}
::hint Subtract both 5% tails from 100%.

=== step === concept
## Reading All Three TOST Outcomes

Plotting the 90% confidence interval directly against `[-3, +3]` makes the decision instant. Along with Maya's pilot (Vendor B) and Vendor C, the chart includes a simulated 40-pack batch from **Vendor D** (drawn around 54.6 minutes, noticeably shorter than the 60-minute baseline; computed on the next slide). Every supplier test lands in one of three main outcomes:

<img src="www/lesson-diagrams/Equivalence-Testing-with-TOST/tost-outcomes.svg" alt="Horizontal 90 percent confidence interval chart against the shaded minus 3 to plus 3 minute equivalence zone showing Vendor C inside the zone, Vendor D completely below minus 3, and Vendor B pilot crossing minus 3" class="lesson-diagram">

| 90% CI vs `[-delta, +delta]` | `p_tost` | Two-sided p vs 0 | Conclusion |
|---|---|---|---|
| Completely inside `[-3, +3]` | under `0.05` | usually above `0.05` | **Statistically equivalent** |
| Completely outside `[-3, +3]` | above `0.05` | under `0.10` (usually under `0.05`) | **Non-equivalent** (practically different; statistically different when p < 0.05) |
| Straddles `-3` or `+3` | above `0.05` | either | **Inconclusive** (need more data or less noise) |

Notice the Vendor C interval `[-2.01, +0.46]` and Vendor D interval `[-7.08, -4.44]` come from the full 40-pack batches you are about to run on the next slide.

=== step === concept
## Check Vendor C and Vendor D in Base R

Run TOST on both 40-pack suppliers against the same `current_40` baseline to reproduce every number from the outcome chart.

```r
# Run TOST on Vendor C (equivalent) and Vendor D (different) with margin [-3, +3]
set.seed(42); current_40 <- round(rnorm(40, mean = 60, sd = 3.2), 1)
set.seed(13); vendor_c   <- round(rnorm(40, mean = 59.3, sd = 2.8), 1)
set.seed(99); vendor_d   <- round(rnorm(40, mean = 54.6, sd = 3.1), 1)

c_low  <- t.test(vendor_c, current_40, mu = -3, alternative = "greater")$p.value
c_high <- t.test(vendor_c, current_40, mu =  3, alternative = "less")$p.value
c_ci90 <- t.test(vendor_c, current_40, conf.level = 0.90)$conf.int

d_low  <- t.test(vendor_d, current_40, mu = -3, alternative = "greater")$p.value
d_high <- t.test(vendor_d, current_40, mu =  3, alternative = "less")$p.value
d_ci90 <- t.test(vendor_d, current_40, conf.level = 0.90)$conf.int

cat("Vendor C: p_tost =", round(max(c_low, c_high), 3), " 90% CI =", round(c_ci90, 2), "\n")
cat("Vendor D: p_tost =", round(max(d_low, d_high), 3), " 90% CI =", round(d_ci90, 2), "\n")
#> Vendor C: p_tost = 0.002  90% CI = -2.01 0.46 
#> Vendor D: p_tost = 1  90% CI = -7.08 -4.44 
```

Remember that Vendor C had almost the exact same two-sided p-value (`0.301`) as Maya's noisy pilot (`0.344`). With TOST, the verdict splits cleanly: Vendor C passes (`p_tost = 0.002`, 90% CI `-2.01` to `0.46` inside `[-3, +3]`), while Vendor D fails (`p_tost = 1`, rounded up from `0.9996`, 90% CI `-7.08` to `-4.44` completely below `-3`).

=== step === quiz
## Quick Check: Classify These 90% CIs

With an equivalence margin of `[-3, +3]` minutes, select **every** statement that correctly classifies the result.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Great eye. Equivalence requires the entire 90% CI to stay inside [-3, +3]; merely touching zero never proves equivalence.", "no":"Check each interval against both walls (-3 and +3). If any part spills outside -3 while still inside +3, the result is inconclusive."}
- 90% CI [-1.8, +0.9]: Statistically equivalent
- 90% CI [-5.2, +0.4]: Statistically equivalent because it contains 0
- 90% CI [-6.5, -3.4]: Statistically different
- 90% CI [-4.1, +2.0]: Inconclusive
::hint Compare both endpoints of each interval against -3 and +3 rather than only checking 0.

=== step === concept
## When a Significant Gap Is Still Equivalent

With huge samples, even a tiny runtime gap can produce a tiny two-sided p-value and look "statistically significant." Run this simulated 200-pack comparison against **Vendor T** (a steady supplier drawn slightly below 60 minutes) to see how TOST checks whether the whole 90% CI still sits inside `[-3, +3]`. Here `signif(..., 2)` keeps 2 significant digits.

```r
# Large sample (n = 200 per group): tiny real gap that is still practically equivalent
set.seed(7)
current_200 <- round(rnorm(200, mean = 60.0, sd = 3.0), 1)
vendor_t    <- round(rnorm(200, mean = 58.9, sd = 3.0), 1)

t_two  <- t.test(vendor_t, current_200)
t_tost <- max(
  t.test(vendor_t, current_200, mu = -3, alternative = "greater")$p.value,
  t.test(vendor_t, current_200, mu =  3, alternative = "less")$p.value
)
ci90_t <- t.test(vendor_t, current_200, conf.level = 0.90)$conf.int
cat("p_two_sided =", signif(t_two$p.value, 2), " p_tost =", signif(t_tost, 2), " 90% CI =", round(ci90_t, 2), "\n")
#> p_two_sided = 1e-07  p_tost = 3.8e-06  90% CI = -2.13 -1.14 
```

Here the two-sided test rejects zero (`p = 1e-07`, which is `0.0000001`), yet the entire 90% CI (`-2.13` to `-1.14`) sits inside `[-3, +3]` and `p_tost = 3.8e-06` (`0.0000038`). The new pack truly runs a bit shorter, and the gap is still **statistically equivalent** (practically trivial) under Maya's 3-minute margin.

=== step === quiz
## Quick Check: Order the TOST Workflow

Drag these four steps into the order you should run them for a clean equivalence test.

::reorder {"gate":true, "prompt":"Arrange the TOST workflow from first step to last step:", "ok":"Exact sequence. Locking the margin first keeps the test honest before you run both gates, take max(p_low, p_high), and decide.", "no":"Start with the design decision you must make before seeing any numbers, then run the two one-sided checks, take their maximum, and decide last."}
- Fix the equivalence margin [-delta, +delta] before looking at the data
- Run both one-sided t-tests against -delta and +delta (or compute the 90% CI)
- Take p_tost = max(p_low, p_high)
- Conclude equivalence only if p_tost < 0.05 (the 90% CI sits strictly inside the margin)
::hint Which step must happen before you even open the dataset?

=== step === tryit
## Hands-On: Test Vendor E With TOST

Maya samples 12 standard packs (`std_12`) and 12 cheaper Eco packs (`eco_12`), still using margin `[-3, +3]` minutes (`eco_12 - std_12`).

The lower bound test `t_low` is already written for you. Fill in the two `____` blanks so `t_high` runs the upper one-sided `t.test()` against `+3`, and `ci_90` extracts the two-sided 90% confidence interval via `$conf.int`.

```r
# Run TOST for eco_12 - std_12 against margin [-3, +3] minutes
std_12 <- c(58.8, 60.1, 57.0, 57.3, 62.4, 58.1, 62.6, 61.2, 59.9, 58.0, 58.3, 59.3)
eco_12 <- c(57.1, 59.9, 58.0, 60.5, 60.0, 62.5, 59.2, 59.1, 59.0, 60.5, 59.5, 61.3)

t_low  <- t.test(eco_12, std_12, mu = -3, alternative = "greater")
t_high <- ____
ci_90  <- ____

cat("p_low:", round(t_low$p.value, 5), "p_high:", round(t_high$p.value, 5), "\n")
cat("90% CI:", round(ci_90, 2), "\n")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(t_low|t_high|ci_90)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*t_low[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?t\\.test\\s*[(]\\s*(?=(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,5}\\s*std_12\\s*,(?:[^),]*,){0,5}\\s*eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*mu\\s*=\\s*-3(?:\\.0+)?\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*alternative\\s*=\\s*(?:\"greater\"|'greater')\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*,(?:[^),]*,){0,5}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*,(?:[^),]*,){0,5}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*mu\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*mu\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*alternative\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*alternative\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*paired\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*paired\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*-3(?:\\.0+)?|alternative\\s*=\\s*(?:\"greater\"|'greater')|conf\\.level\\s*=\\s*(?:0?\\.950*|95/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))(?:\\s*,\\s*(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*-3(?:\\.0+)?|alternative\\s*=\\s*(?:\"greater\"|'greater')|conf\\.level\\s*=\\s*(?:0?\\.950*|95/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))){1,6}\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*t_high[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?t\\.test\\s*[(]\\s*(?=(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,5}\\s*std_12\\s*,(?:[^),]*,){0,5}\\s*eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*mu\\s*=\\s*\\+?3(?:\\.0+)?\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*alternative\\s*=\\s*(?:\"less\"|'less')\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*,(?:[^),]*,){0,5}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*,(?:[^),]*,){0,5}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*mu\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*mu\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*alternative\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*alternative\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*paired\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*paired\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*\\+?3(?:\\.0+)?|alternative\\s*=\\s*(?:\"less\"|'less')|conf\\.level\\s*=\\s*(?:0?\\.950*|95/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))(?:\\s*,\\s*(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*\\+?3(?:\\.0+)?|alternative\\s*=\\s*(?:\"less\"|'less')|conf\\.level\\s*=\\s*(?:0?\\.950*|95/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))){1,6}\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci_90[ \\t]*(?:<-|=)[ \\t]*(?:(?=(?:base::)?(?:unname|as\\.numeric|c)\\s*[(]\\s*(?:stats::)?t\\.test\\s*[(][^()]*[)]\\s*\\$\\s*conf\\.int\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:base::)?(?:unname|as\\.numeric|c)\\s*[(]\\s*|(?=(?:stats::)?t\\.test\\s*[(][^()]*[)]\\s*\\$\\s*conf\\.int[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:stats::)?t\\.test\\s*[(]\\s*(?=(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,5}\\s*std_12\\s*,(?:[^),]*,){0,5}\\s*eco_12\\s*(?:,|[)]))(?=(?:[^),]*,){0,6}\\s*conf\\.level\\s*=\\s*(?:0?\\.90*|90/100)\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:x\\s*=\\s*)?eco_12\\s*,(?:[^),]*,){0,5}\\s*(?:x\\s*=\\s*)?eco_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*(?:y\\s*=\\s*)?std_12\\s*,(?:[^),]*,){0,5}\\s*(?:y\\s*=\\s*)?std_12\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*mu\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*mu\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*alternative\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*alternative\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*var\\.equal\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*paired\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*paired\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?!(?:[^),]*,){0,6}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*,(?:[^),]*,){0,5}\\s*conf\\.level\\s*=\\s*[^,)]+\\s*(?:,|[)]))(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*(?:0|0\\.0+)|alternative\\s*=\\s*(?:\"two\\.sided\"|'two\\.sided')|conf\\.level\\s*=\\s*(?:0?\\.90*|90/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))(?:\\s*,\\s*(?:x\\s*=\\s*eco_12|y\\s*=\\s*std_12|eco_12|std_12|mu\\s*=\\s*(?:0|0\\.0+)|alternative\\s*=\\s*(?:\"two\\.sided\"|'two\\.sided')|conf\\.level\\s*=\\s*(?:0?\\.90*|90/100)|var\\.equal\\s*=\\s*(?:FALSE|F|TRUE|T)|paired\\s*=\\s*(?:FALSE|F))){1,6}\\s*[)]\\s*\\$\\s*conf\\.int(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Both one-sided p-values fall far below 0.05 (Welch default: p_low = 0.00005, p_high = 0.00036; 90% CI [-0.87, 1.47]), proving Vendor E is practically equivalent within [-3, +3] minutes.", "no":"Keep eco_12 first and std_12 second. Set t_high with mu = 3 and alternative = \"less\", and set ci_90 using conf.level = 0.90 followed by $conf.int."}
::hint Mirror t_low for the upper wall: replace -3 with 3 and "greater" with "less".
::hint For ci_90, run a two-sided t.test(eco_12, std_12, conf.level = 0.90) and append $conf.int to pull out just the two endpoints.
::solution
```r
# Complete TOST check for eco_12 - std_12 against margin [-3, +3] minutes
std_12 <- c(58.8, 60.1, 57.0, 57.3, 62.4, 58.1, 62.6, 61.2, 59.9, 58.0, 58.3, 59.3)
eco_12 <- c(57.1, 59.9, 58.0, 60.5, 60.0, 62.5, 59.2, 59.1, 59.0, 60.5, 59.5, 61.3)

t_low  <- t.test(eco_12, std_12, mu = -3, alternative = "greater")
t_high <- t.test(eco_12, std_12, mu = 3, alternative = "less")
ci_90  <- t.test(eco_12, std_12, conf.level = 0.90)$conf.int

cat("p_low:", round(t_low$p.value, 5), "p_high:", round(t_high$p.value, 5), "\n")
cat("90% CI:", round(ci_90, 2), "\n")
```

=== step === concept
## References

::prose-only the sources are cited text links, not a visual

- [Lakens, D. (2017). Equivalence Tests: A Practical Primer for t Tests, Correlations, and Meta-Analyses. Social Psychological and Personality Science](https://doi.org/10.1177/1948550617697177)
- [Lakens, D., Scheel, A. M., & Isager, P. M. (2018). Equivalence Testing for Psychological Research: A Tutorial. Advances in Methods and Practices in Psychological Science](https://doi.org/10.1177/2515245918770963)
- [Schuirmann, D. J. (1987). A Comparison of the Two One-Sided Tests Procedure and the Power Approach for Assessing the Equivalence of Average Bioavailability. Journal of Pharmacokinetics and Biopharmaceutics](https://doi.org/10.1007/BF01068419)
- [R stats::t.test() Documentation (ETH Zurich)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)

=== step === complete
## You Can Test for Equivalence

You now know why a large two-sided p-value never separates a real match from a noisy sample, and how TOST flips the null hypothesis using a pre-set margin `[-delta, +delta]`.

In base R, running `t.test()` at `mu = -delta` (`alternative = "greater"`) and `mu = delta` (`alternative = "less"`) matches checking whether the two-sided 90% CI (`conf.level = 0.90`) stays inside `[-delta, +delta]`.

That lets you label any comparison as **equivalent**, **different**, or **inconclusive**, and spot rare large-sample cases that are both different from zero and practically equivalent.
