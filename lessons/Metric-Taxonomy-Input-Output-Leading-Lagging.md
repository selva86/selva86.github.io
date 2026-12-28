---
title: "Product Metric Design Lesson 1: Metric Taxonomy: Input, Output, Leading, Lagging"
description: "Sort any product metric by control (input vs output) and speed (leading vs lagging), then compare early signals against 6-month retention in R."
catalog_blurb: "Separate team levers, early signals, and lagging retention outcomes."
post_type: "LESSON"
curriculum_id: "3.20.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-metrics"
course_title: "Product Metric Design"
course_lesson: "1"
course_total: "9"
course_landing: "Product-Metric-Design-Course.html"
course_prev: ""
course_next: "The-Overall-Evaluation-Criterion.html"
target_minutes: "12"
---

=== step === cover
## Metric Taxonomy: Input, Output, Leading, Lagging

<img src="www/lesson-scenes/Metric-Taxonomy-Input-Output-Leading-Lagging.webp" alt="Editorial illustration of an hourglass filled with oversized amber coffee beans on top funneling down to a small cluster of green beans surviving at the bottom" class="lesson-scene-img">

**BeanPost** sells a monthly specialty coffee subscription. One spring, to win more new customers, the team bumped its welcome offer from **10% off** the first box to **50% off** on separate 10,000-email launch lists.

Within two weeks, **first-box trial orders** jumped from **400** to **750**, nearly double. The weekly dashboard looked green, so the team kept running the bigger discount.

Six months later, **6-month renewal** (share still paying full price at month 6) fell from **55%** to **24%**. Out of 750 bargain signups, only **180** stayed, fewer than the **220** from the 10% offer. Why did a dashboard full of rising numbers hide a shrinking subscriber base?

=== step === concept
## Axis 1: What You Control vs What Happens

Look at four numbers from BeanPost's launch dashboard and ask one question: who sets each value?

| Metric | Example value | Who sets it? |
|---|---|---|
| First-box discount offered | 50% | Team sets it in checkout |
| Promo emails sent | 10,000 | Team clicks send |
| First-box trial orders | 750 | Shoppers decide to buy |
| Active payers at month 6 | 180 | Customers decide to stay |

That split gives you the first axis of the taxonomy:

- **Input metric**: a lever, effort, or setting the team controls directly. You can raise or lower it tomorrow morning in a planning meeting.
- **Output metric**: a result produced by users or the business. You can only influence it indirectly by changing inputs.

Rising inputs always feel productive because the team is visibly busy. Confusing an input with an output makes it easy to mistake turning a dial for delivering value.

=== step === quiz
## Quick Check: Input or Output?

Which of these BeanPost metrics are **input metrics** (directly controlled by the team)? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. The team picks the email volume and discount percentage directly. Opens and renewals depend on how customers respond.", "no":"Check who makes the final choice. The team controls what it sends and charges, while customers decide whether to open an email or keep paying."}
- Number of welcome emails sent each week
- Share of shoppers who open a welcome email
- First-box discount percentage offered at checkout
- 6-month subscription renewal rate
::hint Ask: could the team set this exact number tomorrow without waiting for any customer to act?

=== step === concept
## Axis 2: Fast Signals vs Slow Measures

Now ask a completely different question about timing: how long does it take to move, finish, or settle?

| Metric | Typical wait |
|---|---|
| First-box discount offered | Day 1 |
| First-box trial orders | 1 to 2 weeks |
| Annual bag redesign shipped | 6 to 12 months |
| 6-month renewal rate | 6 months |

That timing split gives you the second axis:

- **Leading metric**: moves quickly (days or weeks) and gives an early clue about where things may head.
- **Lagging metric**: moves slowly (months or quarters) and tracks a long project or an outcome only after it finishes or settles.

Lagging output metrics are the hardest to fake because customers have already voted with repeat payments. Still, waiting six months to catch a bad offer is expensive, which is why teams also watch fast leading signals.

=== step === concept
## Two Independent Axes, Four Quadrants

A common mistake is treating "input" as a synonym for "leading," and "output" as a synonym for "lagging." They are **independent questions**, so combining them creates four distinct quadrants.

<img src="www/lesson-diagrams/Metric-Taxonomy-Input-Output-Leading-Lagging/metric-2x2-matrix.svg" alt="Two-by-two grid separating Input versus Output horizontally and Leading versus Lagging vertically, with BeanPost coffee subscription examples in each quadrant" class="lesson-diagram">

Notice the two quadrants people forget most often:

- **Output + Leading** (such as first-box trial orders or week-1 welcome brew-guide opens): customers control whether they open the guide, so it is an output, yet it shows up within days or weeks.
- **Input + Lagging** (such as a new roast line built and launched or an annual bag redesign shipped): the team directly builds and ships it, so it is an input, yet it takes months to finish.

Keeping both axes separate stops you from assuming every fast signal is a lever, or every slow metric is a business result.

=== step === quiz
## Sort Four Metrics Into the Grid

Match each BeanPost metric to the quadrant it belongs in.

::match {"gate":true, "prompt":"Pair each metric with its control and timing quadrant.", "pairs":[["Discount coupon percentage","Input + Leading"],["Annual bag redesign shipped","Input + Lagging"],["Week-1 brew-guide opens","Output + Leading"],["6-month renewal rate","Output + Lagging"]], "ok":"All four match cleanly. Separating control (team vs customer) from timing (days vs months) puts each metric in its exact cell.", "no":"Classify one axis at a time. First check whether the team sets the number (Input) or customers decide (Output), then check days or weeks (Leading) versus months (Lagging)."}
::hint Week-1 brew-guide opens happen fast, but customers choose whether to open the guide. An annual redesign is team-controlled, but takes months to ship.

=== step === quiz
## Lock In the Two-Axis Rule

Complete the sentence so it captures why the two axes are independent.

::fill-blank {"gate":true, "prompt":"Input vs output asks who ___ the metric, while leading vs lagging asks how ___ the metric responds.", "blanks":["controls","fast"], "bank":["controls","fast","computes","loudly","pays","cleanly"], "ok":"Exactly. One axis checks control (team versus customer) and the other checks speed (days versus months).", "no":"Look at the contrast between the two questions: who has direct agency over the number, and how quickly it moves after a change."}
::hint Think back to the 2x2 grid headers: the horizontal label asks who sets the number, and the vertical label measures delay.

=== step === concept
## One Trap Across Six Coffee Offers

Now let us put those two axes side by side in R to see why BeanPost's dashboard hid the drop.

BeanPost ran the same 10,000-email launch across six discount cohorts (groups of signups from each offer), from `0%` off to `50%` off. The data frame pairs `discount_pct` (Input + Leading), `trial_orders` (Output + Leading), and `m6_renewal_rate` (Output + Lagging).

It then multiplies `trial_orders` by `m6_renewal_rate` to compute `m6_active`: customers still paying full price at month 6.

```r
# Build BeanPost's six discount cohorts (groups of signups from each offer) and count month-6 payers
cohorts <- data.frame(
  discount_pct = c(0, 10, 20, 30, 40, 50),
  trial_orders = c(300, 400, 500, 600, 680, 750),
  m6_renewal_rate = c(0.65, 0.55, 0.46, 0.36, 0.30, 0.24)
)
cohorts$m6_active <- cohorts$trial_orders * cohorts$m6_renewal_rate
cohorts
#>   discount_pct trial_orders m6_renewal_rate m6_active
#> 1            0          300            0.65       195
#> 2           10          400            0.55       220
#> 3           20          500            0.46       230
#> 4           30          600            0.36       216
#> 5           40          680            0.30       204
#> 6           50          750            0.24       180
```

Across the six rows, `trial_orders` climbs from **300** to **750** while `m6_renewal_rate` falls from **0.65** to **0.24**. Their product, `m6_active`, peaks at **230** paying subscribers at 20% off, then shrinks to **180** at 50% off.

=== step === concept
## Watching the Two Outcomes Diverge

Putting the fast volume count beside the settled month-6 count makes the reversal jump off the page.

<img src="www/lesson-diagrams/Metric-Taxonomy-Input-Output-Leading-Lagging/discount-divergence.svg" alt="Two side-by-side bar charts across discount levels from 0 to 50 percent: first-box trial orders rise steadily from 300 to 750, while subscribers still paying at month 6 peak at 230 at 20 percent off and fall to 180 at 50 percent off" class="lesson-diagram">

Going from `10%` off to `50%` off lifted `trial_orders` by **+350** (`+87.5%`, from 400). Yet `m6_active` peaked at **230** at `20%` off and fell to **180** at `50%` off, leaving **40 fewer** paying subscribers than the `10%` baseline (220).

=== step === widget
## Explore Renewal Rate as Discount Climbs

The subscriber drop you just saw comes from the renewal rate underneath it. Here we plot `m6_renewal_pct` (`m6_renewal_rate * 100`), written as a percentage from `65` down to `24`, against the fast **Input + Leading** lever (`discount_pct`).

Switch between **bar**, **line**, and **point** to watch `m6_renewal_pct` step steadily down from **65%** at 0% off to **24%** at 50% off. Press **Run** to render the live R plot in the page.

::widget chart-plotter {"data":[{"x":0,"y":65},{"x":10,"y":55},{"x":20,"y":46},{"x":30,"y":36},{"x":40,"y":30},{"x":50,"y":24}],"geoms":["bar","line","point"],"x":"discount_pct","y":"m6_renewal_pct"}

In `point` view, the six points hug a nearly straight downward line: every jump in the discount lever pulls the 6-month renewal rate sharply lower, consistent with deeper coupons attracting bargain hunters who leave once full price begins.

=== step === quiz
## Estimate the Net Change in Active Subscribers

Moving from `10%` off to `50%` off raised first-box trial orders by **+87.5%**. Slide to estimate the percent change in subscribers still paying at month 6 (dropping from **220** down to **180**).

::slider-guess {"gate":true, "min":-50, "max":50, "step":1, "start":0, "answer":-18, "tol":3, "label":"Percent change in month-6 active payers (220 to 180)", "unit":" %", "ok":"Close to exact. (180 - 220) / 220 is -18.2%, so almost doubling early orders ended up shrinking the paying base by nearly a fifth.", "no":"Subtract the starting value (220) from the ending value (180), divide by 220, and multiply by 100. Because active payers fell, the answer is negative."}
::hint Losing 40 out of 220 subscribers is a drop just under one fifth (-20%).

=== step === concept
## Comparing Fast and Slow Metrics With Subsetting

In R, you can spot this kind of split quickly by grouping cohorts into mild offers (`0%` to `20%`) and steep offers (`30%` to `50%`), then comparing `mean()` on both the fast count and the lagging count (using `round(..., 1)` to display one decimal place).

```r
# Compare mild discounts (0% to 20%) with steep discounts (30% to 50%)
cohorts <- data.frame(
  discount_pct = c(0, 10, 20, 30, 40, 50),
  trial_orders = c(300, 400, 500, 600, 680, 750),
  m6_renewal_rate = c(0.65, 0.55, 0.46, 0.36, 0.30, 0.24)
)
cohorts$m6_active <- cohorts$trial_orders * cohorts$m6_renewal_rate
mild <- cohorts[cohorts$discount_pct <= 20, ]
steep <- cohorts[cohorts$discount_pct >= 30, ]
round(c(
  mild_trials = mean(mild$trial_orders),
  steep_trials = mean(steep$trial_orders),
  mild_active = mean(mild$m6_active),
  steep_active = mean(steep$m6_active)
), 1)
#>  mild_trials steep_trials  mild_active steep_active 
#>        400.0        676.7        215.0        200.0
```

Steep discounts averaged **676.7** trial orders (`69.2%` higher than **400.0**), yet delivered only **200.0** month-6 payers on average, **15 fewer** than the **215.0** from mild offers.

=== step === quiz
## Predict the High-Discount Cohort Check

What month-6 active average does positional indexing (`4:6`) return across the `30%`, `40%`, and `50%` rows?

::predict {"correct":2, "gate":true, "code":"m6_active <- c(195, 220, 230, 216, 204, 180)\nmean(m6_active[4:6])", "ok":"Correct. Positions 4 through 6 are 216, 204, and 180, whose average is exactly 200.", "no":"Look at the last three values only: 216, 204, and 180. Their average sits well below 215 and far below the trial-order mean of 677."}
- 215
- 200
- 230
- 677
::hint Add 216 + 204 + 180 and divide by 3.

=== step === tryit
## Practice: Compute Month-6 Active Payers

Finish the two blanks below so R builds `cohorts$m6_active` (multiplying `trial_orders` by `m6_renewal_rate`) and stores the average of `m6_active` for steep discounts (`discount_pct >= 30`) in `steep_mean`, using `mean()`. Click **Check** to verify your code.

```r
# Compute month-6 active payers and average them for steep discounts (30% to 50%)
cohorts <- data.frame(
  discount_pct = c(0, 10, 20, 30, 40, 50),
  trial_orders = c(300, 400, 500, 600, 680, 750),
  m6_renewal_rate = c(0.65, 0.55, 0.46, 0.36, 0.30, 0.24)
)
cohorts$m6_active <- ____
steep_mean <- ____
steep_mean
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:cohorts[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*cohorts|cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D|\\x5B[^\\]\\n]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D)[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D|\\x5B[^\\]\\n]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D)|steep[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:steep|cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D|\\x5B[^\\]\\n]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D))|steep_mean[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:steep_mean|steep|cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D|\\x5B[^\\]\\n]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D)))[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:,[ \\t]*)?(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D)[ \\t]*(?:<-|=)[ \\t]*(?:cohorts(?:\\$trial_orders|\\x5B\\x5B[ \\t]*(?:\"trial_orders\"|\\x27trial_orders\\x27)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*,[ \\t]*(?:\"trial_orders\"|\\x27trial_orders\\x27)[ \\t]*\\x5D)[ \\t]*\\*[ \\t]*cohorts(?:\\$m6_renewal_rate|\\x5B\\x5B[ \\t]*(?:\"m6_renewal_rate\"|\\x27m6_renewal_rate\\x27)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*,[ \\t]*(?:\"m6_renewal_rate\"|\\x27m6_renewal_rate\\x27)[ \\t]*\\x5D)|cohorts(?:\\$m6_renewal_rate|\\x5B\\x5B[ \\t]*(?:\"m6_renewal_rate\"|\\x27m6_renewal_rate\\x27)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*,[ \\t]*(?:\"m6_renewal_rate\"|\\x27m6_renewal_rate\\x27)[ \\t]*\\x5D)[ \\t]*\\*[ \\t]*cohorts(?:\\$trial_orders|\\x5B\\x5B[ \\t]*(?:\"trial_orders\"|\\x27trial_orders\\x27)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*,[ \\t]*(?:\"trial_orders\"|\\x27trial_orders\\x27)[ \\t]*\\x5D)|with[ \\t]*[(][ \\t]*cohorts[ \\t]*,[ \\t]*(?:trial_orders[ \\t]*\\*[ \\t]*m6_renewal_rate|m6_renewal_rate[ \\t]*\\*[ \\t]*trial_orders)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steep_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(]\\s*(?:cohorts(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*\\x5B[ \\t]*(?:(?:cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D))|4[ \\t]*:[ \\t]*6|c[(][ \\t]*(?:4[ \\t]*:[ \\t]*6|4[ \\t]*,[ \\t]*5[ \\t]*,[ \\t]*6)[ \\t]*[)])[ \\t]*\\x5D|cohorts[ \\t]*\\x5B[ \\t]*(?:(?:cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D))|4[ \\t]*:[ \\t]*6|c[(][ \\t]*(?:4[ \\t]*:[ \\t]*6|4[ \\t]*,[ \\t]*5[ \\t]*,[ \\t]*6)[ \\t]*[)])[ \\t]*,[ \\t]*(?:\\x5D(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D)|(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D)|subset[ \\t]*[(][ \\t]*cohorts[ \\t]*,[ \\t]*(?:discount_pct[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*discount_pct)[ \\t]*[)](?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D))(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]|with[ \\t]*[(]\\s*cohorts\\s*,\\s*(?:base::)?mean[ \\t]*[(]\\s*m6_active[ \\t]*\\x5B[ \\t]*(?:(?:discount_pct[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*discount_pct)|4[ \\t]*:[ \\t]*6|c[(][ \\t]*(?:4[ \\t]*:[ \\t]*6|4[ \\t]*,[ \\t]*5[ \\t]*,[ \\t]*6)[ \\t]*[)])[ \\t]*\\x5D(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steep[ \\t]*(?:<-|=)[ \\t]*(?:cohorts[ \\t]*\\x5B[ \\t]*(?:(?:cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*cohorts(?:\\$discount_pct|\\x5B\\x5B[ \\t]*(?:\"discount_pct\"|\\x27discount_pct\\x27)[ \\t]*\\x5D\\x5D))|4[ \\t]*:[ \\t]*6|c[(][ \\t]*(?:4[ \\t]*:[ \\t]*6|4[ \\t]*,[ \\t]*5[ \\t]*,[ \\t]*6)[ \\t]*[)])[ \\t]*,[ \\t]*\\x5D|subset[ \\t]*[(][ \\t]*cohorts[ \\t]*,[ \\t]*(?:discount_pct[ \\t]*(?:>=[ \\t]*30|>[ \\t]*20|%in%[ \\t]*c[(][ \\t]*30[ \\t]*,[ \\t]*40[ \\t]*,[ \\t]*50[ \\t]*[)])|(?:30[ \\t]*<=|20[ \\t]*<)[ \\t]*discount_pct)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steep_mean[ \\t]*(?:<-|=)[ \\t]*(?:base::)?mean[ \\t]*[(]\\s*steep(?:\\$m6_active|\\x5B\\x5B[ \\t]*(?:\"m6_active\"|\\x27m6_active\\x27)[ \\t]*\\x5D\\x5D)(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Spot on. Multiplying trial orders by the 6-month renewal rate exposes the hidden drop, and averaging the 30% to 50% offers returns 200 retained payers per launch.","no":"Multiply cohorts$trial_orders by cohorts$m6_renewal_rate to create cohorts$m6_active first, then assign steep_mean using mean() over rows where cohorts$discount_pct is at least 30."}
::hint For the first blank, multiply the two existing columns: `cohorts$trial_orders` and `cohorts$m6_renewal_rate`.
::hint For the second blank, subset `cohorts$m6_active` with `[cohorts$discount_pct >= 30]` inside `mean()`.
::solution
```r
# Compute month-6 active payers and average them for steep discounts (30% to 50%)
cohorts <- data.frame(
  discount_pct = c(0, 10, 20, 30, 40, 50),
  trial_orders = c(300, 400, 500, 600, 680, 750),
  m6_renewal_rate = c(0.65, 0.55, 0.46, 0.36, 0.30, 0.24)
)
cohorts$m6_active <- cohorts$trial_orders * cohorts$m6_renewal_rate
steep_mean <- mean(cohorts$m6_active[cohorts$discount_pct >= 30])
steep_mean
#> [1] 200
```

=== step === concept
## Reading All Three Roles on One Dashboard

Stepping back from R to the weekly dashboard, teams track project-based **Input + Lagging** milestones (like shipping an annual bag redesign) on a roadmap. They then place the remaining three ongoing roles side by side so no one mistakes motion for value:

| Quadrant | BeanPost example | What goes wrong if it sits alone |
|---|---|---|
| Input + Leading | First-box discount %, promo emails | Celebrates effort with zero proof of demand |
| Output + Leading | Trial orders, week-1 brew-guide opens | Rewards fast clicks that may vanish at full price |
| Output + Lagging | 6-month renewal rate, active payers | Shows truth, but arrives months too late to steer |

When an input goes up and a fast leading metric climbs with it, hold off on declaring victory until the lagging outcome confirms customers actually kept receiving value.

=== step === quiz
## Catch the Misleading Metric Before It Costs You

An audiobook club starts sending daily push alerts to every member. Week-1 app opens jump **40%**. Which dashboard pairing best protects the team from shipping a change that annoys listeners into canceling later?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Yes. Pairing a fast output (week-1 app opens) with a lagging value outcome (6-month paid renewals) catches changes that spark clicks today while eroding retention later.", "no":"Pairing two inputs or two fast leading metrics leaves you blind to long-term cancellations, while dropping fast signals altogether leaves you waiting months to notice any change."}
- Daily push alerts sent alongside weekly push alerts sent
- Week-1 app opens alongside day-1 notification clicks
- Week-1 app opens alongside 6-month paid renewals
- Annual revenue only, with all early activity removed
::hint Look for the option that pairs one fast user signal (Output + Leading) with one durable value result (Output + Lagging).

=== step === concept
## References

::prose-only the sources are text, not a visual

- Bryar, C. and Carr, B. (2021). [Input Metrics for Business Growth](https://workingbackwards.com/input-metrics-for-business-growth-a-guide-to-defining-and-measuring-key-drivers/), Working Backwards.
- Amplitude. [The North Star Playbook](https://amplitude.com/north-star), linking fast product inputs to durable customer outcomes.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://experimentguide.com/), companion guide on short-term metrics versus long-term business value.
- [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law), Wikipedia, on why pushing a single fast measure can break the outcome it was meant to track.

=== step === complete
## You Can Separate Activity From Value

You can now classify any product metric along two independent axes: **control** (input vs output) and **speed** (leading vs lagging), keeping all four quadrants distinct.

You also used R to put fast-moving offer and order metrics beside their lagging retention outcome and catch a growth push that nearly doubled two-week trial orders (400 to 750, +87.5%) while shrinking the month-6 subscriber base.

Next up, you will learn how teams combine short-term signals into one balanced evaluation criterion so decisions stay fast without sacrificing long-term value.
