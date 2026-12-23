---
title: "Causal Inference from Data Lesson 5: Difference-in-Differences and Parallel Trends"
description: "Estimate causal effects by subtracting a comparison group's trend from a treated group's change, verify the result with an interaction regression in R, and diagnose when parallel trends fail."
post_type: LESSON
curriculum_id: "4.130.5"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "5"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Matching-and-What-It-Throws-Away"
course_next: "Instrumental-Variables-When-You-Cannot-Randomize"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "12"
catalog_blurb: "Separate real policy effects from shared trends using group changes over time."
---

=== step === cover
## Difference-in-Differences and Parallel Trends

<img src="www/lesson-scenes/Difference-in-Differences-and-Its-One-Assumption.svg" alt="Flat vector illustration of a city bus on a painted green dedicated lane beside a tilted clipboard showing parallel and diverging lines, a bus-stop sign, and a small stopwatch" class="lesson-scene-img">

You are a transit analyst advising a city bus authority on whether to spend millions painting dedicated bus lanes across 60 more corridors. Last quarter, the city ran a pilot on 20 weekday corridors while leaving 20 regular corridors unchanged as a comparison group. You recorded each corridor's average morning commute time in minutes both before the paint went down (2023 Q4) and after (2024 Q1).

You expected buses in their own lanes to shave minutes off the morning ride. Instead, when you compared bus-lane corridors against regular corridors after launch, the painted corridors averaged **4 minutes slower**. Even compared to themselves before the paint, they improved by only **1 minute**.

How can you tell whether the bus lanes actually helped, and what single assumption does that answer live or die on?

=== step === concept
## Start With Four Averages

Before writing any regression, look at the four group averages in minutes:

| Group | 2023 Q4 (Before) | 2024 Q1 (After) | Change (After minus Before) |
|---|---|---|---|
| Bus-lane corridors (20) | 34.0 min | 33.0 min | -1.0 min |
| Comparison corridors (20) | 26.0 min | 29.0 min | +3.0 min |

Two things happened at once. First, the city did not choose corridors by coin flip: it painted its slowest, most congested routes first, so treated corridors started **8.0 minutes slower** (34.0 vs. 26.0). Second, winter rain and citywide roadwork slowed regular comparison corridors by **+3.0 minutes** in 2024 Q1 (26.0 to 29.0).

Both simple comparisons mix the bus lanes with one of those distortions:

- **Post-only (after only):** `33.0 - 29.0 = +4.0 min`. That mixes the paint effect with an 8-minute baseline gap that existed before launch.
- **Before-after (treated only):** `33.0 - 34.0 = -1.0 min`. That hides the +3.0-minute citywide slowdown that pushed every route in the city upward.

=== step === quiz
## Check the Two Naive Comparisons

Match each calculation from the 2x2 table to what it actually measures.

::match {"gate":true, "prompt":"Match each number to the exact distortion or quantity it captures.", "pairs":[["Post-only gap (+4.0 min)","Mixes the lane effect with the 8-minute baseline gap"],["Before-after change (-1.0 min)","Mixes the lane effect with the 3-minute citywide slowdown"],["Comparison change (+3.0 min)","Measures the shared time shock with no bus lanes"]], "ok":"Every pair matches cleanly. Neither naive comparison isolates the lanes because each leaves one distortion behind.", "no":"Look at which group or quarter is missing in each subtraction. Post-only drops the baseline quarter; before-after drops the comparison group."}
::hint Ask what each comparison leaves unadjusted: starting congestion across routes, or winter weather across quarters.

=== step === concept
## Borrow the Untreated Trend

To recover what the treated corridors would have done without bus lanes, borrow the comparison group's before-to-after change (`+3.0 min`). Adding `+3.0` to the treated starting mean of `34.0` gives a **counterfactual** of `37.0 min`: our estimate of where those routes would have landed with no paint.

<img src="www/lesson-diagrams/Difference-in-Differences-and-Its-One-Assumption/did-2x2-geometry.svg" alt="Exact 2x2 difference-in-differences diagram plotting comparison corridors rising from 26 to 29 minutes, treated corridors falling from 34 to 33 minutes, and a dashed parallel counterfactual rising from 34 to 37 minutes to reveal a -4.0 minute effect" class="lesson-diagram">

Comparing the observed post-period average (`33.0`) to that counterfactual (`37.0`) gives **-4.0 minutes**. That double subtraction is called **difference-in-differences (DiD)**, and you can read it either way:

- **Difference of time changes:** `(-1.0) - (+3.0) = -4.0 min`. Each group's after-minus-before change cancels its fixed starting level, and subtracting the two changes cancels the shared citywide shock.
- **Difference of group gaps:** `(33.0 - 29.0) - (34.0 - 26.0) = 4.0 - 8.0 = -4.0 min`. The post-launch gap (`33.0 - 29.0`) cancels any shared citywide shock hitting both groups equally, and subtracting the starting gap (`34.0 - 26.0`) cancels the fixed `8.0`-minute baseline difference.

=== step === quiz
## Estimate the Counterfactual

Suppose a bike-priority trial tracks a different set of streets. Treated streets averaged **20 minutes** before and **18 minutes** after. Over the same two quarters, comparison streets rose from **15 to 17 minutes**.

Slide to the commute time (in minutes) you would expect on the treated streets after launch if no bike lanes had been built.

::slider-guess {"gate":true, "min":14, "max":26, "step":0.5, "start":18, "answer":22, "tol":0.5, "label":"Counterfactual treated mean (minutes):", "unit":" min", "ok":"Spot on. Comparison streets slowed by +2 minutes (15 to 17), so treated streets would have risen from 20 to 22 minutes without the project. The actual 18-minute average implies a -4 minute effect.", "no":"First find how much the comparison streets changed (17 minus 15), then add that exact change to the treated starting average of 20."}
::hint Subtract 15 from 17 to get the shared trend, then shift the treated starting value (20) by that amount.

=== step === concept
## How a Panel Dataset Stores Corridors

To double-check the hand calculation in R and measure its uncertainty with `lm()`, you need the underlying corridor-by-quarter rows rather than four summary averages. Real **panel** datasets track the same units over time, storing one row per corridor per quarter. Two `0/1` indicator columns mark group and time:

- `treated`: `0` for comparison corridors, `1` for bus-lane corridors.
- `post`: `0` for before launch (`2023 Q4`), `1` for after launch (`2024 Q1`).

Corridors `1` to `20` are comparison routes and `21` to `40` are treated routes. These two sample corridors happen to be faster than their group averages (`26.0` and `34.0` before launch), yet each still shifts by `+3.0` (`22.2` to `25.2`) and `-1.0` (`29.25` to `28.25`):

| `corridor` | `treated` | `post` | `minutes` |
|---:|---:|---:|---:|
| 1 | 0 | 0 | 22.2 |
| 21 | 1 | 0 | 29.25 |
| 1 | 0 | 1 | 25.2 |
| 21 | 1 | 1 | 28.25 |

Next, build all 40 corridors across both quarters (`80` rows) in R so we can check the averages and fit the regression.

=== step === concept
## Build the 80-Row Corridor Table

The block below creates a synthetic reconstruction matching the city's four averages (`26`, `34`, `29`, `33`). The vectors `c_base` (20 offsets from `-3.8` to `+3.8`) and `t_base` (20 offsets from `-4.75` to `+4.75`) give each corridor its fixed minutes faster or slower than its group mean, averaging to `0` and repeating across both quarters.

Adding `26 + c_base` adds `26` to every offset in `c_base`. Setting `post = rep(0:1, each = 40)` stacks 40 pre-launch rows (20 comparison, then 20 treated) above 40 post-launch rows so the rows align with `minutes`.

```r
# Build the 80-row corridor table (20 comparison, 20 treated, 2 quarters)
c_base <- seq(-3.8, 3.8, by = 0.4)
t_base <- seq(-4.75, 4.75, by = 0.5)
bus_did <- data.frame(
  corridor = rep(1:40, 2),
  treated  = rep(c(rep(0, 20), rep(1, 20)), 2),
  post     = rep(0:1, each = 40),
  minutes  = c(26 + c_base, 34 + t_base, 29 + c_base, 33 + t_base)
)
dim(bus_did)
#> [1] 80  4
head(bus_did, 4)
#>   corridor treated post minutes
#> 1        1       0    0    22.2
#> 2        2       0    0    22.6
#> 3        3       0    0    23.0
#> 4        4       0    0    23.4
```

`dim(bus_did)` confirms 80 corridor-quarter rows and 4 columns, and the first four rows show comparison corridors (`treated = 0`) before launch (`post = 0`).

=== step === quiz
## Check: Reading the 80-Row Panel Table

Why does `bus_did` contain **80 rows** when the city only tracked **40 bus corridors**?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Each of the 40 corridors appears twice: once in 2023 Q4 (post = 0) and once in 2024 Q1 (post = 1), keeping its own starting offset across both quarters.", "no":"Think about how many quarters each corridor is measured in. Each of the 40 corridors gets one row before launch (post = 0) and one row after launch (post = 1)."}
- Because each corridor was split into two separate routes after launch.
- Because each of the 40 corridors has one row before launch (`post = 0`) and one row after launch (`post = 1`).
- Because `treated` and `post` each add 20 extra summary rows to the dataset.
::hint Multiply 40 corridors by the number of time periods (`post = 0` and `post = 1`).

=== step === concept
## Verify the Double Difference With tapply()

Now aggregate those 80 rows into the 2x2 table of averages. `tapply()` groups `bus_did$minutes` by every `(treated, post)` pair and computes each group mean, letting you verify the `-4` double difference directly.

```r
# --- Build the 80-row corridor table (same as above) ---
c_base <- seq(-3.8, 3.8, by = 0.4)
t_base <- seq(-4.75, 4.75, by = 0.5)
bus_did <- data.frame(
  corridor = rep(1:40, 2),
  treated  = rep(c(rep(0, 20), rep(1, 20)), 2),
  post     = rep(0:1, each = 40),
  minutes  = c(26 + c_base, 34 + t_base, 29 + c_base, 33 + t_base)
)

# --- Compute the 4 cell means and double difference ---
means <- tapply(bus_did$minutes, list(bus_did$treated, bus_did$post), mean)
print(means)
#>    0  1
#> 0 26 29
#> 1 34 33
did_hand <- (means["1", "1"] - means["1", "0"]) - (means["0", "1"] - means["0", "0"])
print(did_hand)
#> [1] -4
```

In `means`, rows are `treated` (`0` and `1`) and columns are `post` (`0` and `1`). Subtracting the comparison change (`29 - 26 = 3`) from the treated change (`33 - 34 = -1`) returns `-4`.

The quotes in `means["1", "1"]` look up the row and column labeled `"1"` (treated, after launch). Unquoted `means[1, 1]` would grab row 1, column 1 (comparison, before launch) instead; treated after launch sits at numeric position `means[2, 2]`.

=== step === concept
## Map the Regression to the 2x2 Table

Fitting an interaction model with `lm(minutes ~ treated * post, data = bus_did)` performs that exact 4-cell subtraction and reports uncertainty alongside it. In R, the `*` expands to both main effects (`treated` and `post`) plus their interaction (`treated:post`), so each of the four coefficients maps directly to one piece of the 2x2 table:

| Coefficient | Estimate | Plain-English Meaning |
|---|---|---|
| `(Intercept)` | `26.0` | Comparison average before (`treated = 0, post = 0`) |
| `treated` | `+8.0` | Baseline gap before launch (`34.0 - 26.0`) |
| `post` | `+3.0` | Shared citywide shift on comparison routes (`29.0 - 26.0`) |
| `treated:post` | `-4.0` | DiD estimate: extra change on treated routes (when `treated = 1` and `post = 1`, all four terms sum to `26.0 + 8.0 + 3.0 - 4.0 = 33.0`) |

Next, run this regression on the 80 corridor-quarter rows and read off the estimates alongside their standard errors and p-values.

=== step === concept
## Run the DiD Regression in R

Fit `lm(minutes ~ treated * post, data = bus_did)` on the same 80 corridor-quarter rows to verify the `-4` estimate and inspect its uncertainty:

```r
# --- Build the 80-row corridor table (same as above) ---
# Each corridor keeps the same starting offset in both quarters
c_base <- seq(-3.8, 3.8, by = 0.4)
t_base <- seq(-4.75, 4.75, by = 0.5)
bus_did <- data.frame(
  corridor = rep(1:40, 2),
  treated  = rep(c(rep(0, 20), rep(1, 20)), 2),
  post     = rep(0:1, each = 40),
  minutes  = c(26 + c_base, 34 + t_base, 29 + c_base, 33 + t_base)
)

# --- Fit the DiD regression ---
fit_did <- lm(minutes ~ treated * post, data = bus_did)
print(round(summary(fit_did)$coefficients, 3))
#>              Estimate Std. Error t value Pr(>|t|)
#> (Intercept)        26      0.599  43.409    0.000
#> treated             8      0.847   9.445    0.000
#> post                3      0.847   3.542    0.001
#> treated:post       -4      1.198  -3.339    0.001
```

The interaction term `treated:post = -4` (`SE = 1.198`, `t = -3.339`, `p = 0.001`) matches the hand calculation: painted bus lanes cut average morning commute time by 4.0 minutes relative to the comparison trend, with strong evidence against a zero effect under this model.

- **Rounding note:** `Pr(>|t|)` displays `0.000` for values below `0.0005` because `round(..., 3)` keeps three decimals.
- **Repeated-corridor caveat:** Because the same corridor appears in both quarters with its shared starting offset, its two errors (differences from the group average) move together across time, so real policy studies cluster standard errors by corridor while keeping the `-4` point estimate unchanged.

=== step === quiz
## Predict the Regression Output

Suppose every treated corridor had been **2 minutes slower** in both quarters (`36` before and `35` after), while comparison corridors stayed at `26` before and `29` after (originally `treated = 8` and `treated:post = -4`).

What happens to the `treated` and `treated:post` coefficients? In the line below, `coef()` pulls the four estimated coefficients out of the same `lm()` call applied to the shifted `bus_did` dataset.

::predict {"correct":2, "gate":true, "code":"coef(lm(minutes ~ treated * post, data = bus_did))", "ok":"Exactly right. The treated coefficient absorbs the extra 2-minute baseline gap (rising from 8 to 10), while treated:post stays -4 because the treated change is still 35 minus 36 = -1.", "no":"Recompute both numbers: the new pre-period gap is 36 minus 26, and the new treated change is 35 minus 36. Only the starting level moved."}
- treated becomes 10 and treated:post becomes -6
- treated becomes 10 and treated:post stays -4
- treated stays 8 and treated:post becomes -2
::hint A constant shift added to both quarters of the treated group cancels out when you subtract after minus before.

=== step === tryit
## Try It: Signal-Priority Trial

Now run the interaction regression on a separate evening signal-priority trial (`express_did`, 20 corridors measured before and after). Comparison corridors rose from `22` to `24` minutes (`+2`), while treated corridors fell from `30` to `27` minutes (`-3`), so the DiD estimate should be `(-3) - (+2) = -5`.

Fill in the two `____` blanks to fit the interaction model with `lm()` and pull the interaction coefficient into `did_est`.

```r
# Build 20 corridors (10 treated, 10 comparison) for an evening signal-priority trial
# Symmetric route offsets
off10 <- c(-2.5, -1.8, -1.1, -0.6, -0.2, 0.2, 0.6, 1.1, 1.8, 2.5)
express_did <- data.frame(
  corridor = rep(1:20, times = 2),
  treated  = rep(c(rep(0, 10), rep(1, 10)), times = 2),
  post     = rep(c(0, 1), each = 20),
  minutes  = c(22 + off10, 30 + off10, 24 + off10, 27 + off10)
)

# Fit the interaction model and extract the DiD coefficient
fit_sig <- lm(____, data = express_did)
did_est <- coef(fit_sig)["____"]
did_est
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sig[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_sig[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*did_est[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*did_est[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*did_est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_sig\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_sig[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sig[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t\\n]*(?:(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:treated[ \\t]*[*][ \\t]*post|treated[ \\t]*[+][ \\t]*(?:post[ \\t]*[+][ \\t]*(?:treated:post|post:treated)|(?:treated:post|post:treated)[ \\t]*[+][ \\t]*post))[ \\t]*,[ \\t\\n]*(?:data[ \\t]*=[ \\t]*)?express_did|data[ \\t]*=[ \\t]*express_did[ \\t]*,[ \\t\\n]*(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:treated[ \\t]*[*][ \\t]*post|treated[ \\t]*[+][ \\t]*(?:post[ \\t]*[+][ \\t]*(?:treated:post|post:treated)|(?:treated:post|post:treated)[ \\t]*[+][ \\t]*post)))[ \\t\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*did_est[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B[ \\t]*['\"]treated:post['\"][ \\t]*\\x5D|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B\\x5B[ \\t]*['\"]treated:post['\"][ \\t]*\\x5D\\x5D)[ \\t]*[)]|(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B[ \\t]*['\"]treated:post['\"][ \\t]*\\x5D|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B\\x5B[ \\t]*['\"]treated:post['\"][ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sig[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t\\n]*(?:(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:post[ \\t]*[*][ \\t]*treated|post[ \\t]*[+][ \\t]*(?:treated[ \\t]*[+][ \\t]*(?:treated:post|post:treated)|(?:treated:post|post:treated)[ \\t]*[+][ \\t]*treated))[ \\t]*,[ \\t\\n]*(?:data[ \\t]*=[ \\t]*)?express_did|data[ \\t]*=[ \\t]*express_did[ \\t]*,[ \\t\\n]*(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:post[ \\t]*[*][ \\t]*treated|post[ \\t]*[+][ \\t]*(?:treated[ \\t]*[+][ \\t]*(?:treated:post|post:treated)|(?:treated:post|post:treated)[ \\t]*[+][ \\t]*treated)))[ \\t\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*did_est[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B[ \\t]*['\"]post:treated['\"][ \\t]*\\x5D|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B\\x5B[ \\t]*['\"]post:treated['\"][ \\t]*\\x5D\\x5D)[ \\t]*[)]|(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B[ \\t]*['\"]post:treated['\"][ \\t]*\\x5D|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit_sig[ \\t]*[)]|fit_sig\\$coefficients)[ \\t]*\\x5B\\x5B[ \\t]*['\"]post:treated['\"][ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work. The treated-by-post interaction coefficient matches the hand calculation: (-3) - (+2) = -5 minutes per evening commute.", "no":"Use the treated-by-post interaction formula with data = express_did, then extract the matching interaction term name (treated:post) from coef(fit_sig)."}
::hint In R, putting a multiplication sign between treated and post expands automatically to both main effects plus the interaction term.
::hint When treated appears first in the formula, R names the interaction coefficient "treated:post".
::solution
```r
# Build 20 corridors (10 treated, 10 comparison) for an evening signal-priority trial
# Symmetric route offsets
off10 <- c(-2.5, -1.8, -1.1, -0.6, -0.2, 0.2, 0.6, 1.1, 1.8, 2.5)
express_did <- data.frame(
  corridor = rep(1:20, times = 2),
  treated  = rep(c(rep(0, 10), rep(1, 10)), times = 2),
  post     = rep(c(0, 1), each = 20),
  minutes  = c(22 + off10, 30 + off10, 24 + off10, 27 + off10)
)
fit_sig <- lm(minutes ~ treated * post, data = express_did)
did_est <- coef(fit_sig)["treated:post"]
print(did_est)
#> treated:post 
#>           -5
```

=== step === concept
## The One Assumption Doing All the Work

::prose-only introduces the core parallel trends definition and explains why it is untestable before showing multi-quarter diagnostics

Now that you can compute DiD both by hand and with `lm()`, return to the morning bus-lane pilot (`-4.0` minutes) and ask when you can trust that number.

The `-4.0` minute estimate rests on one claim called **parallel trends**: *if the city had not painted the bus lanes, treated and comparison corridors would have changed by the same average amount from 2023 Q4 to 2024 Q1.*

Notice what parallel trends does **not** demand. The two groups do not need equal starting commute times (`34.0` vs. `26.0` is fine). Commute times do not need to stay flat over time (a `+3.0` citywide winter slowdown is fine).

What makes this assumption demanding is that it is **untestable**. We never see the treated corridors without bus lanes in 2024 Q1; that `37.0` counterfactual point does not exist in our data. Any diagnostic using past quarters can only give indirect evidence, never proof.

=== step === quiz
## Fill in What Parallel Trends Assumes

Complete the statement of the parallel trends assumption.

::fill-blank {"gate":true, "prompt":"Parallel trends does not require equal ___ levels; it requires the same average ___ in the absence of treatment.", "blanks":["baseline","trend"], "bank":["baseline","trend","sample size","variance","post-period mean"], "ok":"Right. DiD subtracts out fixed starting differences, so it needs equal average movement over time without the policy, not identical starting levels.", "no":"Think about what the dashed counterfactual line copied from the comparison group: the height, or the slope over time?"}
::hint Treated corridors started 8 minutes slower than comparison corridors, yet DiD handled that gap effortlessly.

=== step === concept
## Check Pre-Trends Over Multiple Quarters

With only one pre-policy quarter (`2023 Q4`), you cannot tell whether the two groups were already moving together or drifting apart. Pull several earlier quarters (`2023 Q1` through `2023 Q4`) and plot both lines on the same scale.

<img src="www/lesson-diagrams/Difference-in-Differences-and-Its-One-Assumption/parallel-vs-diverging.svg" alt="Two-panel time-series diagram contrasting City A where pre-policy gaps hover near 8 minutes from 2023 Q1 to Q4 against City B where identical Q4 to 2024 Q1 endpoints hide a pre-policy gap already shrinking from 14 to 12 to 10 to 8 minutes" class="lesson-diagram">

In **City A (Panel A)**, our steady pilot holds a flat gap near `8.0` minutes all year.

In **City B (Panel B)**, the `2023 Q4` and `2024 Q1` averages match City A identically (`34` to `33` treated; `26` to `29` comparison), so a 2x2 DiD still prints `-4.0` even though City B's pre-policy gap was already shrinking (`14, 12, 10, 8`).

=== step === concept
## How a Drifting Pre-Trend Biases DiD

Follow City B's pre-policy drift one quarter forward into `2024 Q1` to see how badly a 2x2 DiD overstates the bus-lane benefit:

- **Continue the gap one quarter:** `14, 12, 10, 8` shrinks by `2.0` again to a projected `6.0`-minute gap. With comparison routes at `29.0`, treated routes would land at `29.0 + 6.0 = 35.0` without paint.
- **Same check via route changes:** Comparison routes rose `+3.0`, while treated routes were already catching up by `-2.0` per quarter. Together that is `+3.0 - 2.0 = +1.0`, lifting `34.0` to **35.0**.
- **Implied effect vs. 2x2 DiD:** Comparing observed `33.0` to `35.0` gives an implied effect of **-2.0**, half the `-4.0` estimate from a 2x2 DiD that assumed a `37.0` counterfactual (`29.0 + 8.0`).

=== step === quiz
## Check: What a Shrinking Pre-Trend Does to DiD

In City B, the treated-minus-comparison gap was already dropping by `2.0` minutes per quarter before launch (`14, 12, 10, 8`). Why does a 2x2 DiD (`-4.0`) mislead leadership there?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Because treated corridors were already catching up by 2.0 minutes per quarter without bus lanes, the 2x2 DiD credits that pre-existing drift to the painted lanes.", "no":"Compare the 2x2 DiD counterfactual (37.0, assuming parallel trends) against the trend-adjusted counterfactual (35.0, continuing the 2-minute quarterly catch-up)."}
- It credits City B's pre-existing `2.0`-minute catch-up to the bus lanes, overstating the benefit as `-4.0` instead of `-2.0`.
- It proves City B's comparison corridors slowed down by `6.0` minutes instead of `3.0`.
- It has no effect because DiD automatically removes changing trends over time.
::hint Remember what 2x2 DiD cancels (fixed starting levels and shared shocks) versus what it cannot cancel (different group trends).

=== step === widget
## Inspect the Quarterly Gap

One fast way to spot a drifting pre-trend is to plot **treated minus comparison** each quarter for **Panel A (City A)**. If parallel trends looks plausible, the gap forms a flat shelf before the paint goes down.

A sharp drop right after launch then points to a real commute reduction rather than a pre-existing drift (assuming nothing else changed on only one group at launch).

Toggle between `line` (shows whether the line stays flat or tilts across the four pre-policy quarters) and `bar` (compares quarter-by-quarter gap heights directly), then press Run to render the chart with R. Look for the flat shelf near `8.0` across `2023 Q1` to `2023 Q4` dropping sharply to `4.0` in `2024 Q1`.

::widget chart-plotter {"data":[{"x":"2023 Q1","y":8.1},{"x":"2023 Q2","y":7.9},{"x":"2023 Q3","y":8.1},{"x":"2023 Q4","y":8.0},{"x":"2024 Q1","y":4.0}],"geoms":["line","bar"],"x":"quarter","y":"gap_min","code":{"line":"ggplot(df, aes(quarter, gap_min, group = 1)) + geom_line() + geom_point(size = 3) + ylim(0, 10)","bar":"ggplot(df, aes(quarter, gap_min)) + geom_col(fill = \"#1f7a55\") + ylim(0, 10)"}}

=== step === concept
## Test the Pre-Trend Slope in R

Visual inspection comes first, and a quick slope check backs it up numerically. Filter strictly to the **pre-policy quarters** (`post == 0`) so the post-policy drop never contaminates the pre-trend slope, then regress `gap` on the quarter index `q`.

```r
# Compare pre-policy gap slopes (q = 1 to 4, excluding post quarter q = 5)
panel_a <- data.frame(
  q    = 1:5,
  post = c(0, 0, 0, 0, 1),
  gap  = c(8.1, 7.9, 8.1, 8.0, 4.0)
)
panel_b <- data.frame(
  q    = 1:5,
  post = c(0, 0, 0, 0, 1),
  gap  = c(14.0, 12.0, 10.0, 8.0, 4.0)
)
pre_a <- subset(panel_a, post == 0)
pre_b <- subset(panel_b, post == 0)
print(round(c(
  city_a = unname(coef(lm(gap ~ q, data = pre_a))["q"]),
  city_b = unname(coef(lm(gap ~ q, data = pre_b))["q"])
), 2))
#> city_a city_b 
#>  -0.01  -2.00
```

City A's pre-period gap changes by `-0.01` minutes per quarter (essentially flat around `8.0`), while City B's gap drops by `-2.00` minutes per quarter *before* the paint exists, signaling that its 2x2 DiD estimate is badly biased. Calling `unname()` strips the `"q"` coefficient label so the output displays only `city_a` and `city_b`.

Treat a small slope as a cautious green light, not proof: with noisy data, a real pre-trend can look flat by chance, or give a p-value above `0.05` if you run a formal test on whether the slope differs from zero.

=== step === tryit
## Diagnose a Second Transit District

A neighboring transit district logged five quarterly treated-minus-comparison gaps in `dist_b`, where `q = 1` to `4` are before bus lanes (`post == 0`) and `q = 5` is after launch (`post == 1`).

Fill in the two `____` blanks to keep only the four pre-policy quarters in `pre_only`, then regress `gap` on `q` inside `lm()` to compute the pre-trend slope in `pre_slope`.

```r
# Keep only the four pre-policy quarters (post == 0) and fit the gap slope
dist_b <- data.frame(
  q    = 1:5,
  post = c(0, 0, 0, 0, 1),
  gap  = c(10.5, 9.5, 8.5, 7.5, 4.0)
)
pre_only <- subset(dist_b, ____)
pre_slope <- coef(lm(____, data = pre_only))["q"]
pre_slope
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pre_only[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pre_only[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pre_slope[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pre_slope[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pre_slope[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpre_only\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pre_only[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pre_only[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?subset[ \\t]*[(][ \\t]*dist_b[ \\t]*,[ \\t]*(?:subset[ \\t]*=[ \\t]*)?(?:(?:post[ \\t]*==[ \\t]*0|0[ \\t]*==[ \\t]*post|post[ \\t]*!=[ \\t]*1|1[ \\t]*!=[ \\t]*post|post[ \\t]*<[ \\t]*1|1[ \\t]*>[ \\t]*post|post[ \\t]*<=[ \\t]*0|0[ \\t]*>=[ \\t]*post|![ \\t]*post|q[ \\t]*<=[ \\t]*4|4[ \\t]*>=[ \\t]*q|q[ \\t]*<[ \\t]*5|5[ \\t]*>[ \\t]*q|q[ \\t]*!=[ \\t]*5|5[ \\t]*!=[ \\t]*q|q[ \\t]*%in%[ \\t]*1:4)|[(][ \\t]*(?:post[ \\t]*==[ \\t]*0|0[ \\t]*==[ \\t]*post|post[ \\t]*!=[ \\t]*1|1[ \\t]*!=[ \\t]*post|post[ \\t]*<[ \\t]*1|1[ \\t]*>[ \\t]*post|post[ \\t]*<=[ \\t]*0|0[ \\t]*>=[ \\t]*post|![ \\t]*post|q[ \\t]*<=[ \\t]*4|4[ \\t]*>=[ \\t]*q|q[ \\t]*<[ \\t]*5|5[ \\t]*>[ \\t]*q|q[ \\t]*!=[ \\t]*5|5[ \\t]*!=[ \\t]*q|q[ \\t]*%in%[ \\t]*1:4)[ \\t]*[)])[ \\t]*[)]|dist_b[ \\t]*\\x5B[ \\t]*(?:dist_b\\$post[ \\t]*==[ \\t]*0|dist_b\\$post[ \\t]*!=[ \\t]*1|dist_b\\$q[ \\t]*<=[ \\t]*4|dist_b\\$q[ \\t]*<[ \\t]*5|dist_b\\$q[ \\t]*!=[ \\t]*5)[ \\t]*,[ \\t]*\\x5D)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pre_slope[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?pre_only|data[ \\t]*=[ \\t]*pre_only[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B[ \\t]*['\"]q['\"][ \\t]*\\x5D|(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?pre_only|data[ \\t]*=[ \\t]*pre_only[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B\\x5B[ \\t]*['\"]q['\"][ \\t]*\\x5D\\x5D)[ \\t]*[)]|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?pre_only|data[ \\t]*=[ \\t]*pre_only[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B[ \\t]*['\"]q['\"][ \\t]*\\x5D|(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?pre_only|data[ \\t]*=[ \\t]*pre_only[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?gap[ \\t]*~[ \\t]*q)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B\\x5B[ \\t]*['\"]q['\"][ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. The gap was already falling by -1 minute every quarter before launch, so a naive 2x2 DiD from q = 4 to q = 5 overstates the bus-lane benefit.", "no":"Filter dist_b to post == 0 (or q <= 4) so the post-policy drop is excluded, then fit gap ~ q on pre_only."}
::hint Remember to drop quarter 5 using post == 0 inside subset().
::hint Inside lm(), put the outcome gap to the left of the tilde and quarter index q to the right.
::solution
```r
# Keep only the four pre-policy quarters (post == 0) and fit the gap slope
dist_b <- data.frame(
  q    = 1:5,
  post = c(0, 0, 0, 0, 1),
  gap  = c(10.5, 9.5, 8.5, 7.5, 4.0)
)
pre_only <- subset(dist_b, post == 0)
pre_slope <- coef(lm(gap ~ q, data = pre_only))["q"]
print(pre_slope)
#>  q 
#> -1
```

=== step === concept
## Flat Pre-Trends Are Not Enough

::prose-only contrasts flat historical gaps against simultaneous launch-period shocks with concrete transit examples

Checking pre-period slopes catches **diverging pre-trends**: situations where one group was already speeding up or slowing down relative to the other before the paint appeared. That alone prevents a surprising number of false claims.

Still, a flat pre-trend cannot save you if a major office tower opens exclusively along the treated corridors in 2024 Q1 (adding traffic right there), or a water-main detour hits only the comparison corridors that same quarter. Both groups tracked cleanly throughout 2023, yet their trends split right when the lanes opened because of a **simultaneous group-specific shock**.

Whenever you evaluate a DiD result, pair the pre-trend chart with a calendar check: ask what *else* changed in the post period on only one side of the comparison.

=== step === quiz
## Spot What Breaks DiD

Which of these situations would break a 2x2 DiD estimate for the bus-lane pilot, even after adjusting for baseline commute times? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both the launch-quarter office tower (a group-specific shock) and the ongoing signal upgrade (a diverging pre-trend) make the comparison group a bad counterfactual. Fixed starting gaps and citywide shocks cancel out.", "no":"Ask which events hit only one group's trend instead of shifting every corridor together or staying fixed across both quarters."}
- A new downtown office tower opens exclusively along the treated corridors in 2024 Q1.
- Treated corridors started 8 minutes slower than comparison corridors back in 2023 Q1.
- A separate signal-timing upgrade began speeding up only treated corridors every quarter throughout 2023.
- Citywide winter rain slowed all 40 corridors by 3 minutes in 2024 Q1.
::hint DiD automatically cancels constant level differences and shared citywide shocks; look for changes that bend one group's trajectory relative to the other.

=== step === quiz
## Put the DiD Workflow in Order

Arrange these four actions into the sequence a careful analyst follows before trusting a DiD estimate.

::reorder {"gate":true, "prompt":"Drag the four actions into order from validating the comparison group through computing and interpreting the estimate.", "ok":"Clean workflow. Inspect past trajectories and launch-period events before interpreting the double difference as causal.", "no":"Start by testing whether the comparison group is plausible before launch, then check what else happened at launch, then compute and interpret the estimate."}
- Plot and check pre-policy gaps across multiple quarters to look for diverging pre-trends.
- Check whether any other shock or policy hit only one group at the exact launch date.
- Subtract the comparison group's change from the treated group's change (or fit the interaction regression).
- Interpret the estimate as causal only under the parallel trends assumption.
::hint Diagnostics on the counterfactual come first; causal claims come last.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Scott Cunningham, Causal Inference: The Mixtape, Chapter 9: Difference-in-Differences](https://mixtape.scunning.com/09-difference_in_differences)
- [Nick Huntington-Klein, The Effect, Chapter 18: Difference-in-Differences](https://theeffectbook.net/ch-DifferenceinDifference.html)
- [David Card and Alan B. Krueger (1994), Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania, American Economic Review](https://davidcard.berkeley.edu/papers/njmin-aer.pdf)
- [Columbia University Mailman School of Public Health, Difference-in-Difference Estimation](https://www.publichealth.columbia.edu/research/population-health-methods/difference-difference-estimation)

=== step === complete
## Ready to Evaluate Policies Over Time

You can now turn a 2x2 table of group averages into a difference-in-differences estimate by hand and verify it as the interaction coefficient in `lm(minutes ~ treated * post)`. You also know how to check multi-quarter pre-trends in R and flag the two failures that break DiD: diverging pre-trends and simultaneous group-specific shocks.

When no untreated comparison group tracks your treated units on parallel paths, the next lesson introduces instrumental variables to recover a causal effect from an outside nudge.
