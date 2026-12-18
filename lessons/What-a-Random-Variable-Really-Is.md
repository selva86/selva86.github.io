---
title: "Probability and Estimation Lesson 1: Random Variables, Expectation, and Variance"
post_type: "LESSON"
curriculum_id: "4.10.1"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "1"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "The-Four-Distributions-Inference-Runs-On.html"
course_prev: ""
catalog_blurb: "What a random variable is, and why its expectation never depends on your sample."
description: "Learn what a random variable is, tell discrete from continuous variables apart, and compute expected value, variance, and standard deviation in R."
keywords: "random variable, discrete random variable, continuous random variable, expected value, variance, standard deviation, R"
---

=== step === cover
## Random Variables, Expectation, and Variance

<img src="www/lesson-scenes/What-a-Random-Variable-Really-Is.svg" alt="A wooden ring-toss peg stand with three pegs, three toss rings, and a flat stopwatch" class="lesson-scene-img">

At a weekend street fair, a ring-toss booth gives you 3 tosses per game. Before you step up, you want to know two things:

- What score do players usually get?
- How wildly do scores jump from game to game?

Turn random toss outcomes into numbers, then compute the game's exact center and spread in R.

=== step === concept
## A Random Variable Is a Rule, Not One Score

Suppose one player lands the first toss, misses the second, and lands the third: `(Hit, Miss, Hit)`. You can summarize that whole game by counting the hits, giving `2`.

A **random variable** (usually written capital `X`) is the fixed rule that maps every possible random outcome to a number. The single score `2` from one turn is just one **observed value** (lowercase `x`), not the variable itself.

Each toss hits with a 30% chance (`0.3`) and misses with a 70% chance (`0.7`), independently (one toss does not affect the next, so you multiply their chances, e.g. `0.7 * 0.7 * 0.7 = 0.343`).

The diagram below maps every sequence to its score `x` and lists the probabilities (written `p`).

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/outcome-to-number.svg" alt="Diagram mapping all eight outcomes of three ring tosses through the rule count the hits to values 0, 1, 2, and 3 with probabilities 0.343, 0.441, 0.189, and 0.027" class="lesson-diagram">

Because 3 sequences give 1 hit and 3 give 2 hits, the four probabilities are `0.343`, `0.441`, `0.189`, and `0.027`.

=== step === concept
## Discrete vs. Continuous Random Variables

Compare two numbers you could record at that same booth:

- Number of ringers in a game: only `0`, `1`, `2`, or `3` (you can count them, and you can never score `1.5`).
- Wait time in the booth line: `2.4` minutes, `2.41` minutes, or `2.418` minutes (you measure it on a smooth scale).

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/discrete-vs-continuous.svg" alt="Two stacked number lines comparing discrete ringers at 0, 1, 2, and 3 with gaps between them against continuous wait time from 0 to 10 minutes with a zoom showing 2.4, 2.41, and 2.418" class="lesson-diagram">

A **discrete** random variable takes countable values with gaps between them. A **continuous** random variable is measured along a continuum, so another possible value sits between any two readings.

Discrete rules come first because their exact center and spread are simple sums of each value times its probability.

=== step === quiz
## Check: Rule, Value, or Type?

Match each description from the ring-toss booth to the right term.

::match {"gate":true, "prompt":"Match each item on the left to its exact meaning on the right.", "pairs":[["Count the hits in 3 tosses","Random variable (the rule X)"],["You landed 2 ringers on your first turn","Observed value (one result x)"],["Ringers in a game (0, 1, 2, or 3)","Discrete random variable"],["Wait time in line (2.418 minutes)","Continuous random variable"]], "ok":"Spot on. The rule X exists before you play, one turn yields an observed value x, counts are discrete, and measured times are continuous.", "no":"Look for the action verb (a rule), a single completed turn (one observed value), countable outcomes with gaps (discrete), and measured time (continuous)."}
::hint Ask which item describes a rule you apply to any game, and which item describes just one game that already happened.
::hint Countable outcomes with gaps are discrete; measurements that allow finer decimals are continuous.

=== step === widget
## Watch the Rule Play Out

A random variable never promises one fixed score. Instead, its probabilities tell you how often each score appears across many games.

Each game gives 3 independent tosses with a 30% chance to land each ring. Suppose 2 or more ringers earn a bonus sticker.

::widget luck-simulator {"trials":3, "p":0.3, "observed":2, "unit":"ringers", "seed":42}

Click **Run 1 game**, then **Run 100**, then **Run 1,000**. Watch `1` ringer become the tallest bar (`0` close behind at roughly four-fifths as tall, `2` under half as tall, and `3` tiny).

Also watch the orange bonus-sticker bars (`2 or more ringers`, labeled 'Luck reached' in the readout) settle near `21.6%` (`18.9% + 2.7%`).

=== step === quiz
## Intuition Check: Where Is the Center?

The four scores are `0`, `1`, `2`, and `3` ringers, with probabilities `0.343`, `0.441`, `0.189`, and `0.027`.

Before seeing the formula, drag the slider to estimate the long-run average ringers per game.

::slider-guess {"gate":true, "min":0, "max":3, "step":0.1, "start":1.5, "answer":0.9, "tol":0.25, "label":"Estimated long-run average ringers per game", "unit":" ringers", "ok":"Nice intuition. The exact long-run average is 0.90 ringers per game, pulled well below 1.5 because 0 and 1 dominate.", "no":"Notice that 1.5 treats rare 3-ringer games as just as common as 0 and 1. Pull the slider toward the scores that happen most often."}
::hint Add the chances for 0 and 1 ringer: 0.343 + 0.441 is almost 0.80 (8 in 10 games).
::hint Only 2.7% of games hit 3 ringers, so the balance point sits just below 1.

=== step === concept
## Expected Value Weights Each Outcome by Probability

The naive average `(0 + 1 + 2 + 3) / 4 = 1.5` ignores that `1` happens over 16 times as often as `3`.

Multiply each score by its probability first: `0 * 0.343 + 1 * 0.441 + 2 * 0.189 + 3 * 0.027 = 0.90`.

In general, multiply every value `x` by its probability `p`, then add the products.

That weighted average is the **expected value**, written `E[X]`. It is the balance point of the rule, even when it is not a possible single-game score (you can never land `0.9` ringers on one turn).

```r
# Compute the naive average vs the expected value E[X]
x <- c(0, 1, 2, 3)
p <- c(0.343, 0.441, 0.189, 0.027)

sum(p)
#> [1] 1
mean(x)
#> [1] 1.5
ev <- sum(x * p)
ev
#> [1] 0.9
```

Checking `sum(p)` confirms the probabilities add to `1`, meaning no outcomes are missing. Then `sum(x * p)` weights each score by how often it occurs, giving `E[X] = 0.9`.

::prose-only this step verifies the weighted-sum formula directly in R

=== step === quiz
## Check: Does Sample Size Change Expected Value?

Suppose Maya plays `10` games at this booth, and Devon plays `5,000` games at the exact same booth.

Which statement about `E[X] = 0.9` is true?

::quiz {"correct":2, "gate":true, "retry":true}
- It drops closer to 0 for Devon because misses pile up faster. ::no Missed tosses happen in the same 70% share either way, so the rule itself does not tilt lower.
- It stays fixed at 0.9 for both Maya and Devon. ::ok Exactly. E[X] depends only on the rule values x and probabilities p, never on the sample size n.
- It grows larger for Devon because Devon scores more total ringers. ::no Total ringers grow with more games, but E[X] is the per-game average of the rule, not a total.
- It cannot be known until both players finish playing. ::no We just computed E[X] = 0.9 straight from the booth rule before playing a single game.
::hint Look at the formula you just ran: sum(x * p). Does the number of games appear anywhere inside it?

=== step === concept
## Fixed Rule vs. Sample Average

When you actually play the game, your **sample average** bounces around from run to run. As you play more games, that moving sample average settles closer to the fixed `E[X] = 0.9`.

The code below simulates `10`, `500`, and `50,000` games using `sample()`. Here `set.seed(101)` locks the random draws, and `round(..., 3)` trims the printed output to 3 decimals.

Inside `sample()`, `replace = TRUE` lets every game reuse `0` to `3`, while `prob = p` draws each score with its probability from `p`.

```r
# Compare the fixed E[X] against simulated sample averages
set.seed(101)
x <- c(0, 1, 2, 3)
p <- c(0.343, 0.441, 0.189, 0.027)

g10 <- sample(x, size = 10, replace = TRUE, prob = p)
g500 <- sample(x, size = 500, replace = TRUE, prob = p)
g50000 <- sample(x, size = 50000, replace = TRUE, prob = p)

round(c(exact = sum(x * p), n_10 = mean(g10), n_500 = mean(g500), n_50000 = mean(g50000)), 3)
#>   exact    n_10   n_500 n_50000 
#>   0.900   0.500   0.884   0.907
```

With only `10` games, the average lands far off at `0.500`. At `500` games (`n_500`), it closes in at `0.884`, and by `50,000` games it sits at `0.907`, right next to the fixed `0.900` that never moved.

::prose-only this step compares simulated sample means directly against the fixed theoretical value in R

=== step === quiz
## Quick Recap: Rule, Type, and Expectation

Complete both blanks using the exact terms you just learned.

::fill-blank {"gate":true, "prompt":"A ___ random variable can only take countable values with gaps between them, while its ___ stays fixed no matter how many games you sample.", "blanks":["discrete","expected value"], "bank":["discrete","expected value","continuous","sample average"], "ok":"Exactly right. Discrete rules take countable values, and expected value is fixed by the rule rather than by sample size.", "no":"Think about which type has gaps between values, and which center stays locked regardless of how many games you play."}
::hint Ringers (0, 1, 2, 3) are countable with no 1.5 in between.
::hint A sample average changes every time you play; its theoretical target does not.

=== step === concept
## Why the Average Misses Half the Story

Imagine a second game next door, Booth B. It gives `0` points 90% of the time and `9` points 10% of the time, so its expected value is also `0 * 0.9 + 9 * 0.1 = 0.9`.

Both booths average `0.9`, yet Booth B feels completely different: mostly nothing, with rare big jumps. To measure that spread, you might try averaging the gaps `(x - ev)` weighted by `p`:

```r
# Unsquared weighted gaps cancel out to zero
x <- c(0, 1, 2, 3)
p <- c(0.343, 0.441, 0.189, 0.027)
ev <- sum(x * p)

gaps <- x - ev
gaps
#> [1] -0.9  0.1  1.1  2.1
round(sum(gaps * p), 10)
#> [1] 0
```

Negative gaps below `0.9` cancel positive gaps above `0.9`, always leaving `0` (we round to 10 decimals to clean up tiny computer rounding dust). Squaring every gap first stops the cancellation.

::prose-only this step shows with a four-line R check why unsquared deviations always cancel to zero

=== step === concept
## Variance and Standard Deviation Measure Spread

Squaring each gap from `E[X]` and taking its probability-weighted sum gives the **variance**: `Var[X] = sum((x - ev)^2 * p)`. Because the gaps are squared, variance uses squared units (squared ringers for Booth A, squared points for Booth B).

Taking the square root gives the **standard deviation**, `SD = sqrt(Var[X])`, which brings the spread back into the original units.

```r
# Compare spread at Booth A (0..3) vs Booth B (0 or 9)
x_a <- c(0, 1, 2, 3)
p_a <- c(0.343, 0.441, 0.189, 0.027)
ev_a <- sum(x_a * p_a)
var_a <- sum((x_a - ev_a)^2 * p_a)

x_b <- c(0, 9)
p_b <- c(0.9, 0.1)
ev_b <- sum(x_b * p_b)
var_b <- sum((x_b - ev_b)^2 * p_b)

round(c(ev_a = ev_a, var_a = var_a, sd_a = sqrt(var_a)), 2)
#>  ev_a var_a  sd_a 
#>  0.90  0.63  0.79
round(c(ev_b = ev_b, var_b = var_b, sd_b = sqrt(var_b)), 2)
#>  ev_b var_b  sd_b 
#>  0.90  7.29  2.70
```

Both booths share `E[X] = 0.90`, yet Booth B's variance (`7.29` squared points) far exceeds Booth A's (`0.63` squared ringers). Booth B's SD (`2.70` points) is over three times Booth A's (`0.79` ringers).

::prose-only this step computes variance and standard deviation side by side in R for two rules with the same mean

=== step === quiz
## Predict the Output

Read this 3-line R rule for a new mini-game with values `0` and `4`. What number does the last line print (rounded to two decimals)?

::predict {"correct":3, "gate":true, "code":"x <- c(0, 4); p <- c(0.75, 0.25)\nev <- sum(x * p)\nsqrt(sum((x - ev)^2 * p))", "ok":"Right! First ev = 1, then variance = (-1)^2 times 0.75 + 3^2 times 0.25 = 0.75 + 2.25 = 3, and sqrt(3) is about 1.73.", "no":"Trace one line at a time: find ev first, compute the weighted sum of squared gaps for variance, and remember the final sqrt()."}
- 0.00
- 1.00
- 1.73
- 3.00
::hint First compute `ev = 0 * 0.75 + 4 * 0.25`.
::hint After getting variance = 3, do not forget the outer `sqrt()`.

=== step === tryit
## Your Turn: Score the Prize Payout Rule

Suppose the ring-toss booth turns the same four outcomes (`0, 1, 2, 3` ringers) into dollar prizes: `0`, `2`, `5`, and `12` dollars. The probabilities `p` do not change.

Complete the three lines below to compute the expected payout, variance, and standard deviation using `sum()` and `sqrt()`.

```r
# Compute expected value, variance, and standard deviation for payout
payout <- c(0, 2, 5, 12)
p <- c(0.343, 0.441, 0.189, 0.027)

# Fill in ev_pay, var_pay, and sd_pay using sum() and sqrt(), then print them

```

::check {"regex":"(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\bsum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\bsum\\s*[(]\\s*(?:[(]\\s*(?:[(]{1,2}\\s*payout\\s*-\\s*(?:(?!p\\b)[A-Za-z.][\\w.]*|sum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)])\\s*[)]{1,2}\\s*(?:\\^|\\*\\*)\\s*2)\\s*[)]\\s*\\*\\s*p|(?:[(]{1,2}\\s*payout\\s*-\\s*(?:(?!p\\b)[A-Za-z.][\\w.]*|sum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)])\\s*[)]{1,2}\\s*(?:\\^|\\*\\*)\\s*2)\\s*\\*\\s*p|p\\s*\\*\\s*[(]\\s*(?:[(]{1,2}\\s*payout\\s*-\\s*(?:(?!p\\b)[A-Za-z.][\\w.]*|sum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)])\\s*[)]{1,2}\\s*(?:\\^|\\*\\*)\\s*2)\\s*[)]|p\\s*\\*\\s*(?:[(]{1,2}\\s*payout\\s*-\\s*(?:(?!p\\b)[A-Za-z.][\\w.]*|sum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)])\\s*[)]{1,2}\\s*(?:\\^|\\*\\*)\\s*2))\\s*[)]|\\b([A-Za-z.][\\w.]*)\\s*(?:<-|=)\\s*[(]*\\s*payout\\s*-\\s*(?:(?!p\\b)[A-Za-z.][\\w.]*|sum\\s*[(]\\s*(?:payout\\s*\\*\\s*p|p\\s*\\*\\s*payout)\\s*[)])\\s*[)]*(?:[\\s\\S]*\\n)?[^#\\n]*\\bsum\\s*[(]\\s*(?:[(]\\s*[(]?\\s*\\1\\s*[)]?\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]\\s*\\*\\s*p|[(]?\\s*\\1\\s*[)]?\\s*(?:\\^|\\*\\*)\\s*2\\s*\\*\\s*p|p\\s*\\*\\s*[(]\\s*[(]?\\s*\\1\\s*[)]?\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|p\\s*\\*\\s*[(]?\\s*\\1\\s*[)]?\\s*(?:\\^|\\*\\*)\\s*2)\\s*[)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\bsqrt\\s*[(]\\s*(?!\\s*\\)|(?:payout|p)\\s*\\)|0\\s*\\))|(?:sum\\s*[(][^#\\n]+[)]|(?!\\bpayout\\b|\\bp\\b)[A-Za-z.][\\w.]*|\\))\\s*(?:\\^|\\*\\*)\\s*(?:0?\\.5|[(]\\s*1\\s*/\\s*2\\s*[)])))", "gate":true, "ok":"Great work! The rule averages 2.15 dollars per game (so a 3-dollar ticket keeps 0.85 on average), with variance 5.75 squared dollars and SD 2.40 dollars.", "no":"Check all three pieces: weighted sum for expected payout, weighted sum of squared gaps from expected payout for variance, and sqrt() for standard deviation."}
::hint For expected payout, multiply each value in payout by its matching probability in p, then add them up with sum().
::hint For variance, subtract expected payout from payout, square those gaps with ^2, multiply by p, and wrap in sum(). Then take the square root of variance with sqrt().
::solution
```r
# Compute expected value, variance, and standard deviation for payout
payout <- c(0, 2, 5, 12)
p <- c(0.343, 0.441, 0.189, 0.027)

ev_pay <- sum(payout * p)
var_pay <- sum((payout - ev_pay)^2 * p)
sd_pay <- sqrt(var_pay)

round(c(expected = ev_pay, variance = var_pay, sd = sd_pay), 2)
#> expected variance       sd 
#>     2.15     5.75     2.40
```

=== step === concept
## References

- [OpenStax Introductory Statistics 2e, Section 4.1: Probability Distribution Function for a Discrete Random Variable](https://openstax.org/books/introductory-statistics-2e/pages/4-1-probability-distribution-function-pdf-for-a-discrete-random-variable)
- [OpenStax Introductory Statistics 2e, Section 4.2: Mean or Expected Value and Standard Deviation](https://openstax.org/books/introductory-statistics-2e/pages/4-2-mean-or-expected-value-and-standard-deviation)
- [R Documentation: sample()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)
- [R Documentation: sum()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sum.html)

::prose-only the sources are text, not a visual

=== step === complete
## You Built the Foundation of Probability

You can now explain why a random variable is a fixed rule rather than one observed score, and tell discrete counts apart from continuous measurements.

In R, you can compute `E[X] = sum(x * p)`, `Var[X] = sum((x - ev)^2 * p)`, and `SD = sqrt(var)` for any discrete rule. You also saw why `E[X]` stays fixed while sample averages approach it.
