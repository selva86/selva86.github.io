---
title: "Survival and Event History Analysis Lesson 5: Time-Varying Covariates in Survival Analysis"
description: "Spot immortal time bias when predictors change mid-study, split timelines into start-stop rows with tmerge() and tdc(), and fit honest Cox models."
catalog_blurb: "Spot immortal time bias and model mid-study changes with start-stop rows."
post_type: "LESSON"
curriculum_id: "4.140.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "5"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "Checking-Proportional-Hazards-and-What-to-Do-Instead"
course_next: "Parametric-Survival-Models-and-When-to-Prefer-Them"
target_minutes: "12"
---

=== step === cover
## Time-Varying Covariates in Survival Analysis

<img src="www/lesson-scenes/Covariates-That-Change-During-Follow-Up.webp" alt="Side-profile commercial espresso machine with a warm kraft tan inlet pipe transitioning halfway through an emerald vertical water-filter cartridge into an emerald pipe leading to the machine" class="lesson-scene-img">

A coffee chain tracks 400 commercial espresso machines for 180 days until their first pump failure. As the months pass, technicians slowly roll out a new inline water filter, fitting it onto machines that are still running.

An analyst adds one column marking every machine that ever received the filter and fits a Cox model. The model reports a hazard ratio of 0.26, making the filter look like it cut pump failures by 74 percent. Yet the filter actually does nothing at all: the true hazard ratio is 1.00.

How did a useless filter look like it cut pump failures by three-quarters?

=== step === concept
## The Hidden Rule for Switching

Shrink the fleet down to just 6 espresso machines tracked up to day 180. Machines 1, 3, and 6 never get a filter during the study. Machines 2, 4, and 5 stay running long enough for a technician to visit and install the filter partway through.

<img src="www/lesson-diagrams/Covariates-That-Change-During-Follow-Up/machines-timeline.svg" alt="Six espresso machine timelines from day 0 to day 180 showing Machines 2, 4, and 5 with orange-hatched pre-filter segments labeled 45d, 60d, and 60d under naive ever_filter equals 1 coding" class="lesson-diagram">

Look at the hatched orange segments on Machines 2, 4, and 5. A single Day 0 label (`ever_filter = 1`) paints those machines green from day 0, even though no filter was attached during those early days.

To enter the `ever_filter = 1` group, a machine had to stay running until the technician arrived. Machine 1 broke down on day 35 before its turn, so it never got the chance to switch.

=== step === quiz
## Quick Check: Where Do Early Failures Land?

Suppose technicians start installing filters on day 60, and a machine's pump fails on day 35. Under the naive Day 0 label (`ever_filter`), which group gets that failure?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Because the pump failed before the technician arrived, the machine could never receive a filter and lands permanently in ever_filter = 0.", "no":"Think about timing: a machine that breaks down on day 35 is already out of the study before day 60, so it can never be labeled ever_filter = 1."}
- The no-filter group (`ever_filter = 0`)
- The filtered group (`ever_filter = 1`)
- Neither group, because the machine is dropped automatically
::hint Check whether a broken machine on day 35 is still around to get a filter on day 60.

=== step === concept
## Counting the Unfairly Credited Days

Look at how those 6 machines add up under the naive `ever_filter` column compared with what actually happened on each day.

| Machine | Filter installed | Last day | Outcome | Days wrongly credited to `ever_filter = 1` | Actual days with a filter |
|---|---|---|---|---|---|
| 1 | Never | 35 | Failed | 0 | 0 |
| 2 | Day 45 | 70 | Failed | 45 | 25 |
| 3 | Never | 120 | Failed | 0 | 0 |
| 4 | Day 60 | 155 | Failed | 60 | 95 |
| 5 | Day 60 | 180 | Still running | 60 | 120 |
| 6 | Never | 180 | Still running | 0 | 0 |

Add up the fifth column: 45 + 60 + 60 = 165 machine-days had zero filter attached and zero failures, yet `ever_filter = 1` credits all 165 safe days to the filter.

Those guaranteed failure-free days before a switch are called **immortal time**, because the outcome cannot happen there for any unit that later switches. Treating a mid-study switch as if it existed at day 0 creates **immortal time bias**: the switched group borrows extra failure-free time and early failures pile into the unswitched group, manufacturing a fake protective effect.

=== step === concept
## Build a 400-Machine Fleet with Zero Filter Effect

Let's test this on a full fleet of 400 simulated espresso machines. We draw random exponential failure wait times with `rexp(n, rate = 0.006)` (constant hazard `0.006` per day, so the filter truly does nothing and the true hazard ratio is 1.00) and random uniform install days with `runif(n, 10, 260)`.

`planned_day` runs up to day `260` on a 180-day study so machines scheduled past day `180` stay unfiltered during follow-up. A machine only gets the filter if its scheduled day arrives before it fails or reaches day 180.

- `pmin(..., 180)` caps follow-up at day 180, and `pmax(..., 0.5)` sets a 0.5-day floor (prevents 0-day follow-up times if a very early failure rounds down to `0`).
- `as.integer()` turns `TRUE`/`FALSE` into `1`/`0`.
- `ifelse()` stores `NA` when no filter was installed.

```r
# Simulate 400 machines where the filter has zero effect (true HR = 1.00)
library(survival)
set.seed(2)
n <- 400
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
ever_filter <- as.integer(planned_day < time)
filter_day <- ifelse(ever_filter == 1, planned_day, NA)
machines <- data.frame(id = 1:n, time, status, filter_day, ever_filter)
table(status = machines$status, ever_filter = machines$ever_filter)
#>       ever_filter
#> status   0   1
#>      0  42  99
#>      1 191  68
```

Read the `table()` counts: 191 machines failed before getting a filter (`status = 1`, `ever_filter = 0`), while only 68 failed after getting one. Another 42 were still running unfiltered at day 180, and 99 were still running with a filter.

=== step === quiz
## Predict the Naive Hazard Ratio

Remember, in `machines` the filter does literally nothing: every day carries the exact same failure rate whether a filter is installed or not. What will this naive baseline-coded Cox model print?

::predict {"correct":2, "gate":true, "code":"round(exp(coef(coxph(Surv(time, status) ~ ever_filter, data = machines))), 2)", "ok":"Yes! Even with a zero-effect filter, immortal time bias drives the naive hazard ratio far below 1.00.", "no":"Look back at the 191 failures in ever_filter = 0 versus 68 in ever_filter = 1: crediting all pre-install safe days to ever_filter = 1 makes it look much safer than it is."}
- Right around 1.00 (no effect)
- Well below 1.00 (looks strongly protective)
- Well above 1.00 (looks harmful)
::hint Every machine in `ever_filter = 1` had to survive until its technician visit, so all its pre-visit days are guaranteed failure-free.

=== step === concept
## Reveal the Fake Protective Result

Let's fit that naive `coxph()` model using `ever_filter` and inspect the hazard ratio, 95 percent confidence interval, and p-value.

`summary(naive_fit)$conf.int` stores the hazard ratio in column 1, `exp(-coef)` (unused here) in column 2, and the 95 percent lower and upper bounds in columns 3 and 4, which explains `ci_n[1]`, `ci_n[3]`, and `ci_n[4]`. Meanwhile `signif(..., 3)` keeps three significant digits so tiny p-values stay readable.

```r
# Fit a naive Cox model using the Day 0 ever_filter column
library(survival)
set.seed(2)
n <- 400
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
ever_filter <- as.integer(planned_day < time)
machines <- data.frame(id = 1:n, time, status, ever_filter)
naive_fit <- coxph(Surv(time, status) ~ ever_filter, data = machines)
ci_n <- summary(naive_fit)$conf.int
p_n <- summary(naive_fit)$coefficients[, "Pr(>|z|)"]
data.frame(hr = round(ci_n[1], 2), low_95 = round(ci_n[3], 2),
           high_95 = round(ci_n[4], 2), p_value = signif(p_n, 3))
#>     hr low_95 high_95  p_value
#> 1 0.26   0.19    0.34 2.09e-21
```

The model prints a hazard ratio of **0.26** (95 percent CI: 0.19 to 0.34, p = 2.09e-21). A naive reader would call that overwhelming proof that the filter slashes pump failures by 74 percent. In reality, every bit of that drop is pure immortal time bias.

=== step === concept
## Later Switches Make the Fake Effect Even Stronger

Slide 5 used a staggered rolling schedule (`runif(n, 10, 260)`). Now switch to a fixed single-day rollout experiment: install a zero-effect filter on 60 percent of the same 400-machine fleet scheduled for `Day 15`, `Day 30`, and so on up to `Day 150`.

Every value below is the naive `ever_filter` hazard ratio for a filter whose true hazard ratio is 1.00.

::widget chart-plotter {"x":"rollout_day","y":"naive_hr","geoms":["bar","point"],"data":[{"x":"Day 15","y":0.79},{"x":"Day 30","y":0.62},{"x":"Day 60","y":0.40},{"x":"Day 90","y":0.28},{"x":"Day 120","y":0.16},{"x":"Day 150","y":0.07}],"code":{"bar":"ggplot(df, aes(factor(rollout_day, levels = rollout_day), naive_hr)) +\n  geom_col() +\n  geom_hline(yintercept = 1, linetype = 2) +\n  labs(x = \"Rollout day\", y = \"Naive hazard ratio\")","point":"ggplot(df, aes(factor(rollout_day, levels = rollout_day), naive_hr)) +\n  geom_point(size = 3) +\n  geom_hline(yintercept = 1, linetype = 2) +\n  expand_limits(y = 0) +\n  labs(x = \"Rollout day\", y = \"Naive hazard ratio\")"}}

Read across from Day 15 to Day 150 to watch the naive hazard ratio plunge from 0.79 down to 0.07 (far below the true HR of 1.00). Switch between bar and point to compare the same drop in either view (or press Run to plot it with a dashed HR = 1.00 reference line).

The longer a machine must stay running before it can switch, the more guaranteed failure-free days get credited to `ever_filter = 1`, and the more dramatic the fake win looks.

=== step === quiz
## Quick Check: Why the Naive Label Breaks

Select every reason why coding a mid-study upgrade as `ever_filter = 1` from day 0 creates immortal time bias.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right. Pre-upgrade survival time is wrongly credited to the filtered group, while early failures are trapped in the unfiltered group.", "no":"Look for the two ways the naive Day 0 label misassigns time and events across the two groups."}
- Failure-free days before installation are wrongly credited to the filtered group
- Cox regression cannot include any binary predictor column
- Machines that fail before their scheduled install can never switch, so early failures pile into the unfiltered group
- The hazard ratio always moves above 1.00 whenever a covariate changes over time
::hint Ask two questions: which group gets credited for days 0 to installation, and which group absorbs machines that break early?

=== step === concept
## The Fix: Split Each Timeline at the Switch

Because a machine's filter status changes partway through follow-up, it is a **time-varying covariate**. Instead of forcing one row to pick a single label (`0` or `1`) for the whole run, we split any machine that switches into two rows.

<img src="www/lesson-diagrams/Covariates-That-Change-During-Follow-Up/start-stop-split.svg" alt="Top panel shows Machine 4 as one green row from day 0 to day 155 labeled Wrong; bottom panel splits Machine 4 at day 60 into Row 1 tan from 0 to 60 with filter equals 0 and event equals 0, and Row 2 green from 60 to 155 with filter equals 1 and event equals 1" class="lesson-diagram">

Row 1 covers days `(0, 60]` (`tstart = 0`, `tstop = 60`): the filter is off (`filter = 0`), and the pump did not fail at day 60 (`event = 0`), so it continues into Row 2.

Row 2 covers `(60, 155]` (`tstart = 60`, `tstop = 155`): the filter is on (`filter = 1`), and the pump fails at day 155 (`event = 1`).

The parenthesis and bracket notation `(a, b]` is called **half-open** interval notation: `(0, 60]` means "after day 0 up through and including day 60." Because `(0, 60]` ends right where `(60, 155]` begins, there is zero gap and zero overlap. This layout is called **start-stop format** (also known as **counting-process format**).

=== step === quiz
## Check Machine 4's Two Rows

Drag the right values into the slots to verify both rows of Machine 4 (filter installed on day 60, pump failed on day 155).

::fill-blank {"gate":true, "prompt":"For Machine 4, Row 1 ends at tstop = ___ and the pump did not fail at the switch, so event = ___. Row 2 ends at tstop = ___ and the new filter is now active, so filter = ___.", "blanks":["60","0","155","1"], "bank":["60","0","155","1","45","180"], "ok":"Spot on. Row 1 ends cleanly at day 60 with event = 0, and Row 2 carries filter = 1 up to the failure at day 155.", "no":"Check the bottom diagram idea: Row 1 stops at the install day (60) with no failure (0), and Row 2 ends at the failure day (155) with the filter turned on (1)."}
::hint Switching on day 60 is not a pump failure, so Row 1 keeps event = 0.

=== step === concept
## Build the 6-Machine Start-Stop Table by Hand

Here are all 6 espresso machines in start-stop format. Machines 1, 3, and 6 never switched, so they keep 1 row each. Machines 2, 4, and 5 switched once, so each gets 2 rows (3 + 6 = 9 rows total).

Recap of the 6 raw records: `1`: no filter, fail 35; `2`: day 45, fail 70; `3`: no filter, fail 120; `4`: day 60, fail 155; `5`: day 60, running 180; `6`: no filter, running 180.

```r
# Build the 6-machine start-stop table by hand (9 rows total)
tiny_ss <- data.frame(
  id     = c(1,  2,  2,   3,   4,  4,   5,  5,   6),
  tstart = c(0,  0, 45,   0,   0, 60,   0, 60,   0),
  tstop  = c(35, 45, 70, 120, 60, 155, 60, 180, 180),
  event  = c(1,  0,  1,   1,   0,  1,   0,  0,   0),
  filter = c(0,  0,  1,   0,   0,  1,   0,  1,   0)
)
tiny_ss
#>   id tstart tstop event filter
#> 1  1      0    35     1      0
#> 2  2      0    45     0      0
#> 3  2     45    70     1      1
#> 4  3      0   120     1      0
#> 5  4      0    60     0      0
#> 6  4     60   155     1      1
#> 7  5      0    60     0      0
#> 8  5     60   180     0      1
#> 9  6      0   180     0      0
c(rows = nrow(tiny_ss), failures = sum(tiny_ss$event),
  machine_days = sum(tiny_ss$tstop - tiny_ss$tstart))
#>         rows     failures machine_days 
#>            9            4          740
```

Notice what did not change when we went from 6 rows to 9 rows: total failures are still **4**, and total follow-up time is still **740** machine-days (35 + 70 + 120 + 155 + 180 + 180). We did not create extra machines or extra failures; we only gave each day its honest filter status.

=== step === concept
## Why Start-Stop Rows Fix the Risk Set

At the exact day each pump fails, `coxph()` looks at the machines still running right before that failure - called the **risk set** - and compares the failing machine's covariates with everyone else in that set.

<img src="www/lesson-diagrams/Covariates-That-Change-During-Follow-Up/risk-set-slice.webp" alt="Three horizontal kraft tan water-inlet pipes crossed by a vertical dashed charcoal box: the top pipe breaks in an amber burst inside the box, the middle pipe passes through tan with an emerald vertical water-filter cartridge attached to the right of the box, and the bottom pipe stays tan throughout" data-caption="At the dashed failure slice, all three pipes are still unfiltered tan; the emerald filter installed later sits outside this risk-set comparison." class="lesson-intuition-img">

| Failure event | Machines still running | Value of `filter` for each machine on that day |
|---|---|---|
| Machine 1 fails (day 35) | 1, 2, 3, 4, 5, 6 | All six have `filter = 0` |
| Machine 2 fails (day 70) | 2, 3, 4, 5, 6 | 2, 4, 5 have `filter = 1`; 3, 6 have `filter = 0` |
| Machine 3 fails (day 120) | 3, 4, 5, 6 | 4, 5 have `filter = 1`; 3, 6 have `filter = 0` |
| Machine 4 fails (day 155) | 4, 5, 6 | 4, 5 have `filter = 1`; 6 has `filter = 0` |

On day 35, Machines 2, 4, and 5 are still in their Row 1 interval, so `coxph()` correctly reads `filter = 0` for all three. And because a machine's intervals never overlap, no machine is ever counted twice on the same day.

=== step === quiz
## Match Each Interval to Its Row Values

Match each segment from the 6-machine table to the right `filter` and `event` values.

::match {"gate":true, "prompt":"Match each machine interval to its correct filter and event codes.", "pairs":[["Machine 1 (no filter, failed day 35), days (0, 35]","filter = 0, event = 1"],["Machine 2 (filter day 45, failed day 70), days (0, 45]","filter = 0, event = 0"],["Machine 4 (filter day 60, failed day 155), days (60, 155]","filter = 1, event = 1"],["Machine 5 (filter day 60, still running day 180), days (60, 180]","filter = 1, event = 0"]], "ok":"Clean match! Only the final interval of a failing machine gets event = 1; switching and censoring both stay event = 0.", "no":"Remember two rules: filter is 1 only after the install day, and event is 1 only when the pump fails at tstop."}
::hint Check whether the interval sits before or after the filter install, and whether the machine failed at tstop.

=== step === concept
## Fit a Start-Stop Cox Model with id = id

Two small changes turn a standard `coxph()` call into a time-varying one:

1. Pass **three** arguments to `Surv()`: `Surv(tstart, tstop, event)` instead of `Surv(time, status)`.
2. Pass `id = id` so `coxph()` knows which rows belong to the same machine.

With one failure per machine, `id = id` gives the exact same estimate as omitting it, and adding it now is a good habit because `coxph()` needs it to keep a subject's rows grouped when calculating uncertainty for subjects that can fail more than once.

```r
# Fit a time-varying Cox model on the 6-machine start-stop table
library(survival)
tiny_ss <- data.frame(
  id     = c(1,  2,  2,   3,   4,  4,   5,  5,   6),
  tstart = c(0,  0, 45,   0,   0, 60,   0, 60,   0),
  tstop  = c(35, 45, 70, 120, 60, 155, 60, 180, 180),
  event  = c(1,  0,  1,   1,   0,  1,   0,  0,   0),
  filter = c(0,  0,  1,   0,   0,  1,   0,  1,   0)
)
tiny_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = tiny_ss, id = id)
round(exp(coef(tiny_fit)), 2)
#> filter 
#>   1.41
```

With only 6 machines and 4 failures, the number 1.41 is very noisy - we would never draw a real conclusion from 6 machines. It simply confirms that the start-stop model runs cleanly and scores every interval using its active filter status.

=== step === tryit
## Try It: Fit the Start-Stop Cox Model

Complete the two blanks so `tiny_fit` uses the three-argument start-stop `Surv()` call with predictor `filter`, `data = tiny_ss`, and `id = id`, then prints the rounded hazard ratio.

```r
# Fit a start-stop Cox model with id = id and print the hazard ratio
library(survival)
tiny_ss <- data.frame(
  id     = c(1,  2,  2,   3,   4,  4,   5,  5,   6),
  tstart = c(0,  0, 45,   0,   0, 60,   0, 60,   0),
  tstop  = c(35, 45, 70, 120, 60, 155, 60, 180, 180),
  event  = c(1,  0,  1,   1,   0,  1,   0,  0,   0),
  filter = c(0,  0,  1,   0,   0,  1,   0,  1,   0)
)
tiny_fit <- coxph(____ ~ filter, data = tiny_ss, ____)
round(exp(coef(tiny_fit)), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tiny_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:survival::)?coxph\\s*[(]\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?tstart\\s*,\\s*(?:time2\\s*=\\s*)?tstop\\s*,\\s*(?:event\\s*=\\s*)?event|time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop|time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event|time2\\s*=\\s*tstop\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart|event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*time2\\s*=\\s*tstop|event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart)\\s*[)]\\s*~\\s*filter\\s*,\\s*(?:data\\s*=\\s*tiny_ss\\s*,\\s*id\\s*=\\s*(?:tiny_ss\\$)?id|id\\s*=\\s*(?:tiny_ss\\$)?id\\s*,\\s*data\\s*=\\s*tiny_ss)\\s*[)])\\s*[)]|(?:(?:survival::)?coxph\\s*[(]\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?tstart\\s*,\\s*(?:time2\\s*=\\s*)?tstop\\s*,\\s*(?:event\\s*=\\s*)?event|time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop|time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event|time2\\s*=\\s*tstop\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart|event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*time2\\s*=\\s*tstop|event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart)\\s*[)]\\s*~\\s*filter\\s*,\\s*(?:data\\s*=\\s*tiny_ss\\s*,\\s*id\\s*=\\s*(?:tiny_ss\\$)?id|id\\s*=\\s*(?:tiny_ss\\$)?id\\s*,\\s*data\\s*=\\s*tiny_ss)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tiny_fit\\s*[)]\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tiny_fit\\s*[)]\\s*[)])[ \\t]*[)]|(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tiny_fit\\s*[)]\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tiny_fit\\s*[)]\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:(?:[^#cs\\n]|c(?!oef\\s*[(]\\s*tiny_fit\\s*[)])|s(?!tats::coef\\s*[(]\\s*tiny_fit\\s*[)]))*(?:#[^\\n]*)?\\n)*(?:[^#cs\\n]|c(?!oef\\s*[(]\\s*tiny_fit\\s*[)])|s(?!tats::coef\\s*[(]\\s*tiny_fit\\s*[)]))*\\btiny_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:survival::)?coxph\\s*[(])(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(tiny_ss|tiny_fit)[ \\t]*(?:<<-|<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<<-|<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tiny_fit[ \\t]*(?:<<-|<-|=)(?![=])[^\\n#;]*\\btiny_ss\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tiny_ss[ \\t]*(?:<<-|<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tiny_ss[ \\t]*(?:<<-|<-|=)(?![=])[ \\t]*(?:NULL\\b|NA\\b|TRUE\\b|FALSE\\b|[-+]?[0-9]|[\"\\x27]|list\\s*[(]|c\\s*[(]))[\\s\\S]*$", "gate":true, "ok":"Nice work! Three-argument Surv(tstart, tstop, event) paired with id = id fits the start-stop Cox model cleanly and prints 1.41.", "no":"Replace the first blank with the three-argument Surv call using tstart, tstop, and event in that order, and replace the second blank with id = id."}
::hint The first blank uses `Surv(tstart, tstop, event)`.
::hint The second blank links rows from the same machine: `id = id`.
::solution
```r
# Fit a start-stop Cox model with id = id and print the hazard ratio
library(survival)
tiny_ss <- data.frame(
  id     = c(1,  2,  2,   3,   4,  4,   5,  5,   6),
  tstart = c(0,  0, 45,   0,   0, 60,   0, 60,   0),
  tstop  = c(35, 45, 70, 120, 60, 155, 60, 180, 180),
  event  = c(1,  0,  1,   1,   0,  1,   0,  0,   0),
  filter = c(0,  0,  1,   0,   0,  1,   0,  1,   0)
)
tiny_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = tiny_ss, id = id)
round(exp(coef(tiny_fit)), 2)
```

=== step === concept
## Scale Up with tmerge() and tdc()

Hand-building start-stop rows fails at 400 machines. Use `tmerge()` in two calls:

1. `event(time, status)` sets each window and creates `tstart`, `tstop`, and `event`.
2. `tdc(filter_day)` (time-dependent covariate) splits at each switch day.

In `tmerge(data1, data2, ...)`, `data1` is the growing table (`tiny` on call 1, then `tiny_base` on call 2) and `data2` is the source table (`tiny` in both calls, which is why call 1 repeats `tiny`). `NA` stays `filter = 0`, and `tdc()` flips to `1` strictly *after* day `t`, matching our `(0, t]` half-open rule.

```r
# Reproduce the exact 9-row table automatically with tmerge() and tdc()
library(survival)
tiny <- data.frame(
  id = 1:6,
  time = c(35, 70, 120, 155, 180, 180),
  status = c(1, 1, 1, 1, 0, 0),
  filter_day = c(NA, 45, NA, 60, 60, NA)
)
tiny_base <- tmerge(tiny, tiny, id = id, event = event(time, status))
tiny_auto <- tmerge(tiny_base, tiny, id = id, filter = tdc(filter_day))
tiny_auto[, c("id", "tstart", "tstop", "event", "filter")]
#>   id tstart tstop event filter
#> 1  1      0    35     1      0
#> 2  2      0    45     0      0
#> 3  2     45    70     1      1
#> 4  3      0   120     1      0
#> 5  4      0    60     0      0
#> 6  4     60   155     1      1
#> 7  5      0    60     0      0
#> 8  5     60   180     0      1
#> 9  6      0   180     0      0
```

All 9 rows match our hand-built table identically: `tmerge()` grows `data1` (`tiny_base`) while reading `filter_day` from `data2` (`tiny`).

=== step === quiz
## Put the tmerge() Workflow in Order

Arrange these four steps from first to last to go from one-row-per-machine data to an honest time-varying Cox model.

::reorder {"gate":true, "prompt":"Order the workflow steps from raw data to fitted time-varying Cox model.", "ok":"You have the full pipeline! Keep NA for never-switched units, build the base window first, split with tdc(), then fit with Surv(tstart, tstop, event) and id = id.", "no":"Start with the raw switch-time column, then build the base follow-up window before splitting with tdc(), and finish by fitting coxph()."}
- Store each machine's switch day in one column (use NA if it never switched)
- Build each machine's follow-up window with tmerge(..., event = event(time, status))
- Split rows at the switch day with tmerge(..., filter = tdc(filter_day))
- Fit coxph(Surv(tstart, tstop, event) ~ filter, data = ss_df, id = id)
::hint `tdc()` needs the `tstart`/`tstop` window created by the first `tmerge()` call with `event()`.

=== step === concept
## Recover the Honest Hazard Ratio on 400 Machines

Now run the exact same two-step `tmerge()` workflow on the 400-machine fleet from earlier (where the true filter effect is zero, `HR = 1.00`). Remember, the naive `ever_filter` model reported **HR = 0.26** (95 percent CI: 0.19 to 0.34, p = 2.09e-21).

```r
# Split 400 machines with tmerge() and fit the time-varying Cox model
library(survival)
set.seed(2); n <- 400
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
filter_day <- ifelse(planned_day < time, planned_day, NA)
machines <- data.frame(id = 1:n, time, status, filter_day)
base_m <- tmerge(machines, machines, id = id, event = event(time, status))
ss_m <- tmerge(base_m, machines, id = id, filter = tdc(filter_day))
tv_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = ss_m, id = id)
round(summary(tv_fit)$conf.int[, c(1, 3, 4)], 2)
#> exp(coef) lower .95 upper .95 
#>      1.02      0.75      1.39
signif(summary(tv_fit)$coefficients[, "Pr(>|z|)"], 3)
#> [1] 0.903
```

Once each machine's pre-install days are assigned to `filter = 0`, the start-stop model lands right on the truth: **HR = 1.02** (95 percent CI: 0.75 to 1.39, p = 0.903).

Because every finite sample has random noise, a single draw wiggles slightly around 1.00, and the confidence interval comfortably covers 1.00.

=== step === tryit
## Try It: Reshape a New Fleet with tdc() and Fit Cox

Here is a fresh fleet of 200 espresso machines (`fleet`, where the filter again has zero true effect). The base follow-up window (`fleet_base`) is already built. Fill both blanks to split `fleet_base` at `filter_day` using `tdc()`, then fit `tv_fit` with `id = id`.

```r
# Split fleet with tdc() and fit a time-varying Cox model
library(survival)
set.seed(7)
n <- 200
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
filter_day <- ifelse(planned_day < time, planned_day, NA)
fleet <- data.frame(id = 1:n, time, status, filter_day)
fleet_base <- tmerge(fleet, fleet, id = id, event = event(time, status))
fleet_ss <- tmerge(fleet_base, fleet, id = id, filter = ____)
tv_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = fleet_ss, ____)
round(exp(coef(tv_fit)), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fleet_base[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:survival::)?tmerge\\s*[(]\\s*(?:data1\\s*=\\s*)?fleet\\s*,\\s*(?:data2\\s*=\\s*)?fleet\\s*,\\s*(?:id\\s*=\\s*(?:fleet\\$)?id\\s*,\\s*event\\s*=\\s*(?:survival::)?event\\s*[(]\\s*time\\s*,\\s*status\\s*[)]|event\\s*=\\s*(?:survival::)?event\\s*[(]\\s*time\\s*,\\s*status\\s*[)]\\s*,\\s*id\\s*=\\s*(?:fleet\\$)?id)\\s*[)])\\s*[)]|(?:(?:survival::)?tmerge\\s*[(]\\s*(?:data1\\s*=\\s*)?fleet\\s*,\\s*(?:data2\\s*=\\s*)?fleet\\s*,\\s*(?:id\\s*=\\s*(?:fleet\\$)?id\\s*,\\s*event\\s*=\\s*(?:survival::)?event\\s*[(]\\s*time\\s*,\\s*status\\s*[)]|event\\s*=\\s*(?:survival::)?event\\s*[(]\\s*time\\s*,\\s*status\\s*[)]\\s*,\\s*id\\s*=\\s*(?:fleet\\$)?id)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fleet_ss[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:survival::)?tmerge\\s*[(]\\s*(?:data1\\s*=\\s*)?fleet_base\\s*,\\s*(?:data2\\s*=\\s*)?fleet\\s*,\\s*(?:id\\s*=\\s*(?:fleet(?:_base)?\\$)?id\\s*,\\s*filter\\s*=\\s*(?:survival::)?tdc\\s*[(]\\s*filter_day\\s*[)]|filter\\s*=\\s*(?:survival::)?tdc\\s*[(]\\s*filter_day\\s*[)]\\s*,\\s*id\\s*=\\s*(?:fleet(?:_base)?\\$)?id)\\s*[)])\\s*[)]|(?:(?:survival::)?tmerge\\s*[(]\\s*(?:data1\\s*=\\s*)?fleet_base\\s*,\\s*(?:data2\\s*=\\s*)?fleet\\s*,\\s*(?:id\\s*=\\s*(?:fleet(?:_base)?\\$)?id\\s*,\\s*filter\\s*=\\s*(?:survival::)?tdc\\s*[(]\\s*filter_day\\s*[)]|filter\\s*=\\s*(?:survival::)?tdc\\s*[(]\\s*filter_day\\s*[)]\\s*,\\s*id\\s*=\\s*(?:fleet(?:_base)?\\$)?id)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tv_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:survival::)?coxph\\s*[(]\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?tstart\\s*,\\s*(?:time2\\s*=\\s*)?tstop\\s*,\\s*(?:event\\s*=\\s*)?event|time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop|time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event|time2\\s*=\\s*tstop\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart|event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*time2\\s*=\\s*tstop|event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart)\\s*[)]\\s*~\\s*filter\\s*,\\s*(?:data\\s*=\\s*fleet_ss\\s*,\\s*id\\s*=\\s*(?:fleet_ss\\$)?id|id\\s*=\\s*(?:fleet_ss\\$)?id\\s*,\\s*data\\s*=\\s*fleet_ss)\\s*[)])\\s*[)]|(?:(?:survival::)?coxph\\s*[(]\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?tstart\\s*,\\s*(?:time2\\s*=\\s*)?tstop\\s*,\\s*(?:event\\s*=\\s*)?event|time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop|time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*event\\s*=\\s*event|time2\\s*=\\s*tstop\\s*,\\s*event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart|event\\s*=\\s*event\\s*,\\s*time\\s*=\\s*tstart\\s*,\\s*time2\\s*=\\s*tstop|event\\s*=\\s*event\\s*,\\s*time2\\s*=\\s*tstop\\s*,\\s*time\\s*=\\s*tstart)\\s*[)]\\s*~\\s*filter\\s*,\\s*(?:data\\s*=\\s*fleet_ss\\s*,\\s*id\\s*=\\s*(?:fleet_ss\\$)?id|id\\s*=\\s*(?:fleet_ss\\$)?id\\s*,\\s*data\\s*=\\s*fleet_ss)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tv_fit\\s*[)]\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tv_fit\\s*[)]\\s*[)])[ \\t]*[)]|(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tv_fit\\s*[)]\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*tv_fit\\s*[)]\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:(?:[^#cs\\n]|c(?!oef\\s*[(]\\s*tv_fit\\s*[)])|s(?!tats::coef\\s*[(]\\s*tv_fit\\s*[)]))*(?:#[^\\n]*)?\\n)*(?:[^#cs\\n]|c(?!oef\\s*[(]\\s*tv_fit\\s*[)])|s(?!tats::coef\\s*[(]\\s*tv_fit\\s*[)]))*\\btv_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:survival::)?coxph\\s*[(])(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fleet|fleet_base|fleet_ss|tv_fit)[ \\t]*(?:<<-|<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<<-|<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fleet_ss[ \\t]*(?:<<-|<-|=)(?![=])[^\\n#;]*\\bfleet_base\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fleet_base[ \\t]*(?:<<-|<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tv_fit[ \\t]*(?:<<-|<-|=)(?![=])[^\\n#;]*\\bfleet_ss\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fleet_ss[ \\t]*(?:<<-|<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Well done! You built the start-stop frame with tdc(filter_day) and recovered an honest hazard ratio of 0.97 on the new fleet.", "no":"Use tdc(filter_day) in the first blank to split on the install day, and id = id in the second blank to link each machine across its rows."}
::hint The first blank calls `tdc()` on the column holding the install day (`filter_day`).
::hint The second blank passes `id = id` into `coxph()`.
::solution
```r
# Split fleet with tdc() and fit a time-varying Cox model
library(survival)
set.seed(7)
n <- 200
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
filter_day <- ifelse(planned_day < time, planned_day, NA)
fleet <- data.frame(id = 1:n, time, status, filter_day)
fleet_base <- tmerge(fleet, fleet, id = id, event = event(time, status))
fleet_ss <- tmerge(fleet_base, fleet, id = id, filter = tdc(filter_day))
tv_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = fleet_ss, id = id)
round(exp(coef(tv_fit)), 2)
```

=== step === concept
## Sanity-Check Every Start-Stop Table

Before trusting any `coxph()` result, run three fast checks on your split table. Here `isTRUE(all.equal(...))` safely compares decimal totals so tiny floating-point rounding never triggers a false alarm.

```r
# Run three fast sanity checks on the 400-machine start-stop table
library(survival)
set.seed(2); n <- 400
raw_fail <- rexp(n, rate = 0.006)
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
planned_day <- round(runif(n, 10, 260), 1)
filter_day <- ifelse(planned_day < time, planned_day, NA)
machines <- data.frame(id = 1:n, time, status, filter_day)
base_m <- tmerge(machines, machines, id = id, event = event(time, status))
ss_m <- tmerge(base_m, machines, id = id, filter = tdc(filter_day))
c(raw_rows = nrow(machines), split_rows = nrow(ss_m))
#>   raw_rows split_rows 
#>        400        567
c(same_events = sum(ss_m$event) == sum(machines$status),
  same_days = isTRUE(all.equal(sum(ss_m$tstop - ss_m$tstart), sum(machines$time))),
  positive_len = all(ss_m$tstop > ss_m$tstart))
#>  same_events    same_days positive_len 
#>         TRUE         TRUE         TRUE
```

Rows grew from 400 to 567 because 167 machines got the filter and split into two rows, while all three checks returned `TRUE`. Any fixed baseline columns (like machine age or cafe city) are copied automatically onto both rows and can be added straight into the formula (`~ filter + age`).

One caution: start-stop rows remove immortal time bias, though you should still ask *why* units switched when they did. If technicians rush new filters onto machines that already sound unhealthy, comparing switched versus unswitched machines mixes the filter's effect with machine condition.

=== step === quiz
## Spot the Broken Start-Stop Table

You reshape a dataset of 400 espresso machines (259 total pump failures, 44,479.3 total machine-days) into a start-stop table `ss_df`. Which finding tells you something went wrong?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct! Splitting a timeline must never invent or drop failures: sum(ss_df$event) must still equal 259.", "no":"Extra rows and event = 0 switch rows are completely normal after splitting; look for the count that must never change."}
- `nrow(ss_df)` is 567 instead of 400
- `sum(ss_df$event)` is 280 instead of 259
- Switch rows ending at `filter_day` have `event = 0`
::hint Remember which totals must match identically between the raw table and the start-stop table.

=== step === concept
## Simulate a Fleet Where the Filter Truly Helps

What if the water filter really *does* help, cutting pump-failure hazard by 40 percent (true `HR = 0.60`)? Here `t_before` checks whether the pump fails before its planned visit; if it survives past `planned_day`, the remaining hazard drops to `0.006 * 0.60`.

```r
# Simulate 400 machines where the filter truly helps (true HR = 0.60)
library(survival)
set.seed(11)
n <- 400
planned_day <- round(runif(n, 10, 260), 1)
t_before <- rexp(n, rate = 0.006)
raw_fail <- ifelse(t_before <= planned_day, t_before,
                   planned_day + rexp(n, 0.006 * 0.60))
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
status <- as.integer(raw_fail <= 180)
ever_filter <- as.integer(planned_day < time)
filter_day <- ifelse(ever_filter == 1, planned_day, NA)
benefit_df <- data.frame(id = 1:n, time, status, filter_day, ever_filter)
table(status = benefit_df$status, ever_filter = benefit_df$ever_filter)
#>       ever_filter
#> status   0   1
#>      0  44 123
#>      1 187  46
```

Read those counts in `benefit_df`: 187 machines failed unfiltered (`ever_filter = 0`), while only 46 failed after getting a filter. Another 44 were still running unfiltered at day 180, and 123 were still running with a filter.

=== step === concept
## Immortal Time Bias Also Exaggerates Real Wins

Now fit both the naive Day 0 Cox model (`naive_fit`) and the start-stop Cox model (`tv_fit`) on that exact same `benefit_df` fleet (true `HR = 0.60`).

```r
# Compare naive Day 0 Cox vs start-stop Cox (true HR = 0.60)
library(survival)
set.seed(11)
n <- 400
planned_day <- round(runif(n, 10, 260), 1)
t_before <- rexp(n, rate = 0.006)
raw_fail <- ifelse(t_before <= planned_day, t_before, planned_day + rexp(n, 0.006 * 0.60))
time <- pmax(pmin(round(raw_fail, 1), 180), 0.5)
benefit_df <- data.frame(id = 1:n, time, status = as.integer(raw_fail <= 180), ever_filter = as.integer(planned_day < time))
benefit_df$filter_day <- ifelse(benefit_df$ever_filter == 1, planned_day, NA)
naive_fit <- coxph(Surv(time, status) ~ ever_filter, data = benefit_df)
benefit_base <- tmerge(benefit_df, benefit_df, id = id, event = event(time, status))
benefit_ss <- tmerge(benefit_base, benefit_df, id = id, filter = tdc(filter_day))
tv_fit <- coxph(Surv(tstart, tstop, event) ~ filter, data = benefit_ss, id = id)
round(rbind(naive = summary(naive_fit)$conf.int[, c(1, 3, 4)], start_stop = summary(tv_fit)$conf.int[, c(1, 3, 4)]), 2)
#>            exp(coef) lower .95 upper .95
#> naive           0.16      0.12      0.23
#> start_stop      0.62      0.43      0.90
```

Naive coding claims a wildly exaggerated 84 percent reduction (`HR = 0.16`, 95 percent CI: 0.12 to 0.23). The start-stop Cox model recovers the honest benefit right beside the true 0.60: **HR = 0.62** (95 percent CI: 0.43 to 0.90).

=== step === concept
## References

::prose-only the sources are text, not a visual

- Therneau, T. M., Crowson, C., and Atkinson, E. (CRAN vignette). [Using Time Dependent Covariates and Time Dependent Coefficients in the Cox Model](https://cran.r-project.org/web/packages/survival/vignettes/timedep.pdf).
- Suissa, S. (2008). [Immortal Time Bias in Pharmaco-epidemiology](https://doi.org/10.1093/aje/kwm324). American Journal of Epidemiology, 167(4), 492-499.
- Lévesque, L. E., Hanley, J. A., Kezouh, A., and Suissa, S. (2010). [Problem of immortal time bias in cohort studies: example using statins for preventing progression of diabetes](https://doi.org/10.1136/bmj.b5087). BMJ, 340:b5087.
- Therneau, T. M. [survival: Survival Analysis (CRAN package documentation)](https://cran.r-project.org/package=survival).

=== step === complete
## You Can Model Mid-Study Changes Honestly

You can now spot immortal time bias whenever a mid-follow-up switch is coded as if it were true at day 0, explaining how borrowed failure-free time makes a zero-effect change look strongly protective and exaggerates real effects.

You can also split one-row-per-subject data into start-stop intervals - both by hand and with `tmerge()` plus `tdc()` - verify that total events and total follow-up time stay unchanged, and fit `coxph(Surv(tstart, tstop, event) ~ ..., id = id)` in R.
