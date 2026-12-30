---
title: "Experimental Design and A/B Testing Lesson 2: Randomization and Blocking"
description: "See why fair simple randomization still produces lopsided small studies, implement blocked randomization in base R, and adjust for block in lm() to unlock the smaller standard error."
catalog_blurb: "Prevent lopsided splits with blocked randomization and adjusted linear models."
keywords: "randomization, blocking, stratified randomization, experimental design, nuisance variable, standard error, base R"
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.2"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "2"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "Designing-a-Study-That-Can-Answer-the-Question"
course_next: "Factorial-Designs-and-the-Split-Plot-Trap"
target_minutes: "13"
webr: true
mathjax: false
---

=== step === cover
## Randomization and Blocking
<img src="www/lesson-scenes/Randomize-What-You-Can-Block-What-You-Cannot.webp" alt="A tilted two-pan balance scale holding three heavy amber blocks and one light green disc on the low left pan, against three light green discs and one heavy amber block on the high right pan" class="lesson-scene-img">

A neighborhood physiotherapy clinic tests whether a guided-strength routine helps knee patients walk longer without pain than the standard stretch sheet. The therapist drops all 24 names into a hat and draws 12 for each routine.

Four weeks later, the guided routine wins by nearly 9 extra minutes of pain-free walking. Yet the intake charts reveal a snag: pure luck handed 9 of the 12 mild injuries to guided and 9 of the 12 severe injuries to standard.

If a fair draw can still tilt a small study, how do we keep chance from scrambling the next trial?

=== step === concept
## Start with Eight Patients

Shrink the clinic down to 8 patients: 4 with a mild knee injury and 4 with a severe knee injury. Suppose mild patients naturally gain around 18 to 21 minutes of pain-free walking, severe patients gain around 6 to 9 minutes, and the `guided` routine truly adds exactly **3 minutes** for everyone compared to the standard stretch sheet (`control`).

Now look at what happens when one unlucky shuffle hands 3 mild patients to `guided` and 3 severe patients to `control`.

| Patient | Severity | Routine | Walking gain (min) |
|---|---|---|---|
| 1 | mild | guided | 24 |
| 2 | mild | guided | 22 |
| 3 | mild | guided | 23 |
| 4 | mild | control | 18 |
| 5 | severe | guided | 12 |
| 6 | severe | control | 7 |
| 7 | severe | control | 8 |
| 8 | severe | control | 6 |

Average the two arms: `guided` scores `(24 + 22 + 23 + 12) / 4 = 20.25` minutes, while `control` scores `(18 + 7 + 8 + 6) / 4 = 9.75` minutes. That gives an observed gap of **10.5 minutes**, even though the routine only adds 3 minutes.

Injury severity moves walking gain by about **12 minutes**, four times more than the routine itself. A known factor like severity that strongly pushes the outcome even though we are not testing it is called a **nuisance variable**.

=== step === quiz
## Quick Check: Why Did the Gap Jump?

In this 8-patient table, the `guided` routine truly adds only 3 minutes, yet it beat `control` by 10.5 minutes. What explains the extra 7.5 minutes?

| Patient | Severity | Routine | Walking gain (min) |
|---|---|---|---|
| 1 | mild | guided | 24 |
| 2 | mild | guided | 22 |
| 3 | mild | guided | 23 |
| 4 | mild | control | 18 |
| 5 | severe | guided | 12 |
| 6 | severe | control | 7 |
| 7 | severe | control | 8 |
| 8 | severe | control | 6 |

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Three of the four patients in guided had mild injuries, so the baseline gap between mild and severe patients flooded the comparison.", "no":"Remember, the guided routine added a flat 3 minutes to every patient who received it. Look at how many mild versus severe patients landed in each arm."}
- Guided received three mild injuries while control received three severe injuries.
- Guided stopped working for severe knee injuries.
- Measuring walking gain in minutes instead of meters doubled the difference.
::hint Count the mild rows assigned to guided and the mild rows assigned to control.

=== step === concept
## Build a 24-Patient Clinic Cohort

Let's scale back up to all 24 patients (12 `mild` and 12 `severe`). We store intake severity in `block` because we will soon group patients by it, and `base_gain` stores each patient's natural 4-week walking gain on `control`. Here `set.seed(2026)` locks R's random number generator so every run produces the exact same 24 patients.

The generator centers are `20` minutes for mild patients and `8` minutes for severe patients (plus patient-to-patient variation around 2 minutes).

Real clinics never get to see the same patient under both control and guided at once. Simulating `base_gain` gives us an answer key where we will apply a true lift of **+3.0 minutes** for `guided` next.

```r
# Simulate a 24-patient cohort's baseline walking gain on control
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, mean = 0, sd = 2), 1)
c(mild_mean = round(mean(base_gain[block == "mild"]), 1),
  severe_mean = round(mean(base_gain[block == "severe"]), 1),
  gap = round(mean(base_gain[block == "mild"]) - mean(base_gain[block == "severe"]), 1))
#>   mild_mean severe_mean         gap
#>        18.8         7.8        11.1
```

This cohort's realized baseline averages land at **18.8 minutes** for mild patients and **7.8 minutes** for severe patients, leaving an **11.1-minute** gap (unrounded `18.842 - 7.767 = 11.075`, which rounds to `11.1`).

=== step === concept
## One Unlucky Simple Random Draw

Now assign the two routines to those same 24 patients using one unlucky fair `sample()` draw (reproduced with `set.seed(61)`). Inside `c(...)`, `sum(trt == "guided" & block == "mild")` counts entries where both conditions are `TRUE` (since R treats `TRUE = 1, FALSE = 0`).

```r
# Run one unlucky simple random draw (seed 61) on the 24 patients
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, mean = 0, sd = 2), 1)
set.seed(61)
trt <- sample(rep(c("guided", "control"), each = 12))
gain <- base_gain + ifelse(trt == "guided", 3, 0)
c(mild_in_guided = sum(trt == "guided" & block == "mild"),
  mean_guided = round(mean(gain[trt == "guided"]), 2),
  mean_control = round(mean(gain[trt == "control"]), 2),
  est_gap = round(mean(gain[trt == "guided"]) - mean(gain[trt == "control"]), 2))
#> mild_in_guided    mean_guided   mean_control        est_gap
#>           9.00          19.08          10.53           8.56
```

That fair draw (seed 61) sent `9` of the `12` mild patients to `guided`, producing an estimated gap of **8.56 minutes** (rounded means give `19.08 - 10.53 = 8.55`, while unrounded `19.083 - 10.525` rounds to `8.56`), nearly triple the true `+3.0` minutes. Calling `sample()` across everyone at once is called **simple randomization**.

=== step === concept
## One Thousand Hat Draws

Maybe that single draw (seed 61) was a once-in-a-lifetime fluke. To check how often simple randomization produces a tilted split, let's put those exact same 24 patients back into the hat **1,000 times** using a `for` loop and record two numbers on each draw: the estimated gap and how many mild patients landed in `guided`.

<img src="www/lesson-diagrams/Randomize-What-You-Can-Block-What-You-Cannot/rocking-scale-average.webp" alt="A tilted two-pan balance scale with three amber blocks and one green disc on the low left pan and three green discs and one amber block on the high right pan, crossed by a dashed horizontal level line and curved double-ended motion arcs at both beam tips" data-caption="Repeated draws average to the level dashed line, yet one small draw can tilt heavy amber severe cases against green mild ones." class="lesson-intuition-img">

In the summary, `abs(mild_simple - 6) >= 2` flags draws at least 2 away from a balanced `6` (`8+` or `4` or fewer mild patients in `guided`). Multiplying `mean(condition)` by `100` averages `TRUE`/`FALSE` (`1`/`0`) into the percentage of draws where the condition held.

```r
# Repeat simple randomization 1,000 times on the same 24 patients
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, 0, 2), 1)
set.seed(42)
est_simple <- mild_simple <- numeric(1000)
for (i in 1:1000) {
  trt <- sample(rep(c("guided", "control"), each = 12))
  gain <- base_gain + ifelse(trt == "guided", 3, 0)
  est_simple[i] <- mean(gain[trt == "guided"]) - mean(gain[trt == "control"])
  mild_simple[i] <- sum(trt == "guided" & block == "mild")
}
round(c(mean_est = mean(est_simple), sd_est = sd(est_simple),
        pct_lopsided = mean(abs(mild_simple - 6) >= 2) * 100,
        pct_negative = mean(est_simple < 0) * 100), 2)
#>     mean_est       sd_est pct_lopsided pct_negative
#>         3.08         2.54        23.50        10.90
```

Read those four numbers carefully:

- `mean_est = 3.08`: across 1,000 draws, the average lands right on the true `+3.0` minutes. That is why statisticians say simple randomization is **unbiased on average**.
- `sd_est = 2.54`: from one draw to the next, the estimate swings wildly by roughly 2.5 minutes.
- `pct_lopsided = 23.50`: nearly **1 in 4 draws** hand `guided` either 8+ mild patients or 4 or fewer mild patients.
- `pct_negative = 10.90`: about **1 in 9 draws** flip below zero, making a helpful routine look harmful.

A real clinic only runs **one** 24-patient study, not 1,000. Being fair on average does not protect that single study from **finite-sample imbalance**.

=== step === quiz
## Quick Check: Read the Simulation

Which statements are true about running simple randomization 1,000 times on these 24 patients? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Simple randomization hits the true +3.0 minutes on average, yet any single small draw can still come out badly lopsided or even negative.", "no":"Look back at mean_est (3.08), pct_lopsided (23.50%), and pct_negative (10.90%). Unbiased on average does not guarantee balance in every single draw."}
- The average estimate across all 1,000 draws stays close to the true +3.0 minutes.
- Every single fair draw gives guided and control 6 mild patients each.
- Nearly 1 in 4 single draws still land at 8-to-4 or worse on injury severity.
- A negative estimate proves the guided routine actually hurts patients.
::hint Remember that unbiased refers to the long-run average across many draws, not one draw at a time.

=== step === concept
## Split First, Then Shuffle

How do we stop chance from ever dumping 9 mild patients into one arm? Instead of throwing all 24 names into one hat, sort the patients into **two separate piles** by their known intake severity before any routine is assigned, and flip inside each pile.

<img src="www/lesson-diagrams/Randomize-What-You-Can-Block-What-You-Cannot/simple-vs-blocked.svg" alt="Left panel shows simple randomization pooling all 24 patients into one hat and landing on an unlucky 9 mild and 3 severe split in guided. Right panel shows blocked randomization sorting 12 mild and 12 severe patients into two blocks first, guaranteeing 6 mild and 6 severe in each arm." class="lesson-diagram">

Each homogeneous pile created before treatment is called a **block**. Shuffling treatment labels separately inside each block is called **blocked randomization** (also known as **stratified randomization**).

Back on our tiny 8-patient clinic, blocking gives `guided` 2 mild and 2 severe patients and gives `control` 2 mild and 2 severe patients. The 12-minute gap between mild and severe patients hits both arms equally and cancels right out of the comparison.

=== step === quiz
## Quick Check: Order the Blocking Steps

Put the four steps of running a blocked physiotherapy trial in the right order, from intake to analysis.

::reorder {"gate":true, "prompt":"Drag or move each step into the order the clinic performs it.", "ok":"Exact order. You measure and group patients into blocks before assigning treatments, randomize inside each block, then analyze with block included.", "no":"Think about what the clinic has to know before putting anyone into a block, and when random assignment happens."}
- Record each patient's injury severity (mild or severe) at intake.
- Group patients into separate mild and severe blocks before assigning a routine.
- Randomly assign half of each block to guided and half to control.
- Measure 4-week walking gain and compare the arms while accounting for block.
::hint You cannot shuffle inside a block until patients are grouped by their known intake trait.

=== step === concept
## Blocking in Base R

In base R, blocked randomization takes just two calls to `sample()`, one for the 12 mild patients and one for the 12 severe patients. Then `c()` stacks them into one assignment vector matching `block`.

```r
# Assign 6 guided and 6 control separately inside each block
set.seed(42)
block <- rep(c("mild", "severe"), each = 12)
mild_trt <- sample(rep(c("guided", "control"), each = 6))
severe_trt <- sample(rep(c("guided", "control"), each = 6))
trt <- c(mild_trt, severe_trt)
table(block, trt)
#>         trt
#> block    control guided
#>   mild         6      6
#>   severe       6      6
```

Look at `table(block, trt)`: every row holds an exact `6` and `6`. Because `mild_trt` handles the first 12 entries (`"mild"`) and `severe_trt` handles the last 12 entries (`"severe"`), `c(mild_trt, severe_trt)` aligns every patient with the right block.

In this lesson we fix `set.seed(42)` only so your output matches ours. For a real study, generate a fresh unfixed random draw and save the resulting assignment list.

=== step === tryit
## Your Turn: Block the Assignment

A smaller satellite clinic is enrolling 20 patients: 10 `mild` and 10 `severe`. Replace both `____` blanks so `mild_trt` randomly assigns 5 `guided` and 5 `control` inside the mild block, and `severe_trt` does the same inside the severe block. Leave `trt <- c(mild_trt, severe_trt)` and `table(block, trt)` intact, then run your code to confirm exact 5-and-5 balance.

```r
# Assign 5 guided and 5 control inside each severity block
set.seed(42)
block <- rep(c("mild", "severe"), each = 10)
mild_trt <- sample(____)
severe_trt <- sample(____)
trt <- c(mild_trt, severe_trt)
table(block, trt)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(block|mild_trt|severe_trt|trt)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:trt[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmild_trt\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mild_trt[ \\t]*(?:<-|=)(?![=])|trt[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsevere_trt\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*severe_trt[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*)?(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:base::)?table[ \\t]*[(][^\\n#)]*[)](?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*trt[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*block[ \\t]*(?:<-|=)[ \\t]*(?:base::)?rep[ \\t]*[(][ \\t]*c[ \\t]*[(][ \\t]*(?:(?:\\\"mild\\\"|\\x27mild\\x27)[ \\t]*,[ \\t]*(?:\\\"severe\\\"|\\x27severe\\x27)|(?:\\\"severe\\\"|\\x27severe\\x27)[ \\t]*,[ \\t]*(?:\\\"mild\\\"|\\x27mild\\x27))[ \\t]*[)][ \\t]*,[ \\t]*each[ \\t]*=[ \\t]*10L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mild_trt[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:base::)?rep[ \\t]*[(][ \\t]*c[ \\t]*[(][ \\t]*(?:(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:\\\"control\\\"|\\x27control\\x27)|(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27))[ \\t]*[)][ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)][ \\t]*,[ \\t]*(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)]|(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)][ \\t]*,[ \\t]*(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?10L?(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*severe_trt[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:base::)?rep[ \\t]*[(][ \\t]*c[ \\t]*[(][ \\t]*(?:(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:\\\"control\\\"|\\x27control\\x27)|(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27))[ \\t]*[)][ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)][ \\t]*,[ \\t]*(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)]|(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"control\\\"|\\x27control\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)][ \\t]*,[ \\t]*(?:base::)?rep[ \\t]*[(][ \\t]*(?:\\\"guided\\\"|\\x27guided\\x27)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?5L?[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?10L?(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trt[ \\t]*(?:<-|=)[ \\t]*c[ \\t]*[(][ \\t]*mild_trt[ \\t]*,[ \\t]*severe_trt[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?table[ \\t]*[(][ \\t]*(?:block[ \\t]*,[ \\t]*trt|trt[ \\t]*,[ \\t]*block)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?table[ \\t]*[(][ \\t]*(?:block[ \\t]*,[ \\t]*trt|trt[ \\t]*,[ \\t]*block)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Cleanly blocked. Both mild and severe rows in table(block, trt) hold exactly 5 guided and 5 control patients on every draw.", "no":"Inside each sample() call, repeat the two arm names so each appears 5 times (not 10), then check balance with table(block, trt)."}
::hint Use rep(c("guided", "control"), each = 5) inside both sample() calls.
::solution
```r
# Assign 5 guided and 5 control inside each severity block
set.seed(42)
block <- rep(c("mild", "severe"), each = 10)
mild_trt <- sample(rep(c("guided", "control"), each = 5))
severe_trt <- sample(rep(c("guided", "control"), each = 5))
trt <- c(mild_trt, severe_trt)
table(block, trt)
```

=== step === concept
## One Thousand Blocked Draws

Now let's run **1,000 blocked draws** on the exact same 24 clinic patients with `set.seed(42)` and compare the result directly against our earlier simple-randomization run (`mean_est = 3.08`, `sd_est = 2.54`).

```r
# Repeat blocked randomization 1,000 times on the same 24 patients
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, 0, 2), 1)
set.seed(42)
est_blocked <- numeric(1000)
for (i in 1:1000) {
  trt <- c(sample(rep(c("guided", "control"), each = 6)),
           sample(rep(c("guided", "control"), each = 6)))
  gain <- base_gain + ifelse(trt == "guided", 3, 0)
  est_blocked[i] <- mean(gain[trt == "guided"]) - mean(gain[trt == "control"])
}
round(c(blocked_mean = mean(est_blocked), blocked_sd = sd(est_blocked),
        sd_ratio = 2.54 / sd(est_blocked)), 2)
#> blocked_mean   blocked_sd     sd_ratio
#>         2.99         0.80         3.18
```

Both designs stay unbiased right on the true `+3.0` minutes (`3.08` and `2.99`). What changed dramatically is the **draw-to-draw spread** (the true standard error across repeated assignments): blocking shrinks it from **2.54 minutes** down to **0.80 minutes**, more than **3 times tighter** (`sd_ratio = 3.18`), without enrolling a single extra patient.

=== step === widget
## See Twenty Trials Side by Side

Here are the **first 20 simulated trial estimates** from each loop above (in minutes of extra walking gain for `guided` minus `control`). Toggle between `boxplot` and `point` to compare the overall spread and every individual trial dot.

::widget chart-plotter {"data":[{"x":"Simple","y":5.69},{"x":"Simple","y":6.76},{"x":"Simple","y":0.43},{"x":"Simple","y":5.39},{"x":"Simple","y":-0.84},{"x":"Simple","y":2.62},{"x":"Simple","y":0.21},{"x":"Simple","y":4.03},{"x":"Simple","y":5.23},{"x":"Simple","y":3.46},{"x":"Simple","y":4.54},{"x":"Simple","y":4.17},{"x":"Simple","y":0.31},{"x":"Simple","y":5.99},{"x":"Simple","y":-1.14},{"x":"Simple","y":9.03},{"x":"Simple","y":4.81},{"x":"Simple","y":3.74},{"x":"Simple","y":3.17},{"x":"Simple","y":4.23},{"x":"Blocked","y":1.86},{"x":"Blocked","y":4.42},{"x":"Blocked","y":2.48},{"x":"Blocked","y":3.44},{"x":"Blocked","y":2.88},{"x":"Blocked","y":3.46},{"x":"Blocked","y":4.99},{"x":"Blocked","y":2.29},{"x":"Blocked","y":1.58},{"x":"Blocked","y":1.73},{"x":"Blocked","y":2.33},{"x":"Blocked","y":1.67},{"x":"Blocked","y":3.84},{"x":"Blocked","y":3.78},{"x":"Blocked","y":4.12},{"x":"Blocked","y":2.81},{"x":"Blocked","y":3.51},{"x":"Blocked","y":2.76},{"x":"Blocked","y":2.71},{"x":"Blocked","y":3.48}], "geoms":["boxplot","point"], "x":"design", "y":"estimate"}

Look at those two ranges: the 20 simple trials scatter from **-1.14 to +9.03 minutes** (including 2 negative draws that point the wrong way), while the 20 blocked trials hug the true `+3.0` between **+1.58 and +4.99 minutes** with zero negative draws.

=== step === quiz
## Quick Check: Estimate the Spread Drop

In the 1,000-trial simulation, simple randomization had an estimate SD of 2.54 minutes, while blocked randomization dropped it to 0.80 minutes. Move the slider to show roughly how many times smaller the spread became with blocking.

::slider-guess {"gate":true, "min":1, "max":6, "step":0.1, "start":2, "answer":3.2, "tol":0.4, "label":"Simple SD divided by Blocked SD", "unit":"x", "ok":"Close to the exact 3.18x ratio. Blocking removed the severity imbalance without adding a single patient.", "no":"Divide 2.54 by 0.80 to see how many times tighter the blocked spread is."}
::hint Try multiplying 0.80 by 3 and compare the result to 2.54.

=== step === concept
## The Analysis Trap: Leaving Out Block

Blocking locked the true draw-to-draw spread at **0.80 minutes**. Now watch what happens on one balanced blocked trial (generated with `set.seed(2)` so your run matches ours) if you fit `lm(gain ~ trt)` instead of including `+ block`. Fitting `lm(gain ~ trt)` gives the exact same SE and p-value as an equal-variance `t.test(gain ~ trt, var.equal = TRUE)`.

Note that alphabetically, `"control"` comes before `"guided"` and `"mild"` comes before `"severe"`, so R automatically treats `control` and `mild` as the baselines: `trtguided` estimates `guided` minus `control`.

```r
# Compare lm() without block vs with block on one blocked trial
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, 0, 2), 1)
set.seed(2)
trt <- c(sample(rep(c("guided", "control"), each = 6)),
         sample(rep(c("guided", "control"), each = 6)))
gain <- base_gain + ifelse(trt == "guided", 3, 0)
m_no_block <- lm(gain ~ trt)
m_blocked <- lm(gain ~ trt + block)
list(no_block = round(summary(m_no_block)$coefficients, 3),
     with_block = round(summary(m_blocked)$coefficients, 3))
#> $no_block
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   13.267      1.761   7.535     0.00
#> trtguided      3.075      2.490   1.235     0.23
#>
#> $with_block
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   18.804      0.701  26.830    0.000
#> trtguided      3.075      0.809   3.800    0.001
#> blocksevere  -11.075      0.809 -13.685    0.000
```

Read both `trtguided` rows side by side:

- The `Estimate` is **3.075 minutes** in both models because every block has an exact 6-and-6 split.
- Without `block`, the reported `Std. Error` swells to **2.490 minutes** (`p = 0.23`), making a real 3-minute benefit look inconclusive.
- Adding `+ block` slashes the reported `Std. Error` down to **0.809 minutes** (`p = 0.001`), matching the true blocked spread of `0.80`.

=== step === concept
## Where Did the Extra Noise Go?

Why did `lm(gain ~ trt)` print an SE of `2.490` even though blocking kept the estimate tight across draws? Without `+ block`, the model only knows each patient's arm, so mild patients average about 5.5 minutes above the arm mean and severe patients average about 5.5 minutes below it. The model mistakes that known **11.1-minute** severity gap for unexplained noise.

Compare each model's residual SD (`summary(...)$sigma`, the typical prediction miss) and residual degrees of freedom (`$df.residual`, `24` patients minus `2` vs `3` fitted parameters = `22` vs `21`).

```r
# Rebuild the seed-2 blocked trial and compare residual SD and df
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, 0, 2), 1)
set.seed(2)
trt <- c(sample(rep(c("guided", "control"), each = 6)),
         sample(rep(c("guided", "control"), each = 6)))
gain <- base_gain + ifelse(trt == "guided", 3, 0)
m_no_block <- lm(gain ~ trt)
m_blocked <- lm(gain ~ trt + block)
round(c(resid_sd_no = summary(m_no_block)$sigma, resid_sd_blk = summary(m_blocked)$sigma,
        df_no = m_no_block$df.residual, df_blk = m_blocked$df.residual), 2)
#>  resid_sd_no resid_sd_blk        df_no       df_blk
#>         6.10         1.98        22.00        21.00
```

<img src="www/lesson-diagrams/Randomize-What-You-Can-Block-What-You-Cannot/variance-decomposition.svg" alt="Paired horizontal bar chart on a 0 to 6 minute scale comparing gain ~ trt against gain ~ trt + block: residual SD falls from 6.10 to 1.98 minutes, reported SE falls from 2.49 to 0.81 minutes, and the estimated lift stays identical at +3.08 minutes." class="lesson-diagram">

From `m_blocked`, the `(Intercept)` for `mild` on `control` is `18.804`, and `blocksevere` shifts it by `-11.075` to `7.729` for `severe` on `control`.

That pulls the entire severity gap out of the residuals (dropping residual SD from `6.10` to `1.98` minutes, close to the true 2-minute patient noise) at the cost of just **1 degree of freedom** (22 down to 21), snapping the reported SE right back onto the true blocked precision.

=== step === quiz
## Quick Check: Compare the Two Models

On a balanced blocked trial where injury severity shifts recovery by 11 minutes, compare what changes when you add `+ block` to `lm(gain ~ trt)`.

::predict {"correct":2, "gate":true, "code":"lm(gain ~ trt)\nlm(gain ~ trt + block)", "ok":"Correct. Because mild and severe are balanced 6-and-6 inside each arm, the treatment estimate stays fixed at 3.075 while the reported SE shrinks from 2.490 to 0.809.", "no":"Balanced blocks keep the trtguided estimate fixed at 3.075 while cutting its SE from 2.490 to 0.809 (shown in the coefficient tables two slides back and in the previous chart)."}
- Both the treatment estimate and the standard error shrink sharply.
- The treatment estimate stays the same, while the standard error shrinks.
- The standard error stays the same, while the treatment estimate grows larger.
::hint Balanced blocks mean both arms already contain the exact same mix of mild and severe patients.

=== step === concept
## What Omitting Block Costs Across 1,000 Trials

Was seed 2 a fluke? Here `replicate()` repeats **1,000 blocked draws** (`set.seed(42)`), comparing average SE (`se_no`, `se_ad`) and how often `p < 0.05` catches the +3-minute lift (`sig_no`, `sig_ad`, in %).

In each trial, `["trtguided", ]` grabs that row and `[[...]]` pulls one named cell. `replicate()` returns a 4-row by 1,000-column matrix (one row per metric, one column per trial), so `rowMeans(sim)` averages each metric across all 1,000 trials (turning `TRUE`/`FALSE` into a share).

Multiplying by `c(1, 100, 1, 100)` keeps SEs in minutes (`* 1`) and turns shares into percentages (`* 100`).

```r
# Compare omitting vs including block across 1,000 blocked trials
set.seed(2026)
block <- rep(c("mild", "severe"), each = 12)
base_gain <- round(ifelse(block == "mild", 20, 8) + rnorm(24, 0, 2), 1)
set.seed(42)
sim <- replicate(1000, {
  trt <- c(sample(rep(c("guided", "control"), each = 6)),
           sample(rep(c("guided", "control"), each = 6)))
  gain <- base_gain + ifelse(trt == "guided", 3, 0)
  m0 <- summary(lm(gain ~ trt))$coefficients["trtguided", ]
  m1 <- summary(lm(gain ~ trt + block))$coefficients["trtguided", ]
  c(se_no = m0[["Std. Error"]], sig_no = m0[["Pr(>|t|)"]] < 0.05,
    se_ad = m1[["Std. Error"]], sig_ad = m1[["Pr(>|t|)"]] < 0.05)
})
round(rowMeans(sim) * c(1, 100, 1, 100), 2)
#>  se_no sig_no  se_ad sig_ad
#>   2.48   0.30   0.79  97.60
```

Omitting `block` traps the average SE at **2.48 minutes** and catches the +3-minute lift only **0.30%** of the time (3 of 1,000 trials). Because blocking holds estimates near `3.0`, few clear the `2.48` SE bar (roughly 2.07 times 2.48 = 5.1 minutes, the `p < 0.05` cutoff with `df = 22`).

Adding `+ block` cuts the average SE to **0.79 minutes** and detects the lift **97.60%** of the time. Rule: **if you block in the design, always include block in the model.**

=== step === tryit
## Your Turn: Analyze a Blocked Trial

Here is the finished 16-patient dataset `knee_df` from another blocked clinic cohort (8 `mild`, 8 `severe`, balanced 4-and-4 inside each block). Replace `____` inside `lm()` to fit the additive model adjusting for both treatment and block, then run it to inspect `summary(fit)$coefficients`.

```r
# Fit a linear model adjusting for block and inspect coefficients
knee_df <- data.frame(
  block = c("mild", "mild", "mild", "mild", "mild", "mild", "mild", "mild",
            "severe", "severe", "severe", "severe", "severe", "severe", "severe", "severe"),
  trt = c("control", "guided", "guided", "control", "guided", "guided", "control", "control",
          "control", "control", "control", "guided", "control", "guided", "guided", "guided"),
  gain = c(18.4, 20.5, 23.4, 19.3, 24.6, 21.5, 19.2, 20.2,
           7.7, 9.7, 11.6, 10.9, 10.7, 13.5, 10.7, 8.8)
)
fit <- lm(____, data = knee_df)
summary(fit)$coefficients
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(knee_df|fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*)?(?:(?:base::)?round[ \\t]*[(][ \\t]*)?(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)](?:\\$(?:coefficients|coef))?|(?:stats::)?coef[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*knee_df[ \\t]*(?:<-|=)[ \\t]*(?:base::)?data\\.frame[ \\t]*[(]\\s*(?:#[^\\n]*\\n\\s*)*(?:block|trt|gain)[ \\t]*=)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula\\s*=\\s*)?gain\\s*~\\s*(?:trt\\s*\\+\\s*block|block\\s*\\+\\s*trt)\\s*,\\s*data\\s*=\\s*knee_df|data\\s*=\\s*knee_df\\s*,\\s*(?:formula\\s*=\\s*)?gain\\s*~\\s*(?:trt\\s*\\+\\s*block|block\\s*\\+\\s*trt)|(?:formula\\s*=\\s*)?knee_df\\$gain\\s*~\\s*(?:knee_df\\$trt\\s*\\+\\s*knee_df\\$block|knee_df\\$block\\s*\\+\\s*knee_df\\$trt))\\s*[)]|(?:base::)?with[ \\t]*[(]\\s*knee_df\\s*,\\s*(?:stats::)?lm[ \\t]*[(]\\s*(?:formula\\s*=\\s*)?gain\\s*~\\s*(?:trt\\s*\\+\\s*block|block\\s*\\+\\s*trt)\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)](?:\\$(?:coefficients|coef))?|(?:stats::)?coef[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)](?:\\$(?:coefficients|coef))?|(?:stats::)?coef[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+L?)?[ \\t]*[)])[ \\t]*[)]|(?:(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)](?:\\$(?:coefficients|coef))?|(?:stats::)?coef[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)](?:\\$(?:coefficients|coef))?|(?:stats::)?coef[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+L?)?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Adjusting for block keeps the trtguided estimate at 2.138 while cutting its SE from 2.903 to 0.834, turning p = 0.474 into p = 0.024.", "no":"Include both trt and block additively on the right side of the tilde in lm(), leaving data = knee_df and the summary line intact."}
::hint Write gain ~ trt + block inside lm().
::solution
```r
# Fit a linear model adjusting for block and inspect coefficients
knee_df <- data.frame(
  block = c("mild", "mild", "mild", "mild", "mild", "mild", "mild", "mild",
            "severe", "severe", "severe", "severe", "severe", "severe", "severe", "severe"),
  trt = c("control", "guided", "guided", "control", "guided", "guided", "control", "control",
          "control", "control", "control", "guided", "control", "guided", "guided", "guided"),
  gain = c(18.4, 20.5, 23.4, 19.3, 24.6, 21.5, 19.2, 20.2,
           7.7, 9.7, 11.6, 10.9, 10.7, 13.5, 10.7, 8.8)
)
fit <- lm(gain ~ trt + block, data = knee_df)
summary(fit)$coefficients
```

=== step === concept
## Block What You Can, Randomize What You Cannot

Even after blocking on intake severity, patients still differ in sleep quality, colds, commute stress, and weekend habits. You cannot group on things you cannot measure before assignment, which is why statisticians George Box, William Hunter, and J. Stuart Hunter gave experimental design its most practical motto: **block what you can, randomize what you cannot.**

| Strategy | What belongs here | Clinic examples |
|---|---|---|
| **Block** (and adjust in `lm()`) | Known before assignment, strongly affects the outcome | Intake injury severity, assigned clinic room or therapist, baseline walking tier (short vs long) |
| **Randomize within each block** | Unknown, unpredictable, or too messy to match up front | Sleep during the 4 weeks, sudden colds, work stress, weekend weather |

One guardrail saves trouble in practice: only block on a few strong factors known **before** treatment starts.

Blocking on weak traits shrinks each block without cutting much noise, and grouping on something measured *after* treatment begins (like Week 2 attendance) can be shaped by the routine itself and break the comparison (for example, if the harder routine lowers attendance, hiding its true effect).

=== step === quiz
## Quick Check: Match the Factor to the Strategy

Match each factor from the physiotherapy clinic study to the right design move.

::match {"gate":true, "prompt":"Pair each clinic factor with how you should handle it.", "pairs":[["Intake injury severity (mild vs severe)","Block before assigning"],["Patient stress during Week 3","Randomize within each block"],["Exercise compliance in Week 2","Never block (post-treatment)"]], "ok":"Exactly right. Block strong pre-treatment traits, randomize unpredictable noise inside each block, and never block on post-treatment behavior.", "no":"Ask two questions about each factor: is it known before the routine starts, and can the routine itself change it?"}
::hint Check whether the clinic knows the value before the patient starts the assigned routine.

=== step === quiz
## Quick Check: Complete the Principle

Fill in the three blanks to sum up the full blocking workflow.

::fill-blank {"gate":true, "prompt":"Blocking balances ___ nuisance factors up front, randomizing inside each block spreads ___ factors fairly, and adding ___ to the model unlocks the smaller standard error.", "blanks":["known","unknown","block"], "bank":["known","unknown","block","noise","sample","trt"], "ok":"All three pieces lock together: block known nuisance factors, randomize unknown ones within each block, and adjust for block in lm().", "no":"Think about what goes into a block before the study, what randomization handles inside each block, and which term you add after trt in lm()."}
::hint Match the first two blanks directly to Box's motto, and the third blank to the variable name added to lm().

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH Engineering Statistics Handbook: Randomized Block Designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm) - concise overview of why blocking removes nuisance variation from experimental error.
- [Penn State STAT 503: Design of Experiments](https://online.stat.psu.edu/stat503/) - course notes covering randomized complete block designs and nuisance factors.
- [R Documentation: Fitting Linear Models (lm)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/lm.html) - official base R `stats` manual for additive formulas such as `y ~ trt + block`.
- Box, G. E. P., Hunter, W. G., and Hunter, J. S. (1978). *Statistics for Experimenters*. Wiley. Source of the maxim: "Block what you can and randomize what you cannot."

=== step === complete
## What You Can Do Now

You saw through simulation that simple randomization stays unbiased on average yet still hands a single small study a lopsided split on a strong nuisance variable nearly 1 time in 4.

You implemented blocked randomization in base R using `sample()` inside each block, proved why omitting `block` from `lm()` forfeits the precision gain, and unlocked the smaller standard error with `lm(gain ~ trt + block)`.

Next time you design a study, apply Box's rule: block the strong traits you know up front, randomize everything else inside each block, and adjust for `block` when you analyze the results.
