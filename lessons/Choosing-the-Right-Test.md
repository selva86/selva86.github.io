---
title: "Choosing Statistical Tests Lesson 1: Choosing the Right Statistical Test"
catalog_blurb: "Three questions that tell you which statistical test actually fits your data."
description: "Four real questions about a training program, and the three questions that tell you whether each one needs a t-test, chi-squared test, or a regression model."
keywords: "choosing a statistical test, independent samples t-test, paired t-test, chi-squared test of independence, test selection, hypothesis testing, interaction term, regression model, R"
post_type: "LESSON"
curriculum_id: "4.40.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "1"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_next: "Checking-Assumptions-and-What-Breaks-Them.html"
course_prev: ""
---

=== step === cover
## Choosing the Right Statistical Test

Today let's understand how to pick the right statistical test, using a company that is testing a new way to train its new hires.

A company called NovaTrain runs a 90-day onboarding program for its new hires. It has just tried a new version of that program, and a third, hybrid version, against its standard one. 60 new hires went through the trial, 20 on each program. Now the company has four separate questions about what happened, and each question needs a test that fits it.

Finding that test is the hard part. You have no shortage of tests to choose from: t-tests, chi-squared tests, ANOVA, regression, and a dozen others you may have only half heard of. Pick the wrong test and the answer you get back is worthless, however carefully you compute it.

So you will not memorise a list of test names. Instead, you will ask three questions about each comparison. Answer those three questions honestly, and the right test picks itself.

::widget process-flow {"steps":[{"title":"What is being compared","sub":"one group against a number, two groups, or more than two"},{"title":"What kind of outcome was measured","sub":"a number that varies smoothly, or a count or category"},{"title":"How the data were collected","sub":"the same units measured twice, or independent units"}]}

Those three questions are all you need. You will work through them for each of NovaTrain's four questions, one at a time.

=== step === concept
## Three questions decide the test, not the data's name

You will answer all three questions from the diagram for each of NovaTrain's four questions, so be clear about what each of the three asks.

The first question is what is being compared. Are you comparing one group against a fixed number, two groups against each other, or three or more groups at once? NovaTrain's first question, whether the new program beats the standard one, compares exactly two groups.

The second question is what kind of outcome was measured. Is it a number that can take any value along a scale, like a score or a time, or is it a count or a category, like pass or fail? NovaTrain's first question measures a performance score, a number. Its third question measures whether a hire passed certification, a category.

The third question is how the data were collected. Did the same people get measured twice, once before and once after something happened to them, or are you looking at two separate, unrelated groups of people? NovaTrain's first question compares 20 people against a different 20, so the groups are independent. Its second question compares the same 20 people's focus on day 1 against their focus on day 90, so the same units are measured twice.

Change the answer to any one of those three questions, and the test that fits changes too. Suppose you compare the same 20 hires at two time points instead of two different groups of 20. An independent test is then wrong, even though you are still measuring focus.

=== step === concept
## An independent two-sample comparison: the day-90 performance score

NovaTrain's first question is the simplest of the four: among its 60 new hires, did the new onboarding program lift day-90 performance scores above the standard program's? You have two different groups of hires and a numeric performance score, so the three questions point to an independent comparison between two groups on a continuous outcome.

Build the 60 hires NovaTrain tracked, and look at the first few rows.

```r
# Build NovaTrain's 60 hires across the three onboarding programs, then look at a few rows
set.seed(101)
program <- factor(rep(c("standard", "new", "hybrid"), each = 20),
                   levels = c("standard", "new", "hybrid"))
experience_years <- round(runif(60, 0, 10), 1)
day1_focus <- round(rnorm(60, mean = 60, sd = 8), 1)
focus_lift <- ifelse(program == "new", 12, ifelse(program == "hybrid", 6, 2))
day90_focus <- round(day1_focus + focus_lift + rnorm(60, 0, 5), 1)
base_perf <- ifelse(program == "standard", 73, ifelse(program == "new", 65, 70))
exp_slope <- ifelse(program == "standard", 0.2, ifelse(program == "new", 2.3, 0.4))
performance_score <- round(base_perf + exp_slope * experience_years + rnorm(60, 0, 6), 1)
pass_prob <- ifelse(program == "standard", 0.55, ifelse(program == "new", 0.85, 0.70))
certified <- factor(ifelse(rbinom(60, 1, pass_prob) == 1, "pass", "fail"))

hires <- data.frame(program, experience_years, day1_focus, day90_focus,
                     performance_score, certified)
head(hires, 4)
#>    program experience_years day1_focus day90_focus performance_score certified
#> 1 standard              3.7       67.2        75.8              70.0      fail
#> 2 standard              0.4       62.2        64.0              74.6      fail
#> 3 standard              7.1       68.1        68.3              69.9      pass
#> 4 standard              6.6       43.4        41.8              78.7      pass
```

Each row is one hire. `program` says which of the three onboarding programs they went through. `experience_years` is how many years of industry experience they already had when they started.

`day1_focus` and `day90_focus` are the same hire's focus score measured on day 1 and on day 90. `performance_score` is their day-90 performance rating, and `certified` says whether they passed the program's certification exam.

Question 1 only needs the standard and new programs, so pull out those 40 hires and compare their performance scores with an independent two-sample t-test.

```r
# Compare day-90 performance between the standard and new programs
standard_vs_new <- hires[hires$program %in% c("standard", "new"), ]
t.test(performance_score ~ program, data = standard_vs_new)
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  performance_score by program
#> t = -2.6534, df = 35.576, p-value = 0.01183
#> alternative hypothesis: true difference in means between group standard and group new is not equal to 0
#> 95 percent confidence interval:
#>  -11.62903  -1.55097
#> sample estimates:
#> mean in group standard      mean in group new 
#>                 71.695                 78.285 
```

The standard program's 20 hires averaged 71.695 on performance, and the new program's 20 hires averaged 78.285, a 6.59-point gap. The test statistic `t`, -2.6534, tells you how many standard errors apart those two averages sit, after accounting for the spread within each group.

The degrees of freedom, `df`, come to 35.576. That is not a whole number because R ran Welch's version of the t-test by default, and Welch's version does not assume that hires in the two programs vary by the same amount. The p-value, 0.01183, sits below the usual 0.05 cutoff. So a gap this size is unlikely to come only from which 20 hires happened to land in which group.

This t-test assumes that the performance scores inside each program are reasonably close to a normal, bell-shaped spread. If a handful of hires scored far outside the others and broke that assumption, you would use the Wilcoxon rank-sum test, sometimes called the Mann-Whitney test. It compares the same two independent groups without assuming a normal spread, because it works from the ranks of the scores instead of their raw values.

=== step === widget
## What kind of outcome decides which distribution the test statistic follows

To get a p-value from Question 1's test statistic, -2.6534, R had to measure it against a known shape. The type of outcome decides which shape, and this widget shows why.

::widget dist-shapes {"dist":"t","df":30}

The widget opens on the t-distribution at df = 30, the top of its slider and close to the 35.576 degrees of freedom that Question 1's test used. At that many degrees of freedom, the t-distribution has nearly caught up to the dashed standard normal curve behind it, so a t-statistic of -2.6534 lands in a tail thin enough to clear 0.05.

Switch the toggle at the top to chi-squared and set the slider to df = 2. NovaTrain's third question compares a categorical outcome across three programs rather than two, so it needs that shape. You judge a chi-squared statistic from a three-program comparison against a chi-squared distribution with 2 degrees of freedom, not a t-shape.

For a continuous outcome like a performance score, you compare the test statistic against a t-distribution, or against the normal curve that the t-distribution approaches as the sample grows. For a count or category, like a certification result, you compare the statistic against a chi-squared distribution instead. The idea is the same, but a different outcome type calls for a different distribution.

=== step === concept
## A paired comparison: the same hires, before and after

Question 2 is a different kind of comparison. NovaTrain wants to know whether the new program's hires grew more focused over their first 90 days: the same 20 people, measured on day 1 and again on day 90. That is a paired design, with the same units measured twice, so the third question gets the opposite answer from Question 1.

Pull out the new program's 20 hires and compare their two focus scores with a paired t-test.

```r
# Compare the new program's hires' focus on day 1 against day 90
new_program <- hires[hires$program == "new", ]
t.test(new_program$day90_focus, new_program$day1_focus, paired = TRUE)
#> 
#> 	Paired t-test
#> 
#> data:  new_program$day90_focus and new_program$day1_focus
#> t = 10.313, df = 19, p-value = 3.199e-09
#> alternative hypothesis: true mean difference is not equal to 0
#> 95 percent confidence interval:
#>   8.51638 12.85362
#> sample estimates:
#> mean difference 
#>          10.685 
```

A paired t-test does not compare 20 people against a different 20 people. It subtracts each hire's day-1 score from that hire's day-90 score, which gives 20 differences from 20 people. Then it tests whether that one column of differences averages to zero. Here the differences average 10.685, so focus climbed by about 10.7 points per hire over the 90 days.

`df` is 19 this time, one less than the 20 hires, because a paired test has only as many differences as there are pairs. The p-value, 3.199e-09, is tiny: if the program did nothing to their focus, an improvement this consistent across 20 hires would be extremely unlikely.

Suppose those 20 differences were badly skewed, with a few hires jumping enormously while most barely moved. Then you would use the Wilcoxon signed-rank test, which checks the same paired design without assuming the differences follow a normal curve. It works from the ranks of the differences instead.

=== step === quiz
## Quick check: paired or independent?

A clinic tracks 24 patients' cholesterol before a 6-week diet change and again after it, the same 24 patients both times. Which kind of comparison is this?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- An independent comparison between two separate groups of patients. ::no
- A paired comparison: the same patients measured twice. ::ok Right. The same 24 patients give the before and after numbers, so this is a paired design, not a comparison between two different groups. A paired t-test, or its non-parametric alternative, fits it.
- A comparison across more than two groups at once. ::no
- A correlation between two continuous measurements. ::no Look at who was measured, not what was measured. The same 24 patients gave both numbers, before and after one diet change, and that makes the comparison paired rather than independent. You also have only one outcome here, cholesterol, so you are not relating two separate measurements to each other.

=== step === concept
## More than two groups, a categorical outcome: the certification result

Question 3 changes two of the three answers at once. NovaTrain wants to know whether certification pass rates differ across all three programs, standard, new and hybrid, not just two of them. And this time the outcome is not a number. It is a category: pass or fail. Three groups and a categorical outcome call for a chi-squared test of independence.

Count how many hires in each program passed certification and how many failed.

```r
# Count certification pass/fail by program, then test whether program and outcome are related
table(hires$program, hires$certified)
chisq.test(table(hires$program, hires$certified))
#>           
#>            fail pass
#>   standard   12    8
#>   new         4   16
#>   hybrid      5   15
#> 
#> 	Pearson's Chi-squared test
#> 
#> data:  table(hires$program, hires$certified)
#> X-squared = 8.3516, df = 2, p-value = 0.01536
```

Read the table first. In the standard program, 8 of 20 hires passed, a 40% pass rate. That looks a lot lower than the new program's 80% (16 of 20) and the hybrid's 75% (15 of 20).

The chi-squared test asks whether a gap this size across three groups could plausibly show up if program and certification result had nothing to do with each other. X-squared, 8.3516, measures how far the actual counts in that table sit from the counts you would expect if every program passed hires at the same overall rate.

`df` is 2 here, one less than the number of programs. A chi-squared distribution with 2 degrees of freedom cannot fall below zero and leans heavily to the right. The statistic, 8.3516, sits far out in that thin right tail, and the p-value is 0.01536. A gap this large is unlikely enough for you to call the three programs' pass rates genuinely different.

=== step === widget
## Reading a p-value off the null distribution

The same cutoff-and-tail idea turned Question 1's t-statistic into its p-value. In this widget you can drag the cutoff yourself and watch the shaded area change.

::widget null-distribution {"tails":2,"max":4,"start":2.65,"label":"the day-90 score gap, standardised"}

The slider starts at 2.65, which is Question 1's t-statistic without its negative sign. You can drop the sign because a two-sided test only cares about distance from zero, not which program came out ahead. The shaded orange area on both sides is the p-value: the share of this distribution that sits at least as far from zero as 2.65 does.

Drag the slider down toward zero and watch the shaded area grow. The closer a result sits to the middle of a null distribution, the less surprising it is, and the bigger its p-value. Drag the slider out past 3 and the shaded sliver nearly vanishes: a result that far out almost never happens if the two programs truly perform the same.

The widget approximates the distribution with a standard normal. That approximation is accurate once the degrees of freedom climb past about 30, and Question 1's 35.576 is past that mark. Check how close the approximation comes.

```r
# Compare the widget's normal approximation against Question 1's real t-based p-value
z_approx_p <- 2 * (1 - pnorm(2.6534))
round(z_approx_p, 4)
#> [1] 0.008
```

The z-approximation gives 0.008, and the real Welch t-test gives 0.01183. The two are close but not identical. At 35.576 degrees of freedom, the true t-distribution still has slightly fatter tails than the normal curve in the widget. So the approximation reports a smaller p-value than the Welch t-test, and the Welch t-test is the one NovaTrain should trust.

=== step === concept
## When no named test fits: two factors at once

No test name covers Question 4, and that sets it apart from the first three. NovaTrain wants to know whether the performance gap between programs depends on how much prior industry experience a hire already had. In other words, do program and experience interact, or does each act on performance separately?

None of the tests from Questions 1 to 3 can handle two factors at once like this. A t-test compares two groups. A chi-squared test compares counts across groups.

Neither test can also account for a separate, continuous variable like years of experience, or ask whether that variable changes the size of a group difference. This question needs a regression model, not a named test, because a model can carry more than one predictor, and their interaction, together.

Fit performance score against program, experience, and the two multiplied together, then read both tables.

```r
# Fit performance against program and experience, including their interaction
interaction_fit <- lm(performance_score ~ program * experience_years, data = hires)
summary(interaction_fit)
anova(interaction_fit)
#> 
#> Call:
#> lm(formula = performance_score ~ program * experience_years, 
#>     data = hires)
#> 
#> Residuals:
#>      Min       1Q   Median       3Q      Max 
#> -14.1372  -2.9937   0.4614   3.3098  15.5403 
#> 
#> Coefficients:
#>                                Estimate Std. Error t value Pr(>|t|)    
#> (Intercept)                     69.6117     2.7486  25.326  < 2e-16 ***
#> programnew                      -3.7637     3.6490  -1.031  0.30693    
#> programhybrid                   -2.8918     3.9277  -0.736  0.46476    
#> experience_years                 0.4085     0.4825   0.847  0.40097    
#> programnew:experience_years      2.0135     0.6281   3.206  0.00226 ** 
#> programhybrid:experience_years   0.8070     0.6959   1.160  0.25126    
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#> 
#> Residual standard error: 5.475 on 54 degrees of freedom
#> Multiple R-squared:  0.524,	Adjusted R-squared:  0.4799 
#> F-statistic: 11.89 on 5 and 54 DF,  p-value: 8.899e-08
#> 
#> Analysis of Variance Table
#> 
#> Response: performance_score
#>                          Df  Sum Sq Mean Sq F value    Pr(>F)    
#> program                   2  495.91  247.96  8.2721 0.0007348 ***
#> experience_years          1  964.94  964.94 32.1916 5.656e-07 ***
#> program:experience_years  2  320.67  160.33  5.3489 0.0075966 ** 
#> Residuals                54 1618.65   29.98                      
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

The `anova()` table tests each piece on its own: `program` accounts for a real chunk of the variation in performance (F = 8.2721, p = 0.0007348), and so does `experience_years` (F = 32.1916, p barely above zero).

But Question 4 is about the row for `program:experience_years`, the interaction term. Its F-value, 5.3489, and its p-value, 0.0075966, test whether the size of the experience effect differs from one program to another. They do not test whether either variable matters by itself. The interaction p-value clears the usual 0.05 cutoff, so the answer to Question 4 is yes.

Now look at the coefficients in the `summary()` table to see how the experience effect differs. Read the intercept together with the `programnew` row. At zero years of experience, the model gives the new program a slightly lower score than standard, 65.85 against 69.61 (though the p-value for that particular gap, 0.30693, is not reliable on hires with so little experience). But each added year closes that gap and then reverses it, because the new program's slope on experience is 2.0135 steeper than standard's.

Only a regression model can show that kind of pattern. When you compare the two programs' overall averages, as Question 1 did, you blur together hires who started with different amounts of experience. You also miss that the new program's advantage is earned through experience rather than handed out flat.

=== step === quiz
## Quick check: name the test, or call it a model

| Question | Design | Outcome | Test |
|---|---|---|---|
| 1. Standard vs new performance | independent, 2 groups | continuous | independent t-test |
| 2. New program's focus, day 1 vs day 90 | paired, same hires twice | continuous | paired t-test |
| 3. Certification pass rate, 3 programs | independent, 3+ groups | categorical | chi-squared test of independence |
| 4. Performance by program and experience | two factors at once | continuous | regression model, interaction read with an F-test |

All four tests in that table give you a p-value, and each p-value answers the same kind of question: how far out the statistic sits in the tail of its null distribution. That null distribution is a t-distribution for the two t-tests, a chi-squared distribution for Question 3, and an F-distribution for the interaction term in Question 4.

A retailer wants to know whether a customer's total spend depends on both which store they shopped at and how many loyalty points they already held. Which tool fits that question?

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- An independent two-sample t-test. ::no
- A paired t-test. ::no
- A chi-squared test of independence. ::no Store and loyalty points are not two categories crossed in a table. You are also not comparing one group against another, or measuring the same customers twice. The question is whether spend depends on which store AND how many loyalty points a customer held, with the two factors acting together. Only a regression model can carry two predictors and ask about their combined effect in one go.
- A regression model, because store and loyalty points both act on spend at once. ::ok Right. Store is a categorical factor, loyalty points are a continuous factor, and both could affect spend together. Question 4 had the same pattern. No single named test covers two factors at once, so a regression model is the right tool.

=== step === tryit
## Your turn: pick the test and run it

Now run the whole process yourself on a new question. Store A and Store B, two stores in a retail chain, each surveyed 15 customers on satisfaction, on a scale out of 10.

```r
# Two stores' customer satisfaction ratings out of 10, from two independent groups of customers
set.seed(55)
store_a <- round(rnorm(15, mean = 7.6, sd = 0.9), 1)
store_b <- round(rnorm(15, mean = 7.1, sd = 1.0), 1)
store_a
#>  [1] 7.7 6.0 7.7 6.6 7.6 8.7 7.1 7.5 7.9 7.8 7.6 6.8 5.7 7.3 7.0
store_b
#>  [1] 6.7 9.5 8.2 7.4 8.1 5.6 8.6 7.9 8.2 7.8 8.1 6.4 8.5 5.5 7.4
```

15 customers rated Store A, a different 15 rated Store B, and each rating is a single continuous number. Ask the same three questions about these ratings, then write the one line of code that compares the two stores.

```r
# store_a and store_b are two independent groups of customers, with one
# continuous rating each. Call the test that fits, comparing store_a
# against store_b. One line. Press Check when you have it.
```
::check {"regex": "t\\.test[(]\\s*store_a\\s*,\\s*store_b", "gate": true, "difficulty": "intermediate", "ok": "Right. You have exactly two independent groups of customers, one continuous rating each and no repeated measurements. That calls for the independent two-sample t-test from Question 1.", "no": "Store A and Store B surveyed 15 different customers each, so the design is independent, not paired. With only two groups, not three or more, neither a chi-squared test nor anything built for paired data fits. Call t.test(store_a, store_b)."}
::solution
```r
# Compare the two stores' ratings with an independent two-sample t-test
t.test(store_a, store_b)
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  store_a and store_b
#> t = -0.93338, df = 24.765, p-value = 0.3596
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -1.0478187  0.3944854
#> sample estimates:
#> mean of x mean of y 
#>  7.266667  7.593333 
```

The p-value here is 0.3596, nowhere near 0.05, so the ratings for these two stores do not look genuinely different. If both stores satisfied customers equally, 15-customer samples could easily produce a gap like the one between 7.267 and 7.593.

=== step === concept
## References

- [Student's t-Test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html) - R Core Team, the documentation for `t.test()`, the independent and paired tests run in Questions 1 and 2.
- [Wilcoxon Rank Sum and Signed Rank Tests](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/wilcox.test.html) - R Core Team, the documentation for `wilcox.test()`, the alternatives named in Questions 1 and 2.
- [Pearson's Chi-squared Test for Count Data](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html) - R Core Team, the documentation for `chisq.test()`, used in Question 3.
- [Choosing the Correct Statistical Test](https://stats.oarc.ucla.edu/other/mult-pkg/whatstat/) - UCLA Office of Advanced Research Computing, a public worked reference for the same screening logic as the three questions.
- [An Introduction to Statistical Learning](https://www.statlearning.com/) - James, G., Witten, D., Hastie, T. and Tibshirani, R., the regression model used in Question 4.

=== step === complete
## Three questions, every time

NovaTrain had four different questions about its 60 hires, and you answered each one by asking the same three things: what is being compared, what kind of outcome was measured, and how the data were collected.

- To compare two independent groups on a continuous outcome, use an independent two-sample t-test. That was Question 1: performance score, standard against new.
- To compare the same units measured twice, use a paired t-test instead. That was Question 2: the new program's hires on day 1 against day 90.
- To compare three or more groups on a categorical outcome, use a chi-squared test of independence. That was Question 3: certification pass rate across all three programs.
- To ask whether two factors act together, use a regression model, because no single named test covers that. Question 4 needed one, with its interaction term read from an F-test.

Before you reach for a test by name, ask those three questions about any new comparison. The right tool then follows from your answers, not from a guess.

Picking the right test is only half the job. Next, you will see what happens when a test's assumptions, like the bell-shaped spread a t-test expects, do not hold.
