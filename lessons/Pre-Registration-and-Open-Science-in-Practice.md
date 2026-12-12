---
title: "Meta-Analysis and Defensible Reporting Lesson 7: Pre-registration and open science in practice"
catalog_blurb: "See a weak and a strong registration for the same real study."
description: "See a real trial pre-register one hypothesis, one outcome and one analysis before any data exist, then report a second result as exploratory, not confirmed."
keywords: "pre-registration, open science, registered reports, confirmatory versus exploratory analysis, p-hacking, reproducibility, data and code sharing, deviation from a registered plan, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "7"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "A-Manuscript-That-Rebuilds-Itself.html"
course_prev: "The-Garden-of-Forking-Paths.html"
---

=== step === cover
## Pre-registration and open science in practice

Today let's look at what it actually takes to keep a result honest, starting before a single data point exists.

Pre-registering a study means making one promise, in three parts: write the plan, collect the data, then analyse exactly as written. Nobody disagrees with that sentence. The hard part is seeing what each of those three steps actually demands, inside one real study, not just in principle.

::widget process-flow {"steps": [{"title": "Write the plan", "sub": "the hypothesis, the outcome and the exact test, fixed before any data exist"}, {"title": "Collect the data", "sub": "exactly the sample the plan called for, nothing more"}, {"title": "Analyse exactly as written", "sub": "the test that was registered, not the one that looks best afterward"}]}

Each box above is one of those three steps. A real trial puts all three to the test next, starting with what its own plan has to pin down.

=== step === concept
## The six things a registration has to pin down

A university wellness centre wants to know whether a short breathing exercise calms students down before an exam. So it runs a trial: 160 students volunteer, and 80 of them are randomly assigned to a 10-minute guided breathing exercise right before a statistics final, while the other 80 just sit quietly for the same 10 minutes.

Writing the plan means answering six concrete questions, before a single student sits the exam. The main thing the team measures is the STAI-6: a six-item version of a standard anxiety questionnaire, scored from 6, no anxiety at all, to 24, the most anxious a person can report. The team records each student's STAI-6 score right before the exam begins.

| What the registration pins down | This study's answer |
|---|---|
| Hypothesis | The breathing group has a lower STAI-6 score than the control group |
| Design | Two-arm, individually randomised trial, 80 students per arm |
| Primary outcome | STAI-6 state anxiety score (6 to 24), recorded right before the exam |
| Sample size rule | Stop at 160 students, no interim looks at the data |
| Analysis plan | One-sided Welch t-test, alpha = 0.05 |
| Exclusion rule | A student missing the pre-exam STAI-6 score is excluded from the primary analysis only |

Two of those words are worth pinning down further. A Welch t-test is the version of a t-test that does not assume the two groups spread out by the same amount, which makes it the safer default when you cannot be sure of that in advance. And one-sided means the test only ever asks one direction of question: is the breathing group's average lower than the control group's? It is built to catch a move in exactly that one direction, and nothing else.

That table is the registration in full. Every one of the six rows is answered, with a real number or a named rule attached to it, before the trial collects a single score.

=== step === concept
## A registration that doesn't constrain anything

Not every registration looks like that table. Here is a weak registration, written for this same trial before it had run.

> We will investigate whether the breathing exercise helps reduce student anxiety and improves exam performance, using appropriate statistical tests, and report significant findings.

Walk that sentence against the six rows from the last step, and almost none of them are actually answered.

- Hypothesis: loose. It names two outcomes, anxiety and exam performance, with no single one picked as primary.
- Design: missing. Nothing says how many students, or how they are assigned to groups.
- Primary outcome: missing. Neither anxiety nor exam performance is tied to a named scale.
- Sample size rule: missing. No number, and no stopping rule.
- Analysis plan: missing. "Appropriate statistical tests" names no actual test.
- Exclusion rule: missing. Nothing says what happens to an incomplete case.

With that much left open, almost any result the trial produces could be read as confirming it. A small drop in anxiety, a slightly higher exam score, even a single test out of several that happens to clear 0.05: all of them fit a sentence this loose.

=== step === concept
## The same study, registered so the analysis is pinned down
::prose-only the strong registration's six fields quoted in full beside the weak one from the last step, formatted as a reusable template

Here is the strong registration for the identical trial, the one actually used to produce the table two steps back.

> **Hypothesis:** the breathing group will have a lower post-exam STAI-6 score than the control group.
> **Design:** two-arm, individually randomised trial, 80 students per arm.
> **Primary outcome:** STAI-6 state anxiety score (6 to 24), recorded immediately before the exam.
> **Sample size:** 160 students total, fixed in advance. No interim analysis.
> **Analysis plan:** one-sided Welch two-sample t-test, alpha = 0.05, testing whether the breathing group's mean is lower than the control group's.
> **Exclusion rule:** a student missing the pre-exam STAI-6 score is excluded from the primary analysis only.

Compare that against the weak version from the last step. Every field names a direction, a scale, a number or a rule, where the weak version named almost nothing. That is the template worth keeping: six short lines, each one a concrete commitment a reader could check the finished paper against.

=== step === widget
## Running the registered analysis exactly as written

Here is what that registration actually produces once the trial runs: the registered test first, reported as confirmatory, and a second result sitting right beside it, reported honestly as exploratory.

::widget doc-structure {"blocks": [{"type": "yaml", "text": "hypothesis: the breathing group has a lower anxiety score than the control group\ndesign: two-arm, individually randomised, 80 students per arm\nprimary_outcome: STAI-6 state anxiety score, 6 to 24, right before the exam\nsample_size_rule: stop at 160 students, no interim looks\nanalysis_plan: one-sided Welch t-test, alpha = 0.05\nexclusion_rule: a student missing the pre-exam STAI-6 score is excluded from the primary analysis only"}, {"type": "prose", "text": "## Confirmatory result\n\nThe registered one-sided test runs exactly as planned, and its result is reported as confirmatory."}, {"type": "code", "text": "t.test(anx_treatment, anx_control, alternative = \"less\")\n#> t = -4.26, df = 156.5, p-value well under 0.0001\n#> mean of x = 14.22, mean of y = 16.57", "chart": [{"x": "Control", "y": 16.57}, {"x": "Breathing exercise", "y": 14.22}]}, {"type": "prose", "text": "## Exploratory result\n\nThe exam score was never the registered outcome, so it is reported as exploratory, not confirmed."}, {"type": "code", "text": "t.test(exam_treatment, exam_control)\n#> t = 2.06, df = 156.1, p-value = 0.041\n#> mean of x = 73.53, mean of y = 70.72", "chart": [{"x": "Control", "y": 70.72}, {"x": "Breathing exercise", "y": 73.53}]}]}

Read the two halves side by side. The breathing group's STAI-6 average, 14.22, comes in lower than the control group's 16.57, and the registered one-sided test returns a p-value well under 0.0001, far too small for pure chance to be a comfortable explanation for a gap that size. That is the confirmatory result, and the registration committed the paper to reporting it exactly this way.

The exam score tells a second story: 73.53 against 70.72, with its own test giving p = 0.041. It is a real, honestly computed number. But it was never the outcome the registration named, so it goes into the paper labelled exploratory, not as a second confirmed finding.

=== step === quiz
## Quick check: what the registration actually committed to

Suppose this trial had come out the other way: the breathing group's STAI-6 average landed higher than the control group's, by a wide margin. The team still runs exactly the registered one-sided test from two steps back. What does that registration commit the paper to reporting?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The primary hypothesis is supported, just in the opposite direction, since the gap between the two groups is large either way. ::no
- The primary hypothesis is not supported. A one-sided test built to detect a lower anxiety score cannot call a higher score significant, no matter how large the gap turns out to be. ::ok Right. The registration committed the team to testing one direction only. A result pointing the other way, however large, sits outside what that test was ever built to detect, so the honest report is that the hypothesis was not supported.
- The team should switch to a two-sided test at this point, so the large difference does not go unreported. ::no Switching tests after seeing which direction the data went is exactly the kind of after-the-fact choice a registration exists to rule out. The registered one-sided test is the one that gets reported, and a result in the wrong direction is reported as the hypothesis not being supported, not as a reason to pick a different test.

=== step === concept
## Registered reports: accepted before anyone knows the answer
::prose-only a two-stage sequence naming what Stage 1 and Stage 2 each review

A registration on its own is a promise the researcher makes to themselves. A registered report puts that same promise through peer review before any data exist.

It runs in two stages. Stage 1 submits the hypothesis, the design, the sample size rule and the analysis plan for review, before the trial collects anything. Once that protocol is given in-principle acceptance, the paper gets published no matter what the data later show.

Stage 2 then reviews only one question: did the published paper follow the accepted protocol? Whether the result turned out interesting never enters into it.

That ordering removes a particular kind of pressure. A journal that only accepts papers with a striking result pushes researchers, even honest ones, toward whichever analysis produces one. A registered report accepts the protocol first, so there is nothing left to be striking about by the time the data come in.

=== step === concept
## Sharing the data and the code behind the number

A registration states what the team planned to do. Sharing the data and the code is what lets a stranger check that the plan was actually followed, by rerunning it and landing on the identical number.

Here is what that looks like in practice: the registered test from two steps back, saved as its own file, then run straight from that file rather than retyped.

```r
# Save the registered test as its own script, then run it straight from disk
script_lines <- c(
  'set.seed(42)',
  'anx_control <- rnorm(80, 16.5, 3.4)',
  'anx_treatment <- rnorm(80, 14.6, 3.6)',
  'primary_test <- t.test(anx_treatment, anx_control, alternative = "less")'
)
writeLines(script_lines, "registered_test.R")

# Read the file back exactly as a stranger downloading it would see it
cat(readLines("registered_test.R"), sep = "\n")

# Run the file as a fresh script, never retyping a line of it
source("registered_test.R")
round(c(control = mean(anx_control), treatment = mean(anx_treatment)), 2)
#> set.seed(42)
#> anx_control <- rnorm(80, 16.5, 3.4)
#> anx_treatment <- rnorm(80, 14.6, 3.6)
#> primary_test <- t.test(anx_treatment, anx_control, alternative = "less")
#>   control treatment 
#>     16.57     14.22
```

`writeLines()` turns the registered test into an ordinary text file, `registered_test.R`, sitting on disk rather than in anyone's head. `readLines()` shows exactly what is inside it, the same four lines a stranger downloading the file would see. `source()` then runs that file from scratch, and the means it reproduces, 16.57 against 14.22, are the identical numbers from the widget two steps back.

That is the concrete version of "reproducible": not a promise, but a file someone else can run and check for themselves.

=== step === widget
## Sorting a reviewer's complaint about a deviation from the plan

Here is a real-looking set of five reviewer comments on this same trial. Sort each one into substantive, the result could change, reporting, the write-up is thin, or preference, a defensible difference of taste, before reading any further.

::widget review-triage {"comments": [{"id": 1, "from": "Reviewer 2", "kind": "substantive", "text": "Some students are missing the pre-exam STAI-6 score. Were the missing students different from the students with complete data on the primary outcome?", "why": "If the missing students differ from the complete cases on the outcome itself, the complete-case estimate is biased. That needs a comparison and a sensitivity check, so the result could change."}, {"id": 2, "from": "Reviewer 3", "kind": "substantive", "text": "The paper reports a larger anxiety benefit for students who rated themselves highly anxious before the exam, an interaction between the breathing exercise and baseline anxiety. This interaction was never in the registered analysis plan and is not labelled exploratory.", "why": "An interaction found after looking at the data is a different kind of evidence from one specified in advance. The claim has to change to exploratory, so this is substantive."}, {"id": 3, "from": "Reviewer 1", "kind": "reporting", "text": "Report the effect size and confidence interval for the anxiety-score comparison alongside the p-value.", "why": "The numbers already exist inside the fitted test. Reporting them changes nothing about the analysis and everything about whether a reader can judge it."}, {"id": 4, "from": "Reviewer 2", "kind": "reporting", "text": "State the R version and package versions used for the analysis.", "why": "A version number changes no estimate. It is missing from the manuscript, so it is a sentence added to the methods, not a rerun."}, {"id": 5, "from": "Reviewer 1", "kind": "preference", "text": "A two-sided test would have been a more conservative choice than the one-sided test used for the primary outcome.", "why": "Both choices are defensible for a hypothesis with a stated direction, written before the data were collected. Justify the registered choice and decline."}], "shuffle": true, "seed": 5}

One comment in that set stands apart from the other four. Reviewer 3's comment about the anxiety-by-baseline-anxiety interaction is not asking for a missing number, and it is not a matter of taste. It is pointing at a result that was never in the registration at all, found only after the team had already looked at the data. That is a deviation from the registered plan, and it needs a different kind of answer from any of the other four comments.

=== step === concept
## What to do, and what to write, when you deviate from the plan

A registration is not a cage. Plans do change: a recruitment shortfall, a coding error caught mid-study, a covariate that turns out to matter more than expected. None of that makes pre-registration pointless.

What makes a deviation honest rather than quiet is that it gets written down, in three parts:

1. What changed, stated plainly, against the registered plan.
2. Why it changed, the actual reason, not a justification invented afterward.
3. Which results are touched by the change, and that every one of those results is now reported as exploratory, not as the pre-specified finding.

That third item is exactly what the interaction comment from the last step demands. The team did not plan to look at anxiety by baseline anxiety. They looked anyway, found something, and reported it without saying so.

The fix is not to delete the finding. It is to write down that it was not planned, and report it as exploratory, the same way the exam score was already handled four steps back.

=== step === quiz
## Closing quiz: the confirmatory result, the exploratory one, and a deviation

Two findings never belonged in the registered plan: the exam-score result, and the anxiety-by-baseline-anxiety interaction a reviewer flagged. Which pair of responses actually matches what the registration commits this paper to?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Report both findings exactly the way the registered anxiety result was reported, since both of their p-values cleared 0.05. ::no
- Drop both findings from the paper entirely, since only the registered outcome can be reported at all. ::no Dropping a finding is not what a registration asks for either. An unregistered result does not disappear. It gets reported honestly, labelled as exploratory, right alongside the confirmatory one.
- Report the exam-score result labelled exploratory, not confirmatory, since it was never the registered primary outcome, and state plainly that the interaction was not pre-specified and was found while looking, so it counts as exploratory too. ::ok Right. Neither the exam score nor the interaction was fixed in the registration, so both get reported, just honestly labelled as exploratory rather than passed off as confirmed findings.

=== step === tryit
## Your turn: run the test the registration actually specified

`anx_control` and `anx_treatment` already hold the 80 scores each from four steps back. The call below tests them without naming a direction, which is not the test the registration specified. Add the one argument that matches it, and run the block again.

```r
# Test whether the breathing group has a lower anxiety score than the control group
t.test(anx_treatment, anx_control)
```
::check {"regex": "alternative\\s*=\\s*\"less\"", "gate": true, "difficulty": "intermediate", "ok": "Right: adding alternative equals less reruns the exact test the registration specified. The t statistic and the degrees of freedom do not move at all, since the data have not changed, and only the p-value and the interval do. That is beside the point anyway, since the registration never promised a particular p-value. It promised one specific test, and this is that test.", "no": "Add alternative equal to less inside the t.test call, keeping anx_treatment and anx_control in the same order, then run it again."}

=== step === concept
## References

- [The preregistration revolution](https://doi.org/10.1073/pnas.1708274114) - Nosek, Ebersole, DeHaven and Mellor (2018), PNAS 115(11), 2600 to 2606. The paper this lesson's six-field template is drawn from.
- [Registered reports: a new publishing initiative at Cortex](https://doi.org/10.1016/j.cortex.2012.12.016) - Chambers (2013), Cortex 49(3), 609 to 610. The paper that introduced the Stage 1 and Stage 2 review split used in this lesson.
- [Degrees of freedom in planning, running, analyzing, and reporting psychological studies: a checklist to avoid p-hacking](https://doi.org/10.3389/fpsyg.2016.01832) - Wicherts, Veldkamp, Augusteijn and colleagues (2016), Frontiers in Psychology 7, 1832. A practical checklist for writing down the choices a registration has to fix.
- [Estimating the reproducibility of psychological science](https://doi.org/10.1126/science.aac4716) - Open Science Collaboration (2015), Science 349(6251), aac4716. The large-scale replication project that made the case for pre-registration and sharing concrete.

=== step === complete
## One registration, one honest answer

The registered test on the primary outcome ran exactly as written and came back with p well under 0.0001. The exploratory result sat right beside it, honestly labelled rather than dressed up as a second confirmed finding. And the deviation a reviewer raised got sorted correctly and answered the way a deviation requires: what changed, why, and which results that change touches.

None of that guaranteed the breathing exercise would work. What it bought was something narrower and more useful: a result whose evidentiary status, confirmatory or exploratory, was settled before anyone had seen the data.

Next comes the write-up itself, built so its own numbers regenerate straight from the data and the code, rather than from a script nobody else can rerun.
