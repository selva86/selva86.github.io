---
title: "Experiment Trustworthiness Lesson 1: The A/A Test"
description: "Learn why teams run A/A tests before trusting an experiment tool, why a single p < 0.05 result is an expected 5% false positive, and how to simulate repeated A/A runs in R."
catalog_blurb: "Spot platform bugs by checking whether false positives stay near 5%."
post_type: "LESSON"
curriculum_id: "3.40.1"
webr: true
mathjax: true
lesson_access: "free"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "1"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_prev: ""
course_next: "Sample-Ratio-Mismatch.html"
target_minutes: "12"
difficulty: "beginner"
---

=== step === cover
## The A/A Test

<img src="www/lesson-scenes/The-A-A-Test.webp" alt="A minimalist balance scale holding two identical train-ticket cards, tilted slightly downward on the right with a small amber spark above the right card." class="lesson-scene-img">

RailHop, a regional train-ticket app, just rebuilt the tool that splits commuters into test groups. Before running real feature tests, the team runs a dry run: 2,000 commuters go to Group A, 2,000 go to Group B, and both groups see the exact same ticket-booking page.

A week later, the dashboard flashes green: **192 bookings in Group A (9.6%)** versus **235 bookings in Group B (11.75%)**, with `p = 0.032`.

How can two identical pages produce a statistically significant winner, and how do you tell normal luck from a broken test tool?

=== step === concept
## Identical Pages, Zero Real Lift

<img src="www/lesson-diagrams/The-A-A-Test/aa-vs-ab-setup.svg" alt="Comparison diagram showing a regular A/B test serving two different pages versus an A/A test serving the exact same page to both groups, where the true difference is zero." class="lesson-diagram">

In a regular A/B test, Group A sees the old page and Group B sees a new page. A winning number there could be a real improvement, random noise, or a bug in the tool.

Here, RailHop showed both groups the exact same page, so the true difference in booking rate is exactly `0`. Running an experiment where both groups receive identical experiences is called an **A/A test**. Teams run it before launching real experiments to check that their splitter, booking tracker, and analysis code behave honestly.

=== step === quiz
## What a Flagged Gap Means

RailHop showed the exact same booking page to both groups, and Group B logged `235` bookings versus `192` in Group A (`p = 0.032`). What do you know for sure?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Because both pages are identical, there is no real page effect. That leaves two possibilities: pure chance or a bug in tracking or assignment.", "no":"Look at what both groups actually saw. Identical pages cannot create a real layout lift, and one significant result on its own does not yet prove the tool is broken."}
- Group B has a better page design that lifted bookings.
- The traffic splitter is definitely broken and must be scrapped today.
- There is no true page effect, so the gap is either pure luck or a platform bug.
::hint Ask yourself: could a page difference cause a gap when both groups saw the exact same page?
::hint Think about whether a single `p = 0.032` result can happen even when a test tool works properly.

=== step === concept
## Testing One A/A Result in R

Let us reproduce the exact check RailHop's dashboard ran. In R, `prop.test()` compares two booking counts (`192` and `235`) out of two group sizes (`2000` and `2000`), and adding `$p.value` pulls out just the p-value from the test result.

```r
# Test RailHop's single A/A result (192 vs 235 bookings out of 2,000 each)
res <- prop.test(c(192, 235), c(2000, 2000))
res$p.value
#> [1] 0.03151201
```

Rounded to three decimals, that is `p = 0.032`, right below the standard `0.05` cutoff. Because the true difference is `0`, calling this result significant is a **false positive** (also called a **Type I error**): claiming a real difference exists when none does.

=== step === quiz
## Name the Error

Complete this sentence about RailHop's result.

::fill-blank {"gate":true, "prompt":"In an A/A test, the true difference between groups is ___. When prop.test() returns a p-value below ___, it triggers a ___ (also called a Type I error).", "blanks":["zero","0.05","false positive"], "bank":["zero","0.05","false positive","0.50","real lift","missing value"], "ok":"Exactly. With a true difference of zero, any result below the 0.05 cutoff is a false positive.", "no":"Match each slot to its role: what is the true gap between identical pages, what is the standard p-value cutoff, and what do we call a fake winner?"}
::hint Both groups saw the same booking page, so the true effect cannot be positive or negative.
::hint The standard significance threshold compares the p-value against 0.05.

=== step === concept
## Why 5% Still Happens by Chance

So RailHop hit a false positive. How often does that happen on a tool that actually works?

Setting a significance cutoff of \(\alpha = 0.05\) accepts a small false-alarm rate so you can still spot real changes later. Even on a completely healthy platform where nothing differs between groups, random luck leaving a few dozen more commuters booking in one group than the other will push `p` below `0.05` about **1 time in every 20 tests** (5%).

| Number of healthy A/A tests | Expected false positives at \(\alpha = 0.05\) |
|---|---|
| 20 tests | about 1 |
| 100 tests | about 5 |
| 500 tests | about 25 |

That is why a single `p = 0.032` result does **not** prove RailHop's new splitter is broken. One unlucky draw can happen on any working tool. To check whether the tool itself is faulty, you have to watch the **rate** of false positives across many A/A tests.

=== step === widget
## Feel What 5% Looks Like

One A/A test gives you only one outcome, so it hides the long-run rate. In the simulator below, each "game" stands for **10 independent A/A tests** on a healthy platform, where every test has a 5% chance of crossing `p < 0.05` by luck alone.

Click **Run 100** and then **Run 1,000**. Watch how often pure chance produces **3 or more false positives** (a 30%+ rate) out of 10 tests:

::widget luck-simulator {"trials": 10, "p": 0.05, "observed": 3, "unit": "false positives", "seed": 42}

Most batches of 10 land on `0` or `1` false positive. Reaching `3` or more by luck alone is rare: roughly 1% of the time in the simulation (and about 1.2% in exact math).

=== step === quiz
## Estimate the Healthy Rate

Combining the 0.05 cutoff with what you just saw, predict a healthy platform's long-run result.

::slider-guess {"gate":true, "min":0, "max":50, "step":1, "start":25, "answer":5, "tol":2, "label":"On a healthy platform, what percentage of 500 A/A tests should return p below 0.05?", "unit":" percent", "ok":"Spot on. With an alpha cutoff of 0.05, a healthy platform triggers false positives roughly 5% of the time (around 25 out of 500 tests).", "no":"Remember the cutoff: when both groups are truly identical, how often does pure luck slip below alpha = 0.05?"}
::hint Convert the significance cutoff `0.05` into a percentage.
::hint On a healthy platform, the false-positive rate matches `alpha` rather than jumping toward 25% or 50%.

=== step === concept
## Simulate One A/A Pair in R

Now let us build that check in R. Start with just **one** simulated A/A test at RailHop's traffic (2,000 commuters per group) and roughly matching RailHop's ~10% baseline rate (`0.10`).

`rbinom(1, 2000, 0.10)` draws one random count of bookings out of 2,000 commuters when each commuter has a 10% chance of booking. Calling it twice with the same `0.10` mimics two identical pages.

```r
# Simulate one healthy A/A test (2,000 commuters per group, 10% true rate)
set.seed(7)
book_a <- rbinom(1, 2000, 0.10)
book_b <- rbinom(1, 2000, 0.10)
c(a = book_a, b = book_b)
#>   a   b 
#> 203 190
prop.test(c(book_a, book_b), c(2000, 2000))$p.value
#> [1] 0.5238358
```

With `set.seed(7)`, Group A happened to get `203` bookings and Group B got `190`, giving `p = 0.524` (no alarm).

=== step === tryit
## Test One New A/A Pair

Another dry run at RailHop logs `188` bookings in Group A and `224` bookings in Group B, each out of `2,000` commuters.

Use `prop.test()` on those two counts and sizes, extract its `$p.value` into `p_val`, and store in `flagged` whether `p_val` is strictly below the `0.05` cutoff. Click **Check** when ready.

```r
# Test a new RailHop A/A pair (188 vs 224 out of 2,000 each)
p_val <- ____
flagged <- ____
p_val
flagged
```

::check {"regex": "^(?=[\\s\\S]*\\bp_val\\b)(?=[\\s\\S]*\\bflagged\\b)(?=[\\s\\S]*\\bprop\\.test\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*(p_val|flagged)[ \\t]*(?:<-|=)(?!=)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)\\1[ \\t]*(?:<-|=)(?!=))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*flagged[ \\t]*(?:<-|=)(?!=)[^\\n#;]*\\bp_val\\b(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)p_val[ \\t]*(?:<-|=)(?!=))(?=(?:[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*p_val[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:188(?:\\.0+)?\\s*,\\s*224(?:\\.0+)?|224(?:\\.0+)?\\s*,\\s*188(?:\\.0+)?)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*2000(?:\\.0+)?\\s*,\\s*2000(?:\\.0+)?\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)](?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)|[(][ \\t]*(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:188(?:\\.0+)?\\s*,\\s*224(?:\\.0+)?|224(?:\\.0+)?\\s*,\\s*188(?:\\.0+)?)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*2000(?:\\.0+)?\\s*,\\s*2000(?:\\.0+)?\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*[)](?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)|[(][ \\t]*(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:188(?:\\.0+)?\\s*,\\s*224(?:\\.0+)?|224(?:\\.0+)?\\s*,\\s*188(?:\\.0+)?)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*2000(?:\\.0+)?\\s*,\\s*2000(?:\\.0+)?\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)](?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*[)])(?=[ \\t]*(?:;|#|\\n|$))|[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:188(?:\\.0+)?\\s*,\\s*224(?:\\.0+)?|224(?:\\.0+)?\\s*,\\s*188(?:\\.0+)?)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*2000(?:\\.0+)?\\s*,\\s*2000(?:\\.0+)?\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)]|[(][ \\t]*(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:188(?:\\.0+)?\\s*,\\s*224(?:\\.0+)?|224(?:\\.0+)?\\s*,\\s*188(?:\\.0+)?)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*2000(?:\\.0+)?\\s*,\\s*2000(?:\\.0+)?\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*[)])(?=[ \\t]*(?:;|#|\\n|$))(?!(?:;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)\\2(?:[ \\t]*(?:<-|=)(?!=)|\\$p\\.value[ \\t]*(?:<-|=)(?!=)|\\x5B\\x5B[^\\n\\x5D]*\\x5D\\x5D[ \\t]*(?:<-|=)(?!=)))(?:;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)p_val[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:\\2(?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)|[(][ \\t]*\\2(?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*[)])(?=[ \\t]*(?:;|#|\\n|$))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*flagged[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:p_val[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_val|[(][ \\t]*(?:p_val[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_val)[ \\t]*[)])(?=[ \\t]*(?:;|#|\\n|$)))[\\s\\S]*$", "gate": true, "ok": "Nice work! With 188 vs 224 out of 2,000 each, p = 0.0687, so flagged is FALSE. It did not cross the 0.05 cutoff.", "no": "Check both blanks: p_val should call prop.test() on c(188, 224) and c(2000, 2000) with `$p.value` (or pull `$p.value` from a saved test result), and flagged should test whether p_val is strictly less than 0.05."}
::hint Call `prop.test()` with a vector of the two booking counts first and a vector of the two group sizes second, then append `$p.value`.
::hint Use `<` (strictly less than) to compare `p_val` to `0.05` and store the logical result in `flagged`.
::solution
```r
# Test a new RailHop A/A pair (188 vs 224 out of 2,000 each)
p_val <- prop.test(c(188, 224), c(2000, 2000))$p.value
flagged <- p_val < 0.05
p_val
#> [1] 0.06866215
flagged
#> [1] FALSE
```

=== step === quiz
## Count False Positives in One Line

Before repeating 500 times, predict what this shortcut returns when you feed it a small vector of five p-values:

::predict {"correct":2, "gate":true, "code":"p_vals <- c(0.03, 0.42, 0.81, 0.01, 0.25)\nmean(p_vals < 0.05)", "ok":"Yes! p_vals < 0.05 gives TRUE, FALSE, FALSE, TRUE, FALSE. R treats TRUE as 1 and FALSE as 0, so mean() returns 2 / 5 = 0.4.", "no":"First count how many of those five numbers are below 0.05, then divide that count by the total length of the vector (5)."}
- 0.2
- 0.4
- 2.0
::hint `p_vals < 0.05` returns a `TRUE`/`FALSE` vector of length 5; check which entries are smaller than `0.05`.
::hint In R, `mean()` of a logical vector computes the fraction of `TRUE` values.

=== step === concept
## Repeat 500 Times: Healthy Platform

Now wrap that one-pair check inside a `for` loop to run **500 healthy A/A tests**. First, `numeric(n_sims)` creates a placeholder vector of 500 zeros so R has a slot to store each run's p-value.

```r
# Simulate 500 healthy A/A tests (both groups truly 10%)
set.seed(101)
n_sims <- 500
n_per_group <- 2000
p_vals <- numeric(n_sims)
for (i in 1:n_sims) {
  xa <- rbinom(1, n_per_group, 0.10)
  xb <- rbinom(1, n_per_group, 0.10)
  p_vals[i] <- prop.test(c(xa, xb), c(n_per_group, n_per_group))$p.value
}
mean(p_vals < 0.05)
#> [1] 0.046
sum(p_vals < 0.05)
#> [1] 23
```

Out of 500 identical-page runs, **23 tests (4.6%)** returned `p < 0.05`, hovering right around the 5% rate you expect when nothing is wrong.

=== step === concept
## What a Broken Platform Looks Like

Now suppose a tracking bug silently drops 15% of Group B's logged bookings, so Group A logs `10%` while Group B logs only `8.5%` even though both groups saw the exact same page.

```r
# Simulate 500 broken A/A tests (Group B drops from 10% to 8.5%)
set.seed(101)
n_sims <- 500
n_per_group <- 2000
p_broken <- numeric(n_sims)
for (i in 1:n_sims) {
  xa <- rbinom(1, n_per_group, 0.10)
  xb <- rbinom(1, n_per_group, 0.085)
  p_broken[i] <- prop.test(c(xa, xb), c(n_per_group, n_per_group))$p.value
}
mean(p_broken < 0.05)
#> [1] 0.358
sum(p_broken < 0.05)
#> [1] 179
```

Instead of staying near 5%, the false-positive rate shoots up to **35.8%** (`179` of `500` runs).

=== step === concept
## Comparing Healthy and Broken p-Values

<img src="www/lesson-diagrams/The-A-A-Test/healthy-vs-broken-pvalues.svg" alt="Two stacked histograms on identical axes comparing 500 simulated A/A test p-values: the healthy platform stays roughly flat with 23 of 500 (4.6 percent) below 0.05, while a broken tracker piles up on the left with 179 of 500 (35.8 percent) below 0.05." class="lesson-diagram">

The two stacked histograms above place all 500 simulated `p`-values from `0` to `1` along the horizontal axis. On a healthy platform, every `p`-value from `0` to `1` is roughly equally likely, so the top histogram stays roughly flat with `23` of `500` (`4.6%`) in the leftmost orange bar below `0.05`.

With the broken tracker in the bottom histogram, `p`-values pile up sharply on the left: `179` of `500` (`35.8%`) fall below `0.05`. Notice the flip side too: **one** A/A test alone would miss this 15% logging bug about **64% of the time**, because `p` still lands at or above `0.05` in the other `321` of `500` runs.

=== step === quiz
## Order the Diagnostic Workflow

Put these four steps in the right order to validate an experimentation platform using A/A tests.

::reorder {"gate":true, "prompt":"Drag the steps into the order you run them from start to finish:", "ok":"Great sequence! Serving identical experiences comes first, testing and summarizing the p-value rate come next, and comparing against 5% drives the decision.", "no":"Start with how you set up the traffic split, then compute p-values, summarize their rate below 0.05, and compare that rate to the healthy 5% baseline."}
- Send both Group A and Group B the exact same experience.
- Run prop.test() on each split and save its p-value.
- Calculate the fraction of tests with p below 0.05.
- Compare that rate to 5% and investigate if it spikes far above.
::hint You cannot compute a p-value until both groups have experienced the identical setup.
::hint Only after calculating the overall false-positive rate do you compare it against 5% and decide whether to investigate.

=== step === tryit
## Simulate a Broken Logging Tracker

Now test an even worse tracking bug at RailHop: Group A still logs `10%` of commuters, while Group B's broken tracker silently drops bookings down to **8%** (`0.08`).

Fill in both blanks below: update Group B's booking probability in `rbinom()`, and compute the share of the 300 simulated tests with a p-value strictly below `0.05` inside `fp_rate`. Click **Check** to verify your simulation.

```r
# Simulate 300 broken A/A tests (Group B logs 8% instead of 10%)
set.seed(12)
n_sims <- 300
n_per_group <- 2000
p_vals <- numeric(n_sims)
for (i in 1:n_sims) {
  xa <- rbinom(1, n_per_group, 0.10)
  xb <- rbinom(1, n_per_group, ____)
  p_vals[i] <- prop.test(c(xa, xb), c(n_per_group, n_per_group))$p.value
}
fp_rate <- ____
fp_rate
```

::check {"regex": "^(?=[\\s\\S]*\\bfp_rate\\b)(?=[\\s\\S]*\\bprop\\.test\\b)(?=[\\s\\S]*\\brbinom\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*(fp_rate|n_sims|n_per_group|p_vals)[ \\t]*(?:<-|=)(?!=)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)\\1[ \\t]*(?:<-|=)(?!=))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*fp_rate[ \\t]*(?:<-|=)(?!=)[^\\n#;]*\\bp_vals\\b(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)p_vals[ \\t]*(?:<-|=)(?!=))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*set\\.seed[ \\t]*[(][ \\t]*12[ \\t]*[)](?=[ \\t]*(?:;|#|\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*n_sims[ \\t]*(?:<-|=)(?!=)[ \\t]*300(?:\\.0+)?(?=[ \\t]*(?:;|#|\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*n_per_group[ \\t]*(?:<-|=)(?!=)[ \\t]*2000(?:\\.0+)?(?=[ \\t]*(?:;|#|\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*p_vals[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:base::)?numeric[ \\t]*[(][ \\t]*(?:n_sims|300(?:\\.0+)?)[ \\t]*[)](?=[ \\t]*(?:;|#|\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]+in[ \\t]+(?:1:n_sims|1:300|seq_len[(][ \\t]*(?:n_sims|300)[ \\t]*[)]|seq_along[(][ \\t]*p_vals[ \\t]*[)])[ \\t]*[)][ \\t]*\\{(?=(?:(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^}]*\\n(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)xa[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n_per_group|2000(?:\\.0+)?)[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?0?\\.10*[ \\t]*[)](?=[ \\t]*(?:;|#|\\n|\\}|$))(?!(?:;(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^\\n}]*\\n(?:[^}]*\\n)?(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)xa[ \\t]*(?:<-|=)(?!=)))(?=(?:(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^}]*\\n(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)xb[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n_per_group|2000(?:\\.0+)?)[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?0?\\.080*[ \\t]*[)](?=[ \\t]*(?:;|#|\\n|\\}|$))(?!(?:;(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^\\n}]*\\n(?:[^}]*\\n)?(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)xb[ \\t]*(?:<-|=)(?!=)))(?=(?:(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^}]*\\n(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)p_vals\\x5Bi\\x5D[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:xa\\s*,\\s*xb|xb\\s*,\\s*xa)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*(?:n_per_group|2000(?:\\.0+)?)\\s*,\\s*(?:n_per_group|2000(?:\\.0+)?)\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)](?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)|[(][ \\t]*(?:stats::)?prop\\.test\\s*[(]\\s*(?:x\\s*=\\s*)?c\\s*[(]\\s*(?:xa\\s*,\\s*xb|xb\\s*,\\s*xa)\\s*[)]\\s*,\\s*(?:n\\s*=\\s*)?c\\s*[(]\\s*(?:n_per_group|2000(?:\\.0+)?)\\s*,\\s*(?:n_per_group|2000(?:\\.0+)?)\\s*[)](?:\\s*,\\s*correct\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*[)](?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D))(?=[ \\t]*(?:;|#|\\n|\\}|$))(?!(?:;(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*|[^\\n}]*\\n(?:[^}]*\\n)?(?:[^#\"\\x27\\n;}]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;}]*)*;)*[ \\t]*)p_vals\\x5Bi\\x5D[ \\t]*(?:<-|=)(?!=)))[^}]*\\}(?:;(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\"\\x27\\n;]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#\"\\x27\\n;]*)*;)*[ \\t]*)fp_rate[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)][ \\t]*/[ \\t]*(?:n_sims|300|length[ \\t]*[(][ \\t]*p_vals[ \\t]*[)]))|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)][ \\t]*/[ \\t]*(?:n_sims|300|length[ \\t]*[(][ \\t]*p_vals[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*<[ \\t]*0?\\.050*|0?\\.050*[ \\t]*>[ \\t]*p_vals)[ \\t]*[)][ \\t]*/[ \\t]*(?:n_sims|300|length[ \\t]*[(][ \\t]*p_vals[ \\t]*[)]))[ \\t]*[)])(?=[ \\t]*(?:;|#|\\n|$)))[\\s\\S]*$", "gate": true, "ok": "You caught it! With Group B logging 8% instead of 10%, the false-positive rate spikes to 56.3%, over eleven times higher than the healthy 5% baseline.", "no": "Keep set.seed(12), n_sims <- 300, n_per_group <- 2000, and Group A at 0.10. Set the Group B probability inside rbinom() to 0.08, and compute fp_rate as the fraction of p_vals strictly less than 0.05."}
::hint Put `0.08` as the third argument to `rbinom()` on the `xb` line.
::hint Reuse the `mean()` logical-comparison shortcut you predicted earlier to calculate the share of `p_vals` below `0.05`.
::solution
```r
# Simulate 300 broken A/A tests (Group B logs 8% instead of 10%)
set.seed(12)
n_sims <- 300
n_per_group <- 2000
p_vals <- numeric(n_sims)
for (i in 1:n_sims) {
  xa <- rbinom(1, n_per_group, 0.10)
  xb <- rbinom(1, n_per_group, 0.08)
  p_vals[i] <- prop.test(c(xa, xb), c(n_per_group, n_per_group))$p.value
}
fp_rate <- mean(p_vals < 0.05)
fp_rate
#> [1] 0.5633333
```

=== step === concept
## One Rule of Thumb Before You Launch

Here is how to read A/A test results before trusting any new experimentation tool:

- **One flagged A/A test** (`p < 0.05`): possible by pure luck (about 5% of the time), so inspect logs and re-run rather than assuming a real lift or scrapping the tool immediately.
- **Repeated A/A tests near 5%**: good evidence that false positives match your `0.05` cutoff.
- **Repeated A/A tests far above 5%**: strong signal of a broken splitter, tracking bug, or analysis error: pause real launches until you find it.

A/A testing checks the false-positive rate, but a buggy splitter can also send too many commuters to one side even before you look at bookings. Checking that split ratio comes up next in this course.

=== step === quiz
## Spot the True Statements

Select **all** statements that are true about A/A tests at the `0.05` cutoff.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Identical pages guarantee zero true effect (so p below 0.05 is a false positive), and a healthy platform hovers near 5% across repeated runs.", "no":"Re-check both extremes: a single p below 0.05 does not prove a bug, and a single A/A test often misses a real 15% logging drop."}
- Because both pages are identical, any p below 0.05 result is guaranteed to reflect no real page effect: a false positive from pure luck or a platform bug.
- A single p = 0.032 A/A result proves the experimentation platform is broken.
- On a healthy platform, repeated A/A tests flag p below 0.05 roughly 5% of the time.
- One A/A test alone will always catch a 15% booking drop in Group B.
::hint Remember what our 500-run broken-tracker simulation showed: `p` stayed at or above `0.05` in about 64% of runs even when Group B lost 15% of its logged bookings.
::hint Ask which two statements accurately describe the healthy false-positive rate and the meaning of `p < 0.05` on identical pages.

=== step === quiz
## Match Each Result to Its Action

Match each A/A test outcome (at `alpha = 0.05`) to the right conclusion.

::match {"gate":true, "prompt":"Pair each observation with the decision it supports:", "pairs":[["1 A/A test gives p = 0.032","Expected occasionally; do not panic or assume a lift"],["500 A/A tests give 4.6% with p below 0.05","Healthy false-positive rate; proceed with checks"],["500 A/A tests give 35.8% with p below 0.05","Broken platform or tracking bug; pause launches"]], "ok":"All three matched cleanly. You now judge the false-positive rate across repeated runs rather than reacting blindly to a single p-value.", "no":"Compare each rate to the expected 5% cutoff, and remember that a single test can swing by chance."}
::hint A single `p = 0.032` happens roughly once in every 20 healthy runs.
::hint `4.6%` sits right beside `5%`, whereas `35.8%` is more than seven times too high.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments, Chapter 19: The A/A Test](https://doi.org/10.1017/9781108653985.025). Cambridge University Press.
- Kohavi, R., Tang, D., and Xu, Y. [ExperimentGuide companion site](https://experimentguide.com/). Official notes and resources for online controlled experiments.
- R Core Team. [R Documentation: prop.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html). Two-sample test for equality of proportions and continuity correction details.
- Diez, D., Cetinkaya-Rundel, M., and Barr, C. D. [OpenIntro Statistics](https://www.openintro.org/os). Foundations for inference, p-values, and Type I errors.

=== step === complete
## Lesson Complete

You can now explain why teams run an A/A test before trusting an experimentation platform and why a single `p < 0.05` result is an expected ~5% false positive (Type I error), not proof of a real lift or automatic proof of a broken tool.

You also simulated repeated A/A tests in R using `rbinom()` and `prop.test()` to verify whether a platform's false-positive rate hovers near 5% (healthy) or spikes sharply above 5% (broken tracker or assignment bug).
