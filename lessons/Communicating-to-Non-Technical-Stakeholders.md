---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "7"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "The-Experiment-Readout.html"
course_next: "Experiment-Review-and-Launch-Criteria.html"
curriculum_id: "3.100.7"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 7: Communicating to Non-Technical Stakeholders"
catalog_blurb: "How to report one statistical result honestly to three different readers."
description: "Larkspur's onboarding test lifts active minutes by 3.24, but the interval still dips below the 5-minute bar. Write that result honestly for three readers."
keywords: "communicating results to stakeholders, reporting statistics to non-technical audiences, effect size reporting, confidence interval reporting, p-value misinterpretation, data storytelling, honest reporting, overclaiming results, executive summary of a test, product manager data communication"
mathjax: false
webr: true
---

=== step === cover
## Communicating to Non-Technical Stakeholders

Today let's understand how to write up one statistical result so that an engineer, a product manager and an executive can each read it and know exactly what it does and does not prove.

Larkspur, a project-management SaaS, tested a quick-start onboarding checklist against its old onboarding flow. 600 new sign-ups went through each version, and Larkspur measured how many minutes each one spent actively using the product in their first week. The checklist group averaged 41.28 minutes against 38.04 minutes for the old flow, a lift of 3.24 minutes.

Here are four sentences an analyst at Larkspur could send about that one result.

::widget report-four-ways {"studies":[{"label":"Larkspur quick-start test","outcome":"week-1 active minutes","unit":"minutes","n1":600,"n2":600,"m1":38.04,"m2":41.28,"sd":22,"mcid":5}],"start":0}

All four of them describe the exact same test.

=== step === concept
## Who reads a result, and what they do with it
::prose-only the point is naming the three readers and their decisions, before any numbers get written up

A single test result rarely stays with the person who ran it. It gets passed on, and different people read it for different reasons.

An engineer reads it to decide whether the measurement and the method behind it are sound enough to build on. They want to know how the lift was measured, how big the groups were, and whether the arithmetic holds up if they redo it themselves.

A product manager reads it to decide what to do next: ship the checklist, iterate on it, or run the test again with a bigger change. They need the size of the lift and how uncertain it still is, set against whatever bar the team agreed would be worth shipping.

An executive reads it to decide whether to keep funding the work at all. They rarely have time for the method or the arithmetic. They need one sentence that tells them, honestly, whether the work is paying off.

One result. Three different decisions. The same 3.24-minute lift gets written up three times, once for each reader, without changing a single fact between the three.

=== step === concept
## Larkspur's quick-start test, the whole result

Before you write up Larkspur's result for anyone, you need the whole thing in front of you, not a rounded or trimmed version of it.

600 sign-ups went through the old onboarding flow, and another 600 went through the quick-start checklist. In their first week, the old flow group averaged 38.04 active minutes and the checklist group averaged 41.28, a lift of 3.24 minutes. Both groups' minutes spread out with a pooled standard deviation of 22.

One more number matters here, and it did not come out of the test itself. Before running the test, Larkspur's team had already agreed that a lift under 5 minutes a week would not move retention enough to matter. 5 minutes was the bar the checklist had to clear.

Compute the standard error, the t-statistic, the p-value and the 95% confidence interval on that 3.24-minute lift directly from these numbers.

```r
# Compute the standard error, t statistic, p-value and 95% CI for Larkspur's lift
larkspur_week1 <- data.frame(
  arm = c("Old onboarding", "Quick-start checklist"),
  n = c(600, 600),
  mean_minutes = c(38.04, 41.28)
)

pooled_sd <- 22
diff <- larkspur_week1$mean_minutes[2] - larkspur_week1$mean_minutes[1]
se <- pooled_sd * sqrt(1 / larkspur_week1$n[1] + 1 / larkspur_week1$n[2])
df <- sum(larkspur_week1$n) - 2
t_stat <- diff / se
p_value <- 2 * pt(-abs(t_stat), df)
t_crit <- qt(0.975, df)
ci_lo <- diff - t_crit * se
ci_hi <- diff + t_crit * se

cat(sprintf("lift = %.2f minutes\n", diff))
cat(sprintf("t(%d) = %.2f\n", df, t_stat))
cat(sprintf("p = %.3f\n", p_value))
cat(sprintf("95%% CI: %.2f to %.2f\n", ci_lo, ci_hi))
#> lift = 3.24 minutes
#> t(1198) = 2.55
#> p = 0.011
#> 95% CI: 0.75 to 5.73
```

`se` is the standard error of the gap between the two means, built from the pooled standard deviation and the two group sizes. Dividing the lift by that standard error gives the t-statistic, and `pt()` turns that t-statistic into the p-value: the chance of seeing a gap this large or larger if the checklist actually changed nothing. `qt(0.975, df)` gives the multiplier for a 95% interval, so `diff` plus and minus that multiplier times `se` gives the interval's two ends.

So the whole result is this: a 3.24-minute lift, 95% CI 0.75 to 5.73, t(1198) = 2.55, p = 0.011, against a 5-minute bar. Look closely at that interval, because it does something the single number 3.24 does not show.

Its low end, 0.75, sits below the 5-minute bar. Its high end, 5.73, sits above it. The interval straddles the bar, not just the lift itself.

=== step === widget
## The same result, four write-ups

Larkspur's result has one source, but it can be written up in several honest-looking ways. Each one below describes the same 3.24-minute lift, the same interval, and the same 5-minute bar.

Pick the sentence below you would send to a product manager asking how the checklist test went.

::widget report-four-ways {"studies":[{"label":"Larkspur quick-start test","outcome":"week-1 active minutes","unit":"minutes","n1":600,"n2":600,"m1":38.04,"m2":41.28,"sd":22,"mcid":5}],"start":0}

Whichever one you picked, what changed between the four is not the test. It is how much of that result you were allowed to see.

The bare write-up only says the lift was unlikely to be chance. It does not even say how big 3.24 is, so it does not suit any of the three readers on its own. Adding Cohen's d says the lift is small relative to how much week-1 active minutes naturally vary, but it still says nothing about the 5-minute bar.

The interval write-up gives a product manager exactly what they need: the lift and how uncertain it is, set right next to a number they can check it against. Only the full write-up gives an engineer enough to redo the standard error, the t-statistic and the p-value by hand, which is the one thing an engineer's decision actually depends on.

=== step === quiz
## Quick check: what a trimmed write-up leaves out

Larkspur's bare write-up says only this: "The checklist worked, p = 0.011." Something a product manager or an executive would still need in order to decide what to do next is missing from it. What is it?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Whether 600 sign-ups per arm is enough to trust the result. ::no That was already settled before the test ran: the team chose 600 per arm in advance, and a p-value below 0.05 does not change how much data was collected.
- Whether the 3.24-minute lift could just be chance. ::no Neither of the first two options is what the bare write-up actually leaves out: the sample size was already settled before the test ran, and whether the result is chance is exactly what p = 0.011 already addresses. What is missing is whether the 3.24-minute lift is big enough to matter, that is, whether it clears the 5-minute bar the team agreed on in advance. That is the one thing a product manager or an executive would act on, and a bare p-value never states it.
- Whether the 3.24-minute lift clears the 5-minute bar the team had already agreed would move retention. ::ok Right. p = 0.011 says the lift is probably not chance. It says nothing about whether 3.24 minutes is big enough to matter, and the bar is the only thing that answers that.

=== step === concept
## Why "it worked" can mislead even though it is true
::prose-only the point is a gap between a true sentence and a supported claim, carried entirely by step 3's numbers, already on the page

"The checklist worked" is a sentence Larkspur's team could honestly say. It is true: the 3.24-minute lift is real, and the test says p = 0.011, so a gap this size is unlikely to show up if the checklist changed nothing.

But "it worked" does not say whether 3.24 minutes clears the 5-minute bar the team agreed on before the test ran. The 95% confidence interval on that lift, 0.75 to 5.73, still reaches down below 5. So the true lift could be as small as 0.75 minutes, nowhere near the bar, or as large as 5.73, comfortably past it.

That is the gap "it worked" hides. A sentence can state a true fact and still leave a reader more convinced than the numbers support, not because it lies, but because it leaves out the one number, the bar, that the fact needs to be checked against.

=== step === concept
## Writing the result for an engineer, a product manager, and an executive

Three different readers, one result. Here is the same fact, Larkspur's 3.24-minute lift, written once for each.

- **Engineer:** Week-1 active minutes rose from 38.04 to 41.28, a 3.24-minute lift, 95% CI 0.75 to 5.73, t(1198) = 2.55, p = 0.011, n = 600 and 600.
- **Product manager:** The checklist lifts week-1 active minutes by 3.24 (95% CI 0.75 to 5.73). Our bar for shipping is a 5-minute lift, and this interval still reaches below it.
- **Executive:** The quick-start checklist raises week-1 active minutes, but the result is not yet strong enough to call it a confirmed win against our bar.

Trace each of those three back to the same two numbers, 38.04 and 41.28, and nothing in any of them disagrees with the others. The engineer's version keeps every digit because they may need to rebuild the arithmetic themselves. The product manager's version keeps the lift and the interval because that is what a ship-or-iterate decision runs on. The executive's version drops the arithmetic entirely, but it still states plainly where the result stands against the bar, which is the one thing an executive needs from it.

=== step === concept
## Where simplifying crosses into misleading

Simplifying a result for an executive is not the problem. The problem starts when a simplified sentence claims something the numbers do not support, no matter how short or how long that sentence is.

Here are two executive lines built from the exact same test.

- **Honest:** The lift is real, 3.24 minutes, but we cannot yet say it clears our 5-minute bar.
- **Overclaiming:** The checklist works. Ship it everywhere.

Both lines are short. Only one of them is honest. The first states the lift and says plainly that the 5-minute bar is not yet cleared, which matches the interval, 0.75 to 5.73, a range that dips below 5. The second claims a settled win, but the interval still reaches below the bar, so "ship it everywhere" claims more than the data supports.

A reader cannot tell the two apart by tone or by confidence. The only way to tell them apart is to hold the sentence next to the interval and ask whether the claim it makes is something that interval actually supports.

=== step === widget
## The same numbers, raw and rounded

A raw data table and a polished report table can show the exact same numbers and still look like they disagree, just because of how much of each number is on display.

Toggle between the two views of Larkspur's week-1 active minutes below.

::widget styled-table {"cols":["arm","n","week-1 active minutes"],"rows":[["Old onboarding",600,38.04],["Quick-start checklist",600,41.28]],"formats":{"week-1 active minutes":"1dp"},"title":"Larkspur week-1 active minutes","note":"600 sign-ups per arm, the same numbers behind the write-ups above."}

The raw view prints 38.04 and 41.28 to two decimal places in a plain grid, the same numbers used in every calculation in this lesson. The report view rounds each one to a single decimal, 38.0 and 41.3, under a titled table with a footnote. Neither number changed. The lift computed from the rounded figures, 41.3 minus 38.0, is 3.3, close enough to 3.24 that rounding alone did not create or hide anything.

Rounding is a display choice made for a reader, not a change to the result. The moment a rounded figure gets read back as if it were a different, better number than the one underneath it, the display choice turns into a mistake.

=== step === quiz
## Quick check: honest simplifying vs overclaiming

Larkspur's full result is a 3.24-minute lift, 95% CI 0.75 to 5.73, against a 5-minute bar. Here are four lines an executive could send about it. Which one is the only honest one?

::quiz {"correct": 4, "gate": true, "difficulty": "advanced"}
- The checklist works. Ship it everywhere. ::no This states a settled win. The interval still reaches down to 0.75, below the 5-minute bar, so the data does not yet support a settled win.
- p = 0.011, so the checklist clearly works. ::no A p-value states how unlikely the lift is to be chance. It says nothing about whether 3.24 minutes clears the 5-minute bar, so this line settles nothing about the bar either.
- Week-1 active minutes rose to 41.3 in the report table, comfortably past our bar. ::no None of the first three lines are honest. "Ship it everywhere" and the bare p-value both claim the checklist is a settled win without checking the 5-minute bar. And 41.3 is the rounded minutes figure after the checklist runs, not the lift the bar applies to: the actual lift is 3.24 minutes, and its 95% CI, 0.75 to 5.73, still reaches below 5. The only honest line states that real lift and admits the interval has not fully cleared the bar yet.
- The lift is real, 3.24 minutes, but the interval still reaches below our 5-minute bar, so we cannot yet call it a clear win. ::ok Right. This line states the real lift, 3.24 minutes, and is honest about where its interval sits against the bar: part of the interval sits below 5, so the win is not yet confirmed.

=== step === tryit
## Your turn: does Castleview's result clear its own bar

Castleview, a different SaaS, ran a similar test on a tooltip that explains a feature during onboarding. The lift came out to 2.1 minutes, with a 95% CI of 0.3 to 3.9 minutes, against a bar of 3.5 minutes the team had agreed on in advance.

Castleview's product manager wants to tell the executive team that the tooltip "clearly clears our bar." Complete the line below that checks whether even the low end of the interval reaches that bar.

```r
# Castleview: check whether the tooltip's lift clears the 3.5-minute bar
ci_lo <- 0.3
ci_hi <- 3.9
mcid <- 3.5

cat(sprintf("ci_lo = %.1f, ci_hi = %.1f, mcid = %.1f\n", ci_lo, ci_hi, mcid))

# Write one line: clears_bar <- TRUE if ci_lo is at or above mcid,
# FALSE otherwise. Press Check when you have it.
```
::check {"regex": "ci_lo\\s*>=\\s*mcid|mcid\\s*<=\\s*ci_lo", "gate": true, "difficulty": "intermediate", "ok": "Right. 0.3 is below 3.5, so even the best-supported end of Castleview's interval does not reach the bar. An executive line claiming the tooltip clearly clears the bar would not be honest.", "no": "Write one line: clears_bar <- ci_lo >= mcid. That compares the interval's low end, 0.3, against the bar, 3.5."}
::solution
```r
# Castleview: check whether the tooltip's lift clears the 3.5-minute bar
ci_lo <- 0.3
ci_hi <- 3.9
mcid <- 3.5

cat(sprintf("ci_lo = %.1f, ci_hi = %.1f, mcid = %.1f\n", ci_lo, ci_hi, mcid))
#> ci_lo = 0.3, ci_hi = 3.9, mcid = 3.5

clears_bar <- ci_lo >= mcid
clears_bar
#> [1] FALSE
```

=== step === concept
## References

- Wasserstein, R.L. and Lazar, N.A. (2016). [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108). The American Statistician, 70(2). Why a bare p-value does not tell a reader what a decision needs.
- Cumming, G. (2012). [Understanding The New Statistics: Effect Sizes, Confidence Intervals, and Meta-Analysis](https://www.routledge.com/Understanding-The-New-Statistics-Effect-Sizes-Confidence-Intervals-and-Meta-Analysis/Cumming/p/book/9780415879682). Routledge. The case for reporting the interval against a threshold instead of significance alone.
- Few, S. (2012). [Show Me the Numbers: Designing Tables and Graphs to Enlighten](https://blackwells.co.uk/bookshop/product/Show-Me-the-Numbers-by-Stephen-Few/9780970601971) (2nd ed.). Analytics Press. On building a table for the reader it is for, instead of a raw printout.
- Gigerenzer, G. (2002). [Calculated Risks: How to Know When Numbers Deceive You](https://www.simonandschuster.com/books/Calculated-Risks/Gerd-Gigerenzer/9780743254236). Simon & Schuster. On how a true number can still mislead a reader depending on how it is framed.
- Kohavi, R., Tang, D. and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The standard reference for writing up a result for people who were not in the room.

=== step === complete
## What you can do now, communicating a result

You can now take one statistical result and write it up for an engineer, a product manager and an executive, without changing a single fact between the three.

A write-up's job is to match its reader, not to hide the parts of the result that reader finds inconvenient. The engineer's version keeps every digit because they may need to rebuild it. The product manager's version keeps the lift and the interval because a ship-or-iterate decision runs on those. The executive's version drops the arithmetic, but never drops the one thing an executive decision depends on: whether the result clears the bar that was agreed on before the test ran.

What gets cut from a short write-up is not the risk. "Ship it everywhere" is exactly as short as "the lift is real but has not cleared our bar," and only one of them is honest. The length of a sentence never tells you that. Only holding it next to the interval does.

Larkspur's 3.24-minute lift, with a 95% CI of 0.75 to 5.73 against a 5-minute bar, is still an open question, not a settled win. The bar the team agreed on before the test ran is what lets you say so honestly, instead of guessing from "it worked" alone.
