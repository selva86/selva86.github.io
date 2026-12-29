---
title: "Causal Inference from Data Lesson 4: Matching Methods for Causal Inference"
description: "Build nearest-neighbor and caliper matches in base R, check covariate balance with standardized mean differences, and diagnose how dropped controls and treated units affect variance and the ATT."
keywords: "matching methods, nearest-neighbor matching, caliper matching, standardized mean difference, common support, causal inference in R"
difficulty: "intermediate"
post_type: "LESSON"
curriculum_id: "4.130.4"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "4"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Propensity-Scores-and-Inverse-Probability-Weights"
course_next: "Difference-in-Differences-and-Its-One-Assumption"
catalog_blurb: "Build matched groups, check balance, and spot dropped units."
target_minutes: "13"
---

=== step === cover
## Matching Methods for Causal Inference

<img src="www/lesson-scenes/Matching-and-What-It-Throws-Away.webp" alt="Compact stepped shelf with emerald green notebooks resting on the lower steps, kraft tan notebooks on the higher steps, a middle pair joined by an amber clasp, and unpaired notebooks left on each end" class="lesson-scene-img">

At Oakridge Community College, students took a week-2 diagnostic math quiz before advisors invited struggling students to an extra tutoring workshop. At the end of the term, the dean checked final exam scores and got a shock: tutored students averaged 66.8 while untutored students averaged 71.9.

The workshop looked about 5 points worse, as if tutoring hurt students. The catch is how seats were offered: advisors steered lower-scoring students into tutoring, so the two groups started the term in very different places.

Before judging the workshop, you need to compare students who started at similar scores. Yet once you try to pair them up, some students will not have a close twin.

How do you build a fair comparison group from observational records, and what do you lose when unmatched students get left out?

=== step === concept
## Meet Nine Students by Hand

Start small with nine students and their week-2 diagnostic `quiz` scores (out of 100). Four attended the tutoring workshop (`T1` through `T4`), and five did not (`C1` through `C5`).

| Group | Student scores (`quiz`) | Average |
|---|---|---|
| Tutored (`T1` to `T4`) | 48, 56, 62, 70 | 59.0 |
| Untutored (`C1` to `C5`) | 57, 61, 69, 78, 86 | 70.2 |

The untutored group started 11.2 quiz points ahead. **Nearest-neighbor matching** pairs each tutored student with the untutored student whose starting score is closest, measured by the absolute distance `abs(control - treated)`.

Match **without replacement** from `T1` to `T4`, removing each chosen control so it cannot be reused:

- `T1` (48) pairs with `C1` (57), gap 9.
- `T2` (56) wants `C1` (57), which is taken, so it settles for `C2` (61), gap 5.
- `T3` (62) takes `C3` (69), gap 7.
- `T4` (70) takes `C4` (78), gap 8.

Control `C5` (86) is left unused. The matched control average drops from 70.2 to 66.25, yet it still sits 7.25 points above the tutored average of 59.0.

Notice order matters too. If `T2` (56) had gone first, it would have grabbed `C1` (57) at a gap of 1, pushing `T1` (48) out to `C2` (61) at a gap of 13.

=== step === quiz
## Quick Check: Matching Without Replacement

Using the same scores (`T1=48, T2=56, T3=62, T4=70` and `C1=57, C2=61, C3=69, C4=78, C5=86`), suppose you match **without replacement** starting with `T1` first. Who does `T2` (56) get paired with?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Because T1 already took C1 (57), the closest remaining untutored student for T2 (56) is C2 (61), a gap of 5 points.", "no":"Remember that without replacement removes each chosen control right away. Check which controls are still free after T1 claims C1."}
- `C1` (57), because it is only 1 point away
- `C2` (61), because `C1` is already taken by `T1`
- `C3` (69), because `C2` is kept for `T3`
::hint Without replacement means each control student can only be matched once.
::hint `T1` (48) goes first and claims `C1` (57). Which remaining control is closest to 56?

=== step === concept
## Reusing Controls vs Setting a Limit

Compare all three rules on the same nine students below.

<img src="www/lesson-diagrams/Matching-and-What-It-Throws-Away/toy-matching-compare.svg" alt="Number-line diagram comparing without replacement, with replacement, and a 3-point caliper across the four tutored and five untutored Oakridge students" class="lesson-diagram">

In row 2, **matching with replacement** lets controls be reused: `T1 -> C1` (9), `T2 -> C1` (1), `T3 -> C2` (1), and `T4 -> C3` (1). Controls `C4` and `C5` sit unused.

Those four gaps (`9, 1, 1, 1`) average **3.00 points**, down from `7.25`. That is distinct from the signed group-mean difference of **-2.00** (`59.0 - 61.0`).

In row 3, **caliper matching** caps the gap at 3 points. `T1` (48) sits 9 points from `C1` (57), so it is dropped as outside **common support**, where both groups overlap.

Kept pairs (`T2 -> C1`, `T3 -> C2`, `T4 -> C3`) each have gap `1` (**1.00 pt** mean absolute gap), averaging `62.67` vs `62.33` (`+0.33` signed). The cost: `T1` vanished from the matched treated group.

=== step === quiz
## Check: Match Each Rule to Its Trade-Off

Connect each matching rule to the main trade-off shown in the nine-student diagram.

::match {"gate":true, "prompt":"Pair each rule with its direct consequence.", "pairs":[["Without replacement","Each control is used once, so early pairs can force bad later matches"],["With replacement","Closer matches are found, but reused controls carry extra weight"],["Caliper limit","Poor pairs are dropped, shrinking which treated units remain"]],"ok":"Yes. Every matching rule trades match closeness against how controls are weighted or which treated units stay in the study.", "no":"Look back at the three rows: row 1 blocks reuse, row 2 reuses C1 twice, and row 3 crosses out T1."}
::hint Ask what happens to `C1` in row 2 and to `T1` in row 3.

=== step === concept
## Measuring Balance with SMD

Saying two groups are "2 quiz points apart" depends on the test's scale. On a 10-point quiz, 2 points is huge; on a 1,000-point exam, 2 points is tiny.

To put balance on one universal ruler, analysts divide the difference in group averages by the **pooled standard deviation** (a typical spread combining both groups). That number is the **standardized mean difference** (SMD):

$$SMD = \frac{\bar{x}_{\text{treated}} - \bar{x}_{\text{control}}}{\sqrt{(s_{\text{treated}}^2 + s_{\text{control}}^2)/2}}$$

Check the nine-student example under each stage:

- **Before matching:** `(59.0 - 70.2) / 10.71 = -1.05` (far apart, negative because tutored students scored lower).
- **With replacement (4 pairs):** `(59.0 - 61.0) / 7.70 = -0.26` (closer, yet still too far apart).
- **After caliper 3 (3 pairs):** `(62.67 - 62.33) / 6.58 = 0.05` (tiny gap relative to the spread).

In practice, analysts check that `|SMD| < 0.1` (meaning between `-0.1` and `+0.1`) on every observed confounder. Notice the absolute value bars: both `-0.26` and `+0.26` fail the balance check.

=== step === quiz
## Check: Spot Balanced Groups

Which of these reported SMD values pass the standard `|SMD| < 0.1` balance threshold? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Right. Balance depends on distance from zero, so both -0.06 and 0.04 are inside the 0.1 threshold, while -0.26 and 0.18 exceed it.", "no":"Check the absolute value of each number, ignoring the minus sign. Only values strictly smaller than 0.1 in magnitude pass."}
- `-0.06`
- `0.04`
- `-0.26`
- `0.18`
::hint Drop the sign first: is `|-0.06|` smaller than `0.1`? What about `|-0.26|`?

=== step === concept
## The Full Oakridge Cohort in R

Now scale up from 9 students to a simulated 300-student cohort at Oakridge. The code uses `pmin()` and `pmax()` to keep quiz scores inside 28 to 96, `plogis()` to turn scores into tutoring probabilities, and `which()` to list the row positions of tutored (`trt`) and untutored (`ctrl`) students.

Because this is a simulation, we also store each student's true tutoring boost `tau`, which helps lower-scoring students more than high-scoring ones. In real data, `tau` is never observed, so having it here lets us grade each matching method against the true full **ATT** (average treatment effect on the treated).

```r
# Simulate 300 Oakridge students and compute the raw gap and SMD
set.seed(42)
quiz <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
tutored <- rbinom(300, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(300, 0, 4))))
trt <- which(tutored == 1); ctrl <- which(tutored == 0)

smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)
round(c(
  n_trt = length(trt), n_ctrl = length(ctrl),
  mean_trt = mean(final[trt]), mean_ctrl = mean(final[ctrl]),
  naive = mean(final[trt]) - mean(final[ctrl]),
  raw_smd = smd(quiz[trt], quiz[ctrl]), true_att = mean(tau[trt])
), 2)
#>     n_trt    n_ctrl  mean_trt mean_ctrl     naive   raw_smd  true_att
#>    101.00    199.00     66.81     71.88     -5.07     -1.56     10.33
```

There are 101 tutored students and 199 untutored students. Tutored students scored 66.81 on the final exam while untutored students scored 71.88, producing a misleading naive gap of **-5.07 points**.

Yet the raw `quiz` SMD is **-1.56** (more than 15 times the 0.1 limit!), and the true full ATT across all 101 tutored students is actually **+10.33 points**.

=== step === concept
## Nearest-Neighbor Without Replacement in R

Let us run **greedy** nearest-neighbor matching **without replacement** (picking the closest available control for one student at a time without revisiting earlier pairs) on all 101 tutored students. Five base-R tools do the work:

- `integer()` creates an empty slot vector, and `seq_along()` counts `1` through `101`.
- `abs()` measures quiz distance, and `which.min()` returns the position of the smallest gap.
- `pool[-j]` deletes the chosen control so it cannot be picked again.

Note that `pool[j]` maps that position inside the shrinking pool back to the student's original row number.

```r
# Greedy nearest-neighbor matching without replacement on quiz score
set.seed(42)
quiz <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
tutored <- rbinom(300, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(300, 0, 4))))
trt <- which(tutored == 1); ctrl <- which(tutored == 0)
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

pool <- ctrl; m_wor <- integer(length(trt))
for (k in seq_along(trt)) {
  j <- which.min(abs(quiz[pool] - quiz[trt[k]]))
  m_wor[k] <- pool[j]
  pool <- pool[-j]
}
round(c(
  est = mean(final[trt] - final[m_wor]),
  smd = smd(quiz[trt], quiz[m_wor]),
  max_gap = max(abs(quiz[trt] - quiz[m_wor])),
  unused_ctrl = length(pool)
), 2)
#>         est         smd     max_gap unused_ctrl
#>        2.33       -0.95       39.00       98.00
```

Matching without replacement flips the sign from `-5.07` to **+2.33**, but it misses the true +10.33 ATT by 8 points. Its SMD is still **-0.95**, and its worst pair matches two students **39 quiz points apart** while leaving **98 untutored students unused**.

Why did it struggle so hard? Because the pool ran out of low-scoring controls quickly, forcing later tutored students to pair with much higher-scoring untutored students.

=== step === quiz
## Predict One Tiny Matching Call

Before writing your own matching loop, predict what this single line of R returns.

::predict {"correct":2, "gate":true, "code":"pool <- c(57, 61, 69); pool[which.min(abs(pool - 56))]", "ok":"Right. The absolute distances are 1, 5, and 13, so which.min() returns position 1, and pool[1] is 57.", "no":"Compute abs(pool - 56) for all three scores first: 1, 5, and 13. Then remember which.min() returns the position of the smallest value, and pool[...] pulls that score."}
- `1`
- `57`
- `61`
::hint `abs(c(57, 61, 69) - 56)` evaluates to `c(1, 5, 13)`.
::hint `which.min(c(1, 5, 13))` returns `1`, and then `pool[1]` extracts the score at position 1.

=== step === tryit
## Try It: Match With Replacement

To allow controls to be reused, search the full `ctrl` vector on every step instead of shrinking `pool`. Fill in the blank inside `which.min()` so each tutored student `trt[k]` picks the closest `quiz` score in `ctrl` (using `abs()`).

```r
# Match each tutored student to the closest untutored quiz score (with replacement)
set.seed(42)
n <- 300
quiz <- round(pmin(96, pmax(28, rnorm(n, mean = 65, sd = 14))))
tutored <- rbinom(n, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(n, 0, 4))))
trt <- which(tutored == 1)
ctrl <- which(tutored == 0)

m_wr <- integer(length(trt))
for (k in seq_along(trt)) {
  j <- which.min(____)
  m_wr[k] <- ctrl[j]
}
round(mean(final[trt] - final[m_wr]), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bctrl[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\x5B[ \\t]*-)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(j|ctrl|m_wr)[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*[;{][^#\\n]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?[^#\\n]*)\\b\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bm_wr\\x5B[^\\x5D\\n]*\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*[;{][^#\\n]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?[^#\\n]*)\\bm_wr(?:\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bm_wr\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bctrl\\x5B[ \\t]*j[ \\t]*\\x5D(?:[^#\\n]*[;{][^#\\n]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?[^#\\n]*)\\bj[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{]|(?:[^#\\n]*[;{])?[ \\t]*for[ \\t]*[(](?:[^()#\\n]|[(][^()#\\n]*[)])*[)][ \\t]*(?:[{][ \\t]*)?)?[ \\t]*j[ \\t]*(?:<-|=)[ \\t]*which\\.min[ \\t]*[(]\\s*abs[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)|(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D))\\s*[)]|(?:(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)|(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)))\\s*[)]\\s*[)][ \\t]*(?:[}][ \\t]*)?(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{]|(?:[^#\\n]*[;{])?[ \\t]*for[ \\t]*[(](?:[^()#\\n]|[(][^()#\\n]*[)])*[)][ \\t]*(?:[{][ \\t]*)?)?[ \\t]*m_wr\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*ctrl\\x5B[ \\t]*j[ \\t]*\\x5D[ \\t]*(?:[}][ \\t]*)?(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{]|(?:[^#\\n]*[;{])?[ \\t]*for[ \\t]*[(](?:[^()#\\n]|[(][^()#\\n]*[)])*[)][ \\t]*(?:[{][ \\t]*)?)?[ \\t]*m_wr\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*ctrl\\x5B[ \\t]*which\\.min[ \\t]*[(]\\s*abs[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)|(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D))\\s*[)]|(?:(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)|(?:[(]\\s*quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*trt\\x5B[ \\t]*k[ \\t]*\\x5D[ \\t]*\\x5D)\\s*-\\s*(?:[(]\\s*quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D\\s*[)]|quiz\\x5B[ \\t]*ctrl[ \\t]*\\x5D)))\\s*[)]\\s*[)][ \\t]*\\x5D[ \\t]*(?:[}][ \\t]*)?(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work. Allowing reuse jumped the estimate from 2.33 to 8.56, far closer to the true full ATT of 10.33.", "no":"Measure the absolute distance between all control quiz scores quiz[ctrl] and the current treated quiz score quiz[trt[k]] inside abs()."}
::hint Subtract `quiz[trt[k]]` from `quiz[ctrl]` (either order works).
::hint Wrap the subtraction in `abs(...)` so negative gaps do not trick `which.min()`.
::solution
```r
# Match each tutored student to the closest untutored quiz score (with replacement)
set.seed(42)
n <- 300
quiz <- round(pmin(96, pmax(28, rnorm(n, mean = 65, sd = 14))))
tutored <- rbinom(n, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(n, 0, 4))))
trt <- which(tutored == 1)
ctrl <- which(tutored == 0)

m_wr <- integer(length(trt))
for (k in seq_along(trt)) {
  j <- which.min(abs(quiz[ctrl] - quiz[trt[k]]))
  m_wr[k] <- ctrl[j]
}
round(mean(final[trt] - final[m_wr]), 2)
```

=== step === concept
## What Matching With Replacement Throws Away

Matching with replacement moved the estimate to `8.56`, close to the true `10.33`. Before celebrating, inspect what happened to the 199 untutored students using `unique()` (distinct controls chosen), `table()` (how often each control was reused), and `sort(..., decreasing = TRUE)`.

```r
# Check balance, discarded controls, and reuse counts after matching with replacement
set.seed(42)
quiz <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
tutored <- rbinom(300, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(300, 0, 4))))
trt <- which(tutored == 1); ctrl <- which(tutored == 0)
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

m_wr <- integer(length(trt))
for (k in seq_along(trt)) m_wr[k] <- ctrl[which.min(abs(quiz[ctrl] - quiz[trt[k]]))]

round(c(
  smd = smd(quiz[trt], quiz[m_wr]), max_gap = max(abs(quiz[trt] - quiz[m_wr])),
  unique_ctrl = length(unique(m_wr)), unused_ctrl = length(ctrl) - length(unique(m_wr)),
  max_reuse = max(table(m_wr))
), 2)
#>         smd     max_gap unique_ctrl unused_ctrl   max_reuse
#>       -0.06        9.00       24.00      175.00       17.00
sort(table(m_wr), decreasing = TRUE)[1:3]
#> m_wr
#>  98 162 201
#>  17  17  10
```

Balance finally passed! The SMD fell to **-0.06** (well inside `|SMD| < 0.1`), and the worst pair shrunk from 39 points to **9 points**.

Yet look at what got thrown away: out of 199 untutored students, only **24 unique controls** were used, discarding **175 controls (88%)**. Two controls (student row IDs `98` and `162`, scoring `45` and `50` on the quiz) were each reused **17 times**, and just three supplied **44 of the 101 matches**.

Relying heavily on a few repeated controls **raises variance and lowers precision**: one unusually lucky or unlucky exam score gets amplified 17 times.

=== step === quiz
## Check: How Much Can One Reused Control Move the Estimate?

Suppose untutored student `98` is matched to 17 of the 101 tutored students. If that single student happened to score 10 points lower on the final exam because of a bad day, how many points higher would the matched estimate jump?

::slider-guess {"gate":true, "min":0, "max":5, "step":0.1, "start":0.5, "answer":1.7, "tol":0.2, "label":"Jump in matched estimate (final exam points)", "unit":" pts", "ok":"Spot on. With 17 copies inside a 101-student average, a 10-point swing moves the estimate by 17 times 10 divided by 101, which is 1.68 points.", "no":"Multiply the 10-point change by how many times student 98 appears (17), then divide by the total number of matched pairs (101)."}
::hint Because student 98 is reused 17 times, their exam score enters the 101-pair average 17 times.
::hint Compute 17 times 10 divided by 101.

=== step === concept
## Common Support and Varying Gains

Even with replacement, the worst gap was still 9 quiz points because 6 tutored students scored below 37, the lowest score among all 199 untutored students. **Common support** is the overlapping score range where both groups actually have students to compare.

<img src="www/lesson-diagrams/Matching-and-What-It-Throws-Away/common-support-estimand.svg" alt="Two stacked charts over week-2 quiz scores showing 6 tutored students below 37 with no controls, 54 unused controls above 77, and a true tutoring boost that falls from +19.2 to +2.05" class="lesson-diagram">

Of the 6 tutored students below 37, five (scores 28 or 31) sit 6 to 9 points below the lowest control (`37`), while one (score 35) passes a 3-point caliper. Two more at score 41 sit 4 points from `45`, so `5 + 2 = 7` miss the caliper.

Look at panel B: tutoring helps struggling students far more (`+19.2` at quiz 28 vs `+2.05` at quiz 77). Because the gain varies with starting score, dropping low-scoring treated students silently changes your **estimand** (the exact group average your estimator actually targets).

=== step === concept
## 3-Point vs 1-Point Caliper in R

Compare a **3-point caliper** (`cal3`) against a tighter **1-point caliper** (`cal1`). Below, `rbind()` stacks the two summary vectors as rows, and nested indexing like `final[trt[cal3]]` or `quiz[m_wr[cal3]]` pulls scores only for pairs where `cal3` is `TRUE`.

Column `true_sub` is the mean true gain among kept tutored students; `true_drop` is the mean true gain among dropped ones.

```r
# Compare a 3-point caliper and a tight 1-point caliper on the Oakridge cohort
set.seed(42)
quiz <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
tutored <- rbinom(300, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(300, 0, 4))))
trt <- which(tutored == 1); ctrl <- which(tutored == 0)
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

m_wr <- integer(length(trt))
for (k in seq_along(trt)) m_wr[k] <- ctrl[which.min(abs(quiz[ctrl] - quiz[trt[k]]))]
gap <- abs(quiz[trt] - quiz[m_wr])
cal3 <- gap <= 3; cal1 <- gap <= 1
round(rbind(
  cal3 = c(
    kept = sum(cal3), drop = sum(!cal3),
    est = mean(final[trt[cal3]] - final[m_wr[cal3]]),
    true_sub = mean(tau[trt[cal3]]), true_drop = mean(tau[trt[!cal3]]),
    smd = smd(quiz[trt[cal3]], quiz[m_wr[cal3]])
  ),
  cal1 = c(
    kept = sum(cal1), drop = sum(!cal1),
    est = mean(final[trt[cal1]] - final[m_wr[cal1]]),
    true_sub = mean(tau[trt[cal1]]), true_drop = mean(tau[trt[!cal1]]),
    smd = smd(quiz[trt[cal1]], quiz[m_wr[cal1]])
  )
), 2)
#>      kept drop  est true_sub true_drop   smd
#> cal3   94    7 8.65     9.78     17.60 -0.02
#> cal1   76   25 7.86     8.90     14.66  0.00
```

- **3-point caliper** (`cal3`): Keeps `94` tutored students and drops `7` (average true gain **+17.60**). Balance improves to `smd = -0.02`, and the estimate **8.65** tracks a shifted target of **+9.78**.
- **1-point caliper** (`cal1`): Hits a spotless **smd = 0.00**, yet drops **25 students (25%)** whose true gain averaged **+14.66**. The estimate **7.86** now targets the **matched-subset ATT** (**+8.90**), shifted **1.43 points** below the full ATT (**+10.33**).

=== step === tryit
## Try It: Apply a 2-Point Caliper

Test a middle ground on the same Oakridge matches: keep only pairs with a `gap` of at most 2 quiz points (including ties at exactly 2), then compute the matched estimate on the kept subset.

```r
# Keep only pairs within 2 quiz points and compute the matched estimate
set.seed(42)
n <- 300
quiz <- round(pmin(96, pmax(28, rnorm(n, mean = 65, sd = 14))))
tutored <- rbinom(n, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(n, 0, 4))))
trt <- which(tutored == 1)
ctrl <- which(tutored == 0)
m_wr <- integer(length(trt))
for (k in seq_along(trt)) {
  m_wr[k] <- ctrl[which.min(abs(quiz[ctrl] - quiz[trt[k]]))]
}
gap <- abs(quiz[trt] - quiz[m_wr])

keep <- ____
cal_est <- mean(final[trt[keep]] - final[m_wr[keep]])
c(kept = sum(keep), dropped = sum(!keep), est = round(cal_est, 2))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(keep|cal_est)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cal_est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bkeep\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*keep[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*keep[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:gap|abs[ \\t]*[(]\\s*(?:quiz\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D|quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*trt[ \\t]*\\x5D)\\s*[)])\\s*<=\\s*2(?:\\.0+)?|2(?:\\.0+)?\\s*>=\\s*(?:gap|abs[ \\t]*[(]\\s*(?:quiz\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D|quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*trt[ \\t]*\\x5D)\\s*[)]))\\s*[)]|(?:(?:gap|abs[ \\t]*[(]\\s*(?:quiz\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D|quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*trt[ \\t]*\\x5D)\\s*[)])\\s*<=\\s*2(?:\\.0+)?|2(?:\\.0+)?\\s*>=\\s*(?:gap|abs[ \\t]*[(]\\s*(?:quiz\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D|quiz\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*-\\s*quiz\\x5B[ \\t]*trt[ \\t]*\\x5D)\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cal_est[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:mean[ \\t]*[(]\\s*(?:final\\x5B[ \\t]*trt\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D\\s*-\\s*final\\x5B[ \\t]*m_wr\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D|[(]\\s*final\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*final\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*[)]\\x5B[ \\t]*keep[ \\t]*\\x5D)(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]|mean[ \\t]*[(]\\s*final\\x5B[ \\t]*trt\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]\\s*-\\s*mean[ \\t]*[(]\\s*final\\x5B[ \\t]*m_wr\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:mean[ \\t]*[(]\\s*(?:final\\x5B[ \\t]*trt\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D\\s*-\\s*final\\x5B[ \\t]*m_wr\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D|[(]\\s*final\\x5B[ \\t]*trt[ \\t]*\\x5D\\s*-\\s*final\\x5B[ \\t]*m_wr[ \\t]*\\x5D\\s*[)]\\x5B[ \\t]*keep[ \\t]*\\x5D)(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]|mean[ \\t]*[(]\\s*final\\x5B[ \\t]*trt\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]\\s*-\\s*mean[ \\t]*[(]\\s*final\\x5B[ \\t]*m_wr\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\x5D(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. A 2-point caliper keeps 89 tutored students, drops 12, and estimates 8.52 (right between the 3-point and 1-point calipers).", "no":"Use the inclusive comparison operator less-than-or-equal-to with gap and 2 so pairs at distance 2 stay in."}
::hint "At most 2" includes 2 itself, so write a logical test comparing `gap` to `2`.
::hint Use `gap <= 2` on the right-hand side of `keep <-`.
::solution
```r
# Keep only pairs within 2 quiz points and compute the matched estimate
set.seed(42)
n <- 300
quiz <- round(pmin(96, pmax(28, rnorm(n, mean = 65, sd = 14))))
tutored <- rbinom(n, 1, plogis(-0.12 * (quiz - 54)))
tau <- pmax(2, 8 + 0.35 * (60 - quiz))
final <- round(pmin(100, pmax(0, 12 + 0.85 * quiz + tau * tutored + rnorm(n, 0, 4))))
trt <- which(tutored == 1)
ctrl <- which(tutored == 0)
m_wr <- integer(length(trt))
for (k in seq_along(trt)) {
  m_wr[k] <- ctrl[which.min(abs(quiz[ctrl] - quiz[trt[k]]))]
}
gap <- abs(quiz[trt] - quiz[m_wr])

keep <- gap <= 2
cal_est <- mean(final[trt[keep]] - final[m_wr[keep]])
c(kept = sum(keep), dropped = sum(!keep), est = round(cal_est, 2))
```

=== step === quiz
## Check: What Changed When the Caliper Tightened?

Fill in the three blanks to summarize what a tight caliper actually does.

::fill-blank {"gate":true, "prompt":"Tightening a caliper improves covariate ___ by dropping poor pairs, but discarding treated units shifts the estimand away from the full ___ to only the ___ subset.", "blanks":["balance","ATT","matched"], "bank":["balance","ATT","matched","variance","ATE","control"], "ok":"Exactly right. Smaller calipers polish covariate balance at the risk of changing who your causal estimate actually describes.", "no":"Think about the three shifts from cal3 to cal1: SMD went to 0.00 (balance), and dropping 25 tutored students moved the target off the full ATT onto the matched subset."}
::hint The first word is what SMD measures.
::hint Matching each treated student to a control originally targets the average effect on the treated.

=== step === concept
## Propensity-Score Matching and the Hidden Trap

So far we matched on one column (`quiz`). Now consider a new 2-covariate simulation (`tut2`) that adds missed homework assignments (`missed_hw`), yielding **94 tutored students** and **206 untutored students** (rather than 101 and 199).

<img src="www/lesson-diagrams/Matching-and-What-It-Throws-Away/same-score-different-mix.webp" alt="Two level stacks of hardcover notebooks side by side on a shelf, thick-bottom and thin-top in emerald green, thin-bottom and thick-top in kraft tan, linked by a flat amber clasp" data-caption="Matching on one combined height (amber clasp) pairs opposite layer mixes, leaving individual covariates unbalanced between treated (green) and control (tan)." class="lesson-intuition-img">

Fit a logistic model with `glm(..., family = binomial)` to predict tutoring from both variables, and pull each student's predicted probability with `fitted()`. Matching on that single **propensity score** (`ps2`) uses the exact same loop.

```r
# Match on a 2-covariate propensity score (94 tutored) and check raw vs ps_wr balance
set.seed(42)
quiz2 <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
missed_hw <- pmax(0, round(rnorm(300, mean = 2.5 - 0.03 * (quiz2 - 65), sd = 1.2)))
tut2 <- rbinom(300, 1, plogis(-0.10 * (quiz2 - 55) + 0.45 * (missed_hw - 2.5)))
trt2 <- which(tut2 == 1); ctrl2 <- which(tut2 == 0)
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

ps2 <- fitted(glm(tut2 ~ quiz2 + missed_hw, family = binomial))
m_ps2 <- integer(length(trt2))
for (k in seq_along(trt2)) m_ps2[k] <- ctrl2[which.min(abs(ps2[ctrl2] - ps2[trt2[k]]))]

round(rbind(
  raw = c(quiz = smd(quiz2[trt2], quiz2[ctrl2]), hw = smd(missed_hw[trt2], missed_hw[ctrl2]), ps = smd(ps2[trt2], ps2[ctrl2])),
  ps_wr = c(quiz = smd(quiz2[trt2], quiz2[m_ps2]), hw = smd(missed_hw[trt2], missed_hw[m_ps2]), ps = smd(ps2[trt2], ps2[m_ps2]))
), 2)
#>        quiz   hw   ps
#> raw   -1.43 0.80 1.59
#> ps_wr -0.07 0.11 0.04
```

Before matching (`raw`), all three SMDs fail badly: `quiz = -1.43`, `hw = 0.80`, and `ps = 1.59`. After matching on `ps2` with replacement (`ps_wr`), `ps` (`0.04`) and `quiz` (`-0.07`) pass `< 0.1`, yet `missed_hw` is still **0.11**.

Why? Different mixes of `quiz2` and `missed_hw` can share the same combined propensity score, so matching on `ps2` can leave an individual covariate slightly off-balance. Always check SMD on **every original covariate**, never only on `ps2`.

=== step === concept
## Adding a 0.05 Propensity-Score Caliper

Now add a **0.05 caliper** on `ps2`. Because propensity scores are probabilities on `[0, 1]`, `0.05` means pairs must sit within **5 percentage points** of predicted tutoring probability.

```r
# Apply a 0.05 probability caliper to the 94-treated propensity-score match
set.seed(42)
quiz2 <- round(pmin(96, pmax(28, rnorm(300, mean = 65, sd = 14))))
missed_hw <- pmax(0, round(rnorm(300, mean = 2.5 - 0.03 * (quiz2 - 65), sd = 1.2)))
tut2 <- rbinom(300, 1, plogis(-0.10 * (quiz2 - 55) + 0.45 * (missed_hw - 2.5)))
tau2 <- pmax(2, 8 + 0.35 * (60 - quiz2))
final2 <- round(pmin(100, pmax(0, 12 + 0.85 * quiz2 - 1.5 * missed_hw + tau2 * tut2 + rnorm(300, 0, 4))))
trt2 <- which(tut2 == 1); ctrl2 <- which(tut2 == 0)
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

ps2 <- fitted(glm(tut2 ~ quiz2 + missed_hw, family = binomial))
m_ps2 <- integer(length(trt2))
for (k in seq_along(trt2)) m_ps2[k] <- ctrl2[which.min(abs(ps2[ctrl2] - ps2[trt2[k]]))]
kp2 <- abs(ps2[trt2] - ps2[m_ps2]) <= 0.05

round(c(
  quiz = smd(quiz2[trt2[kp2]], quiz2[m_ps2[kp2]]),
  hw = smd(missed_hw[trt2[kp2]], missed_hw[m_ps2[kp2]]),
  ps = smd(ps2[trt2[kp2]], ps2[m_ps2[kp2]])
), 2)
#> quiz   hw   ps
#> 0.01 0.06 0.01
round(c(
  kept = sum(kp2),
  dropped = sum(!kp2),
  est = mean(final2[trt2[kp2]] - final2[m_ps2[kp2]]),
  true_sub = mean(tau2[trt2[kp2]]),
  full_att = mean(tau2[trt2])
), 2)
#>     kept  dropped      est true_sub full_att
#>    84.00    10.00     8.33     9.54    10.36
```

Every balance metric drops well under `0.1`: `quiz = 0.01`, `hw = 0.06`, and `ps = 0.01`. The same trade-off returns: out of all `94` tutored students, `kept = 84` remain and `dropped = 10` are cut (`84 + 10 = 94`).

The matched estimate **est = 8.33** now targets **true_sub = 9.54** rather than **full_att = 10.36** across all 94 tutored students.

=== step === widget
## Explore Propensity-Score Overlap

To see how propensity-score matching reshapes overlap across a larger population, toggle between **Before matching** and **After matching** in this separate 600-unit example (the R block below uses `set.seed(1)`) and watch the mirrored histograms line up as the SMD drops below 0.1.

::widget matching-overlap {}

Notice the R block below the chart verifies balance on `x`, the observed confounder. Balancing observed variables never rules out hidden confounders you did not measure.

=== step === quiz
## Check: Order the Matching Workflow

Put these four steps of a sound matching analysis in the order you should run them.

::reorder {"gate":true, "prompt":"Drag the four steps into the right sequence from start to finish.", "ok":"Clean workflow. Diagnosing imbalance first, matching second, checking every covariate third, and reporting what got thrown away last keeps the estimate honest.", "no":"Start by measuring the raw imbalance before pairing anyone, and finish by reporting discarded units and the exact estimand you actually estimated."}
- Check raw SMDs and overlap before matching
- Match each treated unit to the closest control
- Verify SMD under 0.1 on every original covariate
- Report dropped units, reused controls, and the matched estimand
::hint Before you pair anyone, you need to know how far apart the groups started.
::hint You can only report which treated units were dropped after matching and balance checks are done.

=== step === concept
## Summary and What Matching Cannot Fix

Every matching choice trades balance, sample size, and which population the estimate describes. Here is the full Oakridge scorecard side by side:

| Method | Kept treated | Dropped treated | Key SMD | Estimate | True target |
|---|---|---|---|---|---|
| Naive (unmatched) | 101 | 0 | -1.56 (`quiz`) | -5.07 | 10.33 (full ATT) |
| Nearest-neighbor without replacement | 101 | 0 | -0.95 (`quiz`) | +2.33 | 10.33 (full ATT) |
| Nearest-neighbor with replacement | 101 | 0 | -0.06 (`quiz`) | +8.56 | 10.33 (full ATT) |
| Caliper 1 pt (`quiz`) | 76 | 25 | 0.00 (`quiz`) | +7.86 | 8.90 (subset) |
| 2-cov. PS caliper 0.05 (94-treated cohort) | 84 | 10 | 0.01 (`quiz`), 0.06 (`hw`) | +8.33 | 9.54 (subset of 10.36 full ATT) |

Rows 1 to 4 come from the 101-treated `quiz`-only cohort (full ATT `10.33`); row 5 comes from the separate 94-treated two-covariate cohort (`84 + 10 = 94`, full ATT `10.36`).

One hard limit remains across every row: matching **only balances observed confounders** that you put into the match. If tutored students were also more motivated than untutored students (an unobserved confounder), matching on `quiz` and `missed_hw` leaves that hidden bias completely untouched.

In production R workflows, practitioners often wrap these matching algorithms in the `MatchIt` package and automate covariate balance tables and plots with `cobalt`.

=== step === quiz
## Final Check: Diagnosing a Balanced Match

A colleague hands you caliper-matched results where the SMD is `0.02` on every measured column, but 35% of the lowest-scoring treated students were dropped for lacking a match. Which conclusion is sound?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Well reasoned. Dropping over a third of treated units changes the target from the full ATT to the matched subset, and hidden confounders remain outside what SMD can check.", "no":"Low SMD only tells you the kept pairs look similar on observed columns. Check what happened to the dropped 35% and remember unmeasured variables."}
- The estimate describes only the matched subset (not the full ATT), and unobserved confounders could still bias it
- An SMD of 0.02 proves the estimate equals the full ATT with zero bias
- Dropping the hard-to-match treated units guarantees higher precision than using the full dataset
::hint Ask two questions: who is no longer represented in the average, and what variables were never measured?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Stuart, E. A. (2010). [Matching Methods for Causal Inference: A Review and a Look Forward](https://pmc.ncbi.nlm.nih.gov/articles/PMC2943670/). *Statistical Science*, 25(1), 1-21.
- Rosenbaum, P. R., & Rubin, D. B. (1983). [The Central Role of the Propensity Score in Observational Studies for Causal Effects](https://doi.org/10.1093/biomet/70.1.41). *Biometrika*, 70(1), 41-55.
- Ho, D. E., Imai, K., King, G., Stuart, E. A., & Greifer, N. [MatchIt: Nonparametric Preprocessing for Parametric Causal Inference](https://cran.r-project.org/web/packages/MatchIt/vignettes/MatchIt.html). CRAN Vignette.
- Greifer, N. [cobalt: Covariate Balance Tables and Plots](https://cran.r-project.org/web/packages/cobalt/vignettes/cobalt.html). CRAN Vignette.

=== step === complete
## Lesson Complete

You ran nearest-neighbor matching (without and with replacement), built with-replacement and caliper matches in R, and checked balance on every original covariate with standardized mean differences.

You also diagnosed what matching throws away: unused controls and heavy control reuse raise variance, while a tight caliper that drops treated units outside common support shifts the estimand away from the full ATT. Keep asking both questions (who got dropped, and what stayed unobserved) whenever you read a matched comparison.
