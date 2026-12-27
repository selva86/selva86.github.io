---
title: "Product Sense and Metric Diagnosis Lesson 1: Framing an Ambiguous Product Question"
description: "Turn a vague product launch question into a clear population, primary metric, guardrail, comparison baseline, and decision rule in R."
keywords: "product sense, framing a product question, guardrail metric, comparison baseline, decision rule, R"
mathjax: false
webr: true
curriculum_id: "3.10.1"
post_type: "LESSON"
course_id: "pds-sense"
course_title: "Product Sense and Metric Diagnosis"
course_lesson: "1"
course_total: "6"
course_landing: "Product-Sense-and-Metric-Diagnosis-Course.html"
course_next: "Metric-Drop-Diagnosis.html"
course_prev: ""
lesson_access: "free"
catalog_blurb: "Turn vague product questions into clear metrics, baselines, and R decisions."
target_minutes: "12"
---

=== step === cover
## Framing an Ambiguous Product Question

<img src="www/lesson-scenes/Framing-an-Ambiguous-Product-Question.webp" alt="Retro charcoal headphones wired to a kraft-tan podcast cassette unspooling a smooth upward emerald ribbon above while a lower ochre-amber ribbon tangles against a vertical stop bar" class="lesson-scene-img">

Soundtrail is a podcast app. Last week, the team switched on **Auto-Queue**: as soon as one episode finishes, a recommended next episode starts playing automatically.

On Monday morning, the product lead sends a single question: *"Is Auto-Queue working?"* Two analysts look at the exact same week and disagree. Episodes started jumped from **3.0 to 5.0** per listener, yet the share of started episodes skipped within 30 seconds jumped from **10% to 28%**.

Before you write a single line of R, how do you turn *"Is it working?"* into a question that leads to one honest decision?

=== step === concept
## Why "Is It Working?" Cannot Be Answered Yet

When a stakeholder asks *"Is it working?"*, the data can support opposite stories depending on four hidden choices. Leaving those choices unspoken lets two reasonable people pull different numbers and argue in circles.

- Who did we count in the numbers?
- Which number proves the feature helped, and which number must not get worse?
- What did we compare the launch group against?
- What exact result makes the team ship the feature or hold it back?

Writing down those four answers before opening the data is called **problem framing**. It turns a vague opinion into a question that code can check cleanly.

=== step === quiz
## Spot the Missing Framing Choices

An analyst opens Soundtrail's launch log and immediately calculates `mean(minutes)` across every account, then announces that Auto-Queue worked. Why can that single average still mislead the team?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A single average leaves out who was counted, what it is compared against, and whether a side effect broke the experience.", "no":"Think about the four choices an analyst has to lock down before one average means anything."}
- `mean()` cannot be used on listening durations in R.
- Without defining who counts, what to compare against, and what side effect to watch, the same data supports opposite conclusions.
- Product launches should never be summarized with averages.
::hint Ask whether `mean(minutes)` tells you who was in the dataset or what the team would have seen without Auto-Queue.
::hint Compare your choices against the four hidden questions from the previous slide.

=== step === concept
## Part 1: Choose Who Counts (Population)

Auto-Queue only exists in Soundtrail app version **4.2**. During launch week, the team switched it on for only part of version 4.2 listeners for comparison, leaving a version 4.2 control group without Auto-Queue. Listeners still on version **4.1** cannot receive the feature at all, yet the raw launch log mixes both versions together.

Suppose an 8-row slice of the raw log holds three subgroups:

- **Three Auto-Queue listeners on version 4.2:** averaging **47.0** minutes.
- **Three control listeners (no Auto-Queue) on version 4.2:** averaging **42.0** minutes.
- **Two quiet control listeners on version 4.1:** **14** and **18** minutes.

Keeping all 8 rows mixes those two version 4.1 rows into the control group: `(3 * 42.0 + 14 + 18) / 5 = 31.6` minutes, making the gap look like **+15.4** minutes. Keeping only version 4.2 brings control back to **42.0** minutes, so the honest gap is **+5.0** minutes.

The **population** is the exact group of users or sessions included in your measurement.

=== step === concept
## Define Population Before Launch

Filtering out listeners who tapped Skip during launch week would erase the exact frustration Auto-Queue caused. Any rule that peeks at what happened *after* a feature ran can silently hide harm or exaggerate a win.

Always define your **population** using only facts known **before** the feature ran:

- **Valid (known before launch):** app version (`4.2`), country, account type (non-staff), or prior-week activity.
- **Invalid (caused after launch):** whether a listener tapped Skip, finished two episodes, or clicked a new button.

=== step === widget
## Filter to the Eligible Population

Here is that 8-row slice of Soundtrail's raw log (`raw_logs`). Notice rows `102` and `105` in the control group are still on version `4.1`.

Press **Show what changed** to drop the ineligible rows and keep only version `4.2`. The preview code uses `filter()` from the `dplyr` package, which works just like row subsetting in base R (`raw_logs[raw_logs$app == "4.2", ]`).

::widget table-transform {"code":"filter(raw_logs, app == \"4.2\")","caption":"Keeping only version 4.2 removes listeners who could never receive Auto-Queue.","before":{"cols":["id","app","group","minutes"],"rows":[[101,"4.2","control",42],[102,"4.1","control",14],[103,"4.2","autoqueue",48],[104,"4.2","control",38],[105,"4.1","control",18],[106,"4.2","autoqueue",46],[107,"4.2","control",46],[108,"4.2","autoqueue",47]]},"after":{"cols":["id","app","group","minutes"],"rows":[[101,"4.2","control",42],[103,"4.2","autoqueue",48],[104,"4.2","control",38],[106,"4.2","autoqueue",46],[107,"4.2","control",46],[108,"4.2","autoqueue",47]]}}

Dropping those two old-app rows removes the artificial drag on the control group and brings this slice back to the real **+5.0** minute gap.

=== step === quiz
## Pick the Valid Population Rules

Soundtrail wants to decide whether Auto-Queue improves listening. Which **two** rules define the population cleanly using only facts known before the feature ran?

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Both rules rely on facts known before Auto-Queue ran, so they exclude ineligible or internal accounts without hiding real outcomes.", "no":"Reject any rule that peeks at what happened after Auto-Queue started playing episodes."}
- Active listeners on app version 4.2 or newer before launch.
- Listeners who finished at least two episodes after Auto-Queue turned on.
- Non-staff accounts on version 4.2 that were active the week before launch.
- Only listeners who never tapped Skip during launch week.
::hint Ask: could I assign a listener to "in" or "out" before Monday's launch began?
::hint Filtering out listeners who tapped Skip hides the exact annoyance you are trying to detect.

=== step === concept
## Part 2: Primary Metric and Guardrail

Now consider a clean sample of **20 eligible listeners** on version 4.2: **10** in the `control` group (no Auto-Queue) and **10** in the `autoqueue` group.

Tracking **episodes started** is tempting, but Auto-Queue fires a new episode automatically whether the listener wanted it or not. To keep the scorecard honest, pair one main goal with one safety check:

| Role | Soundtrail metric | What it tells you |
|---|---|---|
| Decoy metric | Episodes started per listener | Easily inflated by auto-playing unwanted shows |
| **Primary metric** | Minutes listened per listener | Measures real listening value, not just automatic starts |
| **Guardrail** | Quick-skip rate (episodes stopped in 30s divided by starts) | Flags frustration even when listening time rises |

=== step === concept
## Computing Competing Metrics in R

In R, build the 20-listener `launch` table (`rep(..., each = 10)` repeats `"control"` 10 times, then `"autoqueue"` 10 times), split out `control` and `autoqueue` with logical subsetting, and compare average `starts` and `minutes`.

```r
# Compare decoy starts and primary minutes across the two groups
launch <- data.frame(
  group = rep(c("control", "autoqueue"), each = 10),
  starts = c(2,3,2,4,3,3,4,2,3,4, 4,5,6,4,5,5,6,4,6,5),
  minutes = c(34,42,30,52,46,38,50,36,44,48, 40,48,52,44,46,50,54,42,49,45),
  quick_skips = c(0,0,1,0,0,1,0,0,1,0, 1,1,2,1,2,1,2,1,2,1)
)
ctrl <- launch[launch$group == "control", ]
aq   <- launch[launch$group == "autoqueue", ]

c(ctrl_starts = mean(ctrl$starts), aq_starts = mean(aq$starts))
#> ctrl_starts   aq_starts
#>           3           5

c(ctrl_min = mean(ctrl$minutes), aq_min = mean(aq$minutes))
#> ctrl_min   aq_min
#>       42       47
```

Both numbers moved up: average starts rose by **+2.0** (+67%) and average minutes rose by **+5.0** (+11.9%). That still leaves two open questions: how should we compute the quick-skip rate across listeners, and is `42` the right comparison group?

=== step === concept
## Pooling the Quick-Skip Rate

Before calculating quick skips across the 20 listeners, compare two ways to combine just two listeners: Listener A has `0` quick skips in `1` start (`0%`), and Listener B has `2` quick skips in `4` starts (`50%`).

| Method | Calculation | Result | What it weights equally |
|---|---|---|---|
| Average of listener rates | `(0% + 50%) / 2` | `25%` | Each listener (1 start counts as much as 4) |
| Pooled across episodes | `(0 + 2) / (1 + 4) = 2 / 5` | `40%` | Each started episode |

To keep every started episode weighted equally, compute the **quick-skip rate** as total quick skips divided by total episodes started (`sum(quick_skips) / sum(starts)`).

=== step === quiz
## Predict the Quick-Skip Rate

Practice that pooled formula on a small 4-listener R snippet: what does it print?

::predict {"correct":2, "gate":true, "code":"aq_skips <- c(1, 2, 1, 2)\naq_starts <- c(5, 5, 5, 5)\nsum(aq_skips) / sum(aq_starts)", "ok":"Right! Total quick skips is 6 and total starts is 20, so 6 / 20 = 0.30 (30%).", "no":"Add all skips first and divide by all starts added together."}
- 0.15
- 0.30
- 1.50
::hint `sum(aq_skips)` adds up to `6`, and `sum(aq_starts)` adds up to `20`.
::hint Divide `6` by `20` to get a proportion between `0` and `1`.

=== step === concept
## Part 3: Choose the Comparison Baseline

Hold that quick-skip formula for a moment. Before running the full 20-listener check, lock down the last two framing pieces: the baseline and the decision rule. First, is **42.0** the right comparison baseline for Soundtrail's **+5.0** minute lift?

The week before launch was a quiet news week, so eligible Soundtrail listeners averaged **36.0** minutes. During launch week, a blockbuster true-crime finale dropped on Tuesday and lifted listening for everyone.

<img src="www/lesson-diagrams/Framing-an-Ambiguous-Product-Question/baseline-comparison.svg" alt="Bar chart comparing average weekly listening minutes: last week 36.0 minutes, same-week control 42.0 minutes, and Auto-Queue 47.0 minutes. The jump from 36.0 to 42.0 is marked +6.0 min Tuesday show finale, and the jump from 42.0 to 47.0 is marked +5.0 min feature lift." class="lesson-diagram">

The **comparison baseline** is the reference group or time period that separates your feature from outside events. Comparing Auto-Queue (**47.0**) directly to the quiet week before launch (**36.0**) claims **+11.0** minutes (+30.6%). The **same-week control group** (**42.0**) reveals that **+6.0** minutes came from Tuesday's show finale, leaving **+5.0** minutes as the real feature lift.

=== step === quiz
## Estimate the Honest Lift

Now try a fresh set of numbers: suppose last month averaged **28** minutes per listener, a same-week control group averaged **35** minutes, and the new feature group averaged **39** minutes.

::slider-guess {"gate":true, "min":0, "max":15, "step":1, "start":8, "answer":4, "tol":0.5, "label":"Feature lift over the honest baseline", "unit":" min", "ok":"Nice work! Comparing the feature group (39) to the same-week control (35) isolates a +4 min lift, stripping out the +7 min calendar shift.", "no":"Subtract the same-week control group from the new feature group, not last month."}
::hint Last month (28 min) mixes in seasonal or calendar changes that hit everyone.
::hint Compute `39 - 35`.

=== step === concept
## Part 4: Write the Decision Rule First

With minutes up **+5.0** and quick skips jumping from **10%** to **28%** (**+18 percentage points**, from Monday's summary), human bias kicks in. It becomes tempting to say *"People listened longer, maybe skips do not matter!"* and ship anyway.

A **decision rule** prevents that goalpost move. You write down the exact ship-or-hold cutoffs **before** looking at the launch results. Soundtrail agrees to this rule before opening launch week's numbers (using `min_lift` and `skip_diff`, the R variable names you will compute next):

- **Primary goal:** Auto-Queue must add at least **+4.0 minutes** per listener over the same-week control (`min_lift >= 4`).
- **Guardrail limit:** Quick-skip rate may rise by at most **+5 percentage points (pp)** over the same-week control (`skip_diff <= 0.05`). One percentage point is `+0.01` added directly to a rate, so `+5 pp` means `+0.05` (such as `10%` rising to `15%`), not a relative percent increase.
- **Action:** Output `"SHIP"` only if **both** checks pass; otherwise output `"HOLD"`.

Here we check the observed differences directly against the agreed cutoffs; checking whether a gap could be random chance is taught in a later course on A/B testing.

=== step === quiz
## Match Each Piece to Its Role

Connect each item from Soundtrail's framing note to the component it represents.

::match {"gate":true, "prompt":"Match each Soundtrail detail to its framing component.","pairs":[["Version 4.2 listeners","Population"],["Average minutes listened","Primary metric"],["Quick-skip rate at most +5 pp","Guardrail"],["Same-week control group","Comparison baseline"]],"ok":"Clean sweep! Those four pieces lock in who counts, what success means, what cannot break, and what you compare against.", "no":"Check whether each item names who is measured, the main goal, the safety limit, or the reference group."}
::hint The **guardrail** sets the limit on an unwanted side effect.
::hint The **population** defines which listeners belong in the data before launch.

=== step === concept
## Applying the Decision Rule in R

Now use `quick_skips` and the pre-agreed rule on the same 20-listener `launch` table. Notice how `&&` checks that **both** conditions are `TRUE` before returning `"SHIP"`.

```r
# Compute primary lift, guardrail jump, and apply the rule
launch <- data.frame(
  group = rep(c("control", "autoqueue"), each = 10),
  starts = c(2,3,2,4,3,3,4,2,3,4, 4,5,6,4,5,5,6,4,6,5),
  minutes = c(34,42,30,52,46,38,50,36,44,48, 40,48,52,44,46,50,54,42,49,45),
  quick_skips = c(0,0,1,0,0,1,0,0,1,0, 1,1,2,1,2,1,2,1,2,1)
)
ctrl <- launch[launch$group == "control", ]
aq   <- launch[launch$group == "autoqueue", ]

min_lift  <- mean(aq$minutes) - mean(ctrl$minutes)
skip_ctrl <- sum(ctrl$quick_skips) / sum(ctrl$starts)
skip_aq   <- sum(aq$quick_skips) / sum(aq$starts)
skip_diff <- skip_aq - skip_ctrl
decision  <- if (min_lift >= 4 && skip_diff <= 0.05) "SHIP" else "HOLD"

c(min_lift = min_lift, skip_ctrl = skip_ctrl, skip_aq = skip_aq, skip_diff = skip_diff)
#>  min_lift skip_ctrl   skip_aq skip_diff
#>      5.00      0.10      0.28      0.18

decision
#> [1] "HOLD"
```

Here `min_lift` is `5.00` (passing `>= 4`), `skip_ctrl` is `0.10` (10%), and `skip_aq` is `0.28` (28%), so `skip_diff` is `0.18` (+18 percentage points). Because `0.18` fails `<= 0.05`, the second condition is `FALSE` and the rule automatically returns `"HOLD"`.

=== step === concept
## Reading All Three Numbers Side by Side

Putting the decoy, primary metric, and guardrail together shows why framing turns a noisy argument into a clear call.

<img src="www/lesson-diagrams/Framing-an-Ambiguous-Product-Question/metric-decision-panel.svg" alt="Three side-by-side metric cards for Auto-Queue v1: episodes started rose from 3.0 to 5.0 (ignored decoy), minutes listened rose from 42.0 to 47.0 (+5.0 min, pass), and quick-skip rate rose from 10% to 28% (+18 percentage points, fail). Overall verdict: HOLD." class="lesson-diagram">

Even though Auto-Queue v1 raised **episodes started** (+67%) and **minutes listened** (+5.0 min), the guardrail failed badly. The honest move is to pause the rollout, improve recommendation quality, and re-test instead of shipping an annoying feature.

=== step === tryit
## Try It: Measure Auto-Queue v2

After holding v1, Soundtrail changed Auto-Queue to pick only from shows the listener already follows. Here is a clean 10-listener test (`ctrl_v2` and `aq_v2`, both on version 4.2).

Replace the two `____` blanks to compute `min_lift` (average minutes in `aq_v2` minus `ctrl_v2`) and `skip_diff` (quick-skip rate in `aq_v2` minus `ctrl_v2`), then click **Check**.

```r
# Auto-Queue v2 launch sample (5 eligible listeners per group)
ctrl_v2 <- data.frame(
  starts = c(3, 4, 5, 4, 4),
  minutes = c(40, 44, 36, 48, 42),
  quick_skips = c(0, 1, 0, 0, 1)
)
aq_v2 <- data.frame(
  starts = c(4, 5, 4, 6, 6),
  minutes = c(46, 48, 44, 52, 50),
  quick_skips = c(1, 0, 1, 0, 1)
)

min_lift  <- ____
skip_diff <- ____

min_lift
skip_diff
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*\\bmin_lift\\b)(?=[\\s\\S]*\\bskip_diff\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*min_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*aq_v2(?:\\$minutes|\\x5B\\x5B\\s*[\"']minutes[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']minutes[\"']\\s*\\x5D)\\s*[)]\\s*-\\s*(?:base::)?mean\\s*[(]\\s*ctrl_v2(?:\\$minutes|\\x5B\\x5B\\s*[\"']minutes[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']minutes[\"']\\s*\\x5D)\\s*[)]|[(]\\s*(?:base::)?mean\\s*[(]\\s*aq_v2(?:\\$minutes|\\x5B\\x5B\\s*[\"']minutes[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']minutes[\"']\\s*\\x5D)\\s*[)]\\s*-\\s*(?:base::)?mean\\s*[(]\\s*ctrl_v2(?:\\$minutes|\\x5B\\x5B\\s*[\"']minutes[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']minutes[\"']\\s*\\x5D)\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_diff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*){0,2}(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)](?:\\s*[)]){0,2}\\s*-\\s*(?:[(]\\s*){0,2}(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)](?:\\s*[)]){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_diff[ \\t]*(?:<-|=)[ \\t]*(?:[^()#;\\n\\-/]|[-/](?:[ \\t]*\\n[ \\t]*)?|[(](?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)])*[)])*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_aq[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)]|[(]\\s*(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*aq_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_ctrl[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)]|[(]\\s*(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$quick_skips|\\x5B\\x5B\\s*[\"']quick_skips[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']quick_skips[\"']\\s*\\x5D)\\s*[)]\\s*/\\s*(?:base::)?sum\\s*[(]\\s*ctrl_v2(?:\\$starts|\\x5B\\x5B\\s*[\"']starts[\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\"']starts[\"']\\s*\\x5D)\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_diff[ \\t]*(?:<-|=)[ \\t]*(?:skip_aq\\s*-\\s*skip_ctrl|[(]\\s*skip_aq\\s*-\\s*skip_ctrl\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?![\\s\\S]*(?:^|\\n)(?=[^\\n]*(?:min_lift|skip_diff|skip_aq|skip_ctrl))(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*(min_lift|skip_diff|skip_aq|skip_ctrl)[ \\t]*(?:<<?-|=)(?![=])(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*|[\\s\\S]*\\n(?=[^\\n]*\\1)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*)[ \\t]*\\1[ \\t]*(?:<<?-|=)(?![=]))(?:(?![\\s\\S]*\\b(?:skip_aq|skip_ctrl)\\b)|(?![\\s\\S]*(?:^|\\n)(?=[^\\n]*skip_diff)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_diff[ \\t]*(?:<<?-|=)(?![=])(?:[ \\t]*\\n)?[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*\\b(skip_aq|skip_ctrl)\\b(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*|[\\s\\S]*\\n(?=[^\\n]*\\2)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*)[ \\t]*\\2[ \\t]*(?:<<?-|=)(?![=])))[\\s\\S]*$","gate":true,"ok":"Great job! In v2, minutes gained +6.0 and quick skips only moved +0.02 (+2 pp), clearing both rules.","no":"Use mean() on minutes for min_lift, and divide sum(quick_skips) by sum(starts) for each group before subtracting."}
::hint Subtract `mean(ctrl_v2$minutes)` from `mean(aq_v2$minutes)` to get `min_lift`.
::hint Remember to divide `sum(quick_skips)` by `sum(starts)` separately for `aq_v2` and `ctrl_v2` before subtracting.
::solution
```r
# Auto-Queue v2 launch sample (5 eligible listeners per group)
ctrl_v2 <- data.frame(
  starts = c(3, 4, 5, 4, 4),
  minutes = c(40, 44, 36, 48, 42),
  quick_skips = c(0, 1, 0, 0, 1)
)
aq_v2 <- data.frame(
  starts = c(4, 5, 4, 6, 6),
  minutes = c(46, 48, 44, 52, 50),
  quick_skips = c(1, 0, 1, 0, 1)
)

min_lift  <- mean(aq_v2$minutes) - mean(ctrl_v2$minutes)
skip_diff <- sum(aq_v2$quick_skips) / sum(aq_v2$starts) -
  sum(ctrl_v2$quick_skips) / sum(ctrl_v2$starts)

min_lift
skip_diff
```

=== step === concept
## Comparing v1 and v2 Against the Same Rule

Keeping the same four-part frame lets the team compare both versions fairly, with no shifting goalposts:

| Version | Starts (decoy) | Minutes lift (at least +4.0) | Quick-skip change (at most +5 pp) | Verdict |
|---|---|---|---|---|
| Auto-Queue v1 | 3.0 to 5.0 (+2.0) | +5.0 min (pass) | +18 pp (fail) | **HOLD** |
| Auto-Queue v2 | 4.0 to 5.0 (+1.0) | +6.0 min (pass) | +2 pp (pass) | **SHIP** |

Both versions raised starts and minutes, yet only v2 respected the guardrail. Once a framed launch passes this check, a later course shows how to test whether a gain like **+6.0 minutes** is a durable effect or random luck.

=== step === tryit
## Try It: Code the Decision Rule

A regional test (**Auto-Queue v3**) produced a strong primary lift (`min_lift <- 7.0`) alongside a failing guardrail (`skip_diff <- 0.08`, or +8 percentage points).

Fill in the single `____` condition so `decision` returns `"SHIP"` only when Soundtrail's rule passes both checks (`min_lift` at least `4` **and** `skip_diff` at most `0.05`), then click **Check**.

```r
# Auto-Queue v3 regional check (strong primary lift, failing guardrail)
min_lift  <- 7.0
skip_diff <- 0.08

decision <- if (____) "SHIP" else "HOLD"
decision
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*\\bdecision\\b)(?=[\\s\\S]*\\bmin_lift\\b)(?=[\\s\\S]*\\bskip_diff\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*min_lift[ \\t]*(?:<-|=)[ \\t]*7(?:\\.0+)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*skip_diff[ \\t]*(?:<-|=)[ \\t]*0?\\.080*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*decision[ \\t]*(?:<-|=)[ \\t]*(?:if\\s*[(]\\s*(?:(?:(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])|(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)]))|[(]\\s*(?:(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])|(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)]))\\s*[)])\\s*[)]\\s*[\"']SHIP[\"']\\s*else\\s*[\"']HOLD[\"']|[(]\\s*if\\s*[(]\\s*(?:(?:(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])|(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)]))|[(]\\s*(?:(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])|(?:(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)|[(]\\s*(?:skip_diff\\s*<=\\s*0?\\.050*|0?\\.050*\\s*>=\\s*skip_diff)\\s*[)])\\s*(?:&&|&)\\s*(?:(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)|[(]\\s*(?:min_lift\\s*>=\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<=\\s*min_lift)\\s*[)]))\\s*[)])\\s*[)]\\s*[\"']SHIP[\"']\\s*else\\s*[\"']HOLD[\"']\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?=[^\\n]*(?:decision|min_lift|skip_diff))(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*[ \\t]*(decision|min_lift|skip_diff)[ \\t]*(?:<<?-|=)(?![=])(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*|[\\s\\S]*\\n(?=[^\\n]*\\1)(?:[^#\"';\\n]*(?:(?:\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|'[^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*')[^#\"';\\n]*)*;)*)[ \\t]*\\1[ \\t]*(?:<<?-|=)(?![=]))[\\s\\S]*$","gate":true,"ok":"Correct! Because 0.08 exceeds 0.05, the guardrail fails and the rule returns HOLD despite the +7.0 minute lift.","no":"Check that both cutoffs test at least 4 and at most 0.05, joined with && (and leave min_lift and skip_diff unchanged)."}
::hint Use `&&` so **both** the primary cutoff and the guardrail cutoff must be `TRUE`.
::hint Combine `min_lift >= 4` and `skip_diff <= 0.05` using `&&`.
::solution
```r
# Auto-Queue v3 regional check (strong primary lift, failing guardrail)
min_lift  <- 7.0
skip_diff <- 0.08

decision <- if (min_lift >= 4 && skip_diff <= 0.05) "SHIP" else "HOLD"
decision
```

=== step === widget
## Your Four-Part Framing Blueprint

Use this checklist whenever someone drops an open-ended question like *"Is the new feature working?"* in your chat. Work through all four boxes from top to bottom before writing a single query.

::widget process-flow {"steps":[{"title":"Population","sub":"who can actually receive the feature"},{"title":"Primary + guardrail","sub":"one goal metric and one safety metric"},{"title":"Comparison baseline","sub":"same-week control, not a quiet past week"},{"title":"Decision rule","sub":"ship/hold cutoff agreed before querying"}]}

=== step === quiz
## Put the Framing Workflow in Order

Arrange the five steps in the blueprint order from the previous slide, ending with running the analysis in R.

::reorder {"gate":true, "prompt":"Drag or order these steps in the blueprint order from the previous slide, from first (1) to last (5).","ok":"Exactly right! Locking in the population, metrics, baseline, and rule before querying keeps the answer honest.", "no":"Start by defining who counts, then metrics and baseline, then the decision rule, and run the R query last."}
- Define the eligible population using pre-launch facts
- Pick one primary metric and one guardrail metric
- Choose a same-week comparison baseline
- Write the ship-or-hold decision rule before querying
- Run the R query and apply the decision rule
::hint You should not run the R query until every part of the decision is written down.
::hint Before choosing a cutoff rule, you need to know who counts, which metrics you measure, and what you compare against.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments companion site](https://experimentguide.com/). Cambridge University Press.
- Microsoft Research Experimentation Platform. [Patterns of Trustworthy Experimentation: Articles Hub](https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/).
- R Core Team. [An Introduction to R](https://cran.r-project.org/doc/manuals/r-release/R-intro.html). CRAN official documentation.
- R Core Team. [Arithmetic Mean in Base R](https://stat.ethz.ch/R-manual/R-devel/library/base/html/mean.html). ETH Zurich R manual.

=== step === complete
## Framing Complete

You turned a vague *"Is Auto-Queue working?"* question into four concrete decisions: eligible **population**, **primary metric plus guardrail**, **comparison baseline**, and a pre-agreed **decision rule**. You also computed competing launch metrics in R and stopped a rollout when the primary metric rose while the guardrail failed.

Next in Product Sense and Metric Diagnosis, you will trace why a metric suddenly drops and separate tracking bugs from real user behavior changes.
