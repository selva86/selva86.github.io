---
title: "Meta-Analysis and Defensible Reporting Lesson 4: Reading a forest plot and a funnel plot"
catalog_blurb: "See what a forest plot's boxes and a funnel plot's gap really show."
description: "Read a forest plot's box sizes as study weights and its diamond as the pooled estimate, then read a funnel plot's gap for what it can and cannot prove."
keywords: "forest plot, funnel plot, meta-analysis, inverse-variance weighting, pooled estimate, publication bias, study weight, confidence interval, forest plot in R, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "4"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Detecting-What-Was-Never-Published.html"
course_prev: "Heterogeneity-and-What-Explains-It.html"
---

=== step === cover
## Reading a forest plot and a funnel plot

Today let's learn to read the two pictures every meta-analysis leans on: a forest plot and a funnel plot.

Ten randomized trials tested whether a daily mindfulness session at work lowers self-reported stress, named here by their lead author and year, Alvarez 2019 through Jansen 2025. Each trial compared a group that took the session against a group that did not, and reported the difference as a standardized mean difference, SMD for short, where a negative number means the mindfulness group ended up less stressed.

Here is what all ten trials found, combined into one picture.

::widget forest-plot {"studies": [{"name":"Alvarez 2019","est":-0.38,"lo":-0.61,"hi":-0.15},{"name":"Boateng 2020","est":-0.27,"lo":-0.47,"hi":-0.07},{"name":"Chaudhary 2021","est":-0.15,"lo":-0.56,"hi":0.26},{"name":"Doyle 2021","est":-0.179,"lo":-0.33,"hi":-0.03},{"name":"Eriksen 2022","est":-0.28,"lo":-0.52,"hi":-0.04},{"name":"Fujita 2023","est":-0.27,"lo":-0.54,"hi":0.0},{"name":"Garcia 2023","est":-0.62,"lo":-1.15,"hi":-0.09},{"name":"Hoffmann 2024","est":-0.25,"lo":-0.44,"hi":-0.06},{"name":"Ibarra 2024","est":-0.05,"lo":-0.45,"hi":0.35},{"name":"Jansen 2025","est":-0.073,"lo":-0.5,"hi":0.35}], "xlab": "Standardised mean difference (SMD)", "effect": "SMD"}

Every line above is one trial's own result, and the diamond at the bottom is what all ten combine into. This lesson teaches you to read that whole picture first, a forest plot, and then its cousin built from the same ten trials, a funnel plot, for what each one shows and what neither one can prove.

=== step === concept
## The study table a forest plot is built from

A forest plot needs exactly three things from every trial: its estimate, the interval around that estimate, and a weight that says how much the trial should count once all ten get combined.

The interval comes straight from the trial's own standard error, se: the usual 95% interval is the estimate plus or minus 1.96 times se. So the narrower a trial's interval, the smaller its se, and the more precisely that trial pinned its number down.

The weight follows directly from that. Weight equals 1 over se squared. A trial with a small se, a precise one, gets a weight far bigger than a trial with a large se, an imprecise one, and the gap between the two can be large.

Look at two of the ten trials that sit at opposite ends. Doyle 2021 ran with 680 people and came back with se = 0.078, a tight interval. Garcia 2023 ran with only 58 and came back with se = 0.268, a wide one.

1 over 0.078 squared is about 164. 1 over 0.268 squared is about 14. So Doyle's result, on its own, counts for roughly twelve times what Garcia's does once the ten trials get pooled, simply because it was measured so much more precisely.

Here is the same arithmetic for all ten trials: first the raw numbers a paper would report, then the same table switched into each trial's share of the total weight, in percent.

::widget styled-table {"cols": ["study","n","smd","weight"], "rows": [["Alvarez 2019",300,-0.38,0.118],["Boateng 2020",400,-0.27,0.157],["Chaudhary 2021",90,-0.15,0.036],["Doyle 2021",680,-0.179,0.257],["Eriksen 2022",255,-0.28,0.1],["Fujita 2023",205,-0.27,0.08],["Garcia 2023",58,-0.62,0.022],["Hoffmann 2024",405,-0.25,0.16],["Ibarra 2024",95,-0.05,0.037],["Jansen 2025",84,-0.073,0.033]], "formats": {"smd":"1dp","weight":"pct"}, "title": "Ten mindfulness trials, raw to formatted", "note": "Weight is the share of the total inverse-variance weight each trial carries."}

Doyle 2021 carries the biggest share of the ten, 25.7%. Garcia 2023 carries the smallest, 2.2%. A big estimate and a big weight are two different things: Garcia's effect looks the most dramatic of the ten, -0.62, but it is also the one the pooled estimate leans on the least.

=== step === concept
## Why is the pooled diamond narrower than any single study?

Combine all ten weights and you get the pooled estimate: a weighted average where each trial's own estimate counts in proportion to its weight. Its own standard error follows the same logic the single-trial se used, just applied to the total: pooled se equals the square root of 1 over the summed weight.

Do that arithmetic for the ten mindfulness trials, and compare the result against the one trial that, on its own, carries more weight than any other.

```r
# Pool all ten trials by inverse-variance weighting, then compare to Doyle's own interval
studies <- data.frame(
  study = c("Alvarez 2019","Boateng 2020","Chaudhary 2021","Doyle 2021","Eriksen 2022",
            "Fujita 2023","Garcia 2023","Hoffmann 2024","Ibarra 2024","Jansen 2025"),
  est = c(-0.38,-0.27,-0.15,-0.179,-0.28,-0.27,-0.62,-0.25,-0.05,-0.073),
  se  = c(0.115,0.100,0.210,0.078,0.125,0.140,0.268,0.099,0.205,0.218)
)

studies$weight <- 1 / studies$se^2

pooled_est <- sum(studies$weight * studies$est) / sum(studies$weight)
pooled_se  <- sqrt(1 / sum(studies$weight))
pooled_ci  <- pooled_est + c(-1, 1) * qnorm(0.975) * pooled_se

round(c(pooled = pooled_est, se = pooled_se, lo = pooled_ci[1], hi = pooled_ci[2]), 3)
#> pooled     se     lo     hi 
#> -0.246  0.040 -0.324 -0.169 

doyle_ci <- studies$est[studies$study == "Doyle 2021"] +
  c(-1, 1) * qnorm(0.975) * studies$se[studies$study == "Doyle 2021"]
round(doyle_ci, 3)
#> [1] -0.332 -0.026
```

The pooled estimate comes out to -0.246, with a 95% interval of -0.324 to -0.169. Doyle 2021 on its own, even carrying the single biggest weight of the ten, only manages -0.332 to -0.026, a wider interval than the pooled one. Combining ten trials buys more precision than even the best-measured trial has by itself, because the pooled se draws on the sum of all ten weights, not just the biggest one.

=== step === widget
## Reading the forest plot: the line, the null, and what it cannot show

You now have every piece a forest plot uses: an estimate, an interval sized by precision, and a pooled diamond. Put them together and read the whole picture.

The dashed vertical line marks zero, no difference between the mindfulness group and the group that did not take part. Statisticians call that zero point the null. A trial's own line crosses the null whenever its interval reaches both sides of zero: that trial, on its own, cannot rule out no effect at all.

Look for exactly that below. Ibarra 2024's own line stretches across the null, and so does Jansen 2025's. Every other trial's line sits entirely on the side that favours mindfulness, and so does the pooled diamond at the bottom, even though two of the ten trials it is built from individually touch zero.

::widget forest-plot {"studies": [{"name":"Alvarez 2019","est":-0.38,"lo":-0.61,"hi":-0.15},{"name":"Boateng 2020","est":-0.27,"lo":-0.47,"hi":-0.07},{"name":"Chaudhary 2021","est":-0.15,"lo":-0.56,"hi":0.26},{"name":"Doyle 2021","est":-0.179,"lo":-0.33,"hi":-0.03},{"name":"Eriksen 2022","est":-0.28,"lo":-0.52,"hi":-0.04},{"name":"Fujita 2023","est":-0.27,"lo":-0.54,"hi":0.0},{"name":"Garcia 2023","est":-0.62,"lo":-1.15,"hi":-0.09},{"name":"Hoffmann 2024","est":-0.25,"lo":-0.44,"hi":-0.06},{"name":"Ibarra 2024","est":-0.05,"lo":-0.45,"hi":0.35},{"name":"Jansen 2025","est":-0.073,"lo":-0.5,"hi":0.35}], "nullAt": 0, "xlab": "Standardised mean difference (SMD)", "effect": "SMD"}

That is the full reading. A box's size is a trial's weight. A line's position against the null tells you whether that one trial, alone, found a clear effect. The diamond is every trial's weight combined into one answer.

But look at what the picture cannot tell you. It cannot tell you whether these ten trials are a fair sample of every mindfulness trial that was actually run, and it cannot tell you why trials disagree as much as they do, Alvarez 2019's -0.38 against Chaudhary 2021's -0.15.

=== step === quiz
## Quick check: reading box size and the null line
::prose-only a one-question check on the weight table and the null-line reading already shown

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Doyle 2021 carries the most weight of the ten, because its interval is the narrowest of all ten (se = 0.078), and Ibarra 2024's own line crosses the null even though the pooled diamond, built from all ten weights, does not. ::ok Right. A box's size comes from a trial's weight, 1 over se squared, and Doyle's narrow interval earns it the biggest box on the plot. Ibarra's own line stretching across zero just means that one trial, alone, could not rule out no effect, but the pooled diamond draws on all ten weights together and lands clear of zero.
- Garcia 2023 carries the most weight of the ten, because its estimate, -0.62, is the biggest of the ten. ::no
- The pooled diamond also crosses the null, because two of the ten trials, Ibarra 2024 and Jansen 2025, individually do. ::no A box's size tracks a trial's weight, not how big its estimate looks. Garcia 2023's estimate is the biggest of the ten, but its interval is also the widest, so it carries the smallest weight, only 2.2%. And a trial whose own line crosses the null does not force the pooled diamond to cross it too: pooling combines the weight of all ten trials, and the eight that clearly avoid zero outweigh the two that do not.

=== step === concept
## From one scatter to the funnel plot

Here is a different way to look at the same ten numbers. Instead of a line for each trial, plot every trial's own standard error against its own estimate, one point per trial.

::widget chart-plotter {"data": [{"x":0.115,"y":-0.38},{"x":0.1,"y":-0.27},{"x":0.21,"y":-0.15},{"x":0.078,"y":-0.179},{"x":0.125,"y":-0.28},{"x":0.14,"y":-0.27},{"x":0.268,"y":-0.62},{"x":0.099,"y":-0.25},{"x":0.205,"y":-0.05},{"x":0.218,"y":-0.073}], "geoms": ["point"], "x": "standard error", "y": "SMD"}

Press Run and look at where the points land. The imprecise trials, the ones with a large se, scatter across a wide range of estimates, both close to zero and far from it. The precise trials, the ones with a small se, cluster more tightly. There is no strong slope running through the cloud: the correlation between se and estimate here comes out to about -0.14, close to no linear relationship at all.

That is exactly what you would expect if nothing but sampling error were spreading these trials out: a trial's precision should have nothing to do with how big its estimate happens to be. Stand this scatter on its side, with se increasing as you go down the page instead of across it, and you get the second picture this lesson teaches: the funnel plot.

=== step === widget
## How to read a symmetric funnel plot

A funnel plot takes that same scatter and turns it into a reading tool. Standard error runs down the page, so the most precise trials sit near the top and the least precise ones spread out along the wide bottom. A vertical line marks the pooled estimate, and a dashed funnel around it marks where 95% of trials should fall if sampling error alone is spreading them out.

Here are the same ten mindfulness trials, drawn this way.

::widget funnel-plot {"studies": [{"name":"Alvarez 2019","est":-0.38,"se":0.115},{"name":"Boateng 2020","est":-0.27,"se":0.1},{"name":"Chaudhary 2021","est":-0.15,"se":0.21},{"name":"Doyle 2021","est":-0.179,"se":0.078},{"name":"Eriksen 2022","est":-0.28,"se":0.125},{"name":"Fujita 2023","est":-0.27,"se":0.14},{"name":"Garcia 2023","est":-0.62,"se":0.268},{"name":"Hoffmann 2024","est":-0.25,"se":0.099},{"name":"Ibarra 2024","est":-0.05,"se":0.205},{"name":"Jansen 2025","est":-0.073,"se":0.218}], "xlab": "Standardised mean difference (SMD)", "showFunnel": true}

The cloud sits roughly evenly on both sides of the pooled line, -0.246, with no obvious empty corner. That symmetry is the whole point: when nothing but ordinary sampling error separates trials, a funnel plot looks like this one, a cloud balanced around the centre, wide at the bottom and narrow at the top.

=== step === widget
## What a gap in the funnel plot can and cannot prove

Now take away two trials and look again. Ibarra 2024 and Jansen 2025 are two of the smaller trials of the ten, and the two whose own estimates sit closest to zero, barely favouring mindfulness at all.

Redraw the funnel plot with only the remaining eight trials, and mark where those two missing trials would have sat as hollow points.

::widget funnel-plot {"studies": [{"name":"Alvarez 2019","est":-0.38,"se":0.115},{"name":"Boateng 2020","est":-0.27,"se":0.1},{"name":"Chaudhary 2021","est":-0.15,"se":0.21},{"name":"Doyle 2021","est":-0.179,"se":0.078},{"name":"Eriksen 2022","est":-0.28,"se":0.125},{"name":"Fujita 2023","est":-0.27,"se":0.14},{"name":"Garcia 2023","est":-0.62,"se":0.268},{"name":"Hoffmann 2024","est":-0.25,"se":0.099}], "missing": [{"est":-0.05,"se":0.205},{"est":-0.073,"se":0.218}], "xlab": "Standardised mean difference (SMD)", "showFunnel": true}

A gap opens up on the side nearest zero, right where Ibarra 2024 and Jansen 2025 used to sit. And the pooled estimate, built from only the remaining eight, shifts from -0.246 to -0.260, moving further from zero because the two weakest results are no longer part of it.

This is the shape publication bias would leave: small trials with results too weak or too null to interest a journal, missing from the picture. But a gap like this, on its own, cannot prove that is what happened. The same gap can also appear when trials genuinely differ from each other, heterogeneity rather than suppression, so a gap is a reason to look closer, not a verdict on its own.

=== step === quiz
## Quick check: reading precision on both pictures
::prose-only a one-question check synthesising the forest and funnel readings already shown

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The gap is consistent with publication bias, small trials with weak results going unpublished, but it does not by itself prove that happened, since trials genuinely differing from each other can open the same kind of gap. ::ok Right. A funnel plot's gap is a shape, and more than one cause can produce that shape. Suppressed null results is one of them. Ordinary heterogeneity, trials that truly do not all estimate the same effect, is another, and the picture alone cannot tell you which one you are looking at.
- The gap proves the two missing trials were rejected by journals for reporting a null result. ::no
- The gap proves a random-effects model is needed in place of a fixed-effect one. ::no A gap in a funnel plot is a shape consistent with more than one cause. It does not identify which cause produced it, so it cannot prove the missing trials were specifically rejected for a null result, and it says nothing about which pooling model the remaining trials need either. Both of those are separate questions a picture alone cannot settle.

=== step === tryit
## Your turn: place a new study on both plots

Suppose an eleventh trial reports an SMD of -0.30 with a standard error of 0.19. Work out its weight the same way every other trial's weight was worked out in this lesson, 1 over se squared, and compare it to two trials already in the table from earlier: Boateng 2020 at 100, and Chaudhary 2021 at 22.68.

```r
# A new trial: SMD = -0.30, se = 0.19
se_new <- 0.19

# Compute its weight the same way as every other trial: 1 over se squared.
# Then compare it to Boateng 2020 (100) and Chaudhary 2021 (22.68).
```
::check {"regex": "1\\s*/\\s*se_new\\s*\\^\\s*2", "gate": true, "difficulty": "intermediate", "ok": "Right, about 27.7. That sits between Chaudhary 2021's 22.68 and Boateng 2020's 100, so this trial would draw a mid-sized box on the forest plot and land at a mid height on the funnel plot, neither among the most precise nor the least.", "no": "Use the same formula every weight in this lesson used: 1 over se squared, with se_new in place of se. Then compare the number you get to Boateng 2020's 100 and Chaudhary 2021's 22.68."}
::solution
```r
# Compute the new trial's weight and round it to one decimal
weight_new <- 1 / se_new^2
round(weight_new, 1)
#> [1] 27.7
```

=== step === concept
## References

- [Forest plots: trying to see the wood and the trees](https://www.bmj.com/content/322/7300/1479) - Lewis and Clarke (2001), BMJ 322(7300), 1479-1480. A short, practical guide to reading a forest plot box by box.
- [Bias in meta-analysis detected by a simple, graphical test](https://www.bmj.com/content/315/7109/629) - Egger, Davey Smith, Schneider and Minder (1997), BMJ 315(7109), 629-634. The paper behind using a funnel plot's asymmetry as evidence of bias.
- [Funnel plots for detecting bias in meta-analysis: guidelines on choice of axis](https://doi.org/10.1016/S0895-4356(01)00377-8) - Sterne and Egger (2001), Journal of Clinical Epidemiology 54(10), 1046-1055. Why standard error, not sample size, belongs on a funnel plot's vertical axis.
- [Cochrane Handbook for Systematic Reviews of Interventions, chapter 13](https://training.cochrane.org/handbook/current/chapter-13) - the chapter on assessing risk of bias due to missing results, including how to read a funnel plot's limits.

=== step === complete
## What these two pictures do for a reader
::prose-only closing synthesis; the widgets already shown carry the visual weight

A forest plot reports an answer. It shows every trial's own estimate and interval, sized by how much each one should count, and combines them into one pooled result you can trust more than any single trial alone.

A funnel plot checks whether that answer rests on a complete set of trials. A symmetric cloud is consistent with nothing but ordinary sampling error. A gap is a shape worth asking questions about, even though the picture alone cannot answer them.

Together, the two readings are what let you report a pooled result honestly instead of just reporting a number. The next lesson turns that same gap into a formal test, rather than a picture.
