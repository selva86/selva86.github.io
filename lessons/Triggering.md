---
title: "Experiment Sensitivity Lesson 2: Triggering"
catalog_blurb: "Why restricting analysis to users who could be affected recovers a test's lost power."
description: "Driftwood's Express Checkout button reaches only 15% of visitors, so a real 4 point lift nearly vanishes until the test is restricted to those it could affect."
keywords: "triggering, trigger condition, diluted treatment effect, dilution, A/B testing sensitivity, standard error, z-statistic, statistical power, experiment sensitivity"
post_type: "LESSON"
curriculum_id: "3.50.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "2"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "Heavy-Tailed-Metrics-Capping-and-Trimming.html"
course_prev: "Variance-and-Statistical-Sensitivity.html"
---

=== step === cover
## Triggering

Today let's understand triggering, the one change to how you analyze a test that most often turns an invisible result into an obvious one.

Driftwood is an online store that redesigns its checkout flow by adding a one click Express Checkout button. The button is coded onto the checkout page itself, so it renders there and nowhere else on the site.

20,000 visitors took part in the test, split evenly between Control, who saw the old checkout with no button, and Treatment, who saw the new one. But only a fraction of those visitors ever reach the checkout page, the one place where the two arms could look any different at all.

Here is exactly how big that fraction is.

::widget styled-table {"cols": ["Visitors", "Control", "Treatment"], "rows": [["All visitors", "10,000", "10,000"], ["Reached checkout", "1,500 (15.0%)", "1,500 (15.0%)"]], "title": "The Driftwood checkout funnel"}

Both rows in that table, the 10,000 visitors randomized into each arm and the 1,500 who actually reached checkout, are the two populations this lesson keeps comparing.

=== step === concept
## Why most of a randomized sample never saw the change
::prose-only reasons over the cover's funnel numbers, no new visual needed

The Express Checkout button only exists on the checkout page. So the 8,500 visitors per arm who never make it to checkout see the exact same site in Control and Treatment, from the moment they land to the moment they leave.

Only the 1,500 visitors per arm who do reach checkout are exposed to any difference at all. Whatever the button changes about checkout completion, it can only show up among them, because they are the only visitors for whom Control and Treatment actually differ.

That 15.0% is called the trigger rate: the share of a test's visitors who could ever be affected by the change, because they are the only ones who were ever exposed to it. Restricting a test's analysis to just that group, instead of to everyone who was randomized, is called triggering.

=== step === concept
## Dilution: averaging in the untouched majority

Among the 1,500 triggered visitors per arm, the Express Checkout button does move the needle. Checkout completes for 930 of Control's triggered visitors and 990 of Treatment's, a true lift of 4.00 percentage points.

But that is not the lift you would read off if you averaged over everyone who was randomized, triggered or not. The untouched 8,500 visitors per arm complete checkout at exactly 0% in both arms, since they never reached the page where completion happens, and averaging them in pulls both arms' completion rates down by the same amount.

```r
# Compare the triggered-only completion rate to the full-population one
triggered_control <- 930 / 1500
triggered_treatment <- 990 / 1500
pop_control <- 930 / 10000
pop_treatment <- 990 / 10000

true_lift <- 100 * (triggered_treatment - triggered_control)
diluted_lift <- 100 * (pop_treatment - pop_control)

c(triggered_control = 100 * triggered_control,
  triggered_treatment = 100 * triggered_treatment,
  pop_control = 100 * pop_control,
  pop_treatment = 100 * pop_treatment,
  true_lift = true_lift,
  diluted_lift = diluted_lift)
#>   triggered_control triggered_treatment         pop_control       pop_treatment 
#>                62.0                66.0                 9.3                 9.9 
#>           true_lift        diluted_lift 
#>                 4.0                 0.6
```

Read the last two numbers. The true lift, measured only among the 1,500 who were triggered, is 4.00 points. The diluted lift, measured over all 10,000, is 0.60 points, just 15% as large as the true lift, for the exact same underlying change.

That 15% is not a coincidence. It is the trigger rate itself: the diluted lift always equals trigger rate times true lift, 0.15 x 4.00 = 0.60, exactly. Averaging a real effect over a majority it never touched shrinks it by precisely the share of visitors it did touch.

=== step === widget
## Seeing the lift shrink, by arm

The two numbers from the last step, 4.00 points triggered and 0.60 points diluted, are easiest to see side by side as bars.

::widget chart-plotter {"data": [{"x": "Control", "y": 0.62, "fill": "Triggered only"}, {"x": "Treatment", "y": 0.66, "fill": "Triggered only"}, {"x": "Control", "y": 0.093, "fill": "All visitors"}, {"x": "Treatment", "y": 0.099, "fill": "All visitors"}], "geoms": ["bar"], "x": "Arm", "y": "Completion rate", "code": {"bar": "ggplot(df, aes(x = arm, y = completion_rate, fill = scope)) +\n  geom_col(position = \"dodge\")"}}

The two "Triggered only" bars sit visibly apart, 62% against 66%. The two "All visitors" bars sit almost on top of each other, 9.3% against 9.9%. Both pairs describe the exact same underlying change. The gap only looks large or nearly invisible depending on which population you average it over.

=== step === quiz
## Quick check: computing dilution

A different test triggers 25% of its visitors, and among those triggered visitors the true lift is 8.00 percentage points. What is the diluted lift, measured over all of that test's visitors?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- 8.00 percentage points ::no
- 2.00 percentage points ::ok Right. The diluted lift is always trigger rate times true lift: 0.25 x 8.00 = 2.00.
- 32.00 percentage points ::no
- 7.75 percentage points ::no Dilution is a multiplication, not a subtraction or a division. The diluted lift is trigger rate times true lift, 0.25 x 8.00 = 2.00, not 8.00 divided by 0.25 (32.00), and not 8.00 minus 0.25 (7.75). Keeping the true lift unchanged at 8.00 ignores dilution entirely, and overstates what the full population would actually show.

=== step === concept
## Standard error and z: triggered-only versus full-population

A 4.00 point lift sounds solid, and a 0.60 point lift sounds like nothing. But "sounds like" is not a statistical argument. The real test is whether a lift clears its standard error by enough to call it real.

For a lift between two proportions, the standard error is

\( SE = \sqrt{\dfrac{p_1(1-p_1)}{n_1} + \dfrac{p_2(1-p_2)}{n_2}} \)

where \( p_1 \) and \( p_2 \) are the two completion rates and \( n_1 \) and \( n_2 \) are the two sample sizes behind them. The z-statistic is the lift divided by that standard error, \( z = \dfrac{p_2 - p_1}{SE} \), and the usual two-sided cutoff for calling a result significant is z past 1.96.

```r
# Standard error and z for the lift, triggered-only vs full population
p1_t <- 0.62; p2_t <- 0.66; n_t <- 1500
se_t <- sqrt(p1_t * (1 - p1_t) / n_t + p2_t * (1 - p2_t) / n_t)
z_t <- (p2_t - p1_t) / se_t

p1_p <- 0.093; p2_p <- 0.099; n_p <- 10000
se_p <- sqrt(p1_p * (1 - p1_p) / n_p + p2_p * (1 - p2_p) / n_p)
z_p <- (p2_p - p1_p) / se_p

data.frame(
  scope = c("Triggered only", "All visitors"),
  se_points = round(100 * c(se_t, se_p), 2),
  z = round(c(z_t, z_p), 2)
)
#>            scope se_points    z
#> 1 Triggered only      1.75 2.28
#> 2   All visitors      0.42 1.44
```

On the triggered-only row, n is only 1,500 per arm, so the standard error comes out to a relatively large 1.75 points. But the lift it has to clear is the full 4.00 points, so z = 4.00 / 1.75 = 2.28, past the 1.96 cutoff.

On the full-population row, n is 10,000 per arm, so the standard error shrinks to 0.42 points, smaller than before. But the lift it has to clear has shrunk even more, down to 0.60 points, so z = 0.60 / 0.42 = 1.44, below the cutoff.

The underlying change is identical in both rows. Restricted to the 15.0% it could ever reach, it is detectable. Diluted across the other 85%, it is not.

=== step === concept
## How to actually trigger an analysis: filter before you test

Everything so far assumed you already had the triggered-only numbers, 930 out of 1,500 for Control and 990 out of 1,500 for Treatment. Getting those numbers out of raw data is one mechanical step: filter to the trigger condition's rows before you compute anything.

Here is that step on a small table of visitors, one row per visitor, with a column for which arm they were in, whether they reached checkout, and whether they completed it.

```r
# Build a small table of visitors and filter to those who reached checkout
set.seed(12)
visitors <- data.frame(
  arm = rep(c("Control", "Treatment"), each = 6),
  reached_checkout = sample(c(TRUE, FALSE), 12, replace = TRUE, prob = c(0.6, 0.4)),
  completed = NA
)
visitors$completed <- visitors$reached_checkout &
  sample(c(TRUE, FALSE), 12, replace = TRUE, prob = c(0.5, 0.5))

visitors
#>          arm reached_checkout completed
#> 1    Control             TRUE     FALSE
#> 2    Control            FALSE     FALSE
#> 3    Control            FALSE     FALSE
#> 4    Control             TRUE     FALSE
#> 5    Control             TRUE     FALSE
#> 6    Control             TRUE      TRUE
#> 7  Treatment             TRUE      TRUE
#> 8  Treatment            FALSE     FALSE
#> 9  Treatment             TRUE     FALSE
#> 10 Treatment             TRUE      TRUE
#> 11 Treatment             TRUE     FALSE
#> 12 Treatment            FALSE     FALSE

# Keep only the rows where the visitor reached checkout
triggered <- visitors[visitors$reached_checkout, ]
triggered
#>          arm reached_checkout completed
#> 1    Control             TRUE     FALSE
#> 4    Control             TRUE     FALSE
#> 5    Control             TRUE     FALSE
#> 6    Control             TRUE      TRUE
#> 7  Treatment             TRUE      TRUE
#> 9  Treatment             TRUE     FALSE
#> 10 Treatment             TRUE      TRUE
#> 11 Treatment             TRUE     FALSE

# Completion rate by arm, among triggered visitors only
tapply(triggered$completed, triggered$arm, mean)
#>   Control Treatment 
#>      0.25      0.50
```

This toy table is small enough to read by eye, twelve made up visitors rather than Driftwood's real 20,000. But the mechanics are exactly the ones that produced the 930 and 990 you saw earlier: keep only the rows where `reached_checkout` is TRUE, then compute the rate by arm. Never the other way around: filtering on anything decided after you already know who completed is a different and far more dangerous move.

=== step === concept
## What makes a trigger condition valid
::prose-only contrasts two trigger conditions already stated in words, no new visual needed

"Reached checkout" is not the only condition you could filter on, but it happens to be a valid one. A trigger condition is valid when a visitor could reach it the same way under either arm, and when it is fixed before any outcome is known.

"Reached the checkout page" qualifies on both counts. The checkout page loads identically for Control and Treatment, so reaching it has nothing to do with which arm a visitor is in. And reaching it happens before completion is decided, so it says nothing about the outcome you are about to measure.

Compare that to "clicked the Express Checkout button." That condition does not even exist in Control, since Control's checkout page has no such button to click. There is no way to ask which Control visitors would have clicked it, so there is no valid comparison to make.

Or compare it to "completed checkout" itself. That is the very outcome the test is measuring. Filtering to only the visitors who completed, before asking whether completion differs by arm, would make the comparison meaningless by construction.

=== step === concept
## The check that catches an invalid trigger: comparing trigger rates between arms
::prose-only points back to the cover's equal 15.0% trigger rates as the passing case

There is a simple, mechanical way to catch a trigger condition that has gone wrong, before you even look at the outcome: compare the trigger rate itself between Control and Treatment.

A valid trigger condition's rate comes out close in both arms, since randomization alone decides who meets it. That is exactly what Driftwood's checkout funnel showed: 15.0% of Control and 15.0% of Treatment reached checkout, as close as two independently randomized counts of 1,500 out of 10,000 should be.

A trigger rate that differs noticeably between arms is a warning sign. It means the treatment itself is changing who counts as triggered, the same contamination problem as filtering on the button click itself, and it breaks the comparison before you have even measured an outcome.

=== step === widget
## Two trigger conditions, compared

Driftwood actually has two candidate trigger conditions on the table: reaching the checkout page, and clicking the Express Checkout button itself. Side by side, only one of them is valid.

::widget styled-table {"cols": ["Trigger condition", "Control rate", "Treatment rate", "Valid"], "rows": [["Reached checkout page", "15.0%", "15.0%", "Yes"], ["Clicked Express Checkout button", "Not applicable", "9.0%", "No"]], "title": "Two candidate trigger conditions for Driftwood"}

"Reached checkout page" comes out at 15.0% in both arms, the equal rate a valid trigger condition should have. "Clicked Express Checkout button" cannot even be measured in Control, since the button does not exist there, and in Treatment only 9.0% of visitors click it. There is no Control rate to compare that 9.0% against, which alone rules it out as a trigger condition.

=== step === quiz
## Closing quiz: spot the valid trigger condition

A food delivery app adds a live countdown timer that only shows on its order-tracking screen. Which of these is a valid trigger condition for analyzing that test?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Watched the countdown for over 5 seconds ::no
- Reached the order-tracking screen ::ok Right. The order-tracking screen loads the same way for every user in both arms, and reaching it is decided before anyone knows whether the order gets rated or how long anyone watches anything.
- Completed the order ::no
- Rated the delivery five stars ::no None of the other three works. Watching the countdown for over 5 seconds cannot even be defined in Control, which has no countdown to watch. Completing the order is the very outcome the test is measuring, not a condition for who gets compared. Rating the delivery five stars happens well after the order, far downstream of the change. Reaching the order-tracking screen is the only one of the four a user could reach the same way under either arm, decided before any outcome is known.

=== step === tryit
## Your turn: compute the standard error and z for new numbers

A different test triggers 20% of its visitors, 2,000 per arm out of 10,000. Among those triggered visitors, completion is 50% in Control and 55% in Treatment.

p1 and p2 are those two triggered completion rates, and n is the number of triggered visitors per arm. Compute se and z the same way as before, and check whether z clears 1.96.

```r
# p1 and p2 are the triggered completion rates for Control and
# Treatment in this new case, and n is the number of triggered
# visitors per arm.
p1 <- 0.50
p2 <- 0.55
n <- 2000

# Compute se = sqrt(p1*(1-p1)/n + p2*(1-p2)/n)
# Then z = (p2 - p1) / se
# Two lines. Press Check when you have them.
```
::check {"regex": "se\\s*<-\\s*sqrt[(]\\s*p1\\s*[*]\\s*[(]\\s*1\\s*-\\s*p1[)]\\s*/\\s*n\\s*[+]\\s*p2\\s*[*]\\s*[(]\\s*1\\s*-\\s*p2[)]\\s*/\\s*n[\\s\\S]*z\\s*<-\\s*[(]\\s*p2\\s*-\\s*p1[)]\\s*/\\s*se", "gate": true, "difficulty": "intermediate", "ok": "Right: se is 1.58 points and z is 3.17, well past 1.96. This case has a higher trigger rate, 20% against Driftwood's 15.0%, and a bigger lift too, so even diluted across all 10,000 visitors it would clear the bar: 0.20 x 5.00 = 1.00 point.", "no": "Use the same se and z formulas as the standard error step: se <- sqrt(p1*(1-p1)/n + p2*(1-p2)/n), then z <- (p2-p1)/se."}
::solution
```r
# Compute se and z for the new case, then round both for reading
p1 <- 0.50
p2 <- 0.55
n <- 2000

se <- sqrt(p1 * (1 - p1) / n + p2 * (1 - p2) / n)
z <- (p2 - p1) / se
round(100 * se, 2)
#> [1] 1.58
round(z, 2)
#> [1] 3.17
```

se comes out to 1.58 points and z to 3.17, well past 1.96. This case's trigger rate is 20%, so the diluted population-level lift is 0.20 x 5.00 = 1.00 point, the same dilution rule as before applied to a different test.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985). Cambridge University Press. Includes a chapter titled "Triggering for Improved Sensitivity," covering the diluted-effect problem this lesson works through by hand.
- Xu, Y., Chen, N., Fernandez, A., Sinno, O., and Bhasin, A. (2015). [From Infrastructure to Culture: A/B Testing Challenges in Large Scale Social Networks](https://doi.org/10.1145/2783258.2788602). Proceedings of the 21st ACM SIGKDD International Conference on Knowledge Discovery and Data Mining. An account of the experimentation platform and the engineering challenges of running reliable A/B tests at LinkedIn's social network scale.
- Dmitriev, P., Gupta, S., Kim, D. W., and Vaz, G. (2017). [A Dirty Dozen: Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments](https://doi.org/10.1145/3097983.3098024). KDD 2017. Catalogs twelve common ways an experiment's measured metric movement can mislead, including heterogeneous effects across subgroups and the choice between conditional and unconditional funnel metrics, the same family of measurement choice this lesson's trigger condition belongs to.
- Kohavi, R., and Longbotham, R. (2017). [Online Controlled Experiments and A/B Testing](https://doi.org/10.1007/978-1-4899-7687-1_891). Encyclopedia of Machine Learning and Data Mining. General reference for the standard-error and z-statistic machinery this lesson's sensitivity argument rests on.

=== step === complete
## Recap: what triggering recovers, and the rule for a valid trigger condition

Driftwood's Express Checkout button produced a true 4.00 point lift among the 1,500 visitors per arm who ever saw it, with z = 2.28, past the usual 1.96 cutoff. Averaged over all 10,000 visitors per arm instead, the same change showed up as 0.60 points, with z = 1.44, below the cutoff. One true effect, visible restricted and invisible diluted.

Restricting a test's analysis to the triggered rows recovers that visibility, but only when the trigger condition is chosen correctly: reachable the same way under either arm, and fixed before any outcome is known. Checking that the trigger rate itself comes out close between arms is the mechanical way to confirm it.

Of everything that can make a test more sensitive, triggering is often the single largest win available, and it costs nothing but a filter applied before you compute a single rate.
