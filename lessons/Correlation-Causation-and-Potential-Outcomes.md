---
title: "Causal Inference Lesson 1: Correlation, Causation and Potential Outcomes"
description: "Why correlation mixes causal effects with selection bias, how potential outcomes Y(1) and Y(0) define the ATE, and how randomization recovers it in base R."
keywords: "causal inference in R, potential outcomes, selection bias, correlation vs causation, average treatment effect, ATE, ATT, randomized assignment"
mathjax: false
webr: true
curriculum_id: "6.10.1"
post_type: "LESSON"
course_id: "ds-causal"
course_title: "Causal Inference in R"
course_lesson: "1"
course_total: "5"
course_landing: "R-Causal-Inference-Course.html"
course_next: "Causal-Diagrams-with-DAGs.html"
course_prev: ""
lesson_access: "free"
catalog_blurb: "Separate true causal effects from selection bias using potential outcomes."
target_minutes: "15"
---

=== step === cover
## Correlation, Causation and Potential Outcomes

<img src="www/lesson-scenes/Correlation-Causation-and-Potential-Outcomes.webp" alt="Tilted balance scale weighing a heavy emerald bike locker holding a bicycle against a lighter kraft-tan bicycle with no locker" class="lesson-scene-img">

A city transit agency launched a free bike-locker voucher program at its commuter rail stations. Any rider could claim a voucher online.

Six months later, voucher holders averaged 22.5 rail rides per month, while riders without a voucher averaged 13.0 rides, a gap of 9.5 rides.

Before funding a citywide expansion, the agency pauses to ask: did the locker voucher really add 9.5 rides per commuter, or did frequent riders simply sign up first?

=== step === concept
## Two Worlds for Every Commuter

Start with one rider: Maya. She did not sign up for a locker voucher, and she took 11 rail rides last month.

To ask what the voucher *caused* for Maya, imagine a second version of the same month where Maya *did* receive a voucher. Suppose she would have taken 12 rides in that world.

Those two numbers are Maya's **potential outcomes**:

- **Y(0)** is her outcome without the voucher (`11` rides).
- **Y(1)** is her outcome with the voucher (`12` rides).

Subtracting them gives her **individual causal effect**, `Y(1) - Y(0) = 12 - 11 = +1` ride per month.

<img src="www/lesson-diagrams/Correlation-Causation-and-Potential-Outcomes/potential-outcomes-fork.svg" alt="Forked potential outcomes diagram for Maya showing observed Y(0) equals 11 rides without a voucher, hidden counterfactual (unobserved outcome) Y(1) equals 12 rides with a voucher, and individual causal effect plus 1 ride" class="lesson-diagram">

=== step === concept
## The Full 8-Commuter City

Suppose we temporarily peek behind the curtain for eight commuters: four who skipped the voucher (`D = 0`, control) and four who claimed one (`D = 1`, treated). Here, `D` marks whether a commuter received the voucher (the **treatment**).

| Commuter | Voucher `D` | `Y(0)` | `Y(1)` | Effect `Y(1) - Y(0)` |
|---|---:|---:|---:|---:|
| Maya | 0 | 11 | 12 | +1 |
| Omar | 0 | 12 | 14 | +2 |
| Tess | 0 | 14 | 16 | +2 |
| Ben | 0 | 15 | 18 | +3 |
| Eli | 1 | 18 | 19 | +1 |
| Priya | 1 | 20 | 22 | +2 |
| Kenji | 1 | 21 | 23 | +2 |
| Rosa | 1 | 23 | 26 | +3 |

Notice each person gains between +1 and +3 rides. Averaging those individual effects across everyone gives the **Average Treatment Effect (ATE)**.

Let us compute the `ATE` in base R by subtracting `y0` from `y1` and taking the mean.

```r
# Compute the individual effects and true ATE for 8 commuters
y0 <- c(11, 12, 14, 15, 18, 20, 21, 23)
y1 <- c(12, 14, 16, 18, 19, 22, 23, 26)
effect <- y1 - y0
effect
#> [1] 1 2 2 3 1 2 2 3
mean(effect)
#> [1] 2
```

The true `ATE` is **+2.0 rides per month**, far smaller than the 9.5-ride gap the agency saw.

=== step === quiz
## Check: One Commuter, Two Potential Outcomes

Eli claimed a voucher (`D = 1`). In the 8-commuter table, his potential outcomes are `Y(0) = 18` and `Y(1) = 19`. What is Eli's individual causal effect?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Eli's causal effect is Y(1) - Y(0) = 19 - 18 = +1 ride per month.", "no":"Use Y(1) - Y(0) for Eli alone, comparing his voucher outcome (19) against his no-voucher outcome (18)."}
- +1 ride per month
- +18 rides per month
- +19 rides per month
- +2.0 rides per month
::hint Individual causal effect compares Y(1) minus Y(0) for that one person.
::hint Subtract Eli's Y(0) = 18 from his Y(1) = 19.

=== step === concept
## The Fundamental Problem of Causal Inference

In real agency records, the curtain closes. No commuter can both have a locker voucher and not have one during the same month.

For each person, the outcome we see is the observed (realized) outcome (`Observed Y` below), and the unchosen world becomes a missing **counterfactual** (`NA`).

| Commuter | Voucher `D` | `Y(0)` | `Y(1)` | Observed `Y` |
|---|---:|---:|---:|---:|
| Maya | 0 | 11 | `NA` | 11 |
| Omar | 0 | 12 | `NA` | 12 |
| Tess | 0 | 14 | `NA` | 14 |
| Ben | 0 | 15 | `NA` | 15 |
| Eli | 1 | `NA` | 19 | 19 |
| Priya | 1 | `NA` | 22 | 22 |
| Kenji | 1 | `NA` | 23 | 23 |
| Rosa | 1 | `NA` | 26 | 26 |

This missing half is the **fundamental problem of causal inference**: we can never observe both `Y(1)` and `Y(0)` for the same person at the same time.

=== step === concept
## Computing the Naive Difference in Means

Without the missing counterfactuals, analysts often compare the average observed rides of voucher holders against non-holders. That simple comparison is the **naive difference in means**.

Let us keep only each commuter's observed outcome `y_obs` in base R and subtract the two group means.

```r
# Keep only the realized outcome and compute the naive group gap
d <- c(0, 0, 0, 0, 1, 1, 1, 1)
y0 <- c(11, 12, 14, 15, 18, 20, 21, 23)
y1 <- c(12, 14, 16, 18, 19, 22, 23, 26)
y_obs <- ifelse(d == 1, y1, y0)
mean(y_obs[d == 1]) - mean(y_obs[d == 0])
#> [1] 9.5
```

That gives **9.5 rides**, matching the headline gap that made the transit agency pause before expanding the program.

=== step === quiz
## Check: What Does Real Data Actually Show?

Predict what this short base R snippet prints using only the observed outcome `y`:

::predict {"correct":3, "gate":true, "code":"d <- c(0, 0, 1, 1)\ny0 <- c(10, 12, 20, 22)\ny1 <- c(12, 14, 22, 24)\ny <- ifelse(d == 1, y1, y0)\nmean(y[d == 1]) - mean(y[d == 0])", "ok":"Spot on. The treated group averages 23 rides and the control group averages 11, so the naive gap is 12 even though every person gains only 2 rides.", "no":"First find y for each person: treated (d == 1) show y1 = c(22, 24), while untreated (d == 0) show y0 = c(10, 12). Then subtract their means."}
- 2
- 10
- 12
- 23
::hint For d == 1, y picks y1 (22 and 24). For d == 0, y picks y0 (10 and 12).
::hint Subtract mean(c(10, 12)) from mean(c(22, 24)).

=== step === concept
## Splitting the 9.5-Ride Gap

Return to our 8-commuter table to see why `9.5` is so far from `2.0`. Voucher holders averaged `22.5` rides with lockers, while non-holders averaged `13.0` rides without them.

Ask how much those *same* four voucher holders (`Eli, Priya, Kenji, Rosa`) would have ridden without a voucher. Their `Y(0)` values are `18, 20, 21, 23`, an average of **20.5 rides**.

Adding and subtracting `20.5` splits the `9.5`-ride gap into two exact pieces (`-20.5` and `+20.5` cancel out in the middle):

`22.5 - 13.0 = (22.5 - 20.5) + (20.5 - 13.0) = 2.0 + 7.5`

<img src="www/lesson-diagrams/Correlation-Causation-and-Potential-Outcomes/bias-decomposition.svg" alt="Horizontal bar decomposition splitting the 9.5-ride naive gap between 22.5 and 13.0 rides into 7.5 rides of selection bias up to 20.5 baseline rides and 2.0 rides of true effect ATT" class="lesson-diagram">

=== step === concept
## Naming ATT and Selection Bias

That split, `22.5 - 13.0 = 2.0 + 7.5`, gives names to the two pieces inside every naive group comparison:

- **ATT (Average Treatment Effect on the Treated):** `22.5 - 20.5 = +2.0` rides, the true voucher effect for the people who got vouchers.
- **Selection bias:** `20.5 - 13.0 = +7.5` rides, how much more voucher holders would have ridden *without* any voucher than non-holders did.

Here, `ATT` matches the overall `ATE` of `+2.0`, though in other studies `ATT` and `ATE` can differ when effects vary across who signs up.

=== step === quiz
## Check: Estimate the Selection Bias

A second rail line sees voucher holders average 18.0 rides/month and non-holders average 12.0 rides/month (a 6.0-ride naive gap). Without vouchers, those voucher holders would have averaged 16.5 rides/month.

::slider-guess {"gate":true, "min":0, "max":8, "step":0.5, "start":2, "answer":4.5, "tol":0.5, "label":"What is the selection bias on this second rail line?", "unit":" rides", "ok":"Correct. Selection bias is 16.5 - 12.0 = 4.5 rides of baseline gap, leaving only 18.0 - 16.5 = 1.5 rides for the true ATT.", "no":"Selection bias compares voucher holders' no-voucher baseline (16.5) against non-holders' no-voucher baseline (12.0)."}
::hint Ignore the 18.0 treated outcome for a moment and compare the two no-voucher averages.
::hint Subtract 12.0 from 16.5.

=== step === concept
## Why a Confounder Creates Selection Bias

Back in our 8-commuter study, why did the voucher holders start 7.5 rides higher? Frequent commuters already cared more about safe bike parking, so they rushed to claim free lockers online.

A third factor that drives both who receives the treatment and the outcome itself is called a **confounder**. Here, the confounder is **baseline commute habit**.

That distinction separates three ideas people often blend together:

| Term | Role in the bike-locker study | Example value |
|---|---|---|
| **Confounder** | Drives both signup and baseline rides | Baseline commute habit |
| **Correlation** (observed association) | Observed gap between voucher holders and non-holders | `9.5` rides/month |
| **Causation** | Change from giving a commuter a voucher | `+2.0` rides/month |

=== step === concept
## Verifying the Split in Base R

We have named baseline habit as the confounder behind that 7.5-ride gap. Return to our 8-commuter table, peeking temporarily at both `y0` and `y1` (which real agency records hide), to check in base R that `att + sel_bias` equals `naive`.

```r
# Verify naive gap = ATT + selection bias on the 8 commuters
d <- c(0, 0, 0, 0, 1, 1, 1, 1)
y0 <- c(11, 12, 14, 15, 18, 20, 21, 23)
y1 <- c(12, 14, 16, 18, 19, 22, 23, 26)
y_obs <- ifelse(d == 1, y1, y0)
naive <- mean(y_obs[d == 1]) - mean(y_obs[d == 0])
att <- mean(y1[d == 1]) - mean(y0[d == 1])
sel_bias <- mean(y0[d == 1]) - mean(y0[d == 0])
c(naive = naive, att = att, sel_bias = sel_bias)
#>    naive      att sel_bias 
#>      9.5      2.0      7.5
```

For the transit agency, the headline `9.5`-ride gap hides two very different numbers: only `2.0` rides come from the locker voucher itself (`att`), while `7.5` rides (`sel_bias`) are the baseline lead frequent riders brought with them.

=== step === quiz
## Check: Match Each Term to Its Meaning

Match each causal inference term to its plain-language definition.

::match {"gate":true, "prompt":"Pair each term on the left with the matching description on the right.", "pairs":[["Potential outcome Y(0)","Rides if a commuter does not get a voucher"],["Counterfactual","The hidden outcome for the path not taken"],["Selection bias","Baseline Y(0) gap between treated and untreated"],["Confounder","A factor driving both signup and rides"]], "ok":"Every pair matches. Keeping these four ideas distinct stops you from mistaking a baseline gap for a treatment effect.", "no":"Look at which definition mentions baseline Y(0) difference, which describes a missing outcome, and which names a shared cause."}
::hint The counterfactual is the missing NA cell for the choice a commuter did not take.
::hint A confounder pushes both treatment signup and monthly rides at the same time.

=== step === tryit
## Practice: Decompose the Naive Gap in R

Replace the two `____` blanks to compute `att` (average of `y1 - y0` among voucher holders, where `d == 1`) and `sel_bias` (baseline `y0` gap between `d == 1` and `d == 0`, meaning `d == 1` minus `d == 0`). Use `mean()` and logical indexing.

```r
# Decompose the 8-commuter naive gap into ATT and selection bias
d <- c(0, 0, 0, 0, 1, 1, 1, 1)
y0 <- c(11, 12, 14, 15, 18, 20, 21, 23)
y1 <- c(12, 14, 16, 18, 19, 22, 23, 26)

att <- ____
sel_bias <- ____

c(att = att, sel_bias = sel_bias, naive = att + sel_bias)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*(?:> |(?:[^#\\n]*;)?[ \\t]*(?:att[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*att[ \\t]*(?:<-|=)(?![=])|sel_bias[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sel_bias[ \\t]*(?:<-|=)(?![=])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:y1\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D|y1\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D[ \\t]*-[ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D|\\x28[ \\t]*y1[ \\t]*-[ \\t]*y0[ \\t]*\\x29\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:y1\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D|y1\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D[ \\t]*-[ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D|\\x28[ \\t]*y1[ \\t]*-[ \\t]*y0[ \\t]*\\x29\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sel_bias[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*1L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*0L?|d[ \\t]*>[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*d|d[ \\t]*!=[ \\t]*1L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! att = 2.0 and sel_bias = 7.5 sum right back to the 9.5 naive gap.", "no":"Compute both pieces using logical indexing: att subtracts mean(y0[d == 1]) from mean(y1[d == 1]), and sel_bias subtracts mean(y0[d == 0]) from mean(y0[d == 1])."}
::hint Filter voucher holders with y1[d == 1] and y0[d == 1] when computing att.
::hint For sel_bias, compare y0[d == 1] against y0[d == 0] using separate mean() calls so it still works when group sizes differ.
::solution
```r
# Decompose the 8-commuter naive gap into ATT and selection bias
d <- c(0, 0, 0, 0, 1, 1, 1, 1)
y0 <- c(11, 12, 14, 15, 18, 20, 21, 23)
y1 <- c(12, 14, 16, 18, 19, 22, 23, 26)

att <- mean(y1[d == 1]) - mean(y0[d == 1])
sel_bias <- mean(y0[d == 1]) - mean(y0[d == 0])

c(att = att, sel_bias = sel_bias, naive = att + sel_bias)
```

=== step === concept
## Build a 1,000-Commuter City in Base R

Now scale up from 8 commuters to 1,000 commuters so we can watch a confounder distort observational records (where commuters choose vouchers themselves) in a larger city.

Occasional riders (`high_habit = 0`) average **12 rides** per month, while frequent riders (`high_habit = 1`) average **22 rides** (+10 rides higher), plus random normal commuter-to-commuter noise from `rnorm(n, 0, 2)` (mean 0, standard deviation 2). Every commuter gains `+2` rides with a voucher, so the true `ATE` is `2.0`.

```r
# Build a 1,000-commuter city with two riding habits
set.seed(42)
n <- 1000
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)
y1 <- y0 + 2
round(c(occ_y0 = mean(y0[high_habit == 0]), freq_y0 = mean(y0[high_habit == 1]), true_ate = mean(y1 - y0)), 2)
#>   occ_y0  freq_y0 true_ate 
#>    11.99    21.88     2.00
```

Calling `set.seed(42)` keeps this simulated city repeatable: occasional riders average `11.99` baseline rides, frequent riders average `21.88`, and the true `ATE` is `2.00`.

=== step === concept
## Simulate Self-Signup Bias

Next, let commuters choose vouchers themselves: frequent riders sign up 85% of the time, while occasional riders sign up only 15% of the time.

In the code below, `runif(n)` draws `n` random numbers between 0 and 1, one per commuter. Comparing `runif(n) < p_signup` gives `TRUE` with each commuter's signup probability (for instance, below 0.85 about 85% of the time), and `as.integer()` turns `TRUE`/`FALSE` into `1`/`0`.

Only because this simulation knows both potential outcomes can we look up voucher holders' hidden `y0` to compute `bias_obs`.

```r
# Simulate 85% / 15% self-signup on the same 1,000 commuters
set.seed(42)
n <- 1000
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)
y1 <- y0 + 2
p_signup <- ifelse(high_habit == 1, 0.85, 0.15)
d_obs <- as.integer(runif(n) < p_signup)
y_obs <- ifelse(d_obs == 1, y1, y0)
naive_obs <- mean(y_obs[d_obs == 1]) - mean(y_obs[d_obs == 0])
bias_obs <- mean(y0[d_obs == 1]) - mean(y0[d_obs == 0])
round(c(naive = naive_obs, bias = bias_obs, true_ate = mean(y1 - y0)), 2)
#>    naive     bias true_ate 
#>     9.01     7.01     2.00
```

Even with 1,000 commuters, self-signup produces a naive estimate of **9.01 rides**, inflated by **7.01 rides** of selection bias.

=== step === concept
## Check the Rider Mix Under Self-Signup

To see why bias hit 7.01 rides, inspect the mix of frequent riders among voucher holders and non-holders (the **control** group). Because `high_habit` is coded 0 and 1, `mean(high_habit[...])` returns the share of frequent riders, and multiplying by 100 converts it to a percentage.

Keep the `y0` line even though it is not used below: calling `rnorm()` advances R's random-number stream after `set.seed(42)` so `runif(n)` produces the exact same self-signup draw as the previous slide.

```r
# Check the rider mix under the same 85% / 15% self-signup draw
set.seed(42)
n <- 1000
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)  # match previous random draws
p_signup <- ifelse(high_habit == 1, 0.85, 0.15)
d_obs <- as.integer(runif(n) < p_signup)
round(100 * c(vch_freq = mean(high_habit[d_obs == 1]), ctrl_freq = mean(high_habit[d_obs == 0])), 1)
#>  vch_freq ctrl_freq 
#>      86.1      15.5
```

Under self-signup, **86.1%** of voucher holders are frequent riders, versus only **15.5%** of non-holders.

=== step === quiz
## Check: Complete the Confounding Statement

::fill-blank {"gate":true, "prompt":"When frequent commuters sign up for vouchers far more often, the two groups differ in ___ before the voucher ever starts, so the naive difference mixes the true ___ with selection bias.", "blanks":["baseline rides","ATE"], "bank":["baseline rides","ATE","sample size","random seed"], "ok":"Exactly right. Because baseline rides Y(0) differ across the groups, the naive difference blends the true ATE with selection bias.", "no":"Focus on what self-signup makes unequal before treatment, and which true causal quantity gets buried inside the naive gap."}
::hint Self-signup puts heavy commuters into one group and light commuters into the other.
::hint The agency wants to recover the average treatment effect (ATE).

=== step === concept
## Random Assignment Breaks the Confounder

To stop frequent riders from crowding one group, assign vouchers with a fair coin flip instead of letting commuters pick.

Calling `set.seed(42)` regenerates those **exact same 1,000 commuters** (`y0` and `y1` unchanged) for a **randomized controlled trial (RCT)** using `d_rct <- sample(c(0, 1), n, replace = TRUE)`.

Because a coin flip ignores `high_habit`, frequent and occasional riders land in both groups at roughly equal rates. That pushes the baseline `Y(0)` gap close to zero. (As before, only because this simulation knows both potential outcomes can we look up voucher holders' hidden `y0` to compute `bias_rct`.)

```r
# Reuse the same 1,000 commuters with random voucher assignment
set.seed(42)
n <- 1000
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)
y1 <- y0 + 2
d_rct <- sample(c(0, 1), n, replace = TRUE)
y_rct <- ifelse(d_rct == 1, y1, y0)
naive_rct <- mean(y_rct[d_rct == 1]) - mean(y_rct[d_rct == 0])
bias_rct <- mean(y0[d_rct == 1]) - mean(y0[d_rct == 0])
round(c(rct_est = naive_rct, rct_bias = bias_rct, true_ate = mean(y1 - y0)), 2)
#>  rct_est rct_bias true_ate 
#>     2.33     0.33     2.00
round(100 * c(vch_freq = mean(high_habit[d_rct == 1]), ctrl_freq = mean(high_habit[d_rct == 0])), 1)
#>  vch_freq ctrl_freq 
#>      51.6      48.6
```

In this single coin-flip trial, **51.6%** of voucher holders and **48.6%** of non-holders are frequent riders. Selection bias dropped from **7.01** down to **0.33**, pulling the estimate from **9.01** right down to **2.33** (near the true `2.00`).

=== step === quiz
## Check: What Does Random Assignment Fix?

Select every statement that is true when vouchers are assigned randomly instead of by self-signup.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Randomization balances baseline Y(0) across groups on average, removing systematic selection bias. It never lets us see both potential outcomes for one individual.", "no":"Remember the fundamental problem still holds for each individual commuter, and effects can still vary across people."}
- Both groups end up with a similar mix of baseline Y(0) values on average.
- We can now observe both Y(0) and Y(1) for every individual commuter.
- Selection bias approaches zero, so the simple difference in means estimates the ATE.
- Randomization forces every commuter to gain the exact same number of rides.
::hint Ask whether a coin flip can change the fact that one person gets only one assignment.
::hint Randomization works by balancing groups, not by altering individual effects.

=== step === widget
## Explore: Baseline Rides Under Signup vs Coin Flip

To see balance directly, look at 12 illustrative commuters, split two ways, comparing their baseline `Y(0)` rides (from `10` to `24` rides/month).

First, `Obs` sorts light riders into `Obs ctrl` (no voucher, mean `12.5`) and heavy riders into `Obs vch` (voucher, mean `21.5`). Next, `RCT` balances both groups (`RCT ctrl` and `RCT vch`, both mean `17.0`).

Switch between `boxplot` and `point` below to compare the group medians (the center line in each box, matching the means for these symmetric splits) against each individual commuter's dot, then press Run this chart to render it with R.

::widget chart-plotter {"data":[{"x":"Obs ctrl","y":10},{"x":"Obs ctrl","y":11},{"x":"Obs ctrl","y":12},{"x":"Obs ctrl","y":13},{"x":"Obs ctrl","y":14},{"x":"Obs ctrl","y":15},{"x":"Obs vch","y":19},{"x":"Obs vch","y":20},{"x":"Obs vch","y":21},{"x":"Obs vch","y":22},{"x":"Obs vch","y":23},{"x":"Obs vch","y":24},{"x":"RCT ctrl","y":10},{"x":"RCT ctrl","y":12},{"x":"RCT ctrl","y":14},{"x":"RCT ctrl","y":20},{"x":"RCT ctrl","y":22},{"x":"RCT ctrl","y":24},{"x":"RCT vch","y":11},{"x":"RCT vch","y":13},{"x":"RCT vch","y":15},{"x":"RCT vch","y":19},{"x":"RCT vch","y":21},{"x":"RCT vch","y":23}],"geoms":["boxplot","point"],"x":"group","y":"y0","code":{"boxplot":"ggplot(df, aes(group, y0)) +\n  geom_boxplot()","point":"ggplot(df, aes(group, y0)) +\n  geom_point(size = 3)"}}

Notice that in `Obs`, the two groups do not even overlap. In RCT, both groups overlap across nearly the same baseline range (10 to 24 vs 11 to 23) and share the same mean (17.0), so in this balanced split any remaining gap after launch reflects the voucher itself.

=== step === concept
## Check Both Designs Across 500 Trials

Our single coin-flip trial landed at `2.33`, off by `0.33` from the true `2.00`. One study can always wobble by chance because random draws are slightly uneven.

Repeat both designs 500 times using `n = 200` commuters per trial so the loop runs quickly. Here, `numeric(500)` pre-allocates 500 slots for trial estimates, and `sd()` computes the standard deviation, measuring trial-to-trial spread.

```r
# Compare observational signup vs random assignment across 500 trials
set.seed(7)
obs_est <- numeric(500)
rct_est <- numeric(500)
for (i in 1:500) {
  high_habit <- sample(c(0, 1), 200, replace = TRUE)
  y0 <- 12 + 10 * high_habit + rnorm(200, 0, 2)
  y1 <- y0 + 2
  d_obs <- as.integer(runif(200) < ifelse(high_habit == 1, 0.85, 0.15))
  d_rct <- sample(c(0, 1), 200, replace = TRUE)
  y_obs <- ifelse(d_obs == 1, y1, y0)
  y_rct <- ifelse(d_rct == 1, y1, y0)
  obs_est[i] <- mean(y_obs[d_obs == 1]) - mean(y_obs[d_obs == 0])
  rct_est[i] <- mean(y_rct[d_rct == 1]) - mean(y_rct[d_rct == 0])
}
round(c(obs_mean = mean(obs_est), rct_mean = mean(rct_est), obs_sd = sd(obs_est), rct_sd = sd(rct_est)), 2)
#> obs_mean rct_mean   obs_sd   rct_sd 
#>     8.98     2.00     0.57     0.74
round(c(obs_min = min(obs_est), obs_max = max(obs_est), rct_min = min(rct_est), rct_max = max(rct_est)), 2)
#> obs_min obs_max rct_min rct_max 
#>    7.26   10.56   -0.34    4.23
```

Across 500 trials, self-signup averages **8.98** (range `7.26` to `10.56`), missing the true `2.00` by more than 5 rides every single time. Random assignment centers right on **2.00** (range `-0.34` to `4.23`).

Notice one surprise in that output: `rct_sd` (`0.74`) is larger than `obs_sd` (`0.57`). Let's unpack why on the next slide.

=== step === concept
## Why the Coin-Flip Estimate Swings More

| Design | 500-trial mean | Trial-to-trial SD | Range | Rider mix per group |
|---|---:|---:|---:|---|
| Self-signup (Obs) | 8.98 | 0.57 | 7.26 to 10.56 | ~85% one rider type |
| Coin flip (RCT) | 2.00 | 0.74 | -0.34 to 4.23 | ~50/50 mixed |

In self-signup, each group holds roughly 85% of one rider type (mostly occasional in control, mostly frequent in voucher), so baseline rides stay closer together inside each group. A coin flip mixes occasional (12) and frequent (22) riders roughly 50/50 inside both groups, so baseline rides vary more from person to person.

Whenever a group's values vary more widely, its random sample average swings farther from trial to trial.

Running smaller trials of `n = 200` (compared with our single 1,000-commuter run earlier) also leaves wider single-trial swings for both designs, letting an unlucky coin-flip trial dip as low as `-0.34`. Across all 500 trials, those swings balance out right on **2.00**.

=== step === tryit
## Practice: Replace Self-Signup with Random Assignment

Complete the two `____` blanks below to assign vouchers randomly with `sample()` (`c(0, 1)`, size `n`, with replacement) and compute `est`, the difference in observed means (`y_obs`) between voucher holders and non-holders (voucher minus non-voucher).

```r
# Randomly assign vouchers to 400 commuters and estimate the ATE
set.seed(99)
n <- 400
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)
y1 <- y0 + 2

d_rand <- ____
y_obs <- ifelse(d_rand == 1, y1, y0)
est <- ____

round(c(est = est, true_ate = 2), 2)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*(?:> |(?:[^#\\n]*;)?[ \\t]*(?:d_rand[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_rand[ \\t]*(?:<-|=)(?![=])|est[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*est[ \\t]*(?:<-|=)(?![=])|est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\by_obs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_obs[ \\t]*(?:<-|=)(?![=])|y_obs[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_rand\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_rand[ \\t]*(?:<-|=)(?![=])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_rand[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0L?[ \\t]*,[ \\t]*1L?|1L?[ \\t]*,[ \\t]*0L?)[ \\t]*[)]|0L?[ \\t]*:[ \\t]*1L?|1L?[ \\t]*:[ \\t]*0L?)[ \\t]*,[ \\t]*(?:(?:size[ \\t]*=[ \\t]*)?(?:n|400L?)[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)|replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*(?:n|400L?))(?:[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*(?:NULL|c[(][ \\t]*0?\\.5[ \\t]*,[ \\t]*0?\\.5[ \\t]*[)]))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*est[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y_obs\\x5B[ \\t]*(?:d_rand[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d_rand|d_rand[ \\t]*!=[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y_obs\\x5B[ \\t]*(?:d_rand[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*d_rand|d_rand[ \\t]*!=[ \\t]*1L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*y_obs\\x5B[ \\t]*(?:d_rand[ \\t]*==[ \\t]*1L?|1L?[ \\t]*==[ \\t]*d_rand|d_rand[ \\t]*!=[ \\t]*0L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*y_obs\\x5B[ \\t]*(?:d_rand[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*d_rand|d_rand[ \\t]*!=[ \\t]*1L?)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! Using random assignment, your estimate lands near the true ATE of 2.00 (2.24 with c(0, 1) or 0:1; 1.76 with c(1, 0) or 1:0).", "no":"Assign d_rand using sample(c(0, 1), n, replace = TRUE), then compute est as mean(y_obs[d_rand == 1]) - mean(y_obs[d_rand == 0])."}
::hint Flip a fair coin for each commuter with sample(c(0, 1), n, replace = TRUE).
::hint Subtract the mean of y_obs where d_rand == 0 from the mean of y_obs where d_rand == 1.
::solution
```r
# Randomly assign vouchers to 400 commuters and estimate the ATE
set.seed(99)
n <- 400
high_habit <- sample(c(0, 1), n, replace = TRUE)
y0 <- 12 + 10 * high_habit + rnorm(n, 0, 2)
y1 <- y0 + 2

d_rand <- sample(c(0, 1), n, replace = TRUE)
y_obs <- ifelse(d_rand == 1, y1, y0)
est <- mean(y_obs[d_rand == 1]) - mean(y_obs[d_rand == 0])

round(c(est = est, true_ate = 2), 2)
```

=== step === quiz
## Check: Put the Reasoning in Order

Arrange the four steps of causal reasoning from defining the question to getting an unbiased estimate (an estimate centered on the true ATE with zero selection bias).

::reorder {"gate":true, "prompt":"Put these four steps in logical order from start to finish.", "ok":"You nailed the sequence: define potential outcomes first, acknowledge the missing counterfactual, check for baseline imbalance, and randomize to eliminate selection bias.", "no":"Start by defining what you want to measure for each person before checking what is observed or how to fix imbalance."}
- Define each person's two potential outcomes, Y(1) and Y(0).
- Recognize that real data reveals only one outcome per person.
- Check whether a confounder shifts baseline Y(0) between groups.
- Randomly assign treatment so baseline Y(0) balances across groups.
::hint Step 1 defines the two worlds before looking at real-world data.
::hint Random assignment comes last as the fix for the imbalance you spotted.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Rubin, D. B. (1974). [Estimating causal effects of treatments in randomized and nonrandomized studies](https://doi.org/10.1037/h0037350). *Journal of Educational Psychology*, 66(5), 688-701.
- Holland, P. W. (1986). [Statistics and causal inference](https://doi.org/10.1080/01621459.1986.10478354). *Journal of the American Statistical Association*, 81(396), 945-960.
- Hernan, M. A., & Robins, J. M. (2020). [Causal Inference: What If](https://miguelhernan.org/whatifbook). Chapman & Hall/CRC.
- Cunningham, S. (2021). [Causal Inference: The Mixtape (1st edition)](https://mixtape-1ed.netlify.app/). Yale University Press.

=== step === complete
You can now separate correlation from causation using potential outcomes `Y(1)` and `Y(0)`, explain why one counterfactual stays hidden per person, and split any naive gap into `ATT` plus selection bias.

You also proved in base R how a confounder inflates observational estimates while random assignment balances baseline outcomes to recover the true `ATE` on average. Next, map confounders visually using causal diagrams.
