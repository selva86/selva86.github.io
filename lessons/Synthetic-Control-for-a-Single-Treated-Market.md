---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "9"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Instrumental-Variables-and-Two-Stage-Least-Squares.html"
course_next: "Doubly-Robust-Estimation-and-Double-Machine-Learning.html"
curriculum_id: "3.80.9"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 9: Synthetic Control for a Single Treated Market"
catalog_blurb: "How to build a believable counterfactual when no single comparison city fits."
description: "Dayton cut its delivery fee and orders jumped, but was that the fee or just noise? Build a weighted blend of five donor cities to find the real effect."
keywords: "synthetic control, weighted donor blend, counterfactual, pre-period fit, treatment effect, causal inference, policy evaluation, optim in R, donor weights, comparative case study"
mathjax: false
webr: true
---

=== step === cover
## Synthetic Control for a Single Treated Market

Today let's understand the synthetic control method, a way to build a believable stand-in for what would have happened anyway, for a single treated unit that has no twin to compare it against.

Loopline runs grocery delivery in six mid-size cities: Dayton, Akron, Toledo, Fresno, Modesto and Waco. In week 21, Loopline removed its $3 delivery fee in Dayton alone. The other five cities kept paying it. Here is Dayton's own weekly order count, all 28 weeks of it.

::widget chart-plotter {"data":[{"x":1,"y":15.00},{"x":2,"y":15.99},{"x":3,"y":14.99},{"x":4,"y":14.93},{"x":5,"y":14.67},{"x":6,"y":14.58},{"x":7,"y":14.64},{"x":8,"y":16.13},{"x":9,"y":17.22},{"x":10,"y":14.45},{"x":11,"y":14.91},{"x":12,"y":13.81},{"x":13,"y":13.28},{"x":14,"y":15.13},{"x":15,"y":16.33},{"x":16,"y":15.76},{"x":17,"y":16.69},{"x":18,"y":14.56},{"x":19,"y":13.60},{"x":20,"y":13.78},{"x":21,"y":17.93},{"x":22,"y":17.34},{"x":23,"y":18.60},{"x":24,"y":17.56},{"x":25,"y":16.88},{"x":26,"y":15.94},{"x":27,"y":16.20},{"x":28,"y":17.25}],"geoms":["line"],"x":"week","y":"orders"}

Orders climb noticeably after week 21. Whether that climb is the fee cut's doing, or something Dayton's orders would have done anyway, is exactly what a synthetic control is built to answer.

=== step === concept
## Why can't one donor city stand in for Dayton?

The most natural first move is to find one other city that moves roughly the way Dayton does, then treat what that city did after week 21 as a stand-in for what Dayton would have done without the fee cut. A city used this way is called a donor: its own untouched behaviour stands in for the treated city's untreated path.

Akron is Loopline's closest match to Dayton in size, so start there. Here are both cities' weekly orders for the 20 weeks before the fee cut, one point per week.

::widget chart-plotter {"data":[{"x":1,"y":15.00,"fill":"Dayton"},{"x":1,"y":16.08,"fill":"Akron"},{"x":2,"y":15.99,"fill":"Dayton"},{"x":2,"y":16.01,"fill":"Akron"},{"x":3,"y":14.99,"fill":"Dayton"},{"x":3,"y":15.10,"fill":"Akron"},{"x":4,"y":14.93,"fill":"Dayton"},{"x":4,"y":14.15,"fill":"Akron"},{"x":5,"y":14.67,"fill":"Dayton"},{"x":5,"y":14.06,"fill":"Akron"},{"x":6,"y":14.58,"fill":"Dayton"},{"x":6,"y":13.96,"fill":"Akron"},{"x":7,"y":14.64,"fill":"Dayton"},{"x":7,"y":15.45,"fill":"Akron"},{"x":8,"y":16.13,"fill":"Dayton"},{"x":8,"y":15.53,"fill":"Akron"},{"x":9,"y":17.22,"fill":"Dayton"},{"x":9,"y":15.38,"fill":"Akron"},{"x":10,"y":14.45,"fill":"Dayton"},{"x":10,"y":15.98,"fill":"Akron"},{"x":11,"y":14.91,"fill":"Dayton"},{"x":11,"y":13.92,"fill":"Akron"},{"x":12,"y":13.81,"fill":"Dayton"},{"x":12,"y":13.81,"fill":"Akron"},{"x":13,"y":13.28,"fill":"Dayton"},{"x":13,"y":14.91,"fill":"Akron"},{"x":14,"y":15.13,"fill":"Dayton"},{"x":14,"y":15.95,"fill":"Akron"},{"x":15,"y":16.33,"fill":"Dayton"},{"x":15,"y":15.45,"fill":"Akron"},{"x":16,"y":15.76,"fill":"Dayton"},{"x":16,"y":15.73,"fill":"Akron"},{"x":17,"y":16.69,"fill":"Dayton"},{"x":17,"y":16.37,"fill":"Akron"},{"x":18,"y":14.56,"fill":"Dayton"},{"x":18,"y":14.58,"fill":"Akron"},{"x":19,"y":13.60,"fill":"Dayton"},{"x":19,"y":14.21,"fill":"Akron"},{"x":20,"y":13.78,"fill":"Dayton"},{"x":20,"y":14.13,"fill":"Akron"}],"geoms":["line","point"],"x":"week","y":"orders"}

Switch between the line and point view and read the correlation the widget reports: about r = 0.6. That is a real relationship between Akron and Dayton, not nothing. But a correlation about that size still leaves plenty of weeks where Akron sits well above or well below wherever Dayton happens to be that week, and a counterfactual needs to track Dayton's own path closely, almost week by week, not just move in roughly the same direction on average. One donor, picked this loosely, is not a safe stand-in.

=== step === quiz
## Quick check: what makes a city a safe stand-in

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- No. A moderate correlation like 0.6 still leaves room for Akron to sit well off Dayton's path in any single week, and a counterfactual needs a much tighter match than that. ::ok Right. A real but moderate correlation tells you the two cities move in the same rough direction, not that one can stand in for the other week by week.
- Yes, any positive correlation between two cities is enough to use one as a stand-in for the other. ::no A positive correlation is not the bar. What matters is how closely one city's path tracks the other's, week by week, not just whether they tend to move the same direction.
- Yes, as long as Akron had a similar average order volume to Dayton last year. ::no Matching averages says nothing about matching week-to-week movement. Two cities can average the same order volume while drifting far apart from each other most weeks.
- No, because Akron and Dayton being grocery delivery markets of the same kind rules Akron out automatically. ::no Being the same kind of market is not what disqualifies Akron. The problem is specific: a correlation of about 0.6 is too loose to track Dayton's own path closely enough, week by week, to serve as its counterfactual alone.

=== step === concept
## A weighted blend of five donor cities, not one
::prose-only the weight constraints as a short list, no diagram needed

One donor alone was too loose. The fix is not to go hunting for a single better donor, since Loopline may not have one. It is to blend several donor cities together into one composite stand-in for Dayton. A blend built this way is called a synthetic control: a synthetic version of Dayton, built entirely out of other cities' real data.

The blend takes a weight from each of Loopline's five untouched cities, Akron, Toledo, Fresno, Modesto and Waco, and combines their weekly orders into one weighted average. Call those weights w_Akron, w_Toledo, w_Fresno, w_Modesto and w_Waco. Two rules keep that blend honest.

- Every weight is zero or positive. No donor city is ever allowed to count against Dayton.
- The five weights add up to exactly 1.

Together, those two rules mean the blend can only ever be an honest weighted average of five real cities. It cannot swing outside the range the donors themselves cover, and it cannot use a donor's trend backwards to manufacture a better-looking match. The only thing left to decide is how much weight each of the five donors should actually get, and that is a question with a right answer: whichever weights make the blend track Dayton's own orders most closely before the fee cut.

=== step === concept
## Fitting the weights: why a tight pre-period fit matters

Finding the best weights means searching across every valid combination of w_Akron through w_Waco, the ones that are each zero or positive and add up to 1, for the one combination that makes the blend track Dayton's real orders most closely during the 20 weeks before the fee cut. Build the full data first.

```r
# Build 28 weeks of orders for Dayton and its five donor cities, then add
# a 15% lift to Dayton alone from week 21 on (the fee cut's real effect)
set.seed(5581)
Tpre <- 20; Tpost <- 8; Tt <- Tpre + Tpost
week <- 1:Tt
period <- 7
wave1 <- sin(2 * pi * week / period)          # Dayton, Akron and Toledo share this seasonal rhythm
wave2 <- sin(2 * pi * week / period + pi)     # Fresno, Modesto and Waco run the opposite rhythm

Dayton  <- round(15 + 1.1 * wave1 + rnorm(Tt, 0, 0.45), 2)
Akron   <- round(15 + 1.1 * wave1 + rnorm(Tt, 0, 0.45), 2)
Toledo  <- round(15 + 1.1 * wave1 + rnorm(Tt, 0, 0.45), 2)
Fresno  <- round(11 + 1.1 * wave2 + rnorm(Tt, 0, 0.45), 2)
Modesto <- round(10 + 1.1 * wave2 + rnorm(Tt, 0, 0.45), 2)
Waco    <- round( 9 + 1.1 * wave2 + rnorm(Tt, 0, 0.45), 2)

post <- (Tpre + 1):Tt
Dayton[post] <- round(Dayton[post] * 1.15, 2)   # the fee cut: a 15% lift, Dayton only, week 21 on

orders <- data.frame(week, Dayton, Akron, Toledo, Fresno, Modesto, Waco)
head(orders, 3)
#>   week Dayton Akron Toledo Fresno Modesto Waco
#> 1    1  15.00 16.08  15.16  10.20    9.05 7.63
#> 2    2  15.99 16.01  16.23  10.75    8.36 7.67
#> 3    3  14.99 15.10  16.05  10.96    9.04 8.14
```

Each city's orders are built from a baseline level, a seasonal wave that repeats every 7 weeks, and random noise. Dayton, Akron and Toledo all share the same seasonal rhythm; Fresno, Modesto and Waco run the opposite rhythm, rising when the first three are falling. Dayton's own numbers get one more thing: starting at week 21, every value is scaled up by 15%, the fee cut's real effect, baked into the simulation so you can check later whether the method recovers it.

Now search for the weights. R's `optim()` function is a general-purpose search tool: give it a starting guess and a function that scores how bad that guess is, and it nudges the guess around, step by step, until the score stops improving. The function it minimizes here is the summed squared gap between Dayton and the blend, computed over the 20 pre-period weeks only. The 8 post-period weeks never enter that calculation. If they did, the fit would already know about the fee cut before you had even asked whether there was one.

There is still a catch. `optim()` searches freely over any numbers you give it, but w_Akron through w_Waco are not free: each has to stay zero or positive, and all five have to add to 1. The usual trick is to let `optim()` search over five unconstrained numbers, call them theta, and turn them into weights with one line: `w <- exp(theta) / sum(exp(theta))`. `exp()` of anything is always positive, so no weight can ever come out negative. Dividing by the sum of all five always makes them add to exactly 1, whatever theta happens to be. `optim()` never has to respect the two rules at all. The weights it produces respect them automatically, every time.

```r
# Search for the donor weights that best track Dayton's pre-period orders,
# using the exp()/sum(exp()) trick so every weight stays >= 0 and sums to 1
donors <- cbind(Akron, Toledo, Fresno, Modesto, Waco)
loss <- function(theta) {
  w <- exp(theta) / sum(exp(theta))
  sum((Dayton[1:Tpre] - donors[1:Tpre, ] %*% w)^2)   # squared gap, pre-period only
}
fit <- optim(rep(0, 5), loss, method = "BFGS")
weights <- exp(fit$par) / sum(exp(fit$par))
names(weights) <- c("Akron", "Toledo", "Fresno", "Modesto", "Waco")
round(weights, 2)
#>   Akron  Toledo  Fresno Modesto    Waco 
#>     0.3     0.7     0.0     0.0     0.0 
```

The fit puts almost all its weight on Akron and Toledo, the two donors that share Dayton's own seasonal rhythm, and almost none on Fresno, Modesto or Waco, the three that run the opposite way. That split did not have to come out this way. It came out this way because those are genuinely the two donors whose ups and downs match Dayton's.

[NOTE]
The weights are not merely close to summing to 1 after rounding; they sum to exactly 1 before rounding, by construction of `exp(theta) / sum(exp(theta))`. Here they do: about 0.30 and 0.70 on Akron and Toledo, with the other three too small to show at 2 decimal places.

Multiply those weights through the donors and you get synthetic Dayton: Loopline's best estimate of what Dayton's orders would have looked like across all 28 weeks if nothing about its delivery fee had changed.

```r
# Build synthetic Dayton: the weighted blend of the 5 donors across all 28 weeks
synthetic <- round(as.numeric(donors %*% weights), 2)
pre_gap <- abs(Dayton[1:Tpre] - synthetic[1:Tpre])
round(mean(pre_gap), 2)
#> [1] 0.55
round(max(pre_gap), 2)
#> [1] 1.69
```

Over the 20 pre-period weeks, synthetic Dayton sits an average of 0.55 thousand orders away from the real thing, with its single worst week off by 1.69 thousand. Against real and synthetic series that both run from about 13.3 to 17.2 thousand orders a week over this stretch, that is a close track, not a perfect one. See it for yourself.

```r
# Plot Dayton's real pre-period orders against its synthetic twin
library(ggplot2)
pre_df <- data.frame(
  week = rep(1:Tpre, 2),
  orders = c(Dayton[1:Tpre], synthetic[1:Tpre]),
  series = rep(c("Dayton (real)", "Synthetic Dayton"), each = Tpre)
)
ggplot(pre_df, aes(week, orders, color = series)) +
  geom_line(linewidth = 1) +
  labs(x = "Week", y = "Weekly completed orders (thousands)", color = NULL)
```

The two lines follow each other through almost every rise and fall. That overlap, built entirely from weeks before the fee cut, is what makes the gap after week 21 worth reading as an effect rather than coincidence. A blend that could not track Dayton beforehand would have no claim to represent Dayton's untreated path afterward either.

=== step === widget
## A treated city against its synthetic control, before and after

Here is the same idea, built from scratch again on an independent example, so you can watch the whole method work side by side with Dayton's own.

::widget synth-control {}

The chart's own treated city and five donors play the same role Dayton and its five donors just played: a synthetic twin fitted on the pre-period only, then carried forward unchanged into the post-period. Its panel runs 20 pre-period periods and 10 post-period periods, close to Dayton's own 20 and 8.

Start on the Trajectories view. The solid line is the treated city; the dashed line is its synthetic twin. The two sit almost on top of each other before the policy point marked on the chart, then pull apart right after it, the same split Dayton's own chart showed once week 21 arrived.

Switch to the Gap view and that same split becomes one line: the treated city's value minus its synthetic twin's, period by period. Before the policy point, the gap stays close to zero. After it, the gap jumps and holds at about 3, the effect built into this particular example, read straight off the chart instead of worked out by hand.

=== step === quiz
## Quick check: why the pre-period overlap matters

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Because a tight pre-period overlap is the evidence that the blend tracks the treated unit's untreated path honestly, which is what makes the post-period gap credible as an effect. ::ok Right. The pre-period overlap is not decoration. It is the one piece of evidence that makes a synthetic control's post-period gap worth reading as a real effect.
- The pre-period fit does not matter. Only the size of the post-period gap decides whether there is an effect. ::no If the blend could not track the treated unit before the policy, there is no reason to believe it would have tracked it afterward either. The post-period gap only becomes meaningful once the pre-period overlap shows the blend tracks that path closely enough to trust.
- A good fit is allowed to push a weight negative on a city that trends the opposite way, since that pulls the blend closer to the treated unit. ::no Weights never go negative; that was one of the two rules the blend has to obey. A city trending the opposite way just ends up with a weight at or near zero, the way Fresno, Modesto and Waco did for Dayton.
- The chart proves the policy caused the gap, since the two lines match so closely beforehand. ::no A tight pre-period fit is evidence the blend is a fair stand-in, not proof of causation by itself. It only means the post-period gap can be read as a credible estimate of the effect.

=== step === tryit
## Your turn: turn the post-period gap into a percentage effect

By week 28, the last week in Loopline's data, Dayton's real orders and its synthetic twin have pulled apart. Turn that gap into the number Loopline actually wants: how much bigger, as a percentage, real Dayton's orders are than synthetic Dayton's.

```r
# real_week28 and synthetic_week28 hold Dayton's actual and synthetic
# orders, in thousands, for week 28, the last week in the data.
real_week28 <- 17.25
synthetic_week28 <- 14.96

# Compute the percentage lift: how much bigger real_week28 is than
# synthetic_week28, as a percentage. One line. Press Check when you have it.
```
::check {"regex": "[(]?\\s*real_week28\\s*-\\s*synthetic_week28\\s*[)]?\\s*/\\s*synthetic_week28\\s*\\*\\s*100", "gate": true, "difficulty": "intermediate", "ok": "Right: about 15.3%. Dayton's real week 28 orders run roughly 15% above its synthetic twin, matching the size of the fee cut built into this lesson's data.", "no": "Subtract synthetic_week28 from real_week28, divide by synthetic_week28, then multiply by 100: (real_week28 - synthetic_week28) / synthetic_week28 * 100."}
::solution
```r
# Compute the percentage lift: how much bigger Dayton's real week 28 orders are than its synthetic twin
round((real_week28 - synthetic_week28) / synthetic_week28 * 100, 1)
#> [1] 15.3
```

Real Dayton's week 28 orders run about 15.3% above synthetic Dayton's. That is close to the 15% lift built into the simulation back when you built the data, and it is Loopline's answer: not a raw gap in orders, but a clean percentage read off the difference between what happened and what the weighted blend says would have happened without the fee cut.

=== step === concept
## References
::prose-only a list of sources; no diagram needed

- [Abadie, Diamond and Hainmueller (2010), Synthetic Control Methods for Comparative Case Studies (JASA)](https://doi.org/10.1198/jasa.2009.ap08746) - Journal of the American Statistical Association, 105(490), 493-505. The paper that laid out building a synthetic control from donor weights, worked out on California's tobacco control program.
- [Abadie and Gardeazabal (2003), The Economic Costs of Conflict: A Case Study of the Basque Country (AER)](https://doi.org/10.1257/000282803321455188) - American Economic Review, 93(1), 113-132. The paper that introduced the method itself, on a single treated region with no clean twin.
- [Abadie (2021), Using Synthetic Controls: Feasibility, Data Requirements, and Methodological Aspects (Journal of Economic Literature)](https://doi.org/10.1257/jel.20191450) - 59(2), 391-425. Practical guidance on when a synthetic control's pre-period fit is tight enough to trust.
- [Athey and Imbens (2017), The State of Applied Econometrics: Causality and Policy Evaluation (Journal of Economic Perspectives)](https://doi.org/10.1257/jep.31.2.3) - 31(2), 3-32. A survey that places synthetic control among the other causal designs covered across this course.

=== step === complete
## Building a synthetic control, start to finish

Here is the whole method, start to finish, in Dayton's own numbers. Dayton had no single donor city close enough to serve as its counterfactual on its own; Akron, its closest match, tracked it at only about r = 0.6. So instead of picking one donor, you built a weighted blend of all five, with weights forced to stay zero or positive and sum to 1, found by letting `optim()` search over the `exp(theta) / sum(exp(theta))` trick rather than respecting those two rules by hand. That search put almost all its weight on Akron and Toledo, the two donors sharing Dayton's own seasonal rhythm, and tracked Dayton's real pre-period orders closely enough to trust: an average gap of 0.55 thousand orders across 20 weeks. Carried forward unchanged past week 21, that same blend became synthetic Dayton, and the gap between it and the real thing, about 15% by week 28, is Loopline's estimate of what the fee cut actually did.

Next, you will meet a setting where you get two separate chances to model the problem, one for who gets treated and one for the outcome itself, and see what happens when you combine them so that only one of the two has to be right.
