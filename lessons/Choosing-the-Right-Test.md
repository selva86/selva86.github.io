---
title: "Choosing Statistical Tests Lesson 1: Choosing the Right Statistical Test"
description: "Match your outcome type and study design to two-sample t.test(), paired t.test(), one-way aov(), or chisq.test() in R using real e-bike fleet tests."
catalog_blurb: "Match study outcomes and designs to the right R hypothesis test."
slug: "Choosing-the-Right-Test"
post_type: "LESSON"
curriculum_id: "4.40.1"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "11"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "1"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: ""
course_next: "Checking-Assumptions-and-What-Breaks-Them.html"
---

=== step === cover
## Choosing the Right Statistical Test

<img src="www/lesson-scenes/Choosing-the-Right-Test.webp" alt="Three pairs of rechargeable battery packs of short, medium, and tall heights linked on a workshop rail, each emerald pack topped with the same small amber cap rising above its tan partner" class="lesson-scene-img">

A city e-bike fleet tests a new regenerative braking firmware on 10 commuter bikes. Each bike rides the same flat loop on a full charge before the update, and again after it.

The analyst drops both columns of battery range into a standard two-sample `t.test()` and reports "no real change" (`p = 0.48`). Yet the workshop logs show that **every single bike gained roughly 3 km**.

How can every bike improve while a standard test calls the result noise?

=== step === concept
## Start with the 10 bikes

Before naming any rule, look directly at the 10 bikes' range in kilometers. Subtract `before_km` from `after_km` to see each bike's change, check the spread with `sd()` (standard deviation), and run the standard two-sample `t.test()` that fooled the analyst.

```r
# Compare battery range (km) before and after firmware update on 10 bikes
before_km <- c(37.4, 42.8, 44.1, 49.5, 51.0, 56.3, 58.9, 61.2, 64.6, 66.8)
after_km  <- c(40.9, 45.6, 47.7, 52.3, 54.4, 59.1, 62.5, 64.2, 68.1, 69.8)
diff_km   <- after_km - before_km
diff_km
#>  [1] 3.5 2.8 3.6 2.8 3.4 2.8 3.6 3.0 3.5 3.0
round(c(mean_before = mean(before_km), mean_after = mean(after_km),
        mean_diff = mean(diff_km), sd_before = sd(before_km)), 2)
#> mean_before  mean_after   mean_diff   sd_before 
#>       53.26       56.46        3.20        9.89
t.test(after_km, before_km)
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  after_km and before_km
#> t = 0.7246, df = 18, p-value = 0.478
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -6.078134 12.478134
#> sample estimates:
#> mean of x mean of y 
#>     56.46     53.26
```

Every bike gained between `2.8` and `3.6` km, with an average gain of `3.20` km. Yet Welch's two-sample `t.test()` (R's default) gives `p = 0.478` because worn packs start near `37` km and fresh packs start near `67` km (standard deviation `sd_before = 9.89` km).

=== step === concept
## Link each bike to itself

<img src="www/lesson-diagrams/Choosing-the-Right-Test/paired-vs-unpaired.svg" alt="Two side-by-side plots of the same 10 e-bikes before and after the firmware update: unpaired points overlap heavily with p = 0.48, while paired lines all slope upward with p less than 0.0001" class="lesson-diagram">

On the left, ignoring which bike belongs to which dot leaves two tall, overlapping piles. On the right, linking each bike to its own before-and-after rides makes every line tilt upward together.

That structure is a **paired design**: the same unit is measured twice. Pass `paired = TRUE` so R subtracts each bike's baseline first, canceling the huge bike-to-bike spread before computing the test.

```r
# Run a paired t-test on the same 10 bikes before and after the update
before_km <- c(37.4, 42.8, 44.1, 49.5, 51.0, 56.3, 58.9, 61.2, 64.6, 66.8)
after_km  <- c(40.9, 45.6, 47.7, 52.3, 54.4, 59.1, 62.5, 64.2, 68.1, 69.8)
t.test(after_km, before_km, paired = TRUE)
#> 
#> 	Paired t-test
#> 
#> data:  after_km and before_km
#> t = 28.945, df = 9, p-value = 3.418e-10
#> alternative hypothesis: true mean difference is not equal to 0
#> 95 percent confidence interval:
#>  2.949909 3.450091
#> sample estimates:
#> mean difference 
#>             3.2 
```

Same 20 numbers, same `3.2` km gap, completely different verdict: `p = 3.418e-10` (less than 0.0001). Running an unpaired test on paired data hid a rock-solid improvement behind differences between the bikes themselves.

=== step === quiz
## Why did the first test miss the gain?

Look back at the 10-bike firmware test. Every bike improved by `2.8` to `3.6` km, yet the first `t.test(after_km, before_km)` returned `p = 0.478`.

What caused that misleading result?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Unpaired t.test() treated all 20 rides as unrelated bikes, so the nearly 10 km bike-to-bike spread swamped the steady 3.2 km gain.", "no":"Look at the spread across bikes: old packs started near 37 km while new packs started near 67 km. Ignoring the bike links buried the 3.2 km shift."}
- Ten bikes is too small a sample for any t-test to detect a 3.2 km change.
- Ignoring bike links let large bike-to-bike variation drown out the consistent 3.2 km gain.
- Passing after_km before before_km flipped the sign and raised the p-value.
::hint Compare `sd_before` (9.89 km) with the gap between the two averages (3.20 km).
::hint Look at what `paired = TRUE` changed: the data values stayed identical, only the link inside each bike was kept.

=== step === tryit
## Try it: pair a chain-wax test

The lab tests whether waxing a bike chain reduces the power (in watts) needed to hold 25 km/h. Six bikes ride the rollers once with a dry chain (`watts_dry`) and once after waxing (`watts_wax`).

Replace `____` to run the matched test for repeated measurements on the same 6 bikes.

```r
# Paired test on the same 6 bikes (watts needed to hold 25 km/h)
watts_dry <- c(182, 198, 211, 224, 236, 249)
watts_wax <- c(176, 189, 204, 216, 231, 240)
t.test(watts_wax, watts_dry, ____)
```

::check {"regex": "^(?=[\\s\\S]*\\bt\\.test\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bpaired\\s*=\\s*(?:FALSE|F)\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print\\s*[(]\\s*(?:(?:stats::)?t\\.test\\s*[(]\\s*(?=[^)]*\\bwatts_wax\\b)(?=[^)]*\\bwatts_dry\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\1\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\2\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)]|(watts_(?:wax|dry))\\s*\\|>\\s*(?:stats::)?t\\.test\\s*[(]\\s*(?![^)]*\\b\\3\\b)(?=[^)]*\\bwatts_(?:wax|dry)\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\4\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\5\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)])\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=(?!=))[ \\t]*)?(?:(?:stats::)?t\\.test\\s*[(]\\s*(?=[^)]*\\bwatts_wax\\b)(?=[^)]*\\bwatts_dry\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\6\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\7\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)]|(watts_(?:wax|dry))\\s*\\|>\\s*(?:stats::)?t\\.test\\s*[(]\\s*(?![^)]*\\b\\8\\b)(?=[^)]*\\bwatts_(?:wax|dry)\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\9\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\10\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)])|(?:(?:stats::)?t\\.test\\s*[(]\\s*(?=[^)]*\\bwatts_wax\\b)(?=[^)]*\\bwatts_dry\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\11\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\12\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)]|(watts_(?:wax|dry))\\s*\\|>\\s*(?:stats::)?t\\.test\\s*[(]\\s*(?![^)]*\\b\\13\\b)(?=[^)]*\\bwatts_(?:wax|dry)\\b)(?=[^)]*\\bpaired\\s*=\\s*(?:TRUE|T)\\b)(?![^)]*\\b(x|y|paired|alternative|var\\.equal|conf\\.level)\\s*=[^)]*\\b\\14\\s*=)(?![^)]*\\b(watts_(?:wax|dry))\\b[^)]*\\b\\15\\b)(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b))(?:\\s*,\\s*(?:(?:[xy]\\s*=\\s*)?watts_(?:wax|dry)\\b|paired\\s*=\\s*(?:TRUE|T)\\b|(?:alternative\\s*=\\s*(?:\\\"(?:two\\.sided|less|greater)\\\"|\\x27(?:two\\.sided|less|greater)\\x27)|var\\.equal\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|conf\\.level\\s*=\\s*(?:0?\\.\\d+|1(?:\\.0+)?)\\b)))*\\s*[)])[ \\t]*->[ \\t]*[A-Za-z.][\\w.]*)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work. Because each bike rode both dry and waxed, paired = TRUE strips out the bike-to-bike differences and reveals a 7.3 watt drop (p = 0.000108), whereas an unpaired test gave p = 0.62.", "no": "Pass the argument that links each bike's dry and waxed rides inside t.test()."}
::hint Because the same 6 bikes appear in both vectors, you need the paired version of `t.test()`.
::hint Add `paired = TRUE` as the third argument inside `t.test()`.
::solution
```r
# Paired test on the same 6 bikes (watts needed to hold 25 km/h)
watts_dry <- c(182, 198, 211, 224, 236, 249)
watts_wax <- c(176, 189, 204, 216, 231, 240)
t.test(watts_wax, watts_dry, paired = TRUE)
```

=== step === concept
## When bikes are not paired

Next week, the fleet compares two tire models on 20 **different** bikes: 10 bikes ride standard tires (`std_km`) and 10 completely separate bikes ride low-drag tires (`lowdrag_km`).

Because position 1 of `std_km` and position 1 of `lowdrag_km` are unrelated bikes, this is an **independent groups** design. Here you keep `paired = FALSE`, which is R's default in `t.test()`.

```r
# Two-sample t-test comparing two separate groups of 10 bikes
std_km     <- c(49.8, 47.5, 50.3, 48.2, 49.1, 47.9, 50.6, 48.7, 49.4, 48.5)
lowdrag_km <- c(51.4, 53.2, 50.9, 52.7, 51.8, 53.0, 51.1, 52.5, 50.6, 52.8)
round(c(mean_std = mean(std_km), mean_low = mean(lowdrag_km),
        gap = mean(lowdrag_km) - mean(std_km)), 2)
#> mean_std mean_low      gap 
#>       49       52        3
t.test(lowdrag_km, std_km)
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  lowdrag_km and std_km
#> t = 6.7648, df = 17.903, p-value = 2.516e-06
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  2.067941 3.932059
#> sample estimates:
#> mean of x mean of y 
#>        52        49
```

The outcome (battery range in kilometers) is a **continuous** number (a numeric measurement you can average), and the two groups do not share bikes. Welch's two-sample `t.test()` fits cleanly and flags the `3` km gap (`p = 2.516e-06`).

=== step === concept
## Why fake pairing breaks the test

What happens if you accidentally pass `paired = TRUE` on two separate groups of bikes? You invent fake pairs out of whatever vector order the values happen to sit in.

<img src="www/lesson-diagrams/Choosing-the-Right-Test/fake-pairing.webp" alt="Three pairs of tan and emerald battery packs clamped with amber brackets on a workshop rail: short tan with tall emerald, equal pair, and tall tan with short emerald" data-caption="Forcing unrelated tan and emerald packs into pairs by position creates bogus gaps that flip direction when one row is reversed." class="lesson-intuition-img">

Watch what happens on two unrelated 6-bike range samples when we keep `set_b` fixed and reverse the order of `set_a` with `rev()`. Adding `$p.value` extracts just the p-value from each `t.test()` result.

```r
# Compare unpaired vs mistakenly paired p-values when vector order changes
set_a <- c(48.0, 51.2, 49.5, 52.8, 47.4, 50.9)
set_b <- c(50.1, 51.5, 50.4, 53.0, 48.9, 52.1)
round(c(
  unpaired_orig = t.test(set_b, set_a)$p.value,
  unpaired_rev  = t.test(set_b, rev(set_a))$p.value,
  paired_orig   = t.test(set_b, set_a, paired = TRUE)$p.value,
  paired_rev    = t.test(set_b, rev(set_a), paired = TRUE)$p.value
), 4)
#> unpaired_orig  unpaired_rev   paired_orig    paired_rev 
#>        0.3438        0.3438        0.0175        0.4646
```

The unpaired test ignores vector order and returns `0.3438` both times. The mistakenly paired test looks significant (`0.0175`) only because those unrelated vector positions happened to line up in the same direction, then jumps to `0.4646` once we reverse `set_a`: nothing changed except that we reversed one vector's order.

=== step === quiz
## Predict what happens when rows are reversed

Suppose two separate groups of commuter bikes (`group_a` and `group_b`) have no link between row 1 of `group_a` and row 1 of `group_b`. You reverse the order of `group_a` before running the code below.

::predict {"correct":1, "gate":true, "code":"t.test(group_b, rev(group_a))$p.value", "ok":"Exactly. With the default paired = FALSE, t.test() compares the two group summaries, so row order never changes the p-value.", "no":"Look at the default argument of t.test(group_b, group_a): paired is FALSE, so individual row positions are never linked."}
- It stays identical to `t.test(group_b, group_a)$p.value`.
- It flips sharply because every pair changes.
- It produces an error because the lengths change.
::hint `rev()` reverses the order of values without adding or removing any bike.
::hint Only a paired test matches row 1 to row 1, row 2 to row 2, and so on.

=== step === concept
## Comparing three groups at once

Now the lab compares wet stopping distance (in meters) across **three** brake pad materials: `Organic`, `Ceramic`, and `Sintered`. Six separate bikes test each pad (18 bikes total).

Switch between `boxplot` and `point` below to inspect all 18 stops before running a test. Notice how tightly each material clusters compared to the gaps between them.

::widget chart-plotter {"data":[{"x":"Organic","y":7.8},{"x":"Organic","y":8.3},{"x":"Organic","y":7.5},{"x":"Organic","y":8.0},{"x":"Organic","y":8.4},{"x":"Organic","y":7.6},{"x":"Ceramic","y":6.8},{"x":"Ceramic","y":7.4},{"x":"Ceramic","y":6.7},{"x":"Ceramic","y":7.1},{"x":"Ceramic","y":7.3},{"x":"Ceramic","y":6.9},{"x":"Sintered","y":6.0},{"x":"Sintered","y":6.5},{"x":"Sintered","y":5.9},{"x":"Sintered","y":6.4},{"x":"Sintered","y":6.6},{"x":"Sintered","y":6.2}],"geoms":["boxplot","point"],"x":"pad","y":"stop_m","code":{"boxplot":"ggplot(pad_plot, aes(x = factor(pad, levels = c(\"Organic\", \"Ceramic\", \"Sintered\")), y = stop_m)) +\n  geom_boxplot(fill = \"#1f7a55\", alpha = 0.25) +\n  labs(x = \"Brake pad\", y = \"Wet stopping distance (m)\")","point":"ggplot(pad_plot, aes(x = factor(pad, levels = c(\"Organic\", \"Ceramic\", \"Sintered\")), y = stop_m)) +\n  geom_point(color = \"#1f7a55\", size = 3, alpha = 0.8) +\n  labs(x = \"Brake pad\", y = \"Wet stopping distance (m)\")"}}

Because `t.test()` can only compare two groups at a time, you might be tempted to run three separate tests: Organic vs Ceramic, Organic vs Sintered, and Ceramic vs Sintered.

=== step === concept
## Why three separate t-tests raise the risk

At a standard 5% significance threshold (`p < 0.05`), each test accepts a 5% chance of flagging noise as real. With 3 groups there are **3 pairs** (and with 4 groups, **6 pairs**).

If you just added the three 5% risks, you might guess 15% (3 x 5%). Because the overlapping pairs reuse the same groups and are not independent, the chance of at least one false alarm lands closer to 11% to 14%.

| Groups | Separate pairs | At least one false alarm |
|---|---|---|
| 2 | 1 pair | 5% |
| 3 | 3 pairs | ~11-14% (depending on group sizes and spread) |
| 4 | 6 pairs | ~18-26% (depending on group sizes and spread) |

To keep that false-alarm risk in check across three or more groups, start with one overall test instead: **one-way Analysis of Variance (ANOVA)** (called "one-way" because there is one grouping variable, here pad material).

=== step === quiz
## How fast do pairs multiply?

You already saw that 3 brake pad types produce 3 pairs, and 4 types produce 6 pairs.

Slide to how many separate two-group pairs you would have to test if you compared **5** brake pad types with individual `t.test()` calls.

::slider-guess {"gate":true, "min":2, "max":15, "step":1, "start":5, "answer":10, "tol":0, "label":"Number of pairs among 5 groups", "unit":" pairs", "ok":"Spot on! Five groups create 10 separate pairs (4 + 3 + 2 + 1). Running one-way ANOVA avoids juggling 10 separate tests and keeps your overall false-alarm rate in check.", "no":"Count every unique combination of 2 groups out of 5: the first group pairs with 4 others, the next with 3 new ones, and so on."}
::hint Start from 4 groups (6 pairs). Adding a 5th group adds 4 brand-new pairs against each of the existing 4 groups.
::hint Add `6 + 4` (or count `4 + 3 + 2 + 1`).

=== step === concept
## Build the brake pad data frame

First store the 18 bike stops in a `pads` data frame using `data.frame()`. Inside it, `rep(..., each = 6)` repeats each pad label six times in a row, and `factor(..., levels = ...)` locks the display order so R does not sort alphabetically to `Ceramic, Organic, Sintered`. Finish with `table(pads$pad)` to check the group counts.

```r
# Build the brake pad data frame and confirm 6 bikes per material
pads <- data.frame(
  pad = factor(rep(c("Organic", "Ceramic", "Sintered"), each = 6),
               levels = c("Organic", "Ceramic", "Sintered")),
  stop_m = c(
    7.8, 8.3, 7.5, 8.0, 8.4, 7.6,
    6.8, 7.4, 6.7, 7.1, 7.3, 6.9,
    6.0, 6.5, 5.9, 6.4, 6.6, 6.2
  )
)
table(pads$pad)
#> 
#>  Organic  Ceramic Sintered 
#>        6        6        6 
```

`table(pads$pad)` confirms all 6 bikes per material (`6`, `6`, `6`, for 18 bikes total) in our locked display order: `Organic`, then `Ceramic`, then `Sintered`.

=== step === concept
## Compute the three pad means with tapply()

With the `pads` data frame built, compute the average wet stopping distance for each brake pad material using `tapply(pads$stop_m, pads$pad, mean)`. It splits `stop_m` by `pad` and applies `mean()` to each group separately.

```r
# Rebuild pads and compute mean stopping distance per brake pad
pads <- data.frame(
  pad = factor(rep(c("Organic", "Ceramic", "Sintered"), each = 6),
               levels = c("Organic", "Ceramic", "Sintered")),
  stop_m = c(
    7.8, 8.3, 7.5, 8.0, 8.4, 7.6,
    6.8, 7.4, 6.7, 7.1, 7.3, 6.9,
    6.0, 6.5, 5.9, 6.4, 6.6, 6.2
  )
)
round(tapply(pads$stop_m, pads$pad, mean), 2)
#>  Organic  Ceramic Sintered 
#>     7.93     7.03     6.27
```

The averages drop steadily across the three materials: `7.93` meters for Organic, `7.03` meters for Ceramic, and `6.27` meters for Sintered. Next, run one overall test to check whether those gaps exceed the scatter inside each pad type.

=== step === concept
## Run one-way ANOVA with aov()

One-way ANOVA fits the model with `aov(stop_m ~ pad, data = pads)`. The formula `stop_m ~ pad` reads as "stopping distance grouped by pad type". Wrapping `aov()` inside `summary()` prints the full test table (without `summary()`, `aov()` prints a brief summary without the F-test or p-value).

```r
# One-way ANOVA across 3 brake pad materials (6 separate bikes each)
pads <- data.frame(
  pad = factor(rep(c("Organic", "Ceramic", "Sintered"), each = 6),
               levels = c("Organic", "Ceramic", "Sintered")),
  stop_m = c(
    7.8, 8.3, 7.5, 8.0, 8.4, 7.6,
    6.8, 7.4, 6.7, 7.1, 7.3, 6.9,
    6.0, 6.5, 5.9, 6.4, 6.6, 6.2
  )
)
summary(aov(stop_m ~ pad, data = pads))
#>             Df Sum Sq Mean Sq F value   Pr(>F)    
#> pad          2  8.351   4.176    42.9 6.23e-07 ***
#> Residuals   15  1.460   0.097                     
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

From the `Mean Sq` column, `F value` divides between-group variation for `pad` (`4.176`) by within-group noise in the `Residuals` row (`0.097`, the leftover scatter inside each pad type), giving `F = 42.9` (using unrounded values).

The `Pr(>F)` column gives the p-value: `p = 6.23e-07`. That tells us at least one pad mean differs from the others; checking which specific pairs differ is a follow-up step covered in a later lesson.

=== step === quiz
## What does this ANOVA p-value tell us?

The one-way ANOVA on `pads` returned `F = 42.9` and `p = 6.23e-07`.

Which conclusion does that single overall result support?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A small p-value from one-way aov() shows that at least one group mean differs from the others; you need a follow-up check to say which specific pairs differ.", "no":"Look back at the overall question aov() asks: it checks whether all group means look equal, not which individual pair is different."}
- Every pair of brake pad materials differs significantly from each other.
- At least one brake pad material has a different mean stopping distance.
- Sintered pads definitely beat Ceramic pads, while Organic matches Ceramic.
::hint One-way ANOVA tests one overall claim about all three group means together.
::hint A single `Pr(>F)` value cannot pinpoint which specific pairs are different.

=== step === concept
## When the outcome is a category

So far every outcome has been a number you can average: kilometers, meters, or watts. Now suppose the dispatch desk logs whether repaired bikes stay on the road (`"Pass"`) or come back within 30 days (`"Return"`).

Try taking the average of five inspection labels with `mean()`.

```r
# Trying to average text labels returns NA
status_ex <- c("Pass", "Pass", "Return", "Pass", "Return")
mean(status_ex)
#> [1] NA
```

R returns `NA` because text labels like `Pass` and `Return` have no numerical average (in an interactive R console, R also prints a warning that the argument is not numeric or logical).

That makes inspection status a **categorical outcome**. Because `t.test()` and `aov()` compare group averages of numbers, neither test applies here.

=== step === quiz
## Check: Spot a Categorical Outcome

Before counting repairs across hubs, check which bike-fleet outcome is categorical and cannot be averaged with `mean()`.

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Pass and Return are text labels, not numbers, so they cannot be averaged with mean(). You count how many bikes fall into each label instead.", "no":"Ask which outcome stores text labels rather than a numeric measurement you can average."}
- Battery range in km
- 30-day inspection status ("Pass" or "Return")
- Wet stopping distance in meters
::hint Two of these options are measurements in kilometers or meters that `mean()` can average.
::hint Look for the option made of category labels rather than numbers.

=== step === concept
## Count categories in a 2-way table

Now look at 150 repaired bikes tracked across three maintenance hubs: `North`, `Central`, and `South`.

Because we already have the summary totals rather than 150 raw rows, we enter them directly with `matrix(..., byrow = TRUE, dimnames = ...)`, which builds the same 2-way grid that `table(hub, status)` makes from raw rows.

```r
# Organize 150-bike 30-day repair totals into a 2-way count table
repairs <- matrix(
  c(42, 8,
    30, 20,
    45, 5),
  nrow = 3, byrow = TRUE,
  dimnames = list(hub = c("North", "Central", "South"), status = c("Pass", "Return"))
)
repairs
#>          status
#> hub       Pass Return
#>   North     42      8
#>   Central   30     20
#>   South     45      5
```

Each hub logged 50 bikes (`42 + 8`, `30 + 20`, and `45 + 5`), and Central already stands out with `20` returns compared to `8` at North and `5` at South. Next, turn those raw counts into row-by-row return rates.

=== step === concept
## Compare return rates across hubs

Raw counts are harder to compare, especially when groups differ in size. Pass `repairs` to `prop.table()` with `margin = 1` to compute proportions within each row (hub), so every hub's `Pass` and `Return` shares add up to `1.00`.

```r
# Convert hub repair counts into within-row proportions
repairs <- matrix(
  c(42, 8,
    30, 20,
    45, 5),
  nrow = 3, byrow = TRUE,
  dimnames = list(hub = c("North", "Central", "South"), status = c("Pass", "Return"))
)
round(prop.table(repairs, margin = 1), 2)
#>          status
#> hub       Pass Return
#>   North   0.84   0.16
#>   Central 0.60   0.40
#>   South   0.90   0.10
```

The return rate gap stands out immediately: Central saw `40%` (`0.40`) of its repairs come back within 30 days, compared with `16%` (`0.16`) at North and `10%` (`0.10`) at South.

=== step === concept
## Compare counts with chisq.test()

Look at the 150 repairs total: 117 passed (`78%`) and 33 returned (`22%`). If every 50-bike hub truly had the same return rate, each hub would average `39` passes and `11` returns.

<img src="www/lesson-diagrams/Choosing-the-Right-Test/observed-vs-expected.webp" alt="Three equal-height tan rack bays on a workshop rail holding emerald bottom sections and amber top sections, crossed near the top by a dashed charcoal line" data-caption="Equal-size hubs split into emerald passes and amber returns; chi-square measures how far amber counts stray from the dashed expected line." class="lesson-intuition-img">

A **chi-square test** (`chisq.test()`) measures how far the observed counts sit from those expected counts. Central had `20` returns instead of `11`, which is nearly double the overall rate.

```r
# Chi-square test comparing 30-day repair outcomes across 3 hubs
repairs <- matrix(
  c(42, 8,
    30, 20,
    45, 5),
  nrow = 3, byrow = TRUE,
  dimnames = list(hub = c("North", "Central", "South"), status = c("Pass", "Return"))
)
ct <- chisq.test(repairs)
ct
#> 
#> 	Pearson's Chi-squared test
#> 
#> data:  repairs
#> X-squared = 14.685, df = 2, p-value = 0.0006473
#> 
round(ct$expected, 1)
#>          status
#> hub       Pass Return
#>   North     39     11
#>   Central   39     11
#>   South     39     11
```

`X-squared = 14.685` with `p = 0.0006473` gives strong evidence that return rates differ across the three hubs. Checking `ct$expected` lets you see the exact baseline (`39` and `11`) that R compared your real counts against.

=== step === quiz
## Check what chisq.test() expects

Complete the rule for choosing a chi-square test on shop log data.

::fill-blank {"gate":true, "prompt":"A chi-square test works on a ___ outcome, using ___ built by table() rather than group averages.", "blanks":["categorical","counts"], "bank":["categorical","counts","continuous","averages"], "ok":"Exactly right. Chi-square compares observed cell counts against expected counts whenever the outcome is made of category labels like Pass and Return.", "no":"Think about why mean() returned NA on Pass and Return: labels cannot be averaged, so you count how many bikes fall into each cell."}
::hint Can you compute a meaningful mean for words like `"Pass"` and `"Return"`?
::hint Look at the `repairs` matrix: every cell holds a whole-number bike tally (`42`, `8`, `30`, `20`, `45`, `5`).

=== step === tryit
## Try it: test three battery suppliers

The lab also tracks 30-day warranty checks across three battery suppliers (`NorthCell`, `MidPack`, and `VoltLine`), recording each pack as `"OK"` or `"Fault"`.

Replace `____` to run the right test on `warranty` and store the result in `warranty_test`.

```r
# 30-day warranty counts across 3 battery suppliers
warranty <- matrix(
  c(44, 6,
    31, 19,
    43, 7),
  nrow = 3, byrow = TRUE,
  dimnames = list(supplier = c("NorthCell", "MidPack", "VoltLine"),
                  status = c("OK", "Fault"))
)
warranty_test <- ____
warranty_test
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\bwarranty_test(?![.\\w])[ \\t]*(?:<<?-|=(?!=))|->>?[ \\t]*warranty_test(?![.\\w])))(?:[ \\t\\r\\n;]+(?![ \\t\\r\\n;])|#[^\\n]*(?=\\n|$)|(?=[wscbp(])(?:(?:warranty_test(?![.\\w])[ \\t]*(?:<-|=(?!=))\\s*(?:(?:stats::)?chisq\\.test\\s*[(]\\s*(?=[^)]*\\bwarranty\\b)(?![^)]*\\bwarranty\\b[^)]*\\bwarranty\\b)(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\1\\s*=)(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))(?:\\s*,\\s*(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)))*\\s*[)]|warranty\\s*\\|>\\s*(?:stats::)?chisq\\.test\\s*[(]\\s*(?![^)]*\\b(?:x\\s*=|warranty\\b))(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\2\\s*=)(?:(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)(?:\\s*,\\s*(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))*)?\\s*[)])|(?:(?:stats::)?chisq\\.test\\s*[(]\\s*(?=[^)]*\\bwarranty\\b)(?![^)]*\\bwarranty\\b[^)]*\\bwarranty\\b)(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\3\\s*=)(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))(?:\\s*,\\s*(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)))*\\s*[)]|warranty\\s*\\|>\\s*(?:stats::)?chisq\\.test\\s*[(]\\s*(?![^)]*\\b(?:x\\s*=|warranty\\b))(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\4\\s*=)(?:(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)(?:\\s*,\\s*(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))*)?\\s*[)])[ \\t]*->[ \\t]*warranty_test(?![.\\w]))|(?:[(]|(?:base::)?print\\s*[(])\\s*(?:warranty_test(?![.\\w])[ \\t]*(?:<-|=(?!=))\\s*(?:(?:stats::)?chisq\\.test\\s*[(]\\s*(?=[^)]*\\bwarranty\\b)(?![^)]*\\bwarranty\\b[^)]*\\bwarranty\\b)(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\5\\s*=)(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))(?:\\s*,\\s*(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)))*\\s*[)]|warranty\\s*\\|>\\s*(?:stats::)?chisq\\.test\\s*[(]\\s*(?![^)]*\\b(?:x\\s*=|warranty\\b))(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\6\\s*=)(?:(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)(?:\\s*,\\s*(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))*)?\\s*[)])|(?:(?:stats::)?chisq\\.test\\s*[(]\\s*(?=[^)]*\\bwarranty\\b)(?![^)]*\\bwarranty\\b[^)]*\\bwarranty\\b)(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\7\\s*=)(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))(?:\\s*,\\s*(?:(?:x\\s*=\\s*)?warranty\\b|(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)))*\\s*[)]|warranty\\s*\\|>\\s*(?:stats::)?chisq\\.test\\s*[(]\\s*(?![^)]*\\b(?:x\\s*=|warranty\\b))(?![^)]*\\b(correct|simulate\\.p\\.value|rescale\\.p|B)\\s*=[^)]*\\b\\8\\s*=)(?:(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b)(?:\\s*,\\s*(?:(?:correct|simulate\\.p\\.value|rescale\\.p)\\s*=\\s*(?:TRUE|FALSE|T|F)\\b|B\\s*=\\s*[1-9]\\d*(?:\\.\\d+)?(?:[eE]\\+?\\d+)?L?\\b))*)?\\s*[)])[ \\t]*->[ \\t]*warranty_test(?![.\\w]))\\s*[)])[ \\t]*(?=[;#\\r\\n]|$)|(?![^;#\\r\\n]*(?:\\bwarranty_test(?![.\\w])[ \\t]*(?:<<?-|=(?!=))|->>?[ \\t]*warranty_test(?![.\\w])))[^ \\t\\r\\n;#][^;#\\r\\n]*(?=[;#\\r\\n]|$))*$", "gate": true, "ok": "Well done. You get X-squared = 12.474 (p = 0.00196), pointing clearly to MidPack having a higher fault rate than expected.", "no": "warranty holds category counts across 3 suppliers, so use the chi-square test function on warranty."}
::hint Because each cell is a count of OK or Fault labels across 3 suppliers, neither `t.test()` nor `aov()` applies.
::hint Assign `chisq.test(warranty)` to `warranty_test`.
::solution
```r
# 30-day warranty counts across 3 battery suppliers
warranty <- matrix(
  c(44, 6,
    31, 19,
    43, 7),
  nrow = 3, byrow = TRUE,
  dimnames = list(supplier = c("NorthCell", "MidPack", "VoltLine"),
                  status = c("OK", "Fault"))
)
warranty_test <- chisq.test(warranty)
warranty_test
```

=== step === concept
## The two-question map

Now that you have run all four tests on real fleet data, put them together into a single map. For these four core tests, every choice starts with two questions: what kind of outcome do you have, and how are your groups structured?

<img src="www/lesson-diagrams/Choosing-the-Right-Test/test-decision-map.svg" alt="Two-question flowchart matching continuous outcomes with 2 independent groups to t.test, 2 paired groups to paired t.test, 3 or more independent groups to aov, and categorical outcomes to chisq.test" class="lesson-diagram">

| Outcome type | Group structure | R function | Fleet example |
|---|---|---|---|
| Continuous | 2 independent groups | `t.test(x, y)` | Standard vs low-drag tires |
| Continuous | 2 paired groups | `t.test(x, y, paired = TRUE)` | Same bikes before vs after firmware |
| Continuous | 3+ independent groups | `aov(y ~ group, data = df)` | Three brake pad materials |
| Categorical | Counts in 2+ groups | `chisq.test(table(...))` | Pass vs Return across three hubs |

This gets you to the right starting test for these four study designs. Checking whether the data meet each test's assumptions (and what backup test to use when they do not) comes next in Lesson 2.

=== step === quiz
## Match each study to its R test

Apply the two-question map to four brand-new questions from the e-bike lab.

::match {"gate":true, "prompt":"Connect each study design to the matching R call.", "pairs":[["Charge time (min) before and after tuning the same 12 bikes","t.test(after, before, paired = TRUE)"],["Top speed (km/h) of 15 steel-frame vs 15 alloy-frame bikes","t.test(steel, alloy)"],["Tread wear (mm) measured across 4 tire brands","aov(wear_mm ~ brand, data = tires)"],["Flat tire (Yes/No) on weekday vs weekend rides","chisq.test(table(day, flat))"]], "ok":"Clean sweep! You read both the outcome type (number vs label) and the design structure (independent, paired, or 3+ groups) correctly across all four studies.", "no":"Take each study one step at a time: ask first whether the outcome is a number or a label, then count the groups and check whether the same bikes appear twice."}
::hint Start by pairing the only Yes/No label outcome with `chisq.test()`.
::hint Look for the clue "same 12 bikes" to spot the paired design, and "4 tire brands" to spot the 3+ group test.

=== step === quiz
## Spot the wrong test mistakes

Select all statements that describe a **wrong** test choice.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Sharp eye. Unpaired tests on paired bikes hide real gains, text outcomes cannot go into aov(), and running three separate t-tests inflates your false-alarm rate. Separate groups of 10 bikes are exactly what two-sample t.test() is built for.", "no":"Check every option against the two-question map. Three of these break a core rule from the fleet studies; one is the exact right choice."}
- Running an unpaired `t.test()` on before-and-after range from the same 10 bikes.
- Passing `"Pass"` and `"Return"` labels directly into `aov()` instead of counting with `table()` for `chisq.test()`.
- Running three separate `t.test()` calls across three bike models instead of starting with `aov()`.
- Running `t.test(lowdrag_km, std_km)` on two separate groups of 10 bikes each.
::hint Remember what went wrong in the firmware, brake pad, and shop return studies.
::hint Ask which option compares a continuous number across 2 genuinely independent groups.

=== step === concept
## Quick habit before running any test

Before typing a test call on a new data frame, glance at the columns with `str()`. One line tells you which columns are numbers (`num`) you can average and which are text labels (`chr` or factor) you must count.

```r
# Inspect column types before choosing a statistical test
ride_log <- data.frame(
  hub = c("North", "Central", "South"),
  range_km = c(52.4, 48.1, 55.0),
  status = c("Pass", "Return", "Pass")
)
str(ride_log)
#> 'data.frame':	3 obs. of  3 variables:
#>  $ hub     : chr  "North" "Central" "South"
#>  $ range_km: num  52.4 48.1 55
#>  $ status  : chr  "Pass" "Return" "Pass"
```

Here `range_km` prints as `num` (a continuous outcome to average), while `status` prints as `chr` (a categorical outcome to count with `table()`) and `hub` is the `chr` grouping column.

Once `str()` confirms the outcome type, pause for five seconds to verify how many groups you have and whether the same unit was measured twice. That habit prevents nearly every test-selection error.

=== step === quiz
## Put the workflow in order

Arrange these four steps in the order you should follow when handed a brand-new study dataset.

::reorder {"gate":true, "prompt":"Drag or move the steps into the right order from first to last.", "ok":"You have the workflow locked in: identify the outcome type first, check the group and pairing structure second, run the matched test third, and read the p-value in context last.", "no":"Before you can decide between paired and unpaired (or count rows for chi-square), you first need to know whether the outcome is numeric or categorical."}
- Check whether the outcome column is continuous (numeric) or categorical (labels).
- Count the groups and check whether the same units are measured more than once.
- Run the matching R test (counting with table() first if categorical).
- Interpret the p-value in light of the study design.
::hint Step 1 looks at the outcome column itself before looking at groups or tests.
::hint Step 4 happens only after R returns a test result.

=== step === concept
## References

::prose-only the sources are text, not a visual

1. [R Documentation: Student's t-Test (t.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)
2. [R Documentation: Fit an Analysis of Variance Model (aov)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html)
3. [R Documentation: Pearson's Chi-squared Test for Count Data (chisq.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html)
4. [UCLA OARC: What statistical analysis should I use? Statistical analyses using R](https://stats.oarc.ucla.edu/r/whatstat/what-statistical-analysis-should-i-usestatistical-analyses-using-r/)

=== step === complete
## You can now match data to the right test

You can now look at a study's outcome type and group structure to choose between two-sample `t.test()`, paired `t.test(..., paired = TRUE)`, one-way `aov()`, and `chisq.test()`.

You also saw why the wrong test misleads: ignoring bike links hid a real 3.2 km firmware gain, fake pairing made row order flip a p-value, and splitting three groups into separate t-tests raised the false-alarm risk. Next in Lesson 2, you will learn how to check each test's assumptions and what to do when those assumptions break.
