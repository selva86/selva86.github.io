---
title: "Survival and Event History Analysis Lesson 1: Censoring, Survival, and Hazard Functions"
description: "See why right-censoring biases ordinary averages, record time-to-event data as (time, event) pairs, and compute discrete hazard and survival curves in base R."
keywords: "survival analysis, right-censoring, hazard function, survival function, risk set, time-to-event data, base R"
mathjax: false
webr: true
curriculum_id: "4.140.1"
post_type: "LESSON"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "1"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: ""
course_next: "Kaplan-Meier-Curves-and-the-Log-Rank-Test"
lesson_access: "free"
catalog_blurb: "Handle right-censored lifetimes with risk sets, hazard rates, and survival curves."
target_minutes: "13"
---

=== step === cover
## Censoring, Survival, and Hazard Functions

<img src="www/lesson-scenes/What-Censoring-Does-to-Your-Data.webp" alt="Two serrated espresso grinder burr rings on parallel kraft-tan tracks: a worn amber ring stops early at a blunt stop-bar while an intact emerald ring runs into a vertical charcoal cutoff gate and continues past it as a dashed outline" class="lesson-scene-img">

A specialty coffee roaster tracks steel espresso grinder burrs across 10 neighborhood cafes to budget annual replacements. After 12 months, 5 burrs have worn out and been replaced, 2 left the study early while still grinding cleanly, and 3 are still running fine at the 12-month cutoff.

Averaging only the 5 replaced burrs gives a lifetime of just 6.6 months, which makes the steel look far weaker than it is. Yet counting the 5 still-working burrs as if they broke on the day tracking ended cuts off every month they still have left.

How do you measure true burr lifetime honestly when half your machines have not worn out yet?

=== step === concept
## A Tiny Cohort: Four Grinder Burrs

Start small with four example burrs (B1, B2, B5, and B8) pulled from the 10-burr logbook. Two wore out during the year, and two were still grinding when observation stopped.

| Burr | Months watched | What happened | True lifetime |
|---|---|---|---|
| B1 | 2 | Replaced (worn out) | Exactly 2 months |
| B2 | 4 | Cafe remodeled (still working) | More than 4 months |
| B5 | 8 | Replaced (worn out) | Exactly 8 months |
| B8 | 12 | Study ended (still working) | More than 12 months |

Notice the split. For B1 and B5, you know the exact month the burr failed. For B2 and B8, you only know a lower bound: their real failure lies somewhere to the right on the timeline.

Statisticians call that **right-censoring**. A right-censored record is not a missing row or a zero. It carries real evidence that the burr stayed intact for at least as many months as you watched it.

=== step === quiz
## Check: What Does a Censored Record Tell You?

Burr B8 reached the 12-month cutoff still grinding cleanly. Which statement accurately describes B8's true lifetime?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because B8 had not worn out by month 12, its true replacement month is strictly greater than 12.", "no":"B8 was still working at the 12-month cutoff, so we know it survived past 12 months, not when it will eventually wear out."}
- B8 wore out at exactly 12 months.
- B8 will last strictly more than 12 months.
- B8 should be treated as a missing value with no lifetime information.
- B8 is guaranteed to last at least 24 months.
::hint Ask whether B8 broke during the 12 months you watched it.
::hint Right-censoring gives you a lower bound, not an upper bound and not an exact failure date.

=== step === concept
## Recording Survival Data as (time, event) Pairs

If you store only a single `months` column, B8's `12` looks identical to a burr that actually broke in month 12. Time-to-event datasets solve this by storing every unit as a **(time, event)** pair.

| Burr | `time` | `event` | Plain-English meaning |
|---|---|---|---|
| B1 | 2 | 1 | Worn out and replaced at month 2 |
| B2 | 4 | 0 | Right-censored at month 4 (still working) |
| B5 | 8 | 1 | Worn out and replaced at month 8 |
| B8 | 12 | 0 | Right-censored at month 12 (still working) |

The convention is simple: `time` records how many months you observed the burr until either replacement or censoring (leaving early or reaching the end of tracking), while `event` is `1` if the replacement actually happened and `0` if the observation was right-censored.

Every method in survival analysis reads those two columns together so it never confuses a still-running machine with a broken one.

=== step === quiz
## Check: Encode Four Burr Stories

Match each cafe logbook note to its exact `(time, event)` pair, where `1` means the burr was replaced and `0` means it was still grinding cleanly.

::match {"gate":true, "prompt":"Match each burr story to its (time, event) record.", "pairs":[["Worn out and replaced at month 5","(5, 1)"],["Cafe closed at month 6, burr intact","(6, 0)"],["Still grinding at the 12-month cutoff","(12, 0)"],["Worn out and replaced at month 8","(8, 1)"]], "ok":"Clean encoding. Replacements get event = 1, while early departures and cutoff survivors get event = 0.", "no":"Use event = 1 only when the burr actually wore out and was replaced. Any intact burr leaving observation gets event = 0."}
::hint Check whether the burr actually failed or was still working when tracking ended.
::hint Both an early cafe closure and the end of the 12-month study are right-censored (event = 0).

=== step === concept
## Two Naive Averages, One Direction of Bias

Now that every burr is recorded as a `(time, event)` pair, step back to the full 10-burr cohort across all 10 cafes to see why ordinary averages go wrong. Five burrs failed (solid amber dots) and five were right-censored (hollow emerald rings with dashed arrows continuing into the unseen future).

<img src="www/lesson-diagrams/What-Censoring-Does-to-Your-Data/burr-timeline.svg" alt="Observation timeline for ten espresso grinder burrs showing five replacements in amber at months 2, 5, 8, 8, and 10, and five right-censored burrs in emerald at months 4, 6, 12, 12, and 12 continuing past the end of observation" class="lesson-diagram">

Notice why both ordinary averages pull your lifetime estimate downward:

- **Dropping censored rows** deletes B2, B4, and the longest-lived survivors (B8 to B10), leaving only the five burrs that broke inside the 12-month window (`6.6` months).
- **Treating censored times as events** keeps all 10 numbers, yet pretends B2 broke at month 4, B4 at month 6, and B8 to B10 at month 12, cutting off every remaining month after tracking stopped (`7.9` months).

Let's verify both naive averages in base R next.

=== step === concept
## Testing Both Naive Averages in Base R

Put the 10 `(time, event)` pairs into a base R data frame named `burrs` and compute both naive averages side by side. Filtering `burrs$time[burrs$event == 1]` drops all censored rows; calling `mean(burrs$time)` treats every censored month as a real failure (effectively capping each censored burr at its observed month).

```r
# Compare two naive averages on the 10 grinder burrs
burrs <- data.frame(
  burr = paste0("B", 1:10),
  time = c(2, 4, 5, 6, 8, 8, 10, 12, 12, 12),
  event = c(1, 0, 1, 0, 1, 1, 1, 0, 0, 0)
)
drop_mean <- mean(burrs$time[burrs$event == 1])
cap_mean <- mean(burrs$time)
c(drop_censored = drop_mean, treat_as_event = cap_mean)
#>  drop_censored treat_as_event 
#>            6.6            7.9 
```

Dropping censored rows averages `(2 + 5 + 8 + 8 + 10) / 5 = 6.6` months. Treating every censored burr as failed averages all 10 observed times to `7.9` months.

Neither number represents the true average burr lifetime, because the three 12-month survivors and two early departures never actually broke when tracking stopped.

=== step === quiz
## Predict: True Mean vs Both Naive Averages

Because the real 10-burr log hides what happens past month 12, we switch to a 500-burr simulation where we know the true uncensored average and can measure how far each shortcut misses it.

Suppose you simulate 500 grinder burrs whose **true** average lifetime is 13.6 months, then stop watching every burr at month 12 (so any burr lasting past 12 months is right-censored at 12).

::predict {"correct":1, "gate":true, "code":"c(drop_mean, cap_mean, true_mean)", "ok":"Exactly right. Dropping survivors removes the longest-lived burrs completely, capping them cuts off life after month 12, and both sit well below the true mean.", "no":"Think about what happens to a burr whose true lifetime is 18 months: dropping removes it altogether, while capping replaces 18 with 12."}
- Lowest: drop_mean, middle: cap_mean, highest: true_mean
- Lowest: cap_mean, middle: drop_mean, highest: true_mean
- Lowest: true_mean, middle: cap_mean, highest: drop_mean
- All three averages land within half a month of 13.6
::hint Any burr lasting past month 12 pulls the true mean upward, above 12.
::hint Dropping all 12-month survivors leaves only burrs that broke at or before month 12, so drop_mean must sit well below 12.

=== step === concept
## Proof by Simulation: Simulating 500 Wear-Out Lifetimes

Generate 500 synthetic lifetimes so you can see the uncensored truth before any cutoff hides it. Two base R helpers do the draw:

- `set.seed(42)` locks the random draw so your run produces the exact same numbers shown here.
- `rweibull()` draws from the Weibull wear-out distribution: `shape = 2` (above 1) makes older burrs fail more often, and `scale = 15` stretches lifetimes so the average sits near 13.6 months.

```r
# Simulate 500 uncensored grinder burr lifetimes
set.seed(42)
true_life <- rweibull(500, shape = 2, scale = 15)
round(head(true_life, 6), 2)
#> [1]  4.48  3.82 16.78  6.47  9.99 12.15
round(mean(true_life), 2)
#> [1] 13.61
```

Look at the first six lifetimes: entries 3 (`16.78`) and 6 (`12.15`) run past 12 months, and the true uncensored average across all 500 burrs is `13.61` months.

=== step === concept
## Proof by Simulation: Applying the 12-Month Cutoff

Now stop watching every burr at month 12 so you can see what a fixed study cutoff hides. Two base R helpers apply the cutoff across all 500 rows at once:

- `pmin()` compares each burr's lifetime against `12` element by element and keeps the smaller value (unlike `min()`, which returns one overall number).
- `as.integer()` turns `TRUE`/`FALSE` into `1` (replaced) and `0` (right-censored).

```r
# Apply a 12-month study cutoff to the 500 simulated burrs
set.seed(42)
true_life <- rweibull(500, shape = 2, scale = 15)
obs_time <- pmin(true_life, 12)
obs_event <- as.integer(true_life <= 12)
head(data.frame(
  true_life = round(true_life, 2),
  obs_time = round(obs_time, 2),
  obs_event = obs_event
), 6)
#>   true_life obs_time obs_event
#> 1      4.48     4.48         1
#> 2      3.82     3.82         1
#> 3     16.78    12.00         0
#> 4      6.47     6.47         1
#> 5      9.99     9.99         1
#> 6     12.15    12.00         0
```

Look at rows 3 and 6: true lifetimes of `16.78` and `12.15` months are both clipped to `12.00` with `obs_event = 0`. Everything past month 12 vanishes from the observed record.

=== step === concept
## Proof by Simulation: Known Truth vs Naive Means

Now count how many of the 500 burrs hit the 12-month cutoff and compare the true average against both naive shortcuts. Inside `sum(obs_event == 0)`, R counts `1` for every `TRUE`, so summing a logical test gives the exact number of matching rows.

```r
# Count censored burrs and compare true vs naive means
set.seed(42)
true_life <- rweibull(500, shape = 2, scale = 15)
obs_time <- pmin(true_life, 12)
obs_event <- as.integer(true_life <= 12)
censored_n <- sum(obs_event == 0)
c(
  true_mean = round(mean(true_life), 2),
  cap_mean = round(mean(obs_time), 2),
  drop_mean = round(mean(obs_time[obs_event == 1]), 2),
  censored_n = censored_n
)
#>  true_mean   cap_mean  drop_mean censored_n 
#>      13.61       9.92       7.37     276.00 
```

More than half the burrs (`276` of `500`) were still grinding at the 12-month cutoff. Capping them at 12 gives `9.92` months, underestimating the true `13.61`-month lifetime by `3.69` months.

Dropping them completely is even worse: `7.37` months misses the truth by `6.24` months, nearly cutting the true burr life in half. A coffee roaster budgeting from that figure would buy almost twice as many replacement burrs as needed.

=== step === tryit
## Try It: Count Censored Burrs and Check the Dropped Mean

Use the 10-burr data frame below to count how many burrs were right-censored (`event == 0`) and compute the biased mean obtained by keeping only replaced burrs (`event == 1`). Use `sum()` for `censored_n` and `mean()` with logical filtering for `drop_mean`.

```r
# Fill in the two blanks for the 10-burr cohort
burrs <- data.frame(
  burr = paste0("B", 1:10),
  time = c(2, 4, 5, 6, 8, 8, 10, 12, 12, 12),
  event = c(1, 0, 1, 0, 1, 1, 1, 0, 0, 0)
)
censored_n <- ____
drop_mean <- ____
c(censored_n = censored_n, drop_mean = drop_mean)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*censored_n[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*censored_n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*drop_mean[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*drop_mean[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*censored_n[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)]|(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)|[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)]|(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)|[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)]))[ \\t]*[)])|with[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*(?:(?:(?:event[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*event)|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)]|event|[(][ \\t]*event[ \\t]*[)]))|[(][ \\t]*(?:(?:event[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*event)|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)]|event|[(][ \\t]*event[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:event[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*event)|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)]|event|[(][ \\t]*event[ \\t]*[)]))|[(][ \\t]*(?:(?:event[ \\t]*==[ \\t]*0(?:L)?|0(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*1(?:L)?|1(?:L)?[ \\t]*!=[ \\t]*event)|![ \\t]*(?:as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)]|event|[(][ \\t]*event[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*drop_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:(?:burrs\\$time|burrs\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])|[(][ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*[)])[ \\t]*\\x5D|burrs[ \\t]*\\x5B[ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D|burrs[ \\t]*\\x5B[ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*,[ \\t]*\\x5D(?:\\$time|\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D)|subset[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*[)](?:\\$time|\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D)|with[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*time[ \\t]*\\x5B[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)])|[(][ \\t]*(?:(?:burrs\\$time|burrs\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])|[(][ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*[)])[ \\t]*\\x5D|burrs[ \\t]*\\x5B[ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D|burrs[ \\t]*\\x5B[ \\t]*(?:(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|(?:(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D))|as\\.logical[ \\t]*[(][ \\t]*(?:burrs\\$event|burrs\\x5B\\x5B[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D\\x5D|burrs\\x5B[ \\t]*,[ \\t]*(?:\"event\"|'event')[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*,[ \\t]*\\x5D(?:\\$time|\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D)|subset[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*[)](?:\\$time|\\x5B\\x5B[ \\t]*(?:\"time\"|'time')[ \\t]*\\x5D\\x5D)|with[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*time[ \\t]*\\x5B[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[ \\t]*[(][ \\t]*burrs[ \\t]*,[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:time[ \\t]*\\x5B[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*\\x5D|[(][ \\t]*time[ \\t]*\\x5B[ \\t]*(?:(?:event[ \\t]*==[ \\t]*1(?:L)?|1(?:L)?[ \\t]*==[ \\t]*event)|(?:event[ \\t]*!=[ \\t]*0(?:L)?|0(?:L)?[ \\t]*!=[ \\t]*event)|as\\.logical[ \\t]*[(][ \\t]*event[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$","gate":true,"ok":"Spot on: censored_n is 5 and drop_mean is 6.6 months, computed straight from burrs rather than hardcoded.","no":"Compute censored_n using sum() with burrs$event == 0, and compute drop_mean using mean() on burrs$time filtered to burrs$event == 1."}
::hint Remember TRUE counts as 1 inside sum(), so sum(burrs$event == 0) counts censored rows.
::hint Filter burrs$time inside square brackets: burrs$time[burrs$event == 1].
::solution
```r
# Fill in the two blanks for the 10-burr cohort
burrs <- data.frame(
  burr = paste0("B", 1:10),
  time = c(2, 4, 5, 6, 8, 8, 10, 12, 12, 12),
  event = c(1, 0, 1, 0, 1, 1, 1, 0, 0, 0)
)
censored_n <- sum(burrs$event == 0)
drop_mean <- mean(burrs$time[burrs$event == 1])
c(censored_n = censored_n, drop_mean = drop_mean)
```

=== step === concept
## The Risk Set: Who Is Still Being Watched?

Instead of trying to average incomplete times all at once, step forward **one failure month at a time**. At each failure month `t`, count which burrs are still intact and still under observation right before month `t`, and how many failed at month `t` (`events`).

<img src="www/lesson-diagrams/What-Censoring-Does-to-Your-Data/risk-set-exit.webp" alt="Two intact emerald grinder burr rings stay inside a kraft-tan lane heading toward a vertical charcoal gate, while one intact emerald ring lifts above on a dashed arc and one worn amber ring stops below at a blunt bar." data-caption="Both worn amber failures and intact emerald departures leave the lane before the next gate, shrinking the risk set." class="lesson-intuition-img">

Months with zero failures (like 4, 6, and 12) do not get their own row because nothing broke there; censored burrs simply reduce the count at later failure months.

| Failure month `t` | Burrs that already left earlier | `at_risk` | `events` |
|---|---|---|---|
| 2 | None | 10 | 1 (B1) |
| 5 | B1 failed (2), B2 censored (4) | 8 | 1 (B3) |
| 8 | B1, B3 failed; B2, B4 censored (4, 6) | 6 | 2 (B5, B6) |
| 10 | B1, B3, B5, B6 failed; B2, B4 censored | 4 | 1 (B7) |

That shrinking pool (`10`, `8`, `6`, `4`) is called the **risk set**, written `at_risk`.

This is how survival analysis uses censored burrs honestly: B2 stayed in the risk set at month 2 before its cafe remodeled at month 4, and B4 stayed in the risk set at months 2 and 5 before closing at month 6. Neither is thrown away, and neither is counted as a failure.

Meanwhile, B8, B9, and B10 stay intact through month 12, so month 10 holds B7, B8, B9, and B10.

=== step === quiz
## Check: Size of the Risk Set

In the 10-burr cohort, 1 burr failed at month 2, 1 was censored at month 4, 1 failed at month 5, and 1 was censored at month 6. Slide to the number of burrs still in the risk set entering month 8.

::slider-guess {"gate":true, "min":1, "max":10, "step":1, "start":5, "answer":6, "tol":0, "label":"Burrs at risk at month 8", "unit":" burrs", "ok":"Correct. Subtract all 4 burrs that already failed or left before month 8 (10 - 4 = 6 still at risk).", "no":"Remember that both prior failures and prior censored departures leave the risk set before month 8."}
::hint Count how many burrs left observation strictly before month 8, whether failed or censored.
::hint Start with 10 burrs and subtract B1 (2), B2 (4), B3 (5), and B4 (6).

=== step === concept
## Discrete Hazard: Failure Fraction Among Those at Risk

Both month 2 and month 10 saw exactly **1 failure**, yet those two failures do not represent the same risk. At month 2, 1 of 10 watched burrs failed (`1 / 10 = 10%`); by month 10, 1 of only 4 remaining burrs failed (`1 / 4 = 25%`), 2.5 times as high.

Dividing `events` by `at_risk` puts every failure month on a fair per-machine scale. Statisticians call that ratio the **discrete hazard**, written `h(t) = events / at_risk`.

| Failure month `t` | `at_risk` | `events` | Discrete hazard `h(t)` |
|---|---|---|---|
| 2 | 10 | 1 | `1 / 10 = 0.1000` (10.0%) |
| 5 | 8 | 1 | `1 / 8 = 0.1250` (12.5%) |
| 8 | 6 | 2 | `2 / 6 = 0.3333` (33.3%) |
| 10 | 4 | 1 | `1 / 4 = 0.2500` (25.0%) |

Raw failure counts hide aging and wear-out because the pool keeps shrinking. Once you divide by `at_risk`, the later months clearly carry much higher failure risk per working burr than month 2 did.

=== step === concept
## Interactive View: Hazard Rate Across Failure Months

Explore the discrete hazard `h(t)` across the four failure months below. Toggle `bar` to compare each month's discrete failure fraction directly, or switch to `line` to see how failure risk climbs from early months into the wear-out months (with a small-sample bump at month 8 where two burrs failed together).

Press Run to redraw the chart in R (the widget pre-loads the four hazard rows above as `burr_hazard` and plots them with the `ggplot2` package).

::widget chart-plotter {"data":[{"x":2,"y":0.1},{"x":5,"y":0.125},{"x":8,"y":0.3333},{"x":10,"y":0.25}],"geoms":["bar","line"],"x":"month","y":"hazard","code":{"bar":"ggplot(burr_hazard, aes(factor(month), hazard)) +\n  geom_col()","line":"ggplot(burr_hazard, aes(month, hazard)) +\n  geom_line()"}}

Notice what is absent from this chart: months 4 and 6 have no hazard bar because zero burrs failed there. B2 and B4 simply stepped out of `at_risk` after those months without inflating `events`.

=== step === quiz
## Check: Reading Discrete Hazard Honestly

Which of the following statements about discrete hazard `h(t)` and the risk set are true for our 10-burr cohort? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right. Censored burrs contribute to the denominator until they leave, and a smaller risk set makes 1 failure at month 10 a much larger hazard than 1 failure at month 2.", "no":"Check both the numerator and denominator of h(t) = events / at_risk. Only actual replacements enter events, and at_risk shrinks after every failure or censoring."}
- A burr censored at month 6 counts in at_risk at months 2 and 5, then leaves before month 8.
- A burr censored at month 6 is added to events in month 6.
- Month 10 has a higher hazard (0.2500) than month 2 (0.1000) even though both saw 1 failure.
- The denominator at_risk stays fixed at 10 across every failure month.
::hint Remember that discrete hazard is events / at_risk, computed among burrs still intact and still observed.
::hint Two of the four statements are true; the other two either put censored burrs in the wrong place or freeze the denominator.

=== step === concept
## Step-Down Survival: Two Months by Hand
::prose-only concrete hand calculation for months 2 and 5 before introducing the general step-down formula

Discrete hazard tells you failure risk during one month. To find the chance a burr survives all the way past month 10, multiply the surviving fractions one failure month at a time, starting with months 2 and 5 by hand.

At month 2, 1 of 10 burrs fails, so `9 / 10 = 0.9000` survive past month 2.

At month 5, 8 burrs are still at risk (after B1 failed at month 2 and B2 was censored at month 4) and 1 fails, so `7 / 8 = 0.8750` of them continue. Multiply the two surviving fractions together: `0.9000 * (7 / 8) = 0.7875`.

=== step === concept
## Building the Step-Down Survival Function

Carry that exact step-by-step multiplication across all four failure months. In general, `1 - h(t)` is the conditional survival probability at month `t`, and months with zero failures leave survival unchanged (multiplying by `1`).

Multiplying `1 - h(t)` across failure months builds the **survival function** `S(t) = cumprod(1 - h)`. Here `h` is the vector of discrete hazards through month `t`, and `cumprod()` computes the running cumulative product:

- Start at month 0 with `S(0) = 1.0000` (all burrs intact).
- Month 2: `1.0000 * (1 - 1/10) = 0.9000`
- Month 5: `0.9000 * (1 - 1/8) = 0.7875`
- Month 8 (after B3 failed at month 5 and B4 was censored at month 6, 2 of 6 fail): `0.7875 * (1 - 2/6) = 0.5250`
- Month 10 (after B5 and B6 failed at month 8, 1 of 4 fails): `0.5250 * (1 - 1/4) = 0.3938` (rounded from `0.39375`)

=== step === concept
## Honest Step-Down Curve vs the Naive Curve

Plotting `S(t)` shows the survival probability stepping down across the 12-month window. The emerald curve drops **only** at failure months and stays flat across censored ticks (vertical marks at B2, B4, and the three survivors at month 12).

<img src="www/lesson-diagrams/What-Censoring-Does-to-Your-Data/survival-step.svg" alt="Step-down survival curve S(t) dropping to 0.9000 at month 2, 0.7875 at month 5, 0.5250 at month 8, and 0.3938 at month 10, compared with a dashed naive curve ignoring early departures that stops at 0.5000" class="lesson-diagram">

The dashed naive curve computes `1 - cumsum(events) / 10`, where `cumsum()` is the running cumulative sum of failures so far.

Unlike the earlier naive averages (which biased downward by dropping or capping censored burrs), this shortcut biases upward. Keeping B2 and B4 in the denominator forever treats them as intact even after tracking stopped.

With 5 failures total by month 10, it claims `1 - 5/10 = 50.0%` survive past month 10, overstating the honest `39.4%` by `10.6` percentage points.

=== step === quiz
## Check: Order the Survival Calculation

Arrange these four steps in the exact order needed to turn `(time, event)` rows into a step-down survival curve `S(t)`.

::reorder {"gate":true, "prompt":"Drag or move the steps into their true calculation order.", "ok":"You have the full recipe down: find failure months, count the shrinking risk set and events, divide for hazard, and cumulatively multiply (1 - hazard) for survival.", "no":"Think about dependencies: you cannot divide events / at_risk before counting them, and you cannot multiply 1 - hazard before computing hazard."}
- Collect and sort the unique months where event == 1.
- At each failure month, count at_risk (burrs still intact right before t) and events (failures at month t).
- Compute discrete hazard as hazard = events / at_risk.
- Multiply surviving fractions cumulatively as survival = cumprod(1 - hazard).
::hint Which step reads the raw burrs data frame directly to decide which months get a row?
::hint Survival S(t) needs hazard h(t) first, and hazard needs both events and at_risk.

=== step === concept
## Pulling Failure Months

Now turn those four steps into base R code. Start by pulling the distinct failure months `ev_t` from `burrs` using `sort(unique(...))`, which drops duplicate failure times (month 8 appears twice) and orders the result from earliest to latest.

```r
# Extract the distinct failure months in order
burrs <- data.frame(
  time = c(2, 4, 5, 6, 8, 8, 10, 12, 12, 12),
  event = c(1, 0, 1, 0, 1, 1, 1, 0, 0, 0)
)
ev_t <- sort(unique(burrs$time[burrs$event == 1]))
ev_t
#> [1]  2  5  8 10
```

That gives the four failure months `2, 5, 8, 10`.

=== step === concept
## Counting the Risk Set and Events in a Loop

With `ev_t` ready, two base R helpers keep the counting loop clean: `numeric()` pre-allocates a vector of zeros to store results, and `seq_along()` generates safe loop positions `1, 2, ..., length(ev_t)`.

```r
# Build the risk set and count events at each failure month
burrs <- data.frame(
  time = c(2, 4, 5, 6, 8, 8, 10, 12, 12, 12),
  event = c(1, 0, 1, 0, 1, 1, 1, 0, 0, 0)
)
ev_t <- sort(unique(burrs$time[burrs$event == 1]))
at_risk <- numeric(length(ev_t))
events <- numeric(length(ev_t))
for (i in seq_along(ev_t)) {
  at_risk[i] <- sum(burrs$time >= ev_t[i])
  events[i] <- sum(burrs$time == ev_t[i] & burrs$event == 1)
}
data.frame(month = ev_t, at_risk, events)
#>   month at_risk events
#> 1     2      10      1
#> 2     5       8      1
#> 3     8       6      2
#> 4    10       4      1
```

Note the same-month tie convention used to count `at_risk`: `sum(burrs$time >= ev_t[i])` uses `>=` because a burr censored in the same month as a failure was still intact when that failure happened. If a burr were censored in month 5 alongside the month 5 failure (B3), it would count in `at_risk` at month 5 and leave right after.

Those four rows match the hand-built risk-set table (`at_risk`: `10, 8, 6, 4`): `at_risk` drops whenever a burr either fails or leaves early while still working, and `events` counts only actual replacements.

=== step === concept
## Computing Hazard and Survival From Those Counts

With `ev_t`, `at_risk`, and `events` in hand, three short lines produce the full step-down table: `hazard` divides failures by those at risk, `cumprod(1 - hazard)` builds `survival`, and `1 - cumsum(events) / 10` computes the naive fixed-denominator curve `naive_s`.

```r
# Compute hazard, survival, and the naive curve from those counts
ev_t <- c(2, 5, 8, 10)
at_risk <- c(10, 8, 6, 4)
events <- c(1, 1, 2, 1)
hazard <- events / at_risk
survival <- cumprod(1 - hazard)
naive_s <- 1 - cumsum(events) / 10
data.frame(month = ev_t, at_risk, events,
           hazard = round(hazard, 4), survival = round(survival, 4),
           naive_s = round(naive_s, 4))
#>   month at_risk events hazard survival naive_s
#> 1     2      10      1 0.1000   0.9000     0.9
#> 2     5       8      1 0.1250   0.7875     0.8
#> 3     8       6      2 0.3333   0.5250     0.6
#> 4    10       4      1 0.2500   0.3938     0.5
```

Look at month 10: honest `survival` is `0.3938` while `naive_s` is `0.5000` (printed as `0.5`), a gap of `10.6` percentage points.

`survival` crosses below `50%` at month 10 (dropping from `0.5250` to `0.3938`). Because B8, B9, and B10 are censored at month 12 with zero failures after month 10, it then stays flat at `0.3938` through year end.

=== step === tryit
## Try It: Compute Hazard and Survival From the Risk Set

The vectors `ev_t`, `at_risk`, and `events` for the 10-burr cohort are loaded below. Fill in the two blanks to compute the discrete `hazard` vector and the step-down `survival` vector using `cumprod()`.

```r
# Fill in the two blanks using events, at_risk, and hazard
ev_t <- c(2, 5, 8, 10)
at_risk <- c(10, 8, 6, 4)
events <- c(1, 1, 2, 1)
hazard <- ____
survival <- ____
data.frame(month = ev_t, hazard = round(hazard, 4), survival = round(survival, 4))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*hazard[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*hazard[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*survival[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*survival[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*survival[ \\t]*(?:<-|=)(?![=])[^\\r\\n#;]*\\bhazard\\b(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*hazard[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*hazard[ \\t]*(?:<-|=)[ \\t]*(?:events[ \\t]*/[ \\t]*at_risk|[(][ \\t]*events[ \\t]*/[ \\t]*at_risk[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*survival[ \\t]*(?:<-|=)[ \\t]*(?:base::)?cumprod[ \\t]*[(][ \\t]*(?:(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:(?:hazard|[(][ \\t]*hazard[ \\t]*[)])|(?:events[ \\t]*/[ \\t]*at_risk|[(][ \\t]*events[ \\t]*/[ \\t]*at_risk[ \\t]*[)]))|[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:(?:hazard|[(][ \\t]*hazard[ \\t]*[)])|(?:events[ \\t]*/[ \\t]*at_risk|[(][ \\t]*events[ \\t]*/[ \\t]*at_risk[ \\t]*[)]))[ \\t]*[)])|(?:[(][ \\t]*at_risk[ \\t]*-[ \\t]*events[ \\t]*[)][ \\t]*/[ \\t]*(?:at_risk|[(][ \\t]*at_risk[ \\t]*[)])|[(][ \\t]*[(][ \\t]*at_risk[ \\t]*-[ \\t]*events[ \\t]*[)][ \\t]*/[ \\t]*(?:at_risk|[(][ \\t]*at_risk[ \\t]*[)])[ \\t]*[)]))[ \\t]*[)][ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$","gate":true,"ok":"Well done. You computed the exact discrete hazard and step-down survival probabilities: 0.9000, 0.7875, 0.5250, and 0.3938.","no":"Set hazard to events / at_risk, then set survival to cumprod(1 - hazard)."}
::hint Divide failures by the number of burrs still being watched: events / at_risk.
::hint Wrap 1 - hazard inside cumprod() to multiply the surviving fractions step by step.
::solution
```r
# Fill in the two blanks using events, at_risk, and hazard
ev_t <- c(2, 5, 8, 10)
at_risk <- c(10, 8, 6, 4)
events <- c(1, 1, 2, 1)
hazard <- events / at_risk
survival <- cumprod(1 - hazard)
data.frame(month = ev_t, hazard = round(hazard, 4), survival = round(survival, 4))
```

=== step === quiz
## Check: Putting the Whole Idea Together

Fill in the two blanks to lock in the rule for handling still-working units in survival data.

::fill-blank {"gate":true, "prompt":"A burr still grinding at month 12 is called ___, so it stays in the risk set through month 12 and leaves with event equal to ___ instead of distorting the failure count (numerator).", "blanks":["right-censored","0"], "bank":["right-censored","0","1","dropped"], "ok":"Exactly. Keeping right-censored units in the risk set with event = 0 uses every observed month honestly.", "no":"A still-working unit is not dropped and did not fail, so check its label and event indicator."}
::hint What term describes an observation whose true failure time lies beyond the end of tracking?
::hint Which event code marks a unit that did not experience the failure event?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Therneau, T. M. [The survival Package on CRAN](https://cran.r-project.org/web/packages/survival) and [source repository](https://github.com/therneau/survival), the core R package implementing survival objects and estimators.
- UCLA Office of Advanced Research Computing. [Introduction to Survival Analysis in R](https://stats.oarc.ucla.edu/r/seminars/intro-survival/), covering censoring, risk sets, and event-history workflows.
- NIST/SEMATECH. [e-Handbook of Statistical Methods, Chapter 8: Assessing Product Reliability](https://www.itl.nist.gov/div898/handbook/apr/), covering time-censored and failure-censored lifetime data.

=== step === complete
## You Now Handle Censored Lifetimes Honestly

You saw why right-censoring breaks ordinary averages: both dropping still-working units and capping them at their censoring time or study cutoff underestimate true duration.

By recording each unit as a `(time, event)` pair, you kept censored observations in the risk set right until they left, computed discrete hazard `h(t) = events / at_risk`, and stepped down survival with `S(t) = cumprod(1 - h)`.

Next, you will turn this exact step-down calculation into formal Kaplan-Meier curves with confidence intervals and compare two groups with the log-rank test.
