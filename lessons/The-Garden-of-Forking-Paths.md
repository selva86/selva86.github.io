---
title: "Meta-Analysis and Defensible Reporting Lesson 6: P-Hacking and the Garden of Forking Paths"
description: "See how reasonable data-dependent analytic choices turn one 0.05 test into a hidden multiple-testing lottery, and quantify the false-positive surge in base R."
post_type: "LESSON"
curriculum_id: "4.160.6"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "6"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Detecting-What-Was-Never-Published.html"
course_next: "Pre-Registration-and-Open-Science-in-Practice.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
catalog_blurb: "See how data-dependent analytic forks inflate false-positive rates in R"
---

=== step === cover
## P-Hacking and the Garden of Forking Paths

<img src="www/lesson-scenes/The-Garden-of-Forking-Paths.webp" alt="Minimalist isometric illustration of a city bus entering a trimmed green hedge maze whose road forks into seven diverging lanes: six end at flat charcoal dead-end bars, while one amber lane leads to a lit green traffic signal lamp." class="lesson-scene-img">

A city transit team runs a four-week trial testing new green-light priority timing on a downtown bus corridor. Analysts log morning delay minutes past schedule for 40 runs under the old timing and 40 runs under the new timing. In reality, the new timing has zero true effect on bus delays.

On the first plain comparison, the new timing looks slightly slower (11.6 minutes late versus 9.7), with an inconclusive p-value of 0.36. Then a careful analyst focuses on rush hour, trims the worst stalled-truck runs, switches to a log scale, and adjusts for morning rain. Suddenly the headline drops to p = 0.031.

How can an honest analyst who never fakes a single number turn pure noise into a "significant" win?

=== step === concept
## Meet the Bus-Corridor Trial

To see the trap clearly, we build our own 80-run bus dataset where we *know* the ground truth: the new signal timing has **zero real effect** on delay.

In the code below, `set.seed(221)` locks the random draws so everyone sees the exact same runs. Base-R helpers generate morning conditions: `rep()` repeats `0` and `1` forty times each, `rgamma()` draws skewed positive rain totals, and `rbinom()` flips 0/1 flags for rush hour (`peak`) and an 8% stalled-truck chance.

Then `rnorm()` adds random log-scale scatter, `exp()` turns log-scale delays back into minutes, and `runif(n, 12, 25)` adds 12 to 25 extra stall minutes when a truck blocks the lane.

```r
# Build 80 simulated morning bus runs with zero true effect of new_timing
set.seed(221)
n <- 80
new_timing <- rep(c(0, 1), each = n / 2)
rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
peak <- rbinom(n, 1, 0.5)
log_delay <- 1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)
delay <- round(exp(log_delay), 2)
stalls <- rbinom(n, 1, 0.08)
delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
bus <- data.frame(new_timing, rain_mm, peak, delay)
head(bus, 4)
range(bus$delay)
round(c(mean = mean(bus$delay), median = median(bus$delay)), 2)
head(bus[order(-bus$delay), ], 5)
#>   new_timing rain_mm peak delay
#> 1          0     3.7    1 10.94
#> 2          0     3.7    0  3.95
#> 3          0     1.4    1  4.78
#> 4          0     2.1    1  9.49
#> [1]  1.84 43.65
#>   mean median 
#>  10.66   7.03 
#>    new_timing rain_mm peak delay
#> 54          1     4.1    1 43.65
#> 48          1     9.9    1 38.15
#> 76          1     4.0    0 35.54
#> 66          1     8.1    0 33.72
#> 74          1     8.0    1 31.77
```

Every row is one morning trip. `new_timing` never appears inside `log_delay`, so the true difference between old (`0`) and new (`1`) is exactly zero. Yet delays are strongly right-skewed (mean `10.66` versus median `7.03`), stretching from `1.84` to `43.65` minutes, and all five slowest runs (above `31` minutes) happen to fall in `new_timing == 1`.

=== step === concept
## The Plain Baseline Test

Before touching any filter or transformation, run the straightforward comparison across all 80 trips.

Setting `var.equal = TRUE` makes the two-sample `t.test()` give the exact same p-value as the `new_timing` slope inside `lm()`. That matters because `lm()` lets us add a rain covariate later with one extra term. We pull that row with `coef(summary(fit_base))["new_timing", ]` (giving its estimate, SE, t-value, and p-value), and `tapply()` computes each group's average delay.

```r
# Compare old (0) vs new (1) timing on all 80 raw runs
set.seed(221)
n <- 80
new_timing <- rep(c(0, 1), each = n / 2)
rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
peak <- rbinom(n, 1, 0.5)
delay <- round(exp(1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)), 2)
stalls <- rbinom(n, 1, 0.08)
delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
bus <- data.frame(new_timing, rain_mm, peak, delay)
round(tapply(bus$delay, bus$new_timing, mean), 2)
round(t.test(delay ~ new_timing, data = bus, var.equal = TRUE)$p.value, 4)
fit_base <- lm(delay ~ new_timing, data = bus)
round(coef(summary(fit_base))["new_timing", ], 4)
#>     0     1 
#>  9.70 11.63
#> [1] 0.3575
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>     1.9320     2.0873     0.9256     0.3575
```

Read those numbers line by line. Average delay is `9.70` minutes under the old timing and `11.63` minutes under the new timing, so the raw gap (`Estimate`) is `+1.93` minutes slower. Both `t.test()` and `lm()` report `p = 0.3575`, giving zero evidence of a benefit.

=== step === quiz
## Quick Check: Why Simulate Zero Effect?

Why did we build `bus` with a true signal-timing effect of exactly zero instead of analyzing an unknown city spreadsheet?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Because we know the true effect is zero, any p-value below 0.05 is guaranteed to be a false positive.", "no":"Think about what you can verify when the ground truth is unknown versus built into the data."}
- Because real city transit data never has stalled-truck outliers or rain delays.
- Because knowing the true effect is zero lets us prove that any result below p = 0.05 is a false alarm.
- Because `lm()` only works accurately on simulated data frames.
::hint Ask yourself: if a real-world trial returned p = 0.031, could you tell for sure whether the timing helped or luck fooled you?

=== step === concept
## Two Ways a p-Value Can Mislead

With the zero-effect baseline in place, picture two analysts handed the same `bus` file:

- **Analyst A** runs 16 different model tweaks, sees 15 dull results and one `p = 0.031`, and emails only the winning slide to the transit director.
- **Analyst B** opens the file once and decides step by step:
  - Filters to rush-hour runs (`peak == 1`, `38` runs), where bus priority matters most.
  - Sees the top rush-hour spikes hit new-timing runs (`43.65`, `38.15`, `31.77` minutes) and trims the top 10% of those rush-hour delays (removing those 3 runs plus one old-timing run at `29.94`, leaving `34` runs).
  - Notes the strong right skew overall (mean `10.66` versus median `7.03`), takes `log(delay)`, adjusts for `rain_mm`, and runs **one** regression (`p = 0.031`).

Those two habits have different names in statistics:

| Term | What happened | How many tests appear in the report |
|---|---|---|
| **Overt p-hacking** | Intentionally trying many tweaks or tests and hiding the non-significant ones | One cherry-picked winner |
| **Garden of forking paths** | Making reasonable analytic choices *after* seeing the data (also called **researcher degrees of freedom**) | Often just one final test |

Analyst B never tried to cheat and never ran 16 models. Yet both analysts wandered into the same trap, because the *data* guided which branch they took.

=== step === concept
## Four Reasonable Forks Multiply Fast

In the bus-corridor trial, four everyday decisions are each completely defensible on their own:

1. **Hours:** analyze all morning runs (`"all"`) or rush-hour runs only (`"peak"`).
2. **Rain adjustment:** ignore rain (`"none"`) or add `rain_mm` to the model (`"adjust"`).
3. **Scale:** model raw minutes (`"raw"`) or log minutes (`"log"`).
4. **Outliers:** keep every trip (`"keep"`) or trim the top 10% delays (`"trim"`).

<img src="www/lesson-diagrams/The-Garden-of-Forking-Paths/forking-tree.svg" alt="Binary branching tree showing four yes/no analytic choices multiplying 1 bus-lane dataset of 80 runs into 16 paths: path 1 (all, none, raw, keep) gives p = 0.358, while only path 16 (peak, adjust, log, trim) reaches p = 0.031 below 0.05." class="lesson-diagram">

Because each yes/no choice splits every existing branch in two, four choices multiply into `2 * 2 * 2 * 2 = 16` distinct analyses of the exact same 80 bus trips. Path 1 sits at the top (`p = 0.358`). Only path 16 at the bottom dips below `0.05` (`p = 0.031`).

=== step === quiz
## Check: Name Each Analytic Habit

Match each short scenario to the label that best describes it.

::match {"gate":true, "prompt":"Pair each analyst workflow with its correct label.", "pairs":[["Runs 12 subgroup tests and shares only the one with p = 0.02","Overt p-hacking"],["Picks log scale and trims spikes after inspecting the data, then runs one test","Garden of forking paths"],["Fixes outlier, scale, and subgroup rules before opening outcome data","Pre-planned single path"]], "ok":"Right! Notice that even running one test counts as a forking path when the data steered your choices.", "no":"Focus on two cues: whether choices were locked before seeing the outcomes, and whether many tests were run and hidden."}
::hint Ask which analyst deliberately hid failed tests, which one let data quirks steer one path, and which one locked choices ahead of time.

=== step === concept
## Counting Every Path in Base R

Before running models down every branch, list all 16 combinations in a single table using `expand.grid()`.

`expand.grid()` builds a data frame holding every possible pairing of the vectors you give it. The four columns are listed bottom-up relative to the tree (`outliers` first, `hours` last) so `outliers` varies fastest and row 16 matches the bottom branch. Passing `stringsAsFactors = FALSE` keeps the choice labels as plain text strings so `if` comparisons read cleanly.

```r
# List every combination of the 4 binary bus-trial forks
paths <- expand.grid(
  outliers = c("keep", "trim"),
  scale = c("raw", "log"),
  rain_adj = c("none", "adjust"),
  hours = c("all", "peak"),
  stringsAsFactors = FALSE
)
nrow(paths)
head(paths, 4)
tail(paths, 2)
#> [1] 16
#>   outliers scale rain_adj hours
#> 1     keep   raw     none   all
#> 2     trim   raw     none   all
#> 3     keep   log     none   all
#> 4     trim   log     none   all
#>    outliers scale rain_adj hours
#> 15     keep   log   adjust  peak
#> 16     trim   log   adjust  peak
```

Look at the row count: `16`. Row 1 is the plain baseline (`keep`, `raw`, `none`, `all`), rows 2 through 4 swap outliers and scale, and row 16 is the exact combination (`trim`, `log`, `adjust`, `peak`) that produced `p = 0.031`.

=== step === tryit
## Hands-On: Count a Smaller Garden

A colleague considers a three-way outlier rule (`"keep"`, `"trim5"`, `"trim10"`), two scales (`"raw"`, `"log"`), and two hour windows (`"all"`, `"peak"`).

Complete the two `____` blanks below using `expand.grid()` and `nrow()` to build `my_paths` and print its total number of paths (`12`).

```r
# Combine 3 outlier rules, 2 scales, and 2 hour windows
my_paths <- expand.grid(
  outliers = c("keep", "trim5", "trim10"),
  scale = c("raw", "log"),
  hours = ____,
  stringsAsFactors = FALSE
)
nrow(____)
```

::check {"regex":"^(?=[\\s\\S]*\\bexpand\\.grid\\b)(?=[\\s\\S]*\\bnrow\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->|\\bassign\\s*[(]|\\bmy_paths\\s*(?:(?:\\x5B\\x5B[^\\x5B\\x5D]{0,80}\\x5D\\x5D|\\x5B[^\\x5B\\x5D]{0,80}\\x5D)|\\$[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*(my_paths|n_paths)[ \\t]*(?:<-|=)(?![=])(?:(?:(?:[^#\\n\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;)|[\\s\\S]*?(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=(?:(?!(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])\\s*)?(?:(?:base::)?print\\s*[(]\\s*)?(?:base::)?nrow\\s*[(]\\s*my_paths\\s*[)])[\\s\\S])*(?:^|\\n)(?:(?![ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])\\s*)?(?:(?:base::)?print\\s*[(]\\s*)?(?:base::)?nrow\\s*[(]\\s*my_paths\\s*[)])[^#\\n;]*;){0,2}[ \\t]*my_paths[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*my_paths[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:base::)?expand\\.grid\\s*[(]\\s*outliers\\s*=\\s*c\\s*[(]\\s*(?:\"keep\"|\\x27keep\\x27)\\s*,\\s*(?:\"trim5\"|\\x27trim5\\x27)\\s*,\\s*(?:\"trim10\"|\\x27trim10\\x27)\\s*[)]\\s*,\\s*scale\\s*=\\s*c\\s*[(]\\s*(?:(?:\"raw\"|\\x27raw\\x27)\\s*,\\s*(?:\"log\"|\\x27log\\x27)|(?:\"log\"|\\x27log\\x27)\\s*,\\s*(?:\"raw\"|\\x27raw\\x27))\\s*[)]\\s*,\\s*hours\\s*=\\s*c\\s*[(]\\s*(?:(?:\"all\"|\\x27all\\x27)\\s*,\\s*(?:\"peak\"|\\x27peak\\x27)|(?:\"peak\"|\\x27peak\\x27)\\s*,\\s*(?:\"all\"|\\x27all\\x27))\\s*[)](?:\\s*,\\s*stringsAsFactors\\s*=\\s*(?:FALSE|F))?\\s*,?\\s*[)]|[(]\\s*(?:base::)?expand\\.grid\\s*[(]\\s*outliers\\s*=\\s*c\\s*[(]\\s*(?:\"keep\"|\\x27keep\\x27)\\s*,\\s*(?:\"trim5\"|\\x27trim5\\x27)\\s*,\\s*(?:\"trim10\"|\\x27trim10\\x27)\\s*[)]\\s*,\\s*scale\\s*=\\s*c\\s*[(]\\s*(?:(?:\"raw\"|\\x27raw\\x27)\\s*,\\s*(?:\"log\"|\\x27log\\x27)|(?:\"log\"|\\x27log\\x27)\\s*,\\s*(?:\"raw\"|\\x27raw\\x27))\\s*[)]\\s*,\\s*hours\\s*=\\s*c\\s*[(]\\s*(?:(?:\"all\"|\\x27all\\x27)\\s*,\\s*(?:\"peak\"|\\x27peak\\x27)|(?:\"peak\"|\\x27peak\\x27)\\s*,\\s*(?:\"all\"|\\x27all\\x27))\\s*[)](?:\\s*,\\s*stringsAsFactors\\s*=\\s*(?:FALSE|F))?\\s*,?\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*(?:(?:base::)?print\\s*[(]\\s*(?:base::)?nrow\\s*[(]\\s*my_paths\\s*[)]\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])\\s*)?(?:base::)?nrow\\s*[(]\\s*my_paths\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Three outlier rules times two scales times two hour windows gives 12 analytic paths.", "no":"Check both blanks: hours needs the character vector of \"all\" and \"peak\", and nrow() should take my_paths."}
::hint Pass c("all", "peak") to hours, keeping quotes around both text labels.
::hint Pass the object name my_paths inside nrow() to count the rows (3 times 2 times 2 = 12).
::solution
```r
# Combine 3 outlier rules, 2 scales, and 2 hour windows
my_paths <- expand.grid(
  outliers = c("keep", "trim5", "trim10"),
  scale = c("raw", "log"),
  hours = c("all", "peak"),
  stringsAsFactors = FALSE
)
nrow(my_paths)
```

=== step === concept
## Walking Through One Forked Path

Before looping through all 16 combinations, trace **Path 16** by hand on the exact same `bus` runs (`seed 221`): keep rush hour (`peak == 1`), trim the slowest 10% inside rush hour using `quantile(..., 0.90)`, log-transform `delay`, and adjust for `rain_mm`.

One small R idiom appears below: storing a model formula in `fml` (`y ~ new_timing + rain_mm`) lets `lm(fml, data = sub)` swap predictors later with one line.

```r
# Trace Path 16: peak -> trim top 10% -> log(delay) -> adjust for rain_mm
set.seed(221)
n <- 80
new_timing <- rep(c(0, 1), each = n / 2)
rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
peak <- rbinom(n, 1, 0.5)
delay <- round(exp(1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)), 2)
stalls <- rbinom(n, 1, 0.08)
delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
bus <- data.frame(new_timing, rain_mm, peak, delay)
peak_bus <- bus[bus$peak == 1, ]
sub <- peak_bus[peak_bus$delay <= quantile(peak_bus$delay, 0.90), ]
sub$y <- log(sub$delay)
fml <- y ~ new_timing + rain_mm
sm <- coef(summary(lm(fml, data = sub)))
est <- sm["new_timing", "Estimate"]
p <- sm["new_timing", "Pr(>|t|)"]
c(n_peak = nrow(peak_bus), n_kept = nrow(sub))
round(c(est = est, pct_change = exp(est) - 1, p = p), 4)
#> n_peak n_kept 
#>     38     34 
#>        est pct_change          p 
#>    -0.3894    -0.3225     0.0313
```

Filtering to rush hour leaves `38` trips, and trimming the top 10% drops `4` trips, leaving `34` runs and `p = 0.0313`. Because adding `est` on the log scale multiplies delay by `exp(est)`, subtracting `1` converts the slope into a relative percent change: `exp(-0.3894) - 1 = -0.3225`, an apparent **32% drop** even though the true effect is zero.

=== step === concept
## Looping Over All 16 Forks

Now we run all 16 rows of `paths` with a plain `for` loop on the same `bus` runs (`seed 221`).

`numeric(nrow(paths))` reserves a vector of 16 zeros for each output column, and `seq_len(nrow(paths))` counts `1` through `16`. Inside each pass, inline `if (...) ... else ...` picks between two choices concisely to apply that row's four choices in order (`hours`, `outliers`, `scale`, `rain_adj`).

```r
# Run all 16 analytic paths on the seed 221 bus dataset
set.seed(221)
n <- 80
new_timing <- rep(c(0, 1), each = n / 2)
rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
peak <- rbinom(n, 1, 0.5)
delay <- round(exp(1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)), 2)
stalls <- rbinom(n, 1, 0.08)
delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
bus <- data.frame(new_timing, rain_mm, peak, delay)
paths <- expand.grid(
  outliers = c("keep", "trim"), scale = c("raw", "log"),
  rain_adj = c("none", "adjust"), hours = c("all", "peak"),
  stringsAsFactors = FALSE
)
est <- numeric(nrow(paths))
p <- numeric(nrow(paths))
for (i in seq_len(nrow(paths))) {
  sub <- if (paths$hours[i] == "peak") bus[bus$peak == 1, ] else bus
  if (paths$outliers[i] == "trim") sub <- sub[sub$delay <= quantile(sub$delay, 0.90), ]
  sub$y <- if (paths$scale[i] == "log") log(sub$delay) else sub$delay
  fml <- if (paths$rain_adj[i] == "adjust") y ~ new_timing + rain_mm else y ~ new_timing
  sm <- coef(summary(lm(fml, data = sub)))
  est[i] <- sm["new_timing", "Estimate"]
  p[i] <- sm["new_timing", "Pr(>|t|)"]
}
paths$est <- round(est, 3)
paths$p <- round(p, 4)
paths
#>    outliers scale rain_adj hours    est      p
#> 1      keep   raw     none   all  1.932 0.3575
#> 2      trim   raw     none   all -0.098 0.9379
#> 3      keep   log     none   all  0.039 0.8216
#> 4      trim   log     none   all -0.071 0.6303
#> 5      keep   raw   adjust   all  0.867 0.6627
#> 6      trim   raw   adjust   all -0.471 0.6879
#> 7      keep   log   adjust   all -0.062 0.6964
#> 8      trim   log   adjust   all -0.116 0.3926
#> 9      keep   raw     none  peak  1.126 0.7369
#> 10     trim   raw     none  peak -1.968 0.3125
#> 11     keep   log     none  peak -0.130 0.5992
#> 12     trim   log     none  peak -0.309 0.1334
#> 13     keep   raw   adjust  peak -0.690 0.8149
#> 14     trim   raw   adjust  peak -2.754 0.1028
#> 15     keep   log   adjust  peak -0.279 0.1822
#> 16     trim   log   adjust  peak -0.389 0.0313
```

Read the `est` column with care: it is in **minutes** on `raw` rows and **log-delay units** on `log` rows. On pure noise, Path 1 sits at `p = 0.3575` (`+1.932` minutes slower), while only **Path 16** clears `0.05` (`p = 0.0313`).

=== step === widget
## Explore All 16 p-Values Side by Side

Here are all 16 p-values from the exact same `bus` runs (`seed 221`), lined up from Path 1 (baseline) through Path 16 (`trim`, `log`, `adjust`, `peak`). Toggle between `bar` and `line` to see how far Path 16 plunges below the rest, or press Run inside the widget to redraw it with a dashed `0.05` reference line.

::widget chart-plotter {"data":[{"x":1,"y":0.358},{"x":2,"y":0.938},{"x":3,"y":0.822},{"x":4,"y":0.630},{"x":5,"y":0.663},{"x":6,"y":0.688},{"x":7,"y":0.696},{"x":8,"y":0.393},{"x":9,"y":0.737},{"x":10,"y":0.312},{"x":11,"y":0.599},{"x":12,"y":0.133},{"x":13,"y":0.815},{"x":14,"y":0.103},{"x":15,"y":0.182},{"x":16,"y":0.031}],"geoms":["bar","line"],"x":"path","y":"p_value","code":{"bar":"ggplot(df, aes(factor(path, levels = path), p_value)) + geom_col(fill = \"#1f7a55\") + geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#d97706\") + labs(x = \"Path (1 = baseline, 16 = peak + adjust + log + trim)\", y = \"p-value\")","line":"ggplot(df, aes(path, p_value)) + geom_line(color = \"#1f7a55\") + geom_point(color = \"#1e293b\") + geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#d97706\") + labs(x = \"Path\", y = \"p-value\")"}}

Look across all 16 bars: 15 sit comfortably above `0.10`, and bar 16 (`0.031`) is the lone outlier sitting beneath `0.05`.

=== step === quiz
## Predict the Count Below 0.05

Read this short snippet using five p-values from our bus-trial garden (`paths` rows 1, 2, 4, 8, and 16). What number does `sum(p_vals < 0.05)` print?

::predict {"correct":2, "gate":true, "code":"p_vals <- c(0.358, 0.938, 0.630, 0.393, 0.031)\nsum(p_vals < 0.05)", "ok":"Correct! R treats TRUE as 1 and FALSE as 0, so only 0.031 passes the check and sum() returns 1.", "no":"Count how many entries in p_vals are strictly less than 0.05 (TRUE = 1, FALSE = 0)."}
- 0
- 1
- 2
- 5
::hint Compare each entry to 0.05: only the final value is smaller than 0.05.

=== step === concept
## Why One Lucky Path Is Not Proof

One dataset can always surprise us by chance. To measure how often the garden *reliably* fools an analyst, we need to replay the entire 80-run trial many times under zero true effect.

Look at four sample replays where we record only the **smallest** p-value across all 16 paths:

| Replay | Baseline p-value | Smallest p-value of 16 paths | False alarm (min below 0.05)? |
|---|---|---|---|
| Trial A | 0.677 | 0.204 | No |
| Trial B | 0.600 | 0.095 | No |
| Trial C | 0.961 | 0.024 | **Yes** |
| Trial D | 0.674 | 0.035 | **Yes** |

Even though every single baseline test was calm (above `0.60`), **2 of these 4** replays (`50%`) produced a path below `0.05`. Across many true-null datasets, the share of trials where *at least one* path dips below `0.05` is called the **family-wise false-positive rate**.

=== step === quiz
## Guess the 16-Path False-Positive Rate

With a single pre-planned test (`alpha = 0.05`), about **5%** of true-null trials produce a false alarm. Now we will simulate **200** true-null bus trials and let each trial take the smallest p-value across all 16 overlapping forks (sharing the same 80 runs).

Before running the simulation, drag the slider to estimate what percentage of those 200 trials will produce at least one path with `p < 0.05`.

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":5, "answer":23, "tol":8, "label":"Estimated false-positive rate across 16 forks (%)", "unit":"%", "ok":"Nice intuition! In our 200 simulated trials, 23% hit p below 0.05, more than four times the advertised 5%, even though the 16 paths reuse the same data.", "no":"Not quite. Sixteen forks buy far more than a 5% chance of a false alarm, though sharing one dataset keeps the rate below 16 unrelated coin flips."}
::hint Five percent is for 1 path. Four forks multiply to 16 paths, so expect roughly four to five times the baseline rate.

=== step === concept
## Packaging One Trial and the 16-Path Loop

To replay the experiment 200 times cleanly, wrap the two pieces we already built into two short helper functions: `sim_bus()` generates one fresh 80-run zero-effect dataset, and `run_16()` returns its 16 p-values.

Let's test them on **one** simulated trial first (`set.seed(2026)`) so you can see a single draw before scaling up.

```r
# Define sim_bus() and run_16(), then test on 1 null trial
sim_bus <- function(n = 80) {
  new_timing <- rep(c(0, 1), each = n / 2)
  rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
  peak <- rbinom(n, 1, 0.5)
  delay <- round(exp(1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)), 2)
  stalls <- rbinom(n, 1, 0.08)
  delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
  data.frame(new_timing, rain_mm, peak, delay)
}
run_16 <- function(df) {
  grid <- expand.grid(
    outliers = c("keep", "trim"), scale = c("raw", "log"),
    rain_adj = c("none", "adjust"), hours = c("all", "peak"),
    stringsAsFactors = FALSE
  )
  p <- numeric(nrow(grid))
  for (i in seq_len(nrow(grid))) {
    sub <- if (grid$hours[i] == "peak") df[df$peak == 1, ] else df
    if (grid$outliers[i] == "trim") sub <- sub[sub$delay <= quantile(sub$delay, 0.90), ]
    sub$y <- if (grid$scale[i] == "log") log(sub$delay) else sub$delay
    fml <- if (grid$rain_adj[i] == "adjust") y ~ new_timing + rain_mm else y ~ new_timing
    p[i] <- coef(summary(lm(fml, data = sub)))["new_timing", "Pr(>|t|)"]
  }
  p
}
set.seed(2026)
p_one <- run_16(sim_bus(80))
round(p_one, 3)
round(min(p_one), 3)
#>  [1] 0.677 0.204 0.361 0.373 0.790 0.319 0.406 0.530 0.782 0.357 0.939 0.673
#> [13] 0.495 0.241 0.507 0.477
#> [1] 0.204
```

In this first trial, the baseline path sits at `0.677` and the smallest of all 16 p-values is `0.204`: calm on every branch. Now let's repeat that exact call 200 times.

=== step === concept
## Running 200 True-Null Trials in Base R

We allocate `matrix(0, nrow = n_sims, ncol = 16)` to store every trial's 16 p-values, loop `m` from `1` to `n_sims`, and use `apply(p_mat, 1, min)` to pull the smallest p-value from each row (`1` means rows).

Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean(min_p < 0.05)` directly gives the fraction of trials whose smallest p-value falls below `0.05`. (This loop runs 3,200 tiny `lm()` calls, so give it a few seconds after pressing Run.)

```r
# Simulate 200 true-null bus trials and compare 1 path vs min of 16 paths
sim_bus <- function(n = 80) {
  new_timing <- rep(c(0, 1), each = n / 2)
  rain_mm <- round(rgamma(n, shape = 1.5, rate = 0.35), 1)
  peak <- rbinom(n, 1, 0.5)
  delay <- round(exp(1.4 + 0.10 * rain_mm + 0.35 * peak + rnorm(n, 0, 0.55)), 2)
  stalls <- rbinom(n, 1, 0.08)
  delay <- ifelse(stalls == 1, delay + round(runif(n, 12, 25), 1), delay)
  data.frame(new_timing, rain_mm, peak, delay)
}
run_16 <- function(df) {
  grid <- expand.grid(
    outliers = c("keep", "trim"), scale = c("raw", "log"),
    rain_adj = c("none", "adjust"), hours = c("all", "peak"),
    stringsAsFactors = FALSE
  )
  p <- numeric(nrow(grid))
  for (i in seq_len(nrow(grid))) {
    sub <- if (grid$hours[i] == "peak") df[df$peak == 1, ] else df
    if (grid$outliers[i] == "trim") sub <- sub[sub$delay <= quantile(sub$delay, 0.90), ]
    sub$y <- if (grid$scale[i] == "log") log(sub$delay) else sub$delay
    fml <- if (grid$rain_adj[i] == "adjust") y ~ new_timing + rain_mm else y ~ new_timing
    p[i] <- coef(summary(lm(fml, data = sub)))["new_timing", "Pr(>|t|)"]
  }
  p
}
set.seed(2026)
n_sims <- 200
p_mat <- matrix(0, nrow = n_sims, ncol = 16)
for (m in seq_len(n_sims)) p_mat[m, ] <- run_16(sim_bus(80))
min_p <- apply(p_mat, 1, min)
c(base_fpr = mean(p_mat[, 1] < 0.05), garden_fwer = mean(min_p < 0.05))
round(c(mean_base_p = mean(p_mat[, 1]), mean_min_p = mean(min_p)), 3)
#>    base_fpr garden_fwer 
#>       0.055       0.230
#> mean_base_p  mean_min_p 
#>       0.479       0.168
```

Look at those four numbers:

- **Baseline path** (`base_fpr = 0.055`): triggers a false alarm in `11` of `200` trials (`5.5%`), right beside the promised `5%`.
- **Best of 16 forks** (`garden_fwer = 0.230`): triggers a false alarm in `46` of `200` trials (`23.0%`), more than **four times** higher! That means `35` trials looked boring on the baseline path yet flipped "significant" somewhere in the garden.
- **Average p-values** (`mean_base_p = 0.479` vs `mean_min_p = 0.168`): on pure noise, a single test averages near `0.50` (since null p-values spread evenly between 0 and 1), whereas taking the smallest of 16 drags the average down to `0.168`.

=== step === concept
## How Each Fork Inflates the False-Positive Rate

You do not need all 16 paths for trouble to start. Adding just *one* fork already lifts the false-positive rate above 5%, and every extra fork buys more lottery tickets.

<img src="www/lesson-diagrams/The-Garden-of-Forking-Paths/fwer-growth.svg" alt="Line chart comparing family-wise false-positive rates across 1, 2, 4, 8, and 16 paths: simulated correlated bus-lane forks climb from 5.5% to 9.5%, 11.5%, 15.5%, and 23.0%, staying below the independent-test curve (5.0% to 56.0%) yet rising more than four times above the nominal 5% line." class="lesson-diagram">

Why does the amber curve (`23.0%` at 16 paths) sit below the dashed slate curve (`56.0%` for 16 independent tests: `1 - 0.95^16`, one minus the chance that all 16 stay above `0.05`)? Because all 16 bus-lane models reuse the same 80 runs, so their p-values move partly together instead of acting like fresh coin flips.

Still, **23%** is nowhere near the **5%** printed on the label.

=== step === quiz
## Order How Forking Inflates False Alarms

Put these four stages of the garden-of-forking-paths trap in the order they happen.

::reorder {"gate":true, "prompt":"Drag the four steps from start to finish.", "ok":"Exactly right. Data quirks steer the branch choice, and treating that chosen test as pre-planned hides the real false-positive rate.", "no":"Start with the true-null dataset, then notice quirks in it, pick a branch, and finally misread the p-value."}
- Start with a dataset where the new timing has zero real effect.
- Inspect the runs and spot plausible quirks (stall spikes, skew, rain, rush hour).
- Follow whichever reasonable analytic fork makes the pattern look clearer.
- Report the resulting p below 0.05 as if only one test were ever possible.
::hint What comes first: inspecting quirks, choosing a branch, or starting with the noisy trial data itself?

=== step === concept
## Even One Test Can Hide a Garden

You might think avoiding a loop saves you. It does not. Here is the subtlest point from statisticians Andrew Gelman and Eric Loken (2013), who coined "the garden of forking paths". Suppose two analysts *never* write a loop and *never* compute all 16 p-values. Each runs **exactly one** regression:

| New true-null dataset | Quirk the analyst spots | Single test they choose to run | Result |
|---|---|---|---|
| **Dataset X** | Stalled trucks happen to hit new-timing weeks | Trim top 10% delays | `p = 0.03` |
| **Dataset Y** | Heavy rain happens to hit new-timing weeks | Adjust for `rain_mm` | `p = 0.04` |

Each analyst sincerely thinks, *"I only ran one test, so my false-positive rate is 5%!"*

Wrong. Because **different random noise would have sent them down a different branch**, the analytic procedure *as a whole* still draws from 16 possible paths. Choosing **even one path conditionally on the data** carries the same hidden multiple-testing problem as running all 16 paths and picking the winner.

=== step === quiz
## Check: Which Choices Open a Fork?

Select **every** action below that opens a data-dependent forking path (even if the analyst runs only one final test).

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Spot on! Any decision made after seeing the data opens a fork. Locking your plan before looking avoids that hidden multiplicity.", "no":"Check which choices happened after peeking at the data or outcomes, versus locked in beforehand."}
- Deciding whether to trim top delays after seeing the worst five runs fell in the new-timing group.
- Switching from raw minutes to `log(delay)` after the baseline test returned `p = 0.36`.
- Locking your outlier rule, scale, rain covariate, and hour window in writing before seeing trial outcomes.
- Focusing on rush-hour runs only after the full-morning comparison looked inconclusive.
::hint Three options react to what showed up in the dataset; one option commits to a single path before peeking.

=== step === tryit
## Hands-On: Measure the Inflation Yourself

Below is a real 10-trial, 4-path slice from our 200 simulated true-null bus trials (`p_mat`, with 10 rows for trials and 4 columns for analytic paths: baseline, `+trim+log`, `+rain`, and `+peak`). Only **1** of these 10 trials (`10%`) dipped below `0.05` in column 1 (the baseline path).

Fill in the two `____` blanks to find each trial's smallest p-value (`min_p`) with `apply()`, then compute the share of trials where `min_p` is below `0.05` (`fwer`) with `mean()`.

```r
# 10 simulated true-null bus trials across 4 analytic paths
p_mat <- matrix(c(
  0.677, 0.373, 0.530, 0.477,
  0.600, 0.112, 0.095, 0.534,
  0.268, 0.362, 0.629, 0.549,
  0.753, 0.170, 0.266, 0.194,
  0.728, 0.409, 0.374, 0.681,
  0.420, 0.444, 0.254, 0.266,
  0.961, 0.459, 0.738, 0.031,
  0.674, 0.082, 0.035, 0.186,
  0.068, 0.008, 0.026, 0.026,
  0.009, 0.201, 0.447, 0.085
), nrow = 10, ncol = 4, byrow = TRUE)

# Find each trial's smallest p-value and the share below 0.05
min_p <- ____
fwer <- ____
fwer
```

::check {"regex":"^(?=[\\s\\S]*\\bmin_p\\b)(?=[\\s\\S]*\\bfwer\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->|\\bassign\\s*[(]|\\b(?:p_mat|min_p)\\s*(?:\\x5B\\x5B[^\\x5B\\x5D]{0,80}\\x5D\\x5D|\\x5B[^\\x5B\\x5D]{0,80}\\x5D)\\s*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*(p_mat|min_p|fwer)[ \\t]*(?:<-|=)(?![=])(?:(?:(?:[^#\\n\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;)|[\\s\\S]*?(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=(?:(?!(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*fwer[ \\t]*(?:<-|=)(?![=]))[\\s\\S])*(?:^|\\n)(?:(?![ \\t]*fwer[ \\t]*(?:<-|=)(?![=]))[^#\\n;]*;){0,2}[ \\t]*min_p[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*min_p[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:base::)?apply\\s*[(]\\s*(?:X\\s*=\\s*)?p_mat\\s*,\\s*(?:MARGIN\\s*=\\s*)?1L?\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?min(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|[(]\\s*(?:base::)?apply\\s*[(]\\s*(?:X\\s*=\\s*)?p_mat\\s*,\\s*(?:MARGIN\\s*=\\s*)?1L?\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?min(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*fwer[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:(?:base::)?mean\\s*[(]\\s*(?:x\\s*=\\s*)?(?:(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)|[(]\\s*(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|(?:base::)?sum\\s*[(]\\s*(?:(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)|[(]\\s*(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]\\s*/\\s*(?:(?:base::)?length\\s*[(]\\s*min_p\\s*[)]|(?:base::)?nrow\\s*[(]\\s*p_mat\\s*[)]))|[(]\\s*(?:(?:base::)?mean\\s*[(]\\s*(?:x\\s*=\\s*)?(?:(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)|[(]\\s*(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|(?:base::)?sum\\s*[(]\\s*(?:(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)|[(]\\s*(?:min_p\\s*<\\s*0?\\.050*|0?\\.050*\\s*>\\s*min_p)\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]\\s*/\\s*(?:(?:base::)?length\\s*[(]\\s*min_p\\s*[)]|(?:base::)?nrow\\s*[(]\\s*p_mat\\s*[)]))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! 4 of the 10 trials (0.4) have a path below 0.05, compared to just 1 of 10 (0.1) on the baseline column.", "no":"Use apply(p_mat, 1, min) for the row-wise minimums, then pass the comparison checking min_p below 0.05 into mean()."}
::hint For rows in apply(), the second argument is 1 (not 2, which summarizes columns), and the third argument is min.
::hint Wrap the logical test min_p < 0.05 inside mean() to count the fraction of TRUE rows.
::solution
```r
# 10 simulated true-null bus trials across 4 analytic paths
p_mat <- matrix(c(
  0.677, 0.373, 0.530, 0.477,
  0.600, 0.112, 0.095, 0.534,
  0.268, 0.362, 0.629, 0.549,
  0.753, 0.170, 0.266, 0.194,
  0.728, 0.409, 0.374, 0.681,
  0.420, 0.444, 0.254, 0.266,
  0.961, 0.459, 0.738, 0.031,
  0.674, 0.082, 0.035, 0.186,
  0.068, 0.008, 0.026, 0.026,
  0.009, 0.201, 0.447, 0.085
), nrow = 10, ncol = 4, byrow = TRUE)

# Find each trial's smallest p-value and the share below 0.05
min_p <- apply(p_mat, 1, min)
fwer <- mean(min_p < 0.05)
fwer
```

=== step === concept
## How to Walk the Garden Honestly

You can still explore your data carefully without fooling yourself or your stakeholders. Three practical habits close the trap:

1. **Fix one primary path before peeking:** set your outlier rule, scale, covariates, and window ahead of time (next: pre-registration).
2. **Label surprises as exploratory:** test any pattern spotted *after* looking on fresh runs before claiming proof.
3. **Report the whole garden:** show how many reasonable forks agree or disagree (covered later in this course: specification-curve inference).

=== step === quiz
## Check: Complete the Core Rule

Fill in the three blanks to summarize why the garden of forking paths inflates false positives.

::fill-blank {"gate":true, "prompt":"Even if you run only ___ final test, choosing that path ___ on the data quietly turns a 5% error rate into a ___ lottery.", "blanks":["one","conditionally","multiple-testing"], "bank":["one","sixteen","conditionally","randomly","multiple-testing","zero-error"], "ok":"Exactly right. Data-dependent selection is hidden multiplicity, even when your notebook shows only one final p-value.", "no":"Think back to the single-test analyst: how many final tests ran, how was the path chosen, and what hidden problem does that create?"}
::hint Remember the single-test analyst: only one regression ran at the end, steered by quirks inside the dataset.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., & Loken, E. (2013). [The garden of forking paths: Why multiple comparisons can be a problem, even when there is no "fishing expedition" or "p-hacking" and the research hypothesis was posited ahead of time](https://sites.stat.columbia.edu/gelman/research/unpublished/forking.pdf). Columbia University Department of Statistics.
- Simmons, J. P., Nelson, L. D., & Simonsohn, U. (2011). [False-Positive Psychology: Undisclosed Flexibility in Data Collection and Analysis Allows Presenting Anything as Significant](https://doi.org/10.1177/0956797611417632). *Psychological Science*, 22(11), 1359-1366.
- Steegen, S., Tuerlinckx, F., Gelman, A., & Vanpaemel, W. (2016). [Increasing Transparency Through a Multiverse Analysis](https://doi.org/10.1177/1745691616658637). *Perspectives on Psychological Science*, 11(5), 702-712.
- Wasserstein, R. L., & Lazar, N. A. (2016). [The ASA's Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108). *The American Statistician*, 70(2), 129-133.

=== step === complete
## You Can Spot the Garden Now

You can now distinguish overt p-hacking from unintentional forking paths and enumerate how four reasonable yes/no choices multiply into 16 analyses with `expand.grid()`.

Using a base-R simulation, you also measured how selecting the winning path drives a true-null false-positive rate from 5.5% to 23%, and why even a single data-dependent test carries that same hidden multiplicity.
