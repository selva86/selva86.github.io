---
title: "Meta-Analysis and Defensible Reporting Lesson 9: Reporting Standards: CONSORT, STROBE, and PRISMA"
catalog_blurb: "See which of CONSORT, STROBE or PRISMA your results section still needs."
description: "Match CONSORT, STROBE and PRISMA to the study design each one governs, find the results-section items reviewers flag most, and rewrite one trial against them."
keywords: "CONSORT, STROBE, PRISMA, reporting checklist, randomised controlled trial, observational study, systematic review, participant flow, primary outcome, effect size, standard error, confidence interval"
post_type: "LESSON"
curriculum_id: "4.160.9"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "9"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Specification-Curve-Analysis.html"
course_prev: "A-Manuscript-That-Rebuilds-Itself.html"
---

=== step === cover
## Reporting Standards: CONSORT, STROBE, and PRISMA

Today let's look at a results section that was not good enough, and work out exactly why.

A researcher ran a trial testing whether a daily stretching routine eases pain, and sent the paper to a journal. A reviewer sent the results section back with one line: it needed more than this.

::widget doc-structure {"blocks":[{"type":"prose","text":"Workers who did the stretching routine had less pain than those who did not (p = 0.03)."}]}

That one sentence names no allocation, no participant flow, and no size for the effect, only a bare p-value.

=== step === concept
## CONSORT, STROBE, PRISMA: one checklist per study design

A reporting checklist is just the list of questions a careful reviewer would ask anyway, handed to the researcher before submission instead of after. Three of them matter most, and each one is matched to a different kind of study.

- CONSORT governs a randomised controlled trial, where participants are assigned to one treatment or another by a coin flip the researcher controls.
- STROBE governs an observational study, where nobody assigns anything and the researcher only watches and measures.
- PRISMA governs a systematic review or meta-analysis, which pools the results of several existing studies into one estimate.

The trial behind the cover's rejected sentence is a CONSORT case. Here is what actually happened in it, in full. 160 warehouse workers took part: 80 were randomised to a 10-week daily stretching routine, and 80 to no stretching at all. Each worker's pain was scored from 0 to 10 before and after the 10 weeks, and the drop in that score is what the trial measures.

3 of the stretching workers and 7 of the control workers never came back for a final pain score, so the trial can only analyse the 77 and 73 who did. Press Run to build those two arms and see each one's size and its pain-score drop.

```r
# Build the trial's two analysed arms and summarise each arm's pain-score drop
set.seed(2024)
pain_stretch <- rnorm(77, mean = 1.8, sd = 2.4)
pain_control <- rnorm(73, mean = 0.9, sd = 2.6)

n_stretch <- length(pain_stretch); n_control <- length(pain_control)
mean_stretch <- mean(pain_stretch); sd_stretch <- sd(pain_stretch)
mean_control <- mean(pain_control); sd_control <- sd(pain_control)

cat(paste0("Stretching arm: randomised 80, analysed ", n_stretch, ", lost to follow-up ", 80 - n_stretch, "\n"))
cat(paste0("Control arm:    randomised 80, analysed ", n_control, ", lost to follow-up ", 80 - n_control, "\n"))
round(c(mean_stretch = mean_stretch, sd_stretch = sd_stretch, mean_control = mean_control, sd_control = sd_control), 3)
#> Stretching arm: randomised 80, analysed 77, lost to follow-up 3
#> Control arm:    randomised 80, analysed 73, lost to follow-up 7
#> mean_stretch   sd_stretch mean_control   sd_control 
#>        1.679        2.503        0.783        2.527 
```

Stretching's pain score dropped by 1.679 points on average, against 0.783 for control. Those two numbers, 1.679 and 0.783, along with the two group sizes, 77 and 73, are the trial's complete group statistics: the numbers any report about this trial needs to state.

=== step === concept
## What CONSORT asks of a trial like this one, item by item

CONSORT is a numbered list of items a trial's report has to cover, and four of them are the ones a results section drops most often.

- How participants were allocated to a group, and whether that assignment was concealed from whoever enrolled them, so nobody could steer a particular worker toward one arm.
- The flow of participants through the trial, with a stated reason for every one who did not finish: 3 from stretching and 7 from control here, not simply absorbed into a smaller final count.
- The primary outcome, fixed before the trial ran rather than chosen afterward from whichever measurement looked best: pain-score drop over the 10 weeks, decided in advance.
- The result, reported as an estimate with a measure of its precision, not a bare p-value: 0.896 with a 95% CI of 0.084 to 1.708, not "p = 0.031" standing alone.

Press Run to print the same trial result two ways, a bare p-value and an estimate with its precision.

```r
# Report the same trial result two ways: a bare p-value, and an estimate with its precision
trial_test <- t.test(pain_stretch, pain_control)
mean_diff <- mean_stretch - mean_control

cat(paste0("As a bare p-value:                 p = ", round(trial_test$p.value, 3), "\n"))
cat(paste0("As an estimate with its precision: mean difference ", round(mean_diff, 3),
           ", 95% CI ", round(trial_test$conf.int[1], 3), " to ", round(trial_test$conf.int[2], 3), "\n"))
#> As a bare p-value:                 p = 0.031
#> As an estimate with its precision: mean difference 0.896, 95% CI 0.084 to 1.708
```

p = 0.031 answers one question: how often would a difference this big turn up if stretching changed nothing. Mean difference 0.896, 95% CI 0.084 to 1.708 answers a different one: how big the effect is, and how sure anyone can be about that size. CONSORT asks for the second form, because the first throws away the size of the effect entirely.

=== step === widget
## What the first draft left out, item by item

Put those four CONSORT items next to the sentence the reviewer rejected, and the gap is easy to see.

::widget styled-table {"cols":["CONSORT item","in the first draft","in the rewrite"],"rows":[["Allocation and concealment","not stated","80 per arm, randomised, allocation concealed until assignment"],["Participant flow with reasons","not stated","160 enrolled, 3 lost from stretching and 7 from control, 77 and 73 analysed"],["Primary outcome fixed in advance","not stated","pain-score drop over 10 weeks, fixed before the trial ran"],["Estimate with its precision","p = 0.03 alone","mean difference 0.896, 95% CI 0.084 to 1.708"]],"title":"The same trial, read against CONSORT","note":"Same 160 workers, same numbers. Only the write-up changed."}

Every row tells the same story. The first draft and the rewrite describe the exact same trial, with the exact same 160 workers and the exact same numbers. Only the write-up changed.

=== step === quiz
## Quick check: what this write-up still needs

Suppose a second draft of this trial's results reads: "stretching workers improved more than control (77 vs 73 analysed)". Two of the four CONSORT items are now covered. One is still missing.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The estimate with its precision: how big the improvement was, and how sure that size can be trusted ::ok Right. "Improved more" names a direction but not a size, and nothing here gives a number with a confidence interval around it.
- The flow of participants, since 77 vs 73 does not say how many were randomised in the first place ::no
- The primary outcome, since "improved" does not say what was actually measured ::no The flow is already here, 77 vs 73, and the outcome is implied by "improved". The one item still missing is the size of the effect and its precision, which is exactly what the estimate with its confidence interval provides.

=== step === concept
## STROBE: the same question, without randomising anyone

Now imagine the same pain question asked a different way. Instead of randomly assigning workers to stretch or not, picture a researcher simply asking which workers already stretch on their own, and comparing their pain scores against everyone else's.

Nobody randomised anything in that version, so the two groups can differ in other ways before the study even starts. Workers who already stretch might also be younger, or more active outside work, or care more about their health in general, and any of that could explain a pain-score gap on its own.

CONSORT has nothing to say about that risk, because CONSORT assumes randomisation already erased it. STROBE adds the one item CONSORT does not need: how confounders, the other differences between the groups, were measured and accounted for.

::prose-only a hypothetical variant of the running trial, not a second dataset

=== step === concept
## PRISMA and the two numbers a pooled estimate needs

PRISMA governs a different kind of paper altogether: a systematic review that later searches the literature for trials like this one and pools them into a single combined estimate.

Pooling several trials into one number needs more than a verdict from each one. It needs an estimate of the effect from every trial, and a measure of how precise that estimate is, because a review has to weight a precise trial more heavily than a noisy one.

Press Run to print the same two draft forms again, flagging which one a reviewer pooling trials could actually use.

```r
# Print the same two draft forms again, and flag which one a pooled estimate can actually use
se_diff <- mean_diff / unname(trial_test$statistic)

cat(paste0("p = ", round(trial_test$p.value, 3), "   cannot be pooled: no estimate, no standard error\n"))
cat(paste0(round(mean_diff, 3), ", standard error ", round(se_diff, 3), "   can be pooled: both numbers a weighted average needs\n"))
#> p = 0.031   cannot be pooled: no estimate, no standard error
#> 0.896, standard error 0.411   can be pooled: both numbers a weighted average needs
```

p = 0.031 alone cannot be pooled. It carries no estimate and no precision, so a reviewer has nothing to weight. 0.896 with a standard error of 0.411 can be pooled, because those are exactly the two numbers a pooling formula multiplies and adds.

=== step === widget
## The results section, rewritten

Time to rewrite the sentence the reviewer rejected, with every missing item now in place, and read the whole thing as one ordinary paragraph.

::widget doc-structure {"blocks":[{"type":"prose","text":"The trial randomised 160 warehouse workers, 80 to a 10-week stretching routine and 80 to no stretching, with allocation concealed until assignment. The primary outcome, the drop in pain score over the 10 weeks, was fixed before the trial ran. 3 workers assigned to stretching and 7 assigned to control did not return for a final pain score and were excluded, leaving 77 and 73 analysed. The stretching arm pain score dropped by 1.679 points on average against 0.783 for control, a mean difference of 0.896, 95% CI 0.084 to 1.708."},{"type":"code","text":"pain_data |>\n  group_by(arm) |>\n  summarise(mean_drop = mean(drop)) |>\n  ggplot(aes(arm, mean_drop)) +\n  geom_col()","chart":[{"x":"Stretching","y":1.679},{"x":"Control","y":0.783}]}]}

Switch to Rendered. Every number in that paragraph, the 160 workers, the 3 and 7 lost, the 1.679 against 0.783, the 95% CI, is one this lesson already computed. Nothing in it is new, only how completely it is reported.

=== step === quiz
## Which checklist does this write-up now satisfy

The rewrite above states random allocation, a complete account of who was lost and why, an outcome fixed in advance, and a precise estimate. Of CONSORT, STROBE and PRISMA, which one does it now fully satisfy?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- CONSORT, since the trial randomised its participants and every item the checklist asks for is now present ::ok Right. This trial randomised its 160 workers, which is exactly the design CONSORT governs, and the rewrite now covers every item: allocation, flow, a predetermined outcome and a precise estimate.
- STROBE, since the trial compares the pain scores of two groups of workers ::no
- PRISMA, since the write-up now reports a precise estimate with its confidence interval ::no STROBE governs an observational study where nobody randomises anything, and this trial did randomise its 160 workers, so STROBE does not apply here. PRISMA governs a review that pools several trials together, not the write-up of one trial on its own. The design that randomises participants and now has every item the checklist asks for is CONSORT.

=== step === tryit
## Your turn: the two numbers a reviewer would need

A reviewer who wants to pool this trial with others needs its estimate and the standard error of that estimate. The trial's own numbers already give everything required: 77 workers in the stretching arm with mean pain-score drop 1.679 and standard deviation 2.503, and 73 in control with mean 0.783 and standard deviation 2.527.

```r
# Complete this line: the standard error of the mean difference between the two arms.
# n_stretch, mean_stretch and sd_stretch (77, 1.679, 2.503), and
# n_control, mean_control and sd_control (73, 0.783, 2.527), are already
# defined earlier in this lesson. So is mean_diff, their difference, 0.896.
# se_diff <- sqrt(___^2 / ___ + ___^2 / ___)
# One line. Press Check when you have it.
```
::check {"regex": "se_diff\\s*<-\\s*sqrt[(]\\s*sd_stretch\\^2\\s*/\\s*n_stretch\\s*[+]\\s*sd_control\\^2\\s*/\\s*n_control\\s*[)]", "gate": true, "difficulty": "beginner", "ok": "Right: 0.411. That is the trial's standard error, computed straight from the two arms' own sizes, means and standard deviations.", "no": "The standard error of a difference between two independent means: sqrt(sd_stretch^2 / n_stretch + sd_control^2 / n_control)"}
::solution
```r
# Standard error of the difference between two independent sample means
se_diff <- sqrt(sd_stretch^2 / n_stretch + sd_control^2 / n_control)
cat(paste0("mean difference ", round(mean_diff, 3), ", standard error ", round(se_diff, 3), "\n"))
#> mean difference 0.896, standard error 0.411
```

=== step === concept
## References

- [CONSORT 2010 Statement: updated guidelines for reporting parallel group randomised trials](https://doi.org/10.1136/bmj.c332) - Schulz, Altman and Moher (2010), BMJ 340, c332, for the CONSORT Group. The checklist this lesson's CONSORT items are drawn from.
- [The Strengthening the Reporting of Observational Studies in Epidemiology (STROBE) statement](https://doi.org/10.1371/journal.pmed.0040296) - von Elm and colleagues (2007), PLoS Medicine 4(10), e296, for the STROBE Initiative. The source of the confounding item this lesson adds for an observational study.
- [The PRISMA 2020 statement: an updated guideline for reporting systematic reviews](https://doi.org/10.1136/bmj.n71) - Page and colleagues (2021), BMJ 372, n71. The checklist behind the two numbers this lesson's pooled estimate needs.
- [Does use of the CONSORT Statement impact the completeness of reporting of randomised controlled trials published in medical journals? A Cochrane review](https://doi.org/10.1186/2046-4053-1-60) - Turner and colleagues (2012), Systematic Reviews 1, 60. Evidence on how often a trial report still drops the items this lesson walks through.
- [Use of the CONSORT statement and quality of reports of randomized trials](https://doi.org/10.1001/jama.285.15.1992) - Moher, Jones and Lepage (2001), JAMA 285(15), 1992 to 1995, for the CONSORT Group. An earlier measurement of the same reporting gap.

=== step === complete
## A results section a reviewer, and a later reviewer, can use

Four items, one sentence rebuilt. "Workers who did the stretching routine had less pain than those who did not (p = 0.03)" turned into a paragraph naming how 160 workers were randomised, why 10 of them are missing from the final count, what outcome was fixed before the trial ran, and the size of the effect with its precision: 0.896, 95% CI 0.084 to 1.708.

Which checklist applies is a question of the study's design, not a matter of taste. A randomised trial answers to CONSORT, the same question asked without randomising anyone answers to STROBE, and a review that pools several such trials answers to PRISMA.

None of the three checklists invents a new fact about this trial. They only insist that the facts already there, who was randomised, who was lost and why, what was decided in advance, and how big the effect is, actually make it into the page a reviewer reads.

Next comes a way to stop defending just one way of analysing a result, and instead run every defensible version and report where they agree.
