---
title: "Experimental Design and A/B Testing Lesson 1: Principles of Experimental Design"
description: "Why random assignment, not raw sample size, determines whether a study estimates a treatment effect cleanly, with base R simulations."
catalog_blurb: "Diagnose biased study designs and verify randomization by simulation"
post_type: "LESSON"
curriculum_id: "4.120.1"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: 1
course_total: 8
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: ""
course_next: "Randomize-What-You-Can-Block-What-You-Cannot"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Principles of Experimental Design

<img src="www/lesson-scenes/Designing-a-Study-That-Can-Answer-the-Question.webp" alt="A tilted balance scale weighed down on the left by a tall stack of emerald transit passes beside a smartphone showing alert waves, lifted against two kraft-tan passes on the right" class="lesson-scene-img">

A city transit agency launches a free text alert five minutes before each bus arrives. Anyone can opt in on their phone, and after one month (October) the agency pulls trip counts for 4,000 pass holders.

In that same-month opt-in check, Alert ON riders took **17.0 trips** and Alert OFF riders took **12.9 trips**, a gap of **+4.1 trips** per rider. Yet daily commuters rushed to opt in first. Trying to dodge opt-in by comparing October against September runs into its own snag: schools reopened in October, lifting ridership citywide.

Did the alert actually cause +4.1 extra trips, or did the study design create most of that gap before a single text went out?

=== step === concept
## Why Four Riders Already Break the Comparison

Picture a tiny bus system with just four commuters. Suppose the real effect of the text alert is **+1.5 trips per month** for everyone, and nothing else changes.

| Rider | Usual monthly trips (hidden) | Alert choice | Alert effect received | Observed trips |
|---|---|---|---|---|
| Maya | 18 | ON | +1.5 | 19.5 |
| Devon | 16 | ON | +1.5 | 17.5 |
| Priya | 10 | OFF | 0.0 | 10.0 |
| Sam | 12 | OFF | 0.0 | 12.0 |

Compute both averages from the final column, which is all the agency actually sees:

- Alert ON average: (19.5 + 17.5) / 2 = **18.5 trips**
- Alert OFF average: (10.0 + 12.0) / 2 = **11.0 trips**
- Observed gap: 18.5 - 11.0 = **+7.5 trips**

The alert only added **+1.5 trips**. The extra **+6.0 trips** came straight from who signed up: Maya and Devon already rode more often (average 17.0) than Priya and Sam (average 11.0).

When people pick their own group, that is **self-selection**. Because rider habits and alert status move together, the two effects tangle into **confounding**, and a simple average cannot pull them apart.

=== step === quiz
## Spot the Baseline Gap in the Four-Rider Example

Remember those four commuters before any alert exists: Maya (18 trips) and Devon (16 trips) chose Alert ON, while Priya (10 trips) and Sam (12 trips) stayed Alert OFF.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.5, "start":3, "answer":6, "tol":0.5, "label":"If the text alert had zero real effect (0.0 extra trips), how many more trips would Alert ON still average over Alert OFF?", "unit":" trips", "ok":"Spot on. Alert ON averages (18 + 16) / 2 = 17.0 trips and Alert OFF averages (10 + 12) / 2 = 11.0 trips, leaving a +6.0-trip phantom gap.", "no":"Compare the baseline averages without the alert: (18 + 16) / 2 minus (10 + 12) / 2."}
::hint Average Maya (18) and Devon (16) for the Alert ON baseline, then average Priya (10) and Sam (12) for Alert OFF.
::hint Subtract the Alert OFF baseline (11.0) from the Alert ON baseline (17.0).

=== step === concept
## Why Before-After Fails Too

To dodge opt-in bias, the agency tries a second shortcut: give the alert to everyone on Route 12 in October and compare their trips to September.

<img src="www/lesson-diagrams/Designing-a-Study-That-Can-Answer-the-Question/time-confounding-rain.webp" alt="Two identical emerald-and-tan city buses side by side beneath one shared raincloud dropping uniform charcoal raindrops on both equally, with three amber alert waves radiating from the left bus only" data-caption="The shared raincloud stands for time confounding hitting both routes equally; tracking the left alert bus alone mixes weather with the alert." class="lesson-intuition-img">

| Bus line | September (no alert) | October (test month) | Change |
|---|---|---|---|
| Route 12 (gets alert in October) | 14.0 trips | 16.9 trips | +2.9 trips |
| Neighboring route (no alert either month) | 14.0 trips | 15.4 trips | +1.4 trips |

Route 12 climbed by **+2.9 trips**, nearly double our assumed **+1.5-trip** alert effect. A neighboring route with no alerts at all also climbed by **+1.4 trips** because schools reopened and autumn rain drove more people onto buses.

A **before-after design** removes self-selection, yet invites **time confounding**: weather, holidays, school calendars, and fare changes move along with the calendar. You need a comparison group measured during the exact same month.

=== step === quiz
## Diagnose Each Study Setup

Match each description to the exact term it illustrates.

::match {"gate":true, "prompt":"Pair each transit study situation with its matching concept.", "pairs":[["Self-selection","Daily commuters rush to opt in to alerts while occasional riders ignore them."],["Time confounding","Alerts turn on in October, the same month school commutes and rainstorms begin."],["True treatment (alert) effect","Extra trips caused solely by receiving the alert, with everything else held equal."],["Valid comparison","Alert ON and Alert OFF riders tracked during the exact same month, assigned fairly rather than by opt-in."]],"ok":"Right. Knowing which mechanism created the gap tells you whether the estimate measures the alert or something else.", "no":"Check whether the gap comes from who chose the alert, when the alert started, or the alert itself."}
::hint Self-selection is about people choosing their group; time confounding is about outside events changing across months.

=== step === concept
## Random Assignment Breaks the Tie

To test the alert fairly, stop letting commuters pick their own group and stop comparing two different months. Instead, flip a fair coin for each commuter pass so everyone faces the same chance of landing in Alert ON or Alert OFF during October.

<img src="www/lesson-diagrams/Designing-a-Study-That-Can-Answer-the-Question/self-select-vs-random.svg" alt="Side-by-side comparison of 12 riders under self-selection versus random assignment. Under self-selection, Alert ON gets 5 regular and 1 occasional rider (avg baseline 16.0) while Alert OFF gets 1 regular and 5 occasional riders (avg baseline 12.0), a +4.0 gap. Under random assignment, both groups get 3 regular and 3 occasional riders (avg baseline 14.0 each), a 0.0 gap." class="lesson-diagram">

That coin flip is **random assignment**. It works because the decision to turn alerts ON no longer depends on any trait the rider already had.

As a result, random assignment balances **both** differences you recorded (like past bus rides) and **unobserved** differences you never measured (like how much a rider hates standing in the rain).

The 12-rider 3/3 split above shows typical balance across many random draws, not a guarantee of an exact 50/50 split on every single small sample. With only 4 riders, chance can still hand one group both heavy riders, so balance becomes reliable only once groups reach hundreds or thousands of riders.

=== step === quiz
## What Does Random Assignment Actually Balance?

Suppose the transit agency randomly assigns commuters to Alert ON or Alert OFF for the month of October. Select all items that random assignment balances on average.

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. Random assignment balances both recorded and unrecorded baseline traits on average, while a same-month control group handles October weather.", "no":"Look closely at which claims confuse average balance with a tiny-sample guarantee or drop the same-month comparison."}
- Whether a rider already commutes every weekday (recorded in pass history)
- A rider's hidden patience for waiting at a rainy stop (never recorded anywhere)
- Seasonal rainstorms in October if you drop the Alert OFF group and only compare October to September
- Exact equality between Alert ON and Alert OFF baselines even when a study has just 4 riders
::hint Random assignment breaks links with every pre-existing rider trait, whether stored in a database or not.
::hint Coin flips only balance groups on average, and they cannot replace a same-month control group.

=== step === concept
## Four Choices to Lock Before Collecting Data

Now translate random assignment and a same-month control into four concrete design choices.

Writing them down before turning on a single text alert keeps you from hunting for a comparison after seeing the numbers.

<img src="www/lesson-diagrams/Designing-a-Study-That-Can-Answer-the-Question/four-design-choices.svg" alt="Four connected cards showing the choices locked before data collection: 1. Experimental unit (one commuter pass, not one trip), 2. Assignment (random coin flip, not self opt-in), 3. Comparison (Alert OFF riders in the same calendar month), 4. Outcome metric (30-day bus trips counted the same way for all)." class="lesson-diagram">

- **Experimental unit:** the individual person or object assigned to a group. Here, assign each **commuter pass**, not each individual trip, because flipping a coin per trip puts the same rider into both groups.
- **Assignment mechanism:** the rule deciding who gets the alert. A random coin flip beats opt-in or "first 2,000 sign-ups."
- **Comparison (control):** what Alert ON is measured against. Keeping Alert OFF riders in the same calendar month cancels out October rain and school schedules.
- **Outcome metric:** one concrete number collected the same way for both groups, such as total bus trips over 30 days.

Once those four choices are on paper, resist swapping the metric or the control group when early results look disappointing.

=== step === quiz
## Identify the Design Choices in the Bus Study

Complete the sentence using the exact terms for the transit experiment.

::fill-blank {"gate":true, "prompt":"In the bus alert study, each commuter pass is the ___, and each rider's 30-day trip count is the ___.", "blanks":["experimental unit","outcome metric"], "bank":["experimental unit","outcome metric","assignment mechanism","control group"], "ok":"Exactly right. You assign the treatment to each commuter pass and judge the effect using 30-day trips.", "no":"Think about which choice names who gets assigned and which choice names the number you record at the end."}
::hint The assignment mechanism is the random coin flip, and the control group is the Alert OFF riders.

=== step === concept
## Generate 4,000 Baseline Commuters

In real life, nobody hands you a column of hidden baseline habits. In R, we can act as nature for 4,000 commuters and start by generating each rider's usual monthly trips before any text alert exists.

- `set.seed(104)` locks the random number generator so your run reproduces the exact same numbers shown here.
- `rnorm(n, mean = 14, sd = 4)` draws each rider's usual baseline monthly trips from a Normal (bell-shaped) distribution (centered at 14, standard deviation 4).

```r
# Generate 4,000 baseline monthly trip counts
set.seed(104)
n <- 4000
baseline <- rnorm(n, mean = 14, sd = 4)
round(c(mean_base = mean(baseline), sd_base = sd(baseline)), 2)
#> mean_base   sd_base 
#>     14.07      3.93
```

The average simulated commuter takes **14.07** usual trips per month (`mean_base`), with a standard deviation of **3.93** trips (`sd_base`). Both numbers sit close to our target 14 and 4, differing slightly because of ordinary random sampling wobble.

=== step === concept
## Simulate Opt-In Enrollment

Next, rebuild the same 4,000 baselines (each interactive R box runs fresh, so we rebuild `baseline` first) and let heavier riders opt in more often.

- `ifelse(baseline > 14, 0.70, 0.25)` picks a 70% opt-in chance when `baseline > 14` and a 25% chance otherwise.
- `rbinom(n, size = 1, prob = opt_prob)` flips one weighted coin per rider (`1` for Alert ON, `0` for Alert OFF).
- `sum(alert_self == 1)`: `alert_self == 1` returns `TRUE`/`FALSE`, which R treats as `1`/`0`, so `sum()` counts matching riders (and `== 0` counts Alert OFF).

```r
# Simulate opt-in enrollment for the same 4,000 commuters
set.seed(104)
n <- 4000
baseline <- rnorm(n, mean = 14, sd = 4)
opt_prob <- ifelse(baseline > 14, 0.70, 0.25)
alert_self <- rbinom(n, size = 1, prob = opt_prob)
c(alert_on = sum(alert_self == 1), alert_off = sum(alert_self == 0))
#>  alert_on alert_off 
#>      1871      2129
```

Out of 4,000 commuters, **1,871** opted in (`alert_on`) and **2,129** stayed out (`alert_off`). The total counts look fairly balanced, which hides the real problem: heavier riders packed the Alert ON group.

=== step === concept
## Measure the Opt-In Gap in R

Now add the alert effect and monthly noise, compare the observed averages, and peek at the hidden baseline gap inside the exact same simulated draw. The **lift** is the extra trips Alert ON riders average compared with Alert OFF.

- `1.5 * alert_self` adds `1.5` trips only when `alert_self` is `1`, and `+ rnorm(n, mean = 0, sd = 2)` adds ordinary month-to-month noise.
- `rides_self[alert_self == 1]` uses logical subsetting to keep only Alert ON riders (and `== 0` keeps Alert OFF).

```r
# Measure the opt-in gap and the hidden baseline head start
set.seed(104)
n <- 4000
baseline <- rnorm(n, mean = 14, sd = 4)
opt_prob <- ifelse(baseline > 14, 0.70, 0.25)
alert_self <- rbinom(n, size = 1, prob = opt_prob)
rides_self <- baseline + 1.5 * alert_self + rnorm(n, mean = 0, sd = 2)
on_mean <- mean(rides_self[alert_self == 1])
off_mean <- mean(rides_self[alert_self == 0])
base_gap <- mean(baseline[alert_self == 1]) - mean(baseline[alert_self == 0])
est_lift <- on_mean - off_mean
round(c(on_mean = on_mean, off_mean = off_mean,
        base_gap = base_gap, est_lift = est_lift), 2)
#>  on_mean off_mean base_gap est_lift 
#>    16.98    12.91     2.78     4.07
```

Look at all four numbers side by side:

- `on_mean = 16.98` and `off_mean = 12.91` match the opening transit report of **17.0** and **12.9** trips.
- `base_gap = 2.78` reveals the hidden head start that opt-in handed Alert ON before a single text went out.
- `est_lift = 4.07` is nearly triple the true **1.50** effect. Because `2.78 + 1.50 = 4.28`, that small **-0.21-trip** difference down to **4.07** is ordinary month-to-month random noise on this single draw.

=== step === quiz
## Check Your Reading of the Opt-In Output

In the simulation you just ran, `base_gap` was `2.78` trips, the true alert effect was `+1.50` trips, and `est_lift` printed **4.07** trips.

::quiz {"correct":2, "gate":true, "ok":"Right. On this single random draw, ordinary month-to-month noise pulled the observed gap down by 0.21 trips from 4.28 to 4.07.", "no":"Check the three pieces inside rides_self: baseline, the 1.5-trip alert effect, and random noise."}
- The true alert effect secretly changed from +1.50 to +1.29 trips.
- Ordinary month-to-month random noise pulled this single draw 0.21 trips below 4.28. ::ok Right. On this single random draw, ordinary month-to-month noise pulled the observed gap down by 0.21 trips from 4.28 to 4.07.
- Logical subsetting dropped riders with missing trips before taking the mean.
::hint The simulation fixed the true alert effect at exactly `1.5 * alert_self` for every Alert ON rider.

=== step === widget
## More Rows Do Not Fix a Biased Design

A common instinct when numbers look shaky is to collect more data. To test that instinct, compare the exact same self-selection rule across four precomputed sample sizes: 200, 1,000, 4,000, and 10,000 commuters (all with `set.seed(104)`).

Toggle between **bar** and **line** view below, press Run this chart, and watch whether the orange bars or line drop toward the dashed green line at +1.5 as n climbs from 200 to 10,000.

::widget chart-plotter {"data":[{"x":"n=200","y":4.56},{"x":"n=1000","y":3.94},{"x":"n=4000","y":4.07},{"x":"n=10000","y":4.47}],"geoms":["bar","line"],"x":"sample_size","y":"estimated_lift","code":{"bar":"ggplot(size_bias_df, aes(factor(sample_size, levels = c(\"n=200\", \"n=1000\", \"n=4000\", \"n=10000\")), estimated_lift)) +\n  geom_col(fill = \"#d97706\") +\n  geom_hline(yintercept = 1.5, linetype = \"dashed\", color = \"#1f7a55\") +\n  labs(x = \"Sample size\", y = \"Estimated trip lift\")","line":"ggplot(size_bias_df, aes(factor(sample_size, levels = c(\"n=200\", \"n=1000\", \"n=4000\", \"n=10000\")), estimated_lift, group = 1)) +\n  geom_line(color = \"#d97706\", linewidth = 1.1) +\n  geom_point(color = \"#d97706\", size = 2.5) +\n  geom_hline(yintercept = 1.5, linetype = \"dashed\", color = \"#1f7a55\") +\n  labs(x = \"Sample size\", y = \"Estimated trip lift\")"}}

Growing the study 50 times larger never pulls the estimate down toward **+1.5**; even at `n = 10,000`, it still sits at **4.47**. Next, we will compute 95% confidence intervals in base R to watch random noise shrink around the wrong number.

=== step === concept
## Compute a 95% Confidence Interval at n = 4,000

To measure how wide the uncertainty around a single estimate is, put Alert ON trips in `y1` and Alert OFF trips in `y0`. In R, `var()` is a group's variance (`sd^2`) and `length()` is its count.

Then `sqrt(var(y1) / length(y1) + var(y0) / length(y0))` gives the two-sample standard error (SE) for the difference between two independent groups, so the 95% confidence interval spans `estimate +/- 1.96 * SE`.

```r
# Two-sample 95% confidence interval for one n = 4,000 opt-in draw
set.seed(104)
n <- 4000
baseline <- rnorm(n, mean = 14, sd = 4)
alert <- rbinom(n, 1, ifelse(baseline > 14, 0.70, 0.25))
rides <- baseline + 1.5 * alert + rnorm(n, mean = 0, sd = 2)
y1 <- rides[alert == 1]
y0 <- rides[alert == 0]
est <- mean(y1) - mean(y0)
se <- sqrt(var(y1) / length(y1) + var(y0) / length(y0))
round(c(est_lift = est, ci_low = est - 1.96 * se,
        ci_high = est + 1.96 * se, width = 2 * 1.96 * se), 2)
#> est_lift   ci_low  ci_high    width 
#>     4.07     3.81     4.33     0.52
```

At `n = 4,000`, the 95% confidence interval **[3.81, 4.33]** (width **0.52** trips) already misses the true **+1.50** effect by a wide margin.

=== step === quiz
## Predict What 10x More Data Does to a Biased Interval

In the draw you just ran, `n = 4,000` opt-in riders gave **[3.81, 4.33]** trips (centered at **4.07**, width **0.52**), while the true effect is **+1.50** trips.

Predict what happens to that interval when you expand the exact same opt-in pilot 10 times larger, from `n = 4,000` to `n = 40,000` riders.

::predict {"correct":2, "gate":true, "code":"ci_half_width <- 1.96 * SE  # same opt-in pilot scaled to n = 40,000", "ok":"Right. At n = 40,000, the 95% interval narrows to roughly [4.28, 4.44], making the agency far more confident in the wrong number.", "no":"Remember the difference between noise (interval width) and bias (where the center sits)."}
- The estimate moves close to +1.50 because 40,000 riders average out the opt-in bias.
- The estimate stays above +4 (around +4.1 to +4.4), and the 95% confidence interval narrows tightly around that wrong value.
- The confidence interval widens automatically so it always covers the true +1.50 effect.
::hint Dividing by sqrt(n) shrinks the half-width of the confidence interval, not the baseline gap created by opt-in.

=== step === concept
## Confirm Across n = 400, 4,000, and 40,000

Now step up by 10x increments (`400`, `4,000`, and `40,000`) to see how sample size moves both the center and width of the 95% interval while keeping `n = 4,000` anchored to the draw you just saw.

- `data.frame()` builds a 5-column results table.
- `seq_along(sizes)` counts 1 to 3 (one row per sample size).
- `ci_table[i, -1]` fills columns 2 through 5 of row `i` (the `-1` drops column 1, `n`, leaving the estimate, interval bounds, and total width `2 * 1.96 * SE`).

Resetting `set.seed(104)` for each size keeps `n = 4,000` aligned with **4.07**.

```r
# Self-selected 95% confidence intervals at n = 400, 4,000, and 40,000
sizes <- c(400, 4000, 40000)
ci_table <- data.frame(n = sizes, est_lift = 0, ci_low = 0, ci_high = 0, width = 0)
for (i in seq_along(sizes)) {
  set.seed(104)
  baseline <- rnorm(sizes[i], mean = 14, sd = 4)
  alert <- rbinom(sizes[i], 1, ifelse(baseline > 14, 0.70, 0.25))
  rides <- baseline + 1.5 * alert + rnorm(sizes[i], mean = 0, sd = 2)
  y1 <- rides[alert == 1]
  y0 <- rides[alert == 0]
  est <- mean(y1) - mean(y0)
  se <- sqrt(var(y1) / length(y1) + var(y0) / length(y0))
  ci_table[i, -1] <- round(c(est, est - 1.96 * se, est + 1.96 * se, 2 * 1.96 * se), 2)
}
print(ci_table, row.names = FALSE)
#>      n est_lift ci_low ci_high width
#>    400     4.12   3.33    4.91  1.58
#>   4000     4.07   3.81    4.33  0.52
#>  40000     4.36   4.28    4.44  0.17
```

Your prediction holds: as `n` grows from **400** to **4,000** to **40,000**, the interval `width` collapses from **1.58** to **0.52** to **0.17** trips (**[4.28, 4.44]** at `n = 40,000`, about `0.16` using the rounded endpoints `4.44 - 4.28`).

Rather than moving toward **+1.50**, the interval tightens around roughly **+4.4**. We will measure the exact long-run opt-in average across 500 studies shortly.

=== step === concept
## Replace Opt-In With Random Assignment in Base R

Now keep the **exact same 4,000 commuters** and swap only one line: replace opt-in with `sample(rep(c(0, 1), each = n / 2))`.

First, `rep(c(0, 1), each = 2000)` builds a vector of 2,000 zeros and 2,000 ones. Next, `sample()` shuffles that vector into a random order, completely ignoring each rider's baseline habits. Using the same two-sample SE formula from the confidence interval table, we measure both the gap and its 95% interval.

```r
# Same 4,000 commuters, now assigned randomly instead of opting in
set.seed(104)
n <- 4000
baseline <- rnorm(n, mean = 14, sd = 4)
alert_rand <- sample(rep(c(0, 1), each = n / 2))
rides_rand <- baseline + 1.5 * alert_rand + rnorm(n, mean = 0, sd = 2)

y1 <- rides_rand[alert_rand == 1]
y0 <- rides_rand[alert_rand == 0]
diff_est <- mean(y1) - mean(y0)
se_diff <- sqrt(var(y1) / length(y1) + var(y0) / length(y0))
round(c(base_gap = mean(baseline[alert_rand == 1]) - mean(baseline[alert_rand == 0]),
        est_lift = diff_est,
        ci_low = diff_est - 1.96 * se_diff,
        ci_high = diff_est + 1.96 * se_diff), 2)
#> base_gap est_lift   ci_low  ci_high 
#>     0.26     1.72     1.45     1.99
```

Look at the turnaround. `base_gap` dropped from **2.78** down to **0.26** (ordinary random wobble), and `est_lift` landed at **1.72** (down from 4.07) with a 95% confidence interval of **[1.45, 1.99]**, which captures the true **1.50** effect cleanly.

=== step === tryit
## Run Your Own Randomized Assignment

Replace both `____` blanks below so you:

1. Assign `alert` randomly across the 2,000 commuters (half `1`, half `0`) using `sample()` and `rep()` (or a fair 50/50 coin flip).
2. Compute `est_lift` as the Alert ON mean minus the Alert OFF mean using `mean()`.

```r
# Assign 2,000 commuters randomly and estimate the alert lift
set.seed(2026)
n <- 2000
baseline <- rnorm(n, mean = 14, sd = 4)
noise <- rnorm(n, mean = 0, sd = 2)
alert <- ____
rides <- baseline + 1.5 * alert + noise
est_lift <- ____
round(est_lift, 2)
```

::check {"regex": "^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*alert[ \\t]*\\x5B[^\\n]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*rides[ \\t]*\\x5B[^\\n]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*est_lift[ \\t]*\\x5B[^\\n]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?=^(?:(?![ \\t]*alert[ \\t]*(?:<-|=)(?![=]))[^\\n;]*[\\n;])*[ \\t]*alert[ \\t]*(?:<-|=)(?![=])[^\\n;]*(?:[\\n;](?![ \\t]*alert[ \\t]*(?:<-|=)(?![=]))[^\\n;]*)*$)(?=^(?:(?![ \\t]*rides[ \\t]*(?:<-|=)(?![=]))[^\\n;]*[\\n;])*[ \\t]*rides[ \\t]*(?:<-|=)(?![=])[^\\n;]*(?:[\\n;](?![ \\t]*rides[ \\t]*(?:<-|=)(?![=]))[^\\n;]*)*$)(?=^(?:(?![ \\t]*est_lift[ \\t]*(?:<-|=)(?![=]))[^\\n;]*[\\n;])*[ \\t]*est_lift[ \\t]*(?:<-|=)(?![=])[^\\n;]*(?:[\\n;](?![ \\t]*est_lift[ \\t]*(?:<-|=)(?![=]))[^\\n;]*)*$)(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*alert[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*rides[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*est_lift[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*alert[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:rep[ \\t]*[(][ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?(?:n[ \\t]*/[ \\t]*2|1000|2000[ \\t]*/[ \\t]*2)[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000))?(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?|(?:x[ \\t]*=[ \\t]*)?(?:rep[ \\t]*[(][ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?(?:n[ \\t]*/[ \\t]*2|1000|2000[ \\t]*/[ \\t]*2)[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*[)])[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:FALSE|F)(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000))?|size[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:rep[ \\t]*[(][ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*(?:(?:each|times)[ \\t]*=[ \\t]*)?(?:n[ \\t]*/[ \\t]*2|1000|2000[ \\t]*/[ \\t]*2)[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?n[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?1000[ \\t]*[)])|(?:rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]|rep[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)][ \\t]*,[ \\t]*rep[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?2000[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)(?:[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)])?|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)(?:[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)])?|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)|(?:x[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|2000)|size[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)(?:[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)])?|size[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*(?:n|2000)(?:[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)])?|replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)(?:[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)])?|prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|prob[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*[)][ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*1|1[ \\t]*,[ \\t]*0)[ \\t]*[)]|0:1|1:0)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*(?:n|2000))[ \\t]*[)]|(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|2000)[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?1[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?(?:0?\\.50?|1[ \\t]*/[ \\t]*2)|(?:n[ \\t]*=[ \\t]*)?(?:n|2000)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*1|size[ \\t]*=[ \\t]*1[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)|prob[ \\t]*=[ \\t]*(?:0?\\.50?|1[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|2000)[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*1)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rides[ \\t]*(?:<-|=)[ \\t]*(?:(?:baseline[ \\t]*\\+[ \\t]*(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)[ \\t]*\\+[ \\t]*noise|baseline[ \\t]*\\+[ \\t]*noise[ \\t]*\\+[ \\t]*(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)|(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)[ \\t]*\\+[ \\t]*baseline[ \\t]*\\+[ \\t]*noise)|[(][ \\t]*(?:baseline[ \\t]*\\+[ \\t]*(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)[ \\t]*\\+[ \\t]*noise|baseline[ \\t]*\\+[ \\t]*noise[ \\t]*\\+[ \\t]*(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)|(?:1\\.50?[ \\t]*\\*[ \\t]*alert|alert[ \\t]*\\*[ \\t]*1\\.50?)[ \\t]*\\+[ \\t]*baseline[ \\t]*\\+[ \\t]*noise)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*est_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*rides\\x5B[ \\t]*(?:alert[ \\t]*==[ \\t]*(?:1|TRUE|T)|(?:1|TRUE|T)[ \\t]*==[ \\t]*alert)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:\\n[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*rides\\x5B[ \\t]*(?:alert[ \\t]*==[ \\t]*(?:0|FALSE|F)|(?:0|FALSE|F)[ \\t]*==[ \\t]*alert)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*rides\\x5B[ \\t]*(?:alert[ \\t]*==[ \\t]*(?:1|TRUE|T)|(?:1|TRUE|T)[ \\t]*==[ \\t]*alert)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:\\n[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*rides\\x5B[ \\t]*(?:alert[ \\t]*==[ \\t]*(?:0|FALSE|F)|(?:0|FALSE|F)[ \\t]*==[ \\t]*alert)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work. Randomizing removes baseline bias and recovers an estimate right near the true +1.50-trip effect (1.46 with sample(rep(c(0, 1), each = n / 2))).", "no": "Assign alert with sample(rep(c(0, 1), each = n / 2)) (or sample(c(0, 1), n, replace = TRUE)) and compute mean(rides[alert == 1]) - mean(rides[alert == 0])."}
::hint Build equal halves with rep(c(0, 1), each = n / 2), then shuffle them inside sample().
::hint Subset rides with rides[alert == 1] and rides[alert == 0], take mean() of each, and subtract OFF from ON.
::solution
```r
# Assign 2,000 commuters randomly and estimate the alert lift
set.seed(2026)
n <- 2000
baseline <- rnorm(n, mean = 14, sd = 4)
noise <- rnorm(n, mean = 0, sd = 2)
alert <- sample(rep(c(0, 1), each = n / 2))
rides <- baseline + 1.5 * alert + noise
est_lift <- mean(rides[alert == 1]) - mean(rides[alert == 0])
round(est_lift, 2)
#> [1] 1.46
```

=== step === concept
## Watch Bias Across 500 Opt-In Studies

Earlier, our single 4,000-rider randomized study (with `set.seed(104)`) drifted from `1.50` to `1.72` because of ordinary chance. To separate chance wobble from systematic bias, repeat each design **500 times** using smaller groups of 400 so 500 loops finish fast; average bias does not depend on group size.

Calling an estimator **unbiased** means its average across repeated studies equals the true effect (`1.50`). Here, `numeric(reps)` pre-allocates 500 empty slots, and `seq_len(reps)` counts from `1` to `500`.

```r
# Repeat self-selection 500 times (400 riders each) to measure average bias
set.seed(104)
reps <- 500
self_base <- numeric(reps)
self_est <- numeric(reps)
for (i in seq_len(reps)) {
  baseline <- rnorm(400, 14, 4)
  alert <- rbinom(400, 1, ifelse(baseline > 14, 0.70, 0.25))
  rides <- baseline + 1.5 * alert + rnorm(400, 0, 2)
  self_base[i] <- mean(baseline[alert == 1]) - mean(baseline[alert == 0])
  self_est[i] <- mean(rides[alert == 1]) - mean(rides[alert == 0])
}
round(c(self_base = mean(self_base), self_est = mean(self_est)), 2)
#> self_base  self_est 
#>      2.87      4.39
```

Across 500 opt-in studies, Alert ON starts with an average **+2.87-trip** baseline head start (`self_base`) and overshoots at **4.39** (`self_est`), almost triple the true **1.50** effect.

=== step === concept
## Compare 500 Randomized Studies

Now run the exact same 500-study check, swapping only opt-in for random assignment (`sample(rep(c(0, 1), each = 200))`).

```r
# Repeat random assignment 500 times (400 riders each) to measure average bias
set.seed(104)
reps <- 500
rand_base <- numeric(reps)
rand_est <- numeric(reps)
for (i in seq_len(reps)) {
  baseline <- rnorm(400, 14, 4)
  alert <- sample(rep(c(0, 1), each = 200))
  rides <- baseline + 1.5 * alert + rnorm(400, 0, 2)
  rand_base[i] <- mean(baseline[alert == 1]) - mean(baseline[alert == 0])
  rand_est[i] <- mean(rides[alert == 1]) - mean(rides[alert == 0])
}
round(c(rand_base = mean(rand_base), rand_est = mean(rand_est)), 2)
#> rand_base  rand_est 
#>      0.04      1.53
```

Contrast the two 500-study averages:

- **Opt-in (self-selection):** `self_base = 2.87`, `self_est = 4.39` (stubbornly biased nearly +2.9 trips high).
- **Random assignment:** `rand_base = 0.04`, `rand_est = 1.53` (baseline gap right near zero and estimate within **0.03 trips** of the true **1.50** effect).

=== step === quiz
## Order the Core Workflow of a Fair Experiment

Drag or arrange the four actions in the order you carry them out for a trustworthy study.

::reorder {"gate":true, "prompt":"Put these four study actions in order from first to last.", "ok":"Clean sequence. Locking the unit, metric, and same-month control before assigning groups stops you from moving the goalposts after seeing the numbers.", "no":"Start by defining what you assign and measure, then lock the comparison, randomize, and finally read the gap."}
- Define what counts as one experimental unit (a commuter pass) and the 30-day trip outcome.
- Choose the same-month Alert OFF comparison group to track on that exact 30-day trip outcome.
- Randomly assign the commuter passes to Alert ON or Alert OFF before sending any alerts.
- After the month ends, compare average 30-day trips between the two assigned groups.
::hint Decisions about the unit, metric, and control group happen before a single pass gets assigned.

=== step === concept
## Comparing the Three Study Designs

Here is the core trade-off across all three ways the transit agency could test its text alert:

| Design | What it compares | Main threat | Does more data fix the bias? |
|---|---|---|---|
| Self-selected (opt-in) | Riders who turn alerts ON vs OFF | Self-selection (heavier riders opt in) | No: tighter confidence interval around the wrong lift |
| Before-after | Same route in October vs September | Time confounding (rain, school schedules) | No: weather still moves with the calendar |
| Randomized controlled | Coin-flip Alert ON vs OFF in October | Small-sample chance wobble only | No bias to fix: average bias is zero, and more data shrinks the wobble |

When strong differences remain between rider types (such as weekday commuters versus weekend riders), randomization still protects against bias on average, while tighter design techniques can shrink the leftover wobble further.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH e-Handbook of Statistical Methods, Process Improvement and Design of Experiments](https://www.itl.nist.gov/div898/handbook/pri/pri.htm)
- [Mine Cetinkaya-Rundel and Johanna Hardin, Introduction to Modern Statistics (2nd ed.)](https://openintro-ims.netlify.app/)
- [Ron Kohavi, Diane Tang, and Ya Xu, Trustworthy Online Controlled Experiments](https://experimentguide.com/)
- [R Documentation: Base R sample() Function](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)

=== step === complete
## Principles of Experimental Design

You can now diagnose why self-selection and before-after comparisons bake confounding bias into a result even at 10,000 or 40,000 rows, and you can lock the four core choices (experimental unit, assignment mechanism, same-month comparison, and outcome metric) before collecting data.

In base R, you verified with `sample()` and a 500-study simulation that random assignment drives the average baseline gap to 0.04 trips and recovers the true +1.50-trip effect cleanly. Next in the course, blocking builds on this foundation by grouping known sources of variation before flipping the coin so your estimates become sharper without giving up random balance.
