---
title: "Survival and Event History Analysis Lesson 5: Time-Varying Covariates in Survival Analysis"
catalog_blurb: "How treating a mid-study upgrade as a baseline trait manufactures a spurious effect."
description: "A subscriber who upgrades partway through needs the counting-process layout, or the Cox model manufactures a hazard ratio near half the real cancellation risk."
keywords: "time-varying covariate, counting-process layout, Surv start stop event, Cox model, immortal time bias, hazard ratio, survival analysis, R"
post_type: "LESSON"
curriculum_id: "4.140.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "5"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_next: "Parametric-Survival-Models-and-When-to-Prefer-Them"
course_prev: "Checking-Proportional-Hazards-and-What-to-Do-Instead"
---

=== step === cover
## Time-Varying Covariates in Survival Analysis

Today let's understand how to handle a covariate whose value can change partway through a subscriber's follow-up.

A software company has 1,000 subscribers and follows each one for up to 36 months. Follow-up ends when a subscriber cancels, which is the event. If the 36 months run out while the subscriber is still subscribed, that subscriber is censored.

Most of these subscribers stay on the company's standard plan for their entire subscription. But some of them upgrade to a premium support plan, and not on the same day. One subscriber might upgrade in month 2, another in month 14, another not at all.

Here is the timeline of one such subscriber, in two steps.

::widget process-flow {"steps":[{"title":"Month 0: signs up","sub":"starts on the standard support plan"},{"title":"Some month later: upgrades","sub":"switches to premium support, partway through the subscription"}]}

The upgrade is the step that matters. Before it, this subscriber is not on premium support. After it, they are. So the question "is this subscriber on premium support?" has two different true answers on one timeline, depending on which month you ask about.

=== step === concept
## A covariate that is not fixed at baseline

A covariate like a patient's sex, or which treatment arm they were randomized to, is fixed the moment they enroll. It is one value, decided before follow-up starts, and it stays that value for the whole time you watch them. Call that a baseline covariate: known and fixed at time zero.

Premium-support status is not like that. Every subscriber starts at 0, not on premium support, because nobody has upgraded before they sign up. For some subscribers the value later switches to 1, at their upgrade month. Call this a time-varying covariate: its value can change during follow-up, at a month you can point to in the data.

That difference matters because an ordinary Cox model call expects one row per subscriber, and one row can only hold one value of premium.

Here is the cohort of 1,000 subscribers built in R, with four of them pulled out to make that problem concrete.

```r
# Build the cohort of 1,000 subscribers, and look at four of them by hand
set.seed(42)
n <- 1000
event_time <- rexp(n, rate = 0.03)
final_time <- pmin(event_time, 36)
event <- as.integer(event_time <= 36)

candidate <- rbinom(n, 1, 0.5)
would_upgrade_at <- runif(n, 3, 18)
upgraded <- as.integer(candidate == 1 & would_upgrade_at < final_time)
upgrade_time <- ifelse(upgraded == 1, would_upgrade_at, NA)

cohort <- data.frame(id = 1:n, final_time = final_time, event = event,
                      upgraded = upgraded, upgrade_time = upgrade_time)

four <- cohort[c(1, 38, 720, 155), ]
four$final_time <- round(four$final_time, 1)
four$upgrade_time <- round(four$upgrade_time)
print(four, row.names = FALSE)
#>  id final_time event upgraded upgrade_time
#>   1        6.6     1        0           NA
#>  38       11.7     1        1            6
#> 720       13.3     1        1           11
#> 155       36.0     0        1           15
```

Subscriber 1 never upgrades, so premium = 0 is true for their whole 6.6 months. But look at subscriber 38. They upgrade in month 6 and are followed to month 11.7. A single row for them has to pick one premium value, 0 or 1, for all 11.7 months.

Neither value is true for all of those months. Premium was 0 for the five and a half months before the upgrade, and 1 for the months after it. Subscribers 720 and 155 have the same problem, at upgrade months 11 and 15.

=== step === concept
## The counting-process layout: one row per interval per subject
::prose-only the counting-process layout is defined in words and a small worked table here; the full build in R happens next step

Fix the one-value problem by changing the unit of the data from one row per subscriber to one row per interval per subscriber. An interval is a stretch of time during which the covariate holds exactly one value, with two edges: start, the month it begins, and stop, the month it ends. The moment premium would have to change, the current interval ends and a new one begins.

A subscriber who never upgrades needs only one interval, because premium never changes for them. Their single row runs from month 0 to their final month, with premium = 0 throughout and event set to what happened to them.

A subscriber who upgrades needs two intervals. Take a subscriber who upgrades in month 9 and is followed to month 14. Their first row runs from month 0 to month 9 with premium = 0, because they were not on premium support for those nine months.

Their second row runs from month 9 to month 14 with premium = 1, because they were on premium support for those five months. Say this subscriber cancels at month 14. Only the event column of the second row records the cancellation, because their follow-up ends in that interval.

| start | stop | premium | event |
|---|---|---|---|
| 0 | 9 | 0 | 0 |
| 9 | 14 | 1 | 1 |

This is the counting-process layout. In R, you read it with Surv(start, stop, event), which takes three arguments instead of the two you would use with a one-row-per-subject table. The start and stop columns mark the edges of one interval. The event column is 1 only on the row where follow-up ends in cancellation. It is 0 everywhere else, including on a row that ends only because the covariate changed. You fit the model as coxph(Surv(start, stop, event) ~ premium, data = cp). You still write one formula with the same premium column, just spread across more rows than there are subscribers.

=== step === concept
## Building the counting-process table in R

That two-row example used clean, round numbers to make the rule easy to see. Real subscriber data is messier, so here are six subscribers pulled from the cohort, one row each, as a one-row-per-subject table would hold them.

```r
# Pull six real subscribers out of the cohort, one row per subscriber
six <- cohort[c(1, 2, 3, 4, 132, 899), c("id", "final_time", "event", "upgraded", "upgrade_time")]
six$final_time <- round(six$final_time, 1)
six$upgrade_time <- round(six$upgrade_time)
print(six, row.names = FALSE)
#>  id final_time event upgraded upgrade_time
#>   1        6.6     1        0           NA
#>   2       22.0     1        0           NA
#>   3        9.4     1        0           NA
#>   4        1.3     1        0           NA
#> 132       16.2     1        1            7
#> 899       36.0     0        1           12
```

::widget styled-table {"cols":["id","final_time","event","upgraded","upgrade_time"],"rows":[[1,6.6,1,0,"-"],[2,22.0,1,0,"-"],[3,9.4,1,0,"-"],[4,1.3,1,0,"-"],[132,16.2,1,1,7],[899,36.0,0,1,12]],"title":"Six subscribers, one row per subscriber","note":"upgraded is 1 for the two who switch to premium support. upgrade_time gives the month of the switch, and shows a dash where there is no switch."}

Subscribers 1 through 4 never upgrade, so one row each is already correct: premium is 0 for their whole follow-up. Subscribers 132 and 899 cannot take a single true premium value. Subscriber 132 upgrades in month 7 and cancels in month 16.2. Subscriber 899 upgrades in month 12 and is still subscribed when the 36-month window ends, so they are censored rather than cancelled.

Split just those two into intervals, the same way.

```r
# Restructure these same six subscribers into one row per interval
cp_rows <- list()
for (i in seq_len(nrow(six))) {
  s <- six[i, ]
  if (s$upgraded == 0) {
    cp_rows[[length(cp_rows) + 1]] <- data.frame(id = s$id, start = 0, stop = s$final_time, premium = 0, event = s$event)
  } else {
    cp_rows[[length(cp_rows) + 1]] <- data.frame(id = s$id, start = 0, stop = s$upgrade_time, premium = 0, event = 0)
    cp_rows[[length(cp_rows) + 1]] <- data.frame(id = s$id, start = s$upgrade_time, stop = s$final_time, premium = 1, event = s$event)
  }
}
cp_six <- do.call(rbind, cp_rows)
print(cp_six, row.names = FALSE)
#>  id start stop premium event
#>   1     0  6.6       0     1
#>   2     0 22.0       0     1
#>   3     0  9.4       0     1
#>   4     0  1.3       0     1
#> 132     0  7.0       0     0
#> 132     7 16.2       1     1
#> 899     0 12.0       0     0
#> 899    12 36.0       1     0
```

::widget styled-table {"cols":["id","start","stop","premium","event"],"rows":[[1,0,6.6,0,1],[2,0,22.0,0,1],[3,0,9.4,0,1],[4,0,1.3,0,1],[132,0,7,0,0],[132,7,16.2,1,1],[899,0,12,0,0],[899,12,36.0,1,0]],"title":"The same six subscribers, one row per interval","note":"Subscribers 132 and 899 now carry two rows each. Subscribers 1 through 4 keep their single row, because premium never changes for them."}

Subscriber 132 now has two rows. The first runs from 0 to 7 with premium = 0 and event = 0, because nothing happened at month 7 except the upgrade. The second runs from 7 to 16.2 with premium = 1 and event = 1, because that is where they cancel. Subscriber 899 follows the same pattern, from 0 to 12 with premium = 0 and then from 12 to 36 with premium = 1. Their event stays 0 because they are still subscribed when the window closes.

Do this for all 1,000 subscribers and you have the full counting-process table a correct model needs.

=== step === quiz
## Quick check: reading the counting-process table

In the counting-process table, which pair of rows belongs to the subscriber who upgrades in month 12 and is censored at month 36?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- One row, 0 to 36, with premium = 1 for the entire stretch. ::no
- Two rows: 0 to 12 with premium = 0 and event = 0, then 12 to 36 with premium = 1 and event = 0. ::ok Exactly right. Premium is 0 until the upgrade in month 12, then 1 from month 12 to month 36, where this subscriber is censored, not cancelled.
- Two rows split at month 18, the midpoint of their 36 months: 0 to 18 with premium = 0, then 18 to 36 with premium = 1. ::no You split at the subscriber's upgrade month, not at the midpoint of their follow-up. This subscriber upgrades in month 12, so the first row ends there and the second begins there, not at month 18. And a single row with premium = 1 for all 36 months would credit them with premium support for the 12 months before they upgraded, which is the mistake the counting-process layout exists to prevent.

=== step === concept
## Fitting the correct Cox model on the full cohort

The rule you applied to six subscribers also applies to the full cohort of 1,000. With all of them in the table, you can answer whether premium support changes the cancellation hazard.

Out of the 1,000 subscribers, 406 upgrade to premium support at some point. Each of those 406 contributes two rows to the counting-process table, one before the upgrade and one after. The other 594 contribute one row each. That puts the full table at 1,406 rows. It has more rows than subscribers because each row is an interval, built the same way as for the six.

```r
# Build the counting-process table for all 1,000 subscribers, and fit the Cox model on it
library(survival)

build_cp <- function(df) {
  rows <- list()
  for (i in seq_len(nrow(df))) {
    r <- df[i, ]
    if (r$upgraded == 0) {
      rows[[length(rows) + 1]] <- data.frame(start = 0, stop = r$final_time, premium = 0, event = r$event)
    } else {
      rows[[length(rows) + 1]] <- data.frame(start = 0, stop = r$upgrade_time, premium = 0, event = 0)
      rows[[length(rows) + 1]] <- data.frame(start = r$upgrade_time, stop = r$final_time, premium = 1, event = r$event)
    }
  }
  do.call(rbind, rows)
}

cp <- build_cp(cohort)
nrow(cp)
#> [1] 1406

correct_fit <- coxph(Surv(start, stop, event) ~ premium, data = cp)
print(summary(correct_fit)$coefficients)
#>               coef exp(coef)   se(coef)         z  Pr(>|z|)
#> premium 0.05505395  1.056598 0.09448316 0.5826853 0.5601052
```

Read the coefficient row as you would for any Cox model. exp(coef) is the hazard ratio, 1.057. At the same month, a subscriber on premium support has 1.057 times the cancellation hazard of a subscriber who is not. That ratio is so close to 1 that there is practically no difference, and p = 0.56 is nowhere near small enough to call the difference real.

That result should not surprise you. The cohort was simulated with no true premium effect: every subscriber has the same constant 0.03 monthly cancellation hazard, on premium support or not. The correct model, fit on the correct layout, found what was built into the data, which is no effect.

=== step === concept
## The mistake: assigning the eventual value to time zero

Now go back to one row per subscriber, the shape you just replaced with the counting-process layout. This time, fill in premium in a tempting way: label a subscriber 1 if they upgrade to premium support at any point in their follow-up, and 0 if they never do. Call this column premium_ever.

premium_ever marks the same 406 subscribers who upgrade in the correct model, and every subscriber keeps the same final_time and event. Only the row shape changes. You have one row per subscriber instead of one row per interval, and premium_ever is credited back to time zero for the whole follow-up.

```r
# Build a one-row-per-subject table, label each subscriber by their eventual premium status, and fit a Cox model on it
naive <- data.frame(time = cohort$final_time, event = cohort$event, premium_ever = cohort$upgraded)
naive_fit <- coxph(Surv(time, event) ~ premium_ever, data = naive)

cat("Counting-process layout (the same cohort, same model as above):\n")
print(summary(correct_fit)$coefficients)

cat("\nBaseline assignment (the naive table):\n")
print(summary(naive_fit)$coefficients)
#> Counting-process layout (the same cohort, same model as above):
#>               coef exp(coef)   se(coef)         z  Pr(>|z|)
#> premium 0.05505395  1.056598 0.09448316 0.5826853 0.5601052
#> 
#> Baseline assignment (the naive table):
#>                   coef exp(coef)   se(coef)         z     Pr(>|z|)
#> premium_ever -0.672297 0.5105345 0.08500839 -7.908596 2.603073e-15
```

Read the naive coefficient row the way you read any Cox model. exp(coef) is 0.511. On the face of it, a subscriber labeled premium_ever = 1 has roughly half, 0.511 times, the cancellation hazard of one labeled 0, and p = 2.6e-15 looks about as far from chance as a p-value gets.

Put the two rows side by side and the result is strange. Both models are fit on the same 1,000 subscribers, the same upgrades, the same cancellations. The counting-process model found a hazard ratio of 1.057, no real effect.

The naive model, with one row per subscriber, finds 0.511, so premium support appears to roughly halve the cancellation hazard. The data is identical both times, so something in the naive table is manufacturing an effect that is not in the data.

=== step === concept
## Immortal time bias: where the spurious benefit comes from

The naive model's 0.511 is not a different, more sensitive way of measuring the same thing the correct model measured. It is wrong, and the mechanism that makes it wrong is called immortal time bias.

To be labeled premium_ever = 1, a subscriber first has to survive, uncancelled, all the way to their upgrade month. In this cohort that upgrade month has a median of 9.4 months. A subscriber who cancels before reaching their upgrade month is never labeled premium_ever = 1, no matter how close they came.

The naive table ignores that requirement. It applies premium_ever = 1 to a subscriber's entire follow-up from month zero, including the months before they upgraded. Take a subscriber whose upgrade month is 9. The naive table counts all nine of those pre-upgrade months as premium time. That subscriber could not have cancelled under the premium label during those months, because surviving them is what earned the label. Those months are immortal: nobody counted as premium during them can cancel in them.

That borrowed stretch of guaranteed survival is doing all the work. To see it, add up the cancellations and the months of follow-up that the naive table assigns to each group. Divide the cancellations by the months and you get the rate for each group, in events per person-month.

::widget chart-plotter {"data":[{"x":"naive premium","y":0.0184},{"x":"naive other","y":0.0361}],"geoms":["bar","point"],"x":"group","y":"rate"}

The rate for the naive premium group is 0.0184 events per person-month, roughly half the 0.0361 for the naive other group. That is the same roughly-half gap the hazard ratio of 0.511 reported. But premium support is not protecting anyone. The gap is immortal time, borrowed from before the upgrade happened, sitting inside a group that was never at risk of cancelling under that label during those borrowed months.

=== step === quiz
## Quick check: why the naive grouping looks protective

Why does the naive premium_ever grouping make premium support look protective in this cohort, when the simulation builds in no true premium effect?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Subscribers can only enter the premium group by first surviving, uncancelled, to their own upgrade month, and the naive table then counts that guaranteed survival time as premium time starting at month zero. ::ok Exactly. That borrowed stretch of guaranteed survival, counted as premium time when it never was, is immortal time bias. It is why the naive premium rate comes out at roughly half the rate of the other group, even though the data holds no real premium effect.
- The premium group happens to be a larger sample, which inflates how significant the result looks. ::no
- Subscribers who upgrade to premium support are probably just more satisfied customers, so they would cancel less anyway. ::no Sample size alone does not push a hazard ratio in one direction, and the simulation gives upgraders no different underlying cancellation hazard. Every subscriber shares the same constant 0.03 monthly hazard, whatever their premium status. The whole gap comes from counting the pre-upgrade months of each premium subscriber as premium time. Those are months the subscriber had to survive just to earn the label.

=== step === tryit
## Your turn: confirm the size of the bias yourself

You already have the rates for the two naive groups, 0.0184 and 0.0361 events per person-month. You do not have to take those on faith. The naive table already holds time, event, and premium_ever for every subscriber. Group it by premium_ever, sum time and event within each group, then divide, and you get the same two numbers yourself.

```r
# naive holds one row per subscriber: time, event, and premium_ever.
# Group naive by premium_ever, sum the time column and the event
# column within each group, then divide each group's event sum by
# its own time sum to get its rate, in events per person-month.
# A few lines. Press Check when you have it.
```
::check {"regex": "premium_ever[\\s\\S]*sum[\\s\\S]*\\/", "gate": true, "difficulty": "intermediate", "ok": "Right. The naive table gives 0.0184 events per person-month for the group labeled premium_ever = 1, and 0.0361 for the group labeled premium_ever = 0. That is the exact gap behind the hazard ratio of 0.511.", "no": "Group naive by premium_ever and sum the time and event columns within each group. Then, for each group, divide the event sum by the time sum. aggregate(cbind(time, event) ~ premium_ever, data = naive, sum) does the grouping and summing in one call."}
::solution
```r
# Group the naive table by premium_ever, sum time and event, and divide to get each group's rate
totals <- aggregate(cbind(time, event) ~ premium_ever, data = naive, sum)
totals$rate <- totals$event / totals$time
totals
#>   premium_ever     time event       rate
#> 1            0 11593.80   418 0.03605374
#> 2            1 11303.37   208 0.01840160
```

=== step === concept
## References
::prose-only a closing list of sources, no visual needed

- [Modeling Survival Data: Extending the Cox Model](https://doi.org/10.1007/978-1-4757-3294-8) - Therneau and Grambsch (2000), Springer. The chapter on time-dependent covariates and the counting-process form is the source of the Surv(start, stop, event) layout you used.
- [Using Time Dependent Covariates and Time Dependent Coefficients in the Cox Model](https://cran.r-project.org/web/packages/survival/vignettes/timedep.pdf) - Therneau, the "timedep" vignette of the R survival package. It covers the same counting-process construction, written directly for that package.
- [Time-dependent covariates in the Cox proportional-hazards regression model](https://doi.org/10.1146/annurev.publhealth.20.1.145) - Fisher and Lin (1999), Annual Review of Public Health 20, 145-157.
- [Immortal time bias in pharmacoepidemiology](https://doi.org/10.1093/aje/kwm324) - Suissa (2008), American Journal of Epidemiology 167(4), 492-499. The paper that names the bias the naive model fell into above.

=== step === complete
## Recap: the counting-process layout, and what's next

You can now spot a covariate that changes during follow-up, and you know what to do about it.

- A baseline covariate is fixed at time zero and never changes. A time-varying covariate, like premium-support status here, can switch value during follow-up, and a one-row-per-subject table cannot give it a single true value.
- The fix is the counting-process layout, with one row per interval per subject. The start and stop columns mark the edges of each interval, and Surv(start, stop, event) ~ premium reads the layout directly. Fit on that layout, the correct hazard ratio for this cohort came out at 1.057, no real premium effect, exactly as the simulation was built.
- The layout exists to stop you from crediting a subscriber's eventual status back to time zero. Here that mistake manufactured a hazard ratio of 0.511 from a cohort with no true premium effect anywhere in it, so premium support looked like it nearly halved the cancellation hazard.
- That mistake is called immortal time bias: time a subscriber had to survive just to earn a label gets miscounted as time that already carried the label.

Next time you see a covariate recorded as present or absent for a subject's whole record, such as a treatment, a diagnosis or a promotion, ask when it started. If the answer is not time zero for everyone, reach for the counting-process layout before you reach for coxph().

In the next lesson you will move on from the unspecified baseline hazard of the Cox model to parametric survival models, and see when fitting one buys you something the Cox model cannot.
