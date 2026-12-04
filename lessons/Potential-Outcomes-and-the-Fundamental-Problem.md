---
title: "Causal Inference Without Randomisation Lesson 1: Potential Outcomes and the Fundamental Problem"
catalog_blurb: "Why your naive comparison of adopters and non-adopters is measuring the wrong thing."
description: "StreamBox's 845 Autoplay adopters log 6.66 hours a week against 4.46 for non-adopters, a 2.2-hour gap that is really a 1.0-hour effect plus 1.2 hours of bias."
keywords: "potential outcomes, fundamental problem of causal inference, ATE, ATT, selection bias, confounder, causal inference, naive comparison, observational data, randomized assignment"
post_type: "LESSON"
curriculum_id: "3.80.1"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "1"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_next: "Causal-Diagrams-Confounders-and-Colliders.html"
course_prev: ""
---

=== step === cover
## Potential Outcomes and the Fundamental Problem

Today let's understand two ideas that sit underneath every causal question you will ever ask: what a potential outcome is, and why you can only ever see one of them for any single person.

StreamBox, a video streaming app, lets subscribers turn on a feature called Autoplay Next Episode, which starts the next episode automatically instead of waiting for the subscriber to press play. Out of StreamBox's 2,000 subscribers, 845 turned it on. The other 1,155 left it off.

StreamBox wants one number: how many extra hours a week does Autoplay actually cause someone to watch? Compare the two groups just as they are and you get one answer. Work it out the careful way and you get a different one.

Here is that gap, 2.2 hours a week, sitting next to the 1.0-hour effect this lesson is going to derive from scratch.

::widget chart-plotter {"data":[{"x":"Naive gap","y":2.2},{"x":"True effect","y":1.0}],"geoms":["bar"],"x":"Comparison","y":"Hours per week"}

That gap between the two bars, 1.2 hours, is not a rounding error or a fluke of one bad sample. It has an exact cause, built into how StreamBox's subscribers actually chose whether to turn Autoplay on.

=== step === concept
## A subscriber's two potential outcomes

Take subscriber #1. Depending on whether Autoplay is on or off, that one subscriber has two different numbers for how many hours a week they would end up watching.

Statisticians call these two numbers that subscriber's **potential outcomes**. Y(0) is how many hours subscriber #1 would watch in a week with Autoplay off. Y(1) is how many hours that same subscriber would watch with Autoplay on. Both numbers describe the exact same person. Only the setting around them changes.

In code, a variable name cannot hold brackets, so Y(0) becomes the object `Y0` and Y(1) becomes `Y1`. From here on, you will work with StreamBox's own simulated data, built so that both potential outcomes are visible side by side for every subscriber, which real product data never lets you do.

Let's build that data and read off subscriber #1's two numbers directly.

```r
# Build each StreamBox subscriber's two potential outcomes: hours with Autoplay off (Y0) and on (Y1)
set.seed(42)
n <- 2000
binge <- rnorm(n, mean = 0, sd = 1)        # each subscriber's binge-watching tendency
noise <- rnorm(n, mean = 0, sd = 0.8)      # everything else that moves weekly hours

Y0 <- 5 + 1.5 * binge + noise              # hours subscriber would log with Autoplay OFF
Y1 <- Y0 + 1.0                             # hours subscriber would log with Autoplay ON

round(Y0[1], 1)
round(Y1[1], 1)
#> [1] 7.3
#> [1] 8.3
```

Subscriber #1 would watch 7.3 hours a week with Autoplay off, and 8.3 hours with it on, a 1.0-hour bump. That same 1.0-hour bump is built into every subscriber's data: Autoplay always adds exactly 1.0 hour on top of whatever that subscriber would have watched anyway.

Binge-watching tendency is what actually drives most of the difference between subscribers. `binge` ranges across subscribers, and it feeds straight into `Y0`, so some subscribers watch far more than others before Autoplay ever enters the picture. Hold on to that fact.

=== step === concept
## The individual effect you never get to see

If you know Y(0) and Y(1) for a subscriber, you know their personal causal effect: Y(1) - Y(0), the exact number of hours Autoplay adds for that one person. For subscriber #1, that is 8.3 minus 7.3, exactly 1.0 hour.

Here is the catch. In the real world, StreamBox never actually offers a subscriber both settings at once to compare. Each subscriber either has Autoplay on, or has it off. So for every real subscriber, only one of Y(0) and Y(1) is ever actually measured. The other one is never observed, not because StreamBox didn't look hard enough, but because it was never produced in the first place.

This gap between what could be measured and what actually is measured is called the **fundamental problem of causal inference**: an individual's causal effect, Y(1) - Y(0), can never be directly observed for that individual, no matter how much data you collect.

[KEY INSIGHT]
The fundamental problem is not a quirk of this one StreamBox dataset. It holds for any individual, in any study, forever. You can watch what actually happened to someone. You can never also watch what would have happened to that same person, at that same moment, under the setting they didn't get.

The simulation lets you cheat and look at both numbers anyway. Here are four subscribers, with both potential outcomes still visible.

```r
# Decide who actually turns Autoplay on, then see what each subscriber's real data would show
D <- rbinom(n, 1, plogis(0.9 * binge - 0.4))   # 1 = turned Autoplay on, 0 = left it off
Yobs <- ifelse(D == 1, Y1, Y0)                  # the one number really measured for each subscriber

sum(D)

ids <- c(1, 6, 12, 19)
data.frame(
  subscriber = ids,
  group = ifelse(D[ids] == 1, "on", "off"),
  Y0 = round(Y0[ids], 1),
  Y1 = round(Y1[ids], 1),
  Yobs = round(Yobs[ids], 1)
)
#> [1] 845
#>   subscriber group  Y0   Y1 Yobs
#> 1          1    on 7.3  8.3  8.3
#> 2          6    on 5.1  6.1  6.1
#> 3         12   off 9.0 10.0  9.0
#> 4         19   off 1.6  2.6  1.6
```

`D` is 1 for a subscriber who turned Autoplay on and 0 for one who left it off. Inside `rbinom()`, `plogis(0.9 * binge - 0.4)` turns each subscriber's binge-watching tendency into a number between 0 and 1, a probability of landing in the `D == 1` group, so a subscriber with a higher binge-watching tendency ends up more likely to turn Autoplay on. Across all 2,000 subscribers, 845 turned it on, matching the number StreamBox actually reported. `Yobs` holds the one number each subscriber's real data would show: `Y1` where Autoplay is on, `Y0` where it is off.

The table above shows everything the simulation keeps track of, both potential outcomes for every subscriber. Real data never shows all of it. Here is what you would actually be left with, with the unobserved potential outcome marked as missing.

```r
# This is the fundamental problem made visible: only one of Y0 and Y1 survives as real data
data.frame(
  subscriber = ids,
  group = ifelse(D[ids] == 1, "on", "off"),
  Y0 = ifelse(D[ids] == 1, NA, round(Y0[ids], 1)),
  Y1 = ifelse(D[ids] == 1, round(Y1[ids], 1), NA),
  Yobs = round(Yobs[ids], 1)
)
#>   subscriber group  Y0  Y1 Yobs
#> 1          1    on  NA 8.3  8.3
#> 2          6    on  NA 6.1  6.1
#> 3         12   off 9.0  NA  9.0
#> 4         19   off 1.6  NA  1.6
```

Look at subscriber #12 and subscriber #1. Subscriber #12, with Autoplay off, actually logs 9.0 hours, more than subscriber #1's 8.3 hours with Autoplay on. Someone looking only at the real, observed column would conclude Autoplay made subscriber #1 watch less than subscriber #12.

But Autoplay was never tested on the same person twice here. The two subscribers simply have different binge-watching tendencies underneath, and the 1.0-hour bump helps both of them by exactly the same amount. You can only see that because the simulation shows you the missing column. On real data, you never would.

=== step === concept
## From one subscriber to all 2,000: the average treatment effect

One subscriber's effect is 1.0 hour, built that way on purpose. Does that hold for the whole population of 2,000 subscribers, or did subscriber #1 just happen to be typical?

Average Y(1) and Y(0) separately across all 2,000 subscribers, then subtract, and you get the **average treatment effect**, or ATE: the average causal effect of Autoplay across the whole population. It uses both potential outcomes for everyone, which again only a simulation can hand you.

Let's compute it directly.

```r
# Average both potential outcomes across all 2,000 subscribers: only a simulation can hand you this directly
mean_Y1 <- mean(Y1)
mean_Y0 <- mean(Y0)
ATE <- mean_Y1 - mean_Y0

round(mean_Y1, 2)
round(mean_Y0, 2)
round(ATE, 2)
#> [1] 5.97
#> [1] 4.97
#> [1] 1
```

Across all 2,000 subscribers, the average hours with Autoplay on would be 5.97 a week, and the average with it off would be 4.97. Subtract the two and the ATE comes out to exactly 1.0 hour, matching the fixed bump built into every subscriber's data. That is the number StreamBox actually wants: the real, population-wide effect of turning Autoplay on.

=== step === concept
## What you can actually compute: the naive comparison

The ATE needed both Y(0) and Y(1) for everyone. StreamBox's real data never has that. All it has is `Yobs` and `D`: one observed number per subscriber, and whether that subscriber turned Autoplay on.

The obvious thing to do with that real data is compare the two groups directly: the average observed hours among subscribers who turned Autoplay on, against the average observed hours among those who left it off. Call that the **naive comparison**.

Let's compute it.

```r
# Compute the comparison an analyst with only real, observed data could actually run
mean_obs_on <- mean(Yobs[D == 1])
mean_obs_off <- mean(Yobs[D == 0])
naive_gap <- mean_obs_on - mean_obs_off

round(mean_obs_on, 2)
round(mean_obs_off, 2)
round(naive_gap, 2)
#> [1] 6.66
#> [1] 4.46
#> [1] 2.2
```

Subscribers who turned Autoplay on watch 6.66 hours a week on average, against 4.46 for those who left it off, a gap of 2.2 hours. That is more than double the true ATE of 1.0 hour. The naive comparison is the only thing a real analyst, without access to both potential outcomes, could actually compute from StreamBox's data. And it gets the answer badly wrong.

=== step === widget
## Why did adopters and non-adopters already differ?

The naive gap overshoots the true effect by more than double. Something other than Autoplay itself must be inflating it.

Think back to how subscriber #1 and subscriber #12's underlying hours were built. Binge-watching tendency pushes Y(0) and Y(1) up or down for every subscriber, before Autoplay enters the picture at all. The same binge-watching tendency also decided, through `D`, who was more likely to turn Autoplay on in the first place: subscribers with a higher binge-watching tendency were more likely to adopt it.

A variable that affects both whether someone adopts a feature and the outcome you are measuring, through a path that has nothing to do with the feature itself, is called a **confounder**. Here, binge-watching tendency is the confounder standing behind the inflated naive gap.

The diagram below reads StreamBox's situation as a small causal graph. It is drawn with generic labels: X for the treatment, Y for the outcome, Z for the other variable. Here, X is turning Autoplay on, Y is weekly watch hours, and Z is binge-watching tendency. The diagram opens already set to the confounder pattern.

::widget causal-dag {}

Z pointing into both X and Y is exactly the shared-cause pattern that makes binge-watching tendency a confounder here. It is not that Autoplay secretly changes with binge-watching tendency. It is that subscribers who already binge-watch more were both more likely to turn Autoplay on, and already watching more, before they ever touched the setting.

Which single thing in the diagram explains why StreamBox's naive comparison is biased?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Z, binge-watching tendency, because it causes both whether a subscriber turns Autoplay on and how many hours they watch either way. ::ok Right. Z points into both X and Y, which is exactly what makes it a confounder. Leave it out of the comparison and it inflates the gap, which is exactly what turned a true 1.0-hour effect into an observed 2.2-hour one.
- X, whether Autoplay is on, because only one of its two potential outcomes is ever observed for a given subscriber. ::no That is the fundamental problem, not what makes this particular comparison biased. The bias comes from something that affects both X and Y before Autoplay ever enters the picture.
- Y, weekly watch hours, because it is the number being measured, and a measurement cannot bias its own comparison. ::no Y is the outcome, not the source of the bias. The bias comes from something upstream of both X and Y that moves them together.
- The sample of 2,000 subscribers, because it is too small to average out chance alone. ::no Sample size is not the issue here. Even with every StreamBox subscriber in the data, the same confounder would still inflate the naive gap in exactly the same way.

=== step === concept
## Splitting the naive gap into the true effect and the bias

You now know the naive gap is inflated by a confounder. The next question is: inflated by exactly how much?

Restrict the comparison to subscribers who actually turned Autoplay on. Averaging Y(1) and Y(0) just for that group gives the **average treatment effect on the treated**, or ATT: the true effect of Autoplay, but only among the subscribers who adopted it.

The naive gap splits exactly into two pieces: the ATT, plus a **selection bias** term. Selection bias here is the gap in Y(0), the hours subscribers would have watched anyway, between the subscribers who adopted Autoplay and the subscribers who did not. It has nothing to do with Autoplay itself. It is pure pre-existing difference, the confounder's fingerprint.

Let's compute both pieces from StreamBox's own numbers, and check that they really do add back up to the 2.2-hour naive gap.

```r
# Split the naive gap into the true effect among adopters (ATT) and the leftover selection bias
ATT <- mean(Y1[D == 1]) - mean(Y0[D == 1])
selection_bias <- mean(Y0[D == 1]) - mean(Y0[D == 0])

round(ATT, 2)
round(selection_bias, 2)
round(ATT + selection_bias, 2)
#> [1] 1
#> [1] 1.2
#> [1] 2.2
```

Among subscribers who adopted Autoplay, the true effect, the ATT, is exactly 1.0 hour, the same fixed bump built into everyone's data. The selection bias is 1.2 hours: subscribers who adopted Autoplay were already watching 1.2 more hours a week than non-adopters, before Autoplay ever entered the picture, purely because they binge-watch more. Add 1.0 and 1.2 and you get 2.2, exactly the naive gap from before.

=== step === widget
## The naive gap, the real effect and the bias, side by side

Three numbers now sit on the table: the naive gap StreamBox would actually measure, the true effect among adopters, and the selection bias hiding inside that gap.

Here they are, StreamBox's own numbers, side by side.

::widget chart-plotter {"data":[{"x":"Naive gap","y":2.2},{"x":"True effect (ATT)","y":1.0},{"x":"Selection bias","y":1.2}],"geoms":["bar"],"x":"Comparison","y":"Hours per week"}

The first bar, 2.2 hours, is everything a naive comparison would report. The second bar, 1.0 hour, is the real effect of Autoplay among the subscribers who adopted it. The third bar, 1.2 hours, is the part that has nothing to do with Autoplay at all. Press Run on the chart's code to see the same three numbers come straight out of StreamBox's data.

=== step === concept
## What random assignment would have bought you

Selection bias exists because subscribers chose whether to turn Autoplay on, and that choice was tangled up with binge-watching tendency. What if StreamBox had taken that choice away from subscribers instead?

Reassign who gets Autoplay completely at random, independent of binge-watching tendency entirely. Nobody's binge-watching tendency has any say anymore in who ends up in which group.

Let's do exactly that, on StreamBox's own 2,000 subscribers, and recompute the naive gap.

```r
# Reassign who gets Autoplay completely at random, independent of binge-watching tendency
D_rand <- rbinom(n, 1, mean(D))
Yobs_rand <- ifelse(D_rand == 1, Y1, Y0)

sum(D_rand)

naive_gap_rand <- mean(Yobs_rand[D_rand == 1]) - mean(Yobs_rand[D_rand == 0])
round(naive_gap_rand, 2)
#> [1] 863
#> [1] 0.92
```

This random split puts 863 subscribers on Autoplay and 1,137 off it, different counts from the real 845 and 1,155, because this is a fresh random assignment, not the original data. The naive gap this time is 0.92 hours, much closer to the true ATE of 1.0 than the badly biased 2.2-hour gap from before.

It is not exactly 1.0, and that is worth sitting with for a second. Randomizing removes any systematic link between binge-watching tendency and who gets Autoplay, so on average, across many such random splits, the naive gap would land right on the true ATE. But this is only one particular random split, and any one split still carries some leftover noise from exactly which subscribers landed in which group.

[NOTE]
Randomizing fixes the systematic bias, the part that always pushes the naive gap the same direction. It does not fix the ordinary sampling noise that comes from any one particular group of subscribers landing where they did. Only a bigger sample shrinks that part.

=== step === tryit
## Your turn: pull the selection bias out of the naive gap

You already know two of StreamBox's three numbers by heart: the naive gap is 2.2 hours, and the true effect among adopters, the ATT, is 1.0 hour. The naive gap turned out to equal the ATT plus the selection bias. That means the selection bias is just one subtraction away.

Replace the NA below with the one line that isolates the selection bias from the naive gap and the ATT. Press Check when you have it.

```r
# Pull the selection bias out of the naive gap using only the ATT
naive_gap <- 2.2
ATT <- 1.0

selection_bias <- NA
selection_bias
#> [1] NA
```
::check {"regex": "naive_gap\\s*-\\s*ATT", "gate": true, "difficulty": "intermediate", "ok": "Right: 1.2 hours. That is StreamBox's selection bias, the same number computed straight from Y0, Y1 and D.", "no": "Subtract the ATT from the naive gap: selection_bias <- naive_gap - ATT."}
::solution
```r
# Pull the selection bias out of the naive gap using only the ATT
naive_gap <- 2.2
ATT <- 1.0

selection_bias <- naive_gap - ATT
selection_bias
#> [1] 1.2
```

=== step === quiz
## Quick check: reading the naive gap

Suppose StreamBox's decision to turn Autoplay on had been driven entirely by binge-watching tendency, exactly as it was in this lesson. What does the 2.2-hour naive gap actually equal in that case, and what would it equal instead if Autoplay had been assigned at random?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- It equals the true effect, 1.0 hour, either way, because the naive gap always reports the true effect regardless of how Autoplay was assigned. ::no Not quite. The naive gap only reports the true effect when there is no confounder linking who adopts to the outcome. With binge-watching tendency in the picture, the naive gap landed at 2.2 hours, not 1.0.
- It equals the true effect, 1.0 hour, plus a 1.2-hour selection bias from binge-watching tendency. Assigned at random instead, that selection bias has no systematic reason to appear, so the naive gap lands close to the true effect alone. ::ok Right. That is exactly the split: 1.0 plus 1.2 is 2.2, and exactly what happened once binge-watching tendency no longer decided who got Autoplay.
- It equals the true effect plus a selection bias, but that selection bias is always 0 as long as the comparison comes from real, observed data rather than assumptions. ::no Selection bias is not automatically 0 just because the data is real. It was computed directly from StreamBox's own observed data, and it came out to a real 1.2 hours.
- It equals the selection bias alone, 1.2 hours, because binge-watching tendency fully explains the gap in watch hours. ::no Binge-watching tendency explains part of the gap, the selection bias, but not all of it. A real 1.0-hour effect of Autoplay is sitting inside that 2.2-hour gap too.

=== step === quiz
## Quick check: what you never get to see

One last thing worth checking. Even with unlimited subscribers and unlimited data, why is one subscriber's own causal effect, Y(1) - Y(0), never directly observed?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Because each subscriber is only ever in one state, Autoplay on or off, at a given time, so only one of Y(0) and Y(1) is ever actually measured for them. ::ok Right. That is the fundamental problem. More subscribers give you a better average effect across the population, but they never hand you a second potential outcome for any one subscriber.
- Because measurement error in weekly watch hours is too large to detect a 1.0-hour effect at the individual level. ::no Measurement error is not the issue here. Even with a perfectly precise measurement of watch hours, a subscriber still only ever has one of their two potential outcomes actually happen.
- Because with enough subscribers, averaging eventually reveals both potential outcomes for every individual subscriber. ::no More subscribers improve your estimate of the population-wide ATE. They do not reveal a second potential outcome for any one subscriber who was only ever observed in one state.
- Because Y(1) and Y(0) are only theoretical constructs with no real numeric value until a model is fit to the data. ::no Y(1) and Y(0) are real numbers, not something a model invents. Subscriber #1 really would watch 8.3 hours with Autoplay on and really would watch 7.3 hours with it off. Only one of those two real numbers ever gets to happen.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Holland (1986), Statistics and Causal Inference](https://doi.org/10.2307/2289064) - Journal of the American Statistical Association, 81(396), 945-960. The paper that formalized potential outcomes and named the fundamental problem of causal inference this lesson builds from.
- [Rubin (1974), Estimating Causal Effects of Treatments in Randomized and Nonrandomized Studies](https://doi.org/10.1037/h0037350) - Journal of Educational Psychology, 66(5), 688-701. The original treatment of potential outcomes, and how randomization lets a naive comparison estimate them honestly.
- [Imbens and Rubin (2015), Causal Inference for Statistics, Social, and Biomedical Sciences](https://www.cambridge.org/core/books/causal-inference-for-statistics-social-and-biomedical-sciences/71126BE90C58F1A431FE9B2DD07938AB) - Cambridge University Press. A full treatment of the ATE, ATT and selection bias decomposition worked through by hand in this lesson.
- [Angrist and Pischke (2009), Mostly Harmless Econometrics](https://press.princeton.edu/books/paperback/9780691120355/mostly-harmless-econometrics) - Princeton University Press. A practitioner's walkthrough of why randomization, and its absence, changes what a naive comparison actually measures.

=== step === complete
## What the fundamental problem does and does not block

You now know what a potential outcome is, and why the fundamental problem of causal inference means you never get to see both of them for the same person.

Here is everything StreamBox's 2,000 subscribers taught you:

- Every subscriber has two potential outcomes, Y(0) and Y(1), but only one of them ever becomes real, observed data.
- Averaged across the whole population, the true effect of Autoplay, the ATE, is 1.0 hour a week.
- The naive comparison a real analyst could actually run came out to 2.2 hours, because binge-watching tendency is a confounder: it affected both who adopted Autoplay and how much they already watched.
- That 2.2-hour gap splits exactly into the true effect among adopters, the ATT (1.0 hour), plus 1.2 hours of selection bias that had nothing to do with Autoplay at all.
- Randomizing who gets Autoplay removes that systematic bias. It does not hand you a perfect answer from one split, but it does stop binge-watching tendency, or anything like it, from pulling the naive gap away from the true effect.

A confounder like binge-watching tendency is not the only kind of variable that can sit between a treatment and an outcome. The next lesson in this course draws the fuller picture, including the ones you should never adjust for.
