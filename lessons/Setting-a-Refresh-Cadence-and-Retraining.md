---
title: "Production Forecasting: Choosing how often to refit a forecast model"
description: "Compare fixed and error-triggered forecast refit policies in base R, and derive a trailing-window threshold from baseline residual noise."
keywords: "forecast retraining, refresh cadence, drift trigger, production forecasting, base R, MAE threshold"
post_type: "LESSON"
curriculum_id: "5.160.1"
webr: true
mathjax: false
course_id: "ts-production"
course_title: "Production Forecasting"
course_lesson: 1
course_total: 6
course_landing: "Production-Forecasting-Course.html"
course_prev: ""
course_next: "Monitoring-Forecast-Accuracy-Over-Time.html"
lesson_access: "free"
target_minutes: "17"
catalog_blurb: "Compare refit schedules and build a noise-calibrated drift trigger in R."
---

=== step === cover
## Choosing how often to refit a forecast model

<img src="www/lesson-scenes/Setting-a-Refresh-Cadence-and-Retraining.webp" alt="Three short kraft shipping box stacks on the left step up to three taller stacks on the right while a flat emerald guide bar stays stuck at the old low height, leaving the upper amber boxes above it" class="lesson-scene-img">

PawsBox ships weekly kibble boxes to subscribers, averaging about 500 boxes a week for over a year. You leave last year's forecast running on autopilot because weekly orders bounce gently around 500.

Then in week 61, a local vet chain starts recommending PawsBox to new puppy owners, lifting demand to roughly 560 boxes a week. If you refit the model every Monday it chases random weekly bumps; if you wait for a quarterly review, the warehouse runs short for weeks.

How do you decide when to refit a forecast model so it ignores normal noise yet reacts quickly when demand truly shifts?

=== step === concept
## The two-sided cost of refit timing

Refitting a production forecast is never free, and skipping a refit is never free either. Every scheduling rule balances a **two-sided cost**.

<img src="www/lesson-diagrams/Setting-a-Refresh-Cadence-and-Retraining/two-sided-cost.svg" alt="Three side-by-side panels comparing refitting every week with noisy jitter, error-triggered refitting that jumps once after week 61, and never refitting which leaves a wide stale-model gap" class="lesson-diagram">

In the diagram, the left panel bounces around chasing noise, the middle panel jumps cleanly once after week 61, and the right panel leaves a wide gap.

- **Refit too often:** each weekly update chases random ups and downs, raising error during calm periods and burning compute and review time on constant model churn.
- **Refit too rarely:** after a permanent **level shift** (like PawsBox jumping from 500 to 560 boxes), a frozen model repeats the old forecast and carries steady **stale-model bias**.

Instead of picking a date on a calendar, you can watch the model's own recent error and refit only when errors climb clearly past normal noise.

=== step === concept
## Simulating 100 weeks of PawsBox shipments

To test refit schedules fairly, you need a 100-week shipment history where you know the exact moment demand shifts.

Here `set.seed(42)` locks the random draws so you get the same numbers every run, and `rnorm(count, mean, sd)` draws `count` bell-curve values centered at `mean` with spread `sd`. `paste(..., collapse = ", ")` then joins values into one comma-separated line.

```r
# Simulate 100 weeks of PawsBox box shipments with a +60 shift at week 61
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))

# Peek at the first 5 calm weeks and the weeks around the shift
c(wk1_5 = paste(demand[1:5], collapse = ", "),
  wk59_63 = paste(demand[59:63], collapse = ", "))
#>                     wk1_5                   wk59_63 
#> "527, 489, 507, 513, 508" "440, 506, 553, 564, 572"
```

The first five calm weeks (`wk1_5`) hover gently around `500` boxes, while week 59 (`440` boxes) shows pure random luck producing a steep one-week drop right before the real jump. Weeks 61, 62, and 63 (`553`, `564`, `572`) climb together and stay high.

That contrast between one weird week and a lasting shift is the core test any refit rule has to pass.

=== step === quiz
## Spot the real shift

Think about the two-sided cost and the simulated PawsBox weeks (`440` in week 59, then `553`, `564`, `572` in weeks 61 to 63).

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Weekly refits chase calm noise while frozen models eat persistent bias after week 61.", "no":"Check the difference between a single random week and a lasting baseline shift, and remember extra refits can hurt calm accuracy."}
- Refitting every week chases random week-to-week bumps and creates unnecessary model churn.
- A single dip to 440 boxes in week 59 proves that baseline demand permanently dropped.
- Leaving a model frozen after week 61 produces steady stale-model bias when demand jumps to 560.
- Refitting more often always lowers forecast error during calm, stable weeks.
::hint A lasting shift keeps demand elevated across multiple weeks in a row, unlike a lone spike or dip.
::hint Extra refits on a short recent window react to random noise even when the true average has not moved.

=== step === concept
## Setting a baseline before watching for drift

Before calling any error "unusually high," you need to measure how big normal errors look. In production, you lock in a **baseline period** of calm weeks (here, weeks 1 to 20) where the model is known to fit well.

Suppose four calm weeks miss the forecast by `-12`, `+18`, `-24`, and `+10` boxes. If you average signed errors, misses cancel toward zero; taking `abs()` turns them into `12`, `18`, `24`, and `10`, giving a mean absolute error (**MAE**) of `16` boxes.

The initial forecast model is simply the **flat average of weeks 1 to 20** (`mean(demand[1:20])`). The block below computes that baseline forecast and summarizes its absolute errors.

```r
# Fit the baseline forecast on weeks 1:20 and measure normal error size
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))

base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)

round(c(base_fit = base_fit,
        mean_err = mean(base_err),
        sd_err = sd(base_err)), 2)
#> base_fit mean_err   sd_err 
#>   503.75    19.85    16.53
```

In this baseline, a typical calm week misses the forecast of `503.75` boxes by `19.85` boxes on average, with a spread (`sd_err`) of `16.53` boxes.

=== step === quiz
## Predict the error size

Before smoothing week-to-week errors into a rule, check how `abs()` changes the average error of four calm weeks.

::predict {"correct":2, "gate":true, "code":"signed <- c(-20, 20, -15, 15)\nmean(abs(signed))", "ok":"Exact. Taking abs() turns the four misses into 20, 20, 15, and 15, whose average is 17.5 boxes.", "no":"Remember abs() makes every error positive before mean() averages them, so opposite signs cannot cancel."}
- 0 boxes
- 17.5 boxes
- 20 boxes
- 70 boxes
::hint First replace every negative sign with a positive value: 20, 20, 15, and 15.
::hint Add the four positive errors (70) and divide by 4.

=== step === concept
## Smoothing single-week luck with a trailing window

Week 59 dropped to `440` boxes, which is `63.75` boxes below the `503.75` forecast. If you triggered a refit off a single week's error, that lone bad week would set off a false alarm.

Averaging the most recent **trailing window** of `w = 4` weeks solves this. Weeks 56 to 58 missed by only `2.25`, `10.25`, and `1.75` boxes, so averaging them with week 59's `63.75` gives `(2.25 + 10.25 + 1.75 + 63.75) / 4 = 19.5` boxes.

<img src="www/lesson-diagrams/Setting-a-Refresh-Cadence-and-Retraining/trailing-window-trigger.svg" alt="Line chart of PawsBox trailing 4-week MAE from week 56 to week 66 showing week 59 staying calm at 19.5 while week 63 crosses 45.0 past the 44.6 dashed threshold" class="lesson-diagram">

Notice how calm week 59 looks once averaged with weeks 56 to 58: the 4-week error stays at `19.5` boxes. When the real shift arrives in week 61, the average climbs through `29.2` (week 61) and `43.9` (week 62) and crosses the dashed `44.6` threshold at `45.0` in week 63.

Next, check how averaging shrinks spread so you can derive that `44.6` line.

=== step === concept
## How averaging shrinks spread

To place that 44.6 threshold fairly above normal 4-week noise, first check how much averaging shrinks the spread inside weeks 1 to 20.

Compare PawsBox's calm single-week errors with the averages of 4-week trailing windows inside the same baseline (`weeks 1 to 20`). Across 20 weeks, there are `20 - 4 + 1 = 17` overlapping 4-week windows: weeks `1:4`, `2:5`, and so on through `17:20`.

Single-week absolute errors bounce with a spread (`sd_err`) of `16.53` boxes. Let's compute the spread of all 17 four-week averages and compare the two side by side.

```r
# --- Setup: PawsBox demand + baseline errors ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)

# --- New step: compare single-week spread to trailing 4-week spread ---
w <- 4
roll4 <- numeric(17)  # 17 zero slots for windows 1:4 through 17:20
for (i in 1:17) {
  roll4[i] <- mean(base_err[i:(i + w - 1)])
}
round(c(single_sd = sd(base_err), roll4_sd = sd(roll4)), 2)
#> single_sd  roll4_sd 
#>     16.53      8.67
```

Averaging 4 weeks in a row cuts the spread roughly in half, from `16.53` down to `8.67` boxes, because random highs and lows partly cancel out.

That smaller spread is estimated by the **standard error** of a `w`-week average, `sd_err / sqrt(w)`, because random misses cancel partially at a square-root rate. With `w = 4`, dividing by `sqrt(w) = 2` shrinks `16.53` (unrounded) to `8.26` (close to `8.67`), rather than dividing by `w = 4` to `4.13`.

=== step === concept
## Deriving the numeric drift trigger

To stay quiet during normal noise, set the **drift trigger** `k` standard errors above the baseline average error (`mean_err`). Starting with `k = 3` gives a classic cutoff of 3 standard errors that most random calm windows stay under:

- `se_err = sd_err / sqrt(w)`
- `threshold = mean_err + k * se_err`

With `w = 4` and `k = 3`, `sqrt(4) = 2` cuts PawsBox's unrounded `sd_err` (`16.5296`, shown as `16.53`) in half to `8.2648` (`8.26` rounded). Adding `3 * 8.2648` to `mean_err` (`19.85`) gives `44.64`.

```r
# --- Setup: PawsBox demand + baseline errors ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)

# --- New step: compute standard error and drift trigger ---
w <- 4
k <- 3
se_err <- sd(base_err) / sqrt(w)
threshold <- mean(base_err) + k * se_err
round(c(se_err = se_err, threshold = threshold), 2)
#>    se_err threshold 
#>      8.26     44.64
```

The standard error formula (`8.26`) lands close to the observed 4-week spread (`8.67`) and sets PawsBox's drift trigger at `44.64` boxes.

=== step === quiz
## Estimate the threshold

Practice the formula on a clean set of numbers: a calm baseline has `mean_err = 16` boxes and `sd_err = 12` boxes. You watch a trailing window of `w = 4` weeks and pick `k = 3`.

::slider-guess {"gate":true, "min":16, "max":52, "step":1, "start":24, "answer":34, "tol":2, "label":"What is the drift trigger threshold (mean_err + k times se_err)?", "unit":" boxes", "ok":"Spot on. The standard error is 12 / sqrt(4) = 6 boxes, so 16 + 3 times 6 = 34 boxes.", "no":"First shrink sd_err by dividing by sqrt(4) = 2, then multiply that standard error by 3 and add it to 16."}
::hint Because w = 4, sqrt(w) is 2. Divide sd_err (12) by 2 to get the standard error.
::hint Multiply that standard error (6) by k (3), then add it to mean_err (16).

=== step === concept
## Test the threshold across weeks 21 to 63

Now check PawsBox's `44.64` threshold against the worst calm window (weeks 21 to 60), week 60, and the first shift weeks (61 to 63). In the loop below, `numeric(100)` pre-allocates 100 zero slots for trailing averages, and `(t - w + 1):t` picks the `w`-week trailing slice ending at week `t`.

```r
# --- Setup: PawsBox demand + baseline threshold ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
w <- 4
k <- 3
threshold <- mean(base_err) + k * (sd(base_err) / sqrt(w))

# --- New step: score trailing 4-week errors across weeks 21:63 ---
ae_frozen <- abs(demand - base_fit)
trail <- numeric(100)  # pre-allocates 100 zero slots
for (t in 21:63) {
  trail[t] <- mean(ae_frozen[(t - w + 1):t])
}
round(c(threshold = threshold, calm_max = max(trail[21:60]),
        w60 = trail[60], w61 = trail[61], w62 = trail[62], w63 = trail[63]), 2)
#> threshold  calm_max       w60       w61       w62       w63 
#>     44.64     35.38     19.50     29.25     43.88     45.00
```

Every calm 4-week window stays at or below `35.38` boxes (`calm_max`), comfortably under `44.64`. Week 60 (the last calm week) sits at `19.50`, then the shifted weeks climb sharply: `29.25` in week 61, `43.88` in week 62 (still just under the line), and `45.00` in week 63, tripping the alarm on the 3rd shifted week.

=== step === widget
## Explore the trailing error jump

Inspect PawsBox's trailing 4-week MAE from week 57 through week 66 if the model stays frozen. Press **Run this chart** to draw the dashed `44.6` threshold line, then toggle between `line` (tracing the ramp after W60) and `bar` (comparing each week's height against `44.6`).

::widget chart-plotter {"data":[{"x":"W57","y":5.9},{"x":"W58","y":4.0},{"x":"W59","y":19.5},{"x":"W60","y":19.5},{"x":"W61","y":29.2},{"x":"W62","y":43.9},{"x":"W63","y":45.0},{"x":"W64","y":65.5},{"x":"W65","y":63.5},{"x":"W66","y":69.0}],"geoms":["bar","line"],"x":"week","y":"mae","code":{"bar":"ggplot(df, aes(week, mae)) +\n  geom_col() +\n  geom_hline(yintercept = 44.6, linetype = \"dashed\")","line":"ggplot(df, aes(week, mae, group = 1)) +\n  geom_line() +\n  geom_point() +\n  geom_hline(yintercept = 44.6, linetype = \"dashed\")"}}

Notice how sharply the error separates normal noise (`W57` to `W60`, all under `20` boxes) from the shift (`W63` onward, all above `44.6`).

=== step === tryit
## Code the drift trigger in R

Replace the two `____` blanks below to compute `se_err` (using `sd()` and `sqrt()`) and `threshold` (using `mean()`, `k`, and `se_err`) from `base_err`, `w`, and `k`.

```r
# Compute the trailing-window standard error and drift trigger threshold
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
w <- 4
k <- 3

se_err <- ____
threshold <- ____
c(se_err = round(se_err, 2), threshold = round(threshold, 2))
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\r?\\n)[ \\t]*> ))(?=[\\s\\S]*\\bse_err\\b)(?=[\\s\\S]*\\bthreshold\\b)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*se_err[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*se_err[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*threshold[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*threshold[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*threshold[ \\t]*(?:<-|=)(?![=])[^\\r\\n#;]*\\bse_err\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*se_err[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*se_err[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?sd[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:stats::)?sd[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:w|4)[ \\t]*[)]|[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:w|4)[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:stats::)?sd[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:w|4)[ \\t]*[)]|[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:w|4)[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*threshold[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))|[(][ \\t]*(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))[ \\t]*[)])|(?:(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))|[(][ \\t]*(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))|[(][ \\t]*(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))[ \\t]*[)])|(?:(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))|[(][ \\t]*(?:(?:k|[(][ \\t]*k[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:se_err|[(][ \\t]*se_err[ \\t]*[)])|(?:se_err|[(][ \\t]*se_err[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:k|[(][ \\t]*k[ \\t]*[)]))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*base_err[ \\t]*[)][ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean work. Your code derives se_err = 8.26 and threshold = 44.64 directly from the baseline residuals.", "no":"Check both formulas: divide sd(base_err) by sqrt(w) for se_err, then add k times se_err to mean(base_err) for threshold."}
::hint For se_err, divide the standard deviation of base_err by the square root of the window size w.
::hint For threshold, start with mean(base_err) and add k multiplied by se_err.
::solution
```r
# Compute the trailing-window standard error and drift trigger threshold
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
w <- 4
k <- 3

se_err <- sd(base_err) / sqrt(w)
threshold <- mean(base_err) + k * se_err
c(se_err = round(se_err, 2), threshold = round(threshold, 2))
```

=== step === concept
## Building the four refit policies

Now compare four scheduling rules over the 80 evaluation weeks (weeks 21 to 100). To keep the comparison strictly fair, every policy uses the exact same refit recipe whenever it updates: the average of the last 4 observed weeks. Only **when** it refits changes.

- **Never refit:** keep the week-20 baseline fit (`503.75`) frozen for all 80 weeks.
- **Every week:** refit after every single week using the last 4 weeks (`80` total refits).
- **Quarterly (every 13 weeks):** refit on a fixed calendar after weeks `33, 46, 59, 72, 85, 98` (starting 13 weeks after week 20, `6` total refits).
- **Error-triggered:** check the trailing 4-week MAE after each week, and refit only when it crosses `threshold` after a 4-week **cooldown** following the previous refit.

Without that 4-week cooldown, week 64's trailing window still holds weeks 61 to 63's old pre-refit errors and triggers again immediately.

For each week `t`, always predict week `t` **before** seeing `demand[t]`, so no policy ever peeks into the future.

=== step === quiz
## Match each policy to its tradeoff

Pair each refit policy with the tradeoff it creates on PawsBox shipments.

::match {"gate":true, "prompt":"Match each refit policy on the left with its main behavior on the right:", "pairs":[["Never refit","Zero churn, but carries heavy stale-model bias after week 61"],["Every week","Tracks shifts fast, but chases calm noise with 80 refits"],["Quarterly calendar","Predictable schedule, but waits blindly if a shift hits mid-quarter"],["Error-triggered","Stays quiet on normal noise, then refits once errors cross threshold"]], "ok":"All four matched. Each policy trades off forecast error, reaction speed, and refit churn differently.", "no":"Think about what happens to each rule during calm weeks and right after week 61."}
::hint Compare which policies react to calendar dates, which react to every bump, and which react only to sustained errors.
::hint A calendar rule can refit right before a shift and then wait nearly a full quarter to notice it.

=== step === concept
## Run Never-refit and Every-week policies

Start with the two extremes on PawsBox weeks 21 to 100. Split MAE into calm weeks (`21:60`) and shifted weeks (`61:100`) so both sides of the cost are visible at once.

For `p_every`, `demand[(t - 4):(t - 1)]` takes the 4 weeks strictly before week `t`, avoiding peeking at the value being forecast. Because `p_never` and `p_every` store weeks 21 to 100 in slots `1:80`, slots `1:40` align with calm weeks `21:60` and `41:80` with shifted weeks `61:100`.

```r
# Score Never-refit and Every-week policies on weeks 21:100
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])

p_never <- rep(base_fit, 80)  # repeats baseline 80 times
p_every <- numeric(80)
for (i in 1:80) {
  t <- 20 + i
  p_every[i] <- mean(demand[(t - 4):(t - 1)])
}

data.frame(
  policy = c("Never refit", "Every week"),
  mae = round(c(mean(abs(demand[21:100] - p_never)), mean(abs(demand[21:100] - p_every))), 1),
  calm_mae = round(c(mean(abs(demand[21:60] - p_never[1:40])), mean(abs(demand[21:60] - p_every[1:40]))), 1),
  shift_mae = round(c(mean(abs(demand[61:100] - p_never[41:80])), mean(abs(demand[61:100] - p_every[41:80]))), 1),
  refits = c(0, 80)
)
#>        policy  mae calm_mae shift_mae refits
#> 1 Never refit 37.6     16.6      58.6      0
#> 2  Every week 19.8     19.1      20.4     80
```

Across all 80 weeks, overall `mae` strongly favors **every week** (`19.8` vs `37.6`), yet both extremes hurt on one side. During calm weeks, refitting **every week** scores `19.1` MAE vs `16.6` for never refitting, because chasing noise hurts. From week 61 onward (weeks 61 to 100), **never refitting** gets crushed at `58.6` MAE vs `20.4`.

=== step === concept
## Add Quarterly cadence and compare all three

Now add a fixed **Quarterly** calendar schedule. The modulo operator `%%` returns a remainder, so `(t - 20) %% 13 == 0` fires every 13th week after week 20 (weeks `33, 46, 59, 72, 85, 98`).

Inside the same `for (i in 1:80)` loop, `mean(demand[(t - 3):t])` uses the 4 weeks through `t` *after* week `t` finishes, ready for week `t + 1`.

```r
# --- Setup: PawsBox demand + baseline fit ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])

# --- New step: Quarterly (every 13w) on weeks 21:100 ---
p_q <- numeric(80)
fit_q <- base_fit
q_refits <- 0
for (i in 1:80) {
  t <- 20 + i
  p_q[i] <- fit_q
  if ((t - 20) %% 13 == 0) {
    fit_q <- mean(demand[(t - 3):t])
    q_refits <- q_refits + 1
  }
}
data.frame(
  policy = "Quarterly (13w)",
  mae = round(mean(abs(demand[21:100] - p_q)), 1),
  calm_mae = round(mean(abs(demand[21:60] - p_q[1:40])), 1),
  shift_mae = round(mean(abs(demand[61:100] - p_q[41:80])), 1),
  refits = q_refits
)
#>            policy  mae calm_mae shift_mae refits
#> 1 Quarterly (13w) 26.5     18.5      34.5      6
```

Compare all three policies side by side:

| Policy | Overall MAE | Calm MAE (21-60) | Shift MAE (61-100) | Total refits |
| --- | ---: | ---: | ---: | ---: |
| Never refit | 37.6 | 16.6 | 58.6 | 0 |
| Every week | 19.8 | 19.1 | 20.4 | 80 |
| Quarterly (13w) | 26.5 | 18.5 | 34.5 | 6 |

In calm weeks, `calm_mae` stays lowest for **Never refit** (`16.6`), with **Quarterly** at `18.5` and **Every week** worst at `19.1`. After the shift, `shift_mae` flips: `58.6` (Never) vs `20.4` (Every week) vs `34.5` (Quarterly, stuck stale after refitting at week 59 until week 72).

=== step === concept
## Adding the error-triggered policy

Now add the fourth policy using the `threshold` (`44.64`) derived from weeks 1 to 20. Inside the loop, record each week's error after predicting it, and refit only when at least `w = 4` weeks have passed since the last refit and the trailing 4-week MAE exceeds `threshold`.

Unlike `numeric(100)`, which pre-allocates 100 zero slots indexed by week `t`, `trig_weeks <- integer(0)` starts at length 0 because you do not know in advance how many refits will fire. `c(base_err, numeric(80))` packs the 20 baseline errors ahead of 80 zero slots for weeks 21 to 100.

```r
# --- Setup: PawsBox demand + baseline threshold ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
w <- 4
threshold <- mean(base_err) + 3 * (sd(base_err) / sqrt(w))

# --- New step: adaptive error-triggered refit policy on weeks 21:100 ---
fit_tr <- base_fit
p_tr <- numeric(100)
trig_weeks <- integer(0)
ae_tr <- c(base_err, numeric(80))
last_refit <- 0

for (t in 21:100) {
  p_tr[t] <- fit_tr
  ae_tr[t] <- abs(demand[t] - fit_tr)
  # && requires both cooldown passed and window error > threshold
  if (t - last_refit >= w && mean(ae_tr[(t - w + 1):t]) > threshold) {
    fit_tr <- mean(demand[(t - w + 1):t])
    trig_weeks <- c(trig_weeks, t)
    last_refit <- t
  }
}

e_tr <- abs(demand[21:100] - p_tr[21:100])
round(c(mae = mean(e_tr), calm = mean(e_tr[1:40]), shift = mean(e_tr[41:80]),
        refits = length(trig_weeks), week = trig_weeks, new_fit = fit_tr), 1)
#>     mae    calm   shift  refits    week new_fit 
#>    19.3    16.6    21.9     1.0    63.0   548.8
```

Because `e_tr` stores the 80 evaluation errors for weeks 21 to 100, `e_tr[1:40]` covers calm weeks 21 to 60 and `e_tr[41:80]` covers shifted weeks 61 to 100.

Across all 80 evaluation weeks, the error-triggered policy achieves `mae = 19.3` (`calm = 16.6`, `shift = 21.9`) with `refits = 1.0` firing once at `week = 63.0`. Its updated forecast `new_fit = 548.8` sits slightly below `560` because the 4-week window (`demand[60:63]`) still includes one calm week (`506`).

=== step === quiz
## Why the triggered policy kept both sides low

With threshold `44.64` and a 4-week cooldown, why did the error-triggered policy stay at `16.6` calm MAE while cutting shifted MAE from `58.6` down to `21.9`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Every calm trailing window stayed under 44.64 so the fit never chased noise, then one refit at week 63 adapted to the shift.", "no":"Look at refits = 1.0 and week = 63.0: the policy stayed frozen through all calm weeks, then updated once after week 61."}
- It refit every week during calm periods and switched to a frozen model after week 61.
- No calm 4-week window crossed 44.64, so it stayed frozen until the shift tripped a single refit at week 63.
- It lowered the threshold to 16.6 after week 61 so every single bump triggered an update.
- It skipped the 4-week cooldown and refit repeatedly at weeks 63, 64, and 65.
::hint Check refits = 1.0 and week = 63.0 in the output above.
::hint Matching Never-refit during calm weeks means the model did not change at all before week 61.

=== step === concept
## Comparing all four refit policies

Put all four scheduling rules side by side across the 80 evaluation weeks (weeks 21 to 100):

| Policy | Overall MAE | Calm MAE (21-60) | Shift MAE (61-100) | Total refits |
| --- | ---: | ---: | ---: | ---: |
| Never refit | 37.6 | 16.6 | 58.6 | 0 |
| Every week | 19.8 | 19.1 | 20.4 | 80 |
| Quarterly (13w) | 26.5 | 18.5 | 34.5 | 6 |
| Error-triggered (k = 3) | 19.3 | 16.6 | 21.9 | 1 |

The error-triggered policy achieves the **lowest overall MAE** (`19.3`) with just **1 refit**, matching the frozen model's calm accuracy (`16.6`) while cutting shifted error nearly down to Every week's `20.4` without 80 noisy updates.

Fixed schedules force a compromise: Every week pays churn and noise during calm stretches, while Quarterly waits blindly after refitting at week 59 until week 72. Watching recent error avoids both traps on this history.

=== step === quiz
## Trace the triggered policy

Place the four steps of a weekly error-triggered monitoring loop in their exact order so the model never peeks at week `t`.

::reorder {"gate":true, "prompt":"Drag or use arrows to order one week of the error-triggered loop:", "ok":"Exact order. Forecasting first prevents peeking into the future, and the cooldown check prevents back-to-back refits on the same noisy week.", "no":"Start with making the prediction before seeing the actual shipment count, then measure error, average the window, and decide whether to refit."}
- Forecast week t using the current model fit.
- Observe actual demand for week t and record its absolute error.
- Average the last w absolute errors and compare the mean to threshold.
- Refit on the last w weeks only if the average exceeds threshold and cooldown has passed.
::hint You cannot compute week t's error until you have both the forecast and the actual demand.
::hint Refitting happens last, preparing the updated model for week t + 1.

=== step === concept
## Three small helpers for scoring a trigger

So far we tested `k = 3`; before comparing `k = 1` through `k = 4`, look at three small base R helpers that score each run cleanly.

First, `which()` returns the **positions** where a test is `TRUE`, not the values themselves. Trace it on three example trigger weeks, `rt <- c(43, 61, 65)`:

```r
# Trace which() step by step on three example trigger weeks
rt <- c(43, 61, 65)
which(rt > 60)
#> [1] 2 3
which(rt > 60)[1]
#> [1] 2
rt[which(rt > 60)[1]]
#> [1] 61
```

`which(rt > 60)` finds positions `2` and `3`, `[1]` keeps the first matching position (`2`), and `rt[2]` looks up the week stored there (`61`).

- `sum(condition)` counts `TRUE` entries (`TRUE` is `1`, `FALSE` is `0`), so `sum(rt <= 60)` counts `1` calm-week false alarm in `c(43, 61, 65)`.
- `out <- data.frame()` starts an empty table, and `rbind(out, data.frame(...))` stacks one new summary row onto it for each `k`.
- As in the first simulation block, `paste(rt, collapse = ", ")` joins the trigger weeks in `rt` with commas.

=== step === concept
## Wrapping the loop in a reusable function

So far we wrote the error-triggered loop inline for one cutoff (`k = 3`). To test several values of `k` without copying the whole loop four times, wrap it in `function(k, demand, w = 4)`.

In R, a function gives a block of code a name and **automatically returns its last expression** (here, the one-row summary table). Setting `w = 4` as a default means `run_trigger(3, demand)` uses a 4-week window automatically, and looping `for (t in 21:100)` indexes both `demand[t]` and `p_tr[t]` by week number directly.

```r
# --- Setup: PawsBox demand ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))

# --- New step: wrap the error-triggered loop in run_trigger() ---
run_trigger <- function(k, demand, w = 4) {
  base_fit <- mean(demand[1:20])
  base_err <- abs(demand[1:20] - base_fit)
  thr <- mean(base_err) + k * (sd(base_err) / sqrt(w))
  fit_tr <- base_fit
  p_tr <- numeric(100)
  trig <- integer(0)
  ae_tr <- c(base_err, numeric(80))
  last_refit <- 0
  for (t in 21:100) {
    p_tr[t] <- fit_tr
    ae_tr[t] <- abs(demand[t] - fit_tr)
    if (t - last_refit >= w && mean(ae_tr[(t - w + 1):t]) > thr) {
      fit_tr <- mean(demand[(t - w + 1):t])
      trig <- c(trig, t)
      last_refit <- t
    }
  }
  data.frame(k = k, thr = round(thr, 1),
             mae = round(mean(abs(demand[21:100] - p_tr[21:100])), 1),
             refits = length(trig), false_alarms = sum(trig <= 60),
             first_shift_wk = trig[which(trig > 60)[1]],
             refit_wks = paste(trig, collapse = ", "))
}
run_trigger(3, demand)
#>   k  thr  mae refits false_alarms first_shift_wk refit_wks
#> 1 3 44.6 19.3      1            0             63        63
```

Calling `run_trigger(3, demand)` reproduces the exact `k = 3` result: threshold `44.6`, `mae = 19.3`, `refits = 1`, `false_alarms = 0`, and `first_shift_wk = 63`.

=== step === concept
## Tuning k: comparing cutoffs from 1 to 4

Choosing `k = 3` worked cleanly, so check what happens if you make the trigger twitchier (`k = 1` or `2`) or stricter (`k = 4`) on the same PawsBox history.

With `run_trigger()` in the setup block, the sweep loop calls it once for each `k` from `1` to `4` and stacks the summary rows into `out` with `rbind()`.

```r
# --- Setup: PawsBox demand + run_trigger() ---
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))

run_trigger <- function(k, demand, w = 4) {
  base_fit <- mean(demand[1:20])
  base_err <- abs(demand[1:20] - base_fit)
  thr <- mean(base_err) + k * (sd(base_err) / sqrt(w))
  fit_tr <- base_fit
  p_tr <- numeric(100)
  trig <- integer(0)
  ae_tr <- c(base_err, numeric(80))
  last_refit <- 0
  for (t in 21:100) {
    p_tr[t] <- fit_tr
    ae_tr[t] <- abs(demand[t] - fit_tr)
    if (t - last_refit >= w && mean(ae_tr[(t - w + 1):t]) > thr) {
      fit_tr <- mean(demand[(t - w + 1):t])
      trig <- c(trig, t)
      last_refit <- t
    }
  }
  data.frame(k = k, thr = round(thr, 1),
             mae = round(mean(abs(demand[21:100] - p_tr[21:100])), 1),
             refits = length(trig), false_alarms = sum(trig <= 60),
             first_shift_wk = trig[which(trig > 60)[1]],
             refit_wks = paste(trig, collapse = ", "))
}

# --- New step: sweep k = 1 to 4 ---
out <- data.frame()
for (k in 1:4) {
  out <- rbind(out, run_trigger(k, demand))
}
out
#>   k  thr  mae refits false_alarms first_shift_wk                  refit_wks
#> 1 1 28.1 21.2      7            4             61 21, 25, 39, 43, 61, 65, 98
#> 2 2 36.4 19.2      2            0             62                     62, 66
#> 3 3 44.6 19.3      1            0             63                         63
#> 4 4 52.9 18.5      1            0             64                         64
```

With `k = 1`, the trigger sets off **4 false alarms** during calm weeks and racks up `7` refits. At `k = 2`, both refits occur after the shift (week 62 and a catch-up refit at week 66, because week 62's 4-week window still held calm weeks 59 to 60, `440` and `506`), leaving `0` false alarms.

At `k = 3`, it scores `19.3` MAE with just `1` refit at week `63`. On this single seed, `k = 4` waits one extra week (`first_shift_wk = 64` instead of `63`), which flushes week 60 (`506`) out of the 4-week window and nudges MAE down to `18.5`.

=== step === tryit
## Test a drift trigger for alarms and delay

Complete the two `____` blanks below to count how many calm-week trailing windows (`21:60`) exceed `threshold` and find which position in `shift_trail` (`61:66`) crosses `threshold` first. To keep this coding check short and focused on `sum()` and `which(...)[1]`, it runs directly on the frozen model's errors (`ae_frozen`) rather than the adaptive refit loop.

```r
# Count false alarms during calm weeks and find the first shift hit
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
ae_frozen <- abs(demand - base_fit)
w <- 4
threshold <- mean(base_err) + 3 * (sd(base_err) / sqrt(w))

calm_trail <- numeric(40)
for (i in 1:40) {
  t <- 20 + i
  calm_trail[i] <- mean(ae_frozen[(t - w + 1):t])
}
shift_trail <- numeric(6)
for (i in 1:6) {
  t <- 60 + i
  shift_trail[i] <- mean(ae_frozen[(t - w + 1):t])
}

calm_alarms <- sum(____)
first_hit <- which(____)[1]
c(calm_alarms = calm_alarms, first_shift_week = 60 + first_hit)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\r?\\n)[ \\t]*> ))(?=[\\s\\S]*\\bcalm_alarms\\b)(?=[\\s\\S]*\\bfirst_hit\\b)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*calm_alarms[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*calm_alarms[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*first_hit[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*first_hit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*calm_alarms[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:calm_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*calm_trail)|[(][ \\t]*(?:calm_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*calm_trail)[ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:calm_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*calm_trail)|[(][ \\t]*(?:calm_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*calm_trail)[ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*first_hit[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?which[ \\t]*[(][ \\t]*(?:(?:shift_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*shift_trail)|[(][ \\t]*(?:shift_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*shift_trail)[ \\t]*[)])[ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D|[(][ \\t]*(?:base::)?which[ \\t]*[(][ \\t]*(?:(?:shift_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*shift_trail)|[(][ \\t]*(?:shift_trail[ \\t]*>=?[ \\t]*threshold|threshold[ \\t]*<=?[ \\t]*shift_trail)[ \\t]*[)])[ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Verified. Zero false alarms across all 40 calm weeks, and the shift is caught at week 63 (index 3).", "no":"Use the greater-than comparison against threshold inside sum() for calm_trail and inside which(...)[1] for shift_trail."}
::hint Inside sum(), test which entries of calm_trail are greater than threshold.
::hint Inside which(...)[1], test which entries of shift_trail are greater than threshold.
::solution
```r
# Count false alarms during calm weeks and find the first shift hit
set.seed(42)
demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
base_fit <- mean(demand[1:20])
base_err <- abs(demand[1:20] - base_fit)
ae_frozen <- abs(demand - base_fit)
w <- 4
threshold <- mean(base_err) + 3 * (sd(base_err) / sqrt(w))

calm_trail <- numeric(40)
for (i in 1:40) {
  t <- 20 + i
  calm_trail[i] <- mean(ae_frozen[(t - w + 1):t])
}
shift_trail <- numeric(6)
for (i in 1:6) {
  t <- 60 + i
  shift_trail[i] <- mean(ae_frozen[(t - w + 1):t])
}

calm_alarms <- sum(calm_trail > threshold)
first_hit <- which(shift_trail > threshold)[1]
c(calm_alarms = calm_alarms, first_shift_week = 60 + first_hit)
```

=== step === concept
## Tracking false alarms and delay on one run

On seed 42, k = 3 had zero false alarms and k = 4 looked best, but one lucky seed proves very little.

Before running `250` random futures, wrap one 100-week simulation (`w = 4`) into a small helper `score_run(k, w = 4)` that returns calm **false alarms** (`fa`, any trigger at or before week `60`) and post-shift **delay** (`t - 60` for the first trigger after week `60`).

Unlike `run_trigger()`, `score_run()` skips storing weekly predictions (`p_tr`) because we only measure alarms and delay, and it draws a fresh `demand` inside so each of the 250 random futures gets its own shipment series.

Starting `delay <- NA` lets `is.na(delay)` lock in only the first post-shift trigger while keeping a clean missing value if a run never fires after week 60.

```r
# --- New step: wrap one false-alarm and delay run in score_run() ---
score_run <- function(k, w = 4) {
  demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
  base_fit <- mean(demand[1:20])
  base_err <- abs(demand[1:20] - base_fit)
  thr <- mean(base_err) + k * (sd(base_err) / sqrt(w))
  ae <- c(base_err, numeric(80))
  last_refit <- 0
  fit <- base_fit
  fa <- 0
  delay <- NA
  for (t in 21:100) {
    ae[t] <- abs(demand[t] - fit)
    if (t - last_refit >= w && mean(ae[(t - w + 1):t]) > thr) {
      if (t <= 60) fa <- fa + 1
      if (t > 60 && is.na(delay)) delay <- t - 60
      fit <- mean(demand[(t - w + 1):t])
      last_refit <- t
    }
  }
  c(false_alarms = fa, delay = delay)
}

set.seed(99)
score_run(3)
#> false_alarms        delay 
#>            0            3
```

On this single simulated history (`set.seed(99)`), `k = 3` triggers `0` false alarms during calm weeks `21:60` and catches the week-61 shift with a delay of `3` weeks (at week `63`).

=== step === concept
## Running 250 random futures for k = 3

One simulated history is not enough to judge `k = 3`. Repeat `score_run(3)` 250 times (`for (r in 1:250)`) to see its typical false-alarm count and shift-detection delay. Repeating a random simulation many times like this is a **Monte Carlo** check.

Inside the loop, `res <- score_run(3)` saves both numbers so `res[1]` fills `fas[r]` and `res[2]` fills `dels[r]`. Then `mean(fas == 0)` gives the share of runs with zero false alarms (`TRUE = 1`, `FALSE = 0`), and `na.rm = TRUE` skips any run that never fired after week 60.

```r
# --- Setup: reuse score_run() from the previous slide ---
score_run <- function(k, w = 4) {
  demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
  base_fit <- mean(demand[1:20])
  base_err <- abs(demand[1:20] - base_fit)
  thr <- mean(base_err) + k * (sd(base_err) / sqrt(w))
  ae <- c(base_err, numeric(80))
  last_refit <- 0
  fit <- base_fit
  fa <- 0
  delay <- NA
  for (t in 21:100) {
    ae[t] <- abs(demand[t] - fit)
    if (t - last_refit >= w && mean(ae[(t - w + 1):t]) > thr) {
      if (t <= 60) fa <- fa + 1
      if (t > 60 && is.na(delay)) delay <- t - 60
      fit <- mean(demand[(t - w + 1):t])
      last_refit <- t
    }
  }
  c(false_alarms = fa, delay = delay)
}

# --- New step: repeat score_run(3) 250 times ---
set.seed(99)
fas <- numeric(250)
dels <- numeric(250)
for (r in 1:250) {
  res <- score_run(3)
  fas[r] <- res[1]
  dels[r] <- res[2]
}
c(avg_false_40wk = round(mean(fas), 2),
  pct_zero_false = round(100 * mean(fas == 0), 1),
  avg_delay_wk = round(mean(dels, na.rm = TRUE), 1))
#> avg_false_40wk pct_zero_false   avg_delay_wk 
#>           0.74          66.40           2.30
```

At `k = 3`, runs average `0.74` false alarms across 40 calm weeks (`0.74 / 40 = 1.85%`, under `2%` per week), `66.4%` of runs stay completely quiet before week 61, and the shift is caught in `2.3` weeks on average.

=== step === quiz
## Quick check: reading the k = 3 simulation

In 250 simulated futures (40 calm monitoring weeks from week 21 to 60), `k = 3` returned `avg_false_40wk = 0.74`, `pct_zero_false = 66.4%`, and `avg_delay_wk = 2.3`. What does `pct_zero_false = 66.4%` mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact. Across 250 simulated 40-week calm stretches, roughly two-thirds stayed quiet while about one-third still raised at least one false alarm.", "no":"Remember pct_zero_false measures the share of 40-week calm runs with zero false alarms, not a per-week rate or a missed-shift rate."}
- Every individual calm week has a 66.4% chance of firing a false alarm.
- Roughly 2 in 3 simulated 40-week calm runs had zero false alarms, while about 1 in 3 still saw at least one.
- About 66.4% of real week-61 shifts went completely undetected by the trigger.
- Setting k = 3 guarantees zero false alarms during calm periods.
::hint Check what fas == 0 tests: a single run having zero false alarms across all 40 calm weeks.
::hint If 66.4% of runs had zero false alarms, the remaining 33.6% (about 1 in 3) had one or more.

=== step === concept
## Comparing k = 1 to 4 across 250 futures

Now wrap that exact 250-run loop inside `for (k in 1:4)` to compare all four strictness dials side by side. Resetting `set.seed(99)` inside the `k` loop hands every `k` the exact same 250 random histories, and `mc <- rbind(...)` stacks one summary row per `k`.

```r
# --- Setup: reuse score_run() ---
score_run <- function(k, w = 4) {
  demand <- round(c(rnorm(60, 500, 20), rnorm(40, 560, 20)))
  base_fit <- mean(demand[1:20])
  base_err <- abs(demand[1:20] - base_fit)
  thr <- mean(base_err) + k * (sd(base_err) / sqrt(w))
  ae <- c(base_err, numeric(80))
  last_refit <- 0
  fit <- base_fit
  fa <- 0
  delay <- NA
  for (t in 21:100) {
    ae[t] <- abs(demand[t] - fit)
    if (t - last_refit >= w && mean(ae[(t - w + 1):t]) > thr) {
      if (t <= 60) fa <- fa + 1
      if (t > 60 && is.na(delay)) delay <- t - 60
      fit <- mean(demand[(t - w + 1):t])
      last_refit <- t
    }
  }
  c(false_alarms = fa, delay = delay)
}

# --- New step: compare k = 1 to 4 across 250 identical futures ---
mc <- data.frame()
for (k in 1:4) {
  set.seed(99)  # identical 250 histories for every k
  fas <- numeric(250)
  dels <- numeric(250)
  for (r in 1:250) {
    res <- score_run(k)
    fas[r] <- res[1]
    dels[r] <- res[2]
  }
  mc <- rbind(mc, data.frame(
    k = k, avg_false_40wk = round(mean(fas), 2),
    pct_zero_false = round(100 * mean(fas == 0), 1),
    avg_delay_wk = round(mean(dels, na.rm = TRUE), 1)
  ))
}
mc
#>   k avg_false_40wk pct_zero_false avg_delay_wk
#> 1 1           4.15            7.2          1.8
#> 2 2           1.78           38.8          1.9
#> 3 3           0.74           66.4          2.3
#> 4 4           0.28           85.6          2.6
```

At `k = 1`, nearly every run raises false alarms (`4.15` false alarms per 40 calm weeks; only `7.2%` stay quiet; `1.8`-week delay). Moving to `k = 3` cuts false alarms to `0.74` (`66.4%` quiet, `2.3` weeks), and `k = 4` lowers them further to `0.28` (`85.6%` quiet) while average delay edges up to `2.6` weeks.

=== step === concept
## Why k = 3 still triggers occasional false alarms

At `k = 3`, calm runs still average `0.74` false alarms per 40 weeks, leaving `66.4%` of runs completely quiet. Two effects explain why that rate is not literally zero:

- **Small baseline window (20 weeks):** Estimating `mean_err` and `sd_err` from just 20 baseline weeks occasionally underestimates the true error spread on a given run, placing the threshold slightly low.
- **Multiple looks (40 overlapping windows):** Checking a trailing 4-week window every single week from week 21 to 60 gives random calm-period noise 40 separate chances to poke above the line.

Raising `k` to `4` pushes zero-false-alarm runs up to `85.6%`, at the cost of a small jump in detection delay from `2.3` to `2.6` weeks.

=== step === quiz
## Summarize the k tradeoff

Complete the sentence using the Monte Carlo results you just saw.

::fill-blank {"gate":true, "prompt":"Raising k from 1 to 4 (k = 1: 4.15 false alarms, 1.8 wk delay; k = 4: 0.28 false alarms, 2.6 wk delay) makes the drift trigger ___ to fire, which cuts false alarms during calm weeks but slightly increases detection ___ after a real shift.", "blanks":["harder","delay"], "bank":["harder","delay","faster","bias","churn","noise"], "ok":"Exactly right. A higher k buys fewer false alarms at the small cost of waiting slightly longer after a genuine shift.", "no":"Compare k = 1 (4.15 false alarms, 1.8 wk delay) against k = 4 (0.28 false alarms, 2.6 wk delay)."}
::hint Going from k = 1 to k = 4 pushes the threshold line higher, so calm noise crosses it less often.
::hint Moving from 1.8 weeks to 2.6 weeks means a slightly longer wait before catching the real shift.

=== step === quiz
## When should you refit?

Your subscription forecast averages `15` boxes of absolute error per week (`sd = 12`) over a calm baseline. Using `w = 4` and `k = 3`, one holiday promo week misses by `55` boxes, lifting the 4-week trailing average error to `25` boxes. What should your trigger policy do?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. With w = 4 and k = 3, the threshold is 15 + 3 times (12 / 2) = 33 boxes. Wait because 25 stays comfortably below 33.", "no":"Compute threshold = 15 + 3 times (12 / sqrt(4)) = 33 boxes, then compare the 4-week average error (25) against 33."}
- Refit immediately because a single week missed by 55 boxes.
- Wait and keep the current model because the 4-week average of 25 stays below the 33-box threshold.
- Switch to refitting every week for the rest of the year.
- Lower k to 1 so single-week holiday spikes always trigger a refit.
::hint Calculate se_err = 12 / sqrt(4), then plug it into 15 + 3 times se_err.
::hint The trailing-window trigger compares the 4-week average (25), not the lone 55-box week, against the threshold.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice, 3rd ed., Forecast Accuracy](https://otexts.com/fpp3/accuracy.html) - MAE and residual-based error metrics.
- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice, 3rd ed., Time Series Cross-Validation](https://otexts.com/fpp3/tscv.html) - evaluating forecasts without peeking into future observations.
- NIST/SEMATECH [e-Handbook of Statistical Methods, Control Charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm) - the logic behind setting k-sigma limits from baseline process noise.
- R Core Team [R Stats Package Reference: The Normal Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html) - documentation for rnorm and simulation helpers used here.

=== step === complete
## Ready to set a refresh rule

You simulated a 100-week shipment series with a week-61 level shift and compared four refit policies side by side on MAE and refit count.

You also derived the trailing-window drift trigger (`mean_err + k * sd_err / sqrt(w)`) from baseline absolute errors. Across 250 random runs, you verified how `k` trades off calm-period false alarms against detection delay.

From here, monitoring forecast accuracy over time extends this single threshold into ongoing control charts and dedicated drift detectors.
