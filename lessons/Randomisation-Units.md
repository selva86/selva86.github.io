---
title: "Experiment Design and Power Lesson 2: Randomisation Units"
catalog_blurb: "Why the same test looks significant at one unit and not at another."
description: "GreenCart's 240-row checkout test says ship at the session level and hold at the user level. See why the randomisation unit decides which answer is right."
keywords: "randomisation unit, intraclass correlation, design effect, cluster-robust standard error, user-level aggregation, effective sample size, A/B test analysis unit, clustered data, Welch t-test"
post_type: "LESSON"
curriculum_id: "3.30.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "2"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Choosing-the-Test-for-an-Experiment-Metric.html"
course_prev: "An-A-B-Test-End-to-End.html"
---

=== step === cover
## Randomisation Units

Today let's find out why the exact same experiment can hand you two different verdicts, just by changing how you count its rows.

GreenCart, an online grocery app, tested a new one-tap checkout button against its current one. Over two weeks, 40 users took part, 20 on each button, and each of them checked out 6 times, for 240 checkout sessions in total.

Run a standard two-sample test on all 240 session rows, and the new button wins outright: a $5.16 lift at p = 0.010. Average each user down to one number first, then run the exact same test again, and that very same $5.16 lift comes back at p = 0.126, nowhere near significant.

Same 240 rows, same lift, two different verdicts. Here they are side by side.

::widget styled-table {"cols":["Analysis","p","Verdict"],"rows":[["Session-level (naive)","0.010","Looks significant"],["User-level (correct)","0.126","Not significant"]],"title":"Same checkout test, same 240 rows, two verdicts"}

Everything else in this lesson is about why counting the same rows two different ways changes the answer, and which of those two verdicts you should actually trust.

=== step === concept
## What a randomisation unit is

Let's meet GreenCart properly. It is an online grocery app, and right now every user sees the same one-tap checkout button, live for months already. The product team wants to know if a redesigned version raises the average order value.

To test it, GreenCart picked 40 users and split them evenly: 20 keep the old button, 20 get the new one. That assignment happens once, for the whole two-week test. A user who gets the new button keeps the new button on every visit, and a user who gets the old button keeps that one on every visit too.

Each of the 40 users checks out 6 times over the two weeks, and every checkout session gets its own order value in dollars. That gives 240 rows in total: 40 users times 6 sessions each.

Here is the detail that matters most. GreenCart assigned its treatment, which button a user sees, by user, not by session. Every one of a user's 6 checkouts shares that one user's single coin flip. The user is what statisticians call the randomisation unit: the thing that was actually and randomly assigned to a group.

The cover's naive test treated all 240 session rows as 240 independent pieces of evidence, as if the button had been assigned 240 separate times, once per session. But only 40 coin flips actually happened, one per user. Analysing at the session level when the randomisation happened at the user level is the mismatch this whole lesson is about.

Here is GreenCart's data, built the same way the real test collected it.

```r
# Build GreenCart's 240-row checkout test: 40 users, 6 sessions each
set.seed(39)
k <- 40                     # users in the test, 20 on each button
m <- 6                       # checkout sessions per user
n <- k * m                   # total session rows

user <- rep(1:k, each = m)                            # which user each row belongs to
arm  <- rep(rep(c(0, 1), length.out = k), each = m)    # 0 = old button, 1 = new one-tap button

user_effect <- rnorm(k)[user]    # this user's own spending habit, repeated across their sessions
row_noise   <- rnorm(n)          # the extra up and down of one single checkout

order_value <- round(38 + 2 * arm +
                      sqrt(0.35) * 16 * user_effect +
                      sqrt(0.65) * 16 * row_noise, 2)

greencart <- data.frame(user = user, arm = arm, order_value = order_value)
nrow(greencart)
#> [1] 240

greencart[greencart$user == 1, ]    # one user's six checkout sessions
#>   user arm order_value
#> 1    1   0       27.27
#> 2    1   0       30.37
#> 3    1   0       49.78
#> 4    1   0       31.96
#> 5    1   0       26.77
#> 6    1   0       46.86
```

Look at the `arm` column for user 1: all six rows show 0. That is exactly what assignment by user means. Every row belonging to this user carries the same button, because the coin was only flipped once, when the test started, not six times.

=== step === concept
## Why repeat visits from the same user are not independent evidence

Think about what it would take for 240 rows to really be 240 independent pieces of evidence. Each row would have to tell you something new, unconnected to every other row. But six checkouts from the very same user are not six strangers walking in. They are one person, shopping six different times.

A user's own spending habit tends to repeat. A big spender stays a big spender from one visit to the next, loosely, and a user who buys a little stays a user who buys a little. That repeating tendency, the part of a user's order value that stays with them visit to visit, is called the intraclass correlation. For GreenCart's users, it works out to about 0.35.

Look at three of GreenCart's users and their six order values each.

```r
# Look at three users' own six order values, side by side
greencart[greencart$user %in% c(7, 14, 9), ]
#>    user arm order_value
#> 37    7   0       25.44
#> 38    7   0        4.76
#> 39    7   0       13.23
#> 40    7   0       17.70
#> 41    7   0       24.04
#> 42    7   0       25.10
#> 49    9   0       45.06
#> 50    9   0       56.94
#> 51    9   0       55.61
#> 52    9   0       49.00
#> 53    9   0       62.01
#> 54    9   0       59.38
#> 79   14   1       33.31
#> 80   14   1       25.57
#> 81   14   1       36.90
#> 82   14   1       28.72
#> 83   14   1       28.47
#> 84   14   1       33.86
```

User 7's six order values all sit between $4.76 and $25.44, a light spender. User 9's six sit between $45.06 and $62.01, a heavy spender. User 14 sits in between, between $25.57 and $36.90. Each user's own six numbers stay closer to each other than they do to either of the other two users' numbers.

That is the intraclass correlation showing up directly in the data. Once you know one of user 9's order values, you already know roughly where the other five sit, because they share the same user. Treat all six as separate, independent evidence about GreenCart's checkout button, and the same underlying habit, one user's, gets counted six times over instead of once.

=== step === widget
## Intraclass correlation, the design effect, and four standard errors

The intraclass correlation does something very specific to the standard error of a treatment effect: it inflates it, by an amount you can compute exactly. Raise the intraclass correlation, and the usual ordinary and heteroskedasticity-robust standard errors will not notice. Only a standard error built to expect clusters will.

That exact amount has a name: the design effect, equal to 1 + (m - 1) × rho, where m is how many sessions share one user and rho is the intraclass correlation.

At GreenCart's numbers, m = 6 sessions per user and rho about 0.35, the design effect is 1 + 5 × 0.35 = 2.75. The true standard error of the $5.16 lift runs about the square root of that, 1.66, times what a naive calculation reports.

The widget below runs the same kind of experiment that GreenCart ran: 40 clusters of 6 observations each, with the treatment assigned to the whole cluster, exactly how GreenCart assigned its button to the whole user. Its effect size, tau, is expressed in standardised units rather than dollars, so do not match it directly to GreenCart's $5.16 lift. What carries over is the shape of the problem: 40 users of 6 sessions each, and the same design-effect formula. Drag the intraclass correlation dial up from zero and watch four standard errors for the one treatment effect: ordinary OLS, the heteroskedasticity-robust HC1 (built to fix unequal variance between groups, not repeated users), a cluster-robust standard error, and the cluster-means standard error.

::widget cluster-icc-sim {"k":40,"m":6,"tau":0.33,"iccMax":0.5,"levels":11,"start":0,"sims":3000,"seed":7}

Notice what happens as the dial climbs. Ordinary OLS and HC1 barely move. They were built assuming independent rows, and nothing about raising the intraclass correlation is visible to them. The cluster-robust standard error and the cluster-means standard error both grow, because they are built to expect exactly this kind of repeated information.

=== step === widget
## The same test, read two honest ways

Now put GreenCart's own numbers through exactly this. Run the standard two-sample test on all 240 session rows first, then average every user down to one number and run the exact same test on those 40 user-level averages.

Here is both tests, run back to back on GreenCart's own data.

```r
# Run the same comparison twice: once per session, once per user
button <- factor(greencart$arm, levels = c(1, 0), labels = c("new button", "old button"))
naive_test <- t.test(greencart$order_value ~ button)
naive_test
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  greencart$order_value by button
#> t = 2.6003, df = 234.15, p-value = 0.009907
#> alternative hypothesis: true difference in means between group new button and group old button is not equal to 0
#> 95 percent confidence interval:
#>  1.25011 9.06689
#> sample estimates:
#> mean in group new button mean in group old button 
#>                  39.2835                  34.1250 

user_means <- aggregate(order_value ~ user + arm, data = greencart, FUN = mean)
button_user <- factor(user_means$arm, levels = c(1, 0), labels = c("new button", "old button"))
user_test <- t.test(user_means$order_value ~ button_user)
user_test
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  user_means$order_value by button_user
#> t = 1.5657, df = 36.731, p-value = 0.126
#> alternative hypothesis: true difference in means between group new button and group old button is not equal to 0
#> 95 percent confidence interval:
#>  -1.518886 11.835886
#> sample estimates:
#> mean in group new button mean in group old button 
#>                  39.2835                  34.1250 
```

Read the two outputs side by side. Both report the exact same $5.16 gap between the new button's average order value, $39.28, and the old button's, $34.12. Aggregating to one row per user never changes the estimate itself. What moves is the uncertainty around it. The naive test's 95% interval runs from $1.25 to $9.07, with p = 0.010. The user-level test's interval runs from -$1.52 to $11.84, more than twice as wide, with p = 0.126.

Here is that same result laid out as GreenCart's product team would actually see it in a readout.

::widget styled-table {"cols":["Analysis","n","Estimate","95% CI","p","Verdict"],"rows":[["Session-level (naive)","240","$5.16","[$1.25, $9.07]","0.010","Significant"],["User-level (correct)","40","$5.16","[-$1.52, $11.84]","0.126","Not significant"]],"title":"The GreenCart checkout test, read two honest ways"}

One analysis says ship. The other says wait. Nothing about the experiment changed between them, only how its 240 rows were counted.

=== step === quiz
## Quick check: why the two p-values disagree

GreenCart's two tests reported the exact same $5.16 lift. One came back at p = 0.010, the other at p = 0.126. Which statement explains why?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 240 session rows must contain an error, since the same data cannot honestly produce two different answers. ::no
- The 240 session rows are not 240 independent pieces of evidence. Each user's six sessions repeat that user's own habit, so the naive test is more confident than the data actually supports. ::ok Exactly. The estimate never moved, only the uncertainty around it did, because 240 rows at an intraclass correlation of about 0.35 carry roughly 87 independent sessions' worth of information, not 240.
- The treatment effect itself is smaller when it is measured at the user level, so the user-level test is simply picking up a weaker lift. ::no
- 40 users is too small a sample to detect a real effect, while 240 sessions is plenty. ::no Three of these four blame the data, the effect size, or the sample size. None of those changed between the two tests: the $5.16 lift and the 240 underlying rows are identical in both. What changed is which unit was treated as independent evidence. Session rows repeat a user's own habit about 35% of the time, so 240 of them carry only about 87 independent sessions once that repetition is accounted for, and that is exactly why the honest standard error is wider and the p-value is bigger.

=== step === concept
## Getting the unit right: aggregate up, or model the cluster

GreenCart's product team has two honest ways to fix the mismatch, not one.

The first is the one you just watched: aggregate every user's sessions down to one row, their mean order value, and run the ordinary test on that. It is always valid, because it directly matches the unit that was actually randomised, and it is the simplest option. The cost is that you throw away the 240 individual session rows and keep only 40 user-level averages.

The second way keeps every one of the 240 rows, but swaps the standard error for one that already expects users to repeat. That is the cluster-robust standard error, and you can compute it by hand from an ordinary regression's own residuals.

Here are all three standard errors for GreenCart's $5.16 lift, computed on the same 240 rows, next to the user-level aggregate's own standard error.

```r
# Compare four standard errors for the same $5.16 lift, by hand
fit <- lm(order_value ~ arm, data = greencart)
resid_e <- residuals(fit)
n_new <- sum(greencart$arm == 1)
n_old <- sum(greencart$arm == 0)

se_ols <- coef(summary(fit))["arm", "Std. Error"]

se_hc1 <- sqrt(n / (n - 2) * (sum(resid_e[greencart$arm == 1]^2) / n_new^2 +
                               sum(resid_e[greencart$arm == 0]^2) / n_old^2))

cluster_resid <- tapply(resid_e, greencart$user, sum)
cluster_arm   <- tapply(greencart$arm, greencart$user, max)
se_cr1 <- sqrt((k / (k - 1)) * ((n - 1) / (n - 2)) *
               (sum(cluster_resid[cluster_arm == 1]^2) / n_new^2 +
                sum(cluster_resid[cluster_arm == 0]^2) / n_old^2))

fit_user <- lm(order_value ~ arm, data = user_means)
se_user  <- coef(summary(fit_user))["arm", "Std. Error"]

round(c(ordinary = se_ols, robust_hc1 = se_hc1, cluster_robust = se_cr1, user_level = se_user), 2)
#>       ordinary     robust_hc1 cluster_robust     user_level 
#>           1.98           1.98           3.26           3.29 
```

Ordinary and HC1 land in the same place, 1.98, exactly where the naive test's p = 0.010 came from. HC1 fixes unequal variance between the two buttons, not repeated users, so raising the intraclass correlation never touched it. The cluster-robust standard error, computed without throwing away a single row, reaches 3.26, which gives a t-statistic of 1.58 and p = 0.122. The user-level aggregate reaches 3.29, with p = 0.126. Both land in the same place, far from the naive 1.98 and nowhere near significant.

So aggregating and cluster-robust standard errors are not two different answers. They are two routes to the same honest answer, and the cluster-robust route gets you there without discarding GreenCart's 240 rows.

=== step === concept
## Choosing the randomisation unit when you cannot assign by person
::prose-only three named scenarios carry the point: a shared household feature, a store layout change, a city price test; no new widget needed

GreenCart could assign its button by user because each person has their own account and sees their own checkout page. Not every test gets that choice.

Three common cases force the randomisation unit coarser than the person, on purpose.

- A feature is shared by a household's account, like a family data plan, so every member of a household has to see the same version. The household becomes the randomisation unit.
- A store's physical layout is being tested, like the position of a shelf, and the same store cannot show two layouts to two different shoppers at once. The store becomes the randomisation unit.
- A price change is tested city by city, because a city's residents compare notes and would notice two different prices for the same product. The city becomes the randomisation unit.

In every one of these, assigning by person would leak the treatment: a household member on the control plan would still notice their housemate's treatment plan, a shopper would walk past the other layout in the same store, a city's residents would compare prices with each other. Grouping by household, store, or city removes that leak.

The same design-effect arithmetic from this lesson still applies, with the household, store, or city taking the user's place as the cluster. What changes is the real cost. GreenCart kept 40 clusters, its users, with 6 observations each. A test randomised by store usually has far fewer clusters, maybe 10 or 20 stores, each contributing many more observations. Fewer clusters is the price of a coarser randomisation unit, not a free choice, because the design effect depends on how many clusters are left, not on how many rows were collected.

=== step === quiz
## Closing quiz: name the right call

A ride-hailing app tests a new tipping prompt. It assigns the prompt by city, so every rider in a city sees the same version, but then analyses the results by ride, treating every ride as its own independent row. Which option correctly names what is wrong and what to do about it?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Nothing is wrong, because enough rides always add up to enough independent information no matter how the prompt was assigned. ::no
- Randomising the prompt by city already fixes the analysis, so no further correction is needed once the test is running. ::no
- The randomisation unit is the city and the analysis unit is the ride, a mismatch exactly like GreenCart's. The fix is to aggregate to one row per city, or use a cluster-robust standard error with city as the cluster, and the real cost of assigning by city instead of by rider is fewer clusters, not less data. ::ok Right. Same mismatch, same two fixes: aggregate to the randomisation unit, or use a cluster-robust standard error with the correct cluster. The honest price of a city-level test is usually a small number of cities, which limits how precisely the effect can ever be estimated, no matter how many rides are collected.
- The tipping prompt's true effect on tips must be smaller than the raw ride-level numbers suggest. ::no The first two ignore the mismatch entirely: more rows is not more independent evidence when the treatment was assigned by city, and randomising the prompt does not by itself fix an analysis that ignores the cluster. The last one blames the effect size, but nothing here says the effect changed. The randomisation unit is the city, the analysis unit is the ride, and that gap is exactly what inflates confidence until you aggregate to the city or use a cluster-robust standard error with city as the cluster.

=== step === tryit
## Your turn: the design effect for a store-level test

A retailer surveys 24 shoppers in each of 10 stores, 240 shoppers in total, about how satisfied they are with the checkout experience. The survey was handed out store by store, so the store is the randomisation unit, and shoppers in the same store share an intraclass correlation of about 0.25.

Compute the design effect for this survey, then the effective sample size: the number of genuinely independent shoppers that 240 raw responses actually carry.

```r
# m, rho and n describe the store-level survey above.
m <- 24                     # shoppers surveyed per store
rho <- 0.25                  # intraclass correlation within a store
n <- 10 * m                  # total shoppers across all 10 stores

# Compute the design effect: 1 + (m - 1) times rho.
# Then compute the effective sample size: n divided by the design effect.
# Two lines. Press Check when you have them.
```
::check {"regex": "deff\\s*<-\\s*1\\s*\\+\\s*[(]m\\s*-\\s*1[)]\\s*\\*\\s*rho[\\s\\S]*neff\\s*<-\\s*n\\s*/\\s*deff", "gate": true, "difficulty": "intermediate", "ok": "Right: a design effect of 6.75 and an effective sample size of about 35.56. The 240 raw shoppers are worth about 36 independent ones once the store-level repetition is accounted for.", "no": "Write the design effect as 1 + (m - 1) * rho, then the effective sample size as n / deff, the same two formulas from the widget two steps back."}
::solution
```r
# Fill in the design effect and the effective sample size
deff <- 1 + (m - 1) * rho
neff <- n / deff

round(c(design_effect = deff, effective_n = neff), 2)
#> design_effect   effective_n 
#>          6.75         35.56 
```

=== step === complete
## What to carry into your next experiment

GreenCart's checkout test never had two different answers. It had one answer and one mistake: analysing 240 session rows as though they were 240 independent users, when only 40 users were ever actually randomised.

The fix was never about collecting more data. It was about matching the analysis to the randomisation. Aggregate every cluster down to the unit that was actually randomised, and the ordinary test is valid again. Or keep every row and swap in a cluster-robust standard error, and the same honest answer comes back without throwing anything away.

Before you trust a p-value from any experiment, ask one question first: what was actually randomised, a user, a household, a store, a city? Then check whether the analysis ran at that same unit. If it did not, that gap, not the sample size, is the first thing to fix.

The next question worth asking is whether the test itself even fits the metric being measured, which is where this course goes next.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, Tang, and Xu (2020), Cambridge University Press. On choosing the randomisation unit.
- [Design and Analysis of Cluster Randomization Trials in Health Research](https://gov.wiley.com/WileyCDA/WileyTitle/productCd-0470711000,descCd-tableOfContents.html) - Donner and Klar (2000), Arnold. The intraclass correlation and design-effect formula used in this lesson.
- [Field Experiments: Design, Analysis, and Interpretation](https://isps.yale.edu/resource/field-experiments-design-analysis-and-interpretation) - Gerber and Green (2012), W. W. Norton. Cluster-randomized field experiments and the standard-error correction.
- [From Infrastructure to Culture: A/B Testing Challenges in Large Scale Social Networks](https://engineering.linkedin.com/data/publications/resources/2015/from-infrastructure-to-culture-a-b-testing-challenges) - Xu, Chen, Fernandez, Sinno, and Bhasin, KDD 2015. On why some experiments must randomize above the individual.
