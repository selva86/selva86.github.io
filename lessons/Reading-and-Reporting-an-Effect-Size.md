---
title: "Decision Making and Communication Lesson 1: Reading and Reporting an Effect Size"
slug: "Reading-and-Reporting-an-Effect-Size"
description: "Learn to turn A/B test results into absolute change (pp), relative lift (%), 95% confidence bounds, and annualized profit readouts in R."
post_type: "LESSON"
curriculum_id: "3.100.1"
webr: true
mathjax: true
lesson_access: "free"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "1"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: ""
course_next: "Statistical-and-Practical-Significance.html"
target_minutes: "12"
catalog_blurb: "Translate A/B results into honest absolute, relative, uncertainty, and business readouts."
---

=== step === cover
## Reading and Reporting an Effect Size

<img src="www/lesson-scenes/Reading-and-Reporting-an-Effect-Size.webp" alt="A tilted two-pan balance scale: on the raised left pan, a magnifying glass enlarges a single small kraft shipping box, while four emerald-green shipping boxes weigh down the right pan." class="lesson-scene-img">

**Wayfarer Packs**, an online travel-backpack shop, just finished two A/B tests with 10,000 shoppers in control and 10,000 in treatment for each test.

The team summary declares an easy winner: the **Back-in-stock alert email** raised conversion by **+40%**, while the **Cart shipping estimate** raised conversion by only **+8%**. Engineering only has time to ship one change this quarter.

Before you commit the team to the email tweak, ask what those two percentages leave out: how can a +8% win bring in far more orders and profit than a +40% win?

=== step === concept
## Start with the raw conversion rates

Headline percentages hide where each test started. Put both Wayfarer Packs experiments side by side with their actual order counts and starting rates.

| Experiment | Visitors per group | Control orders (rate) | Treatment orders (rate) |
|---|---|---|---|
| A: Back-in-stock alert email | 10,000 | 200 (2.0%) | 280 (2.8%) |
| B: Cart shipping estimate | 10,000 | 3,000 (30.0%) | 3,240 (32.4%) |

The alert email moved from 2.0% to 2.8% (+0.8 percentage points, pp), gaining 80 orders inside the test. The cart estimate moved from 30.0% to 32.4% (+2.4 pp), gaining 240 orders inside the same test size.

Drawing both pairs on one shared vertical scale makes the difference hard to miss.

<img src="www/lesson-diagrams/Reading-and-Reporting-an-Effect-Size/absolute-vs-relative.svg" alt="Bar chart on a shared 0 to 36 percent axis comparing Wayfarer Packs Alert email rising from 2.0 to 2.8 percent (+0.8 pp, +40 percent relative) against Cart shipping estimate rising from 30.0 to 32.4 percent (+2.4 pp, +8 percent relative)." class="lesson-diagram">

The tiny alert bars barely creep up, yet their jump is a large fraction of 2.0%. The tall cart bars step up three times as far, yet that step looks small next to 30.0%.

=== step === concept
## Two ways to report the same jump

Every rate change can be reported in two different units:

- **Absolute change (percentage points, pp):** treatment rate minus control rate. Simple subtraction keeps the true size of the jump intact (`2.8% - 2.0% = +0.8 pp`, `32.4% - 30.0% = +2.4 pp`).
- **Relative lift (percent change, %):** absolute change divided by the control rate. Division turns the jump into a share of where you started (`0.8 / 2.0 = 0.40 (+40.0%)`, `2.4 / 30.0 = 0.08 (+8.0%)`).

Headlines love relative lift because +40% sounds dramatic. The trap is that a tiny baseline (2.0%) makes a modest gain look huge, while a high baseline (30.0%) makes a much bigger gain look modest.

In R, compute both quantities directly from the order counts (`rbind` stacks the vectors as labeled rows, and `round(..., 1)` keeps one decimal place):

```r
# Compare absolute change (pp) and relative lift (%) for both experiments
p1 <- c(alert = 200 / 10000, cart = 3000 / 10000)
p2 <- c(alert = 280 / 10000, cart = 3240 / 10000)

abs_pp <- (p2 - p1) * 100
rel_pct <- (p2 - p1) / p1 * 100
round(rbind(control_pct = p1 * 100, treat_pct = p2 * 100, abs_pp, rel_pct), 1)
#>             alert cart
#> control_pct   2.0 30.0
#> treat_pct     2.8 32.4
#> abs_pp        0.8  2.4
#> rel_pct      40.0  8.0
```

Read `abs_pp` and `rel_pct` together: Alert A beats Cart B on relative lift (40.0% vs 8.0%), while Cart B triples Alert A on absolute change (2.4 pp vs 0.8 pp).

=== step === quiz
## Quick check: predict the relative lift

A newsletter signup form rises from a 5% control rate to a 6% treatment rate. Read this short R snippet and predict the number it prints.

::predict {"correct":2, "gate":true, "code":"p_ctrl <- 0.05; p_trt <- 0.06; (p_trt - p_ctrl) / p_ctrl * 100", "ok":"Spot on. The jump is +1 percentage point (0.06 - 0.05 = 0.01), and 0.01 divided by the 0.05 baseline is 0.20, or +20% relative lift.", "no":"First subtract control from treatment to get the absolute jump (0.01), then divide by the control rate (0.05) and multiply by 100."}
- 1
- 20
- 16.7
- 10
::hint Subtraction gives 0.01 (1 percentage point), not the final relative lift.
::hint Divide by the control baseline 0.05, not the treatment rate 0.06.

=== step === quiz
## Quick check: name the two units

Fill in the blanks so the rule distinguishes subtraction from division.

::fill-blank {"gate":true, "prompt":"Subtracting control from treatment gives the ___, measured in ___, whereas dividing that gap by the control rate gives the ___.", "blanks":["absolute change","percentage points","relative lift"], "bank":["absolute change","percentage points","relative lift","sample size","baseline rate"], "ok":"Exactly right. Subtraction yields absolute change in percentage points (pp); dividing by the control rate yields relative lift (%).", "no":"Match subtraction to the raw difference unit (pp) and division by control to the proportional lift (%)."}
::hint The first two blanks go together: the quantity found by subtracting rates and the unit abbreviated pp.
::hint The third blank describes the jump as a fraction of the control rate.

=== step === concept
## Even on equal traffic, absolute change decides the winner

Rate changes are only half the story. Teams ship changes for extra completed orders.

To isolate the role of the baseline rate, pretend both Wayfarer Packs flows saw the exact same **50,000** visitors per year: Alert A at **+0.8 pp (0.008, +40% relative)** and Cart B at **+2.4 pp (0.024, +8% relative)**. Multiplying each absolute change (as a decimal proportion, not percentage points) by 50,000 gives the extra orders per year.

```r
# Extra annual orders if both flows received 50,000 visitors
same_traffic <- 50000
extra_orders <- c(alert = 0.008, cart = 0.024) * same_traffic
extra_orders
#> alert  cart 
#>   400  1200 
```

Even with identical yearly traffic, the cart estimate adds **1,200** extra orders while the alert email adds **400**. That 3-to-1 edge comes straight from the 3-to-1 gap in absolute change (`2.4 pp` vs `0.8 pp`), proving that relative lift alone cannot reliably rank two options with different baselines.

=== step === concept
## Scaling to real annual traffic and profit

In reality, the two flows do not see the same yearly traffic. Wayfarer Packs sends **50,000** back-in-stock alert emails per year, while **200,000** shoppers visit the cart page per year.

Each completed backpack order earns **\$50** in contribution profit (revenue minus product and shipping costs). Multiply the absolute change (as a decimal proportion) by annual visitors to get incremental orders, then multiply by \$50 to get incremental profit.

| Experiment | Absolute change | Annual visitors | Extra orders/yr | Profit/yr (at \$50/order) |
|---|---|---|---|---|
| A: Alert email | +0.8 pp (0.008) | 50,000 | 400 | \$20,000 |
| B: Cart estimate | +2.4 pp (0.024) | 200,000 | 4,800 | \$240,000 |

Here is the same calculation in R from the raw order counts (200 to 280 of 10,000 for Alert A; 3,000 to 3,240 of 10,000 for Cart B), where `data.frame` displays both vectors side by side as clean columns:

```r
# Annualize incremental orders and profit using real yearly traffic
abs_diff <- c(alert = 280 / 10000 - 200 / 10000, cart = 3240 / 10000 - 3000 / 10000)
annual_n <- c(alert = 50000, cart = 200000)
value_per_order <- 50

annual_orders <- abs_diff * annual_n
annual_profit <- annual_orders * value_per_order
data.frame(annual_orders, annual_profit)
#>       annual_orders annual_profit
#> alert           400         20000
#> cart           4800        240000
```

The "+8%" cart winner is worth **\$240,000 per year**, which is 12 times the **\$20,000 per year** from the "+40%" email headline.

=== step === quiz
## Quick check: estimate annual extra orders

Suppose a checkout tweak lifts conversion by **+0.5 pp** (0.005) on a page that receives **100,000** visitors per year. Slide to estimate how many extra orders it adds each year.

::slider-guess {"gate":true, "min":0, "max":1000, "step":25, "start":250, "answer":500, "tol":50, "label":"Extra orders per year (+0.5 pp on 100,000 visitors)", "unit":" orders", "ok":"Nice. Convert +0.5 pp to the decimal 0.005, then multiply by 100,000 visitors to get 500 extra orders per year.", "no":"Watch the decimal place: 1% is 0.01, so 0.5% (+0.5 pp) is 0.005, not 0.05."}
::hint Start with 1% of 100,000, which is 1,000 orders.
::hint Half of 1% (+0.5 pp) is half of 1,000.

=== step === concept
## Why a single point estimate can still mislead

So far we treated +0.8 pp and +2.4 pp as exact truth. Because each test is only a finite sample of shoppers, another run would give a slightly different number.

A **95% confidence interval (CI)** adds the missing precision check: it shows the range of true effects that stay consistent with the sample data. (If you repeated the same test procedure many times, 95% of those intervals would contain the true difference.)

To see why that matters, add a small third test from Wayfarer Packs: **C: Mobile gift-note pilot**, which had only **500** shoppers per group instead of 10,000. Control recorded 20 orders (4.0%) and treatment recorded 30 orders (6.0%). Its headline is **+50% relative lift** (+2.0 pp), even bigger than Alert A's +40%.

<img src="www/lesson-diagrams/Reading-and-Reporting-an-Effect-Size/ci-forest-comparison.svg" alt="Horizontal forest plot of absolute change in percentage points with 95 percent confidence intervals: Alert email +0.80 pp [+0.38, +1.22], Cart estimate +2.40 pp [+1.12, +3.68], and Mobile gift-note pilot +2.00 pp [-0.70, +4.70] crossing zero." class="lesson-diagram">

In this **forest plot** (we will compute these exact bounds in the next few slides), look at where each whisker (interval bar) sits:

- **Alert A** (+0.38 to +1.22 pp) and **Cart B** (+1.12 to +3.68 pp) both sit entirely above zero.
- **Gift-note pilot C** (-0.70 to +4.70 pp) stretches far across the dashed **0 pp** line. The same data could reflect a small drop (-0.70 pp) or a huge win (+4.70 pp), so shipping on "+50%" alone is guesswork.

=== step === concept
## How one shopper creates spread

On that forest plot, two things control how wide a group's interval stretches: its sample size `n` and its conversion rate `p` (with non-conversion rate `1 - p`).

Code each shopper as a buyer (`1`) or non-buyer (`0`). For Pilot C's control rate (`p = 0.04`), a buyer sits `1 - 0.04 = +0.96` above `p`, and a non-buyer sits `0 - 0.04 = -0.04` below `p`.

Weighting those plain gaps by each outcome's share gives the average gap per shopper, which cancels out: `0.04 * 0.96 + 0.96 * (-0.04) = 0`.

Squaring each gap turns `-0.04` into `(-0.04)^2 = 0.04^2`, so positive and negative gaps do not cancel. Factoring out `0.04 * 0.96` gives the per-shopper average squared spread:

- **Pilot C** (`p = 0.04`): `0.04 * 0.96^2 + 0.96 * 0.04^2 = 0.04 * 0.96 * (0.96 + 0.04) = 0.0384`
- **Any rate** (`p`): `p * (1 - p)^2 + (1 - p) * p^2 = p * (1 - p) * ((1 - p) + p) = p * (1 - p)`

Keeping this spread in squared units (variance) also lets us add independent groups' variances directly in the steps ahead.

=== step === concept
## Why 4% spreads wider per shopper than 2%

That per-shopper average squared gap `p * (1 - p)` peaks at 50% (half buy, half do not) and shrinks near 0% or 100%:

| Conversion rate (`p`) | Non-conversion (`1 - p`) | Per-shopper squared spread (`p * (1 - p)`) |
|---|---|---|
| 50% (most unpredictable) | `0.50` | `0.50 * 0.50 = 0.25` |
| 4% (Pilot C control) | `0.96` | `0.04 * 0.96 = 0.0384` |
| 2% (Alert A control) | `0.98` | `0.02 * 0.98 = 0.0196` |

Notice that Pilot C's 4% rate already has nearly twice the per-shopper squared spread of Alert A's 2% rate (`0.0384` vs `0.0196`).

=== step === quiz
## Quick check: which conversion rate spreads widest?

Holding sample size equal, which conversion rate has the largest per-shopper squared spread `p * (1 - p)`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. At 50 percent, half of shoppers buy and half do not, giving 0.50 times 0.50 = 0.25, far larger than 0.0384 at 4 percent or 0.0196 at 2 percent.", "no":"Compare the three products: 0.02 times 0.98 = 0.0196, 0.04 times 0.96 = 0.0384, and 0.50 times 0.50 = 0.25."}
- 2% (Alert A)
- 4% (Pilot C)
- 50% (half buy, half do not)
::hint Compute p times (1 - p) for 0.02, 0.04, and 0.50 and pick the largest product.

=== step === concept
## Why smaller samples swing wider: sampling variance

When you average `n` independent shoppers' `1`/`0` codes, random highs and lows partially offset one another. For an average of `n` independent observations, squared spread shrinks by a factor of `n` (so 4 times as many shoppers cuts squared spread to one-fourth and its square root in half), giving `p(1 - p) / n` for the group's sample rate:

| Group | Rate and size | Formula and result |
|---|---|---|
| Alert A control | `p = 0.02`, `n = 10,000` | `0.02 * 0.98 / 10000 = 0.00000196` |
| Pilot C control | `p = 0.04`, `n = 500` | `0.04 * 0.96 / 500 = 0.0000768` |

Pilot C's result is about **39 times larger** than Alert A's: having 20 times fewer shoppers (`500` vs `10,000`) accounts for a 20x jump, and Pilot C's higher rate (`4%` vs `2%`) nearly doubles `p(1 - p)` on top of that.

Statisticians call `p(1 - p) / n` the **sampling variance** of a rate. Next, we add control and treatment's variances together, then take the square root.

=== step === quiz
## Quick check: sample size and variance

If you hold a group's conversion rate steady and double its sample size n from 500 to 1,000, what happens to its sampling variance p(1 - p) / n?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because n sits in the denominator of p(1 - p) / n, doubling n cuts the sampling variance in half.", "no":"Check where n sits in p(1 - p) / n: dividing the same numerator by a number twice as large makes the result smaller, not larger."}
- It doubles
- It is cut in half
- It stays the same
::hint Look at where n appears in the fraction p(1 - p) / n: numerator or denominator?

=== step === concept
## Combining two variances into Alert A's standard error

Now put both groups of Alert A together. Control had `200 / 10,000 = 0.02` (sampling variance `0.00000196`), and treatment had `280 / 10,000 = 0.028` (sampling variance `0.028 * 0.972 / 10000 = 0.0000027216`).

A random low in control and a random high in treatment push the gap in the same direction, so independent variances add directly even when subtracting `p2 - p1`:

- **Summed variance:** `0.00000196 + 0.0000027216 = 0.0000046816`
- **Square root (back to the rate scale):** `0.002164`
- **Multiply by 100 (percentage points):** **0.2164 pp** (about **0.22 pp**)

In general, for control rate `p1` (size `n1`) and treatment rate `p2` (size `n2`), that combined spread is the **standard error (SE)** around `diff = p2 - p1` (variances add directly under the square root; raw SEs do not):

$$\text{SE} = \sqrt{\frac{p_1(1 - p_1)}{n_1} + \frac{p_2(1 - p_2)}{n_2}}$$

- **Control variance term** (`p1(1 - p1) / n1`): sampling variance of the control rate.
- **Treatment variance term** (`p2(1 - p2) / n2`): sampling variance of the treatment rate.

=== step === concept
## Building the Wald 95% confidence interval

::prose-only defining the 1.96 multiplier and Wald 95% CI from the concrete Alert A SE just computed

Now turn Alert A's `diff = +0.80 pp` and `SE = 0.2164 pp` into an interval. For a bell curve, the middle 95% spans `-1.96` to `+1.96` standard errors.

Taking `0.80 +/- 1.96 * 0.2164` gives roughly **+0.38 to +1.22 pp**.

With large A/B samples (roughly 10 or more conversions and non-conversions in each group, which even Pilot C meets with 20 and 30 orders out of 500 per group), forming `diff +/- 1.96 * SE` gives the **Wald 95% CI**. Let us compute the exact unrounded figures in R next.

=== step === concept
## Computing Alert A's 95% CI in R

Run the formula directly in R for Alert A (200 of 10,000 in control, 280 of 10,000 in treatment). Here `sqrt` takes the square root, and `round(..., 2)` keeps two decimal places in percentage points:

```r
# Alert email: standard error and Wald 95% CI in percentage points
x1 <- 200; n1 <- 10000
x2 <- 280; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2
diff <- p2 - p1
se <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
ci_low <- diff - 1.96 * se
ci_high <- diff + 1.96 * se
round(c(se_pp = se * 100, low_pp = ci_low * 100, high_pp = ci_high * 100), 2)
#>   se_pp  low_pp high_pp 
#>    0.22    0.38    1.22 
```

The standard error is **0.22 pp**, giving `low_pp = 0.38` and `high_pp = 1.22`. In plain English, Alert A's 95% CI runs from **+0.38 to +1.22 pp**, matching the top whisker in the forest plot.

=== step === quiz
## Quick check: read the gift-note pilot

Review the Mobile gift-note pilot results (`20/500 = 4.0%` control, `30/500 = 6.0%` treatment, `+2.00 pp`, `+50%` relative lift, 95% CI `-0.70 pp` to `+4.70 pp`). Select **all** statements that are accurate.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Because the 95% CI includes negative values and zero, the pilot cannot rule out no effect or a small drop, and the small 4.0% baseline inflates +2.0 pp into +50% relative lift.", "no":"Check both the baseline rate (4.0%) and whether the 95% CI crosses zero (-0.70 pp to +4.70 pp)."}
- Because the 95% CI spans -0.70 pp to +4.70 pp, the data are still compatible with zero effect or a small drop.
- The +50% headline guarantees the true lift is larger than Alert A and Cart B.
- The 4.0% baseline explains why a +2.0 pp gain prints as a +50% relative lift.
- A sample of 500 shoppers per group is already tight enough to forecast exact annual profit.
::hint Look at the lower end of the interval: -0.70 pp sits below zero.
::hint Compare +2.0 pp divided by 4.0% with +0.8 pp divided by 2.0%.

=== step === concept
## Scaling the CI to relative lift and annual profit

Once you have `ci_low` and `ci_high` as proportions, you can turn those two endpoints into relative lift and dollars. Here Alert A uses **50,000 emails/yr** and **\$50/order** (from `200/10,000` in control and `280/10,000` in treatment).

Dividing `ci_low` and `ci_high` by `p1` gives a quick approximate relative range, treating the baseline rate as fixed (since `p1` also has sampling uncertainty). Multiplying by `50000 * 50` converts both bounds into annual profit:

```r
# Alert email: approximate relative 95% CI (%) and annual profit range (USD)
x1 <- 200; n1 <- 10000
x2 <- 280; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2
diff <- p2 - p1
se <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
ci_low <- diff - 1.96 * se
ci_high <- diff + 1.96 * se
round(c(rel_low = ci_low / p1 * 100, rel_high = ci_high / p1 * 100), 1)
#>  rel_low rel_high 
#>     18.8     61.2 
round(c(low_usd = ci_low * 50000 * 50, high_usd = ci_high * 50000 * 50))
#>  low_usd high_usd 
#>     9398    30602 
```

Both printed ranges translate directly for stakeholders: Alert A's approximate relative lift spans **+18.8% to +61.2%**, and its 95% interval for expected annual profit spans **\$9,398 to \$30,602** (about **\$9.4k to \$30.6k**).

R keeps the unrounded `ci_low` and `ci_high` (about 0.00375915 and 0.01224085) rather than the rounded +0.38 and +1.22 pp, which is why the endpoints are \$9,398 and \$30,602 instead of \$9,500 and \$30,500 (and +18.8% to +61.2% instead of +19.0% to +61.0%).

=== step === tryit
## Practice: compute Cart B absolute and relative lift

Now apply these steps to **B: Cart shipping estimate** (`3,000 / 10,000` in control, `3,240 / 10,000` in treatment), starting with its absolute and relative lift before computing its 95% lower bound next. Replace both `____` blanks so `abs_pp` holds the absolute change in percentage points and `rel_pct` holds the relative lift in percent relative to `p1`.

```r
# Compute Cart B absolute change (pp) and relative lift (%)
x1 <- 3000; n1 <- 10000
x2 <- 3240; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2

abs_pp <- ____
rel_pct <- ____
c(abs_pp = abs_pp, rel_pct = rel_pct)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*abs_pp[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)])[ \\t]*[)]|(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*-[ \\t]*[(][ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)]|100(?:\\.0+)?[ \\t]*\\*[ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*100(?:\\.0+)?[ \\t]*\\*[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rel_pct[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*\\*[ \\t]*100(?:\\.0+)?|[(][ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*-[ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|(?:p2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|x2[ \\t]*/[ \\t]*n2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)])[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*-[ \\t]*100(?:\\.0+)?|[(][ \\t]*(?:p2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|x2[ \\t]*/[ \\t]*n2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)])[ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|100(?:\\.0+)?[ \\t]*\\*[ \\t]*[(][ \\t]*(?:p2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|x2[ \\t]*/[ \\t]*n2[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*(?:p2|x2[ \\t]*/[ \\t]*n2)[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)])[ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)]|(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])|[(][ \\t]*(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*[)]|(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*[(][ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|[(][ \\t]*(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*[(][ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)][ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0+)?|100(?:\\.0+)?[ \\t]*\\*[ \\t]*(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*[(][ \\t]*(?:p1|x1[ \\t]*/[ \\t]*n1)[ \\t]*\\*[ \\t]*100(?:\\.0+)?[ \\t]*[)]|(?:(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*100(?:\\.0+)?|[(][ \\t]*(?:abs_pp|[(][ \\t]*abs_pp[ \\t]*[)])[ \\t]*/[ \\t]*100(?:\\.0+)?[ \\t]*[)])[ \\t]*/[ \\t]*(?:p1|[(][ \\t]*p1[ \\t]*[)]|[(][ \\t]*x1[ \\t]*/[ \\t]*n1[ \\t]*[)])[ \\t]*\\*[ \\t]*100(?:\\.0+)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*abs_pp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*abs_pp[ \\t]*(?:<-(?![=])|=(?![=])(?![ \\t]*abs_pp[ \\t]*(?:,|\\n?[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rel_pct[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rel_pct[ \\t]*(?:<-(?![=])|=(?![=])(?![ \\t]*rel_pct[ \\t]*(?:,|\\n?[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rel_pct[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\babs_pp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*abs_pp[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Clean work. You computed +2.4 percentage points and +8% relative lift directly from p1 and p2.", "no":"Use p1 and p2 rather than typed numbers, subtract control from treatment (p2 - p1), scale both to percent by multiplying by 100, and divide by p1 for relative lift."}
::hint Remember to subtract control (`p1`) from treatment (`p2`) and multiply by `100` to turn a proportion into percentage points.
::hint Relative lift divides the proportion gap by `p1` before scaling to percent (or divides `abs_pp` by `p1`).
::solution
```r
# Compute Cart B absolute change (pp) and relative lift (%)
x1 <- 3000; n1 <- 10000
x2 <- 3240; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2

abs_pp <- (p2 - p1) * 100
rel_pct <- (p2 - p1) / p1 * 100
c(abs_pp = abs_pp, rel_pct = rel_pct)
```

=== step === tryit
## Practice: compute Cart B lower-bound profit

Now compute the conservative end of the range for **B: Cart shipping estimate**. The setup gives `diff`, `se`, `annual_n`, and `value` already. Fill in `ci_low` (lower 95% bound on `diff` as a proportion) and `annual_low` (annualized incremental profit in dollars at that lower bound).

```r
# Compute Cart B 95% lower bound (proportion) and annual profit
x1 <- 3000; n1 <- 10000
x2 <- 3240; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2
annual_n <- 200000
value <- 50

diff <- p2 - p1
se <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)

ci_low <- ____
annual_low <- ____
round(annual_low)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci_low[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:diff|[(][ \\t]*p2[ \\t]*-[ \\t]*p1[ \\t]*[)]|p2[ \\t]*-[ \\t]*p1)[ \\t]*(?:-[ \\t]*(?:(?:(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])[ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)]))|[(][ \\t]*(?:(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])[ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)]))[ \\t]*[)])|\\+[ \\t]*(?:(?:(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)][ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)])|[(][ \\t]*(?:(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)][ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)])[ \\t]*[)]))|[(][ \\t]*(?:diff|[(][ \\t]*p2[ \\t]*-[ \\t]*p1[ \\t]*[)]|p2[ \\t]*-[ \\t]*p1)[ \\t]*(?:-[ \\t]*(?:(?:(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])[ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)]))|[(][ \\t]*(?:(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])[ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:1\\.96|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)]))[ \\t]*[)])|\\+[ \\t]*(?:(?:(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)][ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)])|[(][ \\t]*(?:(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)][ \\t]*\\*[ \\t]*se|se[ \\t]*\\*[ \\t]*(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.025[ \\t]*[)])[ \\t]*[)]))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*annual_low[ \\t]*(?:<-|=)[ \\t]*(?:(?:ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*\\*[ \\t]*value|[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)][ \\t]*\\*[ \\t]*value|ci_low[ \\t]*\\*[ \\t]*[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*value[ \\t]*[)]|ci_low[ \\t]*\\*[ \\t]*value[ \\t]*\\*[ \\t]*annual_n|[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*value[ \\t]*[)][ \\t]*\\*[ \\t]*annual_n|ci_low[ \\t]*\\*[ \\t]*[(][ \\t]*value[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)]|annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*\\*[ \\t]*value|[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)][ \\t]*\\*[ \\t]*value|annual_n[ \\t]*\\*[ \\t]*[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*value[ \\t]*[)]|annual_n[ \\t]*\\*[ \\t]*value[ \\t]*\\*[ \\t]*ci_low|[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*value[ \\t]*[)][ \\t]*\\*[ \\t]*ci_low|annual_n[ \\t]*\\*[ \\t]*[(][ \\t]*value[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)]|value[ \\t]*\\*[ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n|[(][ \\t]*value[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)][ \\t]*\\*[ \\t]*annual_n|value[ \\t]*\\*[ \\t]*[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)]|value[ \\t]*\\*[ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low|[(][ \\t]*value[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)][ \\t]*\\*[ \\t]*ci_low|value[ \\t]*\\*[ \\t]*[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)]|[(][ \\t]*(?:ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*\\*[ \\t]*value|[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)][ \\t]*\\*[ \\t]*value|ci_low[ \\t]*\\*[ \\t]*[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*value[ \\t]*[)]|ci_low[ \\t]*\\*[ \\t]*value[ \\t]*\\*[ \\t]*annual_n|[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*value[ \\t]*[)][ \\t]*\\*[ \\t]*annual_n|ci_low[ \\t]*\\*[ \\t]*[(][ \\t]*value[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)]|annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*\\*[ \\t]*value|[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)][ \\t]*\\*[ \\t]*value|annual_n[ \\t]*\\*[ \\t]*[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*value[ \\t]*[)]|annual_n[ \\t]*\\*[ \\t]*value[ \\t]*\\*[ \\t]*ci_low|[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*value[ \\t]*[)][ \\t]*\\*[ \\t]*ci_low|annual_n[ \\t]*\\*[ \\t]*[(][ \\t]*value[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)]|value[ \\t]*\\*[ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n|[(][ \\t]*value[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)][ \\t]*\\*[ \\t]*annual_n|value[ \\t]*\\*[ \\t]*[(][ \\t]*ci_low[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)]|value[ \\t]*\\*[ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low|[(][ \\t]*value[ \\t]*\\*[ \\t]*annual_n[ \\t]*[)][ \\t]*\\*[ \\t]*ci_low|value[ \\t]*\\*[ \\t]*[(][ \\t]*annual_n[ \\t]*\\*[ \\t]*ci_low[ \\t]*[)])[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci_low[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ci_low[ \\t]*(?:<-(?![=])|=(?![=])(?![ \\t]*ci_low[ \\t]*(?:,|\\n?[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*annual_low[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*annual_low[ \\t]*(?:<-(?![=])|=(?![=])(?![ \\t]*annual_low[ \\t]*(?:,|\\n?[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*annual_low[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bci_low\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ci_low[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Well done. The 95% lower bound is about +1.12 pp, which still yields roughly USD 111,620 per year in profit.", "no":"Subtract 1.96 times se from diff to get ci_low, then multiply ci_low by both annual_n and value."}
::hint Lower bound subtracts the margin of error (`1.96 * se`) from `diff`.
::hint Annual profit multiplies `ci_low` by yearly visitors (`annual_n`) and profit per order (`value`).
::solution
```r
# Compute Cart B 95% lower bound (proportion) and annual profit
x1 <- 3000; n1 <- 10000
x2 <- 3240; n2 <- 10000
p1 <- x1 / n1
p2 <- x2 / n2
annual_n <- 200000
value <- 50

diff <- p2 - p1
se <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)

ci_low <- diff - 1.96 * se
annual_low <- ci_low * annual_n * value
round(annual_low)
```

=== step === widget
## Compare annual profit bounds side by side

Toggle between `bar` and `point` views to compare annual incremental profit (in thousands of dollars) for Alert A and Cart B across their 95% lower bound, point estimate, and 95% upper bound. Press `Run` to redraw the exact same chart using R.

::widget chart-plotter {"data":[{"x":"A low","y":9.4},{"x":"A est","y":20},{"x":"A high","y":30.6},{"x":"B low","y":111.6},{"x":"B est","y":240},{"x":"B high","y":368.4}],"geoms":["bar","point"],"x":"case","y":"profit_k","code":{"bar":"ggplot(df, aes(factor(case, levels = case), profit_k)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Experiment and 95% bound\", y = \"Annual profit (USD k)\")","point":"ggplot(df, aes(factor(case, levels = case), profit_k)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  labs(x = \"Experiment and 95% bound\", y = \"Annual profit (USD k)\")"}}

Notice the gap between `A high` (**\$30.6k**) and `B low` (**\$111.6k**). Even the **lower 95% bound** for Cart B generates more than 3.6 times the **upper 95% bound on expected annual profit** for Alert A.

=== step === concept
## Putting it together: the four-part readout

Now that you have seen each piece individually, combine them into one short readout format that works for every A/B test. A complete readout answers four questions in one breath:

1. **Baseline and absolute change (pp):** starting rate and the difference (treatment minus control).
2. **Relative lift (%):** change as a share of control.
3. **Uncertainty (95% CI):** plausible range for the absolute change.
4. **Annualized impact:** extra orders and profit with that same range.

Here is how both Wayfarer Packs experiments read side by side in that format:

| Experiment | Complete four-part readout |
|---|---|
| A: Alert email | Conversion rose from 2.0% to 2.8% (**+0.80 pp**, +40.0% relative; 95% CI +0.38 to +1.22 pp). At 50,000 emails/yr and \$50/order, that adds about **400 orders/yr** and **\$20,000/yr** (95% CI \$9,398 to \$30,602/yr). |
| B: Cart estimate | Conversion rose from 30.0% to 32.4% (**+2.40 pp**, +8.0% relative; 95% CI +1.12 to +3.68 pp). At 200,000 cart visits/yr and \$50/order, that adds about **4,800 orders/yr** and **\$240,000/yr** (95% CI \$111,620 to \$368,380/yr). |

With all four parts on one line, the choice is immediate: ship Cart B first, and schedule Alert A behind it if engineering has spare time.

=== step === quiz
## Quick check: match each readout piece to its question

Pair each piece of the Cart B readout with the exact question it answers for a decision maker.

::match {"gate":true, "prompt":"Match each number from Cart B to the question it answers.", "pairs":[["+2.40 pp (from 30.0%)","How big is the raw jump from the baseline rate?"],["+8.0% relative lift","What fraction higher is treatment than control?"],["95% CI: +1.12 to +3.68 pp","What range stays consistent with sample noise?"],["4,800 orders (USD 240,000/yr)","What yearly volume and profit does this add?"]], "ok":"All four matched cleanly. Together they leave no blind spot between the raw rate, the relative headline, precision, and business value.", "no":"Look at the unit on each card: pp is raw jump, % is share above control, CI is sample uncertainty, and orders/USD is yearly impact."}
::hint Match the unit labeled CI to the question about sampling noise.
::hint Distinguish raw jump from control (pp) from proportional share above control (%).

=== step === concept
## Putting all three tests in one reusable function

When comparing several experiments at once, wrapping the steps into one short R helper keeps every number on the exact same footing. In R, `function(...)` packages the steps into a reusable helper and returns the final named vector `c(...)`.

Here we compare **A: Alert email** (50,000/yr), **B: Cart estimate** (200,000/yr), and **C: Gift-note pilot** (50,000/yr), all at **\$50/order**.

```r
# Compute 95% CI in percentage points and annual profit
report_ab <- function(x1, n1, x2, n2, annual_n, value) {
  p1 <- x1 / n1
  p2 <- x2 / n2
  diff <- p2 - p1
  se <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
  lo <- diff - 1.96 * se
  hi <- diff + 1.96 * se
  c(abs_pp = round(diff * 100, 2), rel_pct = round(diff / p1 * 100, 1),
    ci_low_pp = round(lo * 100, 2), ci_high_pp = round(hi * 100, 2),
    profit_k = round(diff * annual_n * value / 1000, 1),
    low_k = round(lo * annual_n * value / 1000, 1),
    high_k = round(hi * annual_n * value / 1000, 1))
}
data.frame(alert = report_ab(200, 10000, 280, 10000, 50000, 50),
           cart = report_ab(3000, 10000, 3240, 10000, 200000, 50),
           pilot = report_ab(20, 500, 30, 500, 50000, 50))
#>            alert   cart pilot
#> abs_pp      0.80   2.40   2.0
#> rel_pct    40.00   8.00  50.0
#> ci_low_pp   0.38   1.12  -0.7
#> ci_high_pp  1.22   3.68   4.7
#> profit_k   20.00 240.00  50.0
#> low_k       9.40 111.60 -17.5
#> high_k     30.60 368.40 117.5
```

Look how quickly the ranking flips: sorted by `rel_pct`, the order is C (+50%), A (+40%), B (+8%).

Sorted by reliable annual profit (`low_k` to `high_k`), **Cart B** wins decisively, **Alert A** is a modest gain whose 95% interval sits well above zero, and **Pilot C** spans **-\$17.5k to +\$117.5k**, so it needs more data before you trust a dollar of that \$50k estimate.

=== step === quiz
## Quick check: order the readout workflow

Arrange the four steps in the order you run them to turn raw A/B counts into a decision-ready readout.

::reorder {"gate":true, "prompt":"Drag or move the steps into logical calculation order from raw counts to final readout.", "ok":"Correct sequence. Each step feeds cleanly into the next, moving from raw proportions to business impact with uncertainty attached.", "no":"Think about dependencies: you need conversion rates before subtracting them, and you need the absolute CI before scaling it to annual dollars."}
- Compute control and treatment conversion rates (x / n).
- Calculate absolute change (pp) and relative lift (%).
- Build the 95% confidence interval around the absolute change.
- Scale the estimate and 95% bounds to annual visitors and profit.
::hint Step 1 must start from the raw order counts and visitor totals.
::hint Annual business scaling happens last so both the point estimate and its interval carry dollar units.

=== step === quiz
## Quick check: respond to a headline-only ping

A colleague sends this message: "Banner B won! +25% lift on signups. Should we ship it today?" What is the **single best** response before committing engineering time?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Without the baseline rate (absolute pp), 95% confidence interval, and annual traffic/value impact, +25% tells you almost nothing about how big, certain, or worthwhile the win is.", "no":"A bare relative lift hides baseline rate, sample uncertainty, and yearly volume. Ask for the full four-part readout before prioritizing."}
- Approve Banner B right away because +25% beats the usual +10% benchmark.
- Ask for the baseline rate (and pp change), the 95% confidence interval, and the expected annual volume and value.
- Reject Banner B because relative lifts above 20% are usually errors.
- Ask only for the test duration in days, then ship if it ran for a week.
::hint Think back to Pilot C (+50% relative lift) and Alert A (+40% relative lift).
::hint Which option requests all three missing ingredients from the four-part readout?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., & Xu, Y. (2020). *Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing*. Cambridge University Press. [DOI 10.1017/9781108653985](https://doi.org/10.1017/9781108653985)
- Wasserstein, R. L., & Lazar, N. A. (2016). *The ASA's Statement on p-Values: Context, Process, and Purpose*. The American Statistician, 70(2), 129-133. [DOI 10.1080/00031305.2016.1154108](https://doi.org/10.1080/00031305.2016.1154108)
- R Core Team. [R prop.test documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html) (R `stats` package manual, two-sample proportion intervals and tests).

=== step === complete
You can now separate **absolute change (percentage points)** from **relative lift (%)** and spot why a dramatic relative headline on a low baseline can hide a tiny real gain. Using R, you computed absolute lift, relative lift, Wald 95% confidence intervals, and annualized profit bounds to assemble a complete **four-part experiment readout** that lets stakeholders compare options honestly.
