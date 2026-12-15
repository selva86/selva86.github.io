---
title: "Meta-Analysis and Defensible Reporting Lesson 2: Fixed-effect and random-effects meta-analysis"
catalog_blurb: "Pool ten studies two ways, fixed effect and random effects, and compare the intervals."
description: "Ten nurse-burnout trials get pooled two ways: a fixed-effect weighted mean, and a random-effects model that estimates how much the true effect varies by study."
keywords: "fixed-effect model, random-effects model, meta-analysis, inverse-variance weighting, DerSimonian-Laird, tau-squared, between-study variance, pooled effect size, forest plot, Hedges g, confidence interval, heterogeneity, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "2"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Heterogeneity-and-What-Explains-It.html"
course_prev: "Effect-Sizes-on-a-Common-Scale.html"
---

=== step === cover
## Fixed-effect and random-effects meta-analysis

Today let's pool ten separate studies into one number in two ways, fixed effect and random effects, so you know when to use each one.

Ten independent randomized controlled trials each tested whether a four-week mindfulness training program lowers burnout in hospital nurses, measured on a standard burnout questionnaire. Each trial reports its result as Hedges' g, a standardized mean difference where a positive number means the nurses who took the training burned out less than the nurses who did not. Every g also comes with a standard error, the usual measure of how precisely that trial estimated g.

The plot shows an interval around each study's g, and one pooled estimate that combines all ten studies.

![Ten studies' effect sizes and intervals, with the pooled fixed-effect estimate shown as a diamond below them.](screenshots/Fixed-or-Random-Effects-Meta-Analysis-cover-forest.png)

Each dot is one study's g, and the line through it is that study's interval. Some lines are short, like Study 4's, and some are long, like Study 5's: a shorter line means that trial estimated g more precisely. The diamond at the bottom is the pooled estimate, one number built from all ten studies at once. Its interval is narrower than any single study's interval above it.

=== step === concept
## The ten studies and their effect sizes

Both pooled estimates start from each study's g and the standard error that comes with it.

The table below lays out all ten studies.

```r
# Lay out the ten studies' effect sizes and standard errors as a table
study <- paste("Study", 1:10)
g <- c(0.55, 0.10, 0.70, 0.20, 0.80, 0.15, -0.05, 0.50, 0.00, 0.60)
se <- c(0.18, 0.12, 0.24, 0.10, 0.28, 0.15, 0.20, 0.11, 0.22, 0.16)
meta_data <- data.frame(study = study, g = g, se = se)
meta_data
#>       study     g   se
#> 1   Study 1  0.55 0.18
#> 2   Study 2  0.10 0.12
#> 3   Study 3  0.70 0.24
#> 4   Study 4  0.20 0.10
#> 5   Study 5  0.80 0.28
#> 6   Study 6  0.15 0.15
#> 7   Study 7 -0.05 0.20
#> 8   Study 8  0.50 0.11
#> 9   Study 9  0.00 0.22
#> 10 Study 10  0.60 0.16
```

Study 5 reports the largest effect, g = 0.80, but it also has the largest standard error of the ten, 0.28, so its estimate is the least precise. Study 7 sits at g = -0.05, just barely on the side of more burnout after training, with a standard error of 0.20. Nothing has been pooled yet: each g is exactly what that one trial reported.

=== step === concept
## The fixed-effect assumption and its weighted mean

The **fixed-effect model** is the simplest way to combine ten separate estimates into one. It assumes that all ten studies estimate the exact same true effect, and that their reported g's differ only because of sampling noise, the ordinary variation that comes from testing a different batch of nurses each time.

Under that assumption, a more precise study should count for more in the final number than a less precise one. The usual way to do that is **inverse-variance weighting**: you give each study a weight equal to 1 divided by its variance, se squared. A small standard error means a small variance, which means a large weight.

Compute each study's weight this way, then combine all ten into one pooled estimate.

```r
# Compute the fixed-effect pooled estimate as an inverse-variance weighted mean
w_fe <- 1 / se^2
g_fe <- sum(w_fe * g) / sum(w_fe)
se_fe <- sqrt(1 / sum(w_fe))
ci_fe <- g_fe + c(-1, 1) * 1.96 * se_fe

round(c(g_fe = g_fe, se_fe = se_fe, lo = ci_fe[1], hi = ci_fe[2]), 2)
#>  g_fe se_fe    lo    hi 
#>  0.31  0.05  0.22  0.40 
```

The pooled fixed-effect estimate, g_fe, comes out to 0.31. It is sum(w times g) over sum(w): you multiply each study's g by its weight, add up the results, and divide by the total weight. So g_fe is a weighted average, with precision deciding the weights.

Its standard error, se_fe, works out to 0.05, far smaller than any single study's standard error, because ten studies together always give more precision than any one study alone. That gives a 95% confidence interval of 0.22 to 0.40.

=== step === concept
## Why one true effect does not always hold
::prose-only naming a concrete reason the fixed-effect assumption can fail here

But the fixed-effect assumption asks for a lot: Study 1, Study 5 and the other eight studies all need to have exactly the same true effect behind them.

Study 1 ran its four-week program in a large teaching hospital. Study 5 ran the identical four-week program in a small rural clinic, on a different population of nurses. Those nurses may have started out with a different workload, different support, and a different baseline rate of burnout.

Suppose the true effect of the mindfulness program depends on the setting it is tested in, a large teaching hospital against a small rural clinic. Then Study 1 and Study 5 are not two noisy measurements of one shared number. Study 1 measures one true effect and Study 5 measures another, so the ten studies are not all estimating the same thing.

=== step === concept
## Tau-squared and the random-effects pooled estimate

The random-effects model starts from the opposite assumption. Instead of one shared true effect, it lets the true effect vary from study to study, and it estimates how much the true effect varies as a single number, called **tau-squared**.

The usual way to estimate tau-squared is the DerSimonian-Laird method. It starts from Q, a number that measures how far the ten g's spread out around the fixed-effect pooled estimate, with each study weighted by its fixed-effect weight. If the ten studies did share one true effect, Q would land close to df, the number of studies minus 1, which is 9 here.

If Q comes out bigger than df, the extra spread beyond ordinary sampling noise signals that one shared true effect is not the whole story. The DerSimonian-Laird formula turns that excess into tau-squared: Q minus df, divided by C, a scaling constant built from the fixed-effect weights. The result is floored at 0, so tau-squared is never negative.

Compute Q, then tau-squared, and then use tau-squared to recombine the ten studies.

```r
# Estimate the between-study variance with DerSimonian-Laird, and recompute the pooled estimate
Q <- sum(w_fe * (g - g_fe)^2)
df <- length(g) - 1
C <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)
tau2 <- max(0, (Q - df) / C)

round(c(Q = Q, df = df, tau2 = tau2), 2)
#>     Q    df  tau2 
#> 24.38  9.00  0.04 
```

Q comes out to 24.38, well above df = 9, so the ten studies spread out more than sampling noise alone would explain. The DerSimonian-Laird formula turns that excess into tau-squared = 0.04, a between-study variance that is small but not zero.

In the random-effects model, tau-squared goes straight into every study's weight. Instead of 1 over se squared, the weight becomes 1 divided by the sum of se squared and tau-squared.

Adding the same tau-squared to every study's denominator shrinks the biggest weights more than the smallest ones. A large weight starts from a small denominator, and adding a fixed amount changes a small denominator proportionally more than a large one.

Run the same weighted-average arithmetic with these new weights to get the random-effects estimate.

```r
# Pool the ten studies again with the random-effects weights, and recompute the interval
w_re <- 1 / (se^2 + tau2)
g_re <- sum(w_re * g) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))
ci_re <- g_re + c(-1, 1) * 1.96 * se_re

round(c(g_re = g_re, se_re = se_re, lo = ci_re[1], hi = ci_re[2]), 2)
#>  g_re se_re    lo    hi 
#>  0.33  0.08  0.17  0.49 
```

g_re comes out to 0.33, barely different from the fixed-effect 0.31. But se_re is 0.08, nearly twice the fixed-effect se of 0.05, and the 95% confidence interval has widened: it now runs from 0.17 to 0.49, instead of 0.22 to 0.40.

Here are the same ten studies again, this time with the random-effects diamond in place of the fixed-effect one.

![The same ten studies' effect sizes and intervals, with the pooled random-effects estimate shown as a wider diamond below them.](screenshots/Fixed-or-Random-Effects-Meta-Analysis-random-effects-forest.png)

Each study's line sits exactly where it was in the first forest plot. Only the diamond has changed: it has barely moved sideways but is noticeably wider, because it was built from weights that no longer lean so hard on any one study.

=== step === widget
## Fixed-effect weights, study by study

The chart shows how much each study counted toward the fixed-effect pooled estimate, 0.31, as a share of the total weight. To get a study's share, divide its fixed-effect weight, 1 over se squared, by the sum of all ten weights and multiply by 100.

::widget chart-plotter {"data": [{"x": "Study 1", "y": 7.0}, {"x": "Study 2", "y": 15.7}, {"x": "Study 3", "y": 3.9}, {"x": "Study 4", "y": 22.6}, {"x": "Study 5", "y": 2.9}, {"x": "Study 6", "y": 10.0}, {"x": "Study 7", "y": 5.7}, {"x": "Study 8", "y": 18.7}, {"x": "Study 9", "y": 4.7}, {"x": "Study 10", "y": 8.8}], "geoms": ["bar", "point"], "x": "study", "y": "weight, as a percent of the total"}

Study 4 alone carries 22.6% of the total weight, more than any other study, because its standard error, 0.10, is the smallest of the ten. Study 5 carries only 2.9%, the smallest share, because its standard error, 0.28, is the largest. The fixed-effect model follows its assumption: it leans hardest on the most precise study and all but ignores the least precise one.

=== step === widget
## The same weights, spread evenly by random effects

Now look at the ten weights again, this time with tau-squared added to every denominator.

::widget chart-plotter {"data": [{"x": "Study 1", "y": 9.5}, {"x": "Study 2", "y": 12.6}, {"x": "Study 3", "y": 7.1}, {"x": "Study 4", "y": 13.7}, {"x": "Study 5", "y": 5.8}, {"x": "Study 6", "y": 11.0}, {"x": "Study 7", "y": 8.6}, {"x": "Study 8", "y": 13.2}, {"x": "Study 9", "y": 7.8}, {"x": "Study 10", "y": 10.5}], "geoms": ["bar", "point"], "x": "study", "y": "weight, as a percent of the total"}

Study 4's share falls from 22.6% to 13.7%. Study 5's share rises from 2.9% to 5.8%. All ten studies are still in the pool, and none was dropped.

Adding the same tau-squared, 0.04, to every denominator shrinks the biggest weights proportionally more than the smallest ones, so the heaviest bar came down and the lightest bar went up. The pooled estimate barely moved, from 0.31 to 0.33, but its interval widened by a lot: 0.22 to 0.40 is a width of 0.18, and 0.17 to 0.49 is a width of 0.32, about 1.8 times as wide.

The estimate barely moved because it is still built from the same ten g's, and counting the studies more equally does not have to shift their weighted average much. The interval widened because it reflects the uncertainty left about whether one shared number even exists, once you account for between-study variation. That uncertainty costs precision.

The random-effects weights above are far more even than the fixed-effect weights, yet the pooled estimate barely moved, from 0.31 to 0.33. What does that comparison show?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Random effects dropped the largest, most imprecise studies from the pool, since their estimates no longer deserve full weight. ::no
- Tau-squared was added to every study's own variance, which shrank the biggest weights the most and left every study's share more even: none of the ten studies were dropped. ::ok Right. Study 4 and Study 5 are both still fully in the pool. Tau-squared changed how much each study counts, not whether it counts.
- Random effects always widens the pooled interval by a large amount, no matter how closely the studies actually agree. ::no
- The weights evened out because tau-squared corrects a mistake in how the fixed-effect standard errors were originally computed. ::no The fixed-effect standard errors were never wrong: each study still has exactly the same se. The change is that random effects adds the same tau-squared, 0.04, to every study's variance before taking the weight. A fixed addition shrinks a small denominator proportionally more than a large one, so the heaviest weight fell the most and the lightest rose the most. No study was dropped from the pool.

=== step === concept
## Choosing a model, and saying so in the report
::prose-only stating the rule for choosing between the two models

You now have two pooled estimates, so which one should your report use?

Use the fixed-effect model only when you have a specific, concrete reason to believe every study estimates the exact same true effect. The typical reason is that the studies are exact replications of one fixed protocol, run under conditions deliberately kept the same. That is a strong claim, and it needs a strong reason behind it, not just convenience.

These ten mindfulness trials give you no such reason. They differ in hospital setting and in which nurses took part, exactly the kind of difference that can make the true effect vary from study to study.

So the random-effects model is the standard choice here. It is also the standard choice for most real sets of studies gathered from the published literature, because studies collected that way almost always differ in some way that could move the true effect.

State the model in the report, next to the pooled estimate and its interval. The choice is not just an internal detail, because the width of the interval depends on it.

=== step === tryit
## Your turn: pool five more mindfulness trials

Five more trials of the same kind of mindfulness program report their g's and standard errors. Pool them both ways.

The code below loads the five studies' numbers, along with a between-study variance already estimated for you by the same DerSimonian-Laird formula.

```r
# The next five mindfulness trials' summary numbers
g2 <- c(0.25, 0.45, 0.10, 0.35, 0.60)
se2 <- c(0.14, 0.20, 0.10, 0.17, 0.26)
tau2_fixed <- 0.05

# Compute the fixed-effect weights and pooled mean, the same way w_fe and g_fe were built
# w2_fe <- 1 / se2^2
# g2_fe <- sum(w2_fe * g2) / sum(w2_fe)

# Compute the random-effects weights and pooled mean, using tau2_fixed above
# w2_re <- 1 / (se2^2 + tau2_fixed)
# g2_re <- sum(w2_re * g2) / sum(w2_re)

# Print both pooled means, rounded to 2 decimals
# round(c(fixed_effect = g2_fe, random_effects = g2_re), 2)
# Press Check when you have it.
```
::check {"regex": "(?=[\\s\\S]*0\\.24(?![0-9]))(?=[\\s\\S]*0\\.31(?![0-9]))[\\s\\S]*", "gate": true, "difficulty": "beginner", "ok": "Right: the fixed-effect pooled estimate is 0.24, and the random-effects pooled estimate, using tau-squared = 0.05, is 0.31. The two formulas you used on the ten studies work the same way on a new set.", "no": "Reuse the same two formulas from the ten-study set: w2_fe <- 1 / se2^2, then g2_fe <- sum(w2_fe * g2) / sum(w2_fe) for the fixed-effect mean, then w2_re <- 1 / (se2^2 + tau2_fixed), then g2_re <- sum(w2_re * g2) / sum(w2_re) for the random-effects mean."}
::solution
```r
# Pool the five new studies both ways
w2_fe <- 1 / se2^2
g2_fe <- sum(w2_fe * g2) / sum(w2_fe)

w2_re <- 1 / (se2^2 + tau2_fixed)
g2_re <- sum(w2_re * g2) / sum(w2_re)

round(c(fixed_effect = g2_fe, random_effects = g2_re), 2)
#>   fixed_effect random_effects 
#>           0.24           0.31 
```

The fixed-effect mean, 0.24, is pulled down toward 0.10, the lowest g in the set. The study with that g also has the smallest standard error of the five, 0.10, so it gets the heaviest weight. The random-effects mean, 0.31, sits closer to a plain unweighted average of the five g's, because tau-squared stops that one precise study from dominating so much.

=== step === quiz
## Judging a new set of studies

Now apply the rule for choosing a model to a new case. Ten new clinical trials all ran the exact same mindfulness protocol on the exact same hospital population, and differ only in the month each trial happened to collect its data.

Which model does this new set of ten studies call for, and why?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Random effects, because it is the safer, more cautious default no matter how similar the ten studies actually are. ::no
- Fixed effect, because it is the simpler calculation of the two, and the simpler model is always the better choice. ::no
- Fixed effect, because the identical protocol and the identical population give a specific, concrete reason to believe all ten trials are estimating the exact same true effect, the one condition the fixed-effect assumption actually needs. ::ok Right. This is exactly the case the fixed-effect model was built for: a real, stated reason to believe one shared true effect exists, not just convenience.
- Random effects, because any set of ten or fewer studies is too small for the fixed-effect assumption to ever hold. ::no The number of studies does not decide this. You need a specific, concrete reason to believe the studies share one true effect, and here you have one: the identical protocol and the identical population. That is the condition the fixed-effect model needs, whether you have ten studies or three.

=== step === concept
## References

- Borenstein, M., Hedges, L.V., Higgins, J.P.T. and Rothstein, H.R. (2009). "Introduction to Meta-Analysis." Wiley. The standard reference for both pooled estimates, fixed-effect and random-effects. [Link](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470743386)
- DerSimonian, R. and Laird, N. (1986). "Meta-analysis in clinical trials." Controlled Clinical Trials, 7(3), 177-188. The original source of the tau-squared formula used in the random-effects model.
- Hedges, L.V. and Olkin, I. (1985). "Statistical Methods for Meta-Analysis." Academic Press. The source of the inverse-variance weighting behind the fixed-effect pooled estimate. [Link](https://shop.elsevier.com/books/statistical-methods-for-meta-analysis/hedges/978-0-12-336380-0)
- Higgins, J.P.T. and Thompson, S.G. (2002). "Quantifying heterogeneity in a meta-analysis." Statistics in Medicine, 21(11), 1539-1558. A further look at Q and the between-study variance you computed by hand.
- Cochrane Handbook for Systematic Reviews of Interventions, Chapter 10: "Analysing data and undertaking meta-analyses." The chapter on the fixed-effect and random-effects pooling you worked through by hand. [Link](https://training.cochrane.org/handbook/current/chapter-10)

=== step === complete
## Pooling ten studies, two ways

You pooled ten studies two ways. The fixed-effect model, assuming all ten share one true effect, gives g = 0.31, with a 95% interval of 0.22 to 0.40. The random-effects model, allowing the true effect to vary and estimating that variation as tau-squared = 0.04, gives g = 0.33, with a 95% interval of 0.17 to 0.49.

Both numbers come from the same ten studies and the same two lines of weighted-average arithmetic. Only one assumption changes between them: whether one true effect stands behind every study, or whether each study is allowed its own. That assumption, not a different dataset or a different formula, is what moves a 95% interval from a width of 0.18 to a width of 0.32.

Next comes a closer look at Q and tau-squared: how much they say about why these studies differ, and how much they do not.
