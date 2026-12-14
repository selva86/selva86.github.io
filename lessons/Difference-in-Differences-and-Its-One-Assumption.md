---
title: "Causal Inference from Data Lesson 5: Difference-in-Differences and Its One Assumption"
catalog_blurb: "The double-difference estimate that removes bias, and the one assumption it depends on."
description: "A checklist rollout looks like it worked, but the groups started 2 points apart. Subtracting each group's own change reveals the real effect behind the gap."
keywords: "difference-in-differences, DiD estimator, parallel trends assumption, counterfactual, double difference, treatment effect, pre-trends check, causal inference, R"
post_type: "LESSON"
curriculum_id: "4.130.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "5"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_next: "Instrumental-Variables-When-You-Cannot-Randomize"
course_prev: "Matching-and-What-It-Throws-Away"
---

=== step === cover
## Difference-in-Differences and Its One Assumption

Today let's understand difference-in-differences, one of the simplest ways to work out what a change did. You track two groups before and after the change: one group gets the change and the other does not.

Here is that comparison already drawn, for a short setup checklist a software product turned on for half its new signups.

::widget did-parallel {}

The blue line follows the group that got the checklist and the orange line follows the group that did not, both measured before and after. The dashed segment shows where the blue group would have landed without the checklist. The number on the right, 6, is the gap between the blue group's result and that dashed line.

=== step === concept
## Two groups, one checklist, and a comparison that looks obvious
::prose-only a small table carries the four numbers; no widget is needed to subtract two of them

Say a software product adds a short setup checklist for new signups. Starting in month 2, a random half of new signups see the checklist. They are the treated group. The rest do not see it, and they are the control group. The outcome you track is the percent of new teams that finish setup within their first week.

| | Month 1 (before) | Month 2 (after) |
|---|---|---|
| Treated | 18% | 30% |
| Control | 20% | 26% |

The obvious thing to do is compare the two groups after the checklist shipped: 30% for treated against 26% for control, a gap of 4 percentage points. You might be tempted to call that 4-point gap the checklist's effect.

But look at month 1, before the checklist existed for anyone. Treated was already at 18%, two points behind control's 20%. The two groups did not start even, for reasons that have nothing to do with a checklist that had not shipped yet. So part of that 4-point gap after the checklist is really just the 2-point gap the groups started with, not anything the checklist did.

=== step === concept
## What would have happened without the checklist
::prose-only the counterfactual is one more row added to the same table; no widget needed to add a number to a table

To separate the checklist's real effect from that starting gap, you need to answer one question: what would treated's month 2 number have been if the group had never seen the checklist? Call that number the counterfactual. It is the value you would see in a world identical to the real one, except that the treated group never got the checklist.

You cannot observe this number directly. Nobody gets to watch the same group live through month 2 twice, once with the checklist and once without. But you can estimate the number from the control group. Control stands in for "no checklist," so whatever control did between month 1 and month 2 is a reasonable stand-in for what treated would have done without the checklist.

Control moved from 20% to 26%, a rise of 6 points. Apply that 6-point rise to treated's starting point of 18%, and the counterfactual comes out to 18 + 6 = 24%.

| | Month 1 (before) | Month 2 (after) |
|---|---|---|
| Treated (actual) | 18% | 30% |
| Treated (counterfactual, no checklist) | 18% | 24% |
| Control | 20% | 26% |

=== step === concept
## The double difference, computed by hand
::prose-only the arithmetic uses five numbers already on the page; nothing new to draw

Now you have everything you need. Treated's actual result was 30%, and its counterfactual was 24%. The checklist's effect is the difference between those two: 30 - 24 = 6 percentage points.

You can also reach the same 6 by a shorter route that never writes down a counterfactual. Take each group's change from month 1 to month 2: treated rose by 30 - 18 = 12 points, and control rose by 26 - 20 = 6 points. Subtract control's change from treated's change, and you get 12 - 6 = 6 again.

This subtraction of two differences is called the double difference: the within-group change for treated minus the within-group change for control. The double difference removes two things at once: the fixed 2-point gap the groups started with, and the 6-point rise that both groups shared regardless of the checklist. The 6 points left over are the part of the change that belongs to the checklist alone, nowhere close to the naive 4-point gap from two steps ago.

=== step === quiz
## Quick check: reading the double difference

A separate team ran a similar test. Before the change, treated averaged 35 and control averaged 30. After the change, treated averaged 50 and control averaged 38. Which number is the unbiased estimate of the change's effect?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- 12, the gap between the two groups after the change ::no
- 7, the change in treated (50 minus 35) minus the change in control (38 minus 30) ::ok Right: treated rose by 50 minus 35, which is 15, and control rose by 38 minus 30, which is 8. Then 15 minus 8 gives 7. That double difference removes the fixed gap the two groups started with and any change the two groups shared, leaving only the part that belongs to the change being tested.
- 15, treated's own before-to-after change ::no
- 8, control's own before-to-after change ::no The double difference takes each group's before-to-after change, then takes the difference of those two changes. Only that subtraction cancels both the fixed gap between the groups and any trend shared by both periods. One group's change alone does not cancel them, and neither does the gap between the two groups after the change.

=== step === widget
## Difference-in-differences with lm(y ~ treat*post)

A regression gives you exactly the result of the arithmetic above, once you set it up the right way. Fit `lm(y ~ treat * post)` on data with one row per unit per period, a 0/1 column for which group a unit is in (`treat`), and a 0/1 column for which period a row is from (`post`). The coefficient on the interaction term, `treat:post`, is the double difference.

Here is that same regression, fit on a larger simulated version of this setup.

::widget did-parallel {}

This widget's code runs a simulation with 200 units split evenly between the two groups. The code builds in a group gap, a shared time trend, and a true effect of 6 on purpose, so you can check the numbers. Press Run on the code below the plot.

Toggle to naive and the simulation returns a post-only gap of 4.09, close to the clean 4 from two steps back. Toggle to difference-in-differences and it returns 6.67, close to the clean 6 you computed by hand. The small differences, 4.09 against 4 and 6.67 against 6, come from random noise added on top of the same effect. They are not a sign that the two methods disagree.

Look at the regression output printed below the plot. The row for `treat:post` reads 6.67, the same number the toggle showed. The regression computes the same double difference you did by hand, through a model instead of a table.

=== step === concept
## The parallel-trends assumption, stated precisely
::prose-only the assumption is one sentence; the numbers that satisfy or break it arrive in the next two steps

Two steps back, you used control's 6-point rise as a stand-in for what treated would have done without the checklist. That swap only gives the right answer under one condition. Spell that condition out, so it does not stay buried inside a subtraction.

The condition is called the parallel-trends assumption: without the checklist, treated's change from month 1 to month 2 would have equaled control's change. The two groups can sit at different levels, and they did start 2 points apart. The assumption only requires that the two groups would have moved by the same amount.

The assumption is a claim about a trend (a rate of change), not about a level. It is also a claim about what would have happened in a world that never occurred, the one where treated never saw the checklist.

You cannot directly check a claim about an unobserved world in the period where you are using the claim. The best you can do is look for evidence in a period before the checklist existed, when you could observe both groups' changes.

=== step === widget
## Checking parallel trends before the checklist shipped

To get the clearest evidence for the parallel-trends assumption, go back to before the checklist shipped, when nothing had happened yet to either group. Then see whether the two groups' changes already matched.

Suppose you also have the three months leading up to the checklist's launch in month 2. In month -3, treated was at 4% and control was at 10%. In month -2, treated rose to 6% and control rose to 12%. In month -1, treated rose to 8% and control rose to 14%.

Here are those six numbers plotted, one point per group per month.

::widget chart-plotter {"data":[{"x":-3,"y":4,"fill":"treated"},{"x":-2,"y":6,"fill":"treated"},{"x":-1,"y":8,"fill":"treated"},{"x":-3,"y":10,"fill":"control"},{"x":-2,"y":12,"fill":"control"},{"x":-1,"y":14,"fill":"control"}],"geoms":["point"],"x":"month","y":"pct_completing_setup"}

Both groups rose by exactly 2 percentage points every month: treated from 4 to 6 to 8, and control from 10 to 12 to 14. The two groups sit at different levels throughout, with treated always 6 points under control, but they are climbing at the identical rate. In practice, a pre-trends check means looking for matching slopes like these in the period before the checklist existed. If the two groups moved in step before anything happened, that is evidence, not proof, that they would have kept moving in step afterward too.

=== step === widget
## A clean pre-trends check is evidence, not proof

The matching slopes you just saw are good evidence, but evidence is not the same as proof. Here is a case built to show the difference: the same matching pre-launch slopes as before, with one unrelated event added right at launch.

Keep the same three months before launch. Now suppose that in month 0, a regional push unrelated to the checklist lifts control from 14% to 22%, a jump of 8 points in one month instead of its usual 2. Treated's true, unobserved counterfactual keeps climbing at 2 points a month, as before, from 8% to 10%. Treated's actual observed value in month 0, with the checklist running, is 15%.

Here is that same chart with month 0 added: control's actual jump, treated's actual value, and treated's true but unobserved counterfactual.

::widget chart-plotter {"data":[{"x":-3,"y":4,"fill":"treated"},{"x":-2,"y":6,"fill":"treated"},{"x":-1,"y":8,"fill":"treated"},{"x":-3,"y":10,"fill":"control"},{"x":-2,"y":12,"fill":"control"},{"x":-1,"y":14,"fill":"control"},{"x":0,"y":22,"fill":"control"},{"x":0,"y":15,"fill":"treated"},{"x":0,"y":10,"fill":"treated true counterfactual"}],"geoms":["point"],"x":"month","y":"pct_completing_setup"}

Work out what difference-in-differences says here, the same way as before. Control's observed change from month -1 to month 0 is 22 - 14 = 8 points, and that change stands in, as always, for the counterfactual change. Add control's change to treated's last pre-launch value, and you get a naive counterfactual of 8 + 8 = 16. The double difference is treated's actual 15 minus that counterfactual 16, which equals -1.

But the real counterfactual is 10, which keeps the 2-point pace, so the true effect is 15 - 10 = 5. A regional push that had nothing to do with the checklist leads difference-in-differences to report -1 when the truth is +5. The estimate gets the sign wrong, even though the pre-launch slopes matched perfectly for three straight months, and those slopes were the only check you had.

A clean pre-trends check rules out one kind of problem: groups that were already drifting apart before you started. It cannot rule out something new happening to one group only, after launch, for reasons that have nothing to do with your checklist.

=== step === quiz
## Closing check: judging the assumption, not just the arithmetic

A delivery app turns on same-day delivery for a random half of its restaurant partners starting in week 5. For four weeks before launch, weeks 1 to 4, both the treated and the control partners' average weekly order volume rose by about 3 orders a week, a closely matching trend. In week 5, a city-wide driver shortage hits only the control partners, unrelated to the same-day delivery rollout. The computed double difference for week 5 comes out to +9 orders a week.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The estimate is trustworthy, since the two groups moved in parallel for four weeks before launch. ::no
- The matching pre-launch trend is evidence for parallel trends, but it cannot rule out the driver shortage hitting only the control partners after launch, so the +9 estimate may still be biased. ::ok Right: a matching pre-launch trend is evidence that the two groups were moving the same way before anything happened. That trend says nothing about a shock that hits only one group after launch, and a driver shortage limited to the control partners is exactly that kind of shock.
- The estimate is automatically invalid, since any post-launch event involving either group rules out difference-in-differences entirely. ::no
- Since the pre-launch trend already matched for four weeks, the driver shortage cannot change the result. ::no A matching pre-trend is evidence that the two groups were moving the same way before the launch, not proof that they would have kept moving the same way after it. An event that hits only one group after launch breaks the assumption that difference-in-differences depends on, even when the pre-launch check looked clean.

=== step === tryit
## Your turn: compute a difference-in-differences by hand

Here is a fresh case to work through yourself. A product team sends a new onboarding email to a random half of new signups, and tracks 7-day retention, the percent of signups still active a week after joining.

Before the rollout, treated signups retained at 40% and control signups retained at 42%. After the rollout, treated retained at 52% and control retained at 46%. The team was already tracking both groups two months before the rollout. One month at a time, treated moved 36%, 38%, and control moved 38%, 40%, right up to the 40% and 42% where each group stood just before the rollout.

Press Run to see the two changes and the pre-launch trend.

```r
# A new onboarding email goes to a random half of signups; the outcome is 7-day retention (percent)
treated_before <- 40
treated_after  <- 52
control_before <- 42
control_after  <- 46

treated_change <- treated_after - treated_before
treated_change
#> [1] 12
control_change <- control_after - control_before
control_change
#> [1] 4

# Two months before the rollout, to check whether the two groups were moving in parallel
pretrend <- data.frame(
  month = c(-2, -1, 0),
  treated = c(36, 38, treated_before),
  control = c(38, 40, control_before)
)
pretrend
#>   month treated control
#> 1    -2      36      38
#> 2    -1      38      40
#> 3     0      40      42
```

Now complete the last line below, then press Check.

```r
# treated_change and control_change are ready above. Complete this line: the double difference
did <- ____________
did
```

::check {"regex": "treated_change\\s*-\\s*control_change", "gate": true, "difficulty": "intermediate", "ok": "Right: 8. Treated rose by 12 points and control rose by 4, and 12 minus 4 leaves 8 as the estimated effect of the onboarding email.", "no": "Subtract the before-to-after change for control from the before-to-after change for treated: `treated_change - control_change`."}
::solution
```r
# The double difference: treated's own change minus control's own change
did <- treated_change - control_change
did
#> [1] 8
```

Before trusting that 8, look back at the `pretrend` table the code printed. Treated moved 36, 38, 40, and control moved 38, 40, 42, both climbing by exactly 2 points a month. The two groups' pre-rollout slopes match, which is evidence for parallel trends here. The match is still not proof: the warning from two steps back applies to this 8 as much as it applied to the -1 in that other case.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania](https://www.jstor.org/stable/2118030) - Card, D. and Krueger, A. (1994), American Economic Review, 84(4). The original two-group, two-period difference-in-differences application.
- [Mostly Harmless Econometrics: An Empiricist's Companion](https://press.princeton.edu/books/paperback/9780691120355/mostly-harmless-econometrics) - Angrist, J.D. and Pischke, J-S. (2009), Princeton University Press. Covers difference-in-differences and the parallel-trends logic behind it.
- [The Estimation of Causal Effects by Difference-in-Difference Methods](https://doi.org/10.1561/0800000014) - Lechner, M. (2011), Foundations and Trends in Econometrics, 4(3), 165-224. A full survey of the method and its one assumption.
- [What's Trending in Difference-in-Differences? A Synthesis of the Recent Econometrics Literature](https://doi.org/10.1016/j.jeconom.2023.03.008) - Roth, J., Sant'Anna, P.H.C., Bilinski, A., and Poe, J. (2023), Journal of Econometrics. On why a pre-trends test is evidence, not proof, of parallel trends.
- [Causal Inference: The Mixtape](https://mixtape.scunning.com/) - Cunningham, S. (2021), Yale University Press. A worked-example chapter on difference-in-differences.

=== step === complete
## One number, one assumption
::prose-only the lesson closes by restating what came before; no new visual

You now have what you need to use difference-in-differences and to know when to trust it.

The double difference removes any fixed gap between two groups and any trend the two groups share. The part of the change that remains belongs to whatever happened to only one of the groups.

The double difference works only if the two groups would have kept moving together without that one thing happening. That condition is the parallel-trends assumption. A matching pre-launch trend is good evidence for the assumption. The match is never proof, because an unrelated event can still hit one group only, after the period your check could see.
