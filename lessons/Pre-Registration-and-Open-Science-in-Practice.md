---
title: "Meta-Analysis and Defensible Reporting Lesson 7: Pre-Registration and Open Science"
description: "Lock analysis plans before data arrive, keep confirmatory and exploratory results separate, log deviations openly, and pair pre-registration with Registered Reports and open data."
keywords: "pre-registration, open science, registered reports, protocol deviation, confirmatory vs exploratory, multiple testing, file drawer, base R"
mathjax: false
webr: true
curriculum_id: "4.160.7"
post_type: "LESSON"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: 7
course_total: 10
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "The-Garden-of-Forking-Paths.html"
course_next: "A-Manuscript-That-Rebuilds-Itself.html"
lesson_access: "pro"
catalog_blurb: "Lock analysis plans early, log deviations openly, and close the file drawer"
target_minutes: "12"
---

=== step === cover
## Pre-Registration and Open Science

<img src="www/lesson-scenes/Pre-Registration-and-Open-Science-in-Practice.webp" alt="Two-tier wooden greenhouse bench holding six identical terracotta pots under drip-irrigation nozzles: five pots hold plain kraft-tan sprouts while one lower pot stands singled out inside an amber arch with lush emerald leaves and a single water droplet" class="lesson-scene-img">

Maya runs a commercial tomato greenhouse and wants to know if moisture-sensor drip lines use less water than fixed morning timers. Over four weeks she tests both systems across six greenhouse bays, and overall the water meters look nearly identical.

Disappointed, she splits the records by bay and checks each one separately. Bay 4 shows a sharp drop in water use (p = 0.03), so she puts moisture sensors in every bay based on Bay 4. Next season, her water bill does not move at all.

Why did a bay that looked convincing on the spreadsheet fail next season, and how can you lock a study plan so luck cannot fool you twice?

=== step === concept
## Build Maya's 120-Tray Dataset

To see how Bay 4 fooled Maya, simulate her 120-tray greenhouse layout: 120 trays total, 20 trays per bay across 6 bays, split into 10 timer and 10 sensor trays in each bay. Neither watering system (or arm) has any real advantage here: both average 24 liters per tray per week with a standard deviation of 3 liters.

The code uses `set.seed(487)` so everyone gets the exact same simulated draws, and `rep()` to repeat bay and arm labels into the full 120-row table.

```r
# Build Maya's 120-tray greenhouse dataset with zero true difference
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
head(trays, 4)
#>   tray bay   arm liters
#> 1    1   1 timer  24.95
#> 2    2   1 timer  26.24
#> 3    3   1 timer  20.46
#> 4    4   1 timer  28.82
table(trays$bay, trays$arm)
#>    
#>     sensor timer
#>   1     10    10
#>   2     10    10
#>   3     10    10
#>   4     10    10
#>   5     10    10
#>   6     10    10
```

`head(trays, 4)` confirms the first four tray records, and `table(trays$bay, trays$arm)` verifies that every one of the 6 bays holds 10 sensor trays and 10 timer trays.

=== step === concept
## One Overall Test vs. Six Separate Bay Tests

Now run the same two checks Maya ran. First, `t.test(liters ~ arm, data = trays)` runs R's default two-sample Welch t-test (which allows unequal group spreads) across all 120 trays combined.

Second, `numeric(6)` creates six empty slots so a `for` loop can store one separate bay p-value per bay.

```r
# Compare one overall Welch t-test against six separate bay tests
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
p_all <- t.test(liters ~ arm, data = trays)$p.value
p_bays <- numeric(6)
for (b in 1:6) {
  sub <- trays[trays$bay == b, ]
  p_bays[b] <- t.test(liters ~ arm, data = sub)$p.value
}
round(c(overall = p_all, bay = p_bays), 3)
#> overall    bay1    bay2    bay3    bay4    bay5    bay6
#>   0.430   0.244   0.650   0.515   0.034   0.144   0.662
```

The single overall Welch t-test gives `p = 0.430`, showing no evidence of water savings. Yet checking the six bays separately returns `0.244`, `0.650`, `0.515`, `0.034`, `0.144`, and `0.662`: Bay 4 alone dips below `0.05`.

=== step === quiz
## Quick Check: Why Did Bay 4 Stand Out?

In the simulation you just ran, both watering systems truly averaged 24 liters per tray per week, yet Bay 4 returned `p = 0.034`. What best explains that result?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Every tray came from the same 24-liter average, so Bay 4 crossed 0.05 by chance alone when Maya checked six bays.", "no":"Both timer and sensor trays were drawn from rnorm(120, mean = 24, sd = 3), so neither watering system had a lower true mean."}
- Moisture sensors genuinely save water inside Bay 4 even when they fail elsewhere.
- Testing six separate bays gave random noise six chances to dip below 0.05.
- A Welch t-test cannot be used with only 20 trays per bay.
::hint Both timer and sensor trays were drawn from rnorm(120, mean = 24, sd = 3), so neither watering system had a lower true mean.

=== step === concept
## Why Six Separate Checks Break the 5% Limit

::prose-only probability multiplication sets up the chart and R table on the next slide

When a single test has no real effect and you use `alpha = 0.05`, there is a 95% chance (`0.95`) it stays above `0.05`. Check two independent bays, and the chance **both** stay quiet is `0.95 * 0.95 = 0.9025`, leaving a `1 - 0.9025 = 9.8%` chance of at least one false alarm.

Because each greenhouse tray sits in exactly one bay, the six bay tests share zero rows and are **independent** in this simulated setup. That lets you multiply the quiet probabilities together: the **family-wise error rate** (the chance of at least one false alarm across `k` independent null tests) is `1 - (1 - 0.05)^k`.

=== step === concept
## How Fast the False-Alarm Rate Climbs

Pass a vector of `k` values into `1 - (1 - alpha)^k`, and R computes all five false-alarm rates at once.

```r
# Compute exact false-alarm risk across k independent null tests
alpha <- 0.05
k <- c(1, 2, 4, 6, 10)
pct_false_alarm <- round(1 - (1 - alpha)^k, 3) * 100
data.frame(k = k, pct_false_alarm = pct_false_alarm)
#>    k pct_false_alarm
#> 1  1             5.0
#> 2  2             9.8
#> 3  4            18.5
#> 4  6            26.5
#> 5 10            40.1
```

One locked test holds false alarms at `5.0%`. At `k = 2` bays the risk climbs to `9.8%`, at `k = 4` it reaches `18.5%`, at Maya's `k = 6` bays it jumps to `26.5%` (more than one in four trials!), and at `k = 10` it hits `40.1%`.

<img src="www/lesson-diagrams/Pre-Registration-and-Open-Science-in-Practice/false-positive-inflation.svg" alt="Bar chart showing exact false-positive rate rising from 5.0 percent for 1 locked test to 9.8 percent for 2 bays, 18.5 percent for 4 bays, 26.5 percent for 6 bays, and 40.1 percent for 10 bays against a dashed 5 percent target line" class="lesson-diagram">

=== step === widget
## Compare Maya's Overall Test and Six Separate Bays

That formula explains why Maya's six-bay scan had a 26.5% chance of a false alarm; now inspect Maya's actual p-values side by side.

Switch between bar and point views, or click Run this chart to add the dashed 0.05 cutoff line, and watch how Bay 4 (0.034) drops alone below 0.05 while Overall (0.430) and the other five bays stay well above it.

::widget chart-plotter {"data":[{"x":"Overall","y":0.430},{"x":"Bay 1","y":0.244},{"x":"Bay 2","y":0.650},{"x":"Bay 3","y":0.515},{"x":"Bay 4","y":0.034},{"x":"Bay 5","y":0.144},{"x":"Bay 6","y":0.662}],"geoms":["bar","point"],"x":"scope","y":"p_value","code":{"bar":"ggplot(df, aes(factor(scope, levels = scope), p_value)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#b5631a\") +\n  labs(x = \"Test scope\", y = \"p-value\")","point":"ggplot(df, aes(factor(scope, levels = scope), p_value)) +\n  geom_point(size = 3.5, color = \"#1f7a55\") +\n  geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#b5631a\") +\n  labs(x = \"Test scope\", y = \"p-value\")"}}

=== step === quiz
## Quick Estimate: Six Independent Bays

Without peeking back at Slide 6's false-alarm bar chart, estimate the long-run false-alarm rate when you test 6 independent greenhouse bays at `alpha = 0.05` and there is no real effect anywhere.

::slider-guess {"gate":true, "min":0, "max":60, "step":0.5, "start":5, "answer":26.5, "tol":2.0, "label":"Chance of at least one false alarm across 6 bays:", "unit":"%", "ok":"Spot on. Six independent chances push the false-alarm rate from 5% to 26.5%, more than one trial in four.", "no":"Think of 1 minus 0.95 to the 6th power: it is a bit above one quarter (25%)."}
::hint Start from 0.95^6 (roughly 0.735) and subtract it from 1.

=== step === concept
## Quantifying the Gap in Base R

The formula tells you the exact theory; a short simulation confirms it with real Welch t-tests on Maya's 120-tray layout. Each pass draws fresh noise with no true difference, checks the single locked test, and checks whether any of the six bays dips below `0.05`.

Below, `logical(500)` creates a 500-slot TRUE/FALSE storage vector, and `mean()` turns TRUE/FALSE values into the exact fraction of false alarms.

```r
# Simulate 500 null trials: one locked test vs checking 6 bays
set.seed(1)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
hit_locked <- logical(500)
hit_fish <- logical(500)
for (i in 1:500) {
  y <- rnorm(120, mean = 24, sd = 3)
  hit_locked[i] <- t.test(y ~ arm)$p.value < 0.05
  p_bays <- numeric(6)
  for (b in 1:6) p_bays[b] <- t.test(y[bay == b] ~ arm[bay == b])$p.value
  hit_fish[i] <- min(p_bays) < 0.05
}
round(c(locked = mean(hit_locked), fishing = mean(hit_fish)), 3)
#>  locked fishing
#>   0.050   0.264
```

Out of 500 trials with zero real effect, keeping the **locked** primary test gives a `0.050` false-alarm rate (25 false alarms, right on the 5% target). **Fishing** across all 6 bays hits `0.264` (132 false alarms), matching the `26.5%` formula.

=== step === tryit
## Try It: Compute the Locked and Uncorrected Risk

Replace the two `____` blanks in Maya's setup below. First assign `p_locked` to the p-value from a two-sample Welch `t.test()` comparing `liters ~ arm` on `trays` (use `$p.value`). Then assign `risk_6` to the exact probability of at least one false alarm across `k_bays` independent tests at `alpha`.

```r
# Compute the locked primary p-value and the 6-bay false-alarm rate
set.seed(487)
alpha <- 0.05
k_bays <- 6
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
trays <- data.frame(arm = arm, liters = liters)
p_locked <- ____
risk_6 <- ____
round(c(p_locked = p_locked, risk_6 = risk_6), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:<<-|->>))(?![\\s\\S]*->[ \\t]*(?:p_locked|risk_6|alpha|k_bays|trays|liters|arm)\\b)(?![\\s\\S]*\\b(?:assign|eval|parse)[ \\t]*[(])(?![\\s\\S]*\\bif[ \\t]*[(][ \\t]*(?:FALSE|F|0)[ \\t]*[)])(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_locked|risk_6|alpha|k_bays|trays|liters|arm)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:alpha[ \\t]*(?:<-|=)(?![=])[ \\t]*(?![ \\t]|0?\\.05[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|k_bays[ \\t]*(?:<-|=)(?![=])[ \\t]*(?![ \\t]|6[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_locked[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:(?:liters[ \\t]*~[ \\t]*arm(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?trays)?|trays\\$liters[ \\t]*~[ \\t]*trays\\$arm)|(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"sensor\"|\\x27sensor\\x27)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"timer\"|\\x27timer\\x27)[ \\t]*\\x5D|(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"timer\"|\\x27timer\\x27)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"sensor\"|\\x27sensor\\x27)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*(?:var\\.equal[ \\t]*=[ \\t]*(?:FALSE|F)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}[ \\t]*[)][ \\t]*(?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:(?:liters[ \\t]*~[ \\t]*arm(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?trays)?|trays\\$liters[ \\t]*~[ \\t]*trays\\$arm)|(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"sensor\"|\\x27sensor\\x27)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"timer\"|\\x27timer\\x27)[ \\t]*\\x5D|(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"timer\"|\\x27timer\\x27)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:trays\\$)?liters\\x5B[ \\t]*(?:trays\\$)?arm[ \\t]*==[ \\t]*(?:\"sensor\"|\\x27sensor\\x27)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*(?:var\\.equal[ \\t]*=[ \\t]*(?:FALSE|F)|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}[ \\t]*[)][ \\t]*(?:\\$p\\.value|\\x5B\\x5B[ \\t]*(?:\"p\\.value\"|\\x27p\\.value\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*risk_6[ \\t]*(?:<-|=)[ \\t]*(?:1[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:alpha|0?\\.05)|0?\\.95)[ \\t]*[)]|0?\\.95)[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:k_bays|6)|[(][ \\t]*(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:alpha|0?\\.05)|0?\\.95)[ \\t]*[)]|0?\\.95)[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:k_bays|6)[ \\t]*[)])|[(][ \\t]*1[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:alpha|0?\\.05)|0?\\.95)[ \\t]*[)]|0?\\.95)[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:k_bays|6)|[(][ \\t]*(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:alpha|0?\\.05)|0?\\.95)[ \\t]*[)]|0?\\.95)[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:k_bays|6)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. The locked primary test across all 120 trays gives p = 0.430, while checking 6 independent bays pushes the false-alarm rate to 0.265 (26.5%).","no":"Use t.test(liters ~ arm, data = trays)$p.value for p_locked, and 1 - (1 - alpha)^k_bays for risk_6. Do not hardcode the answers or overwrite either variable."}
::hint For p_locked, call t.test(liters ~ arm, data = trays) and grab the $p.value element.
::hint For risk_6, subtract (1 - alpha)^k_bays from 1.
::solution
```r
# Compute the locked primary p-value and the 6-bay false-alarm rate
set.seed(487)
alpha <- 0.05
k_bays <- 6
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
trays <- data.frame(arm = arm, liters = liters)
p_locked <- t.test(liters ~ arm, data = trays)$p.value
risk_6 <- 1 - (1 - alpha)^k_bays
round(c(p_locked = p_locked, risk_6 = risk_6), 3)
#> p_locked   risk_6
#>    0.430    0.265
```

=== step === concept
## Closing the Forks Before Data Arrive

Notice why Maya could talk herself into Bay 4: she had not written down her single decisive test before looking at the meters. Compare a casual lab note with a locked plan written before turning on the valves.

| Informal note | Locked plan written before data arrive |
|---|---|
| "Check whether moisture sensors help the tomatoes." | "Test whether sensors lower mean weekly liters per tray across 120 trays using one Welch t-test at alpha = 0.05." |
| Stored in a local folder you can edit anytime. | Posted in a read-only public registry with a timestamp. |

A **pre-registration** is that dated, uneditable public record of your hypothesis, data plan, and exact analysis, submitted *before* outcome data are collected or analyzed (for example on OSF (Open Science Framework) Registries or AsPredicted). It never bans curiosity afterward; it simply stops an after-the-fact surprise from masquerading as your original prediction.

=== step === concept
## Five Locks of a Strong Pre-Registration

A strong pre-registration shuts down the garden of forking paths by pinning down five concrete decisions before you see a single tray reading.

| Lock | Maya's greenhouse decision | Fork it closes |
|---|---|---|
| 1. Specific hypothesis | Sensor drip lowers mean weekly water use relative to fixed morning timers. | Rewriting the story afterward to match whatever happened. |
| 2. Single primary outcome | Mean weekly liters per tray across one full 4-week cycle. | Switching to fruit weight, runoff, or leaf height when water is flat. |
| 3. Sample size and stopping rule | Exactly 120 trays (60 per arm); stop only after Week 4 ends. | Peeking every Friday and halting the first week p dips below 0.05. |
| 4. Objective exclusion rule | Drop only trays with a clogged emitter logged before water totals are opened. | Tossing out "weirdly thirsty" trays after seeing which arm they sit in. |
| 5. Exact statistical model | One two-sided Welch `t.test(liters ~ arm, data = trays)` at `alpha = 0.05` (so it also catches a surprise increase in water use, and matches R's default). | Splitting into 6 bays or trying log transforms until p shrinks. |

Together, these five locks make sure you run the exact single test that holds your false-alarm rate at 5%.

=== step === quiz
## Match Each Lock to the Loophole It Closes

Pair four pre-registration locks with the exact after-the-fact loophole each one shuts down in Maya's greenhouse trial.

::match {"gate":true, "prompt":"Match each lock on the left to the loophole it closes on the right.", "pairs":[["Single primary outcome","Stops switching from water liters to leaf height after meters look flat"],["Sample size and stopping rule","Stops peeking every Friday and halting when p dips below 0.05"],["Objective exclusion rule","Stops deleting thirsty trays after checking which arm they sit in"],["Exact statistical model","Stops splitting into six separate bays until one looks significant"]], "ok":"Every pair clicks into place. Each lock removes one choice you could otherwise bend after seeing the numbers.", "no":"Focus on the timing and target of each choice: metric, stopping point, which rows stay, and which test runs."}
::hint Match "outcome" to switching measurements, and "stopping rule" to peeking before Week 4 ends.

=== step === concept
## Spotting a Weak Pre-Registration

Submitting a document to a registry is not enough if vague wording leaves the forks wide open. Read the four comparisons below to see how weak language sneaks loopholes straight back in.

| Weak wording | Loophole left open | Strong, locked rewrite |
|---|---|---|
| "We will test if sensors improve greenhouse performance." | Lets you pick water, yield, or growth later. | "Primary outcome: mean weekly liters per tray across Weeks 1 to 4." |
| "We will run about 100 to 150 trays depending on time." | Lets you stop right when p drops below 0.05. | "Exactly 120 trays (60 per arm); analyze once after Week 4 ends." |
| "We will exclude bad or outlying trays." | Lets you drop inconvenient rows after peeking. | "Exclude only trays with a clogged emitter logged before opening the water totals (unblinding)." |
| "We will analyze the data using appropriate tests." | Lets you test bays, ranks, or transforms freely. | "Two-sided Welch t-test: t.test(liters ~ arm, data = trays), alpha = 0.05." |

A simple litmus test: if two honest analysts reading your pre-registration could run different primary tests, tighten the wording until only one path remains.

=== step === quiz
## Spot the Loophole-Ridden Statements

Which statements below are **weak, loophole-ridden** lines in a greenhouse pre-registration? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Good eye. Both 'around 80 to 140 trays' and 'remove anomalous readings' let someone steer the p-value after looking at the data.", "no":"Compare each line against the five locks: exact metric, fixed stop point, pre-outcome exclusion rule, and named statistical test."}
- "We will test around 80 to 140 trays and stop once results look clear."
- "Primary outcome: mean weekly liters per tray measured over four full weeks."
- "We will remove anomalous readings before running the final comparison."
- "Primary test: two-sided Welch t.test(liters ~ arm, data = trays) at alpha = 0.05."
::hint Ask of each sentence: could two analysts follow it and still stop at different times or drop different trays?

=== step === concept
## Confirmatory vs Exploratory Results

Pre-registration does not force you to ignore Bay 4. It simply asks you to print both results side by side under **two honest labels** instead of blending them together.

```r
# Compare overall and Bay 4 means (sensor minus timer)
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
t_all <- t.test(liters ~ arm, data = trays)
t_b4 <- t.test(liters ~ arm, data = trays[trays$bay == 4, ])
all_diff <- unname(t_all$estimate[1] - t_all$estimate[2])
bay4_diff <- unname(t_b4$estimate[1] - t_b4$estimate[2])
round(c(all_diff = all_diff, all_p = t_all$p.value, bay4_diff = bay4_diff, bay4_p = t_b4$p.value), 3)
#>  all_diff     all_p bay4_diff    bay4_p
#>    -0.436     0.430    -2.574     0.034
```

Inside R, `t.test()` stores the two group means in `$estimate`, and `unname()` strips the attached group label (`mean in group sensor`) so the rounded summary prints clean column names. R sorts group names alphabetically, so `estimate[1] - estimate[2]` computes sensor minus timer (negative means less water). Maya's report splits those two lines cleanly:

- **Confirmatory** (tests the locked plan, false-alarm rate held at 5%): across all 120 trays, sensors used 0.436 L/week less on average (`p = 0.430`), showing no reliable saving.
- **Exploratory** (spotted after looking, hypothesis-generating only): inside Bay 4 alone, sensors used 2.574 L/week less (`p = 0.034`). Maya should treat that as a lead to test in a brand-new pre-registered trial, never as proof.

=== step === quiz
## Label the Two Findings Cleanly

Fill in the blanks to separate Maya's two sections honestly.

::fill-blank {"gate":true, "prompt":"Results from the locked primary test are ___ and hold false positives at 5%. Patterns spotted afterward, such as Bay 4, are ___ and belong in a separate section as leads for a new trial.", "blanks":["confirmatory","exploratory"], "bank":["confirmatory","exploratory","excluded","proven"], "ok":"Exactly right. Labeling confirmatory and exploratory results separately preserves the value of surprises without inflating certainty.", "no":"Think about which label matches the pre-registered plan and which label describes a pattern spotted after data arrived."}
::hint The word starting with c comes from "confirming" a prior prediction; e comes from "exploring" the data.

=== step === concept
## Logging an Unavoidable Protocol Deviation

Real greenhouse work gets messy. In Week 3, a supply valve jammed in Bay 2, starving 4 trays (trays 21, 22, 31, and 32) for two days. Maya could not predict that malfunction, which her clogged-emitter rule did not cover, and she should **not** hide it or silently delete those rows.

Instead, she writes a **protocol deviation log** and runs a **sensitivity check** (comparing the locked all-120 test against the 116 unaffected trays). Below, `%in%` flags the four tray IDs, and `!jammed` keeps every tray that was not jammed.

```r
# Compare the locked all-tray test to excluding 4 jammed-valve trays
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
jammed <- trays$bay == 2 & trays$tray %in% c(21, 22, 31, 32)
t_plan <- t.test(liters ~ arm, data = trays)
t_sens <- t.test(liters ~ arm, data = trays[!jammed, ])
d_plan <- unname(t_plan$estimate[1] - t_plan$estimate[2])
d_sens <- unname(t_sens$estimate[1] - t_sens$estimate[2])
round(c(d_plan = d_plan, p_plan = t_plan$p.value, d_sens = d_sens, p_sens = t_sens$p.value), 3)
#> d_plan p_plan d_sens p_sens
#> -0.436  0.430 -0.366  0.511
```

Both analyses tell the same story: `-0.436 L` (`p = 0.430`) with all 120 trays, and `-0.366 L` (`p = 0.511`) without the four jammed trays. Putting Planned vs Actual side by side proves transparency:

| Item | Planned | Actual | Reason and timing | Impact check |
|---|---|---|---|---|
| Sample size | 120 trays (60 per arm) | 120 trays primary; 116 trays sensitivity check (4 jammed) | Bay 2 valve jammed in Week 3; logged before opening outcomes | Estimate shifts from -0.436 L to -0.366 L; p moves from 0.430 to 0.511 |

=== step === quiz
## Put the Deviation Steps in Order

When the supply valve jams in Bay 2 during Week 3, place Maya's four actions in the order that keeps her report trustworthy.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"Perfect sequence. Documenting the malfunction before peeking and publishing both the planned and sensitivity results leaves nothing hidden.", "no":"Think chronologically: record the event before seeing outcomes, run the original plan first, run the sensitivity check next, then publish both together."}
- Record the jammed valve and four affected tray IDs before opening the final water totals.
- Run the originally locked primary test on all 120 trays.
- Run a sensitivity check excluding the four jammed-valve trays (116 trays).
- Report both results side by side in a Planned vs Actual deviation table.
::hint Step 1 happens in Week 3 while the data are still unseen; Step 4 happens in the final report.

=== step === tryit
## Try It: Run a Deviation Sensitivity Check

Complete both `____` blanks below using `t.test()` with `$p.value`. Store the planned all-120 Welch t-test p-value in `p_planned`, and store the sensitivity test p-value (excluding the 4 jammed-valve trays marked TRUE in `jammed`) in `p_sens`.

```r
# Compare the planned all-tray test with the test excluding jammed trays
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
jammed <- trays$bay == 2 & trays$tray %in% c(21, 22, 31, 32)
p_planned <- ____
p_sens <- ____
round(c(p_planned = p_planned, p_sens = p_sens), 3)
```

::check {"regex":"^(?=[\\s\\S]*\\bp_planned\\b)(?=[\\s\\S]*\\bp_sens\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:<<-|->>)|->[ \\t]*(?:p_planned|p_sens|trays|jammed|liters|arm|bay)\\b|\\b(?:assign|eval|parse)\\s*[(]|\\bif\\s*[(]\\s*(?:FALSE|F|0)\\s*[)]))(?![\\s\\S]*(?:^|[;\\n])[ \\t]*(p_planned|p_sens|trays|jammed|liters|arm|bay)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*p_planned[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:liters\\s*~\\s*arm(?:\\s*,\\s*(?:data\\s*=\\s*)?trays)?|trays\\$liters\\s*~\\s*trays\\$arm)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)|(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?t\\.test\\s*[(]\\s*(?:liters\\s*~\\s*arm(?:\\s*,\\s*(?:data\\s*=\\s*)?trays)?|trays\\$liters\\s*~\\s*trays\\$arm)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*p_sens[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:stats::)?t\\.test\\s*[(]\\s*(?:liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?(?:trays\\x5B\\s*(?:(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|-\\s*which\\s*[(]\\s*jammed\\s*[)])\\s*,\\s*(?:,\\s*drop\\s*=\\s*(?:FALSE|F))?\\x5D|subset\\s*[(]\\s*trays\\s*,\\s*(?:subset\\s*=\\s*)?(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)\\s*[)])|liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?trays\\s*,\\s*subset\\s*=\\s*(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|(?:trays\\$)?liters\\x5B\\s*!\\s*jammed\\s*\\x5D\\s*~\\s*(?:trays\\$)?arm\\x5B\\s*!\\s*jammed\\s*\\x5D)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)|(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?t\\.test\\s*[(]\\s*(?:liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?(?:trays\\x5B\\s*(?:(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|-\\s*which\\s*[(]\\s*jammed\\s*[)])\\s*,\\s*(?:,\\s*drop\\s*=\\s*(?:FALSE|F))?\\x5D|subset\\s*[(]\\s*trays\\s*,\\s*(?:subset\\s*=\\s*)?(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)\\s*[)])|liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?trays\\s*,\\s*subset\\s*=\\s*(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|(?:trays\\$)?liters\\x5B\\s*!\\s*jammed\\s*\\x5D\\s*~\\s*(?:trays\\$)?arm\\x5B\\s*!\\s*jammed\\s*\\x5D)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*p_sens[ \\t]*(?:<-|=)(?![=])\\s*(?:stats::)?t\\.test\\s*[(]\\s*liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?([A-Za-z.][A-Za-z0-9_.]*)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*->[ \\t]*\\2\\b)(?![\\s\\S]*(?:^|[;\\n])[ \\t]*\\2[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|[;\\n])[ \\t]*p_sens[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*\\2[ \\t]*(?:<-|=)(?![=])\\s*(?:trays\\x5B\\s*(?:(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|-\\s*which\\s*[(]\\s*jammed\\s*[)])\\s*,\\s*(?:,\\s*drop\\s*=\\s*(?:FALSE|F))?\\x5D|subset\\s*[(]\\s*trays\\s*,\\s*(?:subset\\s*=\\s*)?(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*p_sens[ \\t]*(?:<-|=)(?![=])\\s*(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?t\\.test\\s*[(]\\s*liters\\s*~\\s*arm\\s*,\\s*(?:data\\s*=\\s*)?([A-Za-z.][A-Za-z0-9_.]*)(?:\\s*,\\s*(?:var\\.equal\\s*=\\s*(?:FALSE|F)|alternative\\s*=\\s*(?:\"two\\.sided\"|\\x27two\\.sided\\x27))){0,2}\\s*[)]\\s*(?:\\$p\\.value|\\x5B\\x5B\\s*(?:\"p\\.value\"|\\x27p\\.value\\x27)\\s*\\x5D\\x5D)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*->[ \\t]*\\3\\b)(?![\\s\\S]*(?:^|[;\\n])[ \\t]*\\3[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|[;\\n])[ \\t]*p_sens[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*\\3[ \\t]*(?:<-|=)(?![=])\\s*(?:trays\\x5B\\s*(?:(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)|-\\s*which\\s*[(]\\s*jammed\\s*[)])\\s*,\\s*(?:,\\s*drop\\s*=\\s*(?:FALSE|F))?\\x5D|subset\\s*[(]\\s*trays\\s*,\\s*(?:subset\\s*=\\s*)?(?:!\\s*jammed|!\\s*[(]\\s*jammed\\s*[)]|[(]\\s*!\\s*jammed\\s*[)]|jammed\\s*==\\s*(?:FALSE|F)|(?:FALSE|F)\\s*==\\s*jammed|jammed\\s*!=\\s*(?:TRUE|T)|(?:TRUE|T)\\s*!=\\s*jammed)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Right on. With all 120 trays the p-value is 0.430, and after dropping the 4 jammed-valve trays it is 0.511, so the conclusion stays unchanged.","no":"Use t.test(liters ~ arm, data = trays)$p.value for p_planned, and exclude jammed trays with trays[!jammed, ] or subset(trays, !jammed) for p_sens."}
::hint Pass data = trays for p_planned, and remember to append $p.value after t.test(...).
::hint To drop TRUE rows in jammed, pass data = trays[!jammed, ] (with the trailing comma for rows).
::solution
```r
# Compare the planned all-tray test with the test excluding jammed trays
set.seed(487)
bay <- rep(1:6, each = 20)
arm <- rep(rep(c("timer", "sensor"), each = 10), times = 6)
liters <- round(rnorm(120, mean = 24, sd = 3), 2)
trays <- data.frame(tray = 1:120, bay = bay, arm = arm, liters = liters)
jammed <- trays$bay == 2 & trays$tray %in% c(21, 22, 31, 32)
p_planned <- t.test(liters ~ arm, data = trays)$p.value
p_sens <- t.test(liters ~ arm, data = trays[!jammed, ])$p.value
round(c(p_planned = p_planned, p_sens = p_sens), 3)
#> p_planned    p_sens
#>     0.430     0.511
```

=== step === concept
## The Loophole Pre-Registration Cannot Close Alone

::prose-only the 20-team file-drawer thought experiment introduces the remaining gap

Suppose 20 greenhouse teams all pre-register strong, locked trials of a sensor that truly saves zero water. One team gets lucky with `p = 0.03` and publishes it. The other 19 get flat results and quietly park them in a folder: the **file drawer**.

Pre-registration stopped p-hacking *inside* each trial, yet the published literature still looks 100% positive. Closing that gap takes two more open-science safeguards.

=== step === concept
## Registered Reports: Reviewed Before Results Exist

::prose-only introduces Registered Reports and Stage 1 in-principle acceptance

A **Registered Report** moves peer review to *before* data collection. Teams submit their question, design, and locked analysis as a **Stage 1 plan** before any tray readings exist.

If reviewers approve that Stage 1 plan, the journal grants **in-principle acceptance (IPA)**, committing to publish the final paper whether the result is positive or completely flat. Publication still requires passing a Stage 2 compliance check confirming the team followed its approved plan and reported deviations openly, directly closing the file drawer.

=== step === concept
## Open Data, Open Code, and How the Three Shields Fit

**Open data and open code** finish the loop at publication. Sharing the raw CSV, a plain-text column dictionary, and a self-contained R script at a permanent timestamped link lets any reader verify the locked test, exploratory notes, and deviation checks directly (for example, catching a copy-paste typo in a reported p-value).

| Practice | When review happens | Threat it closes | What gets shared |
|---|---|---|---|
| Pre-Registration | Before data (no journal promise) | Forking paths and p-hacking | Timestamped plan of 5 locks |
| Registered Report | Before data (grants IPA) | Forking paths and the file drawer | Stage 1 plan plus full final result |
| Open Data, Code, and Log | At publication (for auditing) | Hidden edits and uncheckable claims | Raw CSV, data dictionary, R script, deviation table |

<img src="www/lesson-diagrams/Pre-Registration-and-Open-Science-in-Practice/open-science-shields.svg" alt="Three-row diagram mapping stages to safeguards: Before data (plan stage), Pre-Registration blocks forking paths; Before data (Stage 1 review), Registered Reports grant in-principle acceptance to block the file drawer; At publication (audit stage), Open Data, Code, and Log block hidden edits" class="lesson-diagram">

=== step === quiz
## Quick Check: Closing the File Drawer

Twenty greenhouse teams all post strong pre-registrations for a useless moisture sensor, and only the one lucky team with `p = 0.03` submits its paper. Which safeguard directly fixes that remaining problem?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Because reviewers grant in-principle acceptance before results exist, Registered Reports publish the 19 flat trials right alongside the lucky positive one.", "no":"Think about what forces null results out of the file drawer: locking the plan alone still lets authors or editors hide flat outcomes afterward."}
- Adding a second exploratory bay check to every report.
- Using a Registered Report with in-principle acceptance before results exist.
- Switching from a two-sample t-test to a one-sided test.
::hint Which safeguard commits the journal to publish before anyone knows the p-value?

=== step === concept
## Your Defensible Reporting Package

Together, these practices turn a single trial into a transparent, auditable record rather than a lucky headline. Every piece answers one clear question for a skeptical reader.

| Artifact | What it proves or prevents | Where a reader finds it |
|---|---|---|
| Locked pre-registration | Fixes all 5 decisions before data arrive | Timestamped public registry |
| Confirmatory vs exploratory sections | Keeps 5% claims separate from new leads | Clearly labeled report headings |
| Planned vs Actual deviation log | Explains mid-trial surprises with sensitivity checks | Report methods and results table |
| Registered Report (IPA) | Ensures flat results escape the file drawer | Peer-reviewed journal record |
| Open data and R script | Lets anyone re-run every printed number | Permanent repository with a DOI (a citable link that never breaks) |

Once your plan, labels, and data are locked openly, the next step is making sure your manuscript pulls every printed number straight from R without manual copy-paste errors.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Simmons, J. P., Nelson, L. D., & Simonsohn, U. (2011). [False-Positive Psychology: Undisclosed Flexibility in Data Collection and Analysis Allows Presenting Anything as Significant](https://doi.org/10.1177/0956797611417632). *Psychological Science*, 22(11), 1359-1366.
- Nosek, B. A., Ebersole, C. R., DeHaven, A. C., & Mellor, D. T. (2018). [The preregistration revolution](https://www.pnas.org/doi/10.1073/pnas.1708274114). *Proceedings of the National Academy of Sciences*, 115(11), 2600-2606.
- Chambers, C. D., & Tzavella, L. (2022). [The past, present and future of Registered Reports](https://www.nature.com/articles/s41562-021-01193-7). *Nature Human Behaviour*, 6, 29-42.
- Center for Open Science. [Preregistration overview and templates](https://www.cos.io/initiatives/prereg) and [OSF Registrations Guide](https://help.osf.io/article/330-welcome-toregistrations).

=== step === complete
## You Built a Defensible Open-Science Workflow

You spotted how checking six separate greenhouse bays inflates false alarms from 5% to 26.5%, verified that gap in base R, and separated weak wording from five decision-locked commitments.

You also practiced keeping confirmatory and exploratory results apart, running a Planned vs Actual deviation check, and pairing pre-registration with Registered Reports and open data/code to close p-hacking and the file drawer.
