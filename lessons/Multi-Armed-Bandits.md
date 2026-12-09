---
title: "Heterogeneous Treatment Effects Lesson 5: Multi-Armed Bandits"
catalog_blurb: "How adaptive allocation lowers regret, and why it breaks the usual significance test."
description: "Loopcart tests three button designs with Thompson sampling, cuts the fixed split's 40 lost conversions, and the usual significance test stops being trustworthy."
keywords: "multi-armed bandits, epsilon-greedy, Thompson sampling, regret minimization, explore-exploit tradeoff, adaptive allocation, bandit algorithms, sequential experimentation, online A/B testing, adaptive experiment inference"
post_type: "LESSON"
curriculum_id: "3.70.5"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "5"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Thompson-Sampling-and-Contextual-Bandits.html"
course_prev: "Causal-Forests-and-Honest-Estimation.html"
---

=== step === cover
## Multi-Armed Bandits

Today let's understand multi-armed bandits, the method behind adaptive A/B tests, using a simple and practical example.

Say a team is testing three different "Buy now" button designs on a checkout page, and wants to settle on the best one while losing as few sales as possible along the way.

The widget below runs that test: 400 visits, three designs, and two rules the team could use to decide who sees which button. Toggle between epsilon-greedy and Thompson sampling, and watch each rule's regret add up over the 400 visits. Regret is the sales a rule gives up by not showing the best button every time.

::widget bandit-explore {}

Notice how epsilon-greedy's line keeps climbing for the full 400 visits, while Thompson sampling's line bends over and flattens out well before the end. One rule keeps paying a steady price forever, and the other learns to stop paying it. That difference is the idea behind a bandit.

=== step === concept
## Three button designs, and the cost of finding out which wins

Loopcart is a checkout page company. Its product team has built three different designs for the "Buy now" button, A, B and C, and wants to know which one gets the most shoppers to complete their purchase.

Loopcart calls each visitor who reaches the button a round. A round shows one visitor exactly one of the three designs, and that visitor either buys or doesn't. Over 400 visits, Loopcart gets 400 rounds to work with.

Loopcart's team cannot see the true rates, but you can, because this is a worked example. Design A truly converts 30% of the people who see it. Design B truly converts 50%. Design C, the best of the three, truly converts 55%. These numbers never change, and no one at Loopcart knows them going in. The team can only find them by showing the designs and counting what happens.

That's the whole dilemma. You can't know which design is best without showing people the other two, and showing them costs you conversions while you find out. Every visit spent on design A or B instead of C is a visit that, in hindsight, earned less than it could have.

Let's set these facts up in R.

```r
# Set the three button designs' true conversion rates and how many visits the test gets
set.seed(1)
rates <- c(A = 0.30, B = 0.50, C = 0.55)
best <- max(rates)
T <- 400
rates
#>    A    B    C 
#> 0.30 0.50 0.55 
```

=== step === concept
## Regret: the price of the designs you didn't pick

Every round that doesn't show design C, the best one, earns less than a round that does. Add up that gap over every round of the test, and you get a number statisticians call regret.

$$\text{Regret}(T) = \sum_{t=1}^{T} \left( p_{\text{best}} - p_{\text{shown at round } t} \right)$$

Regret adds up how much less each round earned than it would have if design C had been shown. A round that did show design C contributes nothing to the sum, since there's no gap to pay.

Let's work out the regret for Loopcart's even split. Splitting 400 visits three ways gives about 133 visits each, and the one extra visit goes to design C: 133, 133 and 134.

```r
# Work out how many conversions the even split should earn, on average, and the regret against showing design C every time
n_per <- c(A = 133, B = 133, C = 134)
expected_conversions <- n_per * rates
expected_conversions
#>    A    B    C 
#> 39.9 66.5 73.7 
total_expected <- sum(expected_conversions)
total_expected
#> [1] 180.1
best_only_expected <- T * best
best_only_expected
#> [1] 220
regret_fixed_expected <- best_only_expected - total_expected
regret_fixed_expected
#> [1] 39.9

# Now run one real version of that same split and see what it actually earns
set.seed(11)
design <- c(rep(c("A", "B", "C"), 133), "C")
outcome <- rbinom(T, 1, rates[design])
fixed_split <- data.frame(round = 1:T, design = design, outcome = outcome)
conversions_by_design <- tapply(fixed_split$outcome, fixed_split$design, sum)
conversions_by_design
#>  A  B  C 
#> 41 61 83 
total_conversions <- sum(fixed_split$outcome)
total_conversions
#> [1] 185
regret_fixed_realized <- best_only_expected - total_conversions
regret_fixed_realized
#> [1] 35
```

A figure like 39.9 conversions is not a count anyone sees. It is an average: what the even split would produce if you repeated this test over and over. A single run, like the one just above, lands close to that average without hitting it exactly. This run earned 185 conversions against the 220 that design C alone would have earned, a regret of 35, close to the 39.9 the formula predicts.

Either way you compute it, Loopcart's even split gives up somewhere around 35 to 40 conversions, out of 400 visits, just from splitting attention evenly across three designs instead of already knowing which one to show.

=== step === widget
## What a fixed split spends over 400 visits

Watch how each design's conversions grow under the even split as the 400 visits go by, against a fourth line showing what the test would have earned had every visit gone to design C.

::widget chart-plotter {"data":[{"x":20,"y":1,"fill":"A"},{"x":40,"y":1,"fill":"A"},{"x":60,"y":3,"fill":"A"},{"x":80,"y":3,"fill":"A"},{"x":100,"y":5,"fill":"A"},{"x":120,"y":5,"fill":"A"},{"x":140,"y":6,"fill":"A"},{"x":160,"y":7,"fill":"A"},{"x":180,"y":11,"fill":"A"},{"x":200,"y":15,"fill":"A"},{"x":220,"y":19,"fill":"A"},{"x":240,"y":22,"fill":"A"},{"x":260,"y":26,"fill":"A"},{"x":280,"y":27,"fill":"A"},{"x":300,"y":29,"fill":"A"},{"x":320,"y":31,"fill":"A"},{"x":340,"y":34,"fill":"A"},{"x":360,"y":38,"fill":"A"},{"x":380,"y":38,"fill":"A"},{"x":400,"y":41,"fill":"A"},{"x":20,"y":1,"fill":"B"},{"x":40,"y":2,"fill":"B"},{"x":60,"y":5,"fill":"B"},{"x":80,"y":8,"fill":"B"},{"x":100,"y":12,"fill":"B"},{"x":120,"y":15,"fill":"B"},{"x":140,"y":19,"fill":"B"},{"x":160,"y":23,"fill":"B"},{"x":180,"y":24,"fill":"B"},{"x":200,"y":28,"fill":"B"},{"x":220,"y":32,"fill":"B"},{"x":240,"y":36,"fill":"B"},{"x":260,"y":42,"fill":"B"},{"x":280,"y":42,"fill":"B"},{"x":300,"y":47,"fill":"B"},{"x":320,"y":50,"fill":"B"},{"x":340,"y":50,"fill":"B"},{"x":360,"y":54,"fill":"B"},{"x":380,"y":57,"fill":"B"},{"x":400,"y":61,"fill":"B"},{"x":20,"y":3,"fill":"C"},{"x":40,"y":9,"fill":"C"},{"x":60,"y":15,"fill":"C"},{"x":80,"y":20,"fill":"C"},{"x":100,"y":26,"fill":"C"},{"x":120,"y":28,"fill":"C"},{"x":140,"y":30,"fill":"C"},{"x":160,"y":32,"fill":"C"},{"x":180,"y":38,"fill":"C"},{"x":200,"y":42,"fill":"C"},{"x":220,"y":45,"fill":"C"},{"x":240,"y":49,"fill":"C"},{"x":260,"y":53,"fill":"C"},{"x":280,"y":58,"fill":"C"},{"x":300,"y":62,"fill":"C"},{"x":320,"y":66,"fill":"C"},{"x":340,"y":71,"fill":"C"},{"x":360,"y":73,"fill":"C"},{"x":380,"y":78,"fill":"C"},{"x":400,"y":83,"fill":"C"},{"x":20,"y":11,"fill":"Best only"},{"x":40,"y":22,"fill":"Best only"},{"x":60,"y":33,"fill":"Best only"},{"x":80,"y":44,"fill":"Best only"},{"x":100,"y":55,"fill":"Best only"},{"x":120,"y":66,"fill":"Best only"},{"x":140,"y":77,"fill":"Best only"},{"x":160,"y":88,"fill":"Best only"},{"x":180,"y":99,"fill":"Best only"},{"x":200,"y":110,"fill":"Best only"},{"x":220,"y":121,"fill":"Best only"},{"x":240,"y":132,"fill":"Best only"},{"x":260,"y":143,"fill":"Best only"},{"x":280,"y":154,"fill":"Best only"},{"x":300,"y":165,"fill":"Best only"},{"x":320,"y":176,"fill":"Best only"},{"x":340,"y":187,"fill":"Best only"},{"x":360,"y":198,"fill":"Best only"},{"x":380,"y":209,"fill":"Best only"},{"x":400,"y":220,"fill":"Best only"}],"geoms":["line"],"x":"round","y":"cumulative conversions","code":{"line":"ggplot(fixed_split, aes(round, conversions, color = group)) +\n  geom_line()"}}

Designs A, B and C each creep up slowly, at roughly a third of the pace of the Best only line, because each design is shown on only about a third of the visits. Nobody saw the Best only line: it is what the test would have earned had all 400 visits gone to design C, climbing at a steady 0.55 conversions per round. By round 400, A, B and C together earned 41 + 61 + 83 = 185 conversions, well short of the 220 the Best only line reaches. That gap is the same regret you just worked out by formula.

=== step === quiz
## Quick check: regret

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The number of visits the even split sent to design A, the worst of the three. ::no
- The conversions Loopcart's even split is expected to give up, over all 400 visits, by not showing design C to everyone. ::ok That's it. Regret adds up, over every round of the test, the gap between what the best design would have earned and what the design shown earned.
- The difference between design B's rate and design C's rate, 5 percentage points. ::no
- The number of additional visits the test would need before it could declare a winner. ::no Regret isn't about rate differences or sample size. It's the conversions a test gives up, summed over every round, by splitting attention across worse designs instead of already knowing which one to show. Loopcart's even split gives up around 35 to 40 of them over 400 visits.

=== step === concept
## Epsilon-greedy: mostly exploit, sometimes explore

The simplest fix to a fixed split is to stop splitting evenly and start favoring whichever design looks best so far.

Epsilon-greedy does that with one rule. On 90% of rounds, it exploits: it shows the design with the best observed conversion rate so far, based only on what it has seen. On the other 10% of rounds, it explores: it picks one of the three designs at random, regardless of which looks best.

Trace a handful of rounds by hand to see the rule work. Say design C has been shown 10 times and converted 6 of them, a 60% observed rate so far. Design B has been shown 8 times and converted 3, 38%. Design A hasn't been shown yet. On the next round, 90% of the time epsilon-greedy shows design C, because 60% is the best rate seen so far. The other 10% of the time, it picks any of the three at random, including design A, untested so far.

Let's run the rule over Loopcart's 400 rounds and see what it does.

```r
# Run epsilon-greedy over 400 rounds and tally what each design earned
set.seed(21)
epsilon <- 0.1
designs <- names(rates)
pulls <- c(A = 0, B = 0, C = 0)
rewards <- c(A = 0, B = 0, C = 0)
for (round in 1:T) {
  if (all(pulls == 0) || runif(1) < epsilon) {
    chosen <- sample(designs, 1)
  } else {
    avg_rate <- ifelse(pulls > 0, rewards / pulls, 0)
    chosen <- designs[which.max(avg_rate)]
  }
  outcome_i <- rbinom(1, 1, rates[chosen])
  pulls[chosen] <- pulls[chosen] + 1
  rewards[chosen] <- rewards[chosen] + outcome_i
}
egreedy_run <- list(pulls = pulls, rewards = rewards)
pulls
#>   A   B   C 
#>  10 175 215 
regret_egreedy <- T * best - sum(pulls * rates)
regret_egreedy
#> [1] 11.25
```

Epsilon-greedy showed design C, the real best design, 215 times out of 400, more than half the test, against only 10 visits for design A. Once C's observed rate pulled ahead early on, epsilon-greedy showed it most of the time. This allocation has an expected regret of 11.25 conversions, far below the fixed split's 39.9. Leaning toward whatever looks best so far, instead of splitting evenly forever, is most of the saving a bandit buys you.

But look at design A again: 10 visits, all from the random 10%. Even once C's advantage is obvious, epsilon-greedy keeps spending that same 10% exploring at random, forever. That's why its regret curve on the cover widget never flattens: it pays a fixed, steady price for exploring, at round 400 and at round 4,000,000 alike.

=== step === concept
## Thompson sampling: picking the highest plausible guess

Epsilon-greedy explores blindly: the fixed 10% ignores whether a design's rate is already well known or barely tested. Thompson sampling explores smarter: it explores a design more when less evidence has built up for it.

For every design, Thompson sampling draws one plausible guess at that design's true rate, built from how many times the design has been shown and how many of those shows converted. A design shown only a few times has little evidence behind it, so its guess is drawn from a wide range of plausible rates. A design shown hundreds of times has a lot of evidence, so its guess is drawn from a narrow range, close to its observed rate. On each round, the design whose guess comes out highest is the one shown.

To see the wide and narrow ranges side by side, take one design shown only 10 times, with 5 of them converting, and another shown 200 times, with 110 converting.

```r
# Compare the range of plausible rates for a lightly tested design against a heavily tested one
set.seed(31)
few_pulls_range <- qbeta(c(0.025, 0.975), 6, 6)      # 5 of 10 converted
many_pulls_range <- qbeta(c(0.025, 0.975), 111, 91)  # 110 of 200 converted
round(few_pulls_range, 3)
#> [1] 0.234 0.766
round(many_pulls_range, 3)
#> [1] 0.481 0.617
few_pulls_draw <- rbeta(1, 6, 6)
many_pulls_draw <- rbeta(1, 111, 91)
round(few_pulls_draw, 3)
#> [1] 0.509
round(many_pulls_draw, 3)
#> [1] 0.557
```

The lightly tested design's plausible rates spread from 0.234 to 0.766, practically anything. The heavily tested design's plausible rates stay tucked between 0.481 and 0.617. One draw from each, 0.509 and 0.557 here, lands inside that design's range, but the lightly tested design's draw could just as easily have come out near 0.2 or near 0.8 next time.

That's why a clearly worse design almost stops getting shown on its own. Once Thompson sampling has tried a design enough times to pin its rate down narrowly, and that narrow range sits below another design's rate, the worse design's guess is rarely the highest one in the room. Thompson sampling doesn't need a rule that says stop exploring design A. It just runs out of reasons to.

=== step === concept
## Why the allocation itself breaks the usual test
::prose-only the point is a single broken assumption inside a formula the reader already half-knows; no new visual earns its place here

A fixed 1/3 split locks in, before a single visitor shows up, exactly how many will see each design: about 133, 133 and 134. Those counts never move once the test starts, no matter what anyone buys or doesn't.

Compare that to the ordinary test for comparing two rates, the two-proportion z-test:

$$z = \frac{\hat{p}_A - \hat{p}_B}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}$$

The top of that fraction is the gap between the two designs' observed rates. The bottom is the standard error, built from the pooled rate across both designs and each design's visitor count, \(n_A\) and \(n_B\). The standard error treats \(n_A\) and \(n_B\) as fixed numbers, known before the test ran.

[WARNING]
Under epsilon-greedy or Thompson sampling, \(n_A\) and \(n_B\) are not fixed. Every visitor's chance of seeing design A depends on how design A and every other design performed on every earlier visitor. By the time the test ends, how many people saw design A is itself a random outcome, tangled up with the results the test is evaluating. The standard error formula above does not account for this randomness, so the p-value and confidence interval it produces no longer mean what they are supposed to.

=== step === widget
## What a false alarm looks like when nothing is different

Set up a world where the rule's cleverness can't help it: all three designs secretly convert at the same rate, 45%. Any difference the test finds here is noise, because there is nothing to find.

Replay the same kind of adaptive rule from the last two steps, 300 times, 400 rounds each. Each round, draw a plausible guess for every design and show whichever comes out highest. At the end of every replay, run the ordinary two-proportion z-test comparing design A's observed rate against design B's, the test from the last step.

```r
# Replay an adaptive rule 300 times in a world where all three designs truly convert at 45%
set.seed(99)
REPS <- 300
null_rate <- 0.45
z_stats <- numeric(REPS)
for (rep_i in 1:REPS) {
  pulls2 <- c(0, 0, 0)
  rewards2 <- c(0, 0, 0)
  for (round in 1:T) {
    draws <- rbeta(3, rewards2 + 1, pulls2 - rewards2 + 1)
    chosen <- which.max(draws)
    outcome_i <- rbinom(1, 1, null_rate)
    pulls2[chosen] <- pulls2[chosen] + 1
    rewards2[chosen] <- rewards2[chosen] + outcome_i
  }
  pA <- rewards2[1] / pulls2[1]
  pB <- rewards2[2] / pulls2[2]
  p_pool <- (rewards2[1] + rewards2[2]) / (pulls2[1] + pulls2[2])
  se <- sqrt(p_pool * (1 - p_pool) * (1 / pulls2[1] + 1 / pulls2[2]))
  z_stats[rep_i] <- (pA - pB) / se
}
sd(z_stats)
#> [1] 1.175203
mean(abs(z_stats) > 1.96)
#> [1] 0.1033333
sum(abs(z_stats) > 1.96)
#> [1] 31
```

A textbook z-statistic, when nothing real is going on, should spread out like a standard normal curve, a spread of 1. These 300 came out with a spread of 1.175, wider than the textbook curve allows. The chart below makes that gap visible.

::widget chart-plotter {"data":[{"x":2.2},{"x":-1.51},{"x":-1.33},{"x":-0.22},{"x":-0.86},{"x":0.82},{"x":1.78},{"x":-0.67},{"x":-1.24},{"x":-1.14},{"x":-1.35},{"x":-1.6},{"x":-1.54},{"x":0.05},{"x":-1.9},{"x":-0.31},{"x":-0.67},{"x":1.34},{"x":-0.75},{"x":0.52},{"x":1.68},{"x":-1.33},{"x":1.02},{"x":-0.63},{"x":0.72},{"x":-2.02},{"x":1.19},{"x":-1.42},{"x":2.2},{"x":-1.66},{"x":1.79},{"x":-0.73},{"x":-1.27},{"x":0.57},{"x":-0.78},{"x":-0.93},{"x":-1.36},{"x":-1.65},{"x":-2.03},{"x":-0.44},{"x":0.25},{"x":-0.69},{"x":1.55},{"x":-0.07},{"x":1.91},{"x":-0.57},{"x":-1.26},{"x":0.1},{"x":-2.17},{"x":0.5},{"x":-0.7},{"x":0.31},{"x":-1.83},{"x":1.8},{"x":-0.57},{"x":0.48},{"x":-0.41},{"x":0.36},{"x":-0.53},{"x":-1.99},{"x":2.15},{"x":-0.07},{"x":-1.29},{"x":0.07},{"x":-1.2},{"x":0.36},{"x":1.62},{"x":-0.57},{"x":0.46},{"x":2.35},{"x":-0.5},{"x":0.21},{"x":-0.96},{"x":-0.84},{"x":0.43},{"x":0.21},{"x":1.98},{"x":-1.22},{"x":1.16},{"x":0.96},{"x":1.51},{"x":1.97},{"x":0.22},{"x":0.2},{"x":-0.61},{"x":-0.1},{"x":-0.28},{"x":0.58},{"x":-1.15},{"x":-1.61},{"x":1.88},{"x":0.67},{"x":-0.7},{"x":-2.18},{"x":-0.53},{"x":-0.14},{"x":0.74},{"x":-0.66},{"x":2.43},{"x":-2.15},{"x":0.44},{"x":1.37},{"x":0.52},{"x":0.76},{"x":-0.85},{"x":0.34},{"x":-0.75},{"x":-2.43},{"x":-0.62},{"x":-0.32},{"x":-0.69},{"x":1.09},{"x":0.37},{"x":0.59},{"x":0.49},{"x":-1.16},{"x":-0.2},{"x":1.2},{"x":-0.29},{"x":-0.99},{"x":-0.1},{"x":-0.08},{"x":-0.13},{"x":2.24},{"x":-0.22},{"x":1.06},{"x":-2.01},{"x":1.72},{"x":1.21},{"x":-0.23},{"x":0.59},{"x":-1},{"x":-0.62},{"x":-1.07},{"x":-0.74},{"x":0.81},{"x":-0.84},{"x":-0.16},{"x":1.74},{"x":-0.45},{"x":-1.42},{"x":-1.46},{"x":0.03},{"x":2.28},{"x":1.42},{"x":1.49},{"x":-0.21},{"x":1.84},{"x":0.04},{"x":-0.16},{"x":0.84},{"x":-1.27},{"x":0.44},{"x":2.03},{"x":1.17},{"x":-0.92},{"x":1.94},{"x":-1.37},{"x":0.26},{"x":-0.35},{"x":-0.71},{"x":0.03},{"x":0.92},{"x":1.29},{"x":0.14},{"x":-0.69},{"x":-2.81},{"x":0.63},{"x":-1.04},{"x":-0.29},{"x":1.29},{"x":1.43},{"x":0.77},{"x":0.38},{"x":1.86},{"x":0.38},{"x":-0.18},{"x":2.6},{"x":-0.96},{"x":1.22},{"x":-1.77},{"x":2.03},{"x":0.01},{"x":0.54},{"x":1.98},{"x":-1.56},{"x":-1.57},{"x":-1.46},{"x":-1.68},{"x":1.13},{"x":-1.42},{"x":0.36},{"x":0.78},{"x":1.06},{"x":-0.57},{"x":-0.52},{"x":-0.03},{"x":1.71},{"x":-0.7},{"x":-2},{"x":2.32},{"x":1.92},{"x":-0.08},{"x":0.72},{"x":0.76},{"x":-0.67},{"x":-1.7},{"x":-0.87},{"x":-0.29},{"x":-0.52},{"x":-1.6},{"x":2.14},{"x":1.02},{"x":-1.27},{"x":1.28},{"x":0.55},{"x":2.08},{"x":-1.18},{"x":-1.38},{"x":1.22},{"x":-0.1},{"x":-0.86},{"x":1.16},{"x":0.84},{"x":-1.54},{"x":-2.38},{"x":-0.12},{"x":-1.11},{"x":1.11},{"x":0.4},{"x":0.27},{"x":2.09},{"x":1.57},{"x":-0.63},{"x":1.44},{"x":0.33},{"x":1.19},{"x":-0.3},{"x":-0.2},{"x":-2.52},{"x":0.29},{"x":1.81},{"x":-0.14},{"x":0.15},{"x":-0.11},{"x":-0.56},{"x":-2.05},{"x":-0.19},{"x":-1.66},{"x":-0.69},{"x":1.4},{"x":0.53},{"x":-0.08},{"x":0.55},{"x":1.02},{"x":0.46},{"x":2.64},{"x":0.59},{"x":-0.08},{"x":1.52},{"x":-0.02},{"x":0.62},{"x":1.14},{"x":-0.18},{"x":0.1},{"x":0.13},{"x":0.27},{"x":1.05},{"x":1.29},{"x":-1.34},{"x":0.58},{"x":0.56},{"x":0.64},{"x":1.06},{"x":1.23},{"x":0.13},{"x":-0.17},{"x":0.51},{"x":0.18},{"x":-0.12},{"x":1.12},{"x":0.34},{"x":-1.33},{"x":-1},{"x":0.16},{"x":1.89},{"x":-1.39},{"x":0.29},{"x":1.22},{"x":0.98},{"x":0.6},{"x":0.63},{"x":-0.24},{"x":-1.27},{"x":-1.01},{"x":-1.84},{"x":0.48},{"x":1.65},{"x":1.35},{"x":-0.39}],"geoms":["density"],"x":"z value","y":"density","code":{"density":"ggplot(z_stats, aes(z)) +\n  geom_density(fill = \"steelblue\", alpha = 0.4) +\n  stat_function(fun = dnorm, linetype = \"dashed\")"}}

The filled curve is the 300 simulated z-statistics. The dashed line is the textbook standard normal curve the ordinary test assumes those statistics should follow. The filled curve runs a little wider than the dashed one on both sides. That extra spread let 31 of the 300 replays, about 10.3%, clear the usual plus-or-minus-1.96 cutoff and get called significant, on data where there was nothing to find. That is roughly double the test's nominal 5% false-alarm rate.

=== step === quiz
## Reading a result from an adaptive test

Suppose a Loopcart-style team runs Thompson sampling on a new pair of button designs for 400 visits, then runs the ordinary two-proportion z-test on whatever counts came out of it. The test comes back with p = 0.02.

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Nothing is wrong. Each round still assigns the visitor to a design at random, so the test's usual assumptions hold. ::no
- Thompson sampling doesn't actually randomize anything, it just always shows whichever design looks best. ::no
- The test's formula assumes each design's visitor count was fixed before the experiment started. Thompson sampling let each design's count depend on every earlier round's outcome, so that assumption is already broken by the time p = 0.02 shows up. ::ok Exactly. The round-by-round randomness is real, but the two-proportion test was never built to handle a visitor count that moves with the data it's testing.
- Nothing is wrong, as long as both designs end up with roughly equal visitor counts by the end. ::no The problem isn't whether the counts happen to end up close. It's that Thompson sampling let those counts depend on the outcomes themselves, round by round, which breaks the fixed-sample-size assumption the standard error formula relies on, no matter how the counts land at the end.

=== step === tryit
## Your turn: regret under epsilon-greedy's own pull counts

`egreedy_run$pulls` still holds how many times each design got shown in the epsilon-greedy run from two steps back: 10 for A, 175 for B, 215 for C. `rates` and `best` are unchanged from when you first set them.

Write a one-line expression for the regret those pull counts are expected to give up: the best design's rate times the total rounds, minus what each design's pull count is expected to earn at that design's rate.

```r
# egreedy_run$pulls holds the per-design pull counts from epsilon-greedy's run.
# Write one line that returns the regret those pull counts are expected to
# give up, using best, T and rates.
```
::check {"regex": "best\\s*[*]\\s*T\\s*-\\s*sum[(]egreedy_run[$]pulls\\s*[*]\\s*rates[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: about 11.25. Compare that to the 39.9 for the fixed split from a few steps back. Letting the test lean toward the design that looks best, instead of splitting evenly forever, is most of the saving.", "no": "Adapt the regret formula from a few steps back to this allocation: best * T - sum(egreedy_run$pulls * rates)."}
::solution
```r
# The regret epsilon-greedy's own allocation is expected to give up
best * T - sum(egreedy_run$pulls * rates)
#> [1] 11.25
```

=== step === concept
## References

- [Robbins, H. (1952), Some Aspects of the Sequential Design of Experiments](https://doi.org/10.1090/S0002-9904-1952-09620-8) - Bulletin of the American Mathematical Society, 58(5), 527-535. The paper that first posed the problem of deciding which of several options to keep testing while you are still testing it.
- [Agrawal, S. and Goyal, N. (2012), Analysis of Thompson Sampling for the Multi-Armed Bandit Problem](https://arxiv.org/abs/1111.1797) - COLT 2012. The proof behind Thompson sampling's lower regret.
- [Lattimore, T. and Szepesvari, C. (2020), Bandit Algorithms (free PDF)](https://tor-lattimore.com/downloads/book/book.pdf) - Cambridge University Press. The rigorous modern reference for regret and the algorithms that minimise it.
- [Hadad, V., Hirshberg, D. A., Zhan, R., Wager, S. and Athey, S. (2021), Confidence Intervals for Policy Evaluation in Adaptive Experiments](https://arxiv.org/abs/1911.02768) - PNAS. Why the usual confidence interval needs adjusting once an adaptive rule chose who saw what.

=== step === complete
## What you can do now with adaptive allocation

Loopcart's three button designs gave you three numbers worth keeping.

- Splitting visits evenly across three designs for the whole test gives up about 35 to 40 conversions, out of 400 visits, compared to already knowing which design to show.
- Letting the test lean toward whichever design looks best so far, the way epsilon-greedy and Thompson sampling both do, cuts that regret a lot. Thompson sampling's regret curve also flattens out faster than epsilon-greedy's ever does.
- That same leaning is what breaks the ordinary significance test. When you replayed an adaptive rule 300 times on three designs that truly converted at the same rate, about 10% of the replays still got called significant, roughly double the test's nominal 5%.

Carry this tradeoff forward. Reach for a bandit when the goal is squeezing out as many conversions as possible, and nobody needs a trustworthy p-value or confidence interval at the end. Keep the fixed, even split when the team needs one of those: a launch decision, a report to stakeholders, anything where how confident you are matters as much as which design won.

Next, you'll build the Thompson sampler from scratch, and extend it to use context about who's visiting, not just which design they saw.
