---
title: "Product Sense and Metric Diagnosis Lesson 2: Metric Drop Diagnosis"
description: "Diagnose a sudden product metric drop in a strict four-check triage order using R: normal noise vs baseline, instrumentation breaks, external shocks, and segment slicing."
post_type: LESSON
catalog_blurb: "Diagnose sudden metric drops before chasing product theories, using R."
curriculum_id: "3.10.2"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-sense"
course_title: "Product Sense and Metric Diagnosis"
course_lesson: "2"
course_total: "6"
course_landing: "Product-Sense-and-Metric-Diagnosis-Course.html"
course_next: "Funnel-Decomposition.html"
course_prev: "Framing-an-Ambiguous-Product-Question.html"
target_minutes: "11"
---

=== step === cover
## Metric Drop Diagnosis

<img src="www/lesson-scenes/Metric-Drop-Diagnosis.webp" alt="An emerald commuter e-bike parked upright on a kraft-tan dock tile beside an unplugged ochre-amber telemetry connector with two tiny spark dashes hovering above its charcoal dock socket" class="lesson-scene-img">

ZipCycle, a city e-bike commuter app, normally logs about **1,200 completed rides** on a weekday. On **Thursday, May 14**, the dashboard reports only **820**, a sudden plunge of **380 rides** overnight (nearly 32%).

Within minutes, team messages blame rival scooters, pricing fatigue, and tired commuters. Someone asks whether to launch a 20% discount code before the afternoon rush.

Before anyone blames rider demand or changes the product, how do you tell whether rides really stopped happening, or whether something else caused the chart to drop?

=== step === widget
## Check 1: See the Drop Against Ten Normal Weekdays

Before chasing product theories, start with **Check 1**: compare Thursday's **820** rides against ZipCycle's last ten ordinary weekdays to see whether this drop is even unusual. A metric only makes sense next to a fair **baseline**.

Here the baseline is the **10 ordinary weekdays** right before Thursday, May 14, skipping weekends because Saturday and Sunday commute patterns look very different. Toggle between `bar` and `line` below to inspect ZipCycle's daily completed rides across those 10 weekdays plus the drop on `5/14`. Notice how tightly the first ten days hug 1,200 before the sudden cliff.

::widget chart-plotter {"data":[{"x":"4/30","y":1190},{"x":"5/1","y":1230},{"x":"5/4","y":1150},{"x":"5/5","y":1250},{"x":"5/6","y":1210},{"x":"5/7","y":1140},{"x":"5/8","y":1260},{"x":"5/11","y":1170},{"x":"5/12","y":1190},{"x":"5/13","y":1210},{"x":"5/14","y":820}],"geoms":["bar","line"],"x":"day","y":"rides","code":{"bar":"ggplot(df, aes(factor(day, levels = day), rides)) +\n  geom_col() +\n  labs(x = \"weekday\", y = \"completed rides\")","line":"ggplot(df, aes(factor(day, levels = day), rides, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"weekday\", y = \"completed rides\")"}}

=== step === quiz
## What Stands Out on the Chart?

Before computing anything, look at the chart you just inspected. Across the ten prior weekdays (`4/30` through `5/13`), rides stayed between **1,140** and **1,260**, then Thursday (`5/14`) dropped to **820**. What does that visual gap tell you right away?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Good instinct: 820 sits 320 rides below even the lowest normal weekday (1,140), so something unusual happened, though counts alone cannot yet show the cause.", "no":"Compare Thursday (820) against the lowest prior bar (1,140 on May 7). That 320-ride drop below normal rules out routine wobble, yet it still does not say why."}
- Thursday sits inside the normal ten-day range, so it is probably routine daily wobble.
- Thursday drops far below the lowest normal day (1,140), so something unusual happened, though the cause is still open.
- Thursday proves riders left for a rival scooter app, so the team should send a discount code now.
- Thursday fell because weekends pull weekday commute totals down below the ten-day baseline range.
::hint Compare 820 with the lowest of the ten prior weekdays (1,140 on May 7).
::hint Notice the chart shows ride counts only, not *why* the bar dropped, and weekends are skipped.

=== step === concept
## Check 1: Measure Normal Baseline Spread

Every product metric bounces up and down a little each day. Over the 10 baseline weekdays, ZipCycle dipped to **1,140** on May 7 and climbed to **1,260** on May 8.

Before judging Thursday, measure two baseline numbers in R: the **average** with `mean()`, and the **standard deviation** with `sd()`, which is the typical distance a single weekday lands from the average.

```r
# Measure the average and typical spread of the 10-weekday baseline
baseline <- c(1190, 1230, 1150, 1250, 1210, 1140, 1260, 1170, 1190, 1210)
avg <- mean(baseline)
spread <- sd(baseline)
c(avg = avg, spread = spread)
#>    avg spread
#>   1200     40
```

Reading the output: `1200` is the weekday average (`1,200` rides), and `40` is the typical distance a normal weekday lands from `1,200` (usually within about `40` rides above or below).

=== step === concept
## Check 1: Count How Many Spreads Away Thursday Landed

Now compare Thursday's **820** rides against that `1,200` average and `40`-ride spread. Thursday sits `380` rides below normal (`820 - 1,200 = -380`). Dividing `-380` by `40` gives **-9.5**: Thursday landed nine and a half typical spreads below normal.

Analysts call that distance a **z-score**: how many standard deviations (SD) above or below the average a day falls.

```r
# Measure how far Thursday's 820 rides sit from the 10-weekday baseline
baseline <- c(1190, 1230, 1150, 1250, 1210, 1140, 1260, 1170, 1190, 1210)
thu_rides <- 820
avg <- mean(baseline)
spread <- sd(baseline)
z <- (thu_rides - avg) / spread
c(avg = avg, spread = spread, z = z)
#>    avg spread      z
#> 1200.0   40.0   -9.5
```

Reading the output: `avg = 1200.0` is the 10-weekday average ride count, `spread = 40.0` is the typical distance a single weekday lands from that average, and `z = -9.5` means Thursday fell `9.5` standard deviations below normal.

As a standard rule of thumb, ordinary daily bounces fall between about `-2` and `+2` standard deviations. At **-9.5**, Thursday sits far outside that band. Check 1 rules out normal noise: something genuinely changed in the reported count.

=== step === quiz
## Would Last Thursday Trigger an Alarm?

Last Thursday (May 7) was the lowest day in the baseline at **1,140** completed rides. Predict its z-score using the same mean (`1200`) and standard deviation (`40`).

::predict {"correct":2, "gate":true, "code":"(1140 - 1200) / 40", "ok":"Exact: -60 divided by 40 is -1.5, which sits comfortably inside the ordinary -2 to +2 daily bounce range.", "no":"Subtract the baseline mean (1200) from 1140 first, then divide by the standard deviation (40). Keep the minus sign."}
- -9.5
- -1.5
- 1.5
- -60
::hint 1140 is 60 rides below 1200, so the numerator is -60.
::hint Divide -60 by 40 to turn raw rides into standard deviations.

=== step === tryit
## Try It: Score a Different Day Against Baseline

Suppose a future Friday logs **1,060** completed rides (stored in `fri_rides`) against the exact same 10-weekday baseline. Complete the two `____` blanks using `sd()` for `spread` and the z-score formula (subtract `avg` from `fri_rides`, then divide by `spread`) for `z_fri`, then press **Check**.

```r
# Score a hypothetical Friday against the 10-weekday baseline
baseline <- c(1190, 1230, 1150, 1250, 1210, 1140, 1260, 1170, 1190, 1210)
fri_rides <- 1060
avg <- mean(baseline)

spread <- ____
z_fri <- ____
z_fri
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spread[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_fri[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z_fri[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_fri[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bspread\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spread[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_fri[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bavg\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_fri[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*fri_rides[ \\t]*-[ \\t]*(?:avg|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:spread|(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*fri_rides[ \\t]*-[ \\t]*(?:avg|(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:spread|(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?baseline(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work: z_fri is -3.5, well past -2, so that Friday drop would also merit investigation.", "no":"Compute spread with sd(baseline), then wrap the subtraction in parentheses: (fri_rides - avg) / spread."}
::hint Use sd(baseline) for spread instead of typing a hardcoded number.
::hint Wrap the subtraction in parentheses before dividing: (fri_rides - avg) / spread.
::solution
```r
# Score a hypothetical Friday against the 10-weekday baseline
baseline <- c(1190, 1230, 1150, 1250, 1210, 1140, 1260, 1170, 1190, 1210)
fri_rides <- 1060
avg <- mean(baseline)

spread <- sd(baseline)
z_fri <- (fri_rides - avg) / spread
z_fri
#> [1] -3.5
```

=== step === concept
## Check 2: Compare Dashboard vs. Dock Logs

Back on Thursday, May 14, ZipCycle's **820** rides sat at **-9.5 SD**, well past normal noise. Now run **Check 2** to test whether riders stopped riding or tracking broke.

Engineering shipped **Android v4.2** late Wednesday night (May 13). Yet on Thursday, physical dock hardware logged **1,196** locked bikes while the dashboard reported only **820** rides.

<img src="www/lesson-diagrams/Metric-Drop-Diagnosis/dashboard-vs-docks.svg" alt="Comparison bar chart on Thursday May 14 showing dashboard count at 820 rides versus physical dock hardware logs at 1,196 locked bikes, with a 376-ride tracking gap highlighted below the 1,200 baseline" class="lesson-diagram">

That side-by-side check flips the whole story. Riders kept commuting and locking bikes nearly on pace with normal (`1,196` vs. `1,200`); the dashboard stopped counting hundreds of them.

=== step === concept
## Two Questions That Catch Broken Tracking

If a kitchen scale suddenly reads zero, you check the battery before throwing out the flour. In product analytics, **instrumentation** is the tracking code (such as the signal logged when a ride ends) and dashboard queries that turn real actions into a chart count.

Whenever Check 1 flags a drop as unusual (outside normal noise), ask two fast Check 2 questions:

- Did engineering ship a release, a renamed ride-end event, or a query change?
- Do **independent records** (such as physical dock locks, bank settlements, or server receipts) still match the dashboard?

=== step === concept
## Verify the Tracking Gap in R

Put both Thursday totals side by side in R to measure how big the gap is between what actually happened at the docks and what the dashboard counted.

```r
# Compare dashboard ride events against physical dock lock logs on May 14
dashboard <- 820
dock_locks <- 1196
gap <- dock_locks - dashboard
pct_missing <- round(100 * gap / dock_locks, 1)
c(gap = gap, pct_missing = pct_missing)
#>         gap pct_missing
#>       376.0        31.4
```

**376 physical rides**, **31.4%** of Thursday's actual dock locks, never showed up on the dashboard. Actual dock locks (`1,196`) were only `4` rides below the `1,200` weekday average, so nearly the entire `380`-ride plunge is a tracking gap.

Whenever independent logs (hardware events, bank settlements, or server receipts) disagree sharply with a dashboard drop, **stop** blaming rider demand: you have a measurement break, not an empty app.

=== step === quiz
## What Should You Do Right Now?

Thursday's dashboard shows **820** rides, dock hardware logged **1,196** locked bikes, and **Android v4.2** shipped Wednesday night. What is the right message to send the team right now?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Spot on: independent hardware logs prove riders did not disappear, so pause product fixes and trace the Android v4.2 event break.", "no":"Remember what 1,196 dock locks just told you: bikes were still ridden, so promos and surveys solve the wrong problem."}
- Launch a 20% discount code before the afternoon rush.
- Pause discount and demand theories, and flag the Android v4.2 rollout to engineering while finishing the remaining checks.
- Email riders asking why they switched to a rival scooter app.
- Ignore the alert and wait another week before looking again.
::hint Compare 820 dashboard rides with 1,196 physical bike locks.
::hint A tracking break calls for flagging engineering while finishing the triage checks, not a price promotion.

=== step === concept
## Check 3: Rule Out the Calendar and the Outside World

ZipCycle already spotted a tracking gap in Check 2, yet experienced analysts still glance at **Check 3** for two reasons:
- An outside shock can happen on the *same day* as a logging bug and hide a second real drop.
- On days when dock logs drop too, Check 3 stops you from blaming the product for a rainstorm.

Scan four outside factors quickly:
- Public holidays or school breaks that change weekday commuting
- Severe weather such as heavy rain, ice, or extreme heat
- City events or transit strikes that reroute normal traffic
- Third-party outages in payment processors, maps, or mobile networks

On Thursday, May 14, skies were clear, it was an ordinary workday, subway trains ran normally, and payments processed cleanly. With no outside shock found in Check 3, only one question remains: **exactly where** did those missing rides stop recording?

=== step === quiz
## Match Each Clue to Its Check

On other weeks, sudden drops come from very different causes. Match each clue to whichever of the first three checks catches it.

::match {"gate":true, "prompt":"Pair each warning clue with the right diagnostic check:", "pairs":[["Down 45 rides on a Tuesday when typical daily swings are 40","Check 1: Normal daily noise"],["Card charges stayed at 1,200 while dashboard orders fell to 700","Check 2: Instrumentation break"],["Heavy thunderstorm closed half the bike lanes all morning","Check 3: Calendar or external shock"]], "ok":"Clean match: compare size to normal swing first, cross-check independent records second, and scan outside conditions third.", "no":"Check 1 compares size to baseline noise, Check 2 catches mismatched records, and Check 3 catches weather, holidays, or outages."}
::hint A 45-ride dip next to a 40-ride typical swing is roughly -1.1 standard deviations.
::hint Disagreement between card charges and dashboard orders means measurement broke.

=== step === concept
## Check 4: Slice by Segment to Pinpoint the Break

Back on ZipCycle, an overall total hides *where* a break lives. Even when Check 2 already proves tracking broke, **Check 4 (segment isolation)** turns a vague alert ("rides are down 380") into a ticket engineering can fix in minutes.

ZipCycle splits rides into three non-overlapping groups: `iOS`, plus Android split by update setting. Compare **Wednesday, May 13** (normal day, `1,210` rides) against **Thursday, May 14** (drop day, `820` rides, down `390` from Wednesday and `380` below the `1,200` baseline average):

| Group | App version | Wed (May 13) | Thu (May 14) | Change |
| :--- | :--- | ---: | ---: | ---: |
| `iOS` | stayed on `v4.1` | 525 | 520 | -5 |
| `Android_manual` | stayed on `v4.1` | 305 | 300 | -5 |
| `Android_auto` | moved to `v4.2` | 380 | 0 | -380 |

Every rider group held steady in the dashboard except one: `Android_auto`, the exact group that received `v4.2` Wednesday night, fell from **380** recorded rides straight to **0**. That matches Check 2's **376** unlogged dock locks (just 4 rides below Wednesday's `380`, right in line with the 5-ride dips on the other two groups).

=== step === concept
## Slice Totals by Platform with tapply()

You can read a 3-row table by eye, but real logs hold millions of rows. In R, store the six group-by-day rows in a `rides` data frame and aggregate top-down with `tapply()` so you inspect a broad slice like **platform** (`iOS` vs. `Android`) before drilling into app versions.

```r
# Compare Wednesday and Thursday ride totals by platform
rides <- data.frame(
  group    = c("iOS", "Android_manual", "Android_auto",
               "iOS", "Android_manual", "Android_auto"),
  platform = c("iOS", "Android", "Android",
               "iOS", "Android", "Android"),
  day      = factor(c("Wed", "Wed", "Wed", "Thu", "Thu", "Thu"),
                    levels = c("Wed", "Thu")),
  count    = c(525, 305, 380, 520, 300, 0)
)
tapply(rides$count, list(rides$platform, rides$day), sum)
#>         Wed Thu
#> Android 685 300
#> iOS     525 520
```

Passing `list(rides$platform, rides$day)` pairs the row and column groups inside `tapply()`, summing `count` for every combination in one call. Wrapping `day` in `factor(..., levels = c("Wed", "Thu"))` keeps Wednesday on the left and Thursday on the right instead of alphabetical order (`Thu` before `Wed`).

`iOS` barely moved (`525` to `520`, down `1.0%`), while `Android` plunged from `685` to `300` (down `385`, or `56.2%`). That instantly narrows the hunt to **Android**.

=== step === tryit
## Try It: Isolate Which Android Group Broke

Now drill inside Android. Fill the two `____` blanks to:
1. Keep only the rows where `platform` equals `"Android"` in `android`, using `subset()` or bracket subsetting on `rides`.
2. Sum `android$count` by `android$group` and `android$day` with `tapply()` and `sum`, storing the result in `by_group`.

Then press **Check**.

```r
# Isolate which Android update group lost rides on Thursday
rides <- data.frame(
  group    = c("iOS", "Android_manual", "Android_auto",
               "iOS", "Android_manual", "Android_auto"),
  platform = c("iOS", "Android", "Android",
               "iOS", "Android", "Android"),
  day      = factor(c("Wed", "Wed", "Wed", "Thu", "Thu", "Thu"),
                    levels = c("Wed", "Thu")),
  count    = c(525, 305, 380, 520, 300, 0)
)

android <- ____
by_group <- ____
by_group
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*android[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*android[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*by_group[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*by_group[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*by_group[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bandroid\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*android[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*android[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?subset[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rides[ \\t]*,[ \\t]*(?:subset[ \\t]*=[ \\t]*)?(?:(?:rides\\$)?platform[ \\t]*==[ \\t]*(?:\"Android\"|'Android')|(?:\"Android\"|'Android')[ \\t]*==[ \\t]*(?:rides\\$)?platform|(?:rides\\$)?platform[ \\t]*!=[ \\t]*(?:\"iOS\"|'iOS'))[ \\t]*[)]|rides[ \\t]*\\x5B[ \\t]*(?:rides\\$platform[ \\t]*==[ \\t]*(?:\"Android\"|'Android')|(?:\"Android\"|'Android')[ \\t]*==[ \\t]*rides\\$platform|rides\\$platform[ \\t]*!=[ \\t]*(?:\"iOS\"|'iOS'))[ \\t]*,[ \\t]*\\x5D)|[(][ \\t]*(?:(?:(?:base::)?subset[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rides[ \\t]*,[ \\t]*(?:subset[ \\t]*=[ \\t]*)?(?:(?:rides\\$)?platform[ \\t]*==[ \\t]*(?:\"Android\"|'Android')|(?:\"Android\"|'Android')[ \\t]*==[ \\t]*(?:rides\\$)?platform|(?:rides\\$)?platform[ \\t]*!=[ \\t]*(?:\"iOS\"|'iOS'))[ \\t]*[)]|rides[ \\t]*\\x5B[ \\t]*(?:rides\\$platform[ \\t]*==[ \\t]*(?:\"Android\"|'Android')|(?:\"Android\"|'Android')[ \\t]*==[ \\t]*rides\\$platform|rides\\$platform[ \\t]*!=[ \\t]*(?:\"iOS\"|'iOS'))[ \\t]*,[ \\t]*\\x5D))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*by_group[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?android\\$count\\s*,\\s*(?:INDEX\\s*=\\s*)?list\\s*[(]\\s*(?:android\\$group\\s*,\\s*android\\$day|android\\$day\\s*,\\s*android\\$group)\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?sum(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|(?:base::)?with\\s*[(]\\s*android\\s*,\\s*(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?count\\s*,\\s*(?:INDEX\\s*=\\s*)?list\\s*[(]\\s*(?:group\\s*,\\s*day|day\\s*,\\s*group)\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?sum(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]\\s*[)])|[(]\\s*(?:(?:(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?android\\$count\\s*,\\s*(?:INDEX\\s*=\\s*)?list\\s*[(]\\s*(?:android\\$group\\s*,\\s*android\\$day|android\\$day\\s*,\\s*android\\$group)\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?sum(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|(?:base::)?with\\s*[(]\\s*android\\s*,\\s*(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?count\\s*,\\s*(?:INDEX\\s*=\\s*)?list\\s*[(]\\s*(?:group\\s*,\\s*day|day\\s*,\\s*group)\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?(?:base::)?sum(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]\\s*[)]))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Found it: Android_manual stayed steady (305 to 300), while Android_auto dropped from 380 straight to 0.", "no":"Filter rides to platform == \"Android\" first, then pass android$count, list(android$group, android$day), and sum into tapply()."}
::hint Start with android <- subset(rides, platform == "Android").
::hint Then run by_group <- tapply(android$count, list(android$group, android$day), sum).
::solution
```r
# Isolate which Android update group lost rides on Thursday
rides <- data.frame(
  group    = c("iOS", "Android_manual", "Android_auto",
               "iOS", "Android_manual", "Android_auto"),
  platform = c("iOS", "Android", "Android",
               "iOS", "Android", "Android"),
  day      = factor(c("Wed", "Wed", "Wed", "Thu", "Thu", "Thu"),
                    levels = c("Wed", "Thu")),
  count    = c(525, 305, 380, 520, 300, 0)
)

android <- subset(rides, platform == "Android")
by_group <- tapply(android$count, list(android$group, android$day), sum)
by_group
#>                Wed Thu
#> Android_auto   380   0
#> Android_manual 305 300
```

=== step === quiz
## What Proves the Root Cause Here?

Select **all** findings below that are part of the evidence chain proving an **Android v4.2 tracking bug** (not just restating the headline drop).

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right: the extreme z-score rules out noise, dock logs prove real rides kept happening, and the v4.1 vs v4.2 split pins the missing count to Android v4.2.", "no":"Check every option: a headline drop from 1,200 to 820 tells you something happened, not whether tracking broke or riders left."}
- Thursday's 820 rides sit 9.5 standard deviations below the 10-weekday baseline.
- Physical dock hardware still logged 1,196 locked bikes, nearly matching the 1,200 average.
- Rides on Android v4.1 (Android_manual) held flat (305 to 300), while rides on Android v4.2 (Android_auto) fell from 380 to 0.
- The overall dashboard total fell from 1,200 to 820.
::hint Three of the four clues combine to prove a tracking break on one version.
::hint Ask whether the headline drop from 1,200 to 820 alone distinguishes a bug from lost riders.

=== step === concept
## The Four-Check Order

You just walked ZipCycle through all four checks from broadest to sharpest. Next time a metric drops overnight, run the same sequence before chasing product theories: test whether the drop is real or normal noise, check **instrumentation**, scan for an outside shock, and finally slice by segment.

<img src="www/lesson-diagrams/Metric-Drop-Diagnosis/four-check-order.svg" alt="Four-check metric drop triage order: 1 Real vs noise, 2 Instrumentation, 3 Calendar or external shock, and 4 Segment isolation, pausing product hypotheses until checks 1 through 3 clear" class="lesson-diagram">

=== step === concept
## What You Send to the Team

Four quick checks replace a morning of guessing with a short message anyone can act on:

- **Status:** Real alert (`-9.5` SD against the 10-weekday baseline), not normal noise.
- **Cause:** Instrumentation break after Wednesday night's Android `v4.2` rollout. Physical dock logs stayed at **1,196** bikes locked, leaving **376** unlogged rides on the dashboard.
- **Context:** Clear weather, ordinary workday, normal payments.
- **Exact slice and action:** `iOS` (`525` to `520`) and `Android_manual` (`305` to `300`) held steady, while `Android_auto` (`v4.2`) fell `380` to `0`. Ask engineering to inspect the ride-completion event on Android `v4.2`.

On another day, only when Check 1 confirms a real drop, Check 2 confirms tracking is intact, and Check 3 finds no outside shock, have commuters actually completed fewer rides.

=== step === quiz
## Put the Triage in Order

Now that you have walked through all four checks on ZipCycle, drag or move them into the order you should run them when a primary metric suddenly plunges.

::reorder {"gate":true, "prompt":"Order these checks from first (1) to last (4):", "ok":"Right order: rule out normal noise, broken tracking, and outside shocks before slicing by segment to pinpoint the break.", "no":"Start with whether the drop is real compared to normal daily bounce, then check tracking and outside events, and finish by slicing into segments."}
- Real drop vs normal daily noise
- Instrumentation or tracking break
- Calendar or external shock
- Segment isolation
::hint First ask whether today is even unusual before investigating tracking code or slicing data.
::hint Save segment slicing for fourth, once you have checked noise, tracking, and the outside world.

=== step === quiz
## Quick Calibration: Score a New Alert

Before you wrap up, test your Check 1 instinct on a quieter alert. One month later, another weekday logs **1,100** completed rides against the same baseline mean (`1,200`) and standard deviation (`40`). Slide to the exact z-score for `1,100`.

::slider-guess {"gate":true, "min":-5, "max":0, "step":0.5, "start":-1, "answer":-2.5, "tol":0.1, "label":"How many standard deviations from normal is 1,100 rides?", "unit":" SD", "ok":"Right on -2.5 SD: (1100 - 1200) / 40 = -2.5, past the usual -2 bound and worth running Checks 2 to 4.", "no":"Subtract 1200 from 1100 to get -100, then divide by 40."}
::hint Start with the gap: 1100 - 1200 = -100 rides.
::hint Now divide -100 by the 40-ride standard deviation.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Base Manual: Arithmetic Mean](https://stat.ethz.ch/R-manual/R-devel/library/base/html/mean.html) - base `mean()` syntax and missing-value handling.
- [R Stats Manual: Standard Deviation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/sd.html) - standard deviation `sd()` syntax and missing-value handling.
- [R Base Manual: Apply a Function Over a Ragged Array (tapply)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/tapply.html) - grouping vectors by one or more factors.
- [Google Site Reliability Workbook](https://sre.google/workbook/table-of-contents/) - production monitoring, alerting, and systematic incident triage.

=== step === complete
## Diagnosis Complete

You just walked a sudden metric plunge through all four triage checks in order: testing **real vs. normal noise** with a baseline z-score, catching a **tracking break** against independent dock logs, ruling out **calendar and external shocks**, and **slicing by platform and update group** with `tapply()`.

Run those same four checks whenever a chart drops, and you will hand engineering the right ticket instead of pitching discounts for a broken event. When Checks 1 through 3 confirm riders really stopped finishing rides, breaking the user journey down stage by stage comes next in **Funnel Decomposition**.
