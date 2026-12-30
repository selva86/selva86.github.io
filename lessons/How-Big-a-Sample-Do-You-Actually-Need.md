---
title: "Experimental Design and A/B Testing Lesson 5: Sample-Size Planning"
description: "Plan sample sizes for continuous, binary, and clustered trials in base R using inverse power searches, the inverse-square rule, winner's curse checks, and DEFF."
catalog_blurb: "Plan sample sizes by simulation, avoid pilot bias, and size clusters."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.5"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "5"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "Power-Analysis-by-Simulation-Not-Formula"
course_next: "A-B-Tests-and-the-Cost-of-Peeking"
target_minutes: "14"
webr: true
mathjax: false
keywords: "sample size planning, minimum detectable effect, MDE, inverse square rule, winners curse, pilot bias, power.t.test, power.prop.test, cluster randomized trial, intraclass correlation, ICC, design effect, DEFF, R"
---

=== step === cover
## Sample-Size Planning

<img src="www/lesson-scenes/How-Big-a-Sample-Do-You-Actually-Need.webp" alt="A balance scale tipped sharply left by three small emerald-green courier parcels with ochre labels outweighing ten larger kraft-tan parcel boxes raised on the right pan" class="lesson-scene-img">

A regional parcel courier tests color-coded shelf labels on its morning loading racks. In a tiny first trial of 15 routes per group, labeled routes finish 16 minutes faster, and the test flags the speedup as real.

The operations manager plugs that 16-minute jump into a sample-size calculator, gets back 26 routes per group, and books a follow-up test. Weeks later, the follow-up shows a modest 6-minute gain, misses significance, and leads the team to scrap labels that actually work.

When the true gain is modest, a tiny pilot only clears the significance bar when luck exaggerates the result.

How many routes do you actually need so a real 6-minute speedup shows up reliably?

=== step === concept
## Flipping the Power Question

In Lesson 4, you fixed the sample size and asked: "How often will this test catch a real effect?" Planning a study flips that exact question around.

Now you fix the chance you want to catch the effect (usually 80%, meaning 4 out of 5 trials) and search across sample sizes until you hit it. At our courier, routes average 240 minutes with a standard deviation of 20 minutes, and a 6-minute speedup is the smallest gain worth printing labels for.

<img src="www/lesson-diagrams/How-Big-a-Sample-Do-You-Actually-Need/inverse-power-sweep.svg" alt="Power curve for a 6-minute route speedup climbing from 18 percent power at n equals 26 routes per arm to 80 percent target power at n equals 176 routes per arm" class="lesson-diagram">

Testing candidate sizes one by one until power crosses 80% is called an **inverse power search**. Notice how far the amber pilot plan (26 routes per arm (per group), 18% power) sits below the emerald target (176 routes per arm, 80% power).

=== step === concept
## Sweeping Candidate Sizes in R

You can run an inverse power search in base R with a plain `for` loop. Pick five candidate route counts per arm (`40, 100, 150, 180, 220`), simulate 500 two-arm trials at each count where the new labels trim 6 minutes off 240, and record the share with p below 0.05.

```r
# Sweep candidate routes per arm to find 80% power for a 6-minute speedup
set.seed(101)
candidates <- c(40, 100, 150, 180, 220)
est_power <- numeric(length(candidates))

for (j in seq_along(candidates)) {
  n <- candidates[j]
  pvals <- replicate(500, {
    t.test(rnorm(n, 240, 20), rnorm(n, 234, 20))$p.value
  })
  est_power[j] <- mean(pvals < 0.05)
}
data.frame(n_per_arm = candidates, power = round(est_power, 3))
#>   n_per_arm power
#> 1        40 0.258
#> 2       100 0.568
#> 3       150 0.764
#> 4       180 0.802
#> 5       220 0.882
```

At 40 routes per arm, the trial catches the real 6-minute gain only 25.8% of the time. Power climbs to 56.8% at 100 and 76.4% at 150, then crosses the 80% line at 180 routes per arm (80.2%), with 220 reaching 88.2%.

=== step === quiz
## Check: Order the Search

Put the four steps of an inverse power search in order from first to last.

::reorder {"gate":true, "prompt":"Drag each step into the order you run it when sizing a study.", "ok":"Right. You set the target gain first, test candidate sizes, measure how often each catches the effect, and pick the first size that reaches 80%.", "no":"Start with the smallest speedup worth detecting, then loop over candidate sample sizes, and pick the winner at the end."}
- Pick the smallest speedup worth rolling out (such as 6 minutes)
- List candidate sample sizes to test per arm
- Simulate many trials at each candidate and record the share with p below 0.05
- Choose the smallest candidate that clears your 80% power target
::hint You cannot simulate trials before deciding how big an effect you care about catching.
::hint Recording power for each candidate has to finish before choosing the smallest size that meets 80%.

=== step === concept
## Exact Shortcut for Continuous Outcomes

For a standard two-sample comparison of averages, R's built-in `power.t.test()` solves the same search in one call without waiting for a loop.

That 6-minute cutoff the courier chose before collecting data has a formal name: the **minimum detectable effect (MDE)**, meaning the smallest improvement worth acting on.

```r
# Solve for routes per arm with MDE = 6 min, sd = 20 min, alpha = 0.05, power = 0.80
plan <- power.t.test(delta = 6, sd = 20, sig.level = 0.05, power = 0.80)
plan
#> 
#>      Two-sample t test power calculation 
#> 
#>               n = 175.3851
#>           delta = 6
#>              sd = 20
#>       sig.level = 0.05
#>           power = 0.8
#>     alternative = two.sided
#> 
#> NOTE: n is number in *each* group
#> 

ceiling(plan$n)
#> [1] 176
power.t.test(n = 175, delta = 6, sd = 20)$power
#> [1] 0.7991325
power.t.test(n = 176, delta = 6, sd = 20)$power
#> [1] 0.8013785
```

The formula gives 175.39 routes per arm, right between our simulated candidates of 150 and 180. Always round **up** with `ceiling()` to 176 routes per arm (352 routes total): rounding down to 175 dips power to 0.799, just under the 80% goal, while 176 gives 0.801.

=== step === quiz
## Check: Rounding and Study Totals

Suppose `power.t.test()` prints `n = 175.3851` for a two-group trial with an 80% power target. How many total routes should the courier schedule across both groups combined?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Spot on. The output reports n per group, so you round up to 176 per arm and double it to 352 total routes.", "no":"Remember two details: power.t.test() reports n for each group separately, and rounding down leaves power slightly below 80%."}
- 175 routes total
- 176 routes total
- 352 routes total
- 350 routes total
::hint power.t.test() reports n for each group (each arm), not both groups combined.
::hint Round up to whole routes per group first, then add both groups together.

=== step === tryit
## Your Turn: Size a Continuous Study

Leadership asks how many routes per arm you would need if you only care about catching a bigger **8-minute** speedup (still `sd = 20`, `sig.level = 0.05`, `power = 0.80`). Fill in the missing argument below and run the code to round up to whole routes per arm.

```r
# Size a two-sample study for an 8-minute speedup (sd = 20, alpha = 0.05, power = 0.80)
plan <- power.t.test(delta = ____, sd = 20, sig.level = 0.05, power = 0.80)
ceiling(plan$n)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(plan)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?power\\.t\\.test[ \\t]*[(]\\s*(?=[^)]*\\bdelta[ \\t]*=)(?=[^)]*\\bsd[ \\t]*=)(?=[^)]*\\bpower[ \\t]*=)(?![^)]*\\bdelta[ \\t]*=\\s*[^)]*\\bdelta[ \\t]*=)(?![^)]*\\bsd[ \\t]*=\\s*[^)]*\\bsd[ \\t]*=)(?![^)]*\\bpower[ \\t]*=\\s*[^)]*\\bpower[ \\t]*=)(?![^)]*\\bsig\\.level[ \\t]*=\\s*[^)]*\\bsig\\.level[ \\t]*=)(?![^)]*\\btype[ \\t]*=\\s*[^)]*\\btype[ \\t]*=)(?![^)]*\\balternative[ \\t]*=\\s*[^)]*\\balternative[ \\t]*=)(?![^)]*\\bn[ \\t]*=\\s*[^)]*\\bn[ \\t]*=)(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL)(?:\\s*,\\s*(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL))*\\s*[)])\\s*[)]|(?:(?:stats::)?power\\.t\\.test[ \\t]*[(]\\s*(?=[^)]*\\bdelta[ \\t]*=)(?=[^)]*\\bsd[ \\t]*=)(?=[^)]*\\bpower[ \\t]*=)(?![^)]*\\bdelta[ \\t]*=\\s*[^)]*\\bdelta[ \\t]*=)(?![^)]*\\bsd[ \\t]*=\\s*[^)]*\\bsd[ \\t]*=)(?![^)]*\\bpower[ \\t]*=\\s*[^)]*\\bpower[ \\t]*=)(?![^)]*\\bsig\\.level[ \\t]*=\\s*[^)]*\\bsig\\.level[ \\t]*=)(?![^)]*\\btype[ \\t]*=\\s*[^)]*\\btype[ \\t]*=)(?![^)]*\\balternative[ \\t]*=\\s*[^)]*\\balternative[ \\t]*=)(?![^)]*\\bn[ \\t]*=\\s*[^)]*\\bn[ \\t]*=)(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL)(?:\\s*,\\s*(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL))*\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?ceiling[ \\t]*[(][ \\t]*plan\\$n[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?ceiling[ \\t]*[(][ \\t]*plan\\$n[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?ceiling[ \\t]*[(]\\s*(?:stats::)?power\\.t\\.test[ \\t]*[(]\\s*(?=[^)]*\\bdelta[ \\t]*=)(?=[^)]*\\bsd[ \\t]*=)(?=[^)]*\\bpower[ \\t]*=)(?![^)]*\\bdelta[ \\t]*=\\s*[^)]*\\bdelta[ \\t]*=)(?![^)]*\\bsd[ \\t]*=\\s*[^)]*\\bsd[ \\t]*=)(?![^)]*\\bpower[ \\t]*=\\s*[^)]*\\bpower[ \\t]*=)(?![^)]*\\bsig\\.level[ \\t]*=\\s*[^)]*\\bsig\\.level[ \\t]*=)(?![^)]*\\btype[ \\t]*=\\s*[^)]*\\btype[ \\t]*=)(?![^)]*\\balternative[ \\t]*=\\s*[^)]*\\balternative[ \\t]*=)(?![^)]*\\bn[ \\t]*=\\s*[^)]*\\bn[ \\t]*=)(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL)(?:\\s*,\\s*(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL))*\\s*[)][ \\t]*\\$n\\s*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?ceiling[ \\t]*[(]\\s*(?:stats::)?power\\.t\\.test[ \\t]*[(]\\s*(?=[^)]*\\bdelta[ \\t]*=)(?=[^)]*\\bsd[ \\t]*=)(?=[^)]*\\bpower[ \\t]*=)(?![^)]*\\bdelta[ \\t]*=\\s*[^)]*\\bdelta[ \\t]*=)(?![^)]*\\bsd[ \\t]*=\\s*[^)]*\\bsd[ \\t]*=)(?![^)]*\\bpower[ \\t]*=\\s*[^)]*\\bpower[ \\t]*=)(?![^)]*\\bsig\\.level[ \\t]*=\\s*[^)]*\\bsig\\.level[ \\t]*=)(?![^)]*\\btype[ \\t]*=\\s*[^)]*\\btype[ \\t]*=)(?![^)]*\\balternative[ \\t]*=\\s*[^)]*\\balternative[ \\t]*=)(?![^)]*\\bn[ \\t]*=\\s*[^)]*\\bn[ \\t]*=)(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL)(?:\\s*,\\s*(?:delta[ \\t]*=[ \\t]*8(?:\\.0+)?|sd[ \\t]*=[ \\t]*20(?:\\.0+)?|power[ \\t]*=[ \\t]*0?\\.80*|sig\\.level[ \\t]*=[ \\t]*0?\\.050*|type[ \\t]*=[ \\t]*(?:\"two\\.sample\"|\\x27two\\.sample\\x27)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27)|n[ \\t]*=[ \\t]*NULL))*\\s*[)][ \\t]*\\$n\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work. Catching an 8-minute speedup needs 100 routes per arm (99.08 rounded up).", "no":"Replace the blank inside delta = with 8, keep sd = 20, sig.level = 0.05, and power = 0.80, and round plan$n up with ceiling()."}
::hint The delta argument holds the minimum detectable effect in minutes.
::hint Keep ceiling(plan$n) so the code rounds up to whole routes per arm.
::solution
```r
# Size a two-sample study for an 8-minute speedup (sd = 20, alpha = 0.05, power = 0.80)
plan <- power.t.test(delta = 8, sd = 20, sig.level = 0.05, power = 0.80)
ceiling(plan$n)
```

=== step === concept
## Why Halving the Target Quadruples Sample Size

Your 8-minute run just gave 100 routes per arm. Put that number inside a wider table to see how fast cost rises as the target gets smaller.

Compare three speedups at the same `sd = 20` minutes: detecting 16 minutes needs 26 routes per arm, detecting 8 minutes needs 100, and detecting 4 minutes needs 394.

```r
# Compare required n per arm as the MDE drops in half
mdes <- c(16, 12, 8, 6, 4)
exact_n <- numeric(length(mdes))

for (i in seq_along(mdes)) {
  exact_n[i] <- power.t.test(delta = mdes[i], sd = 20, sig.level = 0.05, power = 0.80)$n
}
data.frame(mde_min = mdes, exact_n = round(exact_n, 2), n_per_arm = ceiling(exact_n))
#>   mde_min exact_n n_per_arm
#> 1      16   25.52        26
#> 2      12   44.59        45
#> 3       8   99.08       100
#> 4       6  175.39       176
#> 5       4  393.41       394
round(exact_n[3] / exact_n[1], 2)
#> [1] 3.88
round(exact_n[5] / exact_n[3], 2)
#> [1] 3.97
```

Cutting the MDE from 16 to 8 multiplies `n` by 3.88, and cutting it from 8 to 4 multiplies `n` by 3.97.

This pattern is the **inverse-square rule**: halving the MDE multiplies the required sample size by roughly 4x. Uncertainty around a sample mean (the standard error) shrinks only with `1 / sqrt(n)`, so cutting that error bar in half takes `2 * 2 = 4` times more data.

=== step === widget
## Explore the Inverse-Square Curve

The chart below plots the exact courier route counts from `power.t.test()` across five MDE choices (`4, 6, 8, 12, 16` minutes at `sd = 20`, 80% power). Compare the bar height at `16`, `8`, and `4`, then switch to `line` to see how steeply cost shoots up for smaller targets.

::widget chart-plotter {"data":[{"x":4,"y":394},{"x":6,"y":176},{"x":8,"y":100},{"x":12,"y":45},{"x":16,"y":26}],"geoms":["bar","line"],"x":"mde_min","y":"routes_per_arm"}

Notice why chasing tiny gains gets expensive fast: shaving your target from 8 minutes down to 4 minutes forces you to run almost 300 extra routes per arm.

=== step === quiz
## Check: Scaling Without a Calculator

Using the inverse-square rule, suppose detecting a 10-minute speedup takes 64 routes per arm. Roughly how many routes per arm do you need to detect a 5-minute speedup at the same noise level and 80% power?

::slider-guess {"gate":true, "min":64, "max":400, "step":2, "start":130, "answer":253, "tol":20, "label":"Routes per arm for a 5-minute MDE", "unit":" routes", "ok":"Close to the exact 253 routes per arm. Halving the target from 10 to 5 multiplies n by roughly 4x (3.95x exact), not 2x.", "no":"Think about the inverse-square rule: cutting the MDE in half needs about 4 times the sample size, not double."}
::hint Doubling n only shrinks the standard error by about 1.4x, not 2x.
::hint Multiply 64 by roughly 4 to estimate the required count.

=== step === concept
## Sizing a Binary On-Time Rate

The courier also tracks a yes-or-no outcome: whether each route finishes **on schedule**. Right now 70% of routes arrive on time (`p1 = 0.70`), and the team wants to catch a jump to 80% (`p2 = 0.80`, a 10 percentage point lift).

Use `power.prop.test()` for binary rates instead of `power.t.test()`.

```r
# Size a binary on-time test from 70% to 80%, then halve the lift to 75%
p_10pp <- power.prop.test(p1 = 0.70, p2 = 0.80, sig.level = 0.05, power = 0.80)
p_5pp <- power.prop.test(p1 = 0.70, p2 = 0.75, sig.level = 0.05, power = 0.80)
ceiling(p_10pp$n)
#> [1] 294
ceiling(p_5pp$n)
#> [1] 1251
round(p_5pp$n / p_10pp$n, 2)
#> [1] 4.27
```

Spotting a jump from 70% to 80% requires 294 routes per arm (588 total). Halving that lift to 5 percentage points (70% to 75%) jumps to 1,251 routes per arm.

The inverse-square rule still dominates. A yes-or-no outcome varies most at 50% (where p * (1 - p) peaks) and less near 0% or 100%. Because 70%-to-75% sits slightly closer to 50% than 70%-to-80%, that extra spread nudges the 4x ratio up to 4.27x.

=== step === concept
## Checking the Binary Plan by Simulation

You can verify `power.prop.test()` with the same simulation loop, swapping `rnorm()` for `rbinom()` and `t.test()` for `prop.test()`. Passing `correct = FALSE` skips the continuity correction, a small default adjustment R adds for small counts, so the test matches the formula directly.

Inside the loop, `rbinom(1, n, 0.70)` draws 1 simulated count of on-time routes out of `n` with a 0.70 chance each, and `k` stores those two group counts for `prop.test()`.

```r
# Verify the 70% vs 80% on-time sample size by simulation
set.seed(202)
bin_cands <- c(150, 220, 300, 360)
bin_power <- numeric(length(bin_cands))

for (j in seq_along(bin_cands)) {
  n <- bin_cands[j]
  pvals <- replicate(500, {
    k <- c(rbinom(1, n, 0.70), rbinom(1, n, 0.80))
    prop.test(k, c(n, n), correct = FALSE)$p.value
  })
  bin_power[j] <- mean(pvals < 0.05)
}
data.frame(n_per_arm = bin_cands, power = round(bin_power, 3))
#>   n_per_arm power
#> 1       150 0.484
#> 2       220 0.678
#> 3       300 0.818
#> 4       360 0.886
```

At 150 routes per arm, power is only 48.4% (worse than a coin flip). At 220 it reaches 67.8%, and at 300 it clears the bar at 81.8%, confirming the formula's exact 294 routes per arm.

=== step === quiz
## Check: Match Each Tool to Its Job

Match each planning term or R function with what it handles.

::match {"gate":true, "prompt":"Pair each item on the left with its matching role on the right.", "pairs":[["power.t.test()","Sizes a continuous average like route minutes"],["power.prop.test()","Sizes a binary rate like share on schedule"],["MDE","Smallest gain worth acting on before testing"],["Inverse-square rule","Halving the target effect multiplies n by roughly 4x"]], "ok":"All four pairs match. Keep the outcome type aligned with the function and pick MDE from practical value.", "no":"Check whether each function measures an average or a yes-or-no proportion, and pair the scaling rule with 4x."}
::hint t-tests compare averages; prop tests compare percentages or rates.
::hint The MDE is chosen before you run the trial, based on what gain is worth the effort.

=== step === concept
## Back to the 16-Minute Pilot

Now solve the opening mystery. Suppose the real speedup of the color-coded labels really is 6 minutes (`sd = 20`), and someone runs a tiny pilot with only 15 routes per arm.

<img src="www/lesson-diagrams/How-Big-a-Sample-Do-You-Actually-Need/winners-curse-gate.webp" alt="Five short kraft-tan parcel stacks sitting below an ochre-amber height gate while one tall emerald-green stack rises above it" data-caption="Under a strict significance bar (amber gate), only the rare lucky pilot (emerald stack) clears, inflating the winning average." class="lesson-intuition-img">

Run 2,000 tiny pilots below and filter to **only** the ones that clear `p < 0.05`.

```r
# Simulate 2,000 tiny pilots (n = 15/arm) when the true speedup is 6 minutes
set.seed(303)
n_pilots <- 2000
gaps <- numeric(n_pilots)
pvals <- numeric(n_pilots)

for (i in seq_len(n_pilots)) {
  ctrl <- rnorm(15, mean = 240, sd = 20)
  trt <- rnorm(15, mean = 234, sd = 20)
  gaps[i] <- mean(ctrl) - mean(trt)
  pvals[i] <- t.test(ctrl, trt)$p.value
}
sig <- pvals < 0.05
round(mean(sig), 3)
#> [1] 0.106
round(mean(gaps), 1)
#> [1] 5.8
round(mean(gaps[sig]), 1)
#> [1] 16.6
```

Only 10.6% of tiny pilots clear `p < 0.05` at all. Across all 2,000 pilots, the average gap is 5.8 minutes (right near the true 6), yet among the winning significant pilots it jumps to **16.6 minutes** (nearly triple the truth).

This trap is the **winner's curse** (also called **pilot bias**): when the real gain is modest, a tiny trial can only look significant when random luck inflates the gap.

=== step === concept
## The True Cost of Trusting a Lucky Pilot

Plug both the average significant pilot (16.6 minutes) and our opening story's pilot (16 minutes) into `power.t.test()`, then check each plan's **actual** power when the true gain is 6 minutes.

```r
# Check the sample size suggested by a lucky pilot and its real power at 6 min
n_from_avg <- ceiling(power.t.test(delta = 16.6, sd = 20, power = 0.80)$n)
n_from_16 <- ceiling(power.t.test(delta = 16, sd = 20, power = 0.80)$n)
n_from_avg
#> [1] 24
round(power.t.test(n = n_from_avg, delta = 6, sd = 20)$power, 3)
#> [1] 0.173
n_from_16
#> [1] 26
round(power.t.test(n = n_from_16, delta = 6, sd = 20)$power, 3)
#> [1] 0.184
```

Trusting 16.6 minutes tells you to book 24 routes per arm, which has only **17.3% power** to detect the real 6-minute gain. Plugging in 16 minutes books 26 routes per arm with only **18.4% power**, so over 4 out of 5 follow-up trials miss a helpful change.

That is why you size around the **business MDE**, never a significant small-pilot estimate.

=== step === quiz
## Check: Predict the Pilot Trap

Suppose a manager sizes a follow-up test at `n = 40` routes per arm after a lucky pilot, even though the real speedup is 6 minutes (`sd = 20`). Predict what R prints below.

::predict {"correct":1, "gate":true, "code":"power.t.test(n = 40, delta = 6, sd = 20)$power", "ok":"Right. Even at 40 routes per arm, power is only 0.263, so the follow-up still misses a real 6-minute gain nearly three-quarters of the time.", "no":"Remember our earlier sweep: n = 176 hits 0.80 for a 6-minute gain, so n = 40 is less than a quarter of the data required."}
- About 0.26 (severely underpowered)
- About 0.65 (close to enough)
- About 0.80 (hits the target)
::hint Compare n = 40 with the 176 routes per arm required for delta = 6 and sd = 20.
::hint In our opening sweep loop, n = 40 caught the 6-minute speedup only about one time in four.

=== step === concept
## When Routes Share a Depot

There is one more twist in real operations. The courier cannot put color-coded tags on half the carts in one warehouse without drivers mixing racks, so it must assign **whole neighborhood depots** to new labels or old labels. Assigning whole groups like depots is called a **cluster-randomized trial**, where each depot is one **cluster**.

Suppose each depot sends out `m = 20` routes every morning. Those 20 routes share one dispatcher, one loading dock, and the same local rush, so their times wobble up and down together.

- Total spread across individual routes: `sd = 20` minutes (variance = `400`).
- Share of that variance caused by depot-to-depot differences: **10%** (variance = `40`, so between-depot SD `sd_b = sqrt(40) = 6.32` minutes).
- Remaining **90%** comes from route-to-route noise within a depot (variance = `360`, so within-depot SD `sd_w = sqrt(360) = 18.97` minutes).

That shared fraction (`0.10` here) is called the **intraclass correlation (ICC)** (variances add, standard deviations do not: `40 + 360 = 400`, whereas `6.32 + 18.97` is not `20`).

=== step === concept
## Why One Depot Is Not 20 Fresh Votes

If 20 routes share the same morning rush, they do not give you 20 independent clues about whether the labels work. With `ICC = 0.10`, one depot of 20 connected routes behaves like only **6.9 fresh units**, a **2.9x inflation penalty**.

<img src="www/lesson-diagrams/How-Big-a-Sample-Do-You-Actually-Need/cluster-deff-diagram.svg" alt="Left panel shows 20 separate parcel routes giving 20 fresh units of information at ICC 0 and DEFF 1.0; right panel shows 1 depot containing 20 connected parcel routes under a shared roof bar giving only 6.9 effective units at ICC 0.10 and DEFF 2.9" class="lesson-diagram">

That inflation multiplier is called the **design effect (DEFF)**:

`DEFF = 1 + (m - 1) * ICC`

Check both extremes: when `ICC = 0`, `DEFF = 1` (no penalty). When `ICC = 1`, every route inside a depot behaves identically, so `DEFF = 20` and a whole depot counts as just 1 route. With `m = 20` and `ICC = 0.10`, `DEFF = 1 + 19 * 0.10 = 2.9`.

=== step === concept
## Inflating Your Independent Route Plan

Earlier, `power.t.test()` gave **176 routes per arm** for a 6-minute speedup (`sd = 20`, 80% power) assuming every route was independent. Multiply that independent plan by `DEFF = 2.9` to get a starting depot count per arm.

```r
# Compute DEFF and inflate the independent sample size of 176 routes/arm
m <- 20
icc <- 0.10
deff <- 1 + (m - 1) * icc
deff
#> [1] 2.9
round(m / deff, 1)
#> [1] 6.9
176 * deff
#> [1] 510.4
ceiling((176 * deff) / m)
#> [1] 26
```

Each depot of 20 routes behaves like only 6.9 independent routes. That inflates the requirement from 176 to 510.4 routes per arm, which rounds up to **26 depots** of 20 routes per arm.

=== step === quiz
## Check: Design Effect Quick Read

Fill in the blanks for a depot trial with `m = 20` routes per depot, `ICC = 0.10`, and an independent target of `176` routes per arm.

::fill-blank {"gate":true, "prompt":"With m = 20 and ICC = 0.10, DEFF equals ___, so the study needs about ___ routes per arm instead of 176.", "blanks":["2.9","510"], "bank":["2.9","510","1.9","334","20","176"], "ok":"Exactly right. One plus 19 times 0.10 gives DEFF = 2.9, and 176 times 2.9 is 510.4 routes per arm.", "no":"First compute 1 + (20 - 1) times 0.10 for DEFF, then multiply 176 by that factor."}
::hint Remember to subtract 1 from m before multiplying by ICC: 19 times 0.10 is 1.9.
::hint Multiply 176 by 2.9 to find the inflated routes per arm.

=== step === concept
## Building One Simulated Depot

Before running a full trial simulation, build **one small 5-route depot** so you can see the exact data-generating recipe: one shared depot shift added to five individual route wobbles. From our variance split, `sd_b = sqrt(0.10) * 20` equals `sqrt(0.10 * 400) = sqrt(40) = 6.32` minutes, and `sd_w = sqrt(0.90) * 20` equals `sqrt(360) = 18.97` minutes.

<img src="www/lesson-diagrams/How-Big-a-Sample-Do-You-Actually-Need/depot-shared-shift.webp" alt="A single emerald-green lifting column with an amber collar raising a flat tray carrying five kraft-tan parcel stacks of heights 3, 3, 1, 2, and 4" data-caption="One shared depot shift (emerald lift) moves all five routes together, while individual route wobbles (tan stacks) vary separately on top." class="lesson-intuition-img">

```r
# Simulate 1 depot of 5 routes: 1 shared depot shift + 5 route wobbles
set.seed(507)
sd_b <- sqrt(0.10) * 20
sd_w <- sqrt(0.90) * 20
depot_shift <- rnorm(1, mean = 0, sd = sd_b)
route_wobbles <- rnorm(5, mean = 0, sd = sd_w)
routes <- round(240 + depot_shift + route_wobbles, 1)
round(depot_shift, 1)
#> [1] 6.6
round(route_wobbles, 1)
#> [1]  16.8  18.1 -18.2  -7.0  29.9
routes
#> [1] 263.4 264.7 228.3 239.6 276.5
round(mean(routes), 1)
#> [1] 254.5
```

Every route in this depot receives the same `+6.6`-minute shared shift, while the individual route wobbles bounce both ways (`16.8, 18.1, -18.2, -7.0, 29.9`), lifting the depot average to `254.5` minutes. Next, run 800 simulated trials across `k = 26` depots per arm to see what breaks if you ignore those shared shifts.

=== step === concept
## What Breaks If You Ignore Depots

What happens if you ignore depots and run a plain route-level `t.test()` anyway? Simulate 800 trials where the labels do **nothing** (`delta = 0`) with the `k = 26` depots per arm (`520` routes per arm) from our DEFF calculation.

Both arms center at `0` because only their difference matters. In `matrix(rnorm(k * m, 0, sd_w), nrow = k) + rnorm(k, 0, sd_b)`, rows are depots and columns are routes. R fills matrices column-by-column, so adding a length-`k` vector adds one shared shift per row; `as.vector()` pools routes and `rowMeans()` takes one mean per depot.

```r
# Compare naive route-level t.test() vs depot-mean t.test() under zero effect
set.seed(707)
k <- 26
m <- 20
sd_b <- sqrt(0.10) * 20
sd_w <- sqrt(0.90) * 20
fp_naive <- 0
fp_clust <- 0

for (r in 1:800) {
  c_mat <- matrix(rnorm(k * m, 0, sd_w), nrow = k) + rnorm(k, 0, sd_b)
  t_mat <- matrix(rnorm(k * m, 0, sd_w), nrow = k) + rnorm(k, 0, sd_b)
  if (t.test(as.vector(c_mat), as.vector(t_mat))$p.value < 0.05) fp_naive <- fp_naive + 1
  if (t.test(rowMeans(c_mat), rowMeans(t_mat))$p.value < 0.05) fp_clust <- fp_clust + 1
}
round(c(naive = fp_naive / 800, cluster_mean = fp_clust / 800), 3)
#>        naive cluster_mean 
#>        0.248        0.049 
```

Pooling all routes into a naive `t.test()` raises false positives from 5% to **24.8%** (nearly five times too high), because it treats 520 correlated routes as 520 independent votes.

Averaging each depot into **one depot mean** first and running `t.test()` on those 26 vs 26 means keeps false positives at **4.9%**, right on the 5% target.

=== step === quiz
## Check: Why Naive Tests Over-Fire

Which statements are true when whole depots (`m = 20` routes each, `ICC = 0.10`) are randomly assigned to treatment or control? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Shared depot shocks shrink effective information, and testing one mean per depot restores the 5% false-positive rate.", "no":"Look closely at how shared depot shifts affect independence and why aggregating to depot means fixes the test."}
- Routes inside the same depot rise and fall together, giving fewer fresh votes than the raw route count
- Running a plain route-level t.test() gives 520 independent observations per arm when there are 26 depots of 20
- Averaging each depot into one depot mean before calling t.test() keeps false positives near 5%
- Doubling routes per depot from 20 to 40 with the same number of depots cuts the variance of each depot's mean in half
::hint Think about the simulation you just ran: naive route-level testing falsely fired 24.8% of the time.
::hint Even with infinite routes inside one depot, the shared depot shift does not average away.

=== step === concept
## Sweeping Depots per Arm to 80% Power

Now run the inverse power search for **whole depots** (`m = 20` routes each, `ICC = 0.10`, true speedup `6` minutes, `sd = 20`). Include both `26` and `27` in `k_cands` to test our DEFF starting estimate. Each simulated trial computes one mean per depot and compares arms with `t.test()`.

```r
# Sweep depots per arm (k) to hit 80% power for a 6-minute speedup
set.seed(606)
k_cands <- c(12, 18, 22, 26, 27, 32)
m <- 20
sd_b <- sqrt(0.10) * 20
sd_w <- sqrt(0.90) * 20
c_power <- numeric(length(k_cands))

for (j in seq_along(k_cands)) {
  k <- k_cands[j]
  pvals <- replicate(500, {
    c_m <- rnorm(k, 240, sd_b) + rowMeans(matrix(rnorm(k * m, 0, sd_w), nrow = k))
    t_m <- rnorm(k, 234, sd_b) + rowMeans(matrix(rnorm(k * m, 0, sd_w), nrow = k))
    t.test(c_m, t_m)$p.value
  })
  c_power[j] <- mean(pvals < 0.05)
}
data.frame(depots_per_arm = k_cands, routes_per_arm = k_cands * m, power = round(c_power, 3))
#>   depots_per_arm routes_per_arm power
#> 1             12            240 0.440
#> 2             18            360 0.636
#> 3             22            440 0.766
#> 4             26            520 0.792
#> 5             27            540 0.810
#> 6             32            640 0.886
```

At `k = 12` depots per arm, power is only 44.0%. At `k = 22` it reaches 76.6%, and `k = 26` lands at 79.2% (just shy of the 80% bar). Moving up to **k = 27 depots per arm** (540 routes per arm, 1,080 total) clears the target at 81.0%.

Why 27 depots instead of the 26 from `DEFF * 176 / 20`? Comparing 27 depot means leaves far fewer degrees of freedom than 176 independent routes, so the t-test needs slightly wider margins, adding 1 extra depot per arm.

=== step === tryit
## Your Turn: Compute Design Effect and Depots

Imagine another region has slightly larger depots (`m = 25` routes per depot) and slightly lower shared correlation (`icc = 0.08`). Given an independent plan of `n_indep = 176` routes per arm, compute `deff` using the design-effect formula and calculate the starting `depots_per_arm` rounded up with `ceiling()`.

```r
# Compute DEFF and starting depots per arm when m = 25, ICC = 0.08, and n_indep = 176
m <- 25
icc <- 0.08
n_indep <- 176
deff <- ____
depots_per_arm <- ____
depots_per_arm
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m|n_indep|deff|depots_per_arm)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:deff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m[ \\t]*(?:<-|=)(?![=])|depots_per_arm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdeff\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*deff[ \\t]*(?:<-|=)(?![=])|depots_per_arm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bn_indep\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n_indep[ \\t]*(?:<-|=)(?![=])|depots_per_arm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m[ \\t]*(?:<-|=)[ \\t]*25(?:\\.0+)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_indep[ \\t]*(?:<-|=)[ \\t]*176(?:\\.0+)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:[ \\t]*(?:#[^\\n]*)?\\n|(?:(?![ \\t]*icc[ \\t]*(?:<-|=)(?![=]))[^#\\n;]+;)|(?:(?![ \\t]*icc[ \\t]*(?:<-|=)(?![=]))[^#\\n;]+(?:#[^\\n]*)?\\n))*[ \\t]*icc[ \\t]*(?:<-|=)[ \\t]*0?\\.080*(?:[ \\t]*;[ \\t]*|[ \\t]*(?:#[^\\n]*)?(?:\\n))(?:[ \\t]*(?:#[^\\n]*)?\\n|(?:(?![ \\t]*icc[ \\t]*(?:<-|=)(?![=]))[^#\\n;]+;)|(?:(?![ \\t]*icc[ \\t]*(?:<-|=)(?![=]))[^#\\n;]+(?:#[^\\n]*)?\\n))*[ \\t]*deff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:1\\s*\\+\\s*(?:[(]\\s*(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)])\\s*[)]|(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]))|(?:[(]\\s*(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)])\\s*[)]|(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]))\\s*\\+\\s*1)\\s*[)]|(?:1\\s*\\+\\s*(?:[(]\\s*(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)])\\s*[)]|(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]))|(?:[(]\\s*(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)])\\s*[)]|(?:[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]\\s*\\*\\s*icc|icc\\s*\\*\\s*[(][ \\t]*m[ \\t]*-[ \\t]*1[ \\t]*[)]))\\s*\\+\\s*1))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depots_per_arm[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ceiling[ \\t]*[(]\\s*(?:(?:[(]\\s*(?:n_indep\\s*\\*\\s*deff|deff\\s*\\*\\s*n_indep)\\s*[)]|(?:n_indep\\s*\\*\\s*deff|deff\\s*\\*\\s*n_indep))\\s*/\\s*m|n_indep\\s*\\*\\s*(?:[(]\\s*(?:deff\\s*/\\s*m)\\s*[)]|(?:deff\\s*/\\s*m))|(?:[(]\\s*(?:deff\\s*/\\s*m)\\s*[)]|(?:deff\\s*/\\s*m))\\s*\\*\\s*n_indep|deff\\s*\\*\\s*(?:[(]\\s*(?:n_indep\\s*/\\s*m)\\s*[)]|(?:n_indep\\s*/\\s*m))|(?:[(]\\s*(?:n_indep\\s*/\\s*m)\\s*[)]|(?:n_indep\\s*/\\s*m))\\s*\\*\\s*deff|n_indep\\s*/\\s*m\\s*\\*\\s*deff|deff\\s*/\\s*m\\s*\\*\\s*n_indep)\\s*[)])\\s*[)]|(?:(?:base::)?ceiling[ \\t]*[(]\\s*(?:(?:[(]\\s*(?:n_indep\\s*\\*\\s*deff|deff\\s*\\*\\s*n_indep)\\s*[)]|(?:n_indep\\s*\\*\\s*deff|deff\\s*\\*\\s*n_indep))\\s*/\\s*m|n_indep\\s*\\*\\s*(?:[(]\\s*(?:deff\\s*/\\s*m)\\s*[)]|(?:deff\\s*/\\s*m))|(?:[(]\\s*(?:deff\\s*/\\s*m)\\s*[)]|(?:deff\\s*/\\s*m))\\s*\\*\\s*n_indep|deff\\s*\\*\\s*(?:[(]\\s*(?:n_indep\\s*/\\s*m)\\s*[)]|(?:n_indep\\s*/\\s*m))|(?:[(]\\s*(?:n_indep\\s*/\\s*m)\\s*[)]|(?:n_indep\\s*/\\s*m))\\s*\\*\\s*deff|n_indep\\s*/\\s*m\\s*\\*\\s*deff|deff\\s*/\\s*m\\s*\\*\\s*n_indep)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. DEFF equals 2.92, and rounding up (176 times 2.92) divided by 25 gives 21 starting depots per arm.", "no":"Write deff using the formula 1 + (m - 1) times icc, then divide (n_indep times deff) by m inside ceiling()."}
::hint Remember the parentheses around (m - 1) so R subtracts 1 before multiplying by icc.
::hint Multiply n_indep by deff, divide by m, and wrap the result in ceiling().
::solution
```r
# Compute DEFF and starting depots per arm when m = 25, ICC = 0.08, and n_indep = 176
m <- 25
icc <- 0.08
n_indep <- 176
deff <- 1 + (m - 1) * icc
depots_per_arm <- ceiling((n_indep * deff) / m)
depots_per_arm
```

=== step === concept
## One Planning Workflow, End to End

Keep these four decisions together whenever you size a new trial:

| Decision | Rule or tool | Courier example |
|---|---|---|
| Choose the target effect | Fix MDE from practical value, never a lucky pilot | 6 min speedup (not 16 min from pilot) |
| Pick the sizing method | `power.t.test()` for averages, `power.prop.test()` for rates, or a simulation loop | 176 routes/arm (continuous), 294 (binary) |
| Respect scaling cost | Inverse-square rule: halving MDE needs about 4x more data | 8 min takes 100, 4 min takes 394 |
| Adjust for clusters | Multiply by `DEFF = 1 + (m - 1) * ICC`, simulate and test cluster means | 27 depots/arm (540 routes) at ICC = 0.10 |

Always round sample sizes **up** with `ceiling()`, and double the per-arm number to budget the full two-group study. When cluster counts are small, follow your DEFF starting estimate with a quick depot-mean simulation so your true power actually clears 80%.

=== step === concept
## References
::prose-only the sources are text, not a visual

- R Core Team, [power.t.test manual page](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.t.test.html)
- R Core Team, [power.prop.test manual page](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.prop.test.html)
- Gelman, A. & Carlin, J. (2014), [Beyond Power Calculations: Assessing Type S and Type M Errors](https://doi.org/10.1177/1745691614551642)
- Campbell, M. J., Donner, A. & Klar, N. (2007), [Developments in cluster randomized trials and Statistics in Medicine](https://doi.org/10.1002/sim.2731)

=== step === complete
## Sample-Size Planning Complete

You can now size continuous and binary trials with `power.t.test()`, `power.prop.test()`, and base R candidate-`n` simulation sweeps to reach 80% power. Along the way, you applied the inverse-square rule: cutting the MDE in half roughly quadruples the required sample size.

You also saw why trusting a significant small pilot falls into the winner's curse, and how to inflate and simulate cluster-randomized trials with `DEFF = 1 + (m - 1) * ICC` and depot-mean t-tests.
