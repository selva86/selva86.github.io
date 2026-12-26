---
title: "ML Workflow Lesson 1: Framing a Problem as Machine Learning"
description: "Turn a vague clinic no-show worry into a supervised prediction spec with a clear unit of analysis, observable target, leak-free features, and precision/recall in base R."
catalog_blurb: "Turn vague operational worries into leak-free, measurable prediction problems"
post_type: LESSON
curriculum_id: "6.10.1"
course_id: "ds-ml-workflow"
course_title: "The Machine Learning Workflow in R"
course_lesson: "1"
course_total: "4"
course_landing: "R-ML-Workflow-Course.html"
course_prev: ""
course_next: "The-Bias-Variance-Tradeoff.html"
lesson_access: "free"
target_minutes: "14"
webr: true
mathjax: false
---

=== step === cover

## Framing a Problem as Machine Learning

<img src="www/lesson-scenes/Framing-a-Problem-as-ML.svg" alt="Twelve clinic appointment slots where eleven are filled in emerald and one empty amber slot zooms into an empty dental chair, representing the challenge of catching missed appointments early" class="lesson-scene-img">

Harborview Community Dental Clinic books 200 appointments over a typical two-week stretch. About 16 of those appointments go missed without a call ahead, leaving a dentist and hygienist idle for 45 minutes while other patients wait days for care.

The clinic manager asks a familiar question: "Can machine learning fix our no-show problem?" The front desk only has time for roughly 20 extra reminder phone calls each two-week stretch, placed two days (48 hours) before the visit.

How do you turn that vague wish into a crisp, measurable prediction question that data can actually answer 48 hours ahead?

=== step === concept

## One Row Equals One Decision

Start with the simplest concrete choice before writing any model: what should one row of data stand for? Suppose Harborview keeps three spreadsheets: patients, appointments, and phone calls. Which table should feed the model?

The **appointments** table. Because the same patient can show up on Monday and miss on Friday, one row should represent **one booked appointment**, not one patient and not one phone call (the phone-calls sheet only logs past outreach, not upcoming visits). Notice how `P12` appears twice below with different booking lead times, alongside `prior_no_shows` (past missed visits):

```r
# Build a tiny four-row table with one row per booked appointment
appointments <- data.frame(
  appt_id = c(101, 102, 103, 104),
  patient_id = c("P12", "P12", "P19", "P27"),
  lead_days = c(14, 3, 21, 5),
  prior_no_shows = c(0, 0, 2, 1)
)
nrow(appointments)
#> [1] 4
appointments
#>   appt_id patient_id lead_days prior_no_shows
#> 1     101        P12        14              0
#> 2     102        P12         3              0
#> 3     103        P19        21              2
#> 4     104        P27         5              1
```

Here `nrow(appointments)` returns `4` booked visits across `3` unique patients (`P12`, `P19`, `P27`). If you collapsed the table to one row per patient, you would erase the difference between a visit booked 14 days out and one booked 3 days out.

What one row represents is called the **unit of analysis**, and it should match the exact decision staff make: "Should we place an extra reminder call about *this* visit?" Keep `appt_id` as the row identifier so every row maps to a single callable slot.

=== step === quiz

## Check: Pick the Right Unit of Analysis

A city library wants to send extra pickup-reminder texts before a reserved book's hold window expires. Which table has the right unit of analysis?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Staff decide whether to send a text for each specific hold before it expires, so one row per reservation matches the decision.", "no":"Match one row to one decision. Library staff send reminders about a specific expiring hold, not about a whole patron, branch, or title."}
- One row per library patron
- One row per book-hold reservation
- One row per library branch
- One row per book title in the catalog
::hint Ask yourself what single item the reminder text is actually about.

=== step === concept

## Pin Down an Observable Target and Horizon

With one row locked to one booked appointment, the next question is what column each row should predict.

"Will this patient be reliable?" is a judgment call, not a column in a database. Two clinic staff members could label the same patient differently. Instead, define a **target** (an exact, observable outcome anyone can verify from records) paired with a **prediction horizon** (how far before the event you predict it).

For Harborview, the target `no_show` equals `1` if the patient did not arrive and did not cancel at least 24 hours earlier, and `0` otherwise. The prediction horizon is **48 hours before the visit**, giving staff two full days to place calls:

```r
# Attach the observed no_show target (1 = missed, 0 = attended or canceled early)
appts <- data.frame(
  appt_id = c(101, 102, 103, 104),
  lead_days = c(14, 3, 21, 5),
  prior_no_shows = c(0, 0, 2, 1),
  no_show = c(0, 0, 1, 0)
)
mean(appts$no_show)
#> [1] 0.25
```

Taking `mean()` of a `0/1` column gives the proportion of `1`s. In this tiny four-row snippet, 1 of 4 visits is a no-show (`0.25`). Over the clinic's full two-week stretch, 16 of 200 visits are no-shows (`0.08`, or 8%).

=== step === quiz

## Check: Which Targets Are Usable?

Select every target statement that is concrete, observable, and tied to a clear time window.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Both options name a verifiable event you can record as 0 or 1 inside a clear time window.", "no":"Skip vague feelings with no recordable rule. Pick only statements two analysts would label identically from database timestamps."}
- Whether a scheduled patient misses Tuesday's slot without canceling 24 hours ahead
- Whether a patient is generally careless about appointments
- Whether a newly approved small-business loan misses a payment within 90 days of payout
- Whether the front desk feels overwhelmed next month
::hint Ask if two strangers reading the same logs would always write down the exact same 0 or 1.

=== step === concept

## Choosing Classification vs. Regression

Once the target column is clear, what kind of outcome it represents picks the **task type**. Changing the clinic question changes the task type even on the exact same appointment records:

| Clinic question | Target values | Task type |
|---|---|---|
| Will this patient miss the slot? | `0` or `1` (no/yes categories coded as numbers) | **Classification** |
| Will the patient show, cancel, or miss? | `"show"`, `"cancel"`, `"no_show"` | **Classification** |
| How many minutes late will they arrive? | `0`, `7.5`, `18`, ... (numeric amount) | **Regression** |

Keep the rule simple: predicting a **category** is **classification**, and predicting a **numeric amount** is **regression**. Harborview predicts whether a visit will be a no-show (`1`) or not (`0`), which then guides which visits get a reminder call, so this project is a classification task.

=== step === quiz

## Check: Name the Task Type

Fill both blanks with the correct task type.

::fill-blank {"gate":true, "prompt":"When the target is a category such as no-show or attend, the task is ___. When the target is a numeric amount such as minutes late, the task is ___.", "blanks":["classification","regression"], "bank":["classification","regression","grouping","sorting"], "ok":"Spot on. Categories call for classification, while numeric quantities call for regression.", "no":"Check the values being predicted: a label like no-show is a category, while minutes late is a number."}
::hint Match the category target to the first blank and the numeric target to the second.

=== step === concept

## Draw the Cutoff Line at Prediction Time

Now that you know this is a classification task predicting `no_show`, decide which input columns are legal to feed into the model.

Write the scheduled appointment start time as `t = 0`, so the moment staff make calls is 48 hours earlier (`t - 48h`). A **feature** is an input column used to predict the target, and every feature must already exist by `t - 48h`.

<img src="www/lesson-diagrams/Framing-a-Problem-as-ML/prediction-timeline.svg" alt="Timeline showing safe features available before the 48-hour prediction cutoff and leaked future information between the cutoff and the appointment" class="lesson-diagram">

Booking lead time (`lead_days`) is safe because it exists the day the visit is scheduled. Desk check-in (`checked_in`) is not: it is only recorded at the appointment itself, after `t - 48h`.

Sneaking in any column recorded after `t - 48h` creates **point-in-time target leakage**. On historical spreadsheets that leaked column looks astonishingly accurate because it peeks at the answer, yet on Tuesday morning two days before a visit, that column is still blank.

=== step === concept

## Spotting Leakage in a Clinic Table

Real clinic exports mix past facts with columns filled in on the day of the visit. Walk through each column and ask one question: "Does the front desk already have this value 48 hours before the chair is scheduled?"

```r
# Audit five clinic columns against the 48-hour cutoff
audit <- data.frame(
  column = c("lead_days", "prior_no_shows", "sms_opt_in", "morning_reply", "checked_in"),
  known_at_t_minus_48h = c(TRUE, TRUE, TRUE, FALSE, FALSE),
  role = c("safe feature", "safe feature", "safe feature", "leaked", "leaked")
)
audit[audit$known_at_t_minus_48h, "column"]
#> [1] "lead_days"      "prior_no_shows" "sms_opt_in"
```

Only three columns survive the filter: `lead_days` (days booked in advance), `prior_no_shows` (past missed visits on file), and `sms_opt_in` (whether the patient opted into text reminders when setting up their account).

Both `morning_reply` (sent the morning of the visit) and `checked_in` (scanned at the desk) arrive after the 48-hour cutoff. Meanwhile, `appt_id` only identifies which row belongs to which visit, so it is a row identifier rather than a predictive feature.

=== step === quiz

## Check: Match Each Column to Its Role

Match each column from Harborview's export to its role at the `t - 48h` prediction cutoff.

::match {"gate":true, "prompt":"Connect each clinic column on the left to its exact role relative to the scheduled appointment start time (t = 0).", "pairs":[["prior_no_shows","Safe feature (known before t - 48h)"],["checked_in","Leaked clue (recorded after cutoff)"],["no_show","Target outcome (observed at t = 0)"],["appt_id","Row identifier (unit of analysis)"]], "ok":"Clean audit. Only past facts belong in the feature set, while checked_in must be dropped before modeling.", "no":"Sort each column by when it happens: past history is safe, desk check-in arrives too late, no_show is what you predict, and appt_id only labels the row."}
::hint Start by separating the column you want to predict from the column recorded at the front desk on visit day.

=== step === tryit

## Practice: Drop Leaked Columns in Base R

The table `raw_appts` holds two safe pre-cutoff columns (`lead_days`, `prior_no_shows`) and two leaked columns (`morning_reply`, `checked_in`). Replace `____` so `safe_appts` keeps only the two safe columns, and keep `names(safe_appts)` to verify the columns.

```r
# Keep only columns known at least 48 hours before the appointment
raw_appts <- data.frame(
  lead_days = c(14, 3, 21, 5),
  prior_no_shows = c(0, 2, 0, 1),
  morning_reply = c("yes", "no", "yes", "no"),
  checked_in = c(1, 0, 1, 0)
)
safe_appts <- raw_appts[, ____]
names(safe_appts)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*safe_appts[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*safe_appts[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*safe_appts[ \\t]*(?:<-|=)[ \\t]*(?:raw_appts[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:c[ \\t]*[(][ \\t]*(?:(?:(?:\"lead_days\"|'lead_days')[ \\t]*,[ \\t]*(?:\"prior_no_shows\"|'prior_no_shows')|(?:\"prior_no_shows\"|'prior_no_shows')[ \\t]*,[ \\t]*(?:\"lead_days\"|'lead_days'))|1[ \\t]*,[ \\t]*2|2[ \\t]*,[ \\t]*1|1[ \\t]*:[ \\t]*2|-3[ \\t]*,[ \\t]*-4|-4[ \\t]*,[ \\t]*-3|-3[ \\t]*:[ \\t]*-4)[ \\t]*[)]|1[ \\t]*:[ \\t]*2|-c[ \\t]*[(][ \\t]*(?:3[ \\t]*,[ \\t]*4|4[ \\t]*,[ \\t]*3|3[ \\t]*:[ \\t]*4)[ \\t]*[)]|-[ \\t]*[(][ \\t]*3[ \\t]*:[ \\t]*4[ \\t]*[)]|-3:-4)[ \\t]*(?:,[ \\t]*drop[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t]*\\x5D)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?(?:names|colnames)[ \\t]*[(][ \\t]*safe_appts[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?(?:names|colnames)[ \\t]*[(][ \\t]*safe_appts[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Dropping morning_reply and checked_in leaves only columns that truly exist 48 hours before each visit.", "no":"Keep only lead_days and prior_no_shows inside raw_appts[, ...] (for example with c(\"lead_days\", \"prior_no_shows\") or 1:2) and run names(safe_appts)."}
::hint Pass a character vector with the two safe column names inside `c(...)` after the comma.
::hint You can also select the first two columns with `1:2` or drop the last two with `-c(3, 4)`.
::solution
```r
# Keep only columns known at least 48 hours before the appointment
raw_appts <- data.frame(
  lead_days = c(14, 3, 21, 5),
  prior_no_shows = c(0, 2, 0, 1),
  morning_reply = c("yes", "no", "yes", "no"),
  checked_in = c(1, 0, 1, 0)
)
safe_appts <- raw_appts[, c("lead_days", "prior_no_shows")]
names(safe_appts)
#> [1] "lead_days"      "prior_no_shows"
```

=== step === concept

## Why Raw Accuracy Hides Rare Events

Once your table holds only leak-free features, the next trap is how you score a model's mistakes. Look at Harborview's full two-week stretch of 200 appointments: only 16 are real no-shows, while 184 patients show up. When one outcome far outnumbers the other, the data has **class imbalance**.

In R, `rep(1, 16)` repeats `1` sixteen times, and `sum()` counts `TRUE` as `1` and `FALSE` as `0` (so `sum(actual == 1)` counts how many slots equal `1`):

```r
# Inspect class balance across 200 booked appointments
actual <- c(rep(1, 16), rep(0, 184))
c(
  no_shows = sum(actual == 1),
  shows = sum(actual == 0),
  no_show_rate = mean(actual)
)
#>     no_shows        shows no_show_rate 
#>        16.00       184.00         0.08
```

That output confirms 16 missed visits, 184 show-ups, and a `0.08` (8%) no-show rate; `c(...)` puts all three values in one vector, so R prints the whole counts as `16.00` and `184.00` to match the two decimals in `0.08`.

A common default metric is **accuracy**: the share of all predictions that match the true outcome. Imagine a lazy rule called `pred_none` that predicts `0` (show up) for every single appointment and makes zero reminder calls.

=== step === quiz

## Check: Predict the Lazy Rule's Accuracy

Without running R yet, predict what `mean(pred_none == actual)` prints when `pred_none` predicts `0` for all 200 visits. Remember that `mean()` treats each `TRUE` match as `1` and each `FALSE` mismatch as `0`, giving the share of matches.

::predict {"correct":3, "gate":true, "code":"actual <- c(rep(1, 16), rep(0, 184))\npred_none <- rep(0, 200)\nmean(pred_none == actual)", "ok":"Right. Predicting 0 for everyone matches all 184 show-ups, so 184 / 200 = 0.92 even though it catches zero no-shows.", "no":"Count how many positions hold 0 in both vectors: all 184 show-ups match, and all 16 no-shows miss."}
- 0.08
- 0.50
- 0.92
::hint Divide the 184 matching show-ups by 200 total appointments.

=== step === concept

## Four Outcomes in a 2-by-2 Grid

That lazy rule scored **92% accuracy** while saving zero empty chairs. Under class imbalance, one overall accuracy number blurs together two very different errors: a quick extra phone call versus a 45-minute idle chair.

Suppose instead Harborview uses a hypothetical **Targeted rule** that flags 20 appointments for reminder calls: 10 of them truly miss, and 10 show up anyway (out of 16 total no-shows and 184 show-ups). Splitting all 200 visits into a 2-by-2 grid separates four distinct outcomes:

<img src="www/lesson-diagrams/Framing-a-Problem-as-ML/confusion-grid-clinic.svg" alt="2 by 2 outcome grid for the Targeted calling rule across 200 clinic appointments: 10 true positives, 10 false positives, 6 false negatives, and 174 true negatives" class="lesson-diagram">

- **True positive** (`tp`): flagged and truly missed (saved chair).
- **False positive** (`fp`): flagged, yet showed up anyway (extra 2-minute call).
- **False negative** (`fn`): not flagged, yet missed (45-minute idle chair).
- **True negative** (`tn`): not flagged and showed up (no call needed).

Here positive means the event we want to detect (`no_show = 1`), not good news.

=== step === concept

## Counting Those Four Boxes in Base R

Next, recreate those four counts in R. In `pred_targeted`, the first `10` ones and `6` zeros line up with the `16` actual no-shows (10 flagged, 6 unflagged). The next `10` ones and `174` zeros line up with the `184` actual show-ups (10 false alarms, 174 cleared).

The `&` operator checks that both conditions are `TRUE` at the same appointment slot:

```r
# Count TP, FP, FN, and TN for the Targeted rule (20 calls)
actual <- c(rep(1, 16), rep(0, 184))
pred_targeted <- c(rep(1, 10), rep(0, 6), rep(1, 10), rep(0, 174))
tp <- sum(pred_targeted == 1 & actual == 1)
fp <- sum(pred_targeted == 1 & actual == 0)
fn <- sum(pred_targeted == 0 & actual == 1)
tn <- sum(pred_targeted == 0 & actual == 0)
c(tp = tp, fp = fp, fn = fn, tn = tn)
#>  tp  fp  fn  tn 
#>  10  10   6 174
```

For Harborview, those four counts mean 10 empty chairs caught and 10 extra 2-minute calls placed, while 6 missed visits still slipped through unflagged and 174 attending patients were left alone.

=== step === concept

## Precision and Recall Measure Different Costs

Start from the four Targeted counts: `tp = 10`, `fp = 10`, `fn = 6`, and `tn = 174`. Two ratios built from those counts match Harborview's two real-world costs:

- **Precision**: of the 20 visits you flagged and called, 10 truly missed (`10 / (10 + 10) = 50%`), or in general `tp / (tp + fp)`. It tracks how well staff spend call time.
- **Recall**: of all 16 visits that truly missed, you caught 10 (`10 / (10 + 6) = 62.5%`), or in general `tp / (tp + fn)`. It tracks how many 45-minute empty chairs you prevent.

=== step === quiz

## Check: Precision vs. Recall Denominator

For Harborview's Targeted rule (`tp = 10`, `fp = 10`, `fn = 6`, `tn = 174`), which denominator does precision divide `tp` by?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Precision measures how many flagged calls hit a real no-show, so it divides tp by tp + fp = 20.", "no":"Check the question precision answers: of the visits you flagged and called, how many truly missed? That denominator is all flagged calls, not all actual no-shows or all visits."}
- tp + fn = 16 (all actual no-shows)
- tp + fp = 20 (all flagged calls)
- tp + fp + fn + tn = 200 (all appointments)
::hint Recall divides by actual no-shows; precision divides by the visits staff actually call.
::hint Add the two counts where the rule predicted 1 (flagged a visit for a call).

=== step === concept

## Compute Accuracy, Precision, and Recall in Base R

Now compute all three metrics side by side for the Targeted rule.

Compute accuracy with `(tp + tn) / length(actual)`, which equals `mean(pred_targeted == actual)`, alongside precision and recall in base R:

```r
# Compute accuracy, precision, and recall for the Targeted rule
actual <- c(rep(1, 16), rep(0, 184))
pred_targeted <- c(rep(1, 10), rep(0, 6), rep(1, 10), rep(0, 174))
tp <- sum(pred_targeted == 1 & actual == 1)
fp <- sum(pred_targeted == 1 & actual == 0)
fn <- sum(pred_targeted == 0 & actual == 1)
tn <- sum(pred_targeted == 0 & actual == 0)
c(
  accuracy = (tp + tn) / length(actual),
  precision = tp / (tp + fp),
  recall = tp / (tp + fn)
)
#>  accuracy precision    recall 
#>     0.920     0.500     0.625
```

Look at that tie: Targeted has the exact same `0.920` accuracy as calling nobody, yet it jumps from `0%` recall to **62.5% recall** (10 of 16 empty chairs caught) with **50% precision** (half the calls hit a real no-show).

For the lazy rule that flags zero visits, precision is `0 / 0 = NaN` (undefined, since no calls were made).

=== step === quiz

## Check: Estimate Precision for a New Rule

A receptionist tries a tighter list of **15 flagged appointments** out of 200 total visits (16 total real no-shows). Out of those 15 calls, **9** turn out to be real no-shows and 6 show up anyway.

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":40, "answer":60, "tol":1, "label":"What is the precision of those 15 calls?", "unit":"%", "ok":"Exact match. 9 real no-shows caught divided by 15 flagged calls equals 60% precision.", "no":"Precision checks how many of the flagged calls truly missed: divide 9 caught no-shows by 15 calls, then multiply by 100."}
::hint Use the 15 flagged calls as the denominator, not the 16 total no-shows or 200 visits.

=== step === concept

## The Precision-Recall Trade-Off

To see how precision and recall trade off as call volume grows beyond one rule, compare four calling rules across Harborview's 200 appointments (16 real no-shows), adding a **Wide net** (50 calls) and **Flag all** (all 200 visits):

| Rule | Calls made | Caught | Accuracy | Precision | Recall |
|---|---:|---:|---:|---:|---:|
| Flag none | 0 | 0 | 92% | NaN | 0% |
| Targeted | 20 | 10 | 92% | 50% | 62.5% |
| Wide net | 50 | 14 | 81% | 28% | 87.5% |
| Flag all | 200 | 16 | 8% | 8% | 100% |

Notice that Wide net drops accuracy from 92% down to **81%** (162 of 200 right: 14 caught plus 148 cleared, with 36 false alarms and 2 unflagged no-shows) even though it catches 14 of 16 empty chairs. Calling everyone (`Flag all`) drops accuracy all the way to **8%** because 184 of those 200 calls are false alarms.

Every clinic calling rule sits somewhere on the **precision-recall trade-off**: casting a wider net catches more empty chairs (higher recall), while wasting more phone calls on patients who were already coming (lower precision).

=== step === widget

## Explore Recall Across Four Calling Rules

Keep each rule's call budget and precision in mind as you plot recall:

- **Flag none:** 0 calls, 0% recall, `NaN` precision
- **Targeted:** 20 calls, 62.5% recall, 50% precision
- **Wide net:** 50 calls, 87.5% recall, 28% precision
- **Flag all:** 200 calls, 100% recall, 8% precision

Switch between `bar` and `line` and press Run to watch the steep `0%` to `62.5%` climb on the first 20 calls versus diminishing returns for 50 and 200 calls (note the four rules sit evenly spaced even though calls jump by `+20`, `+30`, and `+150`):

::widget chart-plotter {"data":[{"x":"Flag none","y":0},{"x":"Targeted","y":62.5},{"x":"Wide net","y":87.5},{"x":"Flag all","y":100}],"geoms":["bar","line"],"x":"rule","y":"recall_pct","code":{"bar":"ggplot(rules, aes(factor(rule, levels = rule), recall_pct)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Calling rule\", y = \"Recall (%)\")","line":"ggplot(rules, aes(factor(rule, levels = rule), recall_pct, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  labs(x = \"Calling rule\", y = \"Recall (%)\")"}}

Recall alone can always be gamed to 100% by calling everyone in the clinic. Pairing recall with precision tells the manager how many calls each saved chair really costs.

=== step === tryit

## Practice: Score the Wide-Net Rule in Base R

The code below builds `actual` (16 no-shows, 184 show-ups) and `pred_wide` (50 calls: 14 caught no-shows, 36 false alarms, 2 missed). Fill in the formulas for `precision` and `recall` using `tp`, `fp`, and `fn` (do not type the final decimals).

```r
# Score the Wide-net rule (50 calls, 14 caught no-shows)
actual <- c(rep(1, 16), rep(0, 184))
# Align with actual: 14 caught + 2 unflagged no-shows, then 36 false alarms + 148 cleared show-ups
pred_wide <- c(rep(1, 14), rep(0, 2), rep(1, 36), rep(0, 148))

tp <- sum(pred_wide == 1 & actual == 1)
fp <- sum(pred_wide == 1 & actual == 0)
fn <- sum(pred_wide == 0 & actual == 1)

precision <- ____
recall <- ____
c(precision = precision, recall = recall)
```

::check {"regex":"^(?=[\\s\\S]*precision)(?=[\\s\\S]*recall)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*precision[ \\t]*(?:<-|=)(?![=])(?:(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*precision|[^\\n#;]*\\btp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tp|[^\\n#;]*\\bfp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fp)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*recall[ \\t]*(?:<-|=)(?![=])(?:(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*recall|[^\\n#;]*\\btp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tp|[^\\n#;]*\\bfn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fn)[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*precision[ \\t]*(?:<-|=)[ \\t]*(?:tp[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:tp[ \\t]*\\+[ \\t]*fp|fp[ \\t]*\\+[ \\t]*tp)[ \\t]*[)]|sum[ \\t]*[(][ \\t]*(?:pred_wide(?:[ \\t]*==[ \\t]*1)?|1[ \\t]*==[ \\t]*pred_wide)[ \\t]*[)])|[(][ \\t]*(?:tp[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:tp[ \\t]*\\+[ \\t]*fp|fp[ \\t]*\\+[ \\t]*tp)[ \\t]*[)]|sum[ \\t]*[(][ \\t]*(?:pred_wide(?:[ \\t]*==[ \\t]*1)?|1[ \\t]*==[ \\t]*pred_wide)[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*recall[ \\t]*(?:<-|=)[ \\t]*(?:tp[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:tp[ \\t]*\\+[ \\t]*fn|fn[ \\t]*\\+[ \\t]*tp)[ \\t]*[)]|sum[ \\t]*[(][ \\t]*(?:actual(?:[ \\t]*==[ \\t]*1)?|1[ \\t]*==[ \\t]*actual)[ \\t]*[)])|[(][ \\t]*(?:tp[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:tp[ \\t]*\\+[ \\t]*fn|fn[ \\t]*\\+[ \\t]*tp)[ \\t]*[)]|sum[ \\t]*[(][ \\t]*(?:actual(?:[ \\t]*==[ \\t]*1)?|1[ \\t]*==[ \\t]*actual)[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match. Precision is 0.280 (14 of 50 calls hit a real no-show) while recall reaches 0.875 (14 of 16 empty chairs caught).", "no":"Compute precision as tp / (tp + fp) and recall as tp / (tp + fn), wrapping each sum in parentheses so division happens last."}
::hint Put parentheses around the denominator sum: `tp + fp` for precision and `tp + fn` for recall.
::hint Remember precision divides by flagged calls (`tp + fp`), while recall divides by actual no-shows (`tp + fn`).
::solution
```r
# Score the Wide-net rule (50 calls, 14 caught no-shows)
actual <- c(rep(1, 16), rep(0, 184))
# Align with actual: 14 caught + 2 unflagged no-shows, then 36 false alarms + 148 cleared show-ups
pred_wide <- c(rep(1, 14), rep(0, 2), rep(1, 36), rep(0, 148))

tp <- sum(pred_wide == 1 & actual == 1)
fp <- sum(pred_wide == 1 & actual == 0)
fn <- sum(pred_wide == 0 & actual == 1)

precision <- tp / (tp + fp)
recall <- tp / (tp + fn)
c(precision = precision, recall = recall)
#> precision    recall 
#>     0.280     0.875
```

=== step === concept

## Putting the Four Decisions Together

Together, those four choices turn a vague complaint into a **supervised prediction specification**: a concrete problem statement built from past examples where the outcome is already recorded.

1. **Pick the unit of analysis (what one row represents):** one appointment.
2. **Define an observable target, prediction horizon, and task type:** `no_show`, 48h ahead (classification).
3. **Keep only leak-free features known before the prediction cutoff:** drop `morning_reply`, `checked_in`.
4. **Choose a metric such as precision or recall that matches mistake costs:** not raw accuracy.

Getting those four choices right matters more than picking a fancy algorithm. A crisp specification lets even a simple rule help the clinic right away, while a sloppy one collapses on day one.

=== step === quiz

## Check: Order the Framing Decisions

Before writing a single model, put the four framing decisions in the logical order you lock them down.

::reorder {"gate":true, "prompt":"Drag the four Harborview framing steps into order from first to last.", "ok":"Locked in. Defining the row, target, cutoff, and cost-aligned metric in that order prevents leakage and misleading scores before modeling starts.", "no":"Start with what one row represents, then define what you predict, then audit which inputs are legal before the cutoff, and finish with how you score mistakes."}
- Set one table row equal to one booked appointment
- Define no_show 48 hours ahead as a classification target
- Drop morning_reply and checked_in because they arrive after t - 48h
- Score reminder calls with precision and recall instead of raw accuracy
::hint You cannot check whether a feature leaks until you know the target and its prediction cutoff.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [Google for Developers: Introduction to Machine Learning Problem Framing](https://developers.google.com/machine-learning/problem-framing) - Translating real-world goals into concrete ML objectives, targets, and outputs.
- [Google ML Crash Course: Accuracy, Recall, Precision, and Related Metrics](https://developers.google.com/machine-learning/crash-course/classification/accuracy-recall-precision) - Worked examples showing why raw accuracy fails under class imbalance.
- [tidymodels yardstick: Precision Reference](https://yardstick.tidymodels.org/reference/precision.html) - Formal definition and edge cases for precision in R.
- [tidymodels yardstick: Recall Reference](https://yardstick.tidymodels.org/reference/recall.html) - Formal definition and behavior of recall in R.

=== step === complete

## What You Can Frame Now

You can now turn a vague operational worry into a concrete supervised prediction specification by locking down the unit of analysis, observable target and horizon, task type, and leak-free inputs before modeling starts.

You also spotted point-in-time target leakage before it could poison a model and avoided the 92% accuracy trap in base R by pairing precision with recall. Every model you build next starts from these four checks.
