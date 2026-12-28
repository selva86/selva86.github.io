---
title: "Causal Inference Without Randomisation Lesson 1: Potential Outcomes and the Fundamental Problem"
description: "Learn potential outcomes Y(1) and Y(0), why one counterfactual is always missing, and how self-selection splits a naive comparison into true ATT plus selection bias in R."
catalog_blurb: "Separate a real feature effect from self-selection bias using potential outcomes"
post_type: "LESSON"
curriculum_id: "3.80.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "1"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: ""
course_next: "Causal-Diagrams-Confounders-and-Colliders.html"
target_minutes: "12"
---

=== step === cover
## Potential Outcomes and the Fundamental Problem

<img src="www/lesson-scenes/Potential-Outcomes-and-the-Fundamental-Problem.webp" alt="A tall stack of books topped with a thin emerald book and an amber reminder bell next to a short stack of books" class="lesson-scene-img">

ShelfPace, a reading app, added an optional Evening Reminder toggle inside Settings and let readers opt in on their own.

One month later, readers who turned the reminder on averaged 101 pages per week, while readers who left it off averaged 55 pages per week. That looks like a 46-page weekly jump, enough for the product team to celebrate and switch reminders on for everyone.

Before they ship it, notice one catch: the reminder was voluntary, so dedicated readers may have turned it on first. If those readers were already reading much more, how much of that 46-page gap did the reminder actually cause?

=== step === concept
## Two Possible Outcomes for One Reader

Start with a single ShelfPace reader, Amina. She turned the Evening Reminder on and read 86 pages this week.

To measure what the reminder did for her, compare that 86 against the pages Amina herself would have read in that same week if the reminder had stayed off. Suppose that number is 80 pages.

These two numbers are Amina's **potential outcomes**: `Y(1)` is her outcome with the reminder on (`86` pages), and `Y(0)` is her outcome with the reminder off (`80` pages). The gap between them, `Y(1) - Y(0)`, is her **individual causal effect** (`86 - 80 = +6` pages).

<img src="www/lesson-diagrams/Potential-Outcomes-and-the-Fundamental-Problem/potential-outcomes-fork.svg" alt="Diagram showing Amina branching into two parallel paths: reminder on giving observed Y(1) of 86 pages and reminder off giving unseen alternative Y(0) of 80 pages, with an individual effect of plus 6 pages" class="lesson-diagram">

Notice why both values belong to the same person in the same week. Comparing Amina with the reminder on to a completely different reader mixes the reminder's effect with differences between the two people.

=== step === quiz
## Quick Check: One Reader's Effect

Ben also uses ShelfPace. With the Evening Reminder on, he reads 94 pages in a week. In a parallel week without the reminder, he would have read 90 pages.

What is Ben's individual causal effect?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Ben's individual causal effect is Y(1) minus Y(0), which is 94 minus 90 = +4 pages.", "no":"Subtract the untreated potential outcome Y(0) from the treated potential outcome Y(1) to get the causal lift from turning the reminder on."}
- -4 pages
- +4 pages
- 92 pages
- 94 pages
::hint Use the formula `Y(1) - Y(0)`, where `Y(1)` is the outcome with the reminder on.

=== step === concept
## The Fundamental Problem of Causal Inference

In reality, you cannot rewind Monday evening and keep Amina from seeing the alert. For any single reader at a single time, only one of `Y(1)` or `Y(0)` ever happens.

The outcome that actually occurs is the **observed outcome**, and the missing one you never see is the **counterfactual**. Because one potential outcome is always missing for every reader (or unit), you can never compute `Y(1) - Y(0)` directly for an individual. That impossibility is the **Fundamental Problem of Causal Inference**.

Write `D = 1` if a reader turned the reminder on and `D = 0` if they left it off. Each row in real ShelfPace logs looks like this:

| Reader | Turned on (D) | Y(1) with reminder | Y(0) without reminder | Observed Y |
|---|---:|---:|---:|---:|
| Amina | 1 | 86 | ? | 86 |
| Ben | 1 | 94 | ? | 94 |
| Elena | 0 | ? | 40 | 40 |

=== step === concept
## Writing the Choice as One Switching Rule

We can write the `?` table as a single formula. Let `Y` be the observed outcome we actually record:

`Y = D * Y(1) + (1 - D) * Y(0)`

When `D = 1`, the second term becomes `0`, leaving `Y(1)`. When `D = 0`, the first term becomes `0`, leaving `Y(0)`.

| Reader | D | Switching rule plugged in | Observed Y |
|---|---:|---|---:|
| Amina | 1 | `1 * 86 + 0 * ? = 86` | 86 |
| Elena | 0 | `0 * ? + 1 * 40 = 40` | 40 |

=== step === quiz
## Quick Check: Name the Missing World

Complete the sentence using the exact terms for potential outcomes and what stays hidden.

::fill-blank {"gate":true, "prompt":"For one reader, Y(1) and Y(0) are ___ outcomes. The outcome we never see in real data is the ___, and Y(1) - Y(0) is the ___ causal effect.", "blanks":["potential","counterfactual","individual"], "bank":["potential","counterfactual","individual","observed","total","average"], "ok":"Right. Both possible worlds are potential outcomes, the unseen world is the counterfactual, and subtracting them gives one reader's individual causal effect.", "no":"Match each slot to its role: both possible outcomes under the two choices, the single missing outcome we never observe, and the gap for one specific person."}
::hint The second blank literally means "contrary to what actually happened."
::hint The third blank describes the effect for one single reader, not a group mean.

=== step === concept
## Eight Readers in ShelfPace

Since one world is always missing for each reader, the ShelfPace team only sees `rem` (1 if opted in, 0 if not) and `pages` (the observed weekly count; here `rem` plays the role of `D`, and `pages` is `Y`).

Run the code below to build that eight-reader log and compute the group difference the team saw on its dashboard.

```r
# Compute observed group means and the naive difference in ShelfPace
logs <- data.frame(
  reader = c("Amina", "Ben", "Carla", "Devon", "Elena", "Farid", "Grace", "Hiro"),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0),
  pages = c(86, 94, 108, 116, 40, 50, 60, 70)
)
m1 <- mean(logs$pages[logs$rem == 1])
m0 <- mean(logs$pages[logs$rem == 0])
c(opted_in = m1, did_not = m0, naive_diff = m1 - m0)
#>   opted_in    did_not naive_diff 
#>        101         55         46
```

Subtracting the untreated group average from the treated group average gives the **naive difference**: `101 - 55 = 46` pages per week. Because the two averages come from different people, the number `46` does not prove the reminder caused a 46-page jump.

=== step === widget
## Inspect the Two Groups Side by Side

Before checking what is hidden behind those numbers, plot the eight observed page counts by group. Toggle between `point` and `boxplot`, then press Run to draw the chart in R and notice how cleanly the two groups sit apart.

::widget chart-plotter {"data":[{"x":"Did not opt in","y":40},{"x":"Did not opt in","y":50},{"x":"Did not opt in","y":60},{"x":"Did not opt in","y":70},{"x":"Opted in","y":86},{"x":"Opted in","y":94},{"x":"Opted in","y":108},{"x":"Opted in","y":116}],"geoms":["point","boxplot"],"x":"group","y":"pages","code":{"point":"ggplot(df, aes(group, pages)) +\n  geom_point(size = 3.5)","boxplot":"ggplot(df, aes(group, pages)) +\n  geom_boxplot()"}}

Even the lowest reader who opted in (`86` pages) sits 16 pages above the highest reader who left the reminder off (`70` pages). That wide gap looks dramatic, which is why product teams get fooled by voluntary rollouts.

=== step === quiz
## Predict: Which Outcome Gets Observed?

Later you will decompose hidden potential outcomes in R. First, practice turning `y1` and `y0` into one observed column using `ifelse()`.

In R, `ifelse(condition, if_true, if_false)` implements the switching rule `Y = D * Y(1) + (1 - D) * Y(0)` element by element: it checks each position in order, taking the matching element of `y1` where `d == 1` and `y0` where `d == 0`. Predict the vector R prints below.

::predict {"correct":3, "gate":true, "code":"d <- c(1, 0, 1, 0); y1 <- c(86, 42, 94, 54); y0 <- c(80, 40, 90, 50); ifelse(d == 1, y1, y0)", "ok":"Spot on. Where d equals 1, R picks y1 (86 and 94). Where d equals 0, R picks y0 (40 and 50).", "no":"Trace element by element: pick y1 in positions where d is 1, and pick y0 in positions where d is 0."}
- c(86, 42, 94, 54)
- c(80, 40, 90, 50)
- c(86, 40, 94, 50)
- c(6, 2, 4, 4)
::hint Positions 1 and 3 have `d == 1`, while positions 2 and 4 have `d == 0`.

=== step === concept
## Peek Behind the Curtain with Simulated Potential Outcomes

In real data you only get the observed page count (`obs`). In a small simulation, we can write down both `y0` and `y1` for all eight readers to see where the 46-page gap actually came from.

| Reader | y0 (off) | y1 (on) | Effect (y1 - y0) | Opted in (rem) | Observed (obs) |
|---|---:|---:|---:|---:|---:|
| Amina | 80 | 86 | +6 | 1 | 86 |
| Ben | 90 | 94 | +4 | 1 | 94 |
| Carla | 100 | 108 | +8 | 1 | 108 |
| Devon | 110 | 116 | +6 | 1 | 116 |
| Elena | 40 | 42 | +2 | 0 | 40 |
| Farid | 50 | 54 | +4 | 0 | 50 |
| Grace | 60 | 62 | +2 | 0 | 60 |
| Hiro | 70 | 74 | +4 | 0 | 70 |

Look down the `y0` column with the reminder turned off. Amina through Devon already ranged from 80 to 110 pages per week, while Elena through Hiro ranged from 40 to 70 pages per week.

The true lift for the four opt-in readers averages just `(6 + 4 + 8 + 6) / 4 = +6` pages per week, far smaller than the `+46` on the dashboard.

=== step === concept
## Split the Gap with One Hidden Number

Recall the two dashboard averages: opted-in readers averaged `101` pages per week with the reminder on, while non-opt-in readers averaged `(40 + 50 + 60 + 70) / 4 = 55` pages without it. That leaves a gap of `46` pages.

To split that gap, bring in one hidden middle number: the opted-in readers' average baseline without the reminder, `(80 + 90 + 100 + 110) / 4 = 95`.

Subtracting `95` and adding it back leaves the total unchanged, because `-95 + 95 = 0`:

`101 - 55 = (101 - 95) + (95 - 55) = 6 + 40 = 46`

<img src="www/lesson-diagrams/Potential-Outcomes-and-the-Fundamental-Problem/naive-decomposition.svg" alt="Horizontal bar decomposition showing the 46-page naive difference between opted-in readers at 101 pages and non-adopters at 55 pages splitting into 40 pages of selection bias (95 minus 55) and 6 pages of true ATT (101 minus 95)" class="lesson-diagram">

=== step === concept
## Name the Two Pieces: ATT and Selection Bias

Each term inside `(101 - 95) + (95 - 55) = 6 + 40` has a specific name:

| Piece | Formula | Value | What it measures |
|---|---|---:|---|
| **ATT** | `101 - 95` | +6 | True average lift among readers who turned the reminder on |
| **Selection bias** | `95 - 55` | +40 | Baseline gap that existed even with the reminder off |

**ATT** stands for **Average Treatment Effect on the Treated**. Its `+6` pages per week matches the average of the four opt-in readers' individual lifts, `(6 + 4 + 8 + 6) / 4 = +6`.

**Selection bias** (`+40` pages per week) comes solely from who chose to opt in. About 87% of the 46-page headline (`40` out of `46` pages) was selection bias, not the reminder itself.

=== step === quiz
## Quick Check: Estimate the Selection Bias

Try the same split on a new app cohort. Readers who opted into a study timer read **72** pages per week with the timer on. Without it, those same readers would have read **65** pages per week. Readers who did not opt in read **48** pages per week without it.

Drag the slider to the **selection bias** in pages per week.

::slider-guess {"gate":true, "min":0, "max":30, "step":1, "start":10, "answer":17, "tol":1, "label":"Selection bias (pages per week)", "unit":" pages", "ok":"Correct. Selection bias is the baseline gap without the feature: 65 minus 48 = 17 pages. The true ATT is 72 minus 65 = 7 pages, and 7 + 17 = 24 equals the naive gap (72 minus 48).", "no":"Selection bias compares the two groups' untreated baselines Y(0): subtract the untreated group's 48 pages from the opted-in group's hidden 65 pages."}
::hint Leave out the 72 pages with the timer on; compare only the two no-timer averages.
::hint Compute 65 minus 48.

=== step === tryit
## Decompose the ShelfPace Table in R

Replace the two `____` blanks below to compute `att` and `bias` directly from the columns `y1`, `y0`, and `rem` using `mean()` and logical subsetting. Computing both directly lets the last line check independently that `att + bias` matches `naive`.

```r
# Compute ATT and selection bias from the simulated ShelfPace table
shelf <- data.frame(
  reader = c("Amina", "Ben", "Carla", "Devon", "Elena", "Farid", "Grace", "Hiro"),
  y0 = c(80, 90, 100, 110, 40, 50, 60, 70),
  y1 = c(86, 94, 108, 116, 42, 54, 62, 74),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0)
)
shelf$obs <- ifelse(shelf$rem == 1, shelf$y1, shelf$y0)

naive <- mean(shelf$obs[shelf$rem == 1]) - mean(shelf$obs[shelf$rem == 0])
att <- ____
bias <- ____
c(att = att, bias = bias, sum = att + bias, naive = naive)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*att[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bias[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[(][ \\t]*(?:shelf\\$(?:y1|obs)[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*,[ \\t]*[\"\\x27](?:y1|obs)[\"\\x27][ \\t]*\\x5D)[ \\t]*-[ \\t]*(?:shelf\\$y0[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*,[ \\t]*[\"\\x27]y0[\"\\x27][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[(][ \\t]*(?:shelf\\$(?:y1|obs)[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*,[ \\t]*[\"\\x27](?:y1|obs)[\"\\x27][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[(][ \\t]*(?:shelf\\$y0[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*,[ \\t]*[\"\\x27]y0[\"\\x27][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[(][ \\t]*[(][ \\t]*shelf\\$(?:y1|obs)[ \\t]*-[ \\t]*shelf\\$y0[ \\t]*[)][ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[(][ \\t]*shelf[ \\t]*,[ \\t]*(?:(?:base::)?mean[(][ \\t]*(?:y1|obs)[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D[ \\t]*-[ \\t]*y0[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[(][ \\t]*(?:y1|obs)[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[(][ \\t]*y0[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[(][ \\t]*(?:shelf\\$y0[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*1L?[ \\t]*,[ \\t]*[\"\\x27]y0[\"\\x27][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[(][ \\t]*(?:shelf\\$(?:y0|obs)[ \\t]*\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*0L?[ \\t]*\\x5D|shelf\\x5B[ \\t]*shelf\\$rem[ \\t]*==[ \\t]*0L?[ \\t]*,[ \\t]*[\"\\x27](?:y0|obs)[\"\\x27][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[(][ \\t]*shelf[ \\t]*,[ \\t]*(?:base::)?mean[(][ \\t]*y0[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*1L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[(][ \\t]*(?:y0|obs)[ \\t]*\\x5B[ \\t]*rem[ \\t]*==[ \\t]*0L?[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match. You got att = 6, bias = 40, and confirmed directly that 6 + 40 = 46 matches the naive gap.", "no":"Filter both columns to shelf$rem == 1 for att (y1 minus y0). For bias, compare mean baseline y0 for shelf$rem == 1 minus mean baseline y0 for shelf$rem == 0."}
::hint For `att`, subset both `shelf$y1` and `shelf$y0` to the opted-in rows (`shelf$rem == 1`) and average their difference.
::hint For `bias`, subtract the mean of `shelf$y0` for `shelf$rem == 0` from the mean of `shelf$y0` for `shelf$rem == 1`.
::solution
```r
# Compute ATT and selection bias from the simulated ShelfPace table
shelf <- data.frame(
  reader = c("Amina", "Ben", "Carla", "Devon", "Elena", "Farid", "Grace", "Hiro"),
  y0 = c(80, 90, 100, 110, 40, 50, 60, 70),
  y1 = c(86, 94, 108, 116, 42, 54, 62, 74),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0)
)
shelf$obs <- ifelse(shelf$rem == 1, shelf$y1, shelf$y0)

naive <- mean(shelf$obs[shelf$rem == 1]) - mean(shelf$obs[shelf$rem == 0])
att <- mean(shelf$y1[shelf$rem == 1] - shelf$y0[shelf$rem == 1])
bias <- mean(shelf$y0[shelf$rem == 1]) - mean(shelf$y0[shelf$rem == 0])
c(att = att, bias = bias, sum = att + bias, naive = naive)
#>   att  bias   sum naive 
#>     6    40    46    46
```

=== step === concept
## Why Random Assignment Eliminates Selection Bias

In real life you never see `y0` for treated readers, so you cannot compute `bias` directly. That is why an A/B test assigns treatment at random instead of letting readers opt in.

Every four-versus-four split has an exact mirror image where the two groups swap roles:

| Random split | Assigned reminder (`1`) | Treated `y0` mean | Untreated `y0` mean | Selection bias |
|---|---|---:|---:|---:|
| Split A | Amina, Carla, Elena, Grace | 70 | 80 | -10 |
| Split B (mirror) | Ben, Devon, Farid, Hiro | 80 | 70 | +10 |

For Split A, the treated `y0` values (Amina 80, Carla 100, Elena 40, Grace 60) average `(80 + 100 + 40 + 60) / 4 = 70`.

The untreated `y0` values (Ben 90, Devon 110, Farid 50, Hiro 70) average `(90 + 110 + 50 + 70) / 4 = 80`, giving `-10`. Flipping the groups in Split B gives `+10`, so the pair cancels to `0`.

Because there are `70` ways to pick 4 of 8 readers (35 mirror pairs), the average selection bias across all 70 possible splits is **exactly zero**.

=== step === concept
## How Random Assignment Shifts the Target

Random assignment does not only cancel selection bias: it also changes which group's effect we are estimating.

Under opt-in, ATT (`+6`) measured only the four avid readers who chose the reminder.

Under random assignment, the lower-effect casual readers land in the treated group half the time. So the average gap across all 70 splits equals the overall eight-reader effect (avid: 6, 4, 8, 6; casual: 2, 4, 2, 4):

`(6 + 4 + 8 + 6 + 2 + 4 + 2 + 4) / 8 = 4.5` pages per week.

| Assignment | Who gets the reminder | Expected bias | True effect estimated |
|---|---|---:|---:|
| Voluntary opt-in | Avid readers only | +40 | +6 (ATT) |
| Random split | Mix of all 8 readers | 0 | +4.5 (all 8) |

=== step === quiz
## Quick Check: What Random Assignment Estimates

If ShelfPace randomly assigns the Evening Reminder to 4 of these 8 readers instead of letting avid readers opt in, what average gap should we expect across many random splits?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. Expected selection bias drops to 0, and because all 8 readers have an equal chance of getting the reminder, the average gap matches the 8-reader average effect of +4.5 pages per week.", "no":"Random assignment removes the +40 baseline bias and includes both avid and casual readers equally, so average all 8 individual effects instead of only the 4 opt-in readers."}
- +46 pages per week
- +6 pages per week
- +4.5 pages per week
- 0 pages per week
::hint Expected bias is 0, so the average gap equals the average individual effect across all 8 readers.

=== step === concept
## One Random Shuffle in R

Before repeating the draw thousands of times, run one random assignment in R to see what a single split looks like.

Here `set.seed(123)` makes the shuffle reproducible, and `sample(shelf$rem)` randomly rearranges the four `1`s and four `0`s across the eight readers.

```r
# One random shuffle of the reminder flag
shelf <- data.frame(
  y0 = c(80, 90, 100, 110, 40, 50, 60, 70),
  y1 = c(86, 94, 108, 116, 42, 54, 62, 74),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0)
)
set.seed(123)
r <- sample(shelf$rem)
y <- ifelse(r == 1, shelf$y1, shelf$y0)
bias <- mean(shelf$y0[r == 1]) - mean(shelf$y0[r == 0])
diff <- mean(y[r == 1]) - mean(y[r == 0])
c(bias = bias, diff = diff)
#>  bias  diff 
#> -20.0 -15.5
```

One unlucky split still gave `bias = -20` and `diff = -15.5`, because by chance more casual readers got the reminder. Unbiased means zero **on average** across splits, not zero in every single draw.

=== step === concept
## Repeating a Shuffle with a Loop

To repeat that shuffle in R instead of running it by hand, four pieces work together:

- `numeric(3)` creates 3 zeros to hold the results.
- `seq_len(3)` creates the run numbers `1, 2, 3`.
- `for (i in seq_len(3))` repeats the code inside `{ }` once for each value of `i`.
- `sim_bias[i] <- ...` stores run `i`'s result in slot `i`.

Run the loop below for 3 random shuffles and print all three selection biases.

```r
# Run 3 random shuffles and store each selection bias
shelf <- data.frame(
  y0 = c(80, 90, 100, 110, 40, 50, 60, 70),
  y1 = c(86, 94, 108, 116, 42, 54, 62, 74),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0)
)
set.seed(123)
sim_bias <- numeric(3)
for (i in seq_len(3)) {
  r <- sample(shelf$rem)
  sim_bias[i] <- mean(shelf$y0[r == 1]) - mean(shelf$y0[r == 0])
}
sim_bias
#> [1] -20  -5  30
```

Because `set.seed(123)` starts from the same seed, slot 1 matches the `-20` you just saw. Slots 2 and 3 bounce to `-5` and `30`, showing how wildly individual draws swing around `0`.

=== step === quiz
## Quick Check: How the Loop Stores Results

Suppose you set `sim_bias <- numeric(3)` and run `for (i in seq_len(3))` with `sim_bias[i] <- ...` inside the loop.

Which slot receives the selection bias from the second shuffle?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. On the second pass, i equals 2, so sim_bias[i] stores that shuffle inside sim_bias[2].", "no":"Check the value of i on the second pass of seq_len(3). R counts slots starting at 1, so the second pass writes to slot 2."}
- sim_bias[1]
- sim_bias[2]
- sim_bias[3]
- sim_bias[0]
::hint In R, `seq_len(3)` steps through `1`, then `2`, then `3`.

=== step === concept
## Running 2,000 Random Shuffles in R

Now scale that same loop from `3` shuffles up to `2000` and track both `sim_bias` and `sim_diff`. At the end, `round(..., 2)` rounds both final averages to two decimal places.

```r
# Average selection bias and naive gap over 2,000 random assignments
shelf <- data.frame(
  y0 = c(80, 90, 100, 110, 40, 50, 60, 70),
  y1 = c(86, 94, 108, 116, 42, 54, 62, 74),
  rem = c(1, 1, 1, 1, 0, 0, 0, 0)
)
set.seed(123)
sim_bias <- numeric(2000)
sim_diff <- numeric(2000)
for (i in seq_len(2000)) {
  r <- sample(shelf$rem)
  y <- ifelse(r == 1, shelf$y1, shelf$y0)
  sim_bias[i] <- mean(shelf$y0[r == 1]) - mean(shelf$y0[r == 0])
  sim_diff[i] <- mean(y[r == 1]) - mean(y[r == 0])
}
round(c(mean_bias = mean(sim_bias), mean_diff = mean(sim_diff)), 2)
#> mean_bias mean_diff 
#>      0.11      4.63
```

Now `mean_bias = 0.11` has collapsed down from `40`, because random chance in 2,000 draws leaves only a small wiggle around the exact average of `0` across all 70 possible splits. Meanwhile, `mean_diff = 4.63` lands right near the true 8-reader average effect of `4.5`, not `46`.

=== step === quiz
## Quick Check: Match Each Term to Its Meaning

Pair each concept on the left with its matching plain-English meaning on the right.

::match {"gate":true, "prompt":"Match each causal inference term to its meaning.", "pairs":[["Y(1) - Y(0)","One reader's true causal effect"],["Counterfactual","The missing outcome we never observe for a reader"],["ATT","True average lift among readers who opted in"],["Selection bias","Baseline gap present even without the reminder"]], "ok":"All four matched. Keeping these four roles separate prevents you from mistaking a baseline gap for a feature effect.", "no":"Check whether each phrase describes one person, the unseen outcome, the treated group's true lift, or the pre-existing baseline gap."}
::hint Start with `Y(1) - Y(0)` (one person) and `Selection bias` (exists even with the feature off).

=== step === concept
## Spotting Selection Bias in the Wild

ShelfPace is just one example of a trap that shows up anywhere users pick themselves into a group.

Whenever a product change, perk, or program is optional, ask one question before trusting a group comparison: **would the users who turned it on have scored differently (higher or lower) even if it did not exist?**

Three everyday opt-in comparisons carry the same trap:

| Optional feature | Who opts in first | Why baseline Y(0) already differs |
|---|---|---|
| Evening Reminder | Dedicated daily readers | Already finish more pages each week |
| Loyalty rewards card | Frequent repeat shoppers | Already spend more per month |
| Voluntary study group | Motivated students | Already score higher on exams |

Without random assignment, a naive difference can blend the real effect with a pre-existing baseline gap (positive or negative).

=== step === quiz
## Quick Check: Spot the Selection Bias

Select **every** situation where a naive treated-versus-untreated comparison is likely to suffer from **selection bias**.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both voluntary opt-ins let more motivated or engaged users pick themselves into the treated group, whereas random splits balance baseline Y(0) on average.", "no":"Look for the two choices where users decide for themselves whether to turn the feature on. Fair random splits drive selection bias to zero on average."}
- Users who turn on an optional battery-saver mode vs users who leave it off
- Shoppers assigned by a fair coin flip to free shipping vs standard shipping
- Members who join a voluntary weekly workout challenge vs members who skip it
- New signups split at random 50/50 between two onboarding screens
::hint Ask which groups chose their own treatment instead of receiving it by chance.

=== step === quiz
## Quick Check: Audit a Naive Lift in Order

Put these four steps for evaluating a reported feature lift in the right logical order.

::reorder {"gate":true, "prompt":"Order these four steps from first principles to study design check.", "ok":"Exactly right. Start with one person's two potential outcomes, note the missing counterfactual, split the naive gap into ATT plus bias, and check whether random assignment equalized baseline Y(0).", "no":"Begin with the two potential outcomes for a single user and finish by checking whether the assignment mechanism balanced baseline Y(0)."}
- Write down the two potential outcomes Y(1) and Y(0) for one user.
- Identify which outcome is observed and which counterfactual is missing.
- Split the naive group difference into true ATT plus selection bias.
- Check whether random assignment made baseline Y(0) equal on average across groups.
::hint Before comparing groups, define what a causal effect means for a single user.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Rubin, D. B. (1974). [Estimating causal effects of treatments in randomized and nonrandomized studies](https://doi.org/10.1037/h0037350). Journal of Educational Psychology, 66(5), 688-701.
- Holland, P. W. (1986). [Statistics and Causal Inference](https://doi.org/10.1080/01621459.1986.10478354). Journal of the American Statistical Association, 81(396), 945-960.
- Cunningham, S. (2021). [Causal Inference: The Mixtape](https://mixtape.scunning.com/). Yale University Press (open online edition).
- Hernan, M. A., and Robins, J. M. (2020). [Causal Inference: What If](https://miguelhernan.org/whatifbook). Chapman and Hall/CRC (open online edition).

=== step === complete
## Lesson Complete

You can now define potential outcomes (`Y(1)` and `Y(0)`), name the missing counterfactual that creates the Fundamental Problem of Causal Inference, and split a naive observational gap into true ATT plus selection bias in R.

You also saw in a 2,000-shuffle simulation why random assignment breaks the link between baseline habits and treatment, setting expected selection bias to zero (so averaging across random shuffles pulls the simulated bias toward zero).
