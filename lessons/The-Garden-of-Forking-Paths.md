---
title: "Meta-Analysis and Defensible Reporting Lesson 6: P-Hacking and the Garden of Forking Paths"
catalog_blurb: "See how three honest choices can turn a null effect into a false positive."
description: "Build a dataset where the true effect is exactly zero, and watch three honest, defensible choices turn it into a result that clears p = 0.05 regardless."
keywords: "garden of forking paths, researcher degrees of freedom, p-hacking, specification curve, multiplicity problem, multiple comparisons, false discovery, pre-registration, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "6"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Pre-Registration-and-Open-Science-in-Practice.html"
course_prev: "Detecting-What-Was-Never-Published.html"
---

=== step === cover
## P-Hacking and the Garden of Forking Paths

Today let's look at a plain fact that trips up a lot of careful research: the exact same dataset can give you a result that looks real, or doesn't, depending on a few ordinary choices nobody would call dishonest.

Eighty students split evenly between two groups: forty spent a few weeks on a new vocabulary app, and forty just reviewed the old way. Their results get analysed in eight different, equally reasonable ways. Here is what those eight honest analyses of the one dataset actually produced, sorted from the smallest estimated difference between the two groups to the largest.

::widget spec-curve {"specs": [{"est": 4.94, "lo": 0.33, "hi": 9.54, "choices": {"outcome": "immediate", "adjusted": "no", "exclude": "no"}}, {"est": 4.50, "lo": 0.14, "hi": 8.86, "choices": {"outcome": "immediate", "adjusted": "no", "exclude": "yes"}}, {"est": 3.37, "lo": -0.21, "hi": 6.96, "choices": {"outcome": "immediate", "adjusted": "yes", "exclude": "no"}}, {"est": 3.11, "lo": -0.27, "hi": 6.49, "choices": {"outcome": "immediate", "adjusted": "yes", "exclude": "yes"}}, {"est": 2.27, "lo": -1.88, "hi": 6.41, "choices": {"outcome": "delayed", "adjusted": "no", "exclude": "yes"}}, {"est": 1.16, "lo": -3.37, "hi": 5.69, "choices": {"outcome": "delayed", "adjusted": "no", "exclude": "no"}}, {"est": 0.73, "lo": -3.10, "hi": 4.57, "choices": {"outcome": "delayed", "adjusted": "yes", "exclude": "yes"}}, {"est": -0.04, "lo": -4.01, "hi": 3.94, "choices": {"outcome": "delayed", "adjusted": "yes", "exclude": "no"}}], "nullAt": 0, "ylab": "Estimated difference (points)", "dims": [{"key": "outcome", "label": "Outcome"}, {"key": "adjusted", "label": "Adjusted for pretest"}, {"key": "exclude", "label": "Outliers dropped"}]}

Six of the eight dots still touch the dashed line at zero, where there is no real difference between the app and the standard review. The other two clear it completely. Nothing about any of these eight analyses was dishonest.

=== step === concept
## One dataset, three honest choices
::prose-only a short bulleted list of the three choices and their two levels each

Here is the study in full. Eighty students took part: forty were given the new vocabulary app, and forty were given the standard way of reviewing the material. Every student sat a pretest before starting, and two follow-up tests afterwards: one right after the course ended, and a second one a week later.

A reasonable researcher looking at this data still has to make a few calls, and nobody would call any one of them questionable on its own.

- Whether to drop a student's score as an outlier: here, any score that sits more than 2 standard deviations from the mean of whichever test is being used.
- Whether to adjust the comparison for each student's pretest score, so a student who started out ahead doesn't skew the result.
- Which of the two follow-up tests counts as the main outcome: the one right after the course, or the one a week later.

Two outcomes, two adjustment choices and two exclusion choices multiply out to eight different, equally defensible analyses of this one dataset.

=== step === concept
## Building a dataset where the true answer is zero

Before running any of those eight analyses, it helps to know the true answer in advance, something real research never gets. So the pretest and both follow-up scores here are simulated, built so the vocabulary app has exactly no effect on either follow-up test.

Each student's pretest score is drawn from a Normal distribution centred at 50. Both follow-up scores are then built from that same pretest score, using the identical formula for the app group and the standard group. Group membership never enters either formula, so the app cannot possibly move either score. Any difference that shows up between the two groups afterwards is pure chance.

```r
# Build 80 students whose follow-up scores do not actually depend on the app
set.seed(16)
pretest <- rnorm(80, 50, 10)
group <- factor(rep(c("app", "standard"), each = 40), levels = c("standard", "app"))
post_immediate <- 50 + 0.6 * (pretest - 50) + rnorm(80, 0, 8)
post_delayed   <- 48 + 0.5 * (pretest - 50) + rnorm(80, 0, 9)
students <- data.frame(pretest, group, post_immediate, post_delayed)

round(tapply(students$post_immediate, students$group, mean), 2)
round(tapply(students$post_delayed, students$group, mean), 2)
#> standard      app 
#>    47.55    52.48 
#> standard      app 
#>    49.17    50.32 
```

Even though the app has no real effect by construction, the two groups' averages still land apart: 52.48 against 47.55 on the test taken right after the course, and 50.32 against 49.17 on the test taken a week later. That gap is not the app working. It is what chance alone does to forty students at a time, nothing more.

=== step === concept
## The analysis a researcher would actually run

Handed this data with no further instructions, most researchers would run the simplest possible comparison: a linear model of the immediate test score on group, with no adjustment and no outliers removed. Nothing about that choice is unusual. It is the first thing almost anyone would try.

```r
# Compare the immediate test score between groups, no adjustment or exclusion
naive_fit <- lm(post_immediate ~ group, data = students)
round(summary(naive_fit)$coefficients, 3)
round(confint(naive_fit), 2)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   47.549      1.635  29.077    0.000
#> groupapp       4.936      2.313   2.134    0.036
#>             2.5 % 97.5 %
#> (Intercept) 44.29  50.80
#> groupapp     0.33   9.54
```

The `groupapp` row is the one that matters: the app group's average sits 4.94 points above the standard group's, with a 95% interval running from 0.33 to 9.54, and a p-value of 0.036.

Read as an ordinary result, this looks like a real finding. The interval stays clear of zero, the gap is a reasonable size, and 0.036 clears the usual 0.05 bar. A researcher stopping here, having made exactly one honest choice, would have every reason to report the app as working.

=== step === concept
## What the other seven honest choices find

That one analysis is only one of the eight ways to look at this data. The other seven swap in the choices named earlier: adjusting for pretest or not, dropping outliers or not, and using the immediate test or the one from a week later.

The exclusion rule itself needs one more detail. Dropping a score as an outlier means turning it into a z-score, how many standard deviations it sits from the mean, and dropping any student whose z-score on the chosen outcome is bigger than 2 in either direction. `scale()` is the function that does that conversion.

```r
# Recompute the group comparison under all 8 combinations of the three choices
run_one <- function(outcome, adjusted, exclude) {
  dd <- students
  dd$y <- if (outcome == "immediate") dd$post_immediate else dd$post_delayed
  if (exclude) {
    z <- scale(dd$y)[, 1]
    dd <- dd[abs(z) <= 2, ]
  }
  fit <- if (adjusted) lm(y ~ group + pretest, data = dd) else lm(y ~ group, data = dd)
  co <- summary(fit)$coefficients
  data.frame(outcome, adjusted, exclude, n = nrow(dd),
             estimate = round(co["groupapp", "Estimate"], 2),
             p_value = round(co["groupapp", "Pr(>|t|)"], 3))
}

grid <- expand.grid(outcome = c("immediate", "delayed"), adjusted = c(FALSE, TRUE), exclude = c(FALSE, TRUE))
combo8 <- do.call(rbind, Map(run_one, grid$outcome, grid$adjusted, grid$exclude))
rownames(combo8) <- NULL
combo8[order(combo8$p_value), ]
#>     outcome adjusted exclude  n estimate p_value
#> 1 immediate    FALSE   FALSE 80     4.94   0.036
#> 5 immediate    FALSE    TRUE 77     4.50   0.043
#> 3 immediate     TRUE   FALSE 80     3.37   0.064
#> 7 immediate     TRUE    TRUE 77     3.11   0.070
#> 6   delayed    FALSE    TRUE 76     2.27   0.280
#> 2   delayed    FALSE   FALSE 80     1.16   0.612
#> 8   delayed     TRUE    TRUE 76     0.73   0.705
#> 4   delayed     TRUE   FALSE 80    -0.04   0.984
```

These are the exact eight dots from the opening page, now with the choices behind each one spelled out. Only two of the eight cross the 0.05 line, and both of them share the same two choices: the immediate test, with no adjustment for pretest. Adjust for pretest even once, or switch to the test taken a week later, and every single analysis lands back above 0.05.

That is the whole finding. Nothing in this table is a mistake. Each row is a complete, correctly run analysis of the identical eighty students. They just disagree, because three ordinary choices were free to go either way.

=== step === widget
## Is two out of eight really surprising?

Here is the piece that makes this more than a one-off coincidence. Under a true null hypothesis, a p-value behaves like a random draw between 0 and 1. That means any one honest test, all on its own, has exactly a 5% chance of coming back under 0.05, even when there is truly nothing there. That is the fixed rate every single test carries: a 5% false-positive rate, no more and no less.

But the eight analyses above are not one test. They are eight honest tests of the one null hypothesis, each carrying that same 5% risk on its own. Asking "did at least one of eight honest tests cross 0.05" is a different, bigger question than asking it of just one test, and the widget below answers it directly: it runs thousands of simulated studies in which nothing is real, and tracks how often at least one of k honest tests comes back significant.

The widget's own data is not these eighty students. It is a clean simulation of exactly the situation each of the eight analyses above would be in, if every choice behind it carried only its own 5% risk and nothing more: k honest tests, run on data with no real effect anywhere.

Drag the slider up to k = 8, the same count of honest choices from the table above.

::widget multiplicity-sim {"kMax": 10, "kStart": 8, "alpha": 0.05, "nStudies": 4000, "corrections": ["none"], "seed": 11}

At k = 8, the simulation and the formula agree: about 34% of these simulated studies turn up at least one false positive, not 5%. That 34% is the chance that at least one of eight independent 5%-risk tests comes back significant, worked out as `1 - (1 - 0.05)^8`, which comes to about 33.7%.

=== step === widget
## Twenty choices, forty choices: the false-positive rate keeps climbing

Eight choices is already a modest count. A real study usually has more defensible calls available than that: more ways to define an outlier, more covariates worth adjusting for, more subgroups worth a look. So it is worth seeing where this number goes as the count of honest choices keeps growing.

Drag the same slider further, up past twenty and on to forty.

::widget multiplicity-sim {"kMax": 40, "kStart": 20, "alpha": 0.05, "nStudies": 4000, "corrections": ["none"], "seed": 11}

At k = 20, the chance that at least one of the twenty honest tests crosses 0.05 is already about 64%, more likely than not. By k = 40 it is about 87%. Every one of those forty tests still carries only its own 5% risk, the same as each of the eight analyses already seen. Running more of them does not raise any single test's own risk. It raises the chance that at least one of them, by chance, clears the bar.

=== step === quiz
## Quick check: how fast the false-positive rate climbs
::prose-only a one-question check on the false-positive rate's climb, already shown at k = 8, 20 and 40 by the two widgets above

If each of eight honest, individually tested analyses carries its own 5% chance of a false positive, and none of them are compared against the others, what is the chance that at least one of the eight comes back significant?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- About 5%, the same risk each analysis carries on its own, since nobody looked at more than one of them before reporting a result. ::no
- About 34% at eight honest analyses like these, climbing to about 64% at twenty and about 87% at forty, even though each one still carries only a 5% risk by itself. ::ok Right. The formula behind both widgets, `1 - (1 - 0.05)^k`, is exactly this: the chance that at least one of k independent 5%-risk tests comes back significant. It climbs fast because there are more chances for one of them to get lucky.
- Only if the researcher ran all eight analyses on purpose and reported just the smallest p-value, since that is overt cherry picking, a different problem from one analysis chosen after looking. ::no That describes a real but different problem. Deliberately running several analyses and keeping only the best result is cherry picking, and anyone would call it dishonest. The widgets above never did that: they asked only whether at least one of k honestly run tests crossed 0.05, with nobody comparing results or picking a favourite, and the share still climbed to about 34%, then 87%.

=== step === concept
## A hypothesis fixed in advance against one that crystallized while looking
::prose-only a two-column contrast naming what each of two researchers actually did, before seeing the data and after

Picture two researchers given this exact dataset.

The first researcher commits in writing, before collecting a single score, to one specific analysis: the unadjusted comparison on the immediate test. They run it once, get 4.94 points and p = 0.036, and report it. Their p-value means exactly what it says: run this one procedure many times on data with no real effect, and a result this extreme turns up about 3.6% of the time.

The second researcher commits to nothing first. They collect the data, look at it, try the comparison a few reasonable ways, and settle on whichever one seems most sensible once the numbers are in front of them. Say they also land on the unadjusted, immediate-test comparison, and report the identical 4.94 points and p = 0.036.

| | Decided before seeing the data | Decided after seeing the data |
|---|---|---|
| What they picked | The unadjusted, immediate-test comparison, written down in advance | The same comparison, but only after trying a few and judging which looked best |
| What else could have happened | Nothing. One procedure, run once | Any of the other seven honest analyses could have looked more sensible instead |
| What the p-value means | The real error rate of the one procedure actually followed | The error rate of a procedure that was never really fixed, since a different result could have led to a different pick |

Both researchers hold an identical number, 0.036. But only the first one's number carries the error rate it states. The second researcher's p-value describes a procedure they did not really follow, because the analysis they ended up reporting was one of several that could just as easily have been picked, depending on what the data happened to look like.

=== step === concept
## Why nobody here needs to cheat
::prose-only ties back to the single honest researcher from the naive analysis; no new numbers, no widget needed

Go back to the very first analysis run on this data: the unadjusted comparison on the immediate test, the one that returned 4.94 points and p = 0.036. That researcher ran one test, honestly, and never once compared it against any of the other seven.

Looked at on its own, that analysis is indistinguishable from any of the other seven. It used one defensible outcome, one defensible adjustment choice, one defensible exclusion rule. Nobody watching that researcher work would find anything to object to.

The problem was never that this particular researcher secretly tried eight versions and quietly kept the best one. That would be a different and far more obviously dishonest story, the overt cherry picking named as an option in the quiz above. The real problem is quieter: the choice itself was free to go a different way, and that freedom alone, even when nobody exploits it, is what inflates the risk from 5% to something far higher.

=== step === quiz
## Quick check: what counts as a forked result
::prose-only a one-question check distinguishing a genuine forking-paths result from two look-alike scenarios

Which of these actually describes a result produced by the forking-paths problem this lesson has been building?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Any result that comes from a dataset of only a few hundred rows, since a small sample is what makes an analysis unreliable. ::no
- A result whose analysis was decided only after the researcher had already looked at the data, when other equally defensible choices were available and never formally compared against it. ::ok Right. That is exactly the second researcher from a moment ago: one honest analysis, chosen once the data were already visible, out of several that could just as easily have been chosen instead.
- A result from a researcher who deliberately ran all eight analyses and reported only the smallest p-value, since that is overt cherry picking, a different problem from one analysis chosen after looking. ::no That is a real problem, but a different one. Deliberately running several analyses and reporting only the best result is cherry picking, and it is obviously dishonest. The forking-paths problem is quieter: a single analysis, decided only once, after the data were already in view, with no comparison against the paths not taken.

=== step === tryit
## Your turn: find a ninth path through the garden

Every honest choice counted so far has used one specific outlier rule: drop a student if their immediate-test score sits more than 2 standard deviations from the mean. But that threshold is itself a choice, and 2 is not the only reasonable value. A stricter researcher might use 1.5 instead.

The code below rebuilds the unadjusted, immediate-test comparison, dropping students whose score is more than `threshold` standard deviations from the mean. It currently uses the same 2 SD rule as the table above. Change `threshold` from 2 to 1.5 and run it again.

```r
# Rerun the immediate-outcome comparison, dropping students whose score is more than threshold SD from the mean
threshold <- 2
excluded <- students[abs(scale(students$post_immediate)[, 1]) <= threshold, ]
fit <- lm(post_immediate ~ group, data = excluded)
cat("students kept:", nrow(excluded), "\n")
round(summary(fit)$coefficients["groupapp", c("Estimate", "Pr(>|t|)")], 3)
```
::check {"regex": "threshold\\s*<-\\s*1\\.5", "gate": true, "difficulty": "intermediate", "ok": "Right: loosening the rule to 1.5 SD drops 11 students instead of 3, and the estimate falls to 3.07 with p = 0.133, no longer under 0.05. That stricter rule is itself a ninth honest path through the same data, not a correction of the first one.", "no": "Change the line threshold <- 2 to threshold <- 1.5, keep everything else the same, and run the block again."}
::solution
```r
# Same code, with the threshold loosened from 2 standard deviations to 1.5
threshold <- 1.5
excluded <- students[abs(scale(students$post_immediate)[, 1]) <= threshold, ]
fit <- lm(post_immediate ~ group, data = excluded)
cat("students kept:", nrow(excluded), "\n")
round(summary(fit)$coefficients["groupapp", c("Estimate", "Pr(>|t|)")], 3)
#> students kept: 69 
#> Estimate Pr(>|t|) 
#>    3.067    0.133 
```

A stricter outlier rule is not a fix. It drops the estimate to 3.07 points and the p-value to 0.133, comfortably above 0.05, but it is exactly as defensible as the 2 SD rule used everywhere else in this lesson. It is simply a ninth honest path through the same garden, one more choice that was always free to go either way.

=== step === concept
## References

- [The garden of forking paths: why multiple comparisons can be a problem, even when there is no fishing expedition and the research hypothesis was posited ahead of time](http://www.stat.columbia.edu/~gelman/research/unpublished/p_hacking.pdf) - Gelman and Loken (2013), unpublished manuscript, Department of Statistics, Columbia University. The paper this lesson takes its title and its central distinction from.
- [The statistical crisis in science](https://doi.org/10.1511/2014.111.460) - Gelman and Loken (2014), American Scientist 102(6), 460 to 465. A shorter, more general version of the same argument, aimed at a wider audience.
- [False-positive psychology: undisclosed flexibility in data collection and analysis allows presenting anything as significant](https://doi.org/10.1177/0956797611417632) - Simmons, Nelson and Simonsohn (2011), Psychological Science 22(11), 1359 to 1366. The paper that first demonstrated how easily ordinary analytic choices can manufacture a significant result.
- [Specification curve analysis](https://doi.org/10.1038/s41562-020-0912-z) - Simonsohn, Simmons and Nelson (2020), Nature Human Behaviour 4, 1208 to 1214. The source of the specification-curve chart shown on the opening page of this lesson.
- [Degrees of freedom in planning, running, analyzing, and reporting psychological studies: a checklist to avoid p-hacking](https://doi.org/10.3389/fpsyg.2016.01832) - Wicherts, Veldkamp, Augusteijn and colleagues (2016), Frontiers in Psychology 7, 1832. A practical checklist for making the choices behind a result explicit instead of invisible.

=== step === complete
## Eight honest analyses, one honest answer

The true effect in this lesson's data was exactly zero, built in from the start. Eight ordinary, defensible choices on that same data still produced two results that crossed p = 0.05, and the two widgets above show that this is not bad luck. It is what a garden with that many paths does, reliably, every time you simulate it.

Nothing in this lesson required anyone to cheat. The researcher who ran the unadjusted, immediate-test comparison did nothing wrong. The only thing that inflated the risk was the freedom to decide which analysis to run after the data were already in view, with several equally defensible alternatives sitting unused.

Escaping that freedom means deciding the analysis before collecting any data, and writing it down where it cannot quietly shift once the numbers come in.
