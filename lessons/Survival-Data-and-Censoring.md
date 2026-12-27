---
title: "Survival Analysis Lesson 1: Survival Data and Censoring"
description: "Learn what right-censored survival data means, why naive averages underestimate lifetimes, how to encode pairs with survival::Surv(), and how to compute risk sets, discrete hazards, and survival probabilities in R."
post_type: LESSON
slug: "Survival-Data-and-Censoring"
curriculum_id: "6.150.1"
course_id: "ds-survival"
course_title: "Survival Analysis"
course_lesson: "1"
course_total: "7"
course_landing: "R-Survival-Analysis-Course.html"
course_prev: ""
course_next: "Kaplan-Meier-and-the-Log-Rank-Test.html"
lesson_access: "free"
catalog_blurb: "Handle right-censored data, encode Surv objects, and compute risk-set survival."
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## Survival Data and Censoring

<img src="www/lesson-scenes/Survival-Data-and-Censoring.webp" alt="Two upright e-bike battery packs on a docking base: a cracked amber pack that failed early beside a fully charged emerald pack stopped by a charcoal barrier gate at the warranty cutoff" class="lesson-scene-img">

Your city bike-share fleet installed 60 new e-bike battery packs and tracked them across a 24-month warranty window. By month 24, only 26 packs had failed, at an average of 10.8 months.

The other 34 packs have no failure date yet: 26 are still running strong at month 24, and 8 left early after frame crashes or depot transfers. Dropping those 34 rows makes average pack life look barely 11 months; treating their last-seen month as a failure pretends healthy packs died when tracking stopped.

How do you measure how long these battery packs really last when more than half have not failed yet?

=== step === concept
## Why a Stopped Clock Is Still Data

Zoom in on a simpler 10-pack example across the 24-month window. Solid orange dots mark observed failures, and hollow green rings with dashed arrows mark packs whose tracking stopped while they still worked.

<img src="www/lesson-diagrams/Survival-Data-and-Censoring/right-censoring-timeline.svg" alt="Timeline of ten battery packs across 24 months showing four observed failures at months 5, 12, 12, and 20, two early exits at months 8 and 16, and four packs still running at the month 24 warranty cutoff" class="lesson-diagram">

For pack `P1`, you know the exact failure month: `T = 5`. Packs `P2` and `P5` left early while still working, after a depot transfer at month 8 and a frame crash at month 16. For them and for packs `P7` through `P10` still running at month 24, you only know that `T` is larger than the last month observed.

That partial record is called **right-censored** data, because the true failure time lies somewhere to the right of your last check on the calendar. It happens in two everyday ways:

- **Administrative censoring:** the fixed 24-month warranty window closed before the pack failed (`P7` through `P10`).
- **Loss to follow-up:** the bike left the study early for an unrelated reason such as a transfer or crash (`P2` and `P5`).

=== step === quiz
## Spot What You Actually Know

Pack `P5` left the fleet at month 16 because its bike frame was bent in traffic, and its battery still charged normally that day. What does that row tell you about its true failure time `T`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Knowing P5 still worked at month 16 gives a lower bound: its true failure time is greater than 16 months, which is real survival information.", "no":"Look at what happened in month 16: the battery had not failed yet. That rules out failure at or before month 16, and it is still useful information."}
- Its true failure time is less than 16 months.
- Its true failure time is exactly 16 months.
- Its true failure time is greater than 16 months.
- Nothing useful, so the row should be removed.
::hint Ask whether the battery had already died by month 16 or was still alive when you stopped watching.

=== step === concept
## Simulating True Battery Lifetimes

To see why naive summaries fail on the 60-pack fleet, we simulate it in R while keeping each pack's hidden true lifetime (`true_t`) behind the curtain. First we generate those 60 hidden failure months:

```r-static
# Generate hidden true lifetimes for 60 e-bike battery packs
set.seed(7)
n <- 60
true_t <- round(rweibull(n, shape = 1.6, scale = 30), 1)
```

- `set.seed(7)` fixes the random draw so counts stay identical every time.
- `rweibull(n, shape = 1.6, scale = 30)` generates skewed positive lifetimes: `scale` stretches typical lifetimes and `shape` sets the curve skew.
- `round(x, 1)` rounds each simulated lifetime to one decimal place.

=== step === concept
## Simulating Early Exits Before Month 24

Next we simulate which packs leave the fleet early before the month 24 warranty cutoff, using intermediate variables so each step is easy to read:

```r-static
# Draw early-exit flags, candidate exit months, and final dropout times
drops_early <- runif(n) < 0.22
exit_month  <- round(runif(n, 4, 23.5), 1)
dropout_t   <- ifelse(drops_early, exit_month, Inf)
```

- `runif(n)` draws uniform random numbers between `0` and `1`, so `runif(n) < 0.22` gives roughly a 22% chance of an early exit.
- `runif(n, 4, 23.5)` picks a random early-exit month between `4` and `23.5`, rounded to one decimal place.
- `ifelse(cond, yes, no)` keeps `exit_month` when `drops_early` is `TRUE` and assigns `Inf` when `FALSE`.
- `Inf` is R's symbol for infinity (larger than any finite month), marking packs with no early exit (so the month-24 cutoff wins in the next step).

=== step === concept
## Combining Cutoff, Dropout, and Status on Three Packs

Before running all 60 packs, trace `cens_t` (censoring month), `obs_t` (observed month), and `status` on three concrete example packs:

| Pack | `true_t` | `dropout_t` | `cens_t = pmin(24, dropout_t)` | `obs_t = pmin(true_t, cens_t)` | `status` | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| Pack A | 11.2 | `Inf` | 24.0 | 11.2 | 1 | Failed |
| Pack B | 31.0 | 14.5 | 14.5 | 14.5 | 0 | Left early |
| Pack C | 29.4 | `Inf` | 24.0 | 24.0 | 0 | Still running |

- `pmin()` takes the **element-by-element minimum** across vectors, unlike `min()`, which collapses all values into one number.
- `Inf` lets `pmin(24, Inf)` return `24`, whereas `pmin(24, NA)` returns `NA` and `pmin(24, 0)` turns a healthy pack into a month-0 exit.
- `status <- as.integer(true_t <= cens_t)` turns `TRUE`/`FALSE` into `1` (failed) or `0` (censored); `<=` counts an exact tie at the cutoff as a failure (`status = 1`).

=== step === quiz
## Check How pmin() Handles Inf

What does `pmin(24, c(11.5, Inf, 19.0))` return in R?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Comparing element by element against 24 replaces Inf with 24.0 while keeping the earlier exits 11.5 and 19.0 unchanged.", "no":"Compare 24 against each element separately. Since 24 is smaller than Inf, pmin() keeps 24.0 in the second slot and returns a vector of length 3."}
- c(11.5, Inf, 19.0)
- c(11.5, 24.0, 19.0)
- 11.5
- c(11.5, NA, 19.0)
::hint Unlike min(), pmin() pairs 24 with each number in the vector and returns three values.
::hint Between 24 and Inf, which value is smaller?

=== step === concept
## Running the 60-Pack Fleet Cutoff in R

Now run the full 60-pack simulation together. In the output line, `cat()` prints labeled text without quotes and `sum()` counts `TRUE`s as `1` and `FALSE`s as `0`.

```r
# Simulate 60 e-bike battery packs with a 24-month cutoff and early exits
set.seed(7)
n <- 60
true_t    <- round(rweibull(n, shape = 1.6, scale = 30), 1)
dropout_t <- ifelse(runif(n) < 0.22, round(runif(n, 4, 23.5), 1), Inf)
cens_t    <- pmin(24, dropout_t)
obs_t     <- pmin(true_t, cens_t)
status    <- as.integer(true_t <= cens_t)

cat("failed:", sum(status == 1),
    "still running at 24:", sum(status == 0 & obs_t == 24),
    "left early:", sum(status == 0 & obs_t < 24), "\n")
#> failed: 26 still running at 24: 26 left early: 8 
```

Those counts match the opening 60-pack fleet: 26 packs failed, 26 are still running at month 24, and 8 left early without failing.

=== step === concept
## Comparing the Two Naive Shortcuts

Using that same simulated fleet, compare the mean and median of both naive shortcuts against the hidden `true_t`.

```r
# Compare both naive shortcuts against the hidden true lifetimes
set.seed(7)
n <- 60
true_t    <- round(rweibull(n, shape = 1.6, scale = 30), 1)
dropout_t <- ifelse(runif(n) < 0.22, round(runif(n, 4, 23.5), 1), Inf)
cens_t    <- pmin(24, dropout_t)
obs_t     <- pmin(true_t, cens_t)
status    <- as.integer(true_t <= cens_t)

data.frame(
  method = c("Drop censored", "Censor as fail", "True lifetime"),
  mean   = round(c(mean(obs_t[status == 1]), mean(obs_t), mean(true_t)), 1),
  median = round(c(median(obs_t[status == 1]), median(obs_t), median(true_t)), 1)
)
#>           method mean median
#> 1  Drop censored 10.8   11.4
#> 2 Censor as fail 17.2   21.0
#> 3  True lifetime 25.7   25.8
```

Dropping censored rows throws away the longest-lived packs that made it past month 24 plus the 8 early exits, so only early failures remain in the summary (mean 10.8 vs. 25.7 months, median 11.4 vs. 25.8).

Treating censored times as failure times keeps all 60 rows, yet replaces every lower bound with a shorter fake death date, chopping off all remaining life after the last check (mean 17.2 vs. 25.7 months, median 21.0 vs. 25.8).

=== step === widget
## Compare the Shortcuts Against Truth

Switch between bars and points below to compare the mean lifetimes from the 60-pack simulation. Notice how far both naive summaries sit below the true 25.7-month average.

::widget chart-plotter {"data":[{"x":"Drop censored","y":10.8},{"x":"Censor as fail","y":17.2},{"x":"True lifetime","y":25.7}],"geoms":["bar","point"],"x":"method","y":"mean_months","code":{"bar":"ggplot(df, aes(factor(method, levels = c(\"Drop censored\", \"Censor as fail\", \"True lifetime\")), mean_months)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = NULL, y = \"Mean months\")","point":"ggplot(df, aes(factor(method, levels = c(\"Drop censored\", \"Censor as fail\", \"True lifetime\")), mean_months)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  ylim(0, 30) +\n  labs(x = NULL, y = \"Mean months\")"}}

=== step === quiz
## Check How Both Shortcuts Behave

Which statements are true about summarizing the 60-pack fleet? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both dropping censored rows and treating censoring times as failure times push estimated lifetimes below the true values, while a frame crash without battery failure stays censored (status = 0).", "no":"Re-check both bias directions against the 25.7-month mean and 25.8-month median, and recall that an unrelated crash does not count as a battery failure."}
- Dropping the 34 censored packs pulls the mean downward because longer-lived packs are excluded.
- Treating a healthy pack at month 24 as a failure at month 24 overestimates its lifespan.
- Treating all 34 censored times as failure times pulls both the mean (17.2) and median (21.0) below the true values (25.7 and 25.8).
- A pack removed after a bike frame crash counts as a battery failure (`status = 1`).
::hint Check whether each shortcut leaves long-lived units out or replaces remaining life with a shorter date, and whether a bike frame crash counts as a battery failure.

=== step === concept
## When Censoring Stays Honest

Before we put those 34 censored packs to work in an estimate, we need to check why they stopped being tracked.

A bike transferred to another depot for routing leaves for reasons unrelated to battery wear, so keeping it as censored does not skew the sample. By contrast, if mechanics quietly pull fading packs right before they die and mark them as censored, the remaining fleet looks artificially healthier than it really is.

Using right-censored rows fairly requires **non-informative censoring**, where the reason tracking stopped has nothing to do with an imminent failure; the opposite case, **informative censoring**, hides failures and biases the results.

| Reason tracking stopped | Tied to battery health? | Safe for survival analysis? |
| --- | --- | --- |
| Warranty window closed at month 24 | No, fixed calendar date | Yes (non-informative) |
| Bike moved to another depot for routing | No, unrelated to wear | Yes (non-informative) |
| Mechanic pulls weak packs right before failure | Yes, hiding imminent failures | No (informative bias) |

Always check why rows were censored before trusting any survival number.

=== step === quiz
## Test the Honesty Rule

Complete the sentence using two chips from the bank.

::fill-blank {"gate":true, "prompt":"A pack removed because its frame bent in traffic is ___ censored, which is safe when unrelated to battery wear; a pack pulled early because its voltage was crashing is ___ censored and biases results.", "blanks":["non-informatively","informatively"], "bank":["non-informatively","informatively","administratively","permanently"], "ok":"Nice. Unrelated exits keep estimates honest (non-informative), while pulling failing units early hides imminent events (informative).", "no":"Match each scenario to whether the reason for stopping depends on imminent battery failure."}
::hint Ask which exit has nothing to do with battery health and which exit secretly removes failing packs.

=== step === concept
## Encoding Time and Status With Surv()

Now that you know when censored rows are safe to keep, the next step is encoding both outcomes in R.

To keep observed failures and lower bounds together, survival data stores two paired columns for every unit: `time` (months until failure or last check) and `status` (`1` for an observed failure, `0` for right-censored).

The `survival` package's `Surv()` function bundles both columns into one object, keeping right-censored entries as lower bounds marked with `+` below rather than exact failure times. Run this block to encode our 10-pack cohort and inspect the printed output; `paste0("P", 1:10)` labels packs `"P1"` through `"P10"`.

```r
# Build the 10-pack cohort and encode (time, status) with Surv()
library(survival)
packs <- data.frame(
  id     = paste0("P", 1:10),
  time   = c(5, 8, 12, 12, 16, 20, 24, 24, 24, 24),
  status = c(1, 0,  1,  1,  0,  1,  0,  0,  0,  0)
)
s_packs <- Surv(packs$time, packs$status)
print(s_packs)
#>  [1]  5   8+ 12  12  16+ 20  24+ 24+ 24+ 24+
```

The `+` suffix marks every right-censored pack: `8+` reads as "still working at month 8, true failure past 8." Bare numbers (`5`, `12`, `20`) are observed failures. (`Surv()` also accepts logical `TRUE`/`FALSE`, though this course sticks with `1`/`0`.)

=== step === quiz
## Predict What Surv() Prints

Before running it, predict what this R call prints.

::predict {"correct":2, "gate":true, "code":"library(survival)\nSurv(c(4, 9, 15, 24), c(1, 0, 1, 0))", "ok":"Spot on. Status 1 prints as a bare failure time (4 and 15), and status 0 prints with a trailing plus sign (9+ and 24+).", "no":"Remember the convention: 1 means observed failure (no plus sign), and 0 means right-censored (trailing plus sign)."}
- [1]  4+  9  15+ 24
- [1]  4   9+ 15  24+
- [1]  4   9  15  24
- [1]  4  NA  15  NA
::hint Only right-censored observations (status equal to 0) receive a + sign; they are never turned into NA.

=== step === tryit
## Build a Surv Object Yourself

Five fresh packs were observed at `obs_time <- c(3, 7, 11, 18, 24)` with `status <- c(1, 0, 1, 1, 0)`. Replace the `____` blanks to build `s_packs` with `Surv()` and print it so you can verify the `+` markers.

```r
# Encode observed times and event indicators with survival::Surv()
library(survival)
obs_time <- c(3, 7, 11, 18, 24)
status   <- c(1, 0, 1, 1, 0)
s_packs  <- ____(____, ____)
print(s_packs)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> |->>?[ \\t]*(?:obs_time|status|s_packs)\\b|(?:^|[\\n;])[ \\t]*(?:obs_time|status|s_packs)[ \\t]*\\x5B[^\\x5D\\n]*\\x5D[ \\t]*(?:<<?-|=(?!=))|(?:^|\\n)[^#\\n]*#[^\\n]*;[ \\t]*(?:(?:obs_time|status|s_packs)[ \\t]*(?:<<?-|=(?!=))|(?:base::)?(?:library|require)[ \\t]*[(])))(?![\\s\\S]*(?:^|[\\n;])[ \\t]*(obs_time|status|s_packs)[ \\t]*(?:<<?-|=(?!=))[\\s\\S]*(?:^|[\\n;])[ \\t]*\\1[ \\t]*(?:<<?-|=(?!=)))(?=(?:(?![\\s\\S]*(?:^|[\\n;])[ \\t]*s_packs[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:[(][ \\t]*)?Surv[ \\t]*[(])|[\\s\\S]*(?:^|[\\n;])[ \\t]*(?:base::)?(?:library|require)[ \\t]*[(][ \\t]*(?:survival|[\"\\x27]survival[\"\\x27])[ \\t]*[)][ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*s_packs[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:[(][ \\t]*)?Surv[ \\t]*[(]))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*obs_time[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:c[ \\t]*[(][ \\t]*3[ \\t]*,[ \\t]*7[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*18[ \\t]*,[ \\t]*24[ \\t]*[)]|[(][ \\t]*c[ \\t]*[(][ \\t]*3[ \\t]*,[ \\t]*7[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*18[ \\t]*,[ \\t]*24[ \\t]*[)][ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*s_packs[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:(?:time[ \\t]*=[ \\t]*)?obs_time[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?status(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*(?:time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)|time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)[ \\t]*[)]|[(][ \\t]*(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:(?:time[ \\t]*=[ \\t]*)?obs_time[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?status(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*(?:time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)|time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)[ \\t]*[)][ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?s_packs[ \\t]*[)]|s_packs)[ \\t]*(?=;|#|}|$|\\n))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*status[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*[)]|[(][ \\t]*c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*[)][ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*s_packs[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:(?:time[ \\t]*=[ \\t]*)?obs_time[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?status(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*(?:time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)|time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)[ \\t]*[)]|[(][ \\t]*(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:(?:time[ \\t]*=[ \\t]*)?obs_time[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?status(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27])?|type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*(?:time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)|time[ \\t]*=[ \\t]*obs_time[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*event[ \\t]*=[ \\t]*status|event[ \\t]*=[ \\t]*status[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"\\x27]right[\"\\x27][ \\t]*,[ \\t]*time[ \\t]*=[ \\t]*obs_time)[ \\t]*[)][ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n))[\\s\\S]*$", "gate":true, "ok":"Clean work. Surv(obs_time, status) prints 3, 7+, 11, 18, 24+ so every right-censored pack stays clearly flagged.", "no":"Call Surv() with obs_time as the first argument and status as the second, assign the result to s_packs, and keep print(s_packs)."}
::hint Time always comes before the status indicator inside Surv().
::hint Fill the blanks as Surv(obs_time, status) and keep the print(s_packs) line at the bottom.
::solution
```r
# Encode observed times and event indicators with survival::Surv()
library(survival)
obs_time <- c(3, 7, 11, 18, 24)
status   <- c(1, 0, 1, 1, 0)
s_packs  <- Surv(obs_time, status)
print(s_packs)
#> [1]  3   7+ 11  18  24+
```

=== step === concept
## Slicing the Cohort at Each Failure Month

Back in our original 10-pack cohort (5, 8+, 12, 12, 16+, 20, 24+, 24+, 24+, 24+), turn its `(time, status)` pairs into honest probabilities without guessing any hidden failure dates.

At each month where a failure happens (`t = 5`, `12`, and `20`), draw a vertical slice and count every pack still active entering that month (censoring-only months like `8` and `16` have zero failures and leave survival unchanged, as shown shortly).

<img src="www/lesson-diagrams/Survival-Data-and-Censoring/risk-set-only.svg" alt="Risk-set diagram slicing the ten battery packs at failure months 5, 12, and 20, showing only the at-risk count cards n = 10, n = 8, and n = 5 beneath each slice" class="lesson-diagram">

Count the dots crossing each dashed slice line:

- At `t = 5`, all `10` packs cross the slice (`P1` fails here, `P2` leaves later at month `8`).
- At `t = 12`, `P1` already failed and `P2` already exited at month `8`, so `8` packs cross the slice when `P3` and `P4` fail together.
- At `t = 20`, five packs have already exited: `P1`, `P2`, `P3`, `P4`, and censored `P5` (month 16). That leaves `10 - 5 = 5` packs crossing the slice.

=== step === concept
## Naming the Risk Set R(t) and At-Risk Count n

::prose-only defines notation for the visual shown in the previous step

The group still active and under observation at the start of calendar month `t` is the **risk set** `R(t)`, and its size is the **at-risk count** `n` (the `10`, `8`, and `5` shown on the cards you just counted).

Keep two notation points straight as you read ahead:

- Lowercase `t` marks a specific calendar month, whereas uppercase `T` stands for a pack's true failure time.
- `n` counts the active packs entering month `t`, not the 60-pack fleet total from earlier.

=== step === quiz
## Count a Quick Risk Set

Ten fresh battery packs start tracking. One fails at month 4, and one leaves early (censored) at month 7. How many packs are in the risk set `R(10)` entering month 10?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Both the month-4 failure and the month-7 early exit left before month 10, so 10 - 2 = 8 packs remain in R(10).", "no":"Subtract every pack that exited before month 10, whether it failed or was censored, from the starting 10."}
- 9
- 8
- 7
- 10
::hint Both failures and early exits leave the risk set after the month they exit.
::hint Starting from 10 packs, subtract the 1 pack that failed at month 4 and the 1 pack censored at month 7.

=== step === concept
## The Tie Rule and Counting Risk Sets in R

Back in our original 10-pack cohort (where `P2` exited at month 8 and `P3` and `P4` failed at month 12), imagine `P2` had instead left at month 12 right when `P3` and `P4` failed: `P2` was still running entering month 12, so it belongs in that month's comparison and leaves afterward.

That convention is the **standard tie rule**: if a failure and a censoring happen in the exact same month, the censored pack is still counted in `R(t)` for that month and leaves immediately after. In R, that rule is simply `time >= t`, where `sum()` counts each `TRUE` as `1` and each `FALSE` as `0`.

Back in our actual 10-pack cohort where `P2` exited at month 8, `time >= 12` counts `P3` through `P10` and returns 8:

```r
# Count how many of the 10 packs are still at risk entering month 12
packs <- data.frame(
  id     = paste0("P", 1:10),
  time   = c(5, 8, 12, 12, 16, 20, 24, 24, 24, 24),
  status = c(1, 0,  1,  1,  0,  1,  0,  0,  0,  0)
)
sum(packs$time >= 12)
#> [1] 8
```

That printed `8` means 8 active packs (`P3` through `P10`) are still at risk entering month 12.

=== step === concept
## Discrete Hazard h(t) = d / n

::prose-only defines the discrete hazard formula and conditional probability from the month-12 ratio

At month 12, 8 packs are at risk and 2 fail, so `2 / 8 = 0.25` (25% of at-risk packs fail that month). Dividing failures `d` by the at-risk count `n` gives the **discrete hazard**:

`h(t) = d / n`

In words, `h(t)` is a conditional probability: given a pack has lasted up to the start of month `t`, what is the chance it fails right at month `t`? By the tie rule, a censored pack contributes `0` to `d`, stays in the denominator through its censoring month, and leaves future denominators afterward.

=== step === concept
## Computing Discrete Hazards in a Loop

In the code below, `sort(unique(...))` lists each distinct failure month in order, and `tj` holds the current failure month inside the loop. Inside the loop, `d_ev` uses `sum(packs$time == tj & packs$status == 1)` to count how many rows failed right at month `tj`.

```r
# Compute events (d), at-risk count (n), and discrete hazard h(t)
packs <- data.frame(
  id     = paste0("P", 1:10),
  time   = c(5, 8, 12, 12, 16, 20, 24, 24, 24, 24),
  status = c(1, 0,  1,  1,  0,  1,  0,  0,  0,  0)
)
event_times <- sort(unique(packs$time[packs$status == 1]))
for (tj in event_times) {
  n_risk <- sum(packs$time >= tj)
  d_ev   <- sum(packs$time == tj & packs$status == 1)
  cat("t =", tj, " events =", d_ev, " at_risk =", n_risk, " h =", round(d_ev / n_risk, 3), "\n")
}
#> t = 5  events = 1  at_risk = 10  h = 0.1 
#> t = 12  events = 2  at_risk = 8  h = 0.25 
#> t = 20  events = 1  at_risk = 5  h = 0.2 
```

In story terms, 10% of at-risk packs fail at month 5 (`0.1`), 25% fail at month 12 (`0.25`), and 20% fail at month 20 (`0.2`). At month 8 and month 16, zero failures happened, so `h(8) = 0` and `h(16) = 0`; censored packs never cause fake spikes in risk.

=== step === quiz
## Estimate a Discrete Hazard

Suppose 10 fresh battery packs begin tracking. One fails at month 3, and one leaves early (censored) at month 6. At month 9, 3 packs fail. Slide to the discrete hazard `h(9)`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.025, "start":0.5, "answer":0.375, "tol":0.03, "label":"Discrete hazard h(9)", "unit":"", "ok":"Exact. After 1 failure at month 3 and 1 early exit at month 6, 8 packs remain at risk at month 9, so h(9) = 3 / 8 = 0.375.", "no":"First remove both the pack that failed at month 3 and the pack censored at month 6 from the starting 10, then divide 3 failures by that at-risk count."}
::hint How many packs are still active entering month 9? Subtract everyone who exited before month 9.
::hint Divide 3 failures by 8 packs still at risk.

=== step === concept
## Turning Hazards Into Survival S(t)

Returning to our original 10-pack cohort (where `h(5) = 0.100`, `h(12) = 0.250`, and `h(20) = 0.200`), we can chain those hazards into cumulative survival.

To last past month 12, a pack must survive month 5 (`1 - 0.100 = 0.900`), and survive month 12 given it made it past month 5 (`1 - 0.250 = 0.750`), giving a combined probability of `0.900 * 0.750 = 0.675`.

Multiplying those conditional survival factors `(1 - h(t))` step by step defines the **survival function** `S(t) = P(T > t)`: the probability a battery pack lasts *past* month `t`.

| Month `t` | At risk `n` | Failed `d` | Censored | Hazard `h(t)` | Stayed alive `1 - h(t)` | Cumulative `S(t)` |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 10 | 0 | 0 | 0.000 | 1.000 | 1.000 |
| 5 | 10 | 1 | 0 | 0.100 | 0.900 | `1.000 * 0.900 = 0.900` |
| 8 | 9 | 0 | 1 | 0.000 | 1.000 | `0.900` (unchanged) |
| 12 | 8 | 2 | 0 | 0.250 | 0.750 | `0.900 * 0.750 = 0.675` |
| 16 | 6 | 0 | 1 | 0.000 | 1.000 | `0.675` (unchanged) |
| 20 | 5 | 1 | 0 | 0.200 | 0.800 | `0.675 * 0.800 = 0.540` |
| 24 | 4 | 0 | 4 | 0.000 | 1.000 | `0.540` (cutoff) |

=== step === concept
## Seeing Risk Sets, Hazards, and S(t) Together

Every card beneath the slices now shows all four quantities you just built: `n`, `d`, `h(t)`, and cumulative `S(t)`, matching the previous table.

<img src="www/lesson-diagrams/Survival-Data-and-Censoring/risk-set-hazard-diagram.svg" alt="Risk-set diagram slicing the ten battery packs at failure months 5, 12, and 20, showing at-risk counts of 10, 8, and 5 with summary cards displaying n, d, h(t), and S(t) beneath each slice" class="lesson-diagram">

Read the cards left to right: as each failure or early exit leaves the timeline, `n` shrinks, while `S(t)` steps down only at failure months (`5`, `12`, and `20`) and stays flat in between.

=== step === concept
## Reading S(24) and Comparing Naive Medians

::prose-only numeric interpretation comparing S(24) with naive medians from the previous table

From the last row of the previous table, `S(24) = 0.540`. An estimated 54% of packs last *past* month 24, and because `54% > 50%` (where half of packs have failed), the estimated median lifetime is above 24 months (not reached by month 24).

By contrast, both naive shortcuts on these same 10 packs understate that median:

- **Drop censored rows:** keeps only the 4 failed times `(5, 12, 12, 20)`, giving a median of `12` months.
- **Treat censoring as failure:** keeps all 10 observed times `(5, 8, 12, 12, 16, 20, 24, 24, 24, 24)`, giving a median of `18` months.

=== step === quiz
## Order the Survival Table Steps

Put the steps for turning `(time, status)` pairs into a survival table in the right order.

::reorder {"gate":true, "prompt":"Drag the four steps from first to last.", "ok":"You have the entire algorithm. Notice how it stays pure arithmetic and conditional probability at every event month.", "no":"Start by listing the months where failures happened, then count who is at risk before computing h(t) and updating S(t)."}
- Sort the unique months where at least one failure occurred (status = 1).
- For each failure month t, count how many units are still at risk (time at least t).
- Compute the discrete hazard h(t) = events / at_risk.
- Multiply the running survival probability S by (1 - h(t)).
::hint You cannot calculate h(t) until you know the at-risk count at each sorted failure month, and S(t) updates last.

=== step === concept
## Computing the Full Table in Base R

With a plain `for` loop, you can turn any `(time, status)` data frame into a clean survival table in base R. Watch `S_val` update only at failure months (`event_times`), starting from `1`. Inside the loop, `rbind()` appends each month's row to `rows`, and `row.names = FALSE` hides row numbers when printing.

```r
# Build the step-by-step survival table for the 10-pack cohort
packs <- data.frame(id = paste0("P", 1:10),
  time   = c(5, 8, 12, 12, 16, 20, 24, 24, 24, 24),
  status = c(1, 0,  1,  1,  0,  1,  0,  0,  0,  0))
event_times <- sort(unique(packs$time[packs$status == 1]))
S_val <- 1
rows <- data.frame()
for (tj in event_times) {
  n_risk <- sum(packs$time >= tj)
  d_ev   <- sum(packs$time == tj & packs$status == 1)
  h_j    <- d_ev / n_risk
  S_val  <- S_val * (1 - h_j)
  rows   <- rbind(rows, data.frame(time = tj, at_risk = n_risk,
    events = d_ev, hazard = round(h_j, 3), survival = round(S_val, 3)))
}
print(rows, row.names = FALSE)
#>  time at_risk events hazard survival
#>     5      10      1   0.10    0.900
#>    12       8      2   0.25    0.675
#>    20       5      1   0.20    0.540
```

The printed `survival` values read `0.900` at month 5, `0.675` at month 12, and `0.540` at month 20, matching the hand table. There are no rows for months 8, 16, or 24 because no failure occurred there; those censored packs stayed in `at_risk` up to the moment they left, and stepped out cleanly afterward.

=== step === quiz
## Match Each Symbol to Its Meaning

Pair each survival notation with its plain-English meaning.

::match {"gate":true, "prompt":"Match each term on the left to what it represents.", "pairs":[["status = 0","Right-censored (no failure observed)"],["24+","Still working past month 24"],["h(t) = d / n","Share of at-risk units failing at month t"],["S(t)","Probability of lasting past month t"]], "ok":"All four matched cleanly. You can now read both Surv() output and risk-set tables fluently.", "no":"Remember: status = 0 and the + suffix mark censoring, h(t) is the per-month failure fraction, and S(t) is cumulative survival past t."}
::hint Separate censoring notation (0 and +) from the two probabilities (one at month t, one cumulative past t).

=== step === tryit
## Complete the Risk-Set and Survival Loop

A second depot tracked 6 battery packs in `depot2`. Fill in the two `____` blanks so `n_risk` counts every pack still active entering month `tj`, and `S_val` updates the running survival probability.

```r
# Compute at-risk count and survival probability at each failure month
depot2 <- data.frame(
  time   = c(4, 6, 10, 14, 18, 24),
  status = c(1, 0,  1,  1,  0,  0)
)
event_times <- sort(unique(depot2$time[depot2$status == 1]))
S_val <- 1
for (tj in event_times) {
  n_risk <- sum(____)
  d_ev   <- sum(depot2$time == tj & depot2$status == 1)
  h_j    <- d_ev / n_risk
  S_val  <- S_val * (____)
  cat("t =", tj, "at_risk =", n_risk, "h =", round(h_j, 3), "S =", round(S_val, 3), "\n")
}
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> |->>?[ \\t]*(?:depot2|event_times|S_val|n_risk|d_ev|h_j)\\b|(?:^|[\\n;])[ \\t]*depot2[ \\t]*\\$[a-zA-Z0-9._]+(?:[ \\t]*\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<<?-|=(?!=))|(?:^|[\\n;])[ \\t]*(?:depot2|event_times|S_val|n_risk|d_ev|h_j)(?:[ \\t]*(?:\\x5B\\x5B[^\\x5D\\n]*\\x5D\\x5D|\\x5B[^\\x5D\\n]*\\x5D))+[ \\t]*(?:<<?-|=(?!=))|#[^#\\n]*;[ \\t]*(?:depot2|event_times|S_val|n_risk|d_ev|h_j)[ \\t]*(?:<<?-|=(?!=))))(?![\\s\\S]*(?:^|[\\n;])[ \\t]*(depot2|event_times)[ \\t]*(?:<<?-|=(?!=))[\\s\\S]*(?:^|[\\n;])[ \\t]*\\1[ \\t]*(?:<<?-|=(?!=)))(?![\\s\\S]*(?:^|[\\n;])[ \\t]*S_val[ \\t]*(?:<<?-|=(?!=))[\\s\\S]*(?:^|[\\n;])[ \\t]*S_val[ \\t]*(?:<<?-|=(?!=))[\\s\\S]*(?:^|[\\n;])[ \\t]*S_val[ \\t]*(?:<<?-|=(?!=)))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*depot2[ \\t]*(?:<<?-|=(?!=))[ \\t]*data\\.frame[ \\t]*[(][ \\t\\r\\n]*time[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*4[ \\t]*,[ \\t]*6[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*14[ \\t]*,[ \\t]*18[ \\t]*,[ \\t]*24[ \\t]*[)][ \\t]*,[ \\t\\r\\n]*status[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*1[ \\t]*,[ \\t]*0[ \\t]*,[ \\t]*0[ \\t]*[)][ \\t\\r\\n]*[)][ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*event_times[ \\t]*(?:<<?-|=(?!=))[ \\t]*sort[ \\t]*[(][ \\t]*unique[ \\t]*[(][ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*depot2(?:\\$status|\\x5B\\x5B[\"\\x27]status[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]status[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:\\.0+)?[ \\t]*\\x5D[ \\t]*[)][ \\t]*[)][ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*S_val[ \\t]*(?:<<?-|=(?!=))[ \\t]*1(?:\\.0+)?[ \\t]*(?=;|#|}|$|\\n)[\\s\\S]*(?:^|[\\n;])[ \\t]*for[ \\t]*[(][ \\t]*tj[ \\t]*in[ \\t]*event_times[ \\t]*[)][ \\t\\r\\n]*(?=\\{)(?![^}]*(?:[\\n;{])[ \\t]*(n_risk|d_ev|h_j|S_val)[ \\t]*(?:<<?-|=(?!=))[^}]*(?:[\\n;{])[ \\t]*\\2[ \\t]*(?:<<?-|=(?!=)))(?=[^}]*(?:[\\n;{])[ \\t]*n_risk[ \\t]*(?:<<?-|=(?!=))[ \\t]*sum[ \\t]*[(][ \\t]*(?:(?:depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*>=[ \\t]*tj|tj[ \\t]*<=[ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D))|[(][ \\t]*(?:depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*>=[ \\t]*tj|tj[ \\t]*<=[ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D))[ \\t]*[)]|[(][(][ \\t]*(?:depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*>=[ \\t]*tj|tj[ \\t]*<=[ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D))[ \\t]*[)][)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*(?=;|#|}|$|\\n)[^}]*(?:[\\n;{])[ \\t]*h_j[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n)[^}]*(?:[\\n;{])[ \\t]*S_val[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:S_val[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:h_j|d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*[)]|[(][(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:h_j|d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*[)][)])|(?:[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:h_j|d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*[)]|[(][(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:h_j|d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*[)][)])[ \\t]*\\*[ \\t]*S_val)[ \\t]*(?=;|#|}|$|\\n))(?=[^}]*(?:[\\n;{])[ \\t]*d_ev[ \\t]*(?:<<?-|=(?!=))[ \\t]*sum[ \\t]*[(][ \\t]*(?:(?:depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*tj[ \\t]*&[ \\t]*depot2(?:\\$status|\\x5B\\x5B[\"\\x27]status[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]status[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:\\.0+)?|depot2(?:\\$status|\\x5B\\x5B[\"\\x27]status[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]status[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:\\.0+)?[ \\t]*&[ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*tj)|[(][ \\t]*(?:depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*tj[ \\t]*&[ \\t]*depot2(?:\\$status|\\x5B\\x5B[\"\\x27]status[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]status[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:\\.0+)?|depot2(?:\\$status|\\x5B\\x5B[\"\\x27]status[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]status[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:\\.0+)?[ \\t]*&[ \\t]*depot2(?:\\$time|\\x5B\\x5B[\"\\x27]time[\"\\x27]\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"\\x27]time[\"\\x27][ \\t]*\\x5D)[ \\t]*==[ \\t]*tj)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*(?=;|#|}|$|\\n)[^}]*(?:[\\n;{])[ \\t]*h_j[ \\t]*(?:<<?-|=(?!=))[ \\t]*(?:d_ev[ \\t]*\\/[ \\t]*n_risk|[(][ \\t]*d_ev[ \\t]*\\/[ \\t]*n_risk[ \\t]*[)])[ \\t]*(?=;|#|}|$|\\n))\\{[^}]*\\}(?![\\s\\S]*(?:^|[\\n;])[ \\t]*(?:depot2|event_times|S_val|n_risk|d_ev|h_j)[ \\t]*(?:<<?-|=(?!=))))[\\s\\S]*$", "gate":true, "ok":"Well done. Survival drops from 0.833 at month 4 to 0.625 at month 10 and 0.417 at month 14 because every censored pack stays in the denominator until it exits.", "no":"Check whether depot2$time is at least tj inside sum() for the at-risk count, and multiply S_val by 1 - h_j to keep the surviving share."}
::hint Remember the tie rule: include packs present at month tj by testing equality too, not a strict greater-than comparison.
::hint The second blank is the fraction that avoids failure at month tj: 1 - h_j.
::solution
```r
# Compute at-risk count and survival probability at each failure month
depot2 <- data.frame(
  time   = c(4, 6, 10, 14, 18, 24),
  status = c(1, 0,  1,  1,  0,  0)
)
event_times <- sort(unique(depot2$time[depot2$status == 1]))
S_val <- 1
for (tj in event_times) {
  n_risk <- sum(depot2$time >= tj)
  d_ev   <- sum(depot2$time == tj & depot2$status == 1)
  h_j    <- d_ev / n_risk
  S_val  <- S_val * (1 - h_j)
  cat("t =", tj, "at_risk =", n_risk, "h =", round(h_j, 3), "S =", round(S_val, 3), "\n")
}
#> t = 4 at_risk = 6 h = 0.167 S = 0.833 
#> t = 10 at_risk = 4 h = 0.25 S = 0.625 
#> t = 14 at_risk = 3 h = 0.333 S = 0.417 
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [CRAN survival package reference page](https://cran.r-project.org/package=survival) - official documentation and source metadata for `Surv()` and core survival tools in R.
- [The survival package vignette (Therneau)](https://cran.r-project.org/web/packages/survival/vignettes/survival.pdf) - overview of right-censored data representation, conventions, and tied-time handling.
- [Survival Analysis in R Tutorial (Emily Zabor)](https://www.emilyzabor.com/survival-analysis-in-r.html) - applied introduction to censoring, time-to-event data structures, and R workflows.
- [An Introduction to Statistical Learning (2nd ed., Chapter 11)](https://www.statlearning.com/) - accessible textbook introduction to survival data, censoring, and survival probabilities.

=== step === complete
## Lesson Complete

You saw why dropping censored units or treating censoring dates as failure dates both pull estimated lifetimes sharply downward, and why non-informative censoring keeps follow-up honest. You also encoded `(time, status)` pairs with `survival::Surv()` and built risk sets, discrete hazards `h(t)`, and cumulative survival probabilities `S(t)` directly in base R.

Next, you will turn this exact step-by-step table into automated survival curves and test whether two groups genuinely differ in Kaplan-Meier and the Log-Rank Test.
