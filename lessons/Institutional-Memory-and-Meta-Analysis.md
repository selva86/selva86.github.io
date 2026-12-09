---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "9"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Experiment-Review-and-Launch-Criteria.html"
course_next: "Research-Ethics-in-Product-Experimentation.html"
curriculum_id: "3.100.9"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 9: Institutional Memory and Meta-Analysis"
catalog_blurb: "How to pool past experiments into one prior, and the record's own blind spot."
description: "Carraway tested the same checkout badge six times without checking its record. Pool the six results into one estimate, then see what the record leaves out."
keywords: "meta-analysis, inverse-variance weighting, forest plot, pooled effect size, informative prior, win rate, partial pooling, shrinkage, Bayesian update, publication bias, funnel plot, institutional memory"
mathjax: false
webr: true
---

=== step === cover
## Institutional Memory and Meta-Analysis

Today let's understand what a company's own past experiments can tell a new test that the new test could never tell on its own.

Carraway, an online grocery delivery company, has tested a trust badge near its checkout button six separate times over four years. Six different teams ran those tests, one after another, and not one of them checked whether the idea had already been tried.

Here are all six results lined up on one forest plot, the standard way statisticians put several studies' results side by side for comparison.

::widget forest-plot {"studies":[{"name":"Norton Secured seal","est":3.1,"lo":-1.8,"hi":8.2},{"name":"Card-brand logos","est":2.4,"lo":-0.6,"hi":5.5},{"name":"Money-back guarantee badge","est":5.8,"lo":-0.9,"hi":12.9},{"name":"Free-returns badge","est":1.6,"lo":-2.1,"hi":5.4},{"name":"Trustpilot rating badge","est":4.2,"lo":1.0,"hi":7.4},{"name":"SSL padlock badge","est":3.9,"lo":-3.3,"hi":11.4}],"xlab":"relative lift in checkout conversion (%)","effect":"% lift"}

Each row is one team's result, and the diamond at the bottom is what all six look like once they are combined into a single number.

=== step === concept
## What institutional memory means for a data team

Six teams tested almost the same idea six times, and none of them looked for the others' results first. That is a failure of what this lesson calls institutional memory: the habit of checking a company's own past experiments before trusting a new one.

Carraway actually had what those six teams needed all along. It keeps a log of every checkout experiment it has ever run, 83 of them in total, including the six badge tests above. That log gives a data team three different things, and this lesson teaches each one in turn.

- A pooled effect, for an idea that has already been tried, like the badge.
- A win rate, for how often any new idea at all tends to succeed.
- An informative prior, a starting belief a new test can build on instead of starting from nothing.

Each of those needs its own explanation, starting with the pooled effect, since that is what the forest plot above already shows.

=== step === concept
## Pooling six studies into one estimate, by hand

Combining several separate studies of the same question into one combined estimate is called meta-analysis, and pooling Carraway's six badge tests by hand is meta-analysis in its simplest form.

Each study only reported its estimate and a 95% confidence interval, not its standard error directly. A 95% interval stretches 1.96 standard errors on each side of the estimate, so its whole width is 3.92 standard errors, which means the standard error can be recovered from the interval itself.

Here is that recovery for all six studies, together with the weight each one earns from it.

```r
# Recover each study's standard error from its 95% CI, then weight it
# by how precise that CI says the study is.
badges <- data.frame(
  study = c("Norton Secured seal", "Card-brand logos", "Money-back guarantee badge",
            "Free-returns badge", "Trustpilot rating badge", "SSL padlock badge"),
  tested = c("2021 Q4", "2022 Q2", "2022 Q4", "2023 Q2", "2023 Q4", "2024 Q4"),
  est = c(3.1, 2.4, 5.8, 1.6, 4.2, 3.9),
  lo  = c(-1.8, -0.6, -0.9, -2.1, 1.0, -3.3),
  hi  = c(8.2, 5.5, 12.9, 5.4, 7.4, 11.4)
)

badges$se <- (badges$hi - badges$lo) / (2 * qnorm(0.975))
badges$w  <- 1 / badges$se^2
badges$wt <- round(100 * badges$w / sum(badges$w))

print(badges[, c("study", "tested", "est", "se", "wt")], row.names = FALSE)
#>                       study  tested est       se wt
#>        Norton Secured seal 2021 Q4 3.1 2.551067 11
#>           Card-brand logos 2022 Q2 2.4 1.556151 30
#> Money-back guarantee badge 2022 Q4 5.8 3.520473  6
#>         Free-returns badge 2023 Q2 1.6 1.913300 20
#>    Trustpilot rating badge 2023 Q4 4.2 1.632683 27
#>          SSL padlock badge 2024 Q4 3.9 3.750069  5
```

`se` is smallest wherever the original confidence interval was narrowest, and `w` is just 1 divided by `se` squared, so a narrow interval earns a much bigger weight than a wide one. That is why Money-back guarantee badge's 5.8% lift, the single biggest number of the six, carries only 6% of the weight: its interval runs from negative 0.9 to 12.9, wide enough that the result is genuinely uncertain. Card-brand logos and Trustpilot rating badge have the two narrowest intervals of the six, so between them they carry 57% of the total weight.

Pooling is now just a weighted average, each study's estimate weighted by its own `w`.

```r
# Pool the six estimates into one, weighted by precision (inverse-variance weighting)
pooled_est <- sum(badges$w * badges$est) / sum(badges$w)
pooled_se  <- sqrt(1 / sum(badges$w))
pooled_ci  <- pooled_est + c(-1, 1) * qnorm(0.975) * pooled_se

cat(sprintf("pooled %.1f%%  se %.2f  95%% CI [%.1f, %.1f]\n",
            pooled_est, pooled_se, pooled_ci[1], pooled_ci[2]))
#> pooled 3.1%  se 0.86  95% CI [1.4, 4.8]
```

Weighting each study by its own precision like this is called inverse-variance weighting. Carraway's six separate badge tests, only one of which reached significance on its own, pool into a 3.1% lift with a 95% interval of 1.4% to 4.8%, narrower than any single study managed alone.

The forest plot below redraws the same six studies, and its diamond is that same pooled result.

::widget forest-plot {"studies":[{"name":"Norton Secured seal","est":3.1,"lo":-1.8,"hi":8.2},{"name":"Card-brand logos","est":2.4,"lo":-0.6,"hi":5.5},{"name":"Money-back guarantee badge","est":5.8,"lo":-0.9,"hi":12.9},{"name":"Free-returns badge","est":1.6,"lo":-2.1,"hi":5.4},{"name":"Trustpilot rating badge","est":4.2,"lo":1.0,"hi":7.4},{"name":"SSL padlock badge","est":3.9,"lo":-3.3,"hi":11.4}],"xlab":"relative lift in checkout conversion (%)","effect":"% lift"}

=== step === quiz
## Quick check: what a forest plot's weight actually tracks

A forest plot's weight does not reward the biggest number or the newest test. Which of Carraway's six badge studies carried the most weight in the pooled estimate, and why?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Money-back guarantee badge, because 5.8% is the biggest lift any of the six studies reported. ::no
- Card-brand logos, because its confidence interval is the narrowest of the six. ::ok Right. Card-brand logos carries the narrowest interval of the six, so it earns 30% of the pooled weight, more than any other study. Weight tracks precision, not the size of the headline number.
- SSL padlock badge, because it is the most recent of the six, tested in 2024 Q4. ::no
- Norton Secured seal, because it was the first of the six properly logged tests, in 2021 Q4. ::no A study's weight in a pooled estimate comes from its precision, 1 divided by its standard error squared, which is set by how narrow its own confidence interval is. Money-back guarantee badge posted the biggest number but the widest interval, so it earns only 6% of the weight, and being the newest or the first test changes nothing about that.

=== step === concept
## The win rate: a base rate from every experiment tried

The badge tests are not the only experiments in Carraway's log. The same log holds 83 experiments in total, across every team and every idea Carraway has tried at checkout, and 29 of them ended up shipping.

Here is that win rate, computed directly from the log.

```r
# Carraway's win rate across every logged experiment, not just the badge tests
shipped <- 29
total   <- 83
win_rate <- shipped / total

round(100 * win_rate, 1)
#> [1] 34.9
```

About 35% of everything Carraway has ever tried at checkout has shipped. This answers a different question than pooling did. Pooling combines every attempt at one idea, the badge, into a single estimate of what that one idea does, while the win rate describes any new idea in general, before anyone knows what it is.

That matters the next time someone proposes a fresh idea with no track record of its own: there is still a number to anchor on, and it is 35%, not 50% and not 0%.

=== step === widget
## Shrinkage: borrowing strength from the rest of the record

Picture each of the widget's eight clinics as one of Carraway's regional teams, each running its own small test of the exact same idea on its own slice of traffic, with some teams getting far more traffic than others.

::widget shrinkage-pool {}

The pooling dial starts at the halfway point. At 0, every team is trusted entirely on its own raw number. At 1, all eight collapse into one shared number and every real difference between teams is thrown away. In between is partial pooling: a team's own number gets pulled toward the overall average, a pull statisticians call shrinkage, but how hard it gets pulled depends on how little data that team actually has.

At the halfway setting the widget opens with, Clinic E, which has only 2 patients, moves by 12.8 points toward the overall average, while Clinic D, which has 40, barely moves at all, by just 0.2. The smallest, noisiest teams borrow the most strength from everyone else's data, the same principle at work whenever a number built from very little evidence leans on the wider pattern around it instead of standing alone.

Drag the dial yourself and watch which teams move the most as the pooling setting changes.

=== step === concept
## Turning institutional memory into a prior

Before Carraway runs another test of the same badge idea, it needs a starting belief about what that idea does, before any of the new test's own data has come in. That starting belief is called a prior.

A flat prior would treat every possible lift as equally likely: minus 20% as plausible as plus 20%, with nothing to prefer one over the other. Carraway does not need to start there. Six properly logged tests of the exact same idea already pooled into 3.1%, with a standard error of 0.86, and that pooled result is a far more defensible place to start a new test than a flat guess.

So heading into the next test, Carraway is not working from a flat prior. It has an informative prior, centred on 3.1%, carrying the precision that six studies together already earned.

=== step === widget
## Combining the prior with a new test's own data

A prior is only half the story. Once a new test starts collecting its own fresh data, that data has to be combined with the prior to produce a posterior: an updated belief that sits between what Carraway believed going in and what the new test is actually showing. The widget below does exactly that combination, live.

::widget bayes-update {}

The widget's own numbers are not Carraway's badge numbers; they are illustrative defaults so you can see the mechanics before applying them. At the sliders it opens with, a prior centred on 0 with a confidence of 1.0 meets a new test whose own data averages 3 across 10 points, and the two combine into a posterior centred at 2.14, about 71% of the way from the prior toward the new data.

To put this in Carraway's terms: slide prior mean to stand in for the pooled 3.1%, prior confidence to stand in for how tight that pooled interval was, data average to stand in for whatever the new test's own early numbers show, and data points n to stand in for its growing sample size.

Raise n and watch the posterior slide further toward the new data. That is the same precision-weighting idea behind pooling six studies into one estimate, just applied to a prior and a single new test instead of to six old ones.

=== step === concept
## What the record leaves out

Before any of the six badge tests above ran, there was an earlier attempt, in the first quarter of 2021. Four days in, the early numbers looked flat, the team killed the test, and it was never logged with a full confidence interval the way the other six were.

A funnel plot is built to catch exactly this kind of gap. Each study's effect sits on the horizontal axis and its standard error sits on the vertical axis, with the most precise studies near the top and the least precise near the bottom. If nothing distorts which studies get logged, the cloud of points should scatter evenly inside a funnel-shaped region centred on the pooled line.

::widget funnel-plot {"studies":[{"name":"Norton Secured seal","est":3.1,"se":2.551},{"name":"Card-brand logos","est":2.4,"se":1.556},{"name":"Money-back guarantee badge","est":5.8,"se":3.520},{"name":"Free-returns badge","est":1.6,"se":1.913},{"name":"Trustpilot rating badge","est":4.2,"se":1.633},{"name":"SSL padlock badge","est":3.9,"se":3.750}],"missing":[{"est":-1.1,"se":4.5}],"xlab":"relative lift in checkout conversion (%)"}

The hollow marker is that unlogged test, drawn in at an estimate of negative 1.1% with a wide standard error of 4.5, placed where it would have landed had anyone written it up. It sits in the bottom corner where the least precise, least flattering results belong, exactly the corner that goes empty when a small disappointing test quietly disappears instead of getting logged.

The chart's own code also runs Egger's test, a regression that checks whether the cloud of points leans to one side more than sampling error alone would explain. Here it reports an intercept of 0.76 with p = 0.407, nowhere near significant, because six studies give the test very little power to detect anything. The honest read is that the picture shows a gap exactly where an unflattering test would sit, while the formal test cannot confirm that gap on six studies alone. Carraway's pooled 3.1% is probably a touch more optimistic than the truth, though this funnel plot alone does not prove it.

=== step === quiz
## Quick check: using the record before Carraway's next badge test

Suppose Carraway is about to run one more test of the same badge idea. One option on the table is to trust only the most recent study, SSL padlock badge from 2024 Q4, since it is the newest evidence available. Which approach actually makes the best use of everything in the record?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Trust only the most recent study, SSL padlock badge, because it is the newest evidence. ::no
- Use the pooled 3.1% as a prior for the next test, check the result against the 35% win rate as a separate measure, and treat 3.1% as a touch optimistic since one unflattering test never made it into the log. ::ok Right. The pooled estimate gives a sensible prior, the win rate is a separate, useful check on how often any new idea works out at all, and the funnel plot's gap means the pooled number itself should be nudged down a little, not taken as the final word.
- Treat the pooled 3.1% as the unbiased truth, since six studies have already averaged out any one test's noise. ::no
- Ignore the past six tests entirely and judge the new test purely on its own fresh data. ::no Trusting only the newest study throws away five other studies' worth of evidence, and treating the pooled number as bias-free ignores the exact gap the funnel plot showed. Ignoring the record altogether throws away everything six studies and 83 logged outcomes already paid for. The sturdier approach treats the pooled estimate as a prior, checks it against the win rate, and discounts it slightly for what never got logged.

=== step === tryit
## Your turn: pool four new studies by hand

Carraway ran four other tests too, completely unrelated to the badge: whether lowering the free-shipping threshold lifts average order value. `se` and `w` for all four are already computed below. Complete the one line that pools them into a single estimate.

```r
# Four NEW studies: does a lower free-shipping threshold lift order value?
# se and w (inverse variance) are already computed below.
ship <- data.frame(
  study = c("A", "B", "C", "D"),
  est   = c(2.0, 3.4, 1.1, 4.6),
  lo    = c(-1.0, 0.2, -2.3, 0.6),
  hi    = c(5.0, 6.6, 4.5, 8.6)
)
ship$se <- (ship$hi - ship$lo) / (2 * qnorm(0.975))
ship$w  <- 1 / ship$se^2
print(ship[, c("study", "est", "se", "w")], row.names = FALSE)

# Now compute the pooled estimate: the inverse-variance-weighted mean
# of est, using w as the weight. One line. Press Check when you have it.
```
::check {"regex": "sum[(]ship\\$w\\s*\\*\\s*ship\\$est[)]\\s*/\\s*sum[(]ship\\$w[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: 2.62%, 95% CI about 0.95 to 4.29. The same weighting that pooled six badge tests works on any set of studies measuring the same thing.", "no": "Same move as the badge studies: weight each est by w, add the results, then divide by the sum of w. `sum(ship$w * ship$est) / sum(ship$w)`."}
::solution
```r
# Pool the four shipping-threshold studies the same way as the badge studies
pooled_ship <- sum(ship$w * ship$est) / sum(ship$w)
se_ship <- sqrt(1 / sum(ship$w))
ci_ship <- pooled_ship + c(-1, 1) * qnorm(0.975) * se_ship

cat(sprintf("pooled %.2f%%  95%% CI [%.2f, %.2f]\n", pooled_ship, ci_ship[1], ci_ship[2]))
#> pooled 2.62%  95% CI [0.95, 4.29]
```

=== step === concept
## References

- Hedges, L.V. & Olkin, I. (1985). [Statistical Methods for Meta-Analysis](https://shop.elsevier.com/books/statistical-methods-for-meta-analysis/hedges/978-0-12-336380-0). The source of the inverse-variance weighting this lesson computes by hand.
- Egger, M., Davey Smith, G., Schneider, M., Minder, C. (1997). [Bias in meta-analysis detected by a simple, graphical test](https://doi.org/10.1136/bmj.315.7109.629). BMJ. The paper behind the funnel plot's asymmetry test.
- Gelman, A. & Hill, J. (2007). [Data Analysis Using Regression and Multilevel/Hierarchical Models](https://doi.org/10.1017/CBO9780511790942). Chapters 11 and 12 cover the partial pooling the shrinkage widget shows.
- Kohavi, R., Tang, D. & Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. On keeping and consulting an organisation-wide experiment record.

=== step === complete
## Putting institutional memory to work

A company's own record of past experiments gives a data team three distinct things, and this lesson built each one from Carraway's checkout log.

- A pooled effect for an idea that has already been tried, built by weighting each study's own estimate by its own precision.
- A win rate for how often any new idea succeeds at all, a base rate to anchor on before anything else is known.
- An informative prior, which turns a pooled effect into a defensible starting belief for the next test of the same idea.

None of that record is a neutral sample of everything Carraway has tried, though. A test that gets killed early and never logged leaves a gap exactly where an unflattering result would sit, which means a pooled estimate built only from what survived to be logged runs a little optimistic.

Carrying all three forward, together with that one caveat, is what makes institutional memory worth building in the first place.

The next lesson turns to a different question about running these tests at all: what consent, risk and reversibility a team owes the people inside its experiments.
