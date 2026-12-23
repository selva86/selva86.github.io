---
title: "Confidence Intervals and P-Values Lesson 2: What P-Values Mean (and Do Not Mean)"
description: "Compute exact and simulated p-values in base R, explain what a p-value measures, and spot the three classic misreadings."
catalog_blurb: "Compute p-values in R and avoid the three classic misreadings."
post_type: "LESSON"
curriculum_id: "4.30.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "2"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-Confidence-Interval-Promises.html"
course_next: "Inference-by-Simulation-Instead-of-Formula.html"
target_minutes: "11"
---

=== step === cover
## What P-Values Mean (and Do Not Mean)
<img src="www/lesson-scenes/What-a-P-Value-Is-and-Is-Not.svg" alt="Flat editorial illustration of a country sourdough loaf on an emerald cloth, two tasting plates holding bread slices, and a brass coin between them" class="lesson-scene-img">

You run a neighborhood bakery deciding whether to switch your country sourdough to a slower 36-hour fermentation recipe. Switching demands extra overnight fridge space and baker hours, so you only want to commit if customers actually prefer the new loaf rather than choosing it by luck.

You invite 12 independent regular customers one at a time for a blind side-by-side tasting. Each person gets two unlabeled slices on left and right plates, with the left-right order flipped by a fair coin toss so plate position cannot bias the vote, and picks the single slice they like better.

If both loaves really tasted the same, every customer would be guessing like a coin flip, giving roughly 6 picks for the new loaf out of 12. Instead, **10 out of 12 customers** pick the new sourdough. How often would pure guessing alone produce a result at least that lopsided, and what does that number actually tell you about the recipe?

=== step === concept
## Start with Pure Guessing on a Smaller Table

Twelve tasters create 4,096 possible sequences of votes (2^12), which is too many to count in your head. Shrink the table first to just **4 independent customers** who are purely guessing between two identical slices.

With 4 coin-flip choices, there are 16 equally likely outcomes:

- **0 picks** for the new loaf: 1 way (all 4 pick the regular loaf)
- **1 pick:** 4 ways (any 1 of the 4 customers picks the new loaf)
- **2 picks:** 6 ways
- **3 picks:** 4 ways
- **4 picks:** 1 way (all 4 pick the new loaf)

Suppose **3 out of 4** customers picked the new loaf. Run this base R block to check the total and find how often guessing produces **3 or 4 picks**:

```r
# Count all 16 coin-flip sequences for 4 customers who are purely guessing
ways <- c(1, 4, 6, 4, 1)
sum(ways)
#> [1] 16

# Share of sequences with 3 or 4 picks for the new loaf
sum(c(4, 1)) / sum(ways)
#> [1] 0.3125
```

The output shows 16 total sequences (2^4), and 0.3125 (about 31%, nearly 1 in 3 times) give 3 or 4 picks. With only 4 guessing customers, a 3-to-1 split happens all the time by luck.

Notice why we added both 3 picks and 4 picks instead of stopping at 3 alone. When you judge how surprising a score looks under pure chance, you count the observed result **plus every outcome even more extreme**, because an even more lopsided result (like 4 out of 4) would be stronger evidence against pure guessing.

=== step === quiz
## Predict Both Extremes at Once

With 4 customers purely guessing, the counts for 0, 1, 2, 3, and 4 picks are `c(1, 4, 6, 4, 1)` out of 16. Suppose you count a lopsided win in **either** direction (0 picks or 4 picks).

::predict {"correct":2, "gate":true, "code":"sum(c(1, 1)) / 16", "ok":"Exact match. Only 1 sequence gives 0 picks and 1 sequence gives 4 picks, so 2 out of 16 (0.125, or 12.5%) fall at either extreme.", "no":"Count only the two outer ends of c(1, 4, 6, 4, 1): 1 way for 0 picks and 1 way for 4 picks, divided by 16 total sequences."}
- 0.0625 (1 in 16)
- 0.125 (2 in 16)
- 0.25 (4 in 16)
- 0.3125 (5 in 16)
::hint Add the first entry (0 picks) and the last entry (4 picks) of `c(1, 4, 6, 4, 1)`.
::hint Divide 2 by 16 as a decimal.

=== step === concept
## Count Exact Chance Outcomes with dbinom()

Now bring back your real tasting of **12 customers**, where **10 picked the new sourdough**. First, name the baseline you are testing: the **null hypothesis** is the claim that both recipes taste equally good, so each independent customer picks the new loaf with probability `0.5`.

In base R, `dbinom(k, size, prob)` computes the exact probability of seeing **exactly** `k` picks out of `size` coin flips with chance `prob`. The sequence `10:12` stands for `c(10, 11, 12)`, so `dbinom(10:12, ...)` returns all three probabilities at the high end for `sum()` to add up. Run both calculations side by side:

```r
# Compute the chance of exactly 10 picks, then 10 or more, under pure guessing
p_exact_10 <- dbinom(10, size = 12, prob = 0.5)
p_upper_tail <- sum(dbinom(10:12, size = 12, prob = 0.5))
round(c(exact_10 = p_exact_10, ten_or_more = p_upper_tail), 4)
#>    exact_10 ten_or_more 
#>      0.0161      0.0193
```

Here, `exact_10 = 0.0161` (about 1.6% for seeing exactly 10 picks). Getting 10 or more picks under pure guessing happens `0.0193` of the time, or about 1.9% (about `0.0193 x 4,096`, or exactly 79 of the 4,096 possible `2^12` sequences).

Because 10, 11, and 12 sit at the high end (the **upper tail**) of the possible counts, that share is called the **one-sided p-value**.

=== step === concept
## See the Full Null Distribution and Two-Sided Tail

Before running the tasting, the new 36-hour loaf could also have turned out worse than the old one. Ten picks sits 4 above the expected average of 6, and **2 picks** sits the exact same 4 steps below 6.

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/null-tail-bars.svg" alt="Bar chart of the exact binomial distribution for 12 independent coin-flip guesses. The middle bars from 3 to 9 are slate grey. The observed upper tail at 10, 11, and 12 picks is amber and sums to 0.0193. The mirror lower tail at 0, 1, and 2 picks is light amber with dashed borders and sums to 0.0193. Together the two-sided p-value is 0.0386." class="lesson-diagram">

Because a fair coin is symmetric around 6, the **null distribution** (every possible count under pure guessing) gives the lower tail (`0, 1, or 2` picks) the exact same probability (`0.0193`) as the upper tail (`10, 11, or 12`). Adding both tails gives the **two-sided p-value** of `0.0386` (`2 x 79 = 158` of 4,096 sequences, about 3.9%).

Put into one plain sentence, a **p-value** is the probability of getting data at least as extreme as yours, *assuming the null hypothesis is true*. It starts by pretending pure guessing is real, then measures how rare your result looks in that world.

=== step === quiz
## Estimate the Two-Sided P-Value

Suppose a different symmetric 50/50 tasting test has an upper tail of **2.8%** under pure guessing. Slide to the **two-sided p-value** (as a percentage) that counts both the upper tail and its mirror lower tail.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.1, "start":3.0, "answer":5.6, "tol":0.3, "label":"Two-sided p-value in percent:", "unit":"%", "ok":"Right. Doubling the 2.8% upper tail for a symmetric 50/50 test adds the matching 2.8% lower tail, giving 5.6% (0.028 x 2 = 0.056).", "no":"Because a 50/50 test is symmetric, both tails hold the same probability. Double 2.8% and try again."}
::hint The mirror lower tail is just as likely as the 2.8% upper tail.
::hint Multiply `2.8` by `2`.

=== step === widget
## Watch Pure Luck Play Out Live

Exact math says `10 or more` picks out of 12 happens about `1.9%` of the time by luck. Click **Run 100** or **Run 1,000** below to simulate groups of 12 guessing customers (50/50 each time) and watch how rarely the amber tail bars fill up:

::widget luck-simulator {"trials":12,"p":0.5,"observed":10,"unit":"picks for the new loaf","seed":42}

Notice what the amber bars highlight: only `10, 11, or 12` picks, which matches the **one-sided** tail (`0.0193`, about 1.9%). A two-sided p-value counts the matching `0, 1, or 2` bars on the far left too, bringing the total close to 3.9%.

=== step === concept
## Compute a Tail Faster with pbinom()

That simulation shows pure luck in action. Back in exact math, adding `dbinom()` values by hand works nicely for small counts, and base R gives you two faster shortcuts: `pbinom()` for one tail and `binom.test()` for a full exact test.

Start with `pbinom(q, size, prob)`. By default it returns the chance of getting `q` or fewer picks (where `q` is your cutoff count). Passing `lower.tail = FALSE` switches it to **strictly more than** `q` picks, so to include 10, 11, and 12 you pass **9**, not `10`:

```r
# Upper tail (10 or more picks) uses q = 9 because lower.tail = FALSE means strictly greater than 9
p_one_sided <- pbinom(9, size = 12, prob = 0.5, lower.tail = FALSE)
round(p_one_sided, 4)
#> [1] 0.0193
```

`p_one_sided` lands right on `0.0193`, matching the exact `dbinom(10:12, ...)` sum in a single call.

=== step === concept
## Run a Full Exact Test with binom.test()

When you want the two-sided p-value and a 95% confidence interval together, call `binom.test(successes, total, p = 0.5)`. Here the first two numbers are your observed count (`10`) and total tasters (`12`), and `p = 0.5` sets the null coin-flip probability (not the p-value):

```r
# Exact two-sided binomial test against pure guessing (p = 0.5)
sourdough_test <- binom.test(10, 12, p = 0.5)
sourdough_test
#> 
#> 	Exact binomial test
#> 
#> data:  10 and 12
#> number of successes = 10, number of trials = 12, p-value = 0.03857
#> alternative hypothesis: true probability of success is not equal to 0.5
#> 95 percent confidence interval:
#>  0.5158623 0.9791375
#> sample estimates:
#> probability of success 
#>              0.8333333
```

By default, `binom.test()` runs a **two-sided** test (printed as `true probability of success is not equal to 0.5`) and returns `p-value = 0.03857`, matching `0.0386` (`158` of `4,096` sequences). It also prints the 95% confidence interval (`0.516` to `0.979`), showing the true preference could be barely above 50% or almost unanimous.

=== step === tryit
## Try It: Check a Cinnamon Roll Tasting

The next weekend, your bakery runs the same blind side-by-side test on a new cinnamon roll. Out of **15** independent customers, **11** pick the new roll.

Replace the `____` blanks to run an exact two-sided `binom.test()` against pure guessing (`p = 0.5`). On the last line, `$p.value` pulls out just the p-value.

```r
# Compute the exact two-sided p-value for 11 picks out of 15
roll_test <- binom.test(____, ____, p = ____)
roll_test$p.value
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )[\\s\\S]*?(?:^|\\n)[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?binom\\.test[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?11(?![0-9])[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?15(?![0-9])[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.50*(?![0-9.])(?:[ \\t]*,[ \\t]*alternative[ \\t]*=[ \\t]*[\"']two\\.sided[\"'])?[ \\t]*[)]", "gate":true, "ok":"Nice work. The exact two-sided p-value for 11 out of 15 is 0.1185 (nearly 12%), so pure guessing is still a plausible explanation.", "no":"Call binom.test(11, 15, p = 0.5) with successes first (11), total tasters second (15), and null probability p = 0.5."}
::hint Put the number of customers who picked the new roll (`11`) first and the total (`15`) second.
::hint Pure guessing sets `p = 0.5`, and `binom.test()` is two-sided by default.
::solution
```r
# Compute the exact two-sided p-value for 11 picks out of 15
roll_test <- binom.test(11, 15, p = 0.5)
roll_test$p.value
```

=== step === concept
## Simulate One Tail with rbinom() and a Loop

Exact formulas are not always handy, so statisticians also estimate p-values by simulating thousands of pretend null worlds in R. The function `rbinom(1, size = 12, prob = 0.5)` draws **one** random count of picks from 12 guessing customers.

Start by creating a vector of 10,000 zeros with `numeric(10000)` to store each simulated night, then loop 10,000 times and check how often pure guessing hits 10 or more picks:

```r
# Simulate 10,000 blind tastings of 12 guessing customers (one-sided tail)
set.seed(42)
sim_picks <- numeric(10000)
for (i in 1:10000) {
  sim_picks[i] <- rbinom(1, size = 12, prob = 0.5)
}
round(mean(sim_picks >= 10), 4)
#> [1] 0.0191
```

Comparisons like `sim_picks >= 10` return `TRUE` or `FALSE` for each night. R treats `TRUE` as `1` and `FALSE` as `0`, so `mean()` directly returns the share of nights meeting the condition. Here `0.0191` lands right beside the exact one-sided p-value (`0.0193`).

=== step === concept
## Count Both Tails in the Same Simulation

To estimate the **two-sided** p-value from those same 10,000 simulated nights, measure how far each count lands from the expected average of 6.

First, `sim_picks - 6` subtracts 6 from all 10,000 nights at once. Then `abs(sim_picks - 6) >= 4` drops the plus or minus sign, since our observed 10 picks sits 4 steps above 6, flagging both `0, 1, 2` and `10, 11, 12`:

```r
# Repeat the same 10,000 simulated nights and check both tails at once
set.seed(42)
sim_picks <- numeric(10000)
for (i in 1:10000) {
  sim_picks[i] <- rbinom(1, size = 12, prob = 0.5)
}
round(mean(abs(sim_picks - 6) >= 4), 4)
#> [1] 0.0388
```

With 10,000 simulated nights, `0.0388` lands right beside the exact two-sided p-value (`0.0386`). Simulation and exact math answer the exact same question.

=== step === quiz
## Put the Simulation P-Value Recipe in Order

Arrange the four actions from first to last to estimate a two-sided p-value for your 12-customer tasting by simulation.

::reorder {"gate":true, "prompt":"Drag or use arrows to order the steps from first to last:", "ok":"Clean order. You always fix the null assumption first, generate many null datasets, count outcomes at least as extreme, and divide by the total runs.", "no":"Think about the order of your loop in R: start with the null assumption, simulate rounds, count extreme nights, then convert that count to a share."}
- Assume pure guessing (each customer picks the new loaf with chance 0.5).
- Simulate 10,000 tasting nights of 12 independent guesses.
- Count how many simulated nights land 4 or more picks away from 6 (2 or fewer, or 10 or more).
- Divide that count by 10,000 to estimate the two-sided p-value.
::hint Before simulating a single number, you have to choose the probability rule `prob = 0.5`.
::hint Dividing by 10,000 (using `mean()`) turns the raw count into a probability at the end.

=== step === concept
## Trap 1: Flipping the Question
::prose-only introduces the three classic traps, the 0.05 cutoff, and the flipped-probability misreading before showing the 200-tweak ledger

Now that you can compute a p-value, watch out for the **three classic misreadings**. The first happens the moment someone looks at our 10-out-of-12 tasting (`p = 0.039`) and says: *"There is only a 3.9% chance the two recipes taste the same."*

To see why that reading fails, start with the conventional `p < 0.05` flagging cutoff. Because the `p < 0.05` cutoff flags the most extreme 5% of pure-luck outcomes, equal recipes still cross `p < 0.05` about **5%** of the time by pure chance, creating a **false alarm** that labels an equal recipe "statistically significant" (unlikely under luck alone).

Next, watch what happens when a bakery applies that `p < 0.05` rule across an entire year of recipe tests.

=== step === concept
## One Year of 200 Bakery Recipe Tweaks

Picture a bakery testing **200** recipe tweaks over a year using the `p < 0.05` cutoff under two illustrative assumptions:

- Say **180 tweaks** truly taste the same as the house recipe (flagged `5%` of the time by pure luck).
- Say **20 tweaks** truly taste better, and the test has an **80% detection rate** (it flags 80% of truly better recipes).

<img src="www/lesson-diagrams/What-a-P-Value-Is-and-Is-Not/flipped-probability-ledger.svg" alt="Flow diagram showing 200 tested bakery recipe tweaks: 180 truly taste the same and 20 truly taste better. At a 5 percent false-alarm threshold, 9 of the 180 equal recipes are falsely flagged. At an 80 percent detection rate, 16 of the 20 better recipes are flagged. Out of 25 flagged recipes in total, 9 (36 percent) are false alarms, showing why P(flag given equal) differs sharply from P(equal given flag)." class="lesson-diagram">

The ledger puts concrete counts on both sides: `180` equal recipes yield `9` false flags (`180 x 0.05`), and `20` better recipes yield `16` real finds (`20 x 0.80`). Out of `25` flagged tweaks in total, `9 / 25 = 36%` are actually equal, far above `5%`.

=== step === concept
## Why P(data | null) Is Not P(null | data)
::prose-only connects the concrete ledger to the conditional probability rule

Why do **5%** and **36%** differ so sharply? The vertical bar `|` means **"given"**, and reading it backwards flips the whole question:

- `P(data at least this extreme | null is true)` asks: *chance of data this extreme, given the two loaves taste equal.* That is what a p-value measures.
- `P(null is true | data)` asks: *chance the two loaves taste equal, given our data.* A p-value cannot tell you this.

In the bakery year, **5%** is `P(flagged | equal)`, while **36%** is `P(equal | flagged)`. So `p = 0.039` measures how surprising 10 picks out of 12 looks under pure guessing. Answering the flipped question also requires knowing how often tested ideas genuinely work beforehand (such as the 20 out of 200 starting split in the bakery year).

=== step === quiz
## Fill In What a P-Value Actually Assumes

Complete the plain-English definition so the assumption points the right way.

::fill-blank {"gate":true, "prompt":"A p-value assumes the recipes taste the ___ and measures how often chance produces data at least this ___. It cannot tell you the probability that the ___ actually holds.", "blanks":["same","extreme","null"], "bank":["same","extreme","null","different","small","effect"], "ok":"Spot on. The null assumption sits at the start of the calculation, so the p-value cannot turn around and measure the chance that the null itself is true.", "no":"Start with what the test pretends is true (recipes taste the same), then measure how extreme the data is. The p-value cannot score the probability of the null itself."}
::hint What did the bakery assume when setting `prob = 0.5`?
::hint The final blank names the baseline hypothesis you are testing against.

=== step === concept
## Trap 2: Big Sample, Tiny Real Difference

The second misreading mistakes a tiny p-value for a big real-world win. Imagine a regional grocery bakery chain runs a blind tasting of a tiny flour-ratio tweak with **10,000 shoppers**. Out of 10,000, **5,120** pick the new loaf (`51.2%`) and **4,880** pick the old one (`48.8%`).

For large samples, base R's `prop.test()` runs a fast test (an approximate proportion test that closely matches `binom.test()` on large samples) and reports a 95% confidence interval. In the printed output, you can ignore `X-squared` and `df` and read `p-value` and the 95% confidence interval:

```r
# Compare prop.test() and binom.test() on 5,120 picks out of 10,000 shoppers
chain_test <- prop.test(5120, 10000, p = 0.5)
chain_test
#> 
#> 	1-sample proportions test with continuity correction
#> 
#> data:  5120 out of 10000, null probability 0.5
#> X-squared = 5.7121, df = 1, p-value = 0.01685
#> alternative hypothesis: true p is not equal to 0.5
#> 95 percent confidence interval:
#>  0.5021503 0.5218405
#> sample estimates:
#>     p 
#> 0.512
round(binom.test(5120, 10000, p = 0.5)$p.value, 5)
#> [1] 0.01684
```

Both tests give `p = 0.017`, comfortably below `0.05`. Yet the sample preference is `51.2%` (just 1.2 percentage points above 50%), and the 95% confidence interval spans only `50.2%` to `52.2%`. This is the gap between **statistical significance** (hard to blame on chance alone) and **practical importance** (worth retooling 40 ovens for).

=== step === quiz
## Predict What Growing the Sample Does

Suppose the new loaf genuinely appeals to exactly **52%** of shoppers, and you compare a small tasting (`52` of `100`) with a massive survey (`5,200` of `10,000`). Both give the exact same `52%` share.

::predict {"correct":3, "gate":true, "code":"c(small = prop.test(52, 100, p = 0.5)$p.value,\n  large = prop.test(5200, 10000, p = 0.5)$p.value)", "ok":"Right call. With 52 out of 100, p = 0.764 (totally routine luck). With 5,200 out of 10,000, the exact same 52% rate drops to p = 0.00007 because more data shrinks random wiggle around 50%.", "no":"A bigger sample squeezes random guessing variation tightly around 50%, so the exact same 2-point gap looks much harder to produce by luck."}
- Both p-values are identical because the preference is 52% in both groups.
- The 100-person tasting gives the smaller p-value.
- The 10,000-person survey gives a much smaller p-value.
- Both p-values stay above 0.05 because 52% is close to 50%.
::hint Think about how far 52% sits from 50% when you flip 100 coins versus 10,000 coins.
::hint A 2-point swing happens constantly in 100 flips (just 2 extra heads), but rarely in 10,000 flips (200 extra heads).

=== step === concept
## Trap 3: Treating p > 0.05 as Proof of Zero Effect

The third misreading swings to the opposite error: claiming a non-significant result proves no difference exists. Next weekend, your bakery tests a bold roasted-garlic sourdough, but only **8 customers** show up. **6 out of 8** pick the garlic loaf (`75%`).

Run `binom.test()` and read both the p-value and the confidence interval right underneath it:

```r
# Exact two-sided test for 6 picks out of 8 tasters on the garlic sourdough
garlic_test <- binom.test(6, 8, p = 0.5)
garlic_test
#> 
#> 	Exact binomial test
#> 
#> data:  6 and 8
#> number of successes = 6, number of trials = 8, p-value = 0.2891
#> alternative hypothesis: true probability of success is not equal to 0.5
#> 95 percent confidence interval:
#>  0.3491442 0.9681460
#> sample estimates:
#> probability of success 
#>                   0.75
```

Here `p = 0.289`, well above `0.05`. Does that prove the garlic loaf tastes identical to plain sourdough? Not at all! With only 8 voters, the 95% confidence interval stretches from **35%** (most prefer the regular loaf) all the way to **97%** (almost everyone loves it). Remember the core rule: **absence of evidence is not evidence of absence**.

=== step === tryit
## Try It: Read Both P-Value and Interval

A partner pastry shop tests a honey-oat scone against its classic butter scone with **20** blind tasters, and **14** prefer the honey-oat scone (`70%`).

Although `prop.test()` is built as a large-sample approximation, 20 tasters at `p = 0.5` is still large enough for a quick check. Fill in the `____` blanks to run `prop.test()` (with its default settings) against `p = 0.5`. Then `$p.value` pulls out just the p-value, and `$conf.int` pulls out the 95% confidence interval.

```r
# Run a proportion test for 14 picks out of 20 against p = 0.5
honey_test <- prop.test(____, ____, p = ____)
honey_test$p.value
honey_test$conf.int
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )[\\s\\S]*?(?:^|\\n)[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?prop\\.test[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?14(?![0-9])[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?20(?![0-9])[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?0?\\.50*(?![0-9.])(?:[ \\t]*,[ \\t]*(?:alternative[ \\t]*=[ \\t]*[\"']two\\.sided[\"']|correct[ \\t]*=[ \\t]*(?:TRUE|T))){0,2}[ \\t]*[)]", "gate":true, "ok":"Well done. You get p = 0.1175 and a 95% interval from 0.457 to 0.872: 14 of 20 does not rule out 50/50 guessing, yet it also remains consistent with an 87% favorite.", "no":"Call prop.test(14, 20, p = 0.5) with default settings (14 successes, 20 total tasters, null probability p = 0.5)."}
::hint Put `14` first, `20` second, and `0.5` after `p =`.
::hint Keep `prop.test()`'s default settings (pass only `14`, `20`, and `p = 0.5`).
::solution
```r
# Run a proportion test for 14 picks out of 20 against p = 0.5
honey_test <- prop.test(14, 20, p = 0.5)
honey_test$p.value
honey_test$conf.int
```

=== step === concept
## Side-by-Side Summary: Three Classic Traps

Whenever a report hands you a p-value, set it right beside the sample size and the 95% confidence interval before making a decision:

| Tasting | Picks and rate | Tempting misreading | Honest reading |
| --- | --- | --- | --- |
| 36-hour sourdough | 10 of 12 (`83.3%`), `p = 0.039` | "Only a 3.9% chance both loaves taste equal." | "If tasters only guessed, 10 or more (or 2 or fewer) picks would occur 3.9% of the time." |
| Chain flour tweak | 5,120 of 10,000 (`51.2%`), `p = 0.017` | "Big proof we should retool every oven!" | "Real edge likely exists, but 50.2% to 52.2% may be too tiny to matter." |
| Garlic sourdough | 6 of 8 (`75.0%`), `p = 0.289` | "No difference; customers cannot tell." | "Too small a test; the 95% interval spans 35% to 97%." |

Reading the **direction** of the probability, the **size** of the estimate, and the **width** of the interval keeps all three traps out of your decisions.

=== step === quiz
## Match Each Result to Its Honest Reading

Pair each tasting output on the left with the conclusion it actually supports on the right.

::match {"gate":true, "prompt":"Match each output to its honest plain-English conclusion:", "pairs":[["p = 0.039 (10 of 12 picks)","Under pure guessing, 10 or more (or 2 or fewer) picks happen about 3.9% of the time."],["p = 0.017 (5,120 of 10,000)","Unlikely to be pure chance, yet too small a gap to blindly overhaul production."],["p = 0.289 (6 of 8 picks)","Sample is too small to tell a real favorite apart from lucky guessing."],["95% confidence interval [0.502, 0.522]","Estimates the real size of the preference instead of giving a yes-or-no flag."]],"ok":"Every pairing is right on the money. Pairing the p-value with sample size and the confidence interval prevents all three classic misreadings.","no":"Check which tasting matches each claim: small n (6 of 8) means uncertainty, huge n (5,120 of 10,000) gives a tiny p for a small edge, and the confidence interval reports effect size."}
::hint Look for the result where 10,000 shoppers turned a tiny preference into a small p-value.
::hint Remember which statistic tells you the plausible size of the preference rather than tail probability.

=== step === quiz
## Pick the Accurate Statements About P-Values

Check every statement below that accurately describes what a p-value does (and does not) tell you.

::multi-select {"correct":[1,3], "gate":true, "ok":"Nailed it. A p-value assumes the null is true to measure how unusual the data looks, and large samples can make tiny gaps look statistically below 0.05. It never gives P(null | data) or proves zero effect.", "no":"Careful: select only statements that keep the conditional direction straight and avoid treating p > 0.05 as proof of zero difference."}
- A p-value of 0.039 assumes the two recipes taste the same and measures how often guessing gives a result at least that extreme.
- A p-value of 0.039 means there is a 3.9% probability that the two recipes actually taste the same.
- With 10,000 shoppers, a 1.2 percentage point edge can still produce a p-value below 0.05.
- A p-value of 0.289 proves customers have zero preference between the two recipes.
::hint Watch out for flipped wording that turns the p-value into the probability that the null hypothesis is true.
::hint Ask whether 8 customers giving p = 0.289 can truly rule out a large preference.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [The ASA's Statement on p-Values: Context, Process, and Purpose (Wasserstein & Lazar, 2016)](https://doi.org/10.1080/00031305.2016.1154108) - the American Statistical Association's six plain-language principles on what p-values can and cannot mean.
- [R stats documentation: binom.test()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html) - exact binomial test arguments, two-sided defaults, and confidence interval details.
- [R stats documentation: prop.test()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html) - large-sample proportion test details and continuity correction behavior.
- [OpenIntro Statistics (Hypothesis Testing)](https://www.openintro.org/book/os/) - open textbook chapters introducing null hypotheses, p-values, and confidence intervals side by side.

=== step === complete
## You Can Compute and Read P-Values Honestly

You can now calculate exact one-sided and two-sided p-values with `dbinom()`, `pbinom()`, and `binom.test()`, run large-sample approximate proportion tests with `prop.test()`, verify them with a simple `rbinom()` simulation loop, and explain in plain English that a p-value assumes the null hypothesis is true.

You can also spot all three classic traps: flipping `P(data | null)` into `P(null | data)`, mistaking a tiny p-value from a huge sample for a meaningful difference, and treating `p > 0.05` as proof of zero effect. Next in the course, you will use simulation directly to build tests even when no tidy binomial formula exists.
