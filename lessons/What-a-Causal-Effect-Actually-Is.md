---
title: "Causal Inference from Data Lesson 1: Potential Outcomes and Causal Effects"
description: "Define individual treatment effects, ATE, and ATT using potential outcomes, decompose a naive comparison into ATT plus selection bias, and verify by simulation that randomization eliminates selection bias on average."
catalog_blurb: "Separate real treatment effects from selection bias using potential outcomes and randomization."
post_type: "LESSON"
curriculum_id: "4.130.1"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: 1
course_total: 8
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: ""
course_next: "Drawing-the-Assumptions-You-Cannot-Test"
lesson_access: "free"
target_minutes: "12"
webr: true
mathjax: false
---

=== step === cover
## Potential Outcomes and Causal Effects

<img src="www/lesson-scenes/What-a-Causal-Effect-Actually-Is.webp" alt="A single bicycle wheel split down the middle: solid emerald rim with a kraft voucher tag on the left, dashed hollow outline on the right, showing one observed outcome beside its unseen twin" class="lesson-scene-img">

Harbor Wheel bike shop offered a free spring tune-up voucher that costs the shop $18 per rider. By August, riders who used the voucher had spent **$97** on average for summer accessories, while riders who did not had spent **$35** on average - a gap of **+$62**.

The manager wants to mail vouchers to every rider next spring, assuming each voucher brings in $62. But look at who claimed the voucher first: mostly regular cyclists who already planned to buy helmets, lights, and locks anyway.

How much of that $62 gap did the voucher actually cause, and how much would have happened even without it?

=== step === concept
## Two Futures for Every Rider

Forget the full shop log for a moment and picture just one rider: Maya. Imagine we could watch Maya in two parallel summers that differ only in whether she receives the tune-up voucher (`D = 1`) or does not (`D = 0`).

| Rider | Voucher (`D`) | Summer spend |
|---|---|---|
| Maya | `1` (gets voucher) | `$104` |
| Maya | `0` (no voucher) | `$90` |

Those two numbers are Maya's **potential outcomes**: `Y(1) = $104` if she gets the voucher, and `Y(0) = $90` if she does not. Subtracting them gives her **individual treatment effect**:

`Y(1) - Y(0) = $104 - $90 = +$14`

For Maya, the voucher causes $14 of extra spending. Notice the catch: if Maya actually receives the voucher, we see `$104`, and `$90` becomes a **counterfactual** (the outcome that would have happened under the other choice, which we never get to observe).

=== step === quiz
## Quick Check: One Rider

Suppose a casual rider named Omar has potential outcomes `Y(1) = $34` (with the voucher) and `Y(0) = $30` (without the voucher).

What is Omar's individual treatment effect?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Omar's individual treatment effect is Y(1) - Y(0) = $34 - $30 = +$4.", "no":"Subtract the untreated outcome Y(0) from the treated outcome Y(1), rather than keeping one value, flipping the sign, or adding them."}
- `$34`
- `+$4`
- `-$4`
- `$64`
::hint Use the formula Y(1) - Y(0) with Y(1) = 34 and Y(0) = 30.
::hint A positive effect means the rider spends more with the voucher than without it.

=== step === concept
## The Complete Table vs What We Actually See

Now add three more riders alongside Maya so we have four riders in total: two regular riders (Maya and Ben) who took the voucher (`D = 1`), and two casual riders (Priya and Omar) who did not (`D = 0`).

<img src="www/lesson-diagrams/What-a-Causal-Effect-Actually-Is/missing-counterfactuals.svg" alt="Side-by-side tables for four bike-shop riders comparing the complete table with both potential outcomes filled in against the observed shop log where half the cells are dashed question marks" class="lesson-diagram">

On the left is the complete table we wish we had: every rider shows both `Y(1)` and `Y(0)`, so we can subtract across each row. On the right is the real shop log, where every rider is missing one outcome (`?`), leaving every single individual effect blank.

That missing-data trap has a name: the **Fundamental Problem of Causal Inference**. No rider can both receive and not receive the same treatment in the same moment, so at most one potential outcome is ever observed per row.

=== step === quiz
## Fill in the Core Terms

Use the two terms that match the missing half of the shop log.

::fill-blank {"gate":true, "prompt":"For any rider, the potential outcome we never get to observe is called the ___, and missing one outcome per row creates the ___ of Causal Inference.", "blanks":["counterfactual","Fundamental Problem"], "bank":["counterfactual","Fundamental Problem","observed mean","selection rule"], "ok":"Spot on! Each missing outcome is a counterfactual, and never seeing both outcomes for the same unit is the Fundamental Problem of Causal Inference.", "no":"The first blank names the unseen alternative outcome, and the second blank names the core impossibility that leaves half the table blank."}
::hint Think of the word that literally means contrary to what actually happened.
::hint One row can only live in one branch: D = 1 or D = 0.

=== step === concept
## Three Summaries: ATE, ATT, and the Naive Gap

Since individual effects are hidden in real data, analysts compare group averages. Keep all four riders in view for a moment so we can compute three different summaries by hand:

| Rider | Voucher (`D`) | `Y(1)` | `Y(0)` | Effect (`Y(1) - Y(0)`) |
|---|---|---|---|---|
| Maya | `1` | `$104` | `$90` | `+$14` |
| Ben | `1` | `$90` | `$80` | `+$10` |
| Priya | `0` | `$52` | `$40` | `+$12` |
| Omar | `0` | `$34` | `$30` | `+$4` |

- **ATE** (Average Treatment Effect): the average of `Y(1) - Y(0)` across all four riders, `(14 + 10 + 12 + 4) / 4 = +$10`.
- **ATT** (Average Treatment Effect on the Treated): the average of `Y(1) - Y(0)` only for the riders who got the voucher, Maya and Ben, `(14 + 10) / 2 = +$12`.
- **Naive observed gap**: average recorded spend for treated riders, `(104 + 90) / 2 = $97`, minus average recorded spend for untreated riders, `(40 + 30) / 2 = $35`, giving `$97 - $35 = +$62`.

=== step === concept
## Computing ATE, ATT, and Naive in R

Put those same four riders into a `data.frame()` (a table whose columns we access with `$`) and compute all three summaries in base R. Here `ifelse(riders$d == 1, riders$y1, riders$y0)` chooses `y1` when `d == 1`, and otherwise chooses `y0`, leaving each rider with the one outcome they actually lived.

```r
# Compute ATE, ATT, and the naive observed gap for four riders
riders <- data.frame(
  name = c("Maya", "Ben", "Priya", "Omar"),
  d = c(1, 1, 0, 0),
  y1 = c(104, 90, 52, 34),
  y0 = c(90, 80, 40, 30)
)
riders$y_obs <- ifelse(riders$d == 1, riders$y1, riders$y0)
ate <- mean(riders$y1 - riders$y0)
att <- mean(riders$y1[riders$d == 1] - riders$y0[riders$d == 1])
naive <- mean(riders$y_obs[riders$d == 1]) - mean(riders$y_obs[riders$d == 0])
c(ATE = ate, ATT = att, Naive = naive)
#>   ATE   ATT Naive 
#>    10    12    62 
```

- `ATE = 10`: averaged across all four riders, the voucher adds `$10` per rider, falling `$8` short of the `$18` tune-up cost.
- `ATT = 12`: even among the two regulars who claimed the voucher, the real lift is only `$12`, still `$6` below the `$18` cost.
- `Naive = 62`: comparing observed averages makes the voucher look like a slam dunk, even though most of that `$62` gap is not caused by the voucher.

=== step === quiz
## Match Each Summary to Its Meaning

Pair each quantity with the group of riders it actually averages over.

::match {"gate":true, "prompt":"Match each term on the left to its exact definition on the right.", "pairs":[["ATE","Average effect Y(1) - Y(0) across every rider"],["ATT","Average effect Y(1) - Y(0) only for riders with D = 1"],["Naive gap","Observed mean for D = 1 minus observed mean for D = 0"]], "ok":"Clean match! Keep these three distinct: only ATE covers everyone, ATT covers the treated group, and the naive gap mixes treatment with group differences.", "no":"Look at which rows enter each average: all riders, only treated riders, or observed spend comparing the two groups."}
::hint The second T in ATT stands for Treated.
::hint Only one of the three can be computed from the real shop log without counterfactuals.

=== step === concept
## Splitting the Naive Gap Into Two Pieces

Where did the extra `$50` come from between the true **ATT** (`$12`) and the naive gap (`$62`)? Remember three numbers from the four riders:

- Treated riders spent **$97** on average with the voucher (average `Y(1)` for `D = 1`).
- Those same treated riders would have spent **$85** on average *without* the voucher (average `Y(0)` for `D = 1`: `(90 + 80) / 2`).
- Untreated riders spent **$35** on average without the voucher (average `Y(0)` for `D = 0`: `(40 + 30) / 2`).

Subtract and add that hidden middle number `$85`:

`Naive gap = 97 - 35 = (97 - 85) + (85 - 35) = 12 + 50 = 62`

<img src="www/lesson-diagrams/What-a-Causal-Effect-Actually-Is/naive-decomposition.svg" alt="Waterfall chart showing the $35 control mean rising by +$50 selection bias to the unseen $85 treated baseline, then rising by +$12 ATT to the $97 treated mean, spanning a +$62 naive gap" class="lesson-diagram">

In that split, `$97 - $85 = +$12` is the **ATT**, and `$85 - $35 = +$50` is **selection bias**: how much more the treated riders would have spent anyway, before the voucher ever existed. In every group comparison, the naive gap equals **ATT + selection bias**.

=== step === quiz
## Quick Estimate: Find the Selection Bias

Try a fresh set of group averages at a different bike shop:

- Treated riders actually spent **$80** on average.
- Untreated riders actually spent **$50** on average.
- If they had never received the voucher, the treated riders would still have spent **$74** on average.

Slide to the **selection bias** in dollars.

::slider-guess {"gate":true, "min":0, "max":40, "step":1, "start":10, "answer":24, "tol":1, "label":"Selection bias (dollars)", "unit":"", "ok":"Exactly right! Selection bias compares both groups without treatment: $74 - $50 = $24. The remaining $6 ($80 - $74) is the ATT, and $6 + $24 = $30 matches the naive gap.", "no":"Compare what treated riders would have spent without treatment ($74) to what untreated riders spent without treatment ($50)."}
::hint Do not use $80 to compute selection bias; $80 includes the voucher effect.
::hint Subtract the untreated mean ($50) from the treated group's unseen baseline ($74).

=== step === tryit
## Verify the Decomposition in R

Complete the two blank lines below for the `shop` table using logical subsetting (`shop$d == 1` and `shop$d == 0`).

1. Compute `att`: the average of `y1 - y0` among treated riders (`shop$d == 1`).
2. Compute `sel_bias`: the average `y0` among treated riders minus the average `y0` among untreated riders.

When you run the code, `att + sel_bias` should print `62`, matching the naive gap.

```r
# Compute ATT and selection bias for the four riders
shop <- data.frame(
  name = c("Maya", "Ben", "Priya", "Omar"),
  d = c(1, 1, 0, 0),
  y1 = c(104, 90, 52, 34),
  y0 = c(90, 80, 40, 30)
)
att <- ____
sel_bias <- ____
att + sel_bias
```

::check {"regex": "^(?=[\\s\\S]*\\batt\\b)(?=[\\s\\S]*\\bsel_bias\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:^|\\n)[^#\\n]*(?:(?:^|[^A-Za-z0-9._#])(?:att|sel_bias)[ \\t]*<<-|->>?[ \\t]*(?:att|sel_bias)(?![A-Za-z0-9._]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(att|sel_bias)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*(?=\\n)[\\s\\S]*?\\n(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*-[ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|mean[ \\t]*[(][ \\t]*[(][ \\t]*shop\\$y1[ \\t]*-[ \\t]*shop\\$y0[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|with[ \\t]*[(][ \\t]*shop[ \\t]*,[ \\t]*(?:mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*-[ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|mean[ \\t]*[(][ \\t]*[(][ \\t]*y1[ \\t]*-[ \\t]*y0[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)])|[(][ \\t]*(?:(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*-[ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y1\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y1\\\"|\\x27y1\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|mean[ \\t]*[(][ \\t]*[(][ \\t]*shop\\$y1[ \\t]*-[ \\t]*shop\\$y0[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|with[ \\t]*[(][ \\t]*shop[ \\t]*,[ \\t]*(?:mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*-[ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y1\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|mean[ \\t]*[(][ \\t]*[(][ \\t]*y1[ \\t]*-[ \\t]*y0[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sel_bias[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|with[ \\t]*[(][ \\t]*shop[ \\t]*,[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)])|[(][ \\t]*(?:(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*shop(?:\\$y0\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*\\x5D|\\x5B[ \\t]*(?:shop\\$d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*shop\\$d)[ \\t]*,[ \\t]*(?:\\\"y0\\\"|\\x27y0\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])|with[ \\t]*[(][ \\t]*shop[ \\t]*,[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*1L?|!=[ \\t]*0L?)|(?:1L?[ \\t]*==|0L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*-[ \\t]*(?:mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*mean[ \\t]*[(][ \\t]*y0\\x5B[ \\t]*(?:d[ \\t]*(?:==[ \\t]*0L?|!=[ \\t]*1L?)|(?:0L?[ \\t]*==|1L?[ \\t]*!=)[ \\t]*d)[ \\t]*\\x5D[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*(?:att[ \\t]*\\+[ \\t]*sel_bias|sel_bias[ \\t]*\\+[ \\t]*att)[ \\t]*[)]|[(][ \\t]*(?:att[ \\t]*\\+[ \\t]*sel_bias|sel_bias[ \\t]*\\+[ \\t]*att)[ \\t]*[)]|(?:att[ \\t]*\\+[ \\t]*sel_bias|sel_bias[ \\t]*\\+[ \\t]*att))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Verified! att is 12, sel_bias is 50, and att + sel_bias equals 62.", "no": "Use mean() with shop$d == 1 for att (comparing shop$y1 minus shop$y0), subtract mean(shop$y0[shop$d == 0]) from mean(shop$y0[shop$d == 1]) for sel_bias, and keep att + sel_bias at the end."}
::hint Subset each column using square brackets and `shop$d == 1` or `shop$d == 0`.
::hint Remember to take a separate `mean()` of each group in `sel_bias`, rather than subtracting inside one `mean()`.
::solution
```r
# Compute ATT and selection bias for the four riders
shop <- data.frame(
  name = c("Maya", "Ben", "Priya", "Omar"),
  d = c(1, 1, 0, 0),
  y1 = c(104, 90, 52, 34),
  y0 = c(90, 80, 40, 30)
)
att <- mean(shop$y1[shop$d == 1] - shop$y0[shop$d == 1])
sel_bias <- mean(shop$y0[shop$d == 1]) - mean(shop$y0[shop$d == 0])
att + sel_bias
```

=== step === concept
## Designing the 400-Rider Simulated Season

Four riders show where selection bias hides, but not how to eliminate it. Next, simulate a 400-rider season where we know both outcomes, so we can test self-selection against random assignment.

| Rider type | Count | Baseline `Y(0)` | Voucher lift (`tau`) |
|---|---|---|---|
| Regular (`is_reg = 1`) | `200` | `~$85 (sd $10)` | `+$12 (sd $3)` |
| Casual (`is_reg = 0`) | `200` | `~$35 (sd $10)` | `+$8 (sd $3)` |

Four small pieces build that full table:

- `set.seed(42)` locks the random draws so everyone gets the exact same 400 riders.
- `rep(c(1, 0), each = 200)` creates 200 ones followed by 200 zeros to label each rider type.
- `rnorm(400, mean, sd)` draws 400 bell-curved numbers around the given average and spread.
- `tau` holds each rider's individual voucher lift (`Y(1) - Y(0)`), which we add to `y0` to get `y1`.

=== step === concept
## Running the 400-Rider Population in Base R

Run the simulation below to generate both potential outcomes for all 400 riders and print all seven averages.

```r
# Simulate both potential outcomes for 400 riders
set.seed(42)
is_reg <- rep(c(1, 0), each = 200)
y0 <- round(ifelse(is_reg == 1, rnorm(400, 85, 10), rnorm(400, 35, 10)))
tau <- round(ifelse(is_reg == 1, rnorm(400, 12, 3), rnorm(400, 8, 3)))
y1 <- y0 + tau
true_ate <- mean(y1 - y0)
round(c(
  reg_y0 = mean(y0[is_reg == 1]), reg_y1 = mean(y1[is_reg == 1]),
  reg_lift = mean(tau[is_reg == 1]), cas_y0 = mean(y0[is_reg == 0]),
  cas_y1 = mean(y1[is_reg == 0]), cas_lift = mean(tau[is_reg == 0]),
  true_ATE = true_ate
), 2)
#>   reg_y0   reg_y1 reg_lift   cas_y0   cas_y1 cas_lift true_ATE 
#>    84.72    96.95    12.23    33.71    41.67     7.96    10.10 
```

Each `rnorm(400, ...)` call draws 400 values because `ifelse()` needs matching-length vectors: it keeps the 200 regular draws where `is_reg == 1` and 200 casual draws where `is_reg == 0`, discarding the unused half of each.

- **Regular riders (200):** average `$84.72` without the voucher (`reg_y0`) and `$96.95` with it (`reg_y1`), a `$12.23` lift (`reg_lift`).
- **Casual riders (200):** average `$33.71` without (`cas_y0`) and `$41.67` with (`cas_y1`), a `$7.96` lift (`cas_lift`).
- **Population benchmark:** `true_ATE = 10.10` sits right at the midpoint of `$12.23` and `$7.96`, known here only because we generated both `y0` and `y1` for every rider.

=== step === concept
## Why Self-Selection Breaks the Comparison

Now let those 400 riders choose for themselves: 80% of regulars claim the voucher, while only 20% of casual riders do. Below, `rbinom(400, 1, p)` flips one weighted coin per rider (`1` for voucher, `0` for none) with probability `p`.

```r
# Simulate 400 riders where regulars mostly claim the voucher
set.seed(42)
is_reg <- rep(c(1, 0), each = 200)
y0 <- round(ifelse(is_reg == 1, rnorm(400, 85, 10), rnorm(400, 35, 10)))
tau <- round(ifelse(is_reg == 1, rnorm(400, 12, 3), rnorm(400, 8, 3)))
y1 <- y0 + tau
d_self <- rbinom(400, 1, ifelse(is_reg == 1, 0.8, 0.2))
y_self <- ifelse(d_self == 1, y1, y0)
true_ate <- mean(y1 - y0)
att_self <- mean(y1[d_self == 1] - y0[d_self == 1])
bias_self <- mean(y0[d_self == 1]) - mean(y0[d_self == 0])
naive_self <- mean(y_self[d_self == 1]) - mean(y_self[d_self == 0])
round(c(true_ATE = true_ate, ATT = att_self, bias = bias_self, naive = naive_self), 2)
#> true_ATE      ATT     bias    naive 
#>    10.10    11.06    26.25    37.31 
```

- `true_ATE = 10.10`: the true average voucher lift across all 400 riders, still below the `$18` tune-up cost.
- `ATT = 11.06`: sits slightly above `10.10` because regular riders have a slightly larger lift and take vouchers at a much higher rate.
- `bias = 26.25`: selection bias injected because regulars already spend far more without the voucher.
- `naive = 37.31`: `ATT + bias` (`11.06 + 26.25`), making a money-losing promo look wildly profitable.

=== step === quiz
## Predict What a Random Shuffle Does

Now suppose Harbor Wheel stops letting riders opt in. Instead, the shop deals 200 vouchers at random to the 400 riders using `sample()`.

What should the selection bias `mean(y0[d_rand == 1]) - mean(y0[d_rand == 0])` be close to?

::predict {"correct":2, "gate":true, "code":"d_rand <- sample(rep(0:1, each = 200))\nmean(y0[d_rand == 1]) - mean(y0[d_rand == 0])", "ok":"Yes! Shuffling makes both groups draw from the same mix of riders, so their baseline Y(0) averages sit right near each other, leaving selection bias near $0.", "no":"Randomly dealing vouchers breaks the link between who rides regularly and who gets treated, so baseline Y(0) should no longer differ sharply between groups."}
- Around `+$26`, just like self-selection
- Near `$0`, give or take a small bit of random noise
- Around `+$10`, equal to the true ATE
::hint `y0` is fixed before the shuffle happens; `sample()` only decides who receives D = 1.
::hint If treated and control (untreated, D = 0) groups have the same mix of riders, what is the difference in their average baseline spending?

=== step === concept
## How Random Assignment Fixes Selection Bias

Run the exact same 400-rider population below, but replace self-selection with one fair random shuffle (`sample(rep(0:1, each = 200))`). Notice `mean(is_reg[d_rand == 1])` averages a vector of `1`s and `0`s (just like taking the `mean()` of `TRUE`/`FALSE` values gives the share of `TRUE`s), returning the share of voucher recipients who are regular riders.

```r
# Randomly deal 200 vouchers to the same 400 riders
set.seed(42)
is_reg <- rep(c(1, 0), each = 200)
y0 <- round(ifelse(is_reg == 1, rnorm(400, 85, 10), rnorm(400, 35, 10)))
tau <- round(ifelse(is_reg == 1, rnorm(400, 12, 3), rnorm(400, 8, 3)))
y1 <- y0 + tau
d_rand <- sample(rep(0:1, each = 200))
y_rand <- ifelse(d_rand == 1, y1, y0)
share_reg <- c(mean(is_reg[d_rand == 1]), mean(is_reg[d_rand == 0]))
att_rand <- mean(y1[d_rand == 1] - y0[d_rand == 1])
bias_rand <- mean(y0[d_rand == 1]) - mean(y0[d_rand == 0])
naive_rand <- mean(y_rand[d_rand == 1]) - mean(y_rand[d_rand == 0])
round(c(reg_treated = share_reg[1], reg_control = share_reg[2], ATT = att_rand, bias = bias_rand, naive = naive_rand), 2)
#> reg_treated reg_control         ATT        bias       naive 
#>        0.50        0.50       10.11        1.13       11.24 
```

Because fair random assignment gives both the voucher group and the control (untreated, `D = 0`) group the same mix of regular and casual riders as the whole population, **ATT** matches **ATE** on average (`10.11` here vs `10.10`). Selection bias collapses from `$26.25` to **$1.13**, so the naive gap lands at **$11.24**, clearly below the `$18` voucher cost.

One random draw still wobbles slightly: even with an exact 50% mix of regulars in both groups, individual riders within each tier vary enough to keep bias at `$1.13` rather than `$0.00`.

=== step === concept
## Repeating the Experiment 1,000 Times

To verify what randomization does **on average** (in expectation), repeat that random shuffle 1,000 times inside a `for` loop. Below, `numeric(1000)` pre-allocates 1,000 empty slots for the loop to fill, and `sd()` measures the typical spread of a single experiment's estimate around the mean.

```r
# Repeat random voucher assignment 1,000 times
set.seed(42)
is_reg <- rep(c(1, 0), each = 200)
y0 <- round(ifelse(is_reg == 1, rnorm(400, 85, 10), rnorm(400, 35, 10)))
tau <- round(ifelse(is_reg == 1, rnorm(400, 12, 3), rnorm(400, 8, 3)))
y1 <- y0 + tau
bias_vec <- numeric(1000)
gap_vec <- numeric(1000)
for (i in 1:1000) {
  d_i <- sample(rep(0:1, each = 200))
  y_i <- ifelse(d_i == 1, y1, y0)
  bias_vec[i] <- mean(y0[d_i == 1]) - mean(y0[d_i == 0])
  gap_vec[i] <- mean(y_i[d_i == 1]) - mean(y_i[d_i == 0])
}
round(c(true_ATE = mean(y1 - y0), mean_bias = mean(bias_vec), mean_gap = mean(gap_vec), sd_gap = sd(gap_vec)), 2)
#>  true_ATE mean_bias  mean_gap    sd_gap 
#>     10.10      0.15     10.25      2.87 
```

Across 1,000 randomizations, average selection bias drops to **$0.15** (small simulation noise from 1,000 repeats), and the average gap hits **$10.25** versus the true **ATE** of **$10.10**. Single draws still vary (`sd_gap = 2.87`), so **unbiased** means right on average, not exact on one trial.

=== step === quiz
## Check What Randomization Guarantees

Select every statement that is **true** when you randomly assign 200 of the 400 riders to receive a voucher.

::multi-select {"correct":[1,4], "gate":true, "ok":"Correct! Random assignment balances baseline types on average so the observed difference recovers the true ATE in expectation, even though each single draw still wobbles and half of each row remains hidden.", "no":"Remember two limits: a single random draw still has sampling noise, and randomization never reveals both Y(1) and Y(0) for the same rider."}
- Regular and casual riders end up in roughly equal shares in both groups.
- Every single random split guarantees selection bias is exactly `$0.00`.
- Randomizing lets you observe both `Y(1)` and `Y(0)` for every rider.
- Averaged across repeated random assignments, the observed difference recovers the true ATE.
::hint Look back at the `$1.13` bias from the single shuffle and the `sd_gap` of `2.87` across 1,000 repeats.
::hint Does shuffling a deck change the Fundamental Problem of Causal Inference?

=== step === concept
## Fixed Target Splits Across the 400 Riders

Self-selection (`80/20`) left large bias, and fair randomization (`50/50`) wiped it out on average.

To trace a clean trend from skewed (`90/10`) down to fair (`50/50`) without single-draw coin-flip wobble, we first work one split by hand and then chart **fixed target shares** built from our four subgroup averages.

Because there are 200 regular riders, 200 casual riders, and 200 vouchers in total, `90/10` puts 180 regulars and 20 casuals (90% regular) in the treated group and leaves the remaining 20 regulars and 180 casuals (10% regular) in the control group. The same mirror holds down to 100 regulars and 100 casuals in each group at `50/50`.

| Rider type | Mean `Y(0)` (untreated) | Mean `Y(1)` (treated) | Mean lift |
|---|---|---|---|
| Regular (`200`) | `$84.72` | `$96.95` | `+$12.23` |
| Casual (`200`) | `$33.71` | `$41.67` | `+$7.96` |

=== step === concept
## Worked Decomposition at the 90/10 Split

At `90/10`, the treated group has 200 riders (90% regular, 10% casual) and the control group has 200 riders (10% regular, 90% casual). Plug the four subgroup averages (`regular Y(0) = $84.72`, `casual Y(0) = $33.71`, `regular lift = $12.23`, `casual lift = $7.96`) into weighted averages for each group:

- **Treated baseline** `Y(0)`: `0.9 * 84.72 + 0.1 * 33.71 = $79.62`
- **Control baseline** `Y(0)`: `0.1 * 84.72 + 0.9 * 33.71 = $38.81`
- **Selection bias (90/10):** `$79.62 - $38.81 = $40.81`
- **ATT (90/10):** `0.9 * 12.23 + 0.1 * 7.96 = $11.80`
- **Observed gap (90/10):** `$11.80 + $40.81 = $52.61`

Applying the exact same arithmetic at `80/20` gives a fixed-share gap of **$41.98**, compared with **$37.31** from our earlier single `rbinom()` draw: single-draw randomness shifted that one sample below the fixed-share benchmark.

=== step === concept
## The General Selection-Bias Formula

Subtracting the two weighted baselines (`$79.62 - $38.81`) factors cleanly so you can read selection bias for any split at a glance:

- Group the regular (`$84.72`) and casual (`$33.71`) terms: `(0.9 - 0.1) * 84.72 + (0.1 - 0.9) * 33.71`
- Simplify the weights (`0.1 - 0.9 = -0.8`): `0.8 * 84.72 - 0.8 * 33.71`
- Factor out `0.8`: `0.8 * (84.72 - 33.71) = 0.8 * $51.01 = $40.81`

Here `$51.01` is the regular-minus-casual baseline gap (`$84.72 - $33.71`). In general, `selection bias = (treated regular share - control regular share) * $51.01`.

=== step === quiz
## Quick Check: What Happens to Bias at 50/50?

Using that exact weighted-average formula (`(treated regular share - control regular share) * $51.01`), what is the selection bias at a fair `50/50` split?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. At 50/50, both groups are 50% regular, so (0.5 - 0.5) times $51.01 = $0.00 and selection bias vanishes completely.", "no":"Plug 0.5 for both groups into (treated regular share - control regular share) times $51.01."}
- `$0.00`
- `$10.10`
- `$25.51`
::hint At a fair 50/50 split, treated riders are half regular (0.5) and control riders are half regular (0.5).
::hint Subtract the two regular shares before multiplying by the $51.01 baseline gap.

=== step === widget
## Watch Bias Vanish as Assignment Turns Fair

Switch between `bar` and `line` below, then press Run to render the labeled R chart with a dashed line at the true **ATE** of `$10.10`. Watch the expected gap as assignment moves from skewed (`90/10`: 90% of regulars treated, 10% of casuals) to fair (`50/50`).

::widget chart-plotter {"data":[{"x":"90/10","y":52.61},{"x":"80/20","y":41.98},{"x":"70/30","y":31.35},{"x":"60/40","y":20.72},{"x":"50/50","y":10.1}],"geoms":["bar","line"],"x":"split","y":"observed_gap","code":{"bar":"ggplot(bias_curve, aes(x = factor(split, levels = c(\"90/10\", \"80/20\", \"70/30\", \"60/40\", \"50/50\")), y = observed_gap)) + geom_col(fill = \"#1f7a55\") + geom_hline(yintercept = 10.1, linetype = \"dashed\") + labs(x = \"Voucher share (regular/casual)\", y = \"Observed gap ($)\")","line":"ggplot(bias_curve, aes(x = factor(split, levels = c(\"90/10\", \"80/20\", \"70/30\", \"60/40\", \"50/50\")), y = observed_gap, group = 1)) + geom_line(color = \"#1f7a55\", linewidth = 1.2) + geom_point(size = 3, color = \"#1f7a55\") + geom_hline(yintercept = 10.1, linetype = \"dashed\") + labs(x = \"Voucher share (regular/casual)\", y = \"Observed gap ($)\")"}}

Watch the observed gap fall in a straight line from `$52.61` at `90/10` down to the dashed `$10.10` true **ATE** line at `50/50`.

=== step === concept
## Why Each 10-Point Step Drops About $10.63

In the chart above, each 10-point step drops the expected gap by about `$10.63` (for example, `$52.61` at `90/10` minus `$41.98` at `80/20` equals `$10.63`).

Moving 10 points toward `50/50` lowers the regular share among treated riders by `0.10` (`0.9` to `0.8`) and raises the regular share among control riders by `0.10` (`0.1` to `0.2`). That shrinks the between-group regular-share gap by **0.20** (from `0.9 - 0.1 = 0.8` down to `0.8 - 0.2 = 0.6`), while shifting the treated group's regular share by **0.10**:

- **Selection bias:** drops by about **$10.20** per step (`0.20 * $51.01`, using the `$84.72 - $33.71` regular-minus-casual baseline gap), falling from `$40.81` down to `$0.00` at `50/50`.
- **ATT:** trims by about **$0.43** per step (`0.10 * ($12.23 - $7.96)`, using the regular-minus-casual lift gap), moving from `$11.80` down to `$10.10`.

Together, selection bias and **ATT** shrink the expected gap by about `$10.20 + $0.43 = $10.63` per 10-point step. Only at `50/50` (fair random assignment) does selection bias hit `$0.00`, landing the expected observed gap directly on the true **ATE** of `$10.10`.

=== step === quiz
## Order the Randomization Proof

Step back from the chart and put the four steps of our simulation check in order:

::reorder {"gate":true, "prompt":"Put the four steps of checking a randomized design in the exact order we ran them:", "ok":"Exact sequence! First define both potential outcomes, then record the true ATE benchmark before assigning treatment, then shuffle treatment and track bias, and finally repeat many times to compare the average gap to the true ATE.", "no":"You need both potential outcomes and the true ATE benchmark before assigning treatment, and repeated random draws before averaging the observed gaps."}
- Define both potential outcomes, `Y(1)` and `Y(0)`, for each rider.
- Compute the true `ATE` benchmark from both potential outcomes before comparing treatment assignments.
- Shuffle treatment assignment and record the observed gap and selection bias.
- Repeat the shuffle many times and compare the average observed gap to the true `ATE`.
::hint What must exist for every rider before any treatment can be assigned or evaluated?
::hint Checking average unbiasedness comes at the very end, once many simulated trials have been stored.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Scott Cunningham, [Causal Inference: The Mixtape - Potential Outcomes and Randomization](https://mixtape.scunning.com/03-potential_outcomes.html)
- Miguel A. Hernan and James M. Robins, [Causal Inference: What If](https://miguelhernan.org/whatifbook)
- Paul W. Holland (1986), [Statistics and Causal Inference, Journal of the American Statistical Association](https://doi.org/10.1080/01621459.1986.10478354)
- Nick Huntington-Klein, [The Effect: An Introduction to Research Design and Causality](https://www.theeffectbook.net/)

=== step === complete
## Complete

You can now define individual treatment effects (`Y(1) - Y(0)`), the **ATE**, and the **ATT**, and explain why the Fundamental Problem of Causal Inference leaves half of every potential-outcomes table missing.

You also decomposed a naive observed difference into **ATT + selection bias** in base R, saw why self-selection misled Harbor Wheel against its `$18` tune-up cost, and verified by repeated simulation that random assignment drives selection bias to zero on average so the observed difference recovers the true **ATE**.
