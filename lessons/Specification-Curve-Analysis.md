---
title: "Meta-Analysis and Defensible Reporting Lesson 10: Specification-Curve (Multiverse) Analysis"
description: "Build a defensible specification grid in base R, read a two-panel specification curve, and run a joint permutation test for the median effect and share significant."
catalog_blurb: "Map defensible analytic choices and test the curve jointly."
post_type: "LESSON"
curriculum_id: "4.160.10"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "10"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Reporting-Standards-and-the-Checklist-That-Helps.html"
course_next: ""
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover
## Specification-Curve (Multiverse) Analysis

<img src="www/lesson-scenes/Specification-Curve-Analysis.svg" alt="One ferry dock entrance splitting into a straight open emerald boarding lane and a curving amber lane slowed by bollards, both reaching the same ferry bow" class="lesson-scene-img">

At Alder Point Ferry, the terminal manager tested new color-coded boarding signs on half of the morning sailings to speed up loading. She handed the exact same sailing log to two analysts.

The first analyst skipped stormy crossings and timed the entire gate cycle, reporting that the new signs clearly sped up boarding. The second kept every crossing and timed only the main queue, reporting no clear effect at all.

Neither analyst tampered with the data or faked a test. Both made reasonable judgment calls that were never locked before opening the log.

When two defensible ways to analyze the same trial disagree, how do you show the whole picture instead of picking just one winner?

=== step === concept
## What Makes a Choice Defensible?

In any real study, analysts face quiet forks: which rows to exclude, how to measure the outcome, and which background variables to adjust for. Hiding those forks behind one published number creates the garden of forking paths.

Before running every combination, draw a strict line between defensible judgment calls and arbitrary noise:

| Analytic choice on the ferry log | Status | Why |
|---|---|---|
| Dropping gale-warning crossings | Defensible | Wind is known before boarding starts |
| Timing whole gate vs main queue | Defensible | Both measure boarding speed in riders/min |
| Adjusting for peak hour or crowd load | Defensible | Recorded before passengers read the signs |
| Dropping the slowest new-sign sailings | Indefensible | Peeks at the outcome after treatment |
| Adding captain birth month as a subgroup | Indefensible | No theory links it to boarding speed |
| Adjusting for post-boarding lock delay | Indefensible | Happens after the signs already acted |

One complete combination of choices is a **specification**. The full set of theoretically defensible combinations is a **multiverse**. A principled multiverse excludes outcome-peeking and kitchen-sink noise so the results reflect genuine scientific uncertainty.

=== step === quiz
## Check: Defensible or Kitchen-Sink?

Which of these choices belong inside a defensible specification grid for Alder Point Ferry? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Both gale-warning exclusions and peak-hour adjustments rely on conditions known before boarding and have a clear physical link to loading speed.", "no":"Keep only choices that make scientific sense before seeing the outcome. Removing slow treated sailings peeks at results, and birth month is arbitrary noise."}
- Including or excluding gale-warning crossings recorded before boarding
- Dropping the two slowest new-sign sailings after checking their rates
- Adjusting for commute peak hour recorded before the ferry loads
- Splitting the trial by captain birth month to test extra subgroups
::hint Ask whether an analyst could justify the choice in writing before ever seeing a single boarding rate.
::hint Post-treatment or outcome-based filters introduce bias rather than genuine analytic uncertainty.

=== step === concept
## Meet the Ferry Trial Data

With defensible choices separated from noise, inspect the sailing log columns behind those forks.

Alder Point Ferry ran 24 morning sailings: 12 with standard signs (`sign = 0`) and 12 with new color-coded signs (`sign = 1`), assigned randomly. Two pre-treatment columns record rush hour (`peak = 1`) and passenger count (`load`).

A weather flag marks 4 gale-warning crossings (`squall = 1`). Both outcome columns measure boarding speed in **riders per minute**, so positive differences mean faster loading: `rate_full` spans first rider to gate lock, while `rate_main` tracks the steady main queue without late stragglers.

Inspect the first four sailings and check how the four squall crossings split by sign.

```r
# Load the 24 Alder Point Ferry sailings and check squall balance
sign <- c(0,0,0,0,0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1,1,1,1,1,1)
peak <- c(0,1,1,1,1,1,1,0,0,0,1,1, 0,0,0,0,0,0,1,1,1,1,1,0)
load <- c(74,105,90,87,105,92,92,71,71,69,87,90,
          73,66,63,54,88,72,91,88,97,104,94,52)
squall <- c(0,0,1,0,0,0,1,0,0,0,0,0, 1,0,0,1,0,0,0,0,0,0,0,0)
rate_full <- c(15.5,14.4,13.2,15.3,14.8,13.8,9.6,14.7,
               17.8,13.9,14.8,12.1, 13.6,19.6,15.8,14.1,
               17.8,15.9,16.2,14.7,18.1,18.1,15.2,16.9)
rate_main <- c(17.5,16.7,16.0,17.0,17.8,16.1,13.3,17.2,
               19.9,16.6,18.5,14.1, 17.0,20.3,16.2,17.1,
               19.6,17.8,17.0,16.4,19.9,19.8,17.3,17.3)
ferry <- data.frame(sign, peak, load, squall, rate_full, rate_main)
head(ferry, 4)
#>   sign peak load squall rate_full rate_main
#> 1    0    0   74      0      15.5      17.5
#> 2    0    1  105      0      14.4      16.7
#> 3    0    1   90      1      13.2      16.0
#> 4    0    1   87      0      15.3      17.0
table(sign = ferry$sign, squall = ferry$squall)
#>     squall
#> sign  0  1
#>    0 10  2
#>    1 10  2
```

Notice that `rate_main` is higher than `rate_full` on every sailing shown because dropping late stragglers trims dead time at the end of boarding. The 4 squall crossings split evenly: 2 under standard signs (`sign = 0`) and 2 under new signs (`sign = 1`), leaving 10 calm sailings in each arm.

=== step === concept
## Building the 12-Specification Grid

We have three defensible analytic decisions:

1. **Sample** (2 levels): `"all"` 24 sailings, or `"calm_only"` (the 20 sailings with `squall == 0`).
2. **Outcome** (2 levels): `"full_gate"` (`rate_full`) or `"main_queue"` (`rate_main`), sharing one unit scale in riders per minute.
3. **Controls** (3 levels): `"none"`, `"peak"`, or `"peak + load"`.

`"load"` alone is omitted because analysts adjust for rush hour first, then add passenger load on top.

Multiplying the levels gives `2 x 2 x 3 = 12` defensible specifications. Keeping `stringsAsFactors = FALSE` stores the labels as plain character text instead of factor codes.

```r
# Enumerate all 2 x 2 x 3 = 12 defensible combinations
grid <- expand.grid(
  sample = c("all", "calm_only"),
  outcome = c("full_gate", "main_queue"),
  controls = c("none", "peak", "peak + load"),
  stringsAsFactors = FALSE
)
nrow(grid)
#> [1] 12
head(grid, 6)
#>      sample    outcome controls
#> 1       all  full_gate     none
#> 2 calm_only  full_gate     none
#> 3       all main_queue     none
#> 4 calm_only main_queue     none
#> 5       all  full_gate     peak
#> 6 calm_only  full_gate     peak
```

`expand.grid()` builds one row per combination, yielding 12 rows total. The first 6 rows cover all four sample-outcome pairs under `"none"` plus the first two pairs under `"peak"`, and rows 7 through 12 finish `"peak"` and `"peak + load"`.

=== step === quiz
## Check: Counting the Grid

Suppose a second analyst adds one more defensible 2-level choice (`trim = c("no", "yes")`) to our 2 x 2 x 3 grid. Predict what `nrow(grid)` prints.

::predict {"correct":3, "gate":true, "code":"grid <- expand.grid(\n  sample = c(\"all\", \"calm_only\"),\n  outcome = c(\"full_gate\", \"main_queue\"),\n  controls = c(\"none\", \"peak\", \"peak + load\"),\n  trim = c(\"no\", \"yes\")\n)\nnrow(grid)", "ok":"expand.grid() takes every combination across all dimensions: 2 x 2 x 3 x 2 = 24 specifications.", "no":"Remember that expand.grid() multiplies the number of levels in each decision rather than adding them."}
- 9
- 14
- 24
::hint Count the number of levels in each argument: 2, 2, 3, and 2.
::hint Multiplying the existing 12 rows by 2 new trim options doubles the grid.

=== step === concept
## Fitting One Specification With Its 95% Interval

Before looping across all 12 rows, look at what one specification computes. Below we fit `lm(rate_full ~ sign)` using all 24 sailings and no extra controls.

Three short base-R helpers pull out the summary:

- `summary(fit1)$coefficients["sign", ]` extracts the `"sign"` row (estimate, standard error, t-value, and p-value).
- `unname()` strips the old column label so names print cleanly as `est` instead of `est.Estimate`.
- `qt(0.975, fit1$df.residual)` returns the two-sided 95% t critical value.

```r
# Fit one specification (all sailings, full_gate, no controls)
sign <- c(0,0,0,0,0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1,1,1,1,1,1)
rate_full <- c(15.5,14.4,13.2,15.3,14.8,13.8,9.6,14.7,
               17.8,13.9,14.8,12.1, 13.6,19.6,15.8,14.1,
               17.8,15.9,16.2,14.7,18.1,18.1,15.2,16.9)
fit1 <- lm(rate_full ~ sign)
co <- unname(summary(fit1)$coefficients["sign", ])
crit <- qt(0.975, fit1$df.residual)
round(c(est = co[1], lo = co[1] - crit * co[2],
        hi = co[1] + crit * co[2], p = co[4]), 3)
#>   est    lo    hi     p 
#> 2.175 0.561 3.789 0.011
```

Under this single branch, new signs board **2.175** riders per minute faster, with a 95% confidence interval from **0.561** to **3.789** and `p = 0.011`. Because `lo > 0`, the entire 95% interval lies above zero (no effect).

=== step === concept
## Building and Sorting All 12 Specifications

Now wrap that calculation in a helper function, `run_grid(df, grid)`. We will reuse a streamlined version of this function later when shuffling treatment labels.

Four compact base-R helpers keep the loop clean:

- `numeric(nrow(grid))` pre-allocates length-12 result vectors.
- `seq_len(nrow(grid))` steps safely across rows 1 through 12.
- Inline `if (...) ... else ...` picks the subset and outcome column, and `switch()` picks the formula.
- `rownames(res) <- NULL` clears unsorted row numbers after `order(res$est)`.

```r
# Fit all 12 defensible specifications and sort by effect size
sign <- c(0,0,0,0,0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1,1,1,1,1,1)
peak <- c(0,1,1,1,1,1,1,0,0,0,1,1, 0,0,0,0,0,0,1,1,1,1,1,0)
load <- c(74,105,90,87,105,92,92,71,71,69,87,90,
          73,66,63,54,88,72,91,88,97,104,94,52)
squall <- c(0,0,1,0,0,0,1,0,0,0,0,0, 1,0,0,1,0,0,0,0,0,0,0,0)
rate_full <- c(15.5,14.4,13.2,15.3,14.8,13.8,9.6,14.7,
               17.8,13.9,14.8,12.1, 13.6,19.6,15.8,14.1,
               17.8,15.9,16.2,14.7,18.1,18.1,15.2,16.9)
rate_main <- c(17.5,16.7,16.0,17.0,17.8,16.1,13.3,17.2,
               19.9,16.6,18.5,14.1, 17.0,20.3,16.2,17.1,
               19.6,17.8,17.0,16.4,19.9,19.8,17.3,17.3)
ferry <- data.frame(sign, peak, load, squall, rate_full, rate_main)
grid <- expand.grid(
  sample = c("all", "calm_only"),
  outcome = c("full_gate", "main_queue"),
  controls = c("none", "peak", "peak + load"),
  stringsAsFactors = FALSE
)
run_grid <- function(df, grid) {
  est <- lo <- hi <- numeric(nrow(grid))
  for (i in seq_len(nrow(grid))) {
    d <- if (grid$sample[i] == "calm_only") df[df$squall == 0, ] else df
    y <- if (grid$outcome[i] == "full_gate") d$rate_full else d$rate_main
    f <- switch(grid$controls[i],
      "none" = y ~ sign,
      "peak" = y ~ sign + peak,
      "peak + load" = y ~ sign + peak + load)
    fit <- lm(f, data = d)
    co <- summary(fit)$coefficients["sign", ]
    crit <- qt(0.975, fit$df.residual)
    est[i] <- co[1]
    lo[i] <- co[1] - crit * co[2]
    hi[i] <- co[1] + crit * co[2]
  }
  cbind(grid, est = round(est, 3), lo = round(lo, 3),
        hi = round(hi, 3), sig = lo > 0)
}
res <- run_grid(ferry, grid)
res <- res[order(res$est), ]
rownames(res) <- NULL
res
#>       sample    outcome    controls   est     lo    hi   sig
#> 1  calm_only main_queue        peak 0.958 -0.519 2.435 FALSE
#> 2  calm_only main_queue        none 1.020 -0.434 2.474 FALSE
#> 3  calm_only main_queue peak + load 1.045 -0.340 2.430 FALSE
#> 4        all main_queue        peak 1.081 -0.359 2.521 FALSE
#> 5        all main_queue peak + load 1.185 -0.164 2.533 FALSE
#> 6        all main_queue        none 1.250 -0.138 2.638 FALSE
#> 7        all  full_gate        peak 1.968  0.298 3.637  TRUE
#> 8  calm_only  full_gate        peak 2.020  0.652 3.388  TRUE
#> 9        all  full_gate peak + load 2.054  0.412 3.696  TRUE
#> 10 calm_only  full_gate peak + load 2.072  0.707 3.436  TRUE
#> 11 calm_only  full_gate        none 2.120  0.714 3.526  TRUE
#> 12       all  full_gate        none 2.175  0.561 3.789  TRUE
```

All 12 estimates are positive, ranging from **0.958** to **2.175** riders per minute. Rows 1 through 6 cross zero (`sig = FALSE`), while rows 7 through 12 stay strictly above zero (`sig = TRUE`).

Look how directly that explains the two Alder Point analysts: the second analyst's branch, Row 4 (`all`, `main_queue`, `peak`), yields **1.081** with CI `[-0.359, 2.521]` (`FALSE`), whereas the first analyst's branch, Row 10 (`calm_only`, `full_gate`, `peak + load`), yields **2.072** with CI `[0.707, 3.436]` (`TRUE`).

=== step === quiz
## Check: Estimate the Median Across 12 Specs

With 12 sorted estimates, the median sits halfway between the 6th value (**1.250**) and the 7th value (**1.968**). Drag the slider to the median boarding-rate effect.

::slider-guess {"gate":true, "min":0.5, "max":2.5, "step":0.01, "start":1.0, "answer":1.61, "tol":0.08, "label":"Median effect across all 12 specifications", "unit":" riders/min", "ok":"Spot on: (1.250 + 1.968) / 2 = 1.609, which rounds to 1.61 riders per minute.", "no":"Average the two middle rows (6th = 1.250 and 7th = 1.968) rather than picking an endpoint."}
::hint Halfway between 1.25 and 1.97 sits a little above 1.60.
::hint Compute the midpoint: add 1.250 and 1.968, then divide by 2.

=== step === concept
## Summarizing the 12 Specifications

Rather than scanning all 12 rows one by one, collapse the sorted table into three numbers. Because R treats logical values as `TRUE = 1` and `FALSE = 0`, `sum(res$sig)` counts the specifications strictly above zero and `mean(res$sig)` returns their share.

```r
# Summarize the 12 sorted specification estimates and flags
res <- data.frame(
  est = c(0.958, 1.020, 1.045, 1.081, 1.185, 1.250,
          1.968, 2.020, 2.054, 2.072, 2.120, 2.175),
  sig = c(FALSE, FALSE, FALSE, FALSE, FALSE, FALSE,
          TRUE, TRUE, TRUE, TRUE, TRUE, TRUE)
)
round(c(median = median(res$est), n_sig = sum(res$sig),
        share_sig = mean(res$sig)), 3)
#>    median     n_sig share_sig 
#>     1.609     6.000     0.500
```

The multiverse median lands at **1.609** riders per minute, and **6 of 12** specifications (`share_sig = 0.500`) keep their 95% confidence intervals strictly above zero. Neither analyst cheated: they simply landed on opposite halves of the same split table. Next, practice computing those two summary numbers directly on standalone vectors.

=== step === tryit
## Practice: Summarize a Specification Table

Use `median()` on `est` to store the middle effect in `med_est`, and use `mean()` on the logical vector `sig` (where `TRUE` counts as `1` and `FALSE` as `0`) to store the fraction of specifications above zero in `share_sig`.

```r
# Summarize the 12 sorted estimates and significance flags
est <- c(0.958, 1.020, 1.045, 1.081, 1.185, 1.250,
         1.968, 2.020, 2.054, 2.072, 2.120, 2.175)
sig <- c(FALSE, FALSE, FALSE, FALSE, FALSE, FALSE,
         TRUE, TRUE, TRUE, TRUE, TRUE, TRUE)
med_est <- ____
share_sig <- ____
```

::check {"regex":"^(?=[\\s\\S]*\\bmed_est\\b)(?=[\\s\\S]*\\bshare_sig\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(est|sig|med_est|share_sig)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*(?:(?:->|->>)[ \\t]*[\"\\x27]?(?:est|sig|med_est|share_sig)\\b|\\b(?:est|sig|med_est|share_sig)[ \\t]*(?:<<-|(?:\\x5B\\x5B[^\\x5B\\x5D]{0,80}\\x5D\\x5D|\\x5B[^\\x5B\\x5D]{0,80}\\x5D)[ \\t]*(?:<-|<<-|=(?![=])))|\\b(?:base::)?assign[ \\t]*[(]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(?:med_est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\best\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?est[ \\t]*(?:<-|=)(?![=])|share_sig[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsig\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?sig[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[(]\\s*med_est[ \\t]*<-[ \\t]*(?:(?:stats::)?median[(]\\s*(?:x\\s*=\\s*)?est(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?(?:unname|as\\.numeric)[(]\\s*(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*[)]|(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|est\\s*\\|>\\s*(?:stats::)?median[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]|med_est[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(]\\s*(?:(?:stats::)?median[(]\\s*(?:x\\s*=\\s*)?est(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?(?:unname|as\\.numeric)[(]\\s*(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*[)]|(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|est\\s*\\|>\\s*(?:stats::)?median[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]|(?:base::)?round[(]\\s*(?:(?:stats::)?median[(]\\s*(?:x\\s*=\\s*)?est(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?(?:unname|as\\.numeric)[(]\\s*(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*[)]|(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|est\\s*\\|>\\s*(?:stats::)?median[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*,\\s*[1-9][0-9]*\\s*[)]|(?:(?:stats::)?median[(]\\s*(?:x\\s*=\\s*)?est(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?(?:unname|as\\.numeric)[(]\\s*(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*[)]|(?:stats::)?quantile[(]\\s*(?:x\\s*=\\s*)?est\\s*,\\s*(?:probs\\s*=\\s*)?0?\\.50*(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|est\\s*\\|>\\s*(?:stats::)?median[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[(]\\s*share_sig[ \\t]*<-[ \\t]*(?:(?:base::)?mean[(]\\s*(?:x\\s*=\\s*)?(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?sum[(]\\s*(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\/\\s*(?:(?:base::)?length[(]\\s*sig\\s*[)]|12(?:\\.0*)?)|sig\\s*\\|>\\s*(?:base::)?mean[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]|share_sig[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[(]\\s*(?:x\\s*=\\s*)?(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?sum[(]\\s*(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\/\\s*(?:(?:base::)?length[(]\\s*sig\\s*[)]|12(?:\\.0*)?)|sig\\s*\\|>\\s*(?:base::)?mean[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]|(?:base::)?round[(]\\s*(?:(?:base::)?mean[(]\\s*(?:x\\s*=\\s*)?(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?sum[(]\\s*(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\/\\s*(?:(?:base::)?length[(]\\s*sig\\s*[)]|12(?:\\.0*)?)|sig\\s*\\|>\\s*(?:base::)?mean[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*,\\s*[1-9][0-9]*\\s*[)]|(?:(?:base::)?mean[(]\\s*(?:x\\s*=\\s*)?(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]|(?:base::)?sum[(]\\s*(?:(?:base::)?as\\.numeric[(]\\s*sig\\s*[)]|sig(?:\\s*==\\s*(?:TRUE|T))?|(?:TRUE|T)\\s*==\\s*sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\/\\s*(?:(?:base::)?length[(]\\s*sig\\s*[)]|12(?:\\.0*)?)|sig\\s*\\|>\\s*(?:base::)?mean[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean summary: med_est is 1.609 riders/min and share_sig is 0.5 (6 of 12 specifications strictly above zero).", "no":"Assign med_est with median(est) and share_sig with mean(sig) using the left-assignment arrow or equals sign."}
::hint Call median() on est and mean() on sig, assigning each result to the named object.
::hint Both lines follow the same pattern: target <- function(vector) (or =).
::solution
```r
# Summarize the 12 sorted estimates and significance flags
est <- c(0.958, 1.020, 1.045, 1.081, 1.185, 1.250,
         1.968, 2.020, 2.054, 2.072, 2.120, 2.175)
sig <- c(FALSE, FALSE, FALSE, FALSE, FALSE, FALSE,
         TRUE, TRUE, TRUE, TRUE, TRUE, TRUE)
med_est <- median(est)
share_sig <- mean(sig)
round(c(med_est = med_est, share_sig = share_sig), 3)
#>   med_est share_sig 
#>     1.609     0.500
```

=== step === concept
## Reading a Two-Panel Specification Curve

A table of 12 rows is still hard to scan when a real project has 36 or 96 specifications. Plotting the table turns it into a **specification curve** with two aligned panels:

<img src="www/lesson-diagrams/Specification-Curve-Analysis/ferry-spec-curve.svg" alt="Two-panel specification curve plotting 12 sorted boarding-rate estimates with 95 percent confidence intervals above a decision-indicator grid where all six main_queue specs cross zero and all six full_gate specs stay above zero" class="lesson-diagram">

Read each vertical column straight down:

- **Top panel:** sorted effect estimates (left to right) with vertical 95% confidence bars. Emerald bars stay strictly above the dashed zero line; slate bars cross zero.
- **Bottom panel (decision dashboard):** one row per analytic option. A solid dot marks which choices produced the estimate directly above it.

One glance catches the pattern: **all 6 dots for** `main_queue` **pile up on the left** (crossing zero), and **all 6 dots for** `full_gate` **pile up on the right** (above zero). Meanwhile, `sample` and `controls` scatter fairly evenly across both halves.

=== step === widget
## Explore the Specification Curve

Compare the leftmost 6 columns (CI bars touching zero) against the rightmost 6 columns (strictly above zero) in the interactive dashboard below: watch how the outcome dots split cleanly left versus right while sample and controls mix across both halves.

::widget spec-curve {"specs":[{"est":0.958,"lo":-0.519,"hi":2.435,"choices":{"sample":"calm_only","outcome":"main_queue","controls":"peak"}},{"est":1.020,"lo":-0.434,"hi":2.474,"choices":{"sample":"calm_only","outcome":"main_queue","controls":"none"}},{"est":1.045,"lo":-0.340,"hi":2.430,"choices":{"sample":"calm_only","outcome":"main_queue","controls":"peak + load"}},{"est":1.081,"lo":-0.359,"hi":2.521,"choices":{"sample":"all","outcome":"main_queue","controls":"peak"}},{"est":1.185,"lo":-0.164,"hi":2.533,"choices":{"sample":"all","outcome":"main_queue","controls":"peak + load"}},{"est":1.250,"lo":-0.138,"hi":2.638,"choices":{"sample":"all","outcome":"main_queue","controls":"none"}},{"est":1.968,"lo":0.298,"hi":3.637,"choices":{"sample":"all","outcome":"full_gate","controls":"peak"}},{"est":2.020,"lo":0.652,"hi":3.388,"choices":{"sample":"calm_only","outcome":"full_gate","controls":"peak"}},{"est":2.054,"lo":0.412,"hi":3.696,"choices":{"sample":"all","outcome":"full_gate","controls":"peak + load"}},{"est":2.072,"lo":0.707,"hi":3.436,"choices":{"sample":"calm_only","outcome":"full_gate","controls":"peak + load"}},{"est":2.120,"lo":0.714,"hi":3.526,"choices":{"sample":"calm_only","outcome":"full_gate","controls":"none"}},{"est":2.175,"lo":0.561,"hi":3.789,"choices":{"sample":"all","outcome":"full_gate","controls":"none"}}],"nullAt":0,"ylab":"Riders per minute","dims":[{"key":"sample","label":"Sample"},{"key":"outcome","label":"Outcome"},{"key":"controls","label":"Controls"}]}

Then press Run inside the widget's built-in R panel underneath the curve: it uses `tapply(values, group, mean)`, base R's group-average helper, to compute the mean estimate within each choice level (`outcome`: `1.090` vs `2.068`, a **0.98** jump; `sample`: `1.539` vs `1.619`, a **0.08** gap; `controls`: `1.507`, `1.589`, and `1.641`, a **0.13** range).

=== step === quiz
## Check: Diagnose the Driver

Complete the sentence using the choice-level averages printed by the specification curve dashboard.

::fill-blank {"gate":true, "prompt":"Across the choice-level averages (outcome: 1.090 vs 2.068; sample: 1.539 vs 1.619; controls: 1.507 to 1.641), the ___ choice separates estimates that cross zero from those above zero, shifting the average effect by ___ riders per minute compared with under 0.15 for the other two choices.", "blanks":["outcome","0.98"], "bank":["outcome","sample","controls","0.98","0.08","0.13"], "ok":"Exactly right: outcome definition (full_gate 2.068 vs main_queue 1.090) creates a 0.98 riders/min gap, more than seven times larger than controls (0.13) or sample (0.08).", "no":"Compare the three gaps from the dashboard: full_gate minus main_queue is 2.068 - 1.090."}
::hint Look at which row in the dashboard splits strictly left (gray) versus right (green).
::hint Subtract the smaller outcome average (1.090) from the larger outcome average (2.068).

=== step === concept
## Why We Cannot Trust the Smallest p-Value Alone

The visual curve shows a median lift of **1.609** riders/min and **6 of 12** specifications above zero. Still, a skeptical reader asks: could pure luck produce a curve like this if the new signs actually did nothing at all?

<img src="www/lesson-diagrams/Specification-Curve-Analysis/shared-ferry-tilt.webp" alt="Commuter ferry rocking on a single emerald wave, tilting five amber sign flags mounted on its shared deck at the exact same angle" data-caption="Every specification shares the same 24 sailings, so one lucky swell lifts all estimates together like amber flags on one ferry." class="lesson-intuition-img">

Two tempting shortcuts both break down:

| Shortcut | Why it fails |
|---|---|
| Report only the smallest p-value among the 12 rows | Cherry-picks one favorable branch and hides 11 others |
| Treat the 12 specs as 12 independent tests | Every spec analyzes the exact same 24 sailings, so their errors move together |

Instead, we need a test that evaluates the **entire curve jointly** while respecting how tightly those 12 overlapping specifications correlate.

=== step === concept
## One Shuffle vs Twelve Separate Shuffles

Under no true effect, shuffle `sign` while leaving all other columns untouched. Imagine one lucky shuffle puts the fastest mornings into `sign = 1`. Because all 12 specs read those exact same 24 sailings, all 12 estimates jump together.

That motivates Simonsohn, Simmons, and Nelson's (2020) rule: **shuffle** `sign` **once per loop iteration**, then run all 12 specs on that log. The diagram compares 199 joint shuffles against 199 broken independent shuffles:

<img src="www/lesson-diagrams/Specification-Curve-Analysis/joint-vs-independent-null.svg" alt="Overlaid histograms of 199 shuffled median effects comparing a wide emerald joint-shuffle distribution with SD 0.70 against a narrow amber independent-shuffle spike with SD 0.27 relative to the observed median of +1.61" class="lesson-diagram">

Sharing one shuffled log keeps pairwise correlation near 0.80, giving a wide null distribution (SD = **0.70**).

Shuffling each spec separately sends one spec high and another low, so their differences average out. That collapses the null distribution SD to **0.27** and shrinks the p-value from **0.015** to a falsely confident **0.005**.

Counting the real log plus 199 shuffles steps p-values by `1 / 200 = 0.005`: 2 extreme draws give `3 / 200 = 0.015`, while 0 give `1 / 200 = 0.005`, computed in full next.

=== step === quiz
## Check: Why Shuffle Once Per Permutation?

Why must a joint permutation test shuffle `ferry$sign` once per loop iteration instead of re-shuffling it separately inside each of the 12 specifications?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly: reusing one shuffled treatment column across all 12 models preserves their real-world correlation, so lucky draws still lift all overlapping specifications together.", "no":"Separate shuffles break the overlap between specifications and make the null distribution artificially narrow."}
- It makes the R loop execute twelve times faster
- It keeps the shared dependence across overlapping specifications intact
- It forces half of the specifications to stay significant under chance
::hint Picture what happens if a lucky shuffle puts fast sailings into sign = 1 under full_gate, and main_queue uses the same shuffle.
::hint Re-read the width of the emerald histogram (SD = 0.70) versus the amber histogram (SD = 0.27).

=== step === concept
## Running 199 Joint Shuffles in Base R

Run `B = 199` joint shuffles with `set.seed(42)` (fast in interactive R and moving p-values in clean steps of `1 / 200 = 0.005`; in a published paper you would raise `B` to `999` or more).

Inside the loop we use a streamlined `run_grid()` that drops `hi` and rounding for speed, returning only `est` and `sig = lo > 0`. Because `sig` tracks intervals strictly above zero, it counts significant **positive** specifications, matching Simonsohn et al.'s predicted-direction share statistic.

```r
# Run B = 199 joint shuffles across all 12 specifications
sign <- c(0,0,0,0,0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1,1,1,1,1,1)
peak <- c(0,1,1,1,1,1,1,0,0,0,1,1, 0,0,0,0,0,0,1,1,1,1,1,0)
load <- c(74,105,90,87,105,92,92,71,71,69,87,90,
          73,66,63,54,88,72,91,88,97,104,94,52)
squall <- c(0,0,1,0,0,0,1,0,0,0,0,0, 1,0,0,1,0,0,0,0,0,0,0,0)
rate_full <- c(15.5,14.4,13.2,15.3,14.8,13.8,9.6,14.7,
               17.8,13.9,14.8,12.1, 13.6,19.6,15.8,14.1,
               17.8,15.9,16.2,14.7,18.1,18.1,15.2,16.9)
rate_main <- c(17.5,16.7,16.0,17.0,17.8,16.1,13.3,17.2,
               19.9,16.6,18.5,14.1, 17.0,20.3,16.2,17.1,
               19.6,17.8,17.0,16.4,19.9,19.8,17.3,17.3)
ferry <- data.frame(sign, peak, load, squall, rate_full, rate_main)
grid <- expand.grid(
  sample = c("all", "calm_only"),
  outcome = c("full_gate", "main_queue"),
  controls = c("none", "peak", "peak + load"),
  stringsAsFactors = FALSE
)
run_grid <- function(df, grid) {
  est <- lo <- numeric(nrow(grid))
  for (i in seq_len(nrow(grid))) {
    d <- if (grid$sample[i] == "calm_only") df[df$squall == 0, ] else df
    y <- if (grid$outcome[i] == "full_gate") d$rate_full else d$rate_main
    f <- switch(grid$controls[i],
      "none" = y ~ sign,
      "peak" = y ~ sign + peak,
      "peak + load" = y ~ sign + peak + load)
    fit <- lm(f, data = d)
    co <- summary(fit)$coefficients["sign", ]
    crit <- qt(0.975, fit$df.residual)
    est[i] <- co[1]
    lo[i] <- co[1] - crit * co[2]
  }
  data.frame(est = est, sig = lo > 0)
}
set.seed(42)
B <- 199
perm_med <- perm_sig <- numeric(B)
for (b in seq_len(B)) {
  df_b <- ferry
  df_b$sign <- sample(ferry$sign)
  rb <- run_grid(df_b, grid)
  perm_med[b] <- median(rb$est)
  perm_sig[b] <- mean(rb$sig)
}
round(head(perm_med, 6), 3)
#> [1]  0.510  0.375  0.685  0.060  0.344 -0.635
table(round(perm_sig * 12))
#> 
#>   0   1   2   3   4   5   6   7   8   9 
#> 179   5   6   3   1   1   1   1   1   1
```

The first six shuffled medians bounce around zero (`-0.635` to `0.685`), far below the real `1.609`.

In the frequency table, `round(perm_sig * 12)` converts each shuffle's proportion back into an integer count of significant positive specs out of `12`. Notice the heavy tail: although 179 shuffles found **0 significant positive specs**, one lucky shuffle pushed **9 of 12 specs strictly above zero together**.

=== step === concept
## Computing the Joint Permutation p-Values

With all `B = 199` shuffled summaries stored, score the real curve with the formula `(hits + 1) / (B + 1)`. Adding `1` to both numerator and denominator counts the observed dataset itself as one possible assignment, so a permutation p-value is never literally zero.

- **Two-sided** `p_med`: `abs(perm_med) >= abs(obs_med)` checks extreme medians in either direction (positive or negative).
- **One-sided** `p_sig`: `perm_sig >= obs_sig` checks only higher shares, because `sig = lo > 0` counts only significant positive specs.

```r
# Score the observed curve against all 199 joint shuffles
sign <- c(0,0,0,0,0,0,0,0,0,0,0,0, 1,1,1,1,1,1,1,1,1,1,1,1)
peak <- c(0,1,1,1,1,1,1,0,0,0,1,1, 0,0,0,0,0,0,1,1,1,1,1,0)
load <- c(74,105,90,87,105,92,92,71,71,69,87,90,
          73,66,63,54,88,72,91,88,97,104,94,52)
squall <- c(0,0,1,0,0,0,1,0,0,0,0,0, 1,0,0,1,0,0,0,0,0,0,0,0)
rate_full <- c(15.5,14.4,13.2,15.3,14.8,13.8,9.6,14.7,
               17.8,13.9,14.8,12.1, 13.6,19.6,15.8,14.1,
               17.8,15.9,16.2,14.7,18.1,18.1,15.2,16.9)
rate_main <- c(17.5,16.7,16.0,17.0,17.8,16.1,13.3,17.2,
               19.9,16.6,18.5,14.1, 17.0,20.3,16.2,17.1,
               19.6,17.8,17.0,16.4,19.9,19.8,17.3,17.3)
ferry <- data.frame(sign, peak, load, squall, rate_full, rate_main)
grid <- expand.grid(
  sample = c("all", "calm_only"),
  outcome = c("full_gate", "main_queue"),
  controls = c("none", "peak", "peak + load"),
  stringsAsFactors = FALSE
)
run_grid <- function(df, grid) {
  est <- lo <- numeric(nrow(grid))
  for (i in seq_len(nrow(grid))) {
    d <- if (grid$sample[i] == "calm_only") df[df$squall == 0, ] else df
    y <- if (grid$outcome[i] == "full_gate") d$rate_full else d$rate_main
    f <- switch(grid$controls[i],
      "none" = y ~ sign,
      "peak" = y ~ sign + peak,
      "peak + load" = y ~ sign + peak + load)
    fit <- lm(f, data = d)
    co <- summary(fit)$coefficients["sign", ]
    crit <- qt(0.975, fit$df.residual)
    est[i] <- co[1]
    lo[i] <- co[1] - crit * co[2]
  }
  data.frame(est = est, sig = lo > 0)
}
obs <- run_grid(ferry, grid)
obs_med <- median(obs$est)
obs_sig <- mean(obs$sig)
set.seed(42)
B <- 199
perm_med <- perm_sig <- numeric(B)
for (b in seq_len(B)) {
  df_b <- ferry
  df_b$sign <- sample(ferry$sign)
  rb <- run_grid(df_b, grid)
  perm_med[b] <- median(rb$est)
  perm_sig[b] <- mean(rb$sig)
}
hits_med <- sum(abs(perm_med) >= abs(obs_med))
hits_sig <- sum(perm_sig >= obs_sig)
p_med <- (hits_med + 1) / (B + 1)
p_sig <- (hits_sig + 1) / (B + 1)
c(hits_med = hits_med, p_med = p_med, hits_sig = hits_sig, p_sig = p_sig)
#> hits_med    p_med hits_sig    p_sig 
#>    2.000    0.015    4.000    0.025
```

Across those 199 shuffles, **2** reached a median effect at least as large in magnitude as `1.609` (`p_med = 3 / 200 = 0.015`), and **4** (including 1 of the 2 above) produced at least 6 significant positive specs (`p_sig = 5 / 200 = 0.025`).

=== step === quiz
## Check: Order the Joint Permutation Steps

Put the five steps of the joint permutation test in their exact execution order.

::reorder {"gate":true, "prompt":"Arrange the joint permutation workflow from first step to last step:", "ok":"Correct order: measure the real curve first, shuffle treatment once per loop, refit the whole grid, collect the null summaries, and finally add 1 to top and bottom.", "no":"Start with the observed curve on the real data, then make sure the single shuffle happens BEFORE re-fitting all 12 specifications."}
- Record the observed median effect and share of significant specifications
- Shuffle the treatment label column once to simulate no real effect
- Re-fit every specification in the grid on that single shuffled dataset
- Store that shuffle's median effect and share significant, repeating steps 2 through 4 B times
- Count shuffles matching or beating the observed summaries, adding 1 to numerator and denominator
::hint You cannot judge whether shuffled results beat reality until you store the observed median and share first.
::hint Every specification in one iteration must read the exact same shuffled treatment column.

=== step === tryit
## Practice: Compute Joint Permutation p-Values

Suppose you ran 9 tiny joint shuffles and got `perm_med` and `perm_sig`. Compute the two-sided median p-value in `p_med` (using `abs()`) and the one-sided share-significant p-value in `p_sig`, remembering to add `1` to both numerator and denominator.

```r
# Compute joint permutation p-values from 9 example shuffles
obs_med <- 1.6
perm_med <- c(-1.8, -0.7, -0.2, 0.1, 0.4, 0.8, 1.1, 1.4, 1.9)
obs_sig <- 0.5
perm_sig <- c(0, 0, 0, 0.08, 0.17, 0.25, 0.33, 0.42, 0.58)
p_med <- ____
p_sig <- ____
```

::check {"regex":"^(?=[\\s\\S]*\\bp_med\\b)(?=[\\s\\S]*\\bp_sig\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(obs_med|perm_med|obs_sig|perm_sig|p_med|p_sig|hits_med|hits_sig|B)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\"\\x27\\n]|\"(?:[^\"\\\\\\n]|\\\\.)*\"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27)*(?:(?:->|->>)[ \\t]*[\"\\x27]?(?:obs_med|perm_med|obs_sig|perm_sig|p_med|p_sig|hits_med|hits_sig|B)\\b|\\b(?:obs_med|perm_med|obs_sig|perm_sig|p_med|p_sig|hits_med|hits_sig|B)[ \\t]*(?:<<-|(?:\\x5B\\x5B[^\\x5B\\x5D]{0,80}\\x5D\\x5D|\\x5B[^\\x5B\\x5D]{0,80}\\x5D)[ \\t]*(?:<-|<<-|=(?![=])))|\\b(?:base::)?assign[ \\t]*[(]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(?:(?:p_med|hits_med)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(?:perm_med|obs_med)\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(?:perm_med|obs_med)[ \\t]*(?:<-|=)(?![=])|p_med[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bhits_med\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?hits_med[ \\t]*(?:<-|=)(?![=])|(?:p_sig|hits_sig)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(?:perm_sig|obs_sig)\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?(?:perm_sig|obs_sig)[ \\t]*(?:<-|=)(?![=])|p_sig[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bhits_sig\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?hits_sig[ \\t]*(?:<-|=)(?![=])|(?:p_med|p_sig)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:print[ \\t]*[(][ \\t]*|[(][ \\t]*)?B[ \\t]*(?:<-|=)(?![=])))(?:(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p_med|p_sig)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:9(?:\\.0*)?|(?:base::)?length[(]\\s*(?:perm_med|perm_sig)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_med[ \\t]*(?:<-|=)(?![=])[ \\t]*[(]\\s*(?:(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_med\\s*[)]\\s*>=\\s*(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)|(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)\\s*<=\\s*(?:base::)?abs[(]\\s*perm_med\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_med\\s*[)]\\s*>=\\s*(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)|(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)\\s*<=\\s*(?:base::)?abs[(]\\s*perm_med\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]\\s*\\/\\s*(?:10(?:\\.0*)?|[(]\\s*(?:9\\s*\\+\\s*1|1\\s*\\+\\s*9|(?:base::)?length[(]\\s*perm_med\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?length[(]\\s*perm_med\\s*[)]|B\\s*\\+\\s*1|1\\s*\\+\\s*B)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hits_med[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_med\\s*[)]\\s*>=\\s*(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)|(?:(?:base::)?abs[(]\\s*obs_med\\s*[)]|obs_med)\\s*<=\\s*(?:base::)?abs[(]\\s*perm_med\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_med[ \\t]*(?:<-|=)(?![=])[ \\t]*[(]\\s*(?:hits_med\\s*\\+\\s*1|1\\s*\\+\\s*hits_med)\\s*[)]\\s*\\/\\s*(?:10(?:\\.0*)?|[(]\\s*(?:9\\s*\\+\\s*1|1\\s*\\+\\s*9|(?:base::)?length[(]\\s*perm_med\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?length[(]\\s*perm_med\\s*[)]|B\\s*\\+\\s*1|1\\s*\\+\\s*B)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_sig[ \\t]*(?:<-|=)(?![=])[ \\t]*[(]\\s*(?:(?:base::)?sum[(]\\s*(?:perm_sig\\s*>=\\s*obs_sig|obs_sig\\s*<=\\s*perm_sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?sum[(]\\s*(?:perm_sig\\s*>=\\s*obs_sig|obs_sig\\s*<=\\s*perm_sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)])\\s*[)]\\s*\\/\\s*(?:10(?:\\.0*)?|[(]\\s*(?:9\\s*\\+\\s*1|1\\s*\\+\\s*9|(?:base::)?length[(]\\s*perm_sig\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?length[(]\\s*perm_sig\\s*[)]|B\\s*\\+\\s*1|1\\s*\\+\\s*B)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hits_sig[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?sum[(]\\s*(?:perm_sig\\s*>=\\s*obs_sig|obs_sig\\s*<=\\s*perm_sig)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T|FALSE|F))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_sig[ \\t]*(?:<-|=)(?![=])[ \\t]*[(]\\s*(?:hits_sig\\s*\\+\\s*1|1\\s*\\+\\s*hits_sig)\\s*[)]\\s*\\/\\s*(?:10(?:\\.0*)?|[(]\\s*(?:9\\s*\\+\\s*1|1\\s*\\+\\s*9|(?:base::)?length[(]\\s*perm_sig\\s*[)]\\s*\\+\\s*1|1\\s*\\+\\s*(?:base::)?length[(]\\s*perm_sig\\s*[)]|B\\s*\\+\\s*1|1\\s*\\+\\s*B)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Correct: two shuffles (-1.8 and 1.9) match or exceed 1.6 in magnitude giving (2 + 1) / 10 = 0.3, and one shuffle (0.58) reaches 0.5 giving (1 + 1) / 10 = 0.2.", "no":"Wrap both numerator and denominator in parentheses, include + 1 in each, and use abs() inside p_med for the two-sided comparison."}
::hint Check both tails for p_med by comparing abs(perm_med) against abs(obs_med), then add 1 and divide by (length(perm_med) + 1).
::hint For p_sig, compare perm_sig directly against obs_sig (one-sided), add 1, and divide by (length(perm_sig) + 1).
::solution
```r
# Compute joint permutation p-values from 9 example shuffles
obs_med <- 1.6
perm_med <- c(-1.8, -0.7, -0.2, 0.1, 0.4, 0.8, 1.1, 1.4, 1.9)
obs_sig <- 0.5
perm_sig <- c(0, 0, 0, 0.08, 0.17, 0.25, 0.33, 0.42, 0.58)
p_med <- (sum(abs(perm_med) >= abs(obs_med)) + 1) / (length(perm_med) + 1)
p_sig <- (sum(perm_sig >= obs_sig) + 1) / (length(perm_sig) + 1)
c(p_med = p_med, p_sig = p_sig)
#> p_med p_sig 
#>   0.3   0.2
```

=== step === concept
## Reporting What the Curve Actually Says

Instead of handing the Alder Point Ferry manager one cherry-picked analyst headline, report the complete multiverse summary:

| Metric | Value | Meaning |
|---|---|---|
| Specifications tested | 12 (all positive: 0.96 to 2.18 riders/min) | Every defensible branch points faster |
| Median effect | +1.61 riders/min (joint p = 0.015) | Rarely matched under label shuffling |
| Share with 95% CI above zero | 6 of 12, or 50% (joint p = 0.025) | Whole curve beats chance overall |
| Main driver | Outcome definition (`full_gate` 2.07 vs `main_queue` 1.09) | Weather and controls shift means under 0.15 |

That gives the manager a far sharper operational insight: the new signs reliably speed up total gate clearance by shrinking late straggler delays on top of a smaller gain in the main queue.

Note one boundary on the permutation step: shuffling `sign` works cleanly here because signage was **randomized** across sailings. Observational studies with confounded predictors cannot rely on plain label shuffling.

=== step === quiz
## Check: Match Each Component to Its Role

Match each part of a specification-curve analysis to the job it performs.

::match {"gate":true, "prompt":"Pair each component with its exact role:", "pairs":[["Specification grid","Lists every defensible choice combination before summarizing"],["Decision dashboard","Shows which choices separate high from low estimates"],["Single shuffle per loop","Preserves correlation across overlapping specifications"],["Joint permutation p-value","Tests whether the entire curve beats pure chance"]], "ok":"All four pieces fit together cleanly: define defensible paths, read the driver in the dashboard, shuffle once to keep dependence, and score the whole curve.", "no":"Focus on which step defines the options, which visualizes the driver, which protects correlation, and which summarizes evidence against chance."}
::hint The bottom panel of the curve is built specifically to diagnose which analytic option moves the result.
::hint Correlation between models stays intact only when every specification sees the same shuffled labels.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Simonsohn, U., Simmons, J. P., and Nelson, L. D. (2020). [Specification curve analysis](https://www.nature.com/articles/s41562-020-0912-z). Nature Human Behaviour.
- Steegen, S., Tuerlinckx, F., Gelman, A., and Vanpaemel, W. (2016). [Increasing transparency through a multiverse analysis](https://doi.org/10.1177/1745691616658637). Perspectives on Psychological Science.
- Gelman, A., and Loken, E. (2014). [The statistical crisis in science](https://www.americanscientist.org/article/the-statistical-crisis-in-science). American Scientist.

=== step === complete
## Well Done!

You built a defensible 12-specification grid in base R, separating principled analytic branches from kitchen-sink noise, and diagnosed the exact decision driving the Alder Point Ferry curve. You then ran a joint permutation test that shuffles treatment labels once per loop so overlapping specifications move together, confirming both the median effect and share significant against chance.
