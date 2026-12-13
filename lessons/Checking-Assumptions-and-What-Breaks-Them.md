---
title: "Choosing Statistical Tests Lesson 2: Checking assumptions and what breaks them"
catalog_blurb: "Which assumptions actually damage your interval, and which barely matter at all."
description: "A tutoring study, simulated 2,000 times per severity, shows unequal variance and dependent students wreck an interval while normal errors barely touch it."
keywords: "hypothesis test assumptions, normality assumption, equal variance, heteroskedasticity, independence assumption, intraclass correlation, design effect, Shapiro-Wilk test, residual plot, confidence interval coverage, R"
post_type: "LESSON"
curriculum_id: "4.40.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "2"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_next: "Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis.html"
course_prev: "Choosing-the-Right-Test.html"
---

=== step === cover
## Checking assumptions and what breaks them

Today let's understand why a statistical test's assumptions are not all equally risky to break.

A school district wants to know if more tutoring helps. It picks 12 classrooms of 5 students each, 60 students in total, and gives each classroom a different number of weekly tutoring hours, from 0 up to 10. At the end of term it records every student's gain on a final exam, then fits a regression line through the 60 points: tutoring hours on one axis, exam gain on the other.

That line has a slope, and the slope comes with a standard error and a 95% confidence interval. The test behind that interval uses the same t machinery as an ordinary t-test, and it rests on three assumptions: the errors around the line are normally distributed, they spread out by the same amount regardless of tutoring hours, and every student's result is independent of every other student's.

::widget process-flow {"steps":[{"title":"Normal errors","sub":"the mildest of the three"},{"title":"Equal error variance","sub":"coverage slips while the fit looks fine"},{"title":"Independent observations","sub":"the one that does the most damage"}]}

Those three assumptions are not equally dangerous to break, as the labels above hint: one barely registers, one does real damage, and one sits in between.

=== step === concept
## The classroom tutoring study, and the test riding on it

Let's build that tutoring study in R, so you can see where the numbers come from.

Twelve classrooms of five students each get a different number of weekly tutoring hours: classroom 1 gets 0 hours, classroom 12 gets 10 hours, and the ten classrooms in between get hours spread evenly across that range. Every student's exam gain is the classroom's tutoring hours times a fixed effect, plus ordinary random noise.

Press Run.

```r
# Build the tutoring study: 12 classrooms of 5 students, hours 0 to 10 by classroom
set.seed(42)
classroom <- rep(1:12, each = 5)
hours     <- rep(seq(0, 10, length.out = 12), each = 5)
examGain  <- round(2 + 1.8 * hours + rnorm(60, mean = 0, sd = 4), 2)
study     <- data.frame(classroom, hours, examGain)

fit <- lm(examGain ~ hours, data = study)
round(summary(fit)$coefficients["hours", ], 3)
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>      1.603      0.189      8.467      0.000 

round(confint(fit)["hours", ], 3)
#>  2.5 % 97.5 % 
#>  1.224  1.981 

round(summary(fit)$r.squared, 3)
#> [1] 0.553
```

Read the first line. Every extra hour of tutoring raises exam gain by about 1.6 points, with a standard error of 0.19. The t value is 8.47 and the p-value is far below the usual 0.05 cutoff, small enough to round to 0.000 at three decimals.

The second line is the 95% confidence interval for that slope: 1.22 to 1.98. Keep your eye on that interval and the test behind it. Do they still mean what they claim once you break the assumptions under them? The third line, an R-squared of 0.553, says the fitted line explains about 55% of the variation in exam gain. Hold onto that number, because you will watch R-squared stay almost this calm even while the interval falls apart.

Every one of those three numbers, the slope's standard error, the confidence interval, and R-squared, is computed assuming the errors around the line are normally distributed, equally spread out, and independent of each other.

=== step === concept
## Coverage: the number this lesson watches
::prose-only defines coverage and contrasts it with R-squared before any dial is dragged; the dial widgets that measure both arrive in the next three steps

Before you drag any dial, pin down what the "95%" in that confidence interval promises.

Imagine running the same 60-student study thousands of times: the same 12 classrooms, the same tutoring hours assigned to each, but a fresh batch of students and a fresh draw of random noise every time. Each run gives a slope and a 95% interval around that slope. Coverage is the share of those thousands of intervals that contain the true slope, the one built into the simulation. When every assumption holds, coverage should land close to 95%, which is what "95% confidence" means.

R-squared measures something different: how well the fitted line matches the data in front of it. A violated assumption can break coverage without touching R-squared, because a confidence interval and a fitted line are two separate readings of the same data.

You will measure both on three dials, one for each assumption. Each dial runs 2,000 of these simulated studies at every setting and plots coverage and R-squared side by side as you move from no violation to a severe one.

=== step === widget
## Dragging non-normality: the mildest violation

Start with the assumption that is easiest to picture: the errors scattered around the regression line are shaped like a bell curve.

The dial below takes the tutoring study's 60 students, reruns the study 2,000 times at every setting, and lets you skew the noise. At the left, the noise is normal and nothing is broken. Drag the dial all the way to the right and the noise becomes heavily skewed, with a skewness of 4.18, where a normal distribution has 0.

::widget assumption-dial {"assumption":"normality","n":60,"levels":11,"seed":17}

Watch the two numbers on the plot, not just the dial. With no skew, coverage sits at about 95.1%, where 95% confidence says it should. Drag to the most severe skew and coverage barely moves, down to about 95.0%, while R-squared creeps up a little, from about 0.504 to 0.549.

Why does the interval hold up? A slope estimate is an average taken over many rows of data, and the Central Limit Theorem says an average gets close to normal as the sample grows, almost regardless of what each row's error looks like. So the interval survives errors that look nothing like a bell, which makes non-normal errors the mildest of the three violations.

=== step === widget
## Dragging unequal variance: the interval slips while the fit stays calm

The second assumption is that the errors around the line keep the same spread no matter how many tutoring hours a classroom gets. Break that assumption, and the spread grows or shrinks across the range of hours. Statisticians call this pattern heteroskedasticity, literally "different spread."

::widget assumption-dial {"assumption":"heteroskedasticity","n":60,"levels":11,"seed":17}

At the dial's baseline the spread is constant and coverage sits at about 94.7%, close to the promised 95%. Drag to the middle, where the widest spread is about 9 times the narrowest, and coverage falls to 88.6%. Push the dial to the far end, an 81-fold spread, and coverage drops further, to 70.9%. Through all of that, R-squared barely moves: about 0.506 at the baseline, 0.513 in the middle, 0.546 at the far end.

Why does coverage fall while R-squared holds steady? The ordinary standard error formula assumes one constant spread for every row. Once the real spread varies, that formula understates how uncertain the slope estimate is, and the interval built from it comes out too narrow. The fit is not wrong: the line still sits through the middle of the data, which is why R-squared does not notice. To repair the interval, you keep the model and change the standard error, usually to Welch's correction or a heteroskedasticity-robust standard error, both built to handle spread that is not constant.

=== step === widget
## Dragging dependence: the worst of the three

The third assumption is independence: once you account for tutoring hours, one student's result tells you nothing extra about another's. The tutoring study makes that assumption shaky by construction. Students inside the same classroom share a teacher, a room, and a dozen other things a simple regression never measures, so two students in classroom 7 are likely to be more alike than two students picked from different classrooms.

The dial below is built around that structure: 60 students split into 12 clusters of 5, the same shape as the tutoring study's classrooms. The dial moves a number called the intraclass correlation, written ICC, which measures how much students inside one cluster resemble each other compared to students in different clusters. An ICC of 0 means classroom membership tells you nothing extra; an ICC of 1 would mean every student in a classroom gives the identical result.

::widget assumption-dial {"assumption":"independence","n":60,"levels":11,"seed":17}

At the baseline, ICC is 0 and coverage sits at about 95.2%, as it should. Drag the dial to its middle, ICC = 0.3, a realistic value for classrooms, and coverage falls to 79.0%. Push the dial to ICC = 0.6 and coverage falls further still, to 68.6%, the worst damage any of the three violations did. R-squared barely flinches again: about 0.504, 0.511, and 0.526 at the same three settings.

The design effect puts a number on that damage. It is the factor by which clustering inflates the variance of the slope estimate beyond what 60 independent students would give. You compute it as `1 + (m - 1) * rho`, where m is the cluster size (5 students per classroom here) and rho is the intraclass correlation. At ICC 0.3, the design effect is 1 + 4 * 0.3 = 2.2. At ICC 0.6, it is 1 + 4 * 0.6 = 3.4. Divide the real sample size by the design effect and you get the effective sample size, the number of independent students' worth of information the data carries. At ICC 0.3, that is 60 / 2.2, about 27 students. At ICC 0.6, it is 60 / 3.4, about 17.6.

Of the three violations, dependence is the one an ordinary robust standard error does not repair. A robust standard error corrects for unequal spread, but it still assumes every row is a fresh, independent piece of information. Clustering breaks that assumption, so you need a standard error that knows which rows belong to the same classroom, not just one that tolerates unequal spread.

=== step === concept
## Why a preliminary normality test is unreliable

Normality is the mildest of the three assumptions to break, yet it is the one most people test for before picking a method. A common habit is to run a normality test, usually the Shapiro-Wilk test, before choosing between a t-test and a test that does not assume normal errors. If the normality test comes back significant, you pick the test that does not assume normal errors. If not, you use the t-test. The habit sounds sensible, but it is not reliable, and a simulation shows why.

The Shapiro-Wilk test checks one sample of data and returns a p-value for the null hypothesis that the data came from a normal distribution. A small p-value, conventionally below 0.05, counts as a flag.

Let's test the test by simulation, 4,000 times at each of two sample sizes. You will use the same severe skew as the normality dial, and a milder one.

```r
# Shapiro-Wilk power and one-sample t coverage, by simulation, against the same
# skew as the normality dial: severe (skewness 4.18) at n = 10, mild (0.78) at n = 200
set.seed(11)
sims <- 4000

skewLN <- function(sg) { w <- exp(sg^2); (w + 2) * sqrt(w - 1) }
sg_severe <- 0.85                                   # skewness 4.18, same as the normality dial's worst case
sg_mild   <- uniroot(function(sg) skewLN(sg) - 0.78, c(0.01, 0.85))$root

draw_skew <- function(n, sg) {
  mu  <- exp(sg^2 / 2)
  sdl <- sqrt((exp(sg^2) - 1) * exp(sg^2))
  (exp(sg * rnorm(n)) - mu) / sdl                   # standardised lognormal, mean 0, sd 1
}

n1 <- 10
flagged <- logical(sims)
covered <- logical(sims)
for (i in seq_len(sims)) {
  x <- draw_skew(n1, sg_severe)
  flagged[i] <- shapiro.test(x)$p.value < 0.05
  ci <- t.test(x)$conf.int
  covered[i] <- ci[1] < 0 && 0 < ci[2]
}
round(c(shapiro_power = mean(flagged), t_coverage = mean(covered)), 3)
#> shapiro_power    t_coverage 
#>         0.503         0.872 

n2 <- 200
flagged2 <- logical(sims)
for (i in seq_len(sims)) {
  x <- draw_skew(n2, sg_mild)
  flagged2[i] <- shapiro.test(x)$p.value < 0.05
}
round(c(shapiro_flag_rate = mean(flagged2)), 3)
#> shapiro_flag_rate 
#>             0.966 
```

Read the first result. With a small sample of n = 10 and the same severe skew as the normality dial, the Shapiro-Wilk test catches that skew only 50.3% of the time: `shapiro_power` is 0.503, no better than a coin flip. At that same small sample, the damage to a one-sample t-test is real: its coverage drops to 87.2%, because 10 rows is not enough for the Central Limit Theorem to rescue the average yet.

Now read the second result. With a large sample of n = 200, the Shapiro-Wilk test flags a far milder skew of just 0.78 in 96.6% of the runs, even though a skew that mild would barely touch a t-test's coverage.

Put those two results together and the pretest fails in both directions. It misses real trouble when the sample is small, which is when a t-test's coverage is in danger. And it raises a flag on harmless skew once the sample is large, because with enough rows the test can detect a skew too small to matter. So you cannot act on a single pass or fail from a preliminary test.

=== step === widget
## Reading trouble straight off a residual plot

If a pass or fail test is not reliable, what should you look at instead? Look at a plot, not a single number. A residuals-vs-fitted plot puts each fitted value from the model on the x axis and the matching residual, the gap between the actual and fitted value, on the y axis.

The widget below switches between three fits of built-in data. The data does not come from the tutoring study, so treat the three fits as fresh, small examples rather than a continuation of the classrooms.

::widget residual-plot {"start":"healthy"}

A healthy fit shows residuals scattered in a flat, even band around zero, with no pattern as the fitted value changes. A flat band like that is how the three assumptions look when they hold.

Switch to the funnel view. The spread of the residuals grows as the fitted value increases, which is the visual signature of unequal variance. The model is far less certain about its big predictions than its small ones, and you can see that directly.

Switch to the curved view. Here the residuals bend into a clear U shape instead of scattering flat. That shape points to a different problem from the three you tested on the dials: the straight line is the wrong shape and misses some curve in the real relationship.

Read this plot once after fitting any model, and use it in place of a pass or fail pretest. The plot shows you the shape of the trouble, while a single number can miss that trouble in either direction.

=== step === quiz
## Quick check: which violation actually matters

Suppose an analyst introduces one of the three violations into a regression, checks R-squared, sees that it barely moved, and concludes the confidence interval is still fine. What is wrong with that conclusion?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Non-normal errors are usually the assumption most likely to be behind what the analyst saw. ::no Non-normality was the mildest of the three violations: coverage barely moved even at a skewness of 4.18. Unequal variance and dependence did far more damage, while R-squared stayed just as calm.
- A Shapiro-Wilk test run earlier in the analysis would have caught this. ::no A Shapiro-Wilk test checks only for non-normality, and even there it is unreliable: it is weak at small samples, and at large samples it tends to flag skew too mild to matter. It says nothing about equal variance or independence.
- A steady R-squared says nothing about whether the interval still covers the true value. ::ok Right. Across all three violations, R-squared barely moved while coverage swung from about 95% down to under 70% in the worst case. Fit and coverage are two separate readings of the same data.
- Equal variance is the one assumption that never touches a confidence interval. ::no Not quite. Across all three violations, R-squared barely moved while coverage swung from 95% down to below 70% in the worst case. A model's fit and a confidence interval's coverage are two separate things, and a steady fit alone tells you nothing about whether the interval still covers.

=== step === tryit
## Your turn: the real cost of 60 dependent rows

The independence dial at its worst setting, ICC = 0.6, did more damage than any other violation. Now compute the price of that clustering yourself.

```r
# The tutoring study's numbers at the independence dial's worst severity
m   <- 5     # students per classroom
rho <- 0.6   # intraclass correlation, the dial's worst severity
n   <- 60    # students in the tutoring study

# Compute the design effect, 1 + (m - 1) * rho, call it design_effect.
# Then divide n by it to get the effective sample size, call it effective_n.
# Two lines. Press Check when you have them.
```
::check {"regex": "design_effect\\s*(?:<-|=)\\s*1\\s*[+]\\s*[(]m\\s*-\\s*1[)]\\s*[*]\\s*rho[\\s\\S]*effective_n\\s*(?:<-|=)\\s*n\\s*/\\s*design_effect", "gate": true, "difficulty": "intermediate", "ok": "Right. The design effect is 1 + 4 * 0.6 = 3.4, and 60 / 3.4 is about 17.6. At this severity, the 60 clustered students carry only as much information as about 17.6 independent students.", "no": "The design effect is 1 + (m - 1) * rho, the factor by which clustering inflates the variance. Divide n by the design effect to get the effective sample size. At m = 5 and rho = 0.6 the design effect is 1 + 4 * 0.6 = 3.4, so the data carries as much real information as about 60 / 3.4 = 17.6 students."}
::solution
```r
# Complete the two lines: the design effect, then the effective sample size
design_effect <- 1 + (m - 1) * rho
effective_n <- n / design_effect
round(c(design_effect = design_effect, effective_n = effective_n), 1)
#> design_effect   effective_n 
#>           3.4          17.6 
```

Once you account for classroom clustering, this study carries a real sample size of 17.6, not the 60 that the raw row count suggests. The 60 students were never 60 independent pieces of information, because students who share a classroom share more than tutoring hours alone.

=== step === concept
## References

- [shapiro.test() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/shapiro.test.html) - R Core Team. Implements the test from Shapiro, S.S. and Wilk, M.B. (1965), "An analysis of variance test for normality (complete samples)," Biometrika 52(3/4), 591-611, the test you put through the simulation.
- [t.test() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html) - R Core Team. Its unequal-variance default is Welch's correction, from Welch, B.L. (1947), "The generalization of 'Student's' problem when several different population variances are involved," Biometrika 34(1/2), 28-35, a repair for unequal variance.
- [lm() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html) - R Core Team. The function behind the tutoring study's slope.
- [confint() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/confint.html) - R Core Team. The function behind the tutoring study's interval.
- Kish, L. (1965). Survey Sampling. John Wiley & Sons. The source of the design effect computed for clustered data.

=== step === complete
## One rule, three different outcomes

You tested three assumptions by simulation on the same 60-student study and got three different answers.

- Non-normal errors: mild. Even a skewness of 4.18 barely touched the confidence interval's coverage, because an average of many rows is close to normal almost regardless of the shape of each row.
- Unequal variance: moderate. Coverage fell as the spread grew, down to 70.9% at its worst, while the fit stayed calm. A heteroskedasticity-robust standard error repairs the interval.
- Dependent observations: the worst of the three. Coverage fell to 68.6% at the dial's worst setting. To fix the interval, you need a standard error that knows which rows belong together, and an ordinary robust standard error does not.

One habit ties these results together: once a model is fit, read a residuals-vs-fitted plot instead of leaning on a single preliminary test that is unreliable in both directions. Next, you will learn what to do when the outcome cannot carry a mean-based test, and ranks are the better tool.
