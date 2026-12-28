---
title: "Experimentation Lesson 1: Designing Experiments for Power"
description: "Size an A/B test before launch by balancing Type I error, Type II error, statistical power, and minimum detectable lift in base R."
catalog_blurb: "Balance false alarms, missed wins, and sample size before launching."
post_type: "LESSON"
curriculum_id: "6.170.1"
course_id: "ds-experimentation"
course_title: "Experimentation"
course_lesson: "1"
course_total: "7"
course_landing: "R-Experimentation-Course.html"
course_prev: ""
course_next: "Variance-Reduction-with-CUPED.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "13"
---

=== step === cover
## Designing Experiments for Power
<img src="www/lesson-scenes/Designing-Experiments-for-Power.webp" alt="A magnifying lens hovering over a small stack of four library hold books, three kraft tan books beneath one deep emerald green book with a small amber bookmark." class="lesson-scene-img">

A city library app sends a plain email whenever a requested book reaches the hold shelf. Normally, 30% of readers pick up their book within five days.

In a two-week pilot, 200 readers got the plain email (60 pickups, 30%) and 200 got a friendlier reminder with a shelf map (70 pickups, 35%). The comparison came back at `p = 0.29`, so the team nearly scrapped the new reminder.

Did the friendly reminder actually fail, or was a 400-reader pilot simply too small to see a real gain?

=== step === concept
## Two Mistakes Any A/B Test Can Make

Before you launch a test, you do not know whether the new reminder truly helps. That leaves two possible worlds and two possible decisions, giving four outcomes.

<img src="www/lesson-diagrams/Designing-Experiments-for-Power/error-matrix.svg" alt="A 2 by 2 grid comparing true reality against the test decision. When there is no real lift, shipping the reminder is a Type I error (alpha). When there is a real lift, keeping the plain email is a Type II error (beta), and shipping the reminder is statistical power (1 minus beta)." class="lesson-diagram">

- A **Type I error** is a false alarm: there is no real lift, yet random noise pushes `p < 0.05` and you ship a dud. Its rate is called **alpha**.
- A **Type II error** is a missed win: the reminder truly helps, yet noise leaves `p >= 0.05` and you throw away a real gain. Its rate is called **beta**.
- **Statistical power** (`1 - beta`) is the probability of catching a real lift when it truly exists. Product teams usually aim for at least 80% power before launch.

The fourth outcome is simply keeping the plain email when there is no real lift.

=== step === quiz
## Spot the Mistake

Suppose the new reminder truly lifts library pickups from 30% to 35%. Your pilot returns `p = 0.29`, so the team keeps the plain email.

Which outcome from the grid just happened?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! A real lift existed (30% to 35%), yet the test failed to catch it and the team kept the old email. That missed win is a Type II error (beta).", "no":"Ask two questions: did a real lift exist in this scenario, and what decision did the team make?"}
- Type I error (a false alarm)
- Type II error (a missed win)
- Statistical power (a caught win)
- Correctly kept the plain email
::hint The prompt tells you the true lift really exists: pickups jumped from 30% to 35%.
::hint A Type I error ships a dud; a Type II error kills a real improvement.

=== step === concept
## How Alpha Sets the False-Alarm Rate

Start by checking the error teams already cap in advance: false alarms (`alpha`).

When teams set `alpha = 0.05`, they are choosing a false-alarm budget in advance. If the new reminder actually does nothing (both groups sit at 30%), roughly 5% of tests will still cross `p < 0.05` by pure luck.

Run 500 fake **A/A tests (both groups identical at 30%)** below with `n = 200` readers **per arm (per group)**. We pass `correct = FALSE` so `prop.test()` leaves off its default small-sample tweak and matches the formula inside `power.prop.test()`, which we will use shortly to skip the loop.

```r
# Simulate 500 A/A tests where both reminders truly get 30% pickups
set.seed(42)         # reproducible random draws
n <- 200
null_p <- numeric(500) # empty slot for 500 p-values
for (i in 1:500) {
  ctrl <- rbinom(1, n, 0.30)
  trt  <- rbinom(1, n, 0.30)
  null_p[i] <- prop.test(c(ctrl, trt), c(n, n), correct = FALSE)$p.value # extracts just the p-value from prop.test()
}
mean(null_p < 0.05)
#> [1] 0.05
```

Because R counts `TRUE` as 1 and `FALSE` as 0, `mean(null_p < 0.05)` gives the fraction of the 500 runs that fell below 0.05. Exactly 25 of those 500 no-difference tests (`0.05`, or 5%) triggered a false alarm (right on 5% with this seed; another seed wobbles slightly).

=== step === quiz
## Predict the False-Alarm Rate

Using the exact same 500 simulated A/A p-values (`null_p`) from the step above, suppose the team loosens its decision cutoff from `0.05` to `0.10`.

What should `mean(null_p < 0.10)` print?

::predict {"correct":2, "gate":true, "code":"mean(null_p < 0.10)", "ok":"Yes! With no real effect, p-values spread evenly between 0 and 1, so loosening alpha to 0.10 roughly doubles false alarms to about 10% (here 46 of 500, or 0.092).", "no":"Remember how alpha works under no real lift: raising the cutoff lets more lucky spikes pass as significant."}
- Still about 0.05 (sample size did not change)
- About 0.10 (roughly double the false alarms)
- About 0.025 (roughly half the false alarms)
- About 0.50 (a coin flip)
::hint Under no real difference, a p-value is just as likely to land between 0.05 and 0.10 as between 0.00 and 0.05.
::hint A looser cutoff makes it easier, not harder, for pure noise to trigger a ship decision.

=== step === quiz
## Guess the Pilot Power First

False alarms only cover the no-lift world. Now suppose the new reminder truly lifts pickups from 30% to 35%: before we simulate it, guess how often a 200-per-arm pilot actually catches that gain.

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":50, "answer":19, "tol":5, "label":"Estimated power (%) for n = 200 per arm (30% vs 35%, alpha = 0.05)", "unit":"%", "ok":"Great intuition! At 200 readers per arm, the test only catches a 5-point lift about 19% of the time (18.6% exact).", "no":"A 200-per-arm sample wobbles widely around 30%, so far less than half of real +5-point runs clear the cutoff."}
::hint Most teams guess 50%, yet a 200-per-arm test is far worse than a coin flip.
::hint Think about how wide a 200-person sample wobbles around 30% compared to a +5 percentage-point lift.

=== step === concept
## Estimate Power by Simulating the Real Lift

Now test that guess directly. Flip the simulation so control stays at `0.30`, treatment moves to the real lift `0.35`, and count how many of 500 pilots beat `p < 0.05`.

```r
# Simulate 500 tests when the new reminder truly lifts pickups to 35%
set.seed(42)
n <- 200
alt_p <- numeric(500)
for (i in 1:500) {
  ctrl <- rbinom(1, n, 0.30)
  trt  <- rbinom(1, n, 0.35)
  alt_p[i] <- prop.test(c(ctrl, trt), c(n, n), correct = FALSE)$p.value
}
c(caught = mean(alt_p < 0.05), missed = mean(alt_p >= 0.05))
#> caught missed 
#>  0.192  0.808
```

With only 200 readers per arm, the pilot caught a genuine 5-point gain just **19.2%** of the time (the exact formula gives 18.6%; our 500-run simulation landed slightly higher by random luck). The other **80.8%** of the time, the team threw away a better reminder.

=== step === quiz
## Connect Power and Beta

Complete the rule for any experiment whose true lift really exists.

::fill-blank {"gate":true, "prompt":"If a planned test has 20% statistical power, its Type II error rate (beta) is ___%, meaning it will miss the real lift in roughly ___ out of every 5 identical runs.", "blanks":["80","4"], "bank":["80","4","20","1","5"], "ok":"Spot on! Power and beta always add to 100%, so 20% power leaves 80% missed wins (4 out of every 5 runs).", "no":"Remember that power equals 1 - beta, so the two rates must sum to 100%."}
::hint Subtract power (20%) from 100% to find beta.
::hint What is 80% of 5 runs?

=== step === concept
## Why Small Samples Bury a Real Lift

Why did our 200-per-arm pilot miss four times out of five? With a small sample, random luck creates a wide spread in the observed difference between reminders.

<img src="www/lesson-diagrams/Designing-Experiments-for-Power/sampling-overlap.svg" alt="Two stacked panels showing sampling distributions of the observed lift in percentage points. At n = 200 per arm, wide curves overlap heavily and the alpha = 0.05 cutoff sits at +9.2 percentage points, leaving only 18.6% power and 81.4% beta. At n = 1,377 per arm, narrow curves separate, the cutoff moves down to +3.5 percentage points, power rises to 80.0%, and beta drops to 20.0%." class="lesson-diagram">

- At **n = 200 per arm** (top panel), random noise is so wide that an observed shift must pass **+9.2 percentage points** or drop below **-9.2** to clear `prop.test()`'s default **two-sided** `p < 0.05` (which checks for extreme moves in either direction). Because a true +5-point lift sits well inside that -9.2 to +9.2 band, most runs fall short.
- At **n = 1,377 per arm** (bottom panel, the exact 80%-power sample size we will calculate shortly), noise shrinks so the cutoff drops to **+3.5 percentage points** (or **-3.5**). Now 80% of real +5-point runs clear the bar cleanly.

Our pilot observed +5 points (`70/200 - 60/200`) and got `p = 0.29` because a 200-per-arm sample is too noisy to tell whether the reminder failed or truly lifted pickups by +5 points.

=== step === tryit
## Simulate a Larger Library Test

Test what happens when the library collects far more readers before deciding (300 simulated pilots run fast in the browser, and `n = 1400` sits just above `1,377`). Fill in the two `____` blanks below to raise `n` from `200` to `1400` per arm and compute `power_est` as the share of 300 simulated pilots where `pvals < 0.05`.

```r
# Raise n from 200 to 1400 and estimate power across 300 simulated pilots
set.seed(123)
n <- ____
pvals <- numeric(300)
for (i in 1:300) {
  ctrl <- rbinom(1, n, 0.30)
  trt  <- rbinom(1, n, 0.35)
  pvals[i] <- prop.test(c(ctrl, trt), c(n, n), correct = FALSE)$p.value
}
power_est <- mean(pvals < ____)
power_est
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*power_est[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*power_est[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*power_est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpvals\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pvals[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bfor[ \\t]*[(][\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*power_est[ \\t]*(?:<-|=)[\\s\\S]*(?:^|\\n)[^#\\n]*\\bfor[ \\t]*[(])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:(?:1400(?:\\.0+)?L?|1\\.4e\\+?0?3)(?![0-9.])|[(][ \\t]*(?:(?:1400(?:\\.0+)?L?|1\\.4e\\+?0?3)(?![0-9.]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pvals[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?numeric[ \\t]*[(][ \\t]*300(?:\\.0+)?L?(?![0-9.])[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?numeric[ \\t]*[(][ \\t]*300(?:\\.0+)?L?(?![0-9.])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bfor[ \\t]*[(][^)#\\n]*\\bin[ \\t]+(?:1L?[ \\t]*:[ \\t]*300(?:\\.0+)?L?(?![0-9.])|seq_len[ \\t]*[(][ \\t]*300(?:\\.0+)?L?(?![0-9.])[ \\t]*[)])[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\brbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?0?\\.30*(?![0-9.])[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\brbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?0?\\.350*(?![0-9.])[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bprop\\.test[ \\t]*[(])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*power_est[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:300(?:\\.0+)?L?(?![0-9.])|length[ \\t]*[(][ \\t]*pvals[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*<[ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])|(?:0?\\.050*|5e-0?2)(?![0-9.])[ \\t]*>[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:300(?:\\.0+)?L?(?![0-9.])|length[ \\t]*[(][ \\t]*pvals[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! With 1,400 readers per arm, 236 of 300 simulated pilots caught the lift (0.787, right beside the exact formula value of 0.807).", "no":"Set n <- 1400 at the top and use mean(pvals < 0.05) for power_est after the for loop."}
::hint Replace the first ____ with 1400 (no comma inside R numbers).
::hint Replace the second ____ with the significance threshold 0.05.
::solution
```r
# Raise n from 200 to 1400 and estimate power across 300 simulated pilots
set.seed(123)
n <- 1400
pvals <- numeric(300)
for (i in 1:300) {
  ctrl <- rbinom(1, n, 0.30)
  trt  <- rbinom(1, n, 0.35)
  pvals[i] <- prop.test(c(ctrl, trt), c(n, n), correct = FALSE)$p.value
}
power_est <- mean(pvals < 0.05)
power_est
#> [1] 0.7866667
```

=== step === concept
## Solve for Sample Size With power.prop.test()

Guessing `n` inside a loop takes time. Base R's `power.prop.test()` solves the same two-group proportion math in one line.

Five inputs link together: `n`, the two rates (`p1` and `p2`), `sig.level` (alpha), and `power`. Supply the known values and leave out the single parameter you want R to solve for (because `sig.level` defaults to 0.05, pass `sig.level = NULL` explicitly if you ever want to solve for alpha).

```r
# Solve for the sample size per arm to hit 80% power (30% vs 35%)
plan80 <- power.prop.test(p1 = 0.30, p2 = 0.35, sig.level = 0.05, power = 0.80)
c(exact_n = plan80$n, per_arm = ceiling(plan80$n), total = 2 * ceiling(plan80$n))
#>  exact_n  per_arm    total 
#> 1376.299 1377.000 2754.000
```

Watch two common traps right here. First, always round **up** with `ceiling()` so you never dip below 80% power. Second, `n` is **per arm**, so the library needs `2 * 1377 = 2754` readers total (about 14 weeks at the pilot's pace of 200 per arm every two weeks).

=== step === tryit
## Size a 90% Power Test

Suppose the library director wants even fewer missed wins: **90% power** (only a 10% chance of missing a real gain from 30% to 35% at `alpha = 0.05`). Fill in the two `____` blanks to solve with `power.prop.test()` and round **up** into `n_per_arm`.

```r
# Find sample size per arm for 90% power (30% vs 35%, alpha = 0.05)
plan90 <- power.prop.test(p1 = 0.30, p2 = 0.35, sig.level = 0.05, power = ____)
n_per_arm <- ____(plan90$n)
n_per_arm
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan90[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*plan90[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_per_arm[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n_per_arm[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_per_arm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bplan90\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*plan90[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan90[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?power\\.prop\\.test[ \\t]*[(](?:(?=(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp1[ \\t]*=[ \\t]*0?\\.30*(?![0-9.]))(?=(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp2[ \\t]*=[ \\t]*0?\\.350*(?![0-9.]))|(?=(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp1[ \\t]*=[ \\t]*0?\\.350*(?![0-9.]))(?=(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp2[ \\t]*=[ \\t]*0?\\.30*(?![0-9.])))(?=(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bpower[ \\t]*=[ \\t]*0?\\.90*(?![0-9.]))(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bsig[a-z.]*[ \\t]*=(?![ \\t]*(?:0?\\.050*|5e-0?2)(?![0-9.])))(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bpow[a-z.]*[ \\t]*=(?![ \\t]*0?\\.90*(?![0-9.])))(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bn[ \\t]*=(?![ \\t]*NULL\\b))(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\ba[a-z.]*[ \\t]*=[ \\t]*[\\x22\\x27]o)(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp1[ \\t]*=(?!(?:[ \\t]*0?\\.30*(?![0-9.])|[ \\t]*0?\\.350*(?![0-9.]))))(?!(?:[ \\t]*|(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))+[ \\t]*)\\bp2[ \\t]*=(?!(?:[ \\t]*0?\\.30*(?![0-9.])|[ \\t]*0?\\.350*(?![0-9.]))))(?:[^#,\\n)]*(?:[,\\n]|#[^\\n]*\\n))*[^#,\\n)]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_per_arm[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ceiling[ \\t]*[(][ \\t]*plan90\\$n[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?ceiling[ \\t]*[(][ \\t]*plan90\\$n[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact! Moving from 80% to 90% power raises the requirement from 1,377 to 1,842 readers per arm (3,684 total).", "no":"Pass power = 0.90 to power.prop.test() (leaving n out) and wrap plan90$n in ceiling() to round up."}
::hint Ninety percent power is written as the decimal 0.90.
::hint Use ceiling() rather than round() or floor() so power stays at or above 90%.
::solution
```r
# Find sample size per arm for 90% power (30% vs 35%, alpha = 0.05)
plan90 <- power.prop.test(p1 = 0.30, p2 = 0.35, sig.level = 0.05, power = 0.90)
n_per_arm <- ceiling(plan90$n)
n_per_arm
#> [1] 1842
```

=== step === concept
## Minimum Detectable Effect When Traffic Is Fixed

Often you cannot wait 14 weeks for an 80%-power test. Instead, traffic is fixed, and you ask a different question: given my budget `n`, what is the smallest real lift I can reliably catch?

That smallest catchable lift is the **minimum detectable effect (MDE)**. Pass `n`, `p1`, `sig.level`, and `power`, and leave `p2` out:

```r
# Solve for the smallest p2 each budget can catch with 80% power
mde_pilot <- power.prop.test(n = 200, p1 = 0.30, sig.level = 0.05, power = 0.80)
mde_sprint <- power.prop.test(n = 1000, p1 = 0.30, sig.level = 0.05, power = 0.80)
round(c(pilot_p2 = mde_pilot$p2, sprint_p2 = mde_sprint$p2), 3)
#>  pilot_p2 sprint_p2 
#>     0.435     0.359
```

Look how honest that check is:
- The 200-per-arm pilot could only spot a **+13.5 percentage-point jump** (30% to 43.5%) with 80% power. No polite reminder moves pickups that much.
- A larger 1,000-per-arm run lowers the MDE to **+5.9 percentage points** (30% to 35.9%), much closer to reality.

=== step === quiz
## Match Each Knob to Its Role

Match each input in `power.prop.test()` to what it represents when you plan a test.

::match {"gate":true, "prompt":"Pair each function argument with its plain-English meaning.", "pairs":[["sig.level","False-alarm budget (alpha)"],["power","Chance to catch a real lift (1 - beta)"],["n","Sample size in each arm, not total"],["p2 (omitted)","Solves for minimum detectable rate"]],"ok":"Clean sweep! Knowing all four roles lets you solve for either required sample size or your budget's MDE.", "no":"Look at each argument name carefully: n is per group, sig.level is alpha, and omitting p2 solves for MDE."}
::hint sig.level controls Type I errors; power is 1 minus Type II errors.
::hint In power.prop.test(), n is the count per arm, so you double it for total traffic.

=== step === concept
## Smaller Lifts Cost Four Times as Much Traffic

Now that you know each argument's role, watch how fast the tradeoffs move your plan, starting with target lift.

Halving the lift you want to detect hits sample size hard. Run the loop below to see how required `n` per arm climbs as the target lift shrinks from `+10` to `+5` to `+2.5` percentage points (all at 80% power and `alpha = 0.05`).

```r
# Required n per arm for 80% power as the target lift halves
lifts <- c(0.40, 0.35, 0.325) # target p2 rates
n_needed <- numeric(length(lifts))
for (i in seq_along(lifts)) { # loop over positions 1, 2, 3
  n_needed[i] <- ceiling(power.prop.test(p1 = 0.30, p2 = lifts[i], sig.level = 0.05, power = 0.80)$n)
}
names(n_needed) <- paste0("+", (lifts - 0.30) * 100, " pp")
n_needed
#>  +10 pp   +5 pp +2.5 pp 
#>     356    1377    5395
```

Notice the **square-law cost**: cut the target lift in half (`+10` to `+5`, then `+5` to `+2.5` points), and the required sample roughly **quadruples** (`356` to `1,377` to `5,395` readers per arm).

Random error shrinks by a factor of the square root of the sample-size jump (quadrupling `n` cuts noise in half), so halving the target lift takes roughly four times the readers.

=== step === concept
## Tightening Alpha Lowers Power

What happens when traffic stays fixed at `n = 200` (`30%` vs `35%`) and you change your false-alarm budget (`alpha`) instead? Run the loop below across three `alpha` choices to see.

```r
# Power of the n = 200 pilot across three alpha choices
alphas <- c(0.01, 0.05, 0.10)
pwr <- numeric(length(alphas))
for (i in seq_along(alphas)) {
  pwr[i] <- round(power.prop.test(n = 200, p1 = 0.30, p2 = 0.35, sig.level = alphas[i])$power, 3)
}
names(pwr) <- paste0("alpha_", alphas)
pwr
#> alpha_0.01 alpha_0.05  alpha_0.1 
#>      0.065      0.186      0.282
```

- At `alpha = 0.01`, power drops to **6.5%** (`0.065`): a stricter p-value bar blocks false alarms, but also blocks real wins in a small pilot.
- At `alpha = 0.05`, power sits at **18.6%** (`0.186`): fewer than one in five real wins clear the bar.
- At `alpha = 0.10`, power rises to **28.2%** (`0.282`), still low, while doubling the false-alarm budget to 10%.

Notice that `alpha` and power move in the **same direction**: tighten `alpha` and power drops; loosen `alpha` and power rises.

=== step === widget
## Watch Power Climb With Sample Size

Loosening `alpha` barely rescued a 200-per-arm pilot, so keep `alpha = 0.05` and watch the third lever, sample size `n`, climb in the chart below. Every point comes directly from `power.prop.test(p1 = 0.30, p2 = 0.35, sig.level = 0.05)` across sample sizes from `200` to `2,000` readers per arm.

Switch between **line** and **bar** below. On **line**, watch power climb steeply from **18.6%** at `n = 200`, cross **80%** near `n = 1,400` (`80.7%`), and flatten toward **90%** near `n = 1,842` (`89.3%` at `1,800`, `92.2%` at `2,000`).

Switch to **bar** to compare every labeled sample size side by side, then click **Run this chart** to render the exact ggplot2 plot in R.

::widget chart-plotter {"data":[{"x":200,"y":18.6},{"x":400,"y":32.6},{"x":600,"y":45.6},{"x":800,"y":57.0},{"x":1000,"y":66.6},{"x":1200,"y":74.4},{"x":1400,"y":80.7},{"x":1600,"y":85.6},{"x":1800,"y":89.3},{"x":2000,"y":92.2}],"geoms":["line","bar"],"x":"n_per_arm","y":"power_pct"}

=== step === quiz
## Predict Which Changes Raise Power

Holding everything else constant, select **every** change that increases a planned experiment's statistical power before launch.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three right! More data shrinks noise, a larger target lift sits farther from zero, and a looser alpha lowers the bar to declare a win (at the cost of more false alarms).", "no":"Ask whether each change makes it easier or harder for a true lift to cross the significance cutoff."}
- Increase `n` from 200 to 800 readers per arm
- Tighten `alpha` from 0.05 to 0.01
- Target a larger lift (0.30 to 0.40 instead of 0.30 to 0.35)
- Loosen `alpha` from 0.05 to 0.10
- Cut `n` in half to finish the test sooner
::hint Tightening alpha makes the cutoff harder to cross, which lowers power.
::hint More readers per arm means narrower noise around the estimated lift.

=== step === quiz
## Order the Pre-Launch Power Plan

Put these four planning steps in order before you send the new reminder to a single reader.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"Locked in! Setting the effect, error budgets, sample size, and test duration before launch keeps you from running an underpowered pilot and misreading a noisy result.", "no":"Think chronologically: you cannot solve for n until you define the lift and error budgets, and you cannot estimate test duration until you know twice n."}
- Pick the baseline pickup rate (`p1`) and the target rate for the smallest lift worth shipping (`p2`).
- Choose your false-alarm rate (`alpha`) and target power (often 0.80).
- Run `power.prop.test()` to solve for `n` per arm, then round up with `ceiling()`.
- Compare `2 * n` against weekly traffic to set the launch duration.
::hint Start by deciding what change actually matters to the library.
::hint Duration comes last because it multiplies your per-arm sample size by two.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [power.prop.test: Power Calculations for Two Samples Test for Proportions](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.prop.test.html) (official R `stats` manual)
- [prop.test: Test of Equal or Given Proportions](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html) (official R `stats` manual)
- [NIST Engineering Statistics Handbook: Sample Sizes Required for Testing Proportions](https://www.itl.nist.gov/div898/handbook/prc/section2/prc242.htm) section 7.2.4.2 (one-sample proportion formula; two-sample tests extend the same variance logic)

=== step === complete
## You Can Size an Experiment Before Launch

You can now tell a false alarm (`alpha`) apart from a missed win (`beta`), measure power (`1 - beta`) with a plain base R simulation loop, and solve for required sample size per arm or minimum detectable lift with `power.prop.test()`.

Before you launch your next A/B test, check the MDE or sample size first, round `n` up with `ceiling()`, and remember that halving the target lift takes roughly four times as much data.
