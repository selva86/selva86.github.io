---
title: "Long-Term Effects Lesson 2: Novelty and Primacy Effects"
catalog_blurb: "How to tell a decaying lift from a growing one, and why it matters."
description: "Flowcraft's onboarding test shows one metric's lift decay and another's grow across 8 weeks, and the treatment-by-week test that tells which effect is which."
keywords: "novelty effect, primacy effect, treatment effect, treatment-by-week interaction, interaction term, A/B testing, onboarding test, experiment metrics, decaying lift, t-statistic"
post_type: "LESSON"
curriculum_id: "3.90.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "2"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Surrogate-Metrics-and-the-Surrogate-Index.html"
course_prev: "Short-Term-and-Long-Term-Treatment-Effects.html"
---

=== step === cover
## Novelty and Primacy Effects

Today let's understand why the exact same test can show a lift that fades away on one metric, and a lift that grows on another, both at once.

Flowcraft, a project-management SaaS, tests a new multi-step onboarding wizard against its old single-page signup form. 2,000 new signups go through the wizard, the treatment group, and another 2,000 go through the old form, the control group. Flowcraft tracks each group's weekly active-use rate, how often a signed-up user actually opens the product that week, for their first 8 weeks since signup.

Here is that lift, the wizard's active-use rate minus the old form's, week by week.

::widget chart-plotter {"data":[{"x":1,"y":18.0},{"x":2,"y":12.9},{"x":3,"y":9.8},{"x":4,"y":7.8},{"x":5,"y":6.5},{"x":6,"y":4.5},{"x":7,"y":2.9},{"x":8,"y":3.0}],"geoms":["line","point"],"x":"week since signup","y":"active-use lift in points","code":{"line":"ggplot(df, aes(week, lift)) +\n  geom_line()","point":"ggplot(df, aes(week, lift)) +\n  geom_point()"}}

Week 1 opens with the wizard 18.0 points ahead of the old form. By week 8, that gap has fallen all the way to 3.0 points. The wizard is still ahead, but almost all of its early lead is already gone.

=== step === concept
## Why the first week lies in one direction: the novelty effect

That falling line, 18.0 points down to 3.0, has a name: the novelty effect.

Some of week 1's 18.0-point lift comes from curiosity, not from the wizard actually doing a better job of onboarding. A new flow draws attention just because it is new. A signup opens it a little more, pokes around it a little more, simply because they have not seen it before. None of that curiosity has anything to do with whether the wizard is a real improvement.

Once the wizard stops being new, that curiosity has nowhere left to go. The extra clicks it was drawing stop, and the lift drifts down toward whatever the wizard is actually worth once nobody is curious about it anymore. That is the shape you just saw: a lift that starts high and keeps falling, week after week, toward some smaller number it seems to be settling on.

Product teams call this pattern the **novelty effect**: an early lift inflated by curiosity about something merely being new, which fades back out once the new thing stops being new.

=== step === widget
## The completion test: a lift that starts negative and grows

Flowcraft tracks a second metric through the same 8 weeks: weekly task-completion rate, the share of each week's signups who finish setting up their account that week. Here is that same kind of lift, this time for completion.

::widget chart-plotter {"data":[{"x":1,"y":-4.8},{"x":2,"y":-2.2},{"x":3,"y":-0.2},{"x":4,"y":2.5},{"x":5,"y":4.1},{"x":6,"y":8.2},{"x":7,"y":10.5},{"x":8,"y":12.1}],"geoms":["bar","line","point"],"x":"week since signup","y":"completion lift in points","code":{"bar":"ggplot(df, aes(week, lift)) +\n  geom_col()","line":"ggplot(df, aes(week, lift)) +\n  geom_line()","point":"ggplot(df, aes(week, lift)) +\n  geom_point()"}}

Switch between the three views and look at where the week-1 value sits. The wizard's completion rate is actually 4.8 points below the old form's in week 1: new signups finish the multi-step wizard at a lower rate than the old one-page form, at least at first. But that gap does not stay negative. By week 8, the wizard is 12.1 points ahead of the old form on completion.

This lift did the opposite of the active-use lift. Instead of starting high and shrinking toward zero, it started low, even negative, and grew.

=== step === concept
## Why the first week understates in the other direction: the primacy effect

That negative-then-growing shape also has a name: the primacy effect.

The wizard has more steps than the old one-page form. A brand new signup, who has never seen either flow before, naturally takes a little longer and makes a few more missteps working through several screens than filling in one page. So in week 1, completion looks worse on the wizard, purely because it is unfamiliar, not because it is a worse design.

But once a user has been through the wizard, that unfamiliarity stops costing anything. The wizard's extra structure, the steps that break a complicated signup into smaller, clearer pieces, starts to help more than it costs. That is why the completion lift keeps climbing instead of fading: the real effect is positive, but it takes a few weeks to show through once the cost of being unfamiliar wears off.

Product teams call this the **primacy effect**: an early lift understated because the treatment is unfamiliar, which grows into its real size once users have learned it.

=== step === quiz
## Quick check: novelty effect or primacy effect?

A video-streaming app adds a new recommendation carousel to its homepage. Average session time with the carousel is 22% above a user's session time without it in week 1 of the test, then 14% above in week 4, then 6% above by week 10.

Which effect is this?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- A novelty effect: the lift keeps shrinking toward a smaller, real size as the carousel stops being new. ::ok Right. A lift that starts high and keeps falling across weeks, without ever going negative, is the novelty effect, the same shape Flowcraft's active-use lift took: 18.0 points down to 3.0.
- A primacy effect. ::no
- No real effect, just noise. ::no
- A seasonal swing in how much people use the app. ::no A shrinking lift that stays positive the whole way is specifically the novelty effect, not one of these three. It is not a primacy effect, because a primacy effect understates and then grows, the opposite shape. It is not noise, because the lift falls in one steady direction over 10 weeks rather than bouncing around. And nothing here points to a season, since the carousel is live the whole time and only the time since the test started changed.

=== step === concept
## Why comparing two weeks by eye is not enough

Look closely at the active-use lift again: 18.0, 12.9, 9.8, 7.8, 6.5, 4.5, 2.9, then 3.0. Every number falls until the last one, which actually ticks up, from 2.9 to 3.0.

Does that uptick mean the novelty effect reversed in week 8? No. With 2,000 users in each arm every week, a difference of a tenth of a point between two neighbouring weeks is well within ordinary sampling noise: run the exact same test again and plenty of weeks would tick up by that little purely by chance.

That is the trouble with reading any one week, or even one pair of neighbouring weeks, by eye. A single week's number can mislead in either direction. What is needed instead is a trend fitted across every week of the test at once, so one noisy week cannot be mistaken for the whole story.

=== step === concept
## Testing the active-use data for a novelty effect

To test for a novelty effect properly, fit one model across every week of the active-use data at once, instead of eyeballing single weeks. Flowcraft's active-use data has one row per user per week: 2,000 control users and 2,000 treatment users, each followed for 8 weeks.

The model is `rate ~ trt * week`: active-use rate explained by which arm a user is in (`trt`), which week it is (`week`), and their interaction (`trt:week`). The `trt:week` row is the one that matters here. It asks whether the gap between the two arms itself changes as the week number goes up: a coefficient of zero would mean the wizard's effect stays the same size every week, and a negative coefficient would mean that gap shrinks, a little more, with every week that passes.

```r
# Simulate Flowcraft's active-use user-week data and test whether the
# treatment's weekly lift is shrinking, a novelty effect
set.seed(42)
weeks <- 1:8
active_rows <- list()
for (w in weeks) {
  control_rate <- rnorm(2000, mean = 0.50, sd = 0.15)
  treatment_mean <- 0.50 + 0.18 * 0.75^(w - 1)
  treatment_rate <- rnorm(2000, mean = treatment_mean, sd = 0.15)
  active_rows[[w]] <- data.frame(
    week = w,
    trt = rep(c(0, 1), each = 2000),
    rate = c(control_rate, treatment_rate)
  )
}
active_rate_df <- do.call(rbind, active_rows)
nrow(active_rate_df)
#> [1] 32000

fit_active <- lm(rate ~ trt * week, data = active_rate_df)
round(coef(summary(fit_active)), 4)
#>             Estimate Std. Error  t value Pr(>|t|)
#> (Intercept)   0.4986     0.0026 188.5669    0.000
#> trt           0.1744     0.0037  46.6459    0.000
#> week          0.0003     0.0005   0.5129    0.608
#> trt:week     -0.0206     0.0007 -27.7781    0.000
```

32,000 rows in all: 2,000 control users and 2,000 treatment users, followed across 8 weeks. The other three rows are pieces of the baseline, not the question this lesson is asking: the intercept is the fitted control-arm rate at week 0, `trt` is the arm gap at week 0, and `week` is the control arm's own weekly drift. `trt:week` is the only row that says whether that arm gap itself grows or shrinks as the weeks pass, so it is the row to read.

Its estimate is -0.0206, with a t value of -27.7781, about -27.8 once rounded. Negative tells you the direction: the treatment arm's advantage shrinks by a little over 2 percentage points for every week that passes. Far from zero tells you it is not noise. That is a novelty effect, confirmed by a model fit across every week at once instead of a read of any single week.

=== step === concept
## Testing the completion data for a primacy effect

Run the identical test on the completion data: the same formula, `rate ~ trt * week`, fit on Flowcraft's completion user-week data.

```r
# Simulate Flowcraft's completion user-week data and test whether the
# treatment's weekly lift is growing, a primacy effect
set.seed(43)
completion_rows <- list()
for (w in weeks) {
  control_rate <- rnorm(2000, mean = 0.40, sd = 0.15)
  treatment_mean <- 0.40 + (-0.05 + 0.025 * (w - 1))
  treatment_rate <- rnorm(2000, mean = treatment_mean, sd = 0.15)
  completion_rows[[w]] <- data.frame(
    week = w,
    trt = rep(c(0, 1), each = 2000),
    rate = c(control_rate, treatment_rate)
  )
}
completion_rate_df <- do.call(rbind, completion_rows)

fit_completion <- lm(rate ~ trt * week, data = completion_rate_df)
round(coef(summary(fit_completion)), 4)
#>             Estimate Std. Error  t value Pr(>|t|)
#> (Intercept)   0.4010     0.0026 153.4098   0.0000
#> trt          -0.0743     0.0037 -20.1017   0.0000
#> week         -0.0004     0.0005  -0.8159   0.4145
#> trt:week      0.0249     0.0007  34.0130   0.0000
```

The `trt:week` row has flipped sign: +0.0249, with a t value of 34.0130, about 34.0 once rounded. Positive this time, and just as far from zero as the active-use test's -27.8.

Positive means the gap is moving the opposite way: the treatment arm's advantage over control grows by about 2.5 percentage points for every extra week, instead of shrinking. That is a primacy effect, confirmed the same way as the novelty effect in the active-use test: by fitting one trend across every week instead of reading any single one.

=== step === widget
## Reading the test: the null distribution and the p-value

Both tests just leaned on the phrase "far from zero," and far from zero is what makes a result trustworthy instead of a fluke. Here is what that phrase actually means.

If the wizard genuinely had no effect on how the lift moves week to week, the `trt:week` coefficient would come out close to zero, and dividing a small coefficient by its own uncertainty, the standard error, would give a t value close to zero too, give or take some sampling noise. The widget below shows the spread of t values you would see from that noise alone, if the true coefficient really were zero: a null distribution centred on zero, most of its area sitting close in, thinning out fast the further out you go.

::widget null-distribution {"tails": 2, "max": 4, "start": 2.5, "label": "t for the treatment-by-week term"}

The curve above is a generic standard normal, not drawn from Flowcraft's own numbers, and its slider starts at 2.5 standard errors out, already in the thin part of both tails. Flowcraft's own two t values, -27.8 and 34.0, sit so far beyond the widget's own displayed range that dragging the slider all the way to its maximum still leaves a visible tail, and the real test statistics are many times further out than that. A t value this far from zero, in either direction, would essentially never happen if the true coefficient were zero. That is what makes both readings, the shrinking novelty effect and the growing primacy effect, something to trust rather than a roll of the dice.

=== step === quiz
## Your turn: reading a third interaction term

Flowcraft runs the same `rate ~ trt * week` test on a fourth metric. The `trt:week` estimate comes back +0.031, with p < 0.001.

What does that tell you?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A primacy effect: the early week understated the treatment's true gain, which grows as users get past the unfamiliarity. ::ok Right. A positive, significant trt:week term is exactly what the completion test showed: a lift understated at first, then growing into its real size.
- A novelty effect: the early week overstated the treatment's true gain. ::no
- The treatment has no real effect on this metric. ::no
- The lift grows for a while, then reverses and shrinks again later. ::no A positive and significant trt:week estimate only tells you the direction the gap is moving in, growing, not that it reverses or that there is no effect. Growing from an understated start is the primacy effect, the same shape the completion test showed, not a novelty effect, which moves the opposite way, and not nothing, since p < 0.001 rules that out.

=== step === tryit
## Your turn: fit the test on a new metric

Flowcraft also tracks a third metric through the same 8 weeks: signup-speed rate, the share of each week's new signups who finish setting up within one day. This one ran on a smaller slice of the test, 500 users per arm instead of 2,000.

Here is its weekly lift, the wizard's rate minus the old form's, in points.

| Week | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Lift | -2.3 | -0.3 | 2.6 | 3.1 | 4.2 | 7.4 | 6.0 | 12.3 |

It starts negative and ends well above zero, with some weeks dipping and others jumping, same as any single week's number would given sampling noise. Fit the same test used on the last two metrics to find out, with numbers instead of a read by eye, which effect this is.

Complete the code below. The data is already built for you. Write the one line that fits `rate ~ trt * week` on `signup_speed_df`, assign it to `fit_signup`, then print its rounded coefficient table.

```r
# Simulate Flowcraft's signup-speed user-week data (500 users per arm, 8
# weeks) and test whether its weekly lift is shrinking or growing
set.seed(44)
signup_rows <- list()
for (w in weeks) {
  control_rate <- rnorm(500, mean = 0.45, sd = 0.18)
  treatment_mean <- 0.45 + (-0.03 + 0.018 * (w - 1))
  treatment_rate <- rnorm(500, mean = treatment_mean, sd = 0.18)
  signup_rows[[w]] <- data.frame(
    week = w,
    trt = rep(c(0, 1), each = 500),
    rate = c(control_rate, treatment_rate)
  )
}
signup_speed_df <- do.call(rbind, signup_rows)

# Write the line that fits rate ~ trt * week on signup_speed_df, assign it
# to fit_signup, then print round(coef(summary(fit_signup)), 4)

# Press Check when the coefficient table prints.
```
::check {"regex": "(?=[\\s\\S]*fit_signup)(?=[\\s\\S]*lm[(][\\s\\S]*rate)(?=[\\s\\S]*trt[\\s\\S]*[*][\\s\\S]*week)(?=[\\s\\S]*signup_speed_df)(?=[\\s\\S]*summary)", "gate": true, "difficulty": "intermediate", "ok": "Right: trt:week comes back at +0.0177, t = 10.064, positive and far from zero. The early week understated the real effect, the same shape the completion test showed: a primacy effect.", "no": "Write a one-line lm() call: fit_signup <- lm(rate ~ trt * week, data = signup_speed_df), then print round(coef(summary(fit_signup)), 4)."}
::solution
```r
# Fit rate ~ trt * week on signup_speed_df and print its coefficient table
fit_signup <- lm(rate ~ trt * week, data = signup_speed_df)
round(coef(summary(fit_signup)), 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   0.4419     0.0063 70.3766   0.0000
#> trt          -0.0384     0.0089 -4.3274   0.0000
#> week          0.0011     0.0012  0.9005   0.3679
#> trt:week      0.0177     0.0018 10.0640   0.0000
```

`trt:week` comes back positive, +0.0177, with a t value of 10.0640, about 10.1 once rounded, and far enough from zero to trust. Positive and significant is the primacy shape: Flowcraft's own completion test showed this exact move, from a loss in the early weeks to a real, growing gain.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments: Five Puzzling Outcomes Explained](https://doi.org/10.1145/2339530.2339653) - Kohavi, Deng, Frasca, Longbotham, Walker, Xu (2012), KDD 2012. Names the novelty and primacy effects among the puzzling outcomes an online experiment can produce.
- [Online Controlled Experiments and A/B Tests](https://doi.org/10.1007/978-1-4899-7687-1_891) - Kohavi, Longbotham (2017), Encyclopedia of Machine Learning and Data Mining, Springer. A survey entry with its own section on primacy and novelty effects.
- [Focusing on the Long-Term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583) - Hohnhold, O'Brien, Tang (2015), KDD 2015. Tracks how a treatment effect moves with exposure time on real ad experiments.
- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, Tang, Xu (2020), Cambridge University Press. The long-term-effects chapter covers exactly the treatment-by-time interaction test used to tell novelty from primacy.

=== step === complete
## What the two tests told you

Flowcraft ran the same test on two metrics and got two different shapes. Active-use rate opened with an 18.0-point lift that fell to 3.0 points by week 8: a novelty effect, curiosity about something new fading back out. Task-completion rate opened with a 4.8-point loss that grew into a 12.1-point gain by week 8: a primacy effect, early unfamiliarity resolving into a real advantage once users learned the new flow.

Both shapes showed up because of the same test: fit `rate ~ trt * week` across every week at once, and read the sign and size of the `trt:week` coefficient. Negative and far from zero is novelty, a lift shrinking toward its true, smaller size. Positive and far from zero is primacy, a lift growing into its true, larger size.

You can now tell the two apart from how a treatment's weekly lift moves, and you have the one test that confirms which one you are looking at, rather than guessing from a single week's number.

The next lesson in this course picks up a different problem: a surrogate metric, one you can measure quickly, standing in for a result that would otherwise take months to see.
