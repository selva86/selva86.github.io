---
title: "Heterogeneous Treatment Effects Lesson 1: Average and Conditional Treatment Effects"
description: "Learn how a flat headline Average Treatment Effect (ATE) can hide opposite or lopsided subgroup effects (CATE), verify ATE = sum(share * CATE) in R, and make smarter rollout decisions."
post_type: "LESSON"
catalog_blurb: "Separate headline ATE from subgroup CATEs using population shares."
curriculum_id: "3.70.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "1"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_prev: ""
course_next: "Subgroup-Analysis-and-Pre-Specification.html"
target_minutes: "11"
---

=== step === cover
## Average and Conditional Treatment Effects

<img src="www/lesson-scenes/Average-and-Conditional-Treatment-Effects.webp" alt="A level two-pan kitchen balance scale holding a tall amber stack of photo recipe cards on the left pan and a lower emerald stack of compact checklist recipe cards beside a small cast-iron skillet on the right pan" class="lesson-scene-img">

SkilletNote, a home-cooking app, tests a Compact Recipe View that trims each recipe into a tight checklist without step photos. The goal is simple: get more people to tap "Done cooking" instead of abandoning dinner halfway through.

When the experiment wraps up, the overall completion rate is **55%** in the control group and **55%** with the Compact View. The headline gap is **0 percentage points (pp)**.

Before the team scraps the feature as a dud, one analyst asks a sharper question: did nobody react, or did the redesign help one group of cooks while hurting another?

=== step === concept
## Zoom Into Eight Cooks First

Shrink the test down to 8 cooks so you can see every row at once: 4 new cooks and 4 regular cooks, split evenly between control (`0`) and Compact View (`1`), with `1` meaning the cook finished the recipe (and `0` meaning they did not finish).

| Cook | Segment | View (`treat`) | Finished (`done`) |
| --- | --- | --- | --- |
| 1 | new | 0 (Full) | 1 |
| 2 | new | 0 (Full) | 0 |
| 3 | new | 1 (Compact) | 0 |
| 4 | new | 1 (Compact) | 0 |
| 5 | regular | 0 (Full) | 1 |
| 6 | regular | 0 (Full) | 0 |
| 7 | regular | 1 (Compact) | 1 |
| 8 | regular | 1 (Compact) | 1 |

Across all 8 cooks, 2 of 4 finished in control (**50%**) and 2 of 4 finished in treatment (**50%**), so the overall gap is **0 pp**. Look inside each segment, though: new cooks fell from 50% to 0% (**-50 pp**), while regular cooks jumped from 50% to 100% (**+50 pp**).

That gives us two core names:
- **Average Treatment Effect (ATE):** the overall treatment minus control gap across everyone.
- **Conditional Average Treatment Effect (CATE):** the treatment minus control gap inside one specific group ("conditional" just means "filtered to that segment").

When a feature produces different CATEs across groups, the effect has **heterogeneity**.

=== step === quiz
## Check the Core Distinction

In the 8-cook table, both the control group and the Compact View group finish at 50% overall, yet new cooks lose 50 pp and regular cooks gain 50 pp. What does a **CATE** measure that the **ATE** does not?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A CATE conditions on one user segment, so opposite responses inside new and regular cooks stay visible instead of cancelling out.", "no":"Focus on the word conditional: it means calculating the treatment-minus-control difference inside a single user group."}
- The share of users assigned to treatment instead of control
- The treatment-minus-control difference inside one specific user segment
- The combined average completion rate across every user in the experiment
::hint Look back at how we calculated -50 pp for new cooks and +50 pp for regular cooks.

=== step === concept
## Now Scale Up to 2,000 Cooks

In the full SkilletNote test of 2,000 cooks (1,000 per arm, split evenly inside each segment), the exact same pattern shows up at real scale. Notice the mix is no longer 50/50: **25%** are new cooks and **75%** are regular cooks.

| Segment | Share | Cooks | Full (`treat = 0`) | Compact (`treat = 1`) | Effect (pp) |
| --- | --- | --- | --- | --- | --- |
| New cooks | 25% | 500 | 40% (100/250) | 28% (70/250) | **-12 pp** |
| Regular cooks | 75% | 1,500 | 60% (450/750) | 64% (480/750) | **+4 pp** |
| **Overall (ATE)** | **100%** | **2,000** | **55% (550/1,000)** | **55% (550/1,000)** | **0 pp** |

<img src="www/lesson-diagrams/Average-and-Conditional-Treatment-Effects/ate-vs-cate-cancel.svg" alt="Horizontal diverging bar chart showing SkilletNote overall ATE of 0 pp alongside new cooks at -12 pp (25% share) and regular cooks at +4 pp (75% share)" class="lesson-diagram">

New cooks lose **12 pp**, three times bigger in size than the **+4 pp** gain for regular cooks. Yet the overall headline ATE is still **0 pp**. Next, match these figures and inspect the four completion rates side by side before we connect them with population shares.

=== step === quiz
## Match Each Label to Its Number

Match every quantity from the 2,000-cook SkilletNote test to its exact value.

::match {"gate":true, "prompt":"Pair each term on the left with its matching value on the right.", "pairs":[["Headline ATE","0 pp overall (55% vs 55%)"],["CATE for new cooks","-12 pp (40% down to 28%)"],["CATE for regular cooks","+4 pp (60% up to 64%)"],["New-cook share","25% of users (500 of 2,000)"]], "ok":"Clean match. Keeping the headline ATE separate from each segment CATE and share stops opposite effects from blending together.", "no":"Check the summary table: new cooks are 500 of 2,000 (25%), dropped from 40% to 28%, and regular cooks rose from 60% to 64%."}
::hint Start with the overall 55% vs 55% row, then match each segment count and drop/gain.

=== step === widget
## Compare All Four Completion Rates

Switch between **bar** and **point** views below to compare the four segment-by-arm completion rates from the 2,000-cook test, then click **Run** to render the same chart in R.

::widget chart-plotter {"data":[{"x":"1 New Ctrl","y":40,"fill":"New"},{"x":"2 New Try","y":28,"fill":"New"},{"x":"3 Reg Ctrl","y":60,"fill":"Regular"},{"x":"4 Reg Try","y":64,"fill":"Regular"}],"geoms":["bar","point"],"x":"group","y":"completion_pct","code":{"bar":"ggplot(df, aes(x = factor(group), y = completion_pct, fill = segment)) +\n  geom_col(width = 0.65) +\n  labs(x = NULL, y = \"Completion rate (%)\", fill = \"Segment\")","point":"ggplot(df, aes(x = factor(group), y = completion_pct, color = segment)) +\n  geom_point(size = 4) +\n  ylim(0, 80) +\n  labs(x = NULL, y = \"Completion rate (%)\", color = \"Segment\")"}}

Look at the two pairs side by side: the Compact View bar drops sharply for new cooks (`40%` to `28%`) and nudges upward for regular cooks (`60%` to `64%`).

=== step === concept
## Compute ATE and CATEs in Base R

Now let us reproduce those same gaps in R using the 2,000-cook dataset. Because `done` is coded as `1` (finished) and `0` (quit), `mean(done)` equals the completion proportion. Subtracting control from treatment and multiplying by `100` gives the lift in **percentage points**.

Here we rebuild all 2,000 cooks from the exact counts in our table using `rep(val, n)` (which repeats `val`, `n` times), compute `ate`, then filter by segment to compute `cate_new` and `cate_reg`.

```r
# Build the 2,000-cook SkilletNote test (1 = finished recipe, 0 = quit)
skillet <- data.frame(
  seg   = c(rep("new", 500), rep("regular", 1500)),
  treat = c(rep(0, 250), rep(1, 250), rep(0, 750), rep(1, 750)),
  done  = c(rep(1, 100), rep(0, 150), rep(1, 70), rep(0, 180),  # new ctrl 100/250, new treat 70/250
            rep(1, 450), rep(0, 300), rep(1, 480), rep(0, 270)) # reg ctrl 450/750, reg treat 480/750
)

ate      <- (mean(skillet$done[skillet$treat == 1]) - mean(skillet$done[skillet$treat == 0])) * 100
new_c    <- skillet$seg == "new"
reg_c    <- skillet$seg == "regular"
cate_new <- (mean(skillet$done[new_c & skillet$treat == 1]) - mean(skillet$done[new_c & skillet$treat == 0])) * 100
cate_reg <- (mean(skillet$done[reg_c & skillet$treat == 1]) - mean(skillet$done[reg_c & skillet$treat == 0])) * 100
c(ate = ate, cate_new = cate_new, cate_reg = cate_reg)
#>      ate cate_new cate_reg
#>        0      -12        4
```

The numbers match our table exactly: `0` overall, `-12` for new cooks, and `+4` for regular cooks.

=== step === quiz
## Predict This Subsetting Line

What single number does this R line return on the `skillet` data frame?

Recall the SkilletNote counts: new cooks finished 100 of 250 (40%) in Full View and 70 of 250 (28%) in Compact View (treat = 1); regular cooks finished 450 of 750 (60%) and 480 of 750 (64%).

::predict {"correct":1, "gate":true, "code":"mean(skillet$done[skillet$seg == \"new\" & skillet$treat == 1]) * 100", "ok":"Exact. Filtering to seg == \"new\" and treat == 1 selects the 250 new cooks shown the Compact View, where 70 finished (28%).", "no":"Check both filters: seg == \"new\" keeps only new cooks, and treat == 1 keeps only the Compact View arm, not control or the difference."}
- 28
- 40
- -12
- 55
::hint In R, `mean()` of 0/1 values times 100 gives the completion rate in percent for the filtered rows.

=== step === concept
## Why a Simple Average of CATEs Fails

We just computed `ate = 0 pp`, with new cooks at `-12 pp` and regular cooks at `+4 pp`. How do those two effects combine back into `0 pp`?

If you average `-12 pp` and `+4 pp` equally, you get `(-12 + 4) / 2 = -4 pp`, which does **not** match the observed `0 pp` ATE. Equal averaging pretends new and regular cooks are 50/50.

In reality, every subgroup pulls the headline ATE in proportion to its **population share**. In a normal week (`25%` new, `75%` regular): `0.25 * (-12) + 0.75 * (+4) = -3 + 3 = 0 pp`.

That gives the **share-weighted identity: ATE = sum(share * CATE)**.

<img src="www/lesson-diagrams/Average-and-Conditional-Treatment-Effects/share-weighted-balance.svg" alt="Two proportional-share strips showing the same CATEs (-12 pp and +4 pp) yielding 0.0 pp ATE in a 25/75 normal week and -4.0 pp ATE in a 50/50 new-user campaign" class="lesson-diagram">

During a new-user campaign with a `50/50` mix, those exact same CATEs for new (`-12`) and regular (`+4`) yield `0.50 * (-12) + 0.50 * (+4) = -4 pp`. Nobody reacted differently; only the traffic mix moved.

=== step === quiz
## Complete the Weighted Rule

Fill in the three blanks to state the share-weighted relationship cleanly.

::fill-blank {"gate":true, "prompt":"Overall ATE equals the sum of each subgroup ___ multiplied by its population ___, so a headline 0 pp result can hide ___ effects inside.", "blanks":["CATE","share","opposite"], "bank":["CATE","share","opposite","count","sample"], "ok":"Exactly right. Each subgroup contributes share times CATE, so opposite group effects cancel when their weighted products add to zero.", "no":"Think of the identity ATE = sum(share times CATE) and what happened between new cooks (-12 pp) and regular cooks (+4 pp)."}
::hint Read the formula from the previous slide: you multiply each subgroup effect by the fraction of users in that subgroup.

=== step === concept
## Verify the Identity in R

Let's confirm that `sum(shares * cates)` reproduces `ate` on `skillet`. When you write `new_c <- skillet$seg == "new"`, `==` yields `TRUE` or `FALSE`, so `mean(new_c)` treats them as `1` and `0` to give the segment share (the same as `mean(skillet$seg == "new")`). Then `shares * cates` multiplies matching positions element by element.

```r
# Rebuild SkilletNote and verify ATE = sum(share * CATE)
skillet <- data.frame(
  seg   = c(rep("new", 500), rep("regular", 1500)),
  treat = c(rep(0, 250), rep(1, 250), rep(0, 750), rep(1, 750)),
  done  = c(rep(1, 100), rep(0, 150), rep(1, 70), rep(0, 180),
            rep(1, 450), rep(0, 300), rep(1, 480), rep(0, 270))
)
new_c  <- skillet$seg == "new"
reg_c  <- skillet$seg == "regular"
t1     <- skillet$treat == 1
t0     <- skillet$treat == 0
ate    <- (mean(skillet$done[t1]) - mean(skillet$done[t0])) * 100
shares <- c(mean(new_c), mean(reg_c))
cates  <- c(
  (mean(skillet$done[new_c & t1]) - mean(skillet$done[new_c & t0])) * 100,
  (mean(skillet$done[reg_c & t1]) - mean(skillet$done[reg_c & t0])) * 100
)
# round() cleans up tiny computer rounding error (like 2.66e-15)
round(c(ate = ate, weighted = sum(shares * cates)), 6)
#>      ate weighted
#>        0        0
```

Here `ate` (`0`) and `weighted` (`0`) match exactly at `0 pp`: the two segment effects cancel once weighted by their `25%` and `75%` shares.

=== step === concept
## When Traffic Mix Shifts to 50/50

Now plug the two SkilletNote CATEs (`-12 pp` for new cooks, `+4 pp` for regular cooks) into a 50/50 new-user campaign mix. Compare the naive equal average `mean(cates)` with the share-weighted campaign effect `sum(c(0.5, 0.5) * cates)`.

```r
# Compare equal averaging with a 50/50 new-user campaign mix
cates          <- c(-12, 4)                  # new, regular (in pp)
equal_avg      <- mean(cates)
campaign_50_50 <- sum(c(0.5, 0.5) * cates)
c(equal_avg = equal_avg, campaign_50_50 = campaign_50_50)
#>      equal_avg campaign_50_50
#>             -4             -4
```

Here `campaign_50_50` (`-4`) predicts a `4 pp` completion drop during a 50/50 new-user campaign, even though nobody reacted differently to the redesign. And `equal_avg` (`-4`) only matches it because a plain average silently assumes a 50/50 mix.

=== step === quiz
## Estimate the ATE for a 40/60 Mix

Suppose an ad campaign shifts SkilletNote traffic to **40% new cooks** and **60% regular cooks**. Keeping the same CATEs (**-12 pp** for new, **+4 pp** for regular), slide to estimate the new headline ATE.

::slider-guess {"gate":true, "min":-12, "max":4, "step":0.2, "start":0, "answer":-2.4, "tol":0.4, "label":"Estimated headline ATE (pp) at 40% new / 60% regular", "unit":"pp", "ok":"Spot on. 0.40 times -12 is -4.8 pp, and 0.60 times +4 is +2.4 pp. Adding them gives -2.4 pp overall.", "no":"Multiply each CATE by its new share (0.40 times -12, and 0.60 times 4), then add the two weighted contributions."}
::hint Try the two pieces separately: 0.40 times -12 is negative, and 0.60 times 4 is smaller in size and positive.

=== step === tryit
## Practice: Compute CATE and Verify ATE

SkilletNote also ran a 1,000-cook test of **Auto-Timer Prompts**: 600 weeknight cooks (60%) and 400 weekend cooks (40%). The weekend CATE is already filled in (`-10 pp`).

Complete the two blanks below. First, compute `cate_weeknight` in percentage points using `mean()` and logical subsetting on `timers` (treatment minus control, scaled to pp). Next, compute `ate_check` by multiplying `shares` with the vector of both subgroup CATEs inside `sum()`.

```r
# Auto-Timer Prompts test: 600 weeknight (60%) and 400 weekend (40%) cooks
timers <- data.frame(
  seg   = c(rep("weeknight", 600), rep("weekend", 400)),
  treat = c(rep(0, 300), rep(1, 300), rep(0, 200), rep(1, 200)),
  done  = c(rep(1, 150), rep(0, 150), rep(1, 180), rep(0, 120),
            rep(1, 140), rep(0, 60),  rep(1, 120), rep(0, 80))
)
shares       <- c(mean(timers$seg == "weeknight"), mean(timers$seg == "weekend"))
cate_weekend <- -10

# Compute weeknight CATE (in pp), then the share-weighted overall ATE
cate_weeknight <- ____
ate_check      <- ____
c(cate_weeknight = cate_weeknight, ate_check = ate_check)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|\\.100|'weeknight\"|\"weeknight'|'done\"|\"done'|timers\\$done\\x5B[^\\x5B\\x5D]*,|timers\\x5B[^\\x5B\\x5D,]*&[^\\x5B\\x5D,]*\\x5D|(?:^|[^\\w$])done\\x5B[^\\x5B\\x5D]*,|timers(?:\\$done)?\\x5B(?:[^\\x5B\\x5D]*[^\\w.$])?(?:seg|treat)\\b|\\x5B[^\\x5B\\x5D(]*[)]|(?:^|\\n)[^#\\n]*(?:timers\\$[A-Za-z.][\\w.]*|(?:timers|shares)\\x5B{1,2}[^\\x5B\\x5D]*\\x5D{1,2})[ \\t]*(?:<-|=)(?!=)|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?=[A-Za-z.])(?:(cate_weeknight|ate_check|cate_weekend|shares|timers)[ \\t]*(?:<-|=)(?!=)(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?!=)|cate_weekend[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?!(?:[(]\\s*)?-[ \\t]*10(?:\\.0|L)?(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|ate_check[ \\t]*(?:<-|=)(?!=)(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:shares|cate_weekend)[ \\t]*(?:<-|=)(?!=)|(?:ate_check[ \\t]*(?:<-|=)(?!=)[^\\n#;]*\\bcate_weeknight\\b|[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:[(]\\s*)?c[(]\\s*cate_weeknight\\s*,\\s*cate_weekend\\s*[)](?:\\s*[)])?[ \\t]*)(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?=[^();#\\n]*(?:[(][^();#]*(?:[(][^();#]*(?:[(][^();#]*(?:[(][^();#]*[)][^();#]*){0,2}[)][^();#]*){0,2}[)][^();#]*){0,2}[)][^();#\\n]*){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=(?:[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:[(]\\s*)?timers\\$seg\\s*==\\s*[\"']weeknight[\"'](?:\\s*[)])?(?!(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*\\2[ \\t]*(?:<-|=)(?!=))[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=))?)(?=(?:[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:[(]\\s*)?timers\\$treat\\s*==\\s*1(?:\\.0|L)?(?:\\s*[)])?(?!(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*\\3[ \\t]*(?:<-|=)(?!=))[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=))?)(?=(?:[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:[(]\\s*)?timers\\$treat\\s*==\\s*0(?:\\.0|L)?(?:\\s*[)])?(?!(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*\\4[ \\t]*(?:<-|=)(?!=))[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=))?)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cate_weeknight[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?=[\\s(*10.L]*(?:with[(]\\s*timers\\s*,\\s*[\\s(*10.L]*)?mean[(]\\s*(?:1\\S*\\s*[*]\\s*)?(?:(?:timers(?:\\$done)?|done)\\x5B|subset[(]\\s*timers\\s*,)\\s*(?:[(]?(?:(?:timers\\$)?seg\\s*==\\s*[\"']weeknight[\"']|(?!\\s*[&,\\x5D)])\\2)[)]?\\s*&\\s*[(]?(?:(?:timers\\$)?treat\\s*==\\s*1(?:\\.0|L)?|(?!\\s*[&,\\x5D)])\\3)[)]?|[(]?(?:(?:timers\\$)?treat\\s*==\\s*1(?:\\.0|L)?|(?!\\s*[&,\\x5D)])\\3)[)]?\\s*&\\s*[(]?(?:(?:timers\\$)?seg\\s*==\\s*[\"']weeknight[\"']|(?!\\s*[&,\\x5D)])\\2)[)]?)\\s*(?:(?:,\\s*[\"']done[\"'])?\\x5D|[)]\\$done)(?:\\s*[*]\\s*1\\S*)?(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)][\\s)*10.L]*-[\\s(*10.L]*(?:with[(]\\s*timers\\s*,\\s*[\\s(*10.L]*)?mean[(]\\s*(?:1\\S*\\s*[*]\\s*)?(?:(?:timers(?:\\$done)?|done)\\x5B|subset[(]\\s*timers\\s*,)\\s*(?:[(]?(?:(?:timers\\$)?seg\\s*==\\s*[\"']weeknight[\"']|(?!\\s*[&,\\x5D)])\\2)[)]?\\s*&\\s*[(]?(?:(?:timers\\$)?treat\\s*==\\s*0(?:\\.0|L)?|(?!\\s*[&,\\x5D)])\\4)[)]?|[(]?(?:(?:timers\\$)?treat\\s*==\\s*0(?:\\.0|L)?|(?!\\s*[&,\\x5D)])\\4)[)]?\\s*&\\s*[(]?(?:(?:timers\\$)?seg\\s*==\\s*[\"']weeknight[\"']|(?!\\s*[&,\\x5D)])\\2)[)]?)\\s*(?:(?:,\\s*[\"']done[\"'])?\\x5D|[)]\\$done)(?:\\s*[*]\\s*1\\S*)?(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)][\\s)*10.L]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[^;mw\\-]*mean[(][^tds;\\-]*[ts][^;#\\-]*-[\\s(*10.L]*mean[(][^tds;\\-]*[ts]|[\\s(*10.L]*with[(]\\s*timers\\s*,\\s*(?:[^;#\\-]*-[\\s(*10.L]*with[(]\\s*timers\\s*,\\s*|[\\s(*10.L]*(?:[(][\\s*10.L]*mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)][\\s*10.L]*[)]|mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)])[\\s*10.L]*-))(?=([^;*\\-#+/:]*[*]\\s*(?:[(]\\s*with[(]\\s*timers\\s*,\\s*(?:[(]\\s*)?mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)](?:\\s*[)])?|(?:[(]|with[(]\\s*timers\\s*,\\s*)(?:[(]\\s*)?mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)])\\s*-)?)(?=([^;\\-]*-\\s*(?:with[(]\\s*timers\\s*,\\s*(?:[(]\\s*mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)]\\s*[)]|mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)])\\s*[)]|[(]\\s*mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)]\\s*[)]|mean[(][^;\\-]*?(?:\\x5D|[)]\\$done)[^()]*[)])\\s*[)][\\s)]*[*])?)(?=(?=[^;*\\-#+/:]*(?:\\b100(?:\\.0|L)?\\s*[*]|[*]\\s*100(?:\\.0|L)?(?![.\\w]))[^;*\\-#+/:]*-)\\5[^;*\\-#+/:]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?=[^;*\\-#+/:]*-[^;*\\-#+/:]*(?:\\b100(?:\\.0|L)?\\s*[*]|[*]\\s*100(?:\\.0|L)?(?![.\\w]))[^;*\\-#+/:]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))\\6[^;*\\-#+/:]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?=[^;#\\-]*-\\5\\6)[^;*\\-#+/:]*(?:\\b100(?:\\.0|L)?\\s*[*]|[*]\\s*100(?:\\.0|L)?(?![.\\w]))[^;*\\-#+/:]*-[^;*\\-#+/:]*(?:\\b100(?:\\.0|L)?\\s*[*]|[*]\\s*100(?:\\.0|L)?(?![.\\w]))[^;*\\-#+/:]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ate_check[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?=[^();#\\n]*(?:[(][^();#]*(?:[(][^();#]*(?:[(][^();#]*[)][^();#]*){0,3}[)][^();#]*){0,2}[)][^();#\\n]*){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ate_check[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?:[(]\\s*)?sum[(]\\s*(?:shares\\s*[*]\\s*c[(]\\s*cate_weeknight\\s*,\\s*cate_weekend\\s*[)]|c[(]\\s*cate_weeknight\\s*,\\s*cate_weekend\\s*[)]\\s*[*]\\s*shares)(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)](?:\\s*[)])?|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?:[(]\\s*)?c[(]\\s*cate_weeknight\\s*,\\s*cate_weekend\\s*[)](?:\\s*[)])?(?!(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*\\7[ \\t]*(?:<-|=)(?!=))[ \\t]*(?:;(?:[^#\\n]*;)?|;?[ \\t]*(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ate_check[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?:[(]\\s*)?sum[(]\\s*(?:shares\\s*[*]\\s*\\7|\\7\\s*[*]\\s*shares)(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)](?:\\s*[)])?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Weeknight cooks gained +10 pp while weekend cooks dropped -10 pp, yet the overall headline ATE looks positive at +2 pp because weeknight cooks make up 60% of traffic.", "no":"Check both assignments: filter timers$done by seg == \"weeknight\" and treat == 1 minus treat == 0 times 100, then pass shares times c(cate_weeknight, cate_weekend) into sum()."}
::hint Match the order in `shares`: `weeknight` is first (`0.60`), `weekend` is second (`0.40`).
::hint Remember to multiply the difference of means by `100` so `cate_weeknight` is in percentage points, matching `cate_weekend = -10`.
::solution
```r
# Auto-Timer Prompts test: 600 weeknight (60%) and 400 weekend (40%) cooks
timers <- data.frame(
  seg   = c(rep("weeknight", 600), rep("weekend", 400)),
  treat = c(rep(0, 300), rep(1, 300), rep(0, 200), rep(1, 200)),
  done  = c(rep(1, 150), rep(0, 150), rep(1, 180), rep(0, 120),
            rep(1, 140), rep(0, 60),  rep(1, 120), rep(0, 80))
)
shares       <- c(mean(timers$seg == "weeknight"), mean(timers$seg == "weekend"))
cate_weekend <- -10

# Compute weeknight CATE (in pp), then the share-weighted overall ATE
cate_weeknight <- (mean(timers$done[timers$seg == "weeknight" & timers$treat == 1]) -
                   mean(timers$done[timers$seg == "weeknight" & timers$treat == 0])) * 100
ate_check      <- sum(shares * c(cate_weeknight, cate_weekend))
c(cate_weeknight = cate_weeknight, ate_check = ate_check)
#> cate_weeknight      ate_check
#>             10              2
```

=== step === concept
## Turn CATEs Into a Product Decision

Back to the Compact View test: knowing the subgroup CATEs turns a confusing `0 pp` result into a clear menu of three options for SkilletNote (normal week: 25% new, 75% regular):

| Decision | New cooks (25%) | Regular cooks (75%) | Overall lift |
| --- | --- | --- | --- |
| **Ship to everyone** | -12 pp (harmed) | +4 pp | 0 pp (risks -4 pp in a 50/50 surge) |
| **Hold back completely** | 0 pp (protected) | 0 pp (missed win) | 0 pp |
| **Target regular cooks only** | 0 pp (full view) | +4 pp (compact view) | **+3 pp** (+30 per 1,000 cooks) |

Holding back new cooks gives `0.25 * 0 + 0.75 * 4 = +3 pp`, and `3%` of `1,000` cooks equals `+30` extra finished recipes.

When a feature helps one segment and hurts another, **targeting** beats both shipping blindly and scrapping the idea. Before trusting any surprising subgroup split on real data, decide which segments to check in advance so you do not chase random noise.

=== step === concept
## Lopsided Lifts: When One Small Group Drives the Headline

Opposite signs are not the only way a headline ATE misleads. Suppose a tablet-friendly layout gives **tablet users** (10% of traffic) a huge **+20 pp** lift, while **phone users** (90%) see **0 pp**.

```r
# Tablet Layout: 90% phone (0 pp), 10% tablet (+20 pp)
device_shares <- c(0.90, 0.10)   # phone, tablet
device_cates  <- c(0, 20)        # pp lift in each device group
lopsided_ate  <- sum(device_shares * device_cates)
lopsided_ate
#> [1] 2
```

That printed `2` means a `+2 pp` headline ATE, which looks small enough that a team scanning only the overall number might kill a `+20 pp` win for tablet users.

=== step === quiz
## Spot When a Headline ATE Can Mislead

Select **every** situation where a single headline ATE can mislead a product team.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct. Opposite effects, lopsided gains concentrated in a small group, and traffic-mix shifts can all make one headline ATE hide the real story.", "no":"Think about when the weighted average stops reflecting what individual segments experience, versus when every segment reacts the same way."}
- One segment gains while another segment loses, so their weighted effects cancel near 0 pp
- Every user segment shares the exact same CATE of +4 pp
- A small 10% segment gains +20 pp while the other 90% stays flat at 0 pp, leaving a tiny +2 pp headline
- A seasonal campaign changes the mix of user segments, shifting the headline ATE even though subgroup CATEs stayed fixed
- Control and treatment arms contain the exact same number of users
::hint Equal arm sizes are good practice, not a trap. Check which three options hide differences across segments or shifts in shares.

=== step === concept
## Price a Targeted Rollout in R

Now return to SkilletNote's Compact View to price a **targeted rollout** in R: replace the CATE of any segment you hold back with `0` inside `sum(shares * cates)`. Keeping a segment on the control version means a `0 pp` change for those users.

```r
# SkilletNote Compact View: 25% new (-12 pp), 75% regular (+4 pp)
seg_shares <- c(0.25, 0.75)   # new, regular
ship_all   <- sum(seg_shares * c(-12, 4))
target_reg <- sum(seg_shares * c(0, 4))
c(ship_all = ship_all, target_reg = target_reg)
#>   ship_all target_reg
#>          0          3
```

Here `ship_all` (`0`) leaves overall completions flat at `0 pp` while harming new cooks, whereas `target_reg` (`3`) delivers a `+3 pp` overall lift. Because `1 pp` equals `10` extra completions per `1,000` cooks (`1 / 100 * 1000`), that `+3 pp` lift adds `+30` extra finished recipes per `1,000` cooks.

=== step === tryit
## Practice: Price a Targeted Rollout

Return to the Auto-Timer Prompts test (`60%` weeknight cooks at `+10 pp`, `40%` weekend cooks at `-10 pp`). Suppose SkilletNote ships the prompts **only to weeknight cooks** and leaves weekend cooks on the control version (`0 pp` effect).

Compute `target_lift` in percentage points using `shares` and `sum()`, then convert `target_lift` into expected extra finished recipes per 1,000 cooks in `extra_per_1000`.

```r
# Auto-Timer Prompts: ship to weeknight cooks (60%), hold back weekend cooks (40%)
shares         <- c(0.60, 0.40)
cate_weeknight <- 10
cate_weekend   <- -10

# Compute overall targeted lift (in pp) and extra finished recipes per 1,000 cooks
target_lift    <- ____
extra_per_1000 <- ____
c(target_lift = target_lift, extra_per_1000 = extra_per_1000)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:^|\\n)[^#\\n]*shares\\x5B{1,2}[^\\x5B\\x5D]*\\x5D{1,2}[ \\t]*(?:<-|=)(?!=)|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(target_lift|extra_per_1000|shares|cate_weeknight)[ \\t]*(?:<-|=)(?!=)(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?!=)|target_lift[ \\t]*(?:<-|=)(?!=)(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:shares|cate_weeknight)[ \\t]*(?:<-|=)(?!=)|extra_per_1000[ \\t]*(?:<-|=)(?!=)[^\\n#;]*\\btarget_lift\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*target_lift[ \\t]*(?:<-|=)(?!=))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*target_lift[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)[^();#\\n]*(?:[(][^();#]*(?:[(][^();#]*(?:[(][^();#]*[)][^();#]*){0,3}[)][^();#]*){0,2}[)][^();#\\n]*){0,2}(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*target_lift[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?:[(]\\s*)?(?:sum[(]\\s*(?:(?:shares\\s*[*]\\s*c[(]\\s*cate_weeknight\\s*,\\s*0(?:\\.0|L)?\\s*[)]|c[(]\\s*cate_weeknight\\s*,\\s*0(?:\\.0|L)?\\s*[)]\\s*[*]\\s*shares)|c[(]\\s*(?:(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)\\s*,\\s*(?:shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*0(?:\\.0|L)?|0(?:\\.0|L)?\\s*[*]\\s*shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D)|(?:shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*0(?:\\.0|L)?|0(?:\\.0|L)?\\s*[*]\\s*shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D)\\s*,\\s*(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D))\\s*[)])(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]|(?:(?:[(]\\s*)?(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?\\s*\\+\\s*(?:[(]\\s*)?(?:shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*0(?:\\.0|L)?|0(?:\\.0|L)?\\s*[*]\\s*shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?|(?:[(]\\s*)?(?:shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*0(?:\\.0|L)?|0(?:\\.0|L)?\\s*[*]\\s*shares\\x5B\\s*2(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?\\s*\\+\\s*(?:[(]\\s*)?(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?|(?:[(]\\s*)?(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?\\s*\\+\\s*0(?:\\.0|L)?|0(?:\\.0|L)?\\s*\\+\\s*(?:[(]\\s*)?(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)(?:\\s*[)])?|(?:shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D\\s*[*]\\s*cate_weeknight|cate_weeknight\\s*[*]\\s*shares\\x5B\\s*1(?:\\.0|L)?\\s*\\x5D)))(?:\\s*[)])?|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?:[(]\\s*)?c[(]\\s*cate_weeknight\\s*,\\s*0(?:\\.0|L)?\\s*[)](?:\\s*[)])?(?![^#\\n]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?!=)|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?!=))[ \\t]*(?:;(?:[^#\\n]*;)?[ \\t]*|;?[ \\t]*(?:#[^\\n]*)?\\n(?:(?![ \\t]*target_lift[ \\t]*(?:<-|=)(?!=))[^\\n]*\\n)*(?:[^#\\n]*;)?[ \\t]*)target_lift[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?:[(]\\s*)?sum[(]\\s*(?:shares\\s*[*]\\s*\\2|\\2\\s*[*]\\s*shares)(?:,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)](?:\\s*[)])?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*extra_per_1000[ \\t]*(?:<-|=)(?!=)[ \\t]*(?=\\S)(?=[^();#\\n]*(?:[(][^();#]*(?:[(][^();#]*(?:[(][^();#]*[)][^();#]*){0,3}[)][^();#]*){0,2}[)][^();#\\n]*){0,2}(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[(]\\s*)?(?:target_lift\\s*[*]\\s*10(?:\\.0|L)?|10(?:\\.0|L)?\\s*[*]\\s*target_lift|target_lift\\s*[*]\\s*[(]\\s*1000(?:\\.0|L)?\\s*[/]\\s*100(?:\\.0|L)?\\s*[)]|[(]\\s*1000(?:\\.0|L)?\\s*[/]\\s*100(?:\\.0|L)?\\s*[)]\\s*[*]\\s*target_lift|(?:[(]\\s*)?target_lift\\s*[/]\\s*100(?:\\.0|L)?(?:\\s*[)])?\\s*[*]\\s*1000(?:\\.0|L)?|1000(?:\\.0|L)?\\s*[*]\\s*(?:[(]\\s*)?target_lift\\s*[/]\\s*100(?:\\.0|L)?(?:\\s*[)])?|(?:[(]\\s*)?target_lift\\s*[*]\\s*1000(?:\\.0|L)?(?:\\s*[)])?\\s*[/]\\s*100(?:\\.0|L)?|(?:[(]\\s*)?1000(?:\\.0|L)?\\s*[*]\\s*target_lift(?:\\s*[)])?\\s*[/]\\s*100(?:\\.0|L)?)(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great catch. Targeting weeknight cooks turns a +2 pp test (with -10 pp harm on weekend cooks) into a +6 pp rollout: +60 extra finished recipes per 1,000 cooks.", "no":"Set the held-back weekend group effect to 0 inside sum(shares times c(cate_weeknight, 0)), then convert percentage points to counts per 1,000 (target_lift / 100 times 1000)."}
::hint Holding back weekend cooks replaces `cate_weekend` with `0` in the weighted sum.
::hint Remember 1 percentage point equals 10 users out of 1,000.
::solution
```r
# Auto-Timer Prompts: ship to weeknight cooks (60%), hold back weekend cooks (40%)
shares         <- c(0.60, 0.40)
cate_weeknight <- 10
cate_weekend   <- -10

# Compute overall targeted lift (in pp) and extra finished recipes per 1,000 cooks
target_lift    <- sum(shares * c(cate_weeknight, 0))
extra_per_1000 <- target_lift / 100 * 1000
c(target_lift = target_lift, extra_per_1000 = extra_per_1000)
#>    target_lift extra_per_1000
#>              6             60
```

=== step === concept
## Three Tests, One Pattern

Put all three SkilletNote examples side by side to see why headline ATEs hide very different product calls:

| Feature test | Headline ATE | Subgroup CATEs | Best call |
| --- | --- | --- | --- |
| **Compact Recipe View** | **0 pp** | New `-12 pp` (25%), Regular `+4 pp` (75%) | Target regular cooks (**+3 pp** overall) |
| **Auto-Timer Prompts** | **+2 pp** | Weeknight `+10 pp` (60%), Weekend `-10 pp` (40%) | Target weeknight cooks (**+6 pp** overall) |
| **Tablet Layout** | **+2 pp** | Phone `0 pp` (90%), Tablet `+20 pp` (10%) | Ship to tablet users (**+2 pp** overall, no unnecessary change on phones) |

Notice the same two-step safeguard caught every trap: slice by segment, then verify `sum(share * CATE)` matches the headline before choosing ship, target, or hold back.

=== step === quiz
## Order the Subgroup Check Workflow

Put these four steps in the right order when reviewing an A/B test before making a rollout decision.

::reorder {"gate":true, "prompt":"Drag or move each step into the logical order from headline result to final rollout call.", "ok":"Exact workflow. Starting from the headline ATE, inspecting subgroup CATEs, confirming the weighted identity, and then choosing ship, target, or hold back keeps every decision honest.", "no":"Start with the overall headline, split into segments next, verify the math adds back up, and make the product call last."}
- Compute the overall ATE across all users in the experiment.
- Split the data by segment and compute each subgroup CATE.
- Verify that `sum(share * CATE)` matches the overall ATE.
- Choose ship, target, or hold back using each segment effect and share.
::hint You cannot verify the share-weighted identity until you have both the overall ATE and the subgroup CATEs.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://experimentguide.com/). Practical guidance on overall treatment effects and segment analysis in product experiments.
- Ding, P. (2023). [A First Course in Causal Inference](https://arxiv.org/abs/2305.18793). Potential-outcomes foundations for ATE, randomization, and conditional effects.
- Cunningham, S. (2021). [Causal Inference: The Mixtape](https://www.scunning.com/mixtape.html). Accessible introduction to treatment effects and causal reasoning with R examples.
- Facure, M. (2022). [Causal Inference for the Brave and True](https://matheusfacure.github.io/python-causality-handbook/landing-page.html). Intuitive guide progressing from average effects to heterogeneous treatment effects.

=== step === complete
## You Can Now Read Past a Flat Headline

You can separate an overall **ATE** from subgroup **CATEs**, spot how cancelling or lopsided segment lifts hide inside one headline number, and verify **ATE = sum(share * CATE)** in R. You also priced targeted rollouts directly so you can decide whether to ship to everyone, target specific segments, or hold a feature back.

Next, you will learn how to pre-specify subgroups and avoid chasing random noise when you slice an experiment.
