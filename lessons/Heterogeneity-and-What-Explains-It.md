---
title: "Meta-Analysis and Defensible Reporting Lesson 3: Heterogeneity (I-Squared) and Meta-Regression"
catalog_blurb: "Quantify how much ten studies truly disagree, and what explains the gap."
description: "Turn ten disagreeing mindfulness trials into Q, tau-squared and I-squared computed by hand, then run a meta-regression to see how much one covariate explains."
keywords: "heterogeneity, Q statistic, tau-squared, I-squared, DerSimonian-Laird, meta-regression, ecological fallacy, between-study variance, forest plot, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "3"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Reading-a-Forest-Plot-and-a-Funnel-Plot.html"
course_prev: "Fixed-or-Random-Effects-Meta-Analysis.html"
---

=== step === cover
## Heterogeneity (I-Squared) and Meta-Regression

Today let's put an exact number on how much ten separate studies disagree with each other, and then ask what explains part of that disagreement.

Ten independent randomized controlled trials each tested whether a four-week mindfulness training program lowers burnout in hospital nurses. Each trial reports its result as Hedges' g, a standardized mean difference. A positive g means the nurses who took the training burned out less than the nurses who did not.

The plot below pools all ten trials into one estimate that lets each trial's true effect differ from the others.

![Ten studies' effect sizes and intervals, with the pooled random-effects estimate shown as a diamond below them.](screenshots/Heterogeneity-and-What-Explains-It-cover-forest.png)

The diamond at the bottom is the pooled estimate: g = 0.33, with a 95% interval of 0.17 to 0.49. That interval is narrower than the interval of any single trial above it. But look at how far each trial's line sits from the diamond, and from the other lines. Study 5 reports g = 0.80, the biggest effect of the ten, while Study 7 reports g = -0.05, on the wrong side of zero.

This spread between the trials, wider than sampling noise alone would produce, is called heterogeneity.

=== step === concept
## Q and tau-squared: from a weighted spread to a between-study variance

Heterogeneity needs a number, not just an impression from a picture. You start with a statistic called Q, which measures every trial's distance from one fixed reference point. By convention, that reference point is the simpler fixed-effect pooled mean. It is not the random-effects estimate you saw as the diamond, even though a report would lead with the random-effects number.

To build the fixed-effect mean, you use inverse-variance weighting. Give each trial a weight equal to 1 divided by its variance, which is se squared. A trial that measured its effect more precisely then counts for more than one that measured it poorly.

First, lay the ten trials out as a table.

```r
# Lay out the ten trials' effect sizes and standard errors as a table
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

Now weight all ten trials that way, combine them into the fixed-effect pooled estimate, and compute Q, the weighted spread around that estimate.

```r
# Compute the fixed-effect pooled estimate, then Q, the weighted spread around it
w_fe <- 1 / se^2
g_fe <- sum(w_fe * g) / sum(w_fe)
df <- length(g) - 1
Q <- sum(w_fe * (g - g_fe)^2)

round(c(g_fe = g_fe, df = df, Q = Q), 2)
#>  g_fe    df     Q 
#>  0.31  9.00 24.38 
```

g_fe, the fixed-effect pooled estimate, comes out to 0.31. Q comes out to 24.38, on df = 9 degrees of freedom, one less than the number of trials. If all ten trials shared one true effect, Q would land close to df, because the only thing spreading the trials apart would be the ordinary sampling noise every trial carries. Our Q of 24.38 sits far above 9, so the ten trials spread out more than sampling noise alone explains.

The DerSimonian-Laird formula turns the excess of Q over df into tau-squared. You take Q minus df and divide by C, a scaling constant built from the fixed-effect weights. Then you floor the result at 0, so tau-squared can never come out negative.

```r
# Turn the excess in Q into tau-squared, the between-study variance
C <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)
tau2 <- max(0, (Q - df) / C)

round(c(C = C, tau2 = tau2), 2)
#>      C   tau2 
#> 379.78   0.04 
```

Tau-squared comes out to 0.04. This is the between-study variance behind the excess of Q over df. It is an absolute amount, measured in units of g squared.

=== step === concept
## I-squared: the proportion of the spread that is not noise

Tau-squared tells you how big the between-study variance is, in absolute units. But absolute units are awkward to compare across different sets of studies, because g squared does not mean the same thing when the underlying effects run bigger or smaller. I-squared answers a different question: what share of the ten trials' total spread is real disagreement rather than sampling noise.

The formula reuses Q and df: I-squared equals 100 times Q minus df, divided by Q.

```r
# Compute I-squared from Q and df: the share of the spread that is not noise
I2 <- 100 * (Q - df) / Q
round(I2, 1)
#> [1] 63.1
```

I-squared comes out to 63.1%. Read it as a share: 63.1% of the ten trials' total spread around the pooled estimate is real between-study difference, and the remaining 36.9% is the ordinary noise any ten trials would show even if they all shared one true effect. Like tau-squared, I-squared floors at 0% whenever Q sits at or below df, since a Q that small has nothing left over for heterogeneity to explain.

=== step === concept
## Same closeness, a bigger I-squared: a second set of studies

I-squared is a proportion, not an amount. A second set of studies shows you what follows from that. Take four hypothetical trials of the same kind of comparison. Each trial ran on a sample so large that its standard error is just 0.01, far tighter than the standard error of any of the ten mindfulness trials. Their reported g's are 0.30, 0.32, 0.34 and 0.36, so no two of them differ by more than 0.06.

```r
# Pool a second, far more precise set of four trials, and quantify their heterogeneity
g2 <- c(0.30, 0.32, 0.34, 0.36)
se2 <- c(0.01, 0.01, 0.01, 0.01)
w_fe2 <- 1 / se2^2
g_fe2 <- sum(w_fe2 * g2) / sum(w_fe2)
df2 <- length(g2) - 1
Q2 <- sum(w_fe2 * (g2 - g_fe2)^2)
C2 <- sum(w_fe2) - sum(w_fe2^2) / sum(w_fe2)
tau2_2 <- max(0, (Q2 - df2) / C2)
I2_2 <- 100 * (Q2 - df2) / Q2

round(c(g_fe2 = g_fe2, Q2 = Q2, df2 = df2), 2)
#> g_fe2    Q2   df2 
#>  0.33 20.00  3.00 
round(tau2_2, 4)
#> [1] 6e-04
round(I2_2, 1)
#> [1] 85
```

R prints tau-squared2 as 6e-04, its shorthand for 0.0006. That is tiny, well under a fiftieth of the 0.04 tau-squared from the ten mindfulness trials, so the true effects of these four trials sit almost exactly on top of each other. Yet I-squared2 comes out to 85%, bigger than the 63.1% for the ten mindfulness trials, even though these four trials disagree far less in absolute terms.

The reason is the denominator. I-squared is Q's excess over df, divided by Q itself, and Q here is small only because every se is tiny: a sampling noise this small leaves almost no room in Q for anything but heterogeneity, so even a microscopic tau-squared ends up as most of the total. Tau-squared and I-squared answer different questions, and a bigger I-squared on its own never tells you that tau-squared is bigger.

=== step === widget
## Comparing the two sets side by side

Put the two I-squared numbers side by side to see the reversal.

::widget chart-plotter {"data": [{"x": "Ten mindfulness trials", "y": 63.1}, {"x": "Four precise trials", "y": 85}], "geoms": ["bar", "point"], "x": "set of studies", "y": "I-squared (percent)"}

The ten mindfulness trials have the bigger tau-squared, 0.04 against 0.0006, but the shorter bar. The four precise trials have almost no between-study variance, but the taller bar. Neither number is wrong, because the two measure different things: tau-squared is an amount and I-squared is a share.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- A bigger I-squared always means a bigger tau-squared. ::no
- The ten mindfulness trials carry the bigger absolute between-study variance, tau-squared = 0.04 against 0.0006, but the smaller proportional share, I-squared = 63.1% against 85%. ::ok Right. Tau-squared and I-squared can move in opposite directions. Tau-squared measures an amount, while I-squared measures a share of a total, and that total is different in each set.
- The four precise trials actually disagree more with each other, in absolute terms, than the ten mindfulness trials do. ::no Not quite. The four precise trials have the tiny tau-squared, 0.0006, so their true effects sit almost exactly on top of each other. Their bigger I-squared only says that this tiny disagreement still makes up most of their total spread, because their sampling noise is even tinier.

=== step === widget
## Fitting the meta-regression line by hand

Quantifying heterogeneity is only half the job. In the other half, you ask whether something about the trials explains part of why they disagree. Here, each trial also reports one study-level fact: the total hours of training that its version of the program delivered.

Plot each trial's effect against the hours of training it delivered, and check how closely the two move together.

```r
# Plot each trial's effect size against the hours of training it delivered
hours <- c(10, 5, 14, 6, 16, 5, 4, 9, 13, 11)
plot(hours, g, pch = 19, xlab = "Hours of training delivered", ylab = "Hedges' g")
round(cor(hours, g), 2)
#> [1] 0.72
```

A correlation of 0.72 is a fairly strong positive relationship: trials that delivered more hours of training tended to report a bigger effect. A meta-regression puts an exact line through that relationship.

::widget ols-fit {"points": [{"x": 10, "y": 0.55}, {"x": 5, "y": 0.1}, {"x": 14, "y": 0.7}, {"x": 6, "y": 0.2}, {"x": 16, "y": 0.8}, {"x": 5, "y": 0.15}, {"x": 4, "y": -0.05}, {"x": 9, "y": 0.5}, {"x": 13, "y": 0}, {"x": 11, "y": 0.6}]}

In the widget, x is hours of training and y is Hedges' g, with the points in the same order as the ten trials in your table. Snap the line to least squares, and it settles on a slope near 0.053 and an intercept near -0.135. So every extra hour of training delivered goes with about 0.053 more of a standardized effect.

That line treats every trial equally, but some trials measured their effect far more precisely than others. Tau-squared, which you already computed by hand, tells you how to correct for that. You weight each trial by w_re, which is 1 divided by the sum of se squared and tau-squared.

Refit the same line with those weights.

```r
# Refit the meta-regression line, weighting each trial by precision
w_re <- 1 / (se^2 + tau2)
fit_re <- lm(g ~ hours, weights = w_re)
round(coef(fit_re), 3)
#> (Intercept)       hours 
#>      -0.125       0.053 
```

The weighted line comes out at slope 0.053 and intercept -0.125, almost the same line as before. Weighting by precision barely moved this slope, but weighting is still the correct way to fit the line. An unweighted fit would let an imprecise trial pull on the line just as hard as a precise one.

=== step === concept
## The aggregation trap, and the one-covariate limit
::prose-only naming the ecological-fallacy limit on the regression, and the limit on how many covariates ten trials can support

That slope, near 0.053 per hour, describes trials, not nurses. Across the ten trials, the ones that delivered more total hours of training tended to report a bigger average effect. The slope says nothing about whether one particular nurse, given more hours of training than colleagues, would burn out any less.

Look at how hours of training was recorded. Each trial recorded it once, as a single total for everyone that trial treated, never nurse by nurse. A relationship that holds at the level of trials does not automatically hold for the individual people inside them. Assuming it does is called the ecological fallacy: you read a group-level pattern as if it were a fact about each member of the group.

The number of trials sets a second limit. Ten trials feeding one slope already asks a lot of the data. A commonly cited rule of thumb wants about ten studies for every covariate a meta-regression carries. If you added a second covariate to these ten trials, you would stretch that limit past what the data can responsibly support, and the fitted line would start reflecting coincidence as much as any real relationship.

=== step === quiz
## Reading a meta-regression slope responsibly

The weighted meta-regression's slope came out positive, near 0.053 per hour of training delivered. Which conclusion can that slope responsibly support?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- A single nurse who personally receives more hours of training benefits more from the program than a nurse who receives fewer. ::no
- The ten trials no longer disagree with each other at all, once hours of training is taken into account. ::no Neither option holds up. The slope describes trials, not nurses. Each trial recorded hours of training once, never nurse by nurse, so the slope cannot say what happens to any one nurse who gets more training. And the ten trials still disagree by exactly as much as before: the slope explains part of why they disagree, but it does not erase the disagreement.
- Across the ten trials, the ones that delivered more total hours of training tended to report a bigger average effect; the slope says nothing about any one nurse's own response. ::ok Right. The slope is a study-level fact: it describes how the trials' average effects moved with their average dose, and no more than that.

=== step === tryit
## Your turn: quantify heterogeneity in five more mindfulness-program trials

Five more mindfulness-program trials report their g's, and this time all five share the same standard error, 0.20. Quantify their heterogeneity the same way: Q, tau-squared and I-squared.

```r
# Five more mindfulness-program trials, each with the same standard error
g3 <- c(0.10, 0.30, 0.50, 0.20, 0.40)
se3 <- c(0.20, 0.20, 0.20, 0.20, 0.20)

# Compute the fixed-effect weights and pooled mean, the same way w_fe and g_fe were built
# w_fe3 <- 1 / se3^2
# g_fe3 <- sum(w_fe3 * g3) / sum(w_fe3)

# Compute Q3 on df3 = length(g3) - 1 degrees of freedom, the same way Q was built
# df3 <- length(g3) - 1
# Q3 <- sum(w_fe3 * (g3 - g_fe3)^2)

# Compute C3, then tau-squared3 floored at 0, the same way tau2 was built
# C3 <- sum(w_fe3) - sum(w_fe3^2) / sum(w_fe3)
# tau2_3 <- max(0, (Q3 - df3) / C3)

# Compute I-squared3, floored at 0 whenever Q3 sits at or below df3
# I2_3 <- max(0, 100 * (Q3 - df3) / Q3)

# Print Q3, df3, tau2_3 and I2_3, rounded to 2 decimals
# round(c(Q3 = Q3, df3 = df3, tau2_3 = tau2_3, I2_3 = I2_3), 2)
# Press Check when you have it.
```
::check {"regex": "(?=[\\s\\S]*2\\.5(?![1-9]))(?=[\\s\\S]*0\\.0(?![1-9]))[\\s\\S]*", "gate": true, "difficulty": "beginner", "ok": "Right: Q3 comes out to 2.5 on df3 = 4 degrees of freedom. Since Q3 sits below df3, both tau-squared3 and I-squared3 floor at 0: these five trials show no detectable between-study variance beyond sampling noise.", "no": "Reuse the same four formulas from the ten-study set: w_fe3 <- 1 / se3^2, then g_fe3 <- sum(w_fe3 * g3) / sum(w_fe3), then Q3 <- sum(w_fe3 * (g3 - g_fe3)^2) on df3 <- length(g3) - 1, then tau2_3 <- max(0, (Q3 - df3) / C3) and I2_3 <- max(0, 100 * (Q3 - df3) / Q3)."}
::solution
```r
# Pool the five new trials and quantify their heterogeneity
w_fe3 <- 1 / se3^2
g_fe3 <- sum(w_fe3 * g3) / sum(w_fe3)
df3 <- length(g3) - 1
Q3 <- sum(w_fe3 * (g3 - g_fe3)^2)
C3 <- sum(w_fe3) - sum(w_fe3^2) / sum(w_fe3)
tau2_3 <- max(0, (Q3 - df3) / C3)
I2_3 <- max(0, 100 * (Q3 - df3) / Q3)

round(c(Q3 = Q3, df3 = df3, tau2_3 = tau2_3, I2_3 = I2_3), 2)
#>     Q3    df3 tau2_3   I2_3 
#>    2.5    4.0    0.0    0.0 
```

Q3 comes out to 2.5, below df3 = 4, so there is no excess left over for heterogeneity to explain. Both tau-squared3 and I-squared3 floor at exactly 0. These five trials disagree no more than sampling noise alone would produce.

=== step === concept
## References

- [Quantifying heterogeneity in a meta-analysis](https://doi.org/10.1002/sim.1186) - Higgins, J.P.T. and Thompson, S.G. (2002), Statistics in Medicine, 21(11), 1539-1558. The source of Q and I-squared, both of which you computed by hand.
- [Meta-analysis in clinical trials](https://doi.org/10.1016/0197-2456(86)90046-2) - DerSimonian, R. and Laird, N. (1986), Controlled Clinical Trials, 7(3), 177-188. The original source of the tau-squared formula you built from Q.
- [How should meta-regression analyses be undertaken and interpreted?](https://doi.org/10.1002/sim.1187) - Thompson, S.G. and Higgins, J.P.T. (2002), Statistics in Medicine, 21(11), 1559-1573. The source of the weighted meta-regression you fitted and of its ecological-fallacy limit.
- [Introduction to Meta-Analysis](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470743386) - Borenstein, M., Hedges, L.V., Higgins, J.P.T. and Rothstein, H.R. (2009), Wiley. The standard reference for both the random-effects pooled estimate you started from and the meta-regression you ended with.

=== step === complete
## Heterogeneity, quantified and partly explained

Q, 24.38 on df = 9, showed that the ten mindfulness trials disagree more than chance alone would allow. Tau-squared, 0.04, put that excess on an absolute scale, and I-squared, 63.1%, put the same excess on a proportional scale. The four precise trials showed why you need both numbers: they have a tiny tau-squared, 0.0006, alongside a bigger I-squared, 85%, because a share and an amount can move in opposite directions.

Hours of training explained part of the gap: a weighted slope near 0.053 per hour. But that slope describes trials, not nurses, and ten trials feeding one covariate is already as much as this kind of regression can responsibly carry.

Next, learn to build two plots from scratch: the forest plot that showed you all this disagreement, and the funnel plot that checks a set of studies for one more kind of distortion.
