---
title: "Experiment Design and Power Lesson 1: An A/B Test, End to End"
description: "Walk one A/B test from product question to ship-or-hold decision, run prop.test() in R, and read its p-value and 95% confidence interval."
catalog_blurb: "Walk one A/B test from question to ship decision in R"
post_type: "LESSON"
curriculum_id: "3.30.1"
webr: true
mathjax: true
lesson_access: "free"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "1"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Randomisation-Units.html"
course_prev: ""
target_minutes: "12"
---

=== step === cover
## An A/B Test, End to End

<img src="www/lesson-scenes/An-A-B-Test-End-to-End.webp" alt="A charcoal two-pan balance scale tilted slightly lower on the right, weighing a plain potted monstera on the left pan against a matching potted monstera with an ochre-amber care-card tag on the right pan" class="lesson-scene-img">

At Fernhill Nursery, an online houseplant shop, 12% of visitors who reach checkout finish buying a plant. The team wants to add a "Free Care Card" banner promising a printed watering guide with every order.

If they simply turn the banner on for everyone next week and orders jump, they still cannot tell whether the card helped. A sunny weekend, a new ad, or plain random luck could move sales by just as much.

How do you test this banner fairly and tell a real gain from plain chance?

=== step === concept
## Start With One Question and Two Metrics

Every good test starts on paper, before anyone changes the site. Fernhill Nursery writes down the question, what counts as success, what must not break, and what rule will pick the winner.

| Piece | Fernhill Nursery choice |
|---|---|
| Question | Does a "Free Care Card" banner raise checkout orders? |
| Primary metric | Checkout conversion rate (baseline: 12.0%) |
| Guardrail | 14-day refund rate (must not jump up) |
| Decision rule | Ship if conversion clears our statistical check against chance, the likely range for the gain (lift) stays above 0 and is worth the cost, and refunds stay steady |

Locking the decision rule before launch stops a team from moving the goalposts after seeing the numbers.

=== step === quiz
## Check the Question Setup

Fernhill Nursery adds a printed watering guide to convince hesitant buyers to complete checkout, while watching 14-day refunds to make sure no one orders by mistake. Which role does the 14-day refund rate play?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A guardrail makes sure the change does not quietly break something else while chasing the primary metric.", "no":"Compare the two metrics: checkout conversion measures whether the banner achieved its goal, while refunds protect against an unwanted side effect."}
- Primary metric: it is the single goal the banner is trying to raise.
- Guardrail: it checks that higher orders do not come with more returns.
- Decision rule: it replaces the need to measure checkout conversion.
::hint Ask yourself whether the team is trying to push refunds higher, or trying to keep refunds from getting worse.

=== step === concept
## Two Competing Stories: Null vs Alternative

To turn that decision rule into something we can check against chance, compare two opposing stories about the true long-run conversion rates: group A for the plain checkout (\(p_A\)) and group B for the banner (\(p_B\)). For example, either both rates stay at 12.0%, or the banner moves conversion to 14% or 10%:

- **Null hypothesis (\(H_0\))**: the banner has zero true effect, so the two rates are equal.
- **Alternative hypothesis (\(H_1\))**: the banner changes the conversion rate, up or down.

\[H_0: p_B - p_A = 0 \qquad H_1: p_B - p_A \neq 0\]

Checking both directions (called a **two-sided** test) is standard because a checkout banner could help buyers feel confident or distract them and lower orders.

=== step === quiz
## Complete Both Hypotheses

Fill in the blanks so the two stories match the nursery test.

::fill-blank {"gate":true, "prompt":"Under the null hypothesis, the true difference between the banner rate and the plain checkout rate is ___. Under a two-sided alternative hypothesis, the true difference is ___ from zero, meaning the banner could either help or hurt.", "blanks":["zero","different"], "bank":["zero","different","positive","larger"], "ok":"Spot on. The null assumes no difference (zero), and a two-sided alternative allows a shift in either direction.", "no":"Remember why we run a two-sided test: the null predicts no effect at all, while the alternative leaves room for both gains and drops."}
::hint Think about the exact number written on the right side of the null equation.

=== step === concept
## Split Visitors at Random

With both hypotheses written down, Fernhill Nursery collects fair data by showing both checkout pages at the same time. Each arriving checkout visitor is assigned by a virtual 50/50 coin flip.

<img src="www/lesson-diagrams/An-A-B-Test-End-to-End/random-split-flow.svg" alt="Flow diagram showing 4,000 checkout visitors split randomly 50/50 into 2,000 on Control A plain checkout and 2,000 on Banner B Free Care Card checkout, then comparing conversion rates pB minus pA" class="lesson-diagram">

That side-by-side split is an **A/B test**: group A (control) keeps the plain checkout, and group B (variant) sees the Free Care Card banner.

Running both versions at the same time cancels out calendar shifts, while random flipping balances new and returning buyers across both groups, so any real gap points to the banner rather than timing or shopper mix.

In practice, 4,000 coin flips land close to even, like 2,012 vs 1,988. Here we keep both groups at exactly 2,000 so every percentage is easy to check by hand.

=== step === quiz
## Why Run Both Groups at the Same Time?

Which two problems does a live 50/50 random split protect Fernhill Nursery against? (Select 2.)

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Running both groups together cancels out outside timing swings, and random flipping balances shopper types across A and B.", "no":"Think about what a random simultaneous split actually balances: timing and who lands in each group, not copy typos or metric choices."}
- A sunny holiday weekend boosting sales during the test window
- A typo printed on the Free Care Card itself
- Returning loyal shoppers landing mostly in one group by habit
- Picking the wrong guardrail metric before launch
::hint Ask which issues would happen to only one group if you tested A last week and B this week, or sorted visitors by arrival order.

=== step === concept
## Measure the Observed Lift

After two weeks, Fernhill Nursery counts finished orders in each group:

- Control (plain checkout): 240 orders out of 2,000 visitors (12.0%)
- Banner (Free Care Card): 296 orders out of 2,000 visitors (14.8%)

The gap between the two sample rates is the **observed lift**. Teams report it in two ways: percentage-point (absolute) lift subtracts the two rates directly, and relative lift (compared to the 12.0% baseline) divides that gap by the control rate. Always name the unit:

```r
# Compute both conversion rates, percentage-point lift, and relative lift
rate_banner <- 296 / 2000
rate_control <- 240 / 2000
abs_lift <- rate_banner - rate_control
rel_lift <- abs_lift / rate_control
c(banner = rate_banner, control = rate_control,
  abs_pp = abs_lift * 100, rel_pct = rel_lift * 100)
#>   banner  control   abs_pp  rel_pct 
#>  0.14800  0.12000  2.80000 23.33333 
```

The banner beat control by **+2.8 percentage points** (pp, `14.8% - 12.0%`), which is a **+23.3% relative lift** (`2.8 / 12.0`). Saying "2.8% higher" confuses both units.

=== step === quiz
## Practice the Percentage-Point Gap

Imagine a different checkout test where control converts at 10.0% and the variant converts at 12.5%. Slide to the **absolute lift** in percentage points.

::slider-guess {"gate":true, "min":0, "max":30, "step":0.5, "start":10, "answer":2.5, "tol":0.2, "label":"Absolute lift (variant minus control)", "unit":" pp", "ok":"Nice. 12.5% minus 10.0% is +2.5 percentage points (whereas the relative lift would be +25%).", "no":"Subtract the two rates directly: 12.5 minus 10.0. Dividing by 10.0 gives relative lift, not percentage points."}
::hint Absolute lift is plain subtraction, not a ratio.

=== step === concept
## Why a Gap Still Needs a Luck Check

Flip a fair coin 20 times and you will rarely see an exact 10 heads and 10 tails. Checkout conversion fluctuates the same way, even when a banner truly does nothing.

So before celebrating +2.8 percentage points, we compute a **p-value**: *if the null hypothesis were true (zero real effect), how likely would we be to see a gap at least this large from random chance alone?* (This `p` is a different symbol from the conversion rates \(p_A\) and \(p_B\).)

Compare two concrete p-values to build intuition:

- **p-value = 0.01**: a gap this big would happen only 1 time in 100 by pure luck (hard to blame on chance).
- **p-value = 0.35**: a gap this big happens more than 1 time in 3 by pure luck (ordinary noise).

=== step === concept
## The 0.05 Cutoff and One Common Trap

To turn a p-value into a clear call, most teams pick a cutoff of **0.05** (5%), called the **significance level** and often written as \(\alpha\).

| Result | What it tells you | Action on the null hypothesis |
|---|---|---|
| p-value below 0.05 (like 0.01) | A gap this big would be rare under pure chance (less than 1 in 20 times) | Reject \(H_0\) (evidence of a real, **statistically significant** difference) |
| p-value of 0.05 or higher (like 0.35) | A gap this big happens fairly often by chance alone | Do not reject \(H_0\) (inconclusive) |

Keep one boundary clear: a p-value is **not** the chance the banner had zero effect or hurt sales, and it is **not** the chance that \(H_0\) is true. If a coin is fair, seeing 18 heads out of 20 flips is very unlikely; that still does not tell you the exact probability this particular coin is rigged.

=== step === quiz
## Read the p-Value Right

Suppose Fernhill Nursery's test reports `p-value = 0.011` (about 1.1%). Which statement interprets that number accurately?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. A p-value always assumes the null is true first, then asks how surprising a gap of this size or larger would be.", "no":"Careful: a p-value never measures the probability that a hypothesis is true or false. It only measures how often chance alone produces a gap this large when the true effect is zero."}
- If the banner had zero true effect, a gap this large or larger would appear about 1.1% of the time by chance alone.
- There is a 1.1% chance the Free Care Card banner actually hurts checkout conversion.
- There is a 98.9% chance the true lift is exactly +2.8 percentage points.
::hint Re-read the premise: every p-value starts with the word "if" assuming no real difference.

=== step === concept
## One Standard Error: Typical Random Noise

To see how R turns Fernhill's +2.8 pp gap into a p-value like 0.011, start by measuring how big typical random noise is for this sample size.

If the banner had zero real effect, both groups would share the combined conversion rate of **13.4%** (`296 + 240 = 536` orders across `2,000 + 2,000 = 4,000` visitors, halfway between 12.0% and 14.8%).

| Group | Orders | Visitors | Conversion rate |
|---|---|---|---|
| Control (plain checkout) | 240 | 2,000 | 12.0% |
| Banner (Free Care Card) | 296 | 2,000 | 14.8% |
| Combined null rate | 536 | 4,000 | 13.4% |

Using that shared 13.4% rate and 2,000 visitors per group, random luck typically shifts the gap by about **1.1 percentage points** (`1.077 pp` before rounding). R calculates this noise step behind the scenes, and analysts call it one **standard error**.

=== step === concept
## From Gap to z-Score

Next, divide Fernhill's observed `+2.8 pp` gap by that `1.077 pp` standard error. That puts the gap **2.60** noise steps above zero.

Because order counts are whole numbers approximated by a smooth bell curve, R applies a tiny cautious **continuity correction** by default, trimming `2.60` slightly to **2.55** noise steps. That distance in noise steps is called a **z-score**:

| Piece | Fernhill Nursery value | Meaning |
|---|---|---|
| Observed gap | `+2.8 pp` | Banner (`14.8%`) minus Control (`12.0%`) |
| One **standard error** | `1.077 pp` (`~1.1 pp`) | Typical chance wobble at 2,000 visitors per group |
| **z-score** | `2.55` steps | How many noise steps the gap sits above zero (after continuity correction) |

=== step === widget
## Drag the Gap Along the Null Curve

To see how a z-score turns into a p-value, the curve below plots where z-scores land if the banner truly had **zero effect**. The shaded orange tails show the probability of landing at least that far from zero on either side, which is the two-sided **p-value**.

::widget null-distribution {"tails":2,"max":4,"start":2.55,"label":"Observed gap (in standard-error steps)"}

The slider starts at **2.55**, where Fernhill's test sits (`p = 0.011`). Drag left to **1.50** and watch the p-value climb well above 0.05: that gap looks like ordinary chance. Drag right past **1.96** (where the combined tails hit 0.05) and watch the tails shrink below 0.05.

=== step === quiz
## Check What the Null Curve Showed

On the null curve you just explored, what happens to the two-sided p-value as a test's z-score moves farther right past **1.96**?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. A larger z-score sits farther out in the thin tails, shrinking the p-value below 0.05 and making pure chance less plausible.", "no":"Look at the shaded orange tails: moving farther from zero leaves less area outside your marker, not more."}
- The orange tails shrink and the p-value drops below 0.05.
- The orange tails grow wider and the p-value climbs above 0.05.
- The p-value stays fixed at 0.05 no matter how large the z-score gets.
::hint Moving right pushes the marker farther into the thin outer edge of the bell curve.

=== step === concept
## Run prop.test() in R

Rather than computing z-scores and p-values by hand, base R gives us `prop.test()`. Pass the finished order counts first and the visitor totals second, keeping the same group order in both vectors.

```r
# Compare Banner (296/2000) vs Control (240/2000) with prop.test()
ab_test <- prop.test(c(296, 240), c(2000, 2000))
ab_test
#> 
#> 	2-sample test for equality of proportions with continuity correction
#> 
#> data:  c(296, 240) out of c(2000, 2000)
#> X-squared = 6.5169, df = 1, p-value = 0.01069
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  0.006404377 0.049595623
#> sample estimates:
#> prop 1 prop 2 
#>  0.148  0.120 
```

Read these four key lines:

- `sample estimates`: Banner is `0.148` (14.8%) and Control is `0.120` (12.0%).
- `X-squared = 6.5169`: the squared distance from zero (in standard-error units), so `sqrt(6.5169)` is `2.55`, matching the widget slider and the `2.60` to `2.55` continuity correction from earlier (which nudges the p-value slightly higher to stay cautious).
- `p-value = 0.01069`: rounds to `0.011`, well below `0.05`, so a gap this big would be rare by pure chance.
- `95 percent confidence interval`: `0.0064` to `0.0496` (range for `prop 1 - prop 2`, Banner minus Control; covered next).

=== step === quiz
## Predict What Happens When You Swap the Groups

Suppose you put Control first and Banner second instead of Banner first. What changes in the printed result?

::predict {"correct":2, "gate":true, "code":"prop.test(c(240, 296), c(2000, 2000))", "ok":"Right. Swapping the two groups flips the sign of the difference (now -0.0496 to -0.0064), while X-squared (6.5169) and the p-value (0.01069) stay identical.", "no":"Think about symmetry: comparing A minus B versus B minus A changes which side is positive, not how surprising the gap is."}
- The p-value doubles because Control is now smaller than Banner.
- The 95% confidence interval flips sign to negative, while the p-value stays 0.01069.
- X-squared becomes negative, so the test fails to run.
::hint Distance from zero does not change when you swap the order of two numbers.

=== step === concept
## Read the 95% Confidence Interval

A small p-value only suggests the true lift is not zero; it does not show how big the lift is. For Fernhill Nursery, the data put the likely true lift between **+0.6** and **+5.0 percentage points** (from R's `0.0064` to `0.0496`, multiplied by 100 and rounded), centered on the observed **+2.8 pp** gap.

<img src="www/lesson-diagrams/An-A-B-Test-End-to-End/confidence-interval-compare.svg" alt="Horizontal chart comparing three 95 percent confidence intervals against a vertical dashed line at 0 percentage points: Free Care Card spans +0.6 to +5.0 pp (Ship), Newsletter pop-up spans -1.0 to +3.2 pp (Hold), and Tiny icon tweak spans +0.1 to +0.3 pp (Skip if costly)" class="lesson-diagram">

Compare Fernhill's banner to two example tests relative to `0`:

- **Free Care Card** (`+0.6` to `+5.0 pp`): wholly above `0` and big enough to matter.
- **Newsletter pop-up** (`-1.0` to `+3.2 pp`): crosses `0`, so a loss is still plausible.
- **Tiny icon tweak** (`+0.1` to `+0.3 pp`): beats `0`, yet may be too small to pay for itself.

Each bar is a **95% confidence interval**: a range of true differences compatible with the data, built from a method that captures the true difference in 95 out of 100 repeated experiments.

=== step === concept
## Extract p-Value and CI in R

When you want clean numbers for a slide or report instead of the full `prop.test()` printout, pull those two fields straight out of `ab_test`. Here `$` grabs a named piece from the saved result, `100 *` converts proportions into percentage points, and `as.numeric()` strips an extra confidence-level label R attaches so only the two endpoints print.

```r
# Extract the rounded p-value and 95% CI in percentage points
ab_test <- prop.test(c(296, 240), c(2000, 2000))
round(ab_test$p.value, 4)
#> [1] 0.0107
round(100 * as.numeric(ab_test$conf.int), 2)
#> [1] 0.64 4.96
```

In Fernhill Nursery terms, `0.0107` confirms a gap this big would be rare by chance alone (about 1.1%), and `0.64 4.96` gives the plausible lift as `+0.64` to `+4.96 pp`, matching the rounded `+0.6` to `+5.0 pp` bar on the previous slide.

=== step === tryit
## Test a Second Feature in R

Next month, Fernhill Nursery tests a **Gift Note checkbox** at checkout: 198 orders out of 1,500 visitors with the checkbox, versus 180 orders out of 1,500 visitors on the plain checkout.

Complete `gift_test` using `prop.test()` with `orders` and `visitors`, keeping the Gift Note group first so positive numbers mean the new feature leads. Click Check to inspect the result and verify your code.

```r
# Run a two-proportion test (Gift Note first, control second)
orders <- c(198, 180)
visitors <- c(1500, 1500)
gift_test <- prop.test(____, ____)
gift_test
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*orders[ \\t]*(?:<-|=)[ \\t]*(?:c[ \\t]*[(][ \\t]*198[ \\t]*,[ \\t]*180[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*visitors[ \\t]*(?:<-|=)[ \\t]*(?:c[ \\t]*[(][ \\t]*1500[ \\t]*,[ \\t]*1500[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*gift_test[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?prop\\.test[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:orders|c[ \\t]*[(][ \\t]*198[ \\t]*,[ \\t]*180[ \\t]*[)])[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:visitors|c[ \\t]*[(][ \\t]*1500[ \\t]*,[ \\t]*1500[ \\t]*[)])|n[ \\t]*=[ \\t]*(?:visitors|c[ \\t]*[(][ \\t]*1500[ \\t]*,[ \\t]*1500[ \\t]*[)])[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*(?:orders|c[ \\t]*[(][ \\t]*198[ \\t]*,[ \\t]*180[ \\t]*[)]))(?:[ \\t]*,[ \\t]*(?:correct[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F)|conf\\.level[ \\t]*=[ \\t]*0?\\.95|alternative[ \\t]*=[ \\t]*(?:\"two\\.sided\"|'two\\.sided'))){0,3}[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*((?:orders|visitors|gift_test))[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*gift_test[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\borders\\b(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*orders[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*gift_test[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bvisitors\\b(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*visitors[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Well done. Even though 13.2% beats 12.0% on paper (+1.2 pp), p = 0.3496 and the 95% CI spans -1.2 to +3.6 pp, so the right call is Hold.", "no":"Pass the vector of order counts as the first argument and the vector of visitor totals as the second argument, replacing both ____ blanks."}
::hint The first blank holds the successes (orders), and the second holds the totals (visitors).
::hint Keep orders and visitors assigned as provided, with the two vectors in that exact order inside prop.test().
::solution
```r
# Run a two-proportion test (Gift Note first, control second)
orders <- c(198, 180)
visitors <- c(1500, 1500)
gift_test <- prop.test(orders, visitors)
gift_test
#> 
#> 	2-sample test for equality of proportions with continuity correction
#> 
#> data:  orders out of visitors
#> X-squared = 0.87477, df = 1, p-value = 0.3496
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.0124125  0.0364125
#> sample estimates:
#> prop 1 prop 2 
#>  0.132  0.120 
```

=== step === concept
## Check the Refund Guardrail in R

Now return to the **Free Care Card** test and check the 14-day refund guardrail before shipping: 14 refunds out of 296 banner orders (4.7%) versus 10 refunds out of 240 control orders (4.2%).

```r
# Check the 14-day refund guardrail (Banner vs Control)
refund_test <- prop.test(c(14, 10), c(296, 240))
refund_test
#> 
#> 	2-sample test for equality of proportions with continuity correction
#> 
#> data:  c(14, 10) out of c(296, 240)
#> X-squared = 0.010699, df = 1, p-value = 0.9176
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.03312645  0.04438771
#> sample estimates:
#>     prop 1     prop 2 
#> 0.04729730 0.04166667 
```

Refund rates show no statistically significant difference (`p = 0.92`, though with only 536 total orders the 95% CI is wide, from `3.3` pp fewer banner refunds (`-3.3 pp`) to `4.4` pp more (`+4.4 pp`), so keep watching refunds after launch).

=== step === concept
## Check Profit Against Card Cost

A lift above zero still has to pay for the printed cards. Check the business math on an illustrative 20,000 monthly checkout visitors at \$20 profit per order and \$0.25 per printed card. Start from 2,400 baseline monthly orders (12.0% of 20,000 visitors), since every order receives a printed card:

| Scenario | Extra orders | Extra monthly profit (\$20/order) | Total orders (2,400 + extra) | Card printing (\$0.25/card) |
|---|---|---|---|---|
| Observed lift (+2.8 pp, 2.8% of 20,000) | 560 | \$11,200 | 2,960 | \$740 |
| Low end of 95% CI (+0.64 pp, 0.64% of 20,000) | ~128 | \$2,560 | 2,528 | \$632 |

Even at the cautious low end of the confidence interval, extra monthly profit beats printing cost by roughly four to one.

=== step === concept
## Make the Ship-or-Hold Call

Put the statistical check, guardrail, and business math together to choose a product call:

| Pattern | Typical meaning | Product call |
|---|---|---|
| p below 0.05, CI wholly positive and meaningful, guardrail steady | Real gain worth the cost | **Ship** (Free Care Card: p = 0.011, CI +0.6 to +5.0 pp) |
| p 0.05 or higher, CI crosses 0 | Too noisy to tell | **Hold** (Gift Note: p = 0.35, CI -1.2 to +3.6 pp) |
| p below 0.05, CI tiny or wholly negative, or guardrail worse | Real shift, not worth shipping | **Rethink or skip** |

**Decision: Ship the Free Care Card banner** (and keep watching refunds as post-launch volume grows).

=== step === quiz
## Put the Six Stages in Order

Now that you have walked through every piece at Fernhill Nursery, drag the six stages of an A/B test into the right order from start to finish.

::reorder {"gate":true, "prompt":"Order the six stages of an A/B test from first to last.", "ok":"Clean sweep. Locking the question, hypotheses, and split before collecting data keeps the final ship-or-hold call honest.", "no":"Walk forward in time: plan the metric and hypotheses before splitting visitors, then measure lift, run the statistical check, and decide last."}
- Define the question, primary metric, guardrail, and decision rule
- State the null and alternative hypotheses
- Split visitors at random between control and variant
- Compute the observed lift in percentage points
- Run the statistical check for p-value and 95% confidence interval
- Check guardrails and make the ship or hold decision
::hint Planning happens before any visitor sees the new banner, and guardrails are checked right before shipping.

=== step === quiz
## Match Each Result to Its Product Call

Match each two-group test result (all with flat guardrails) to the clearest product decision.

::match {"gate":true, "prompt":"Match each test result to its decision.", "pairs":[["p = 0.011, 95% CI [+0.6, +5.0] pp","Ship: clear gain above feature cost"],["p = 0.350, 95% CI [-1.2, +3.6] pp","Hold: zero and losses are still plausible"],["p below 0.001, 95% CI [+0.1, +0.3] pp","Skip if costly: real but tiny lift"]],"ok":"All matched. Always read p-value, the confidence interval width, and real-world cost together.", "no":"Check whether zero sits inside the interval first, then check whether the whole interval is big enough to justify the cost."}
::hint An interval crossing zero means Hold; a positive interval too small to pay for itself means Skip if costly.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: prop.test() (Test of Equal or Given Proportions)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html)
- [Kohavi, Tang, and Xu: Trustworthy Online Controlled Experiments](https://experimentguide.com/)
- [Wasserstein and Lazar (2016): The ASA Statement on p-Values](https://www.tandfonline.com/doi/full/10.1080/00031305.2016.1154108)
- [Diez, Cetinkaya-Rundel, and Barr: OpenIntro Statistics (Chapter 6, Two Proportions)](https://www.openintro.org/book/os/)

=== step === complete
## You Ran a Full A/B Test

You walked Fernhill Nursery's Free Care Card test across all six stages: question and guardrail, null and alternative hypotheses, random 50/50 split, observed lift, statistical check, and a clear ship decision. You also ran `prop.test()` yourself on the Gift Note test, read its p-value and 95% confidence interval, and spotted why a +1.2 pp bump can still be a Hold.

Next up in this course, you will look closely at who or what gets flipped into A or B so visitors in the same household, account, or team do not contaminate each other's results.
