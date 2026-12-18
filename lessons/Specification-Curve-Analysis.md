---
title: "Meta-Analysis and Defensible Reporting Lesson 10: Specification-Curve (Multiverse) Analysis"
catalog_blurb: "See whether your result survives every defensible way of running the analysis."
description: "Build all eight defensible versions of one analysis, sort them into a specification curve, and test whether the real pattern survives against pure chance."
keywords: "specification curve analysis, researcher degrees of freedom, multiverse analysis, garden of forking paths, permutation test, multiple comparisons, false positive rate, robustness check, p-hacking, meta-analysis"
post_type: "LESSON"
curriculum_id: "4.160.10"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "10"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: ""
course_prev: "Reporting-Standards-and-the-Checklist-That-Helps.html"
---

=== step === cover
## Specification-Curve (Multiverse) Analysis

Today let's understand specification curve analysis, the honest way to report a result when the data can reasonably be analysed in more than one way.

A company runs a 4-week sleep-nudge experiment. 100 employees take part: 50 get a phone app that nudges them toward an earlier bedtime, and the other 50 go on as usual. A wearable was already tracking everyone's sleep, so there is a baseline reading from before the program and a post-program reading from after it.

Build that data, and run the most ordinary comparison anyone would reach for first: the average post-program sleep of the nudge arm against the average post-program sleep of the control arm, with nothing else taken into account.

```r
# Build the sleep-nudge data: 100 employees, 50 per arm, with 5 implausible tracker readings mixed in
set.seed(2024)
employee <- 1:100
treat <- sample(rep(c("control", "nudge"), each = 50))
shift <- rbinom(100, 1, 0.38)
baseline_sleep <- round(6.8 - 0.5 * shift + rnorm(100, 0, 0.8), 2)
post_sleep <- round(baseline_sleep + 0.15 + 0.35 * (treat == "nudge") + rnorm(100, 0, 0.55), 2)
bad_rows <- sample(1:100, 5)
post_sleep[bad_rows] <- c(11.6, 2.4, 11.2, 2.1, 11.8)
sleep <- data.frame(employee, treat, shift, baseline_sleep, post_sleep)

# Compare the two arms with no other choice made yet
t.test(post_sleep ~ treat, data = sleep, var.equal = TRUE)
#> 
#> 	Two Sample t-test
#> 
#> data:  post_sleep by treat
#> t = -1.6082, df = 98, p-value = 0.111
#> alternative hypothesis: true difference in means between group control and group nudge is not equal to 0
#> 95 percent confidence interval:
#>  -1.065608  0.111608
#> sample estimates:
#> mean in group control   mean in group nudge 
#>                6.9362                7.4132 
```

The nudge arm averaged 7.4132 hours of sleep after the program, the control arm 6.9362: a gap of 0.477 hours, close to half an hour a night. But the p-value is 0.111, well above the usual 0.05 line. So on this one analysis, the result is promising but not significant.

That one comparison is only the first of several equally defensible ways to run this analysis.

::widget process-flow {"steps":[{"title":"Run one ordinary comparison","sub":"adjust for nothing, drop nothing: a gap of 0.477 hours, p = 0.111"},{"title":"Build every other defensible version","sub":"adjust for baseline sleep, for shift status, for outliers, in every combination"},{"title":"Sort them into one curve","sub":"check whether the sign and the size survive every choice"},{"title":"Test the curve against pure chance","sub":"compare it with a null world where the nudge does nothing at all"}]}

Is the nudge app worthless? Or did this one analysis, out of every reasonable way to run it, simply miss something that is really there?

=== step === concept
## One result is never the only defensible one

The comparison above made three choices without saying so out loud.

First, it ignored each employee's baseline sleep. But two employees do not start from the same place: someone already sleeping 7.5 hours a night has less room to gain from a nudge than someone starting at 6 hours. Adjusting for baseline sleep accounts for that difference.

Second, it ignored shift-work status. 37 of the 100 employees work rotating shifts, and rotating shifts disrupt sleep on their own, regardless of any app.

```r
# Count shift workers by arm
table(sleep$treat, sleep$shift)
#>          
#>            0  1
#>   control 28 22
#>   nudge   35 15
```

That is 22 shift workers in the control arm and 15 in the nudge arm, 37 in total.

Third, it kept all 100 readings, including 5 tracker misreads too extreme to be real: two above 11 hours, one at 11.2, and two near 2 hours. A wearable can glitch, and a careful analyst might drop any reading outside a physiologically plausible range, say 2.8 to 10.5 hours a night, before analysing anything.

Each of these three choices is reasonable either way. Nothing in statistics says you must adjust for baseline sleep, or must not; the same goes for shift and for the outliers.

::widget styled-table {"cols":["choice","option A","option B"],"rows":[["Baseline sleep","Adjust for it","Leave it out"],["Shift-work status","Adjust for it","Leave it out"],["Outlier tracker readings","Drop the 5 implausible readings","Keep all 100 readings"]],"title":"Three independent choices this analysis could make","note":"Each choice is defensible either way. No rule of statistics picks one option over the other."}

Three choices, each with two reasonable options, already means the single unadjusted comparison is only one of several equally defensible comparisons of the same 100 employees.

=== step === concept
## Building all eight specifications

Statisticians call one complete, fully-specified way of running an analysis a **specification**: one option chosen for each of the three choices above, nothing left open. With three choices and two options each, there are 2 x 2 x 2 = 8 specifications of this one comparison, all built from the same 100 employees.

Fitting a specification means fitting a linear model, `lm()`, that predicts post-program sleep from a 0/1 flag for whether the employee got the nudge, plus whichever of baseline sleep and shift status that specification adjusts for. The coefficient on the nudge flag is the one number worth keeping from every fit: it estimates how many more, or fewer, hours of sleep the nudge arm got, once whatever else is in that model is accounted for.

```r
# Turn treat into a 0/1 flag lm() can use directly, then fit all 8 specifications
sleep$nudge <- as.numeric(sleep$treat == "nudge")

combos <- data.frame(
  adjust_baseline = c(FALSE, TRUE, FALSE, TRUE, FALSE, TRUE, FALSE, TRUE),
  adjust_shift    = c(FALSE, FALSE, TRUE, TRUE, FALSE, FALSE, TRUE, TRUE),
  drop_outliers   = c(FALSE, FALSE, FALSE, FALSE, TRUE, TRUE, TRUE, TRUE)
)
plausible <- sleep$post_sleep >= 2.8 & sleep$post_sleep <= 10.5

specs <- data.frame()
for (i in 1:nrow(combos)) {
  rows <- sleep
  if (combos$drop_outliers[i]) rows <- sleep[plausible, ]
  formula_rhs <- "nudge"
  if (combos$adjust_baseline[i]) formula_rhs <- paste(formula_rhs, "+ baseline_sleep")
  if (combos$adjust_shift[i])    formula_rhs <- paste(formula_rhs, "+ shift")
  fit <- lm(as.formula(paste("post_sleep ~", formula_rhs)), data = rows)
  coefs <- summary(fit)$coefficients
  specs <- rbind(specs, data.frame(
    adjust_baseline = combos$adjust_baseline[i],
    adjust_shift    = combos$adjust_shift[i],
    drop_outliers   = combos$drop_outliers[i],
    n = nrow(rows),
    estimate = round(coefs["nudge", "Estimate"], 3),
    p_value  = round(coefs["nudge", "Pr(>|t|)"], 3)
  ))
}

print(specs, row.names = FALSE)
#>  adjust_baseline adjust_shift drop_outliers   n estimate p_value
#>            FALSE        FALSE         FALSE 100    0.477   0.111
#>             TRUE        FALSE         FALSE 100    0.607   0.022
#>            FALSE         TRUE         FALSE 100    0.420   0.163
#>             TRUE         TRUE         FALSE 100    0.599   0.027
#>            FALSE        FALSE          TRUE  95    0.215   0.347
#>             TRUE        FALSE          TRUE  95    0.315   0.003
#>            FALSE         TRUE          TRUE  95    0.153   0.505
#>             TRUE         TRUE          TRUE  95    0.325   0.003
```

Eight rows, eight specifications, each one a complete and legitimate way of answering the same question. None of them is more "correct" than the others; they are simply eight different, equally defensible choices about the same 100 employees.

=== step === widget
## The specification curve: sorted estimates above their choices

Sort those eight specifications by their estimate, low to high. That ordering is the whole idea behind a specification curve: instead of picking one specification and defending it, look at every defensible one together, sorted, and see what moves and what does not.

```r
# Sort the 8 specifications by their estimate, low to high
specs_sorted <- specs[order(specs$estimate), ]
print(specs_sorted, row.names = FALSE)
#>  adjust_baseline adjust_shift drop_outliers   n estimate p_value
#>            FALSE         TRUE          TRUE  95    0.153   0.505
#>            FALSE        FALSE          TRUE  95    0.215   0.347
#>             TRUE        FALSE          TRUE  95    0.315   0.003
#>             TRUE         TRUE          TRUE  95    0.325   0.003
#>            FALSE         TRUE         FALSE 100    0.420   0.163
#>            FALSE        FALSE         FALSE 100    0.477   0.111
#>             TRUE         TRUE         FALSE 100    0.599   0.027
#>             TRUE        FALSE         FALSE 100    0.607   0.022
```

Every one of the 8 estimates is positive, from 0.153 hours at the low end to 0.607 at the high end. That is the first thing a specification curve checks: does the sign of the effect survive every reasonable choice? Here it does. Nobody, no matter which of the three choices they make, finds the nudge making people sleep less.

The size is a different story. The estimates range nearly fourfold, from 0.153 to 0.607 hours. And only 4 of the 8 clear the conventional p < .05 bar: ranks 3, 4, 7 and 8, worth 0.315, 0.325, 0.599 and 0.607 hours.

Drag through the sorted curve below, and match each point to the choices that produced it.

::widget chart-plotter {"data":[{"x":1,"y":0.153},{"x":2,"y":0.215},{"x":3,"y":0.315},{"x":4,"y":0.325},{"x":5,"y":0.420},{"x":6,"y":0.477},{"x":7,"y":0.599},{"x":8,"y":0.607}],"geoms":["point","line"],"x":"rank","y":"estimate"}

::widget styled-table {"cols":["rank","baseline adjusted","shift adjusted","outliers dropped","estimate","p"],"rows":[[1,"no","yes","yes",0.153,0.505],[2,"no","no","yes",0.215,0.347],[3,"yes","no","yes",0.315,0.003],[4,"yes","yes","yes",0.325,0.003],[5,"no","yes","no",0.420,0.163],[6,"no","no","no",0.477,0.111],[7,"yes","yes","no",0.599,0.027],[8,"yes","no","no",0.607,0.022]],"title":"The eight specifications, sorted by estimate","note":"Ranks 3, 4, 7 and 8 clear p < .05. All four adjust for baseline sleep; none of the other four do."}

Look closer at the table and a pattern jumps out: all four significant specifications adjust for baseline sleep, and none of the four that skip that adjustment clears 0.05. Adjusting for each employee's starting point removes some of the person-to-person noise in post-program sleep, which tightens the estimate enough to cross the bar on this particular data. That does not make the baseline-adjusted specifications "more correct". It is a reminder that a choice which only changes how much noise is removed can flip a result across the significance line, without changing the size of the effect very much at all.

=== step === widget
## Before trusting "4 of 8 significant": what chance alone predicts

Four of eight specifications clearing the bar sounds like real evidence. But before trusting that count, ask what eight honest, independent tests would turn up even if the nudge did absolutely nothing.

Under a true null, where the nudge genuinely has no effect, any one honest significance test has exactly a 5% chance of still coming back under 0.05, purely by chance. That is what the 0.05 cutoff means by construction: a 5% false-positive rate on any single honest test, no more and no less.

With 8 such tests, the chance that at least one of them comes back under 0.05 by pure chance is higher than 5%, because there are 8 separate chances for one of them to get there. That chance works out to `1 - (1 - 0.05)^8`, about 33.7%, roughly one in three.

The widget below simulates exactly this: thousands of runs of k honest tests, on data with no real effect anywhere, tracking how often at least one of the k tests comes back under 0.05. Its own "tests" are simulated draws, not these 100 employees; they stand in for the same question these eight specifications raise: if the nudge truly does nothing, how often would eight honest tries alone turn up something that looks significant?

Drag k up to 8, the same count as the table above.

::widget multiplicity-sim {"kMax": 8, "kStart": 1, "alpha": 0.05, "nStudies": 4000, "corrections": ["none"], "seed": 11}

At k = 8 with no correction, the simulated false-positive share climbs to meet the dashed line at close to 33.7%. So out of eight honest tries on data where nothing real is happening, roughly one run in three would still turn up at least one specification under 0.05.

=== step === quiz
## Quick check: what the curve and the chance baseline actually say

All eight specifications came out positive, and four of the eight cleared p < .05. Which is the right way to read that, so far?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Half of the eight specifications are significant, so the effect is confirmed at the usual 5% level. ::no
- The direction is stable across every one of the eight choices, but with eight honest tries, chance alone predicts close to a one-in-three shot at turning up at least one significant result even if the nudge does nothing. So the count of significant specifications does not, on its own, settle whether the pattern is real. ::ok Right. Every one of the eight specifications lands positive, so the direction does not depend on which of the three choices you make. But four out of eight clearing p < .05 is not automatic confirmation either, because with eight honest tries, chance alone has a real shot at producing at least one. The next two steps work out exactly how big that shot is for these specific eight.
- The estimates range from 0.153 to 0.607 hours, so the result depends entirely on which choice is made. ::no Neither reading holds up. Every one of the eight estimates is positive, so the result does not swing on which choice you make. And four significant results out of eight is not automatic confirmation either, since eight honest tries give chance alone a real shot at producing at least one, even when nothing real is there.

=== step === concept
## Why that chance formula still undersells the real risk here

The 33.7% figure assumed 8 independent tests. But the eight specifications here are not independent: they are built from the same 100 employees, or a 95-row subset of them, and some of them differ from each other in only one of the three choices.

Take ranks 7 and 8, the two highest estimates, 0.599 and 0.607 hours. Both adjust for baseline sleep, both use the full 100-row sample. They differ only in whether shift is adjusted for.

To see how closely two specifications move together, compare the part of each person's post-program sleep that a specification cannot explain, its residual, on the 95 employees every specification can be scored on. If two specifications are built almost the same way, their residuals should move in near lockstep; if they share none of the three choices, their residuals should move more independently.

```r
# Compare residuals, on the common 95-row sample, for a close pair and a far pair of specifications
common <- sleep[plausible, ]
fit_resid_on_common <- function(adjust_baseline, adjust_shift, drop_outliers) {
  rows <- sleep
  if (drop_outliers) rows <- sleep[plausible, ]
  formula_rhs <- "nudge"
  if (adjust_baseline) formula_rhs <- paste(formula_rhs, "+ baseline_sleep")
  if (adjust_shift)    formula_rhs <- paste(formula_rhs, "+ shift")
  fit <- lm(as.formula(paste("post_sleep ~", formula_rhs)), data = rows)
  common$post_sleep - predict(fit, newdata = common)
}

# Rank 7 and rank 8: share baseline-adjusted and the full sample, differ only in shift
resid_rank7 <- fit_resid_on_common(TRUE, TRUE, FALSE)
resid_rank8 <- fit_resid_on_common(TRUE, FALSE, FALSE)
round(cor(resid_rank7, resid_rank8), 3)
#> [1] 0.999

# A pair that shares none of the three choices
resid_none <- fit_resid_on_common(FALSE, FALSE, FALSE)
resid_all  <- fit_resid_on_common(TRUE, TRUE, TRUE)
round(cor(resid_none, resid_all), 3)
#> [1] 0.448
```

The close pair's residuals correlate at 0.999, almost perfectly in step. The far pair, sharing none of the three choices, still correlates at 0.448, nowhere near zero, because even that "different" pair is fit on data that overlaps almost entirely: at least 95 of the same 100 employees either way.

So these eight specifications are not eight independent coin flips. They lean on each other. The true chance of at least one false "significant" result among them sits somewhere between 5%, if the eight specifications were really all one test wearing eight disguises, and 33.7%, if they were fully independent. That chance formula cannot tell you exactly where in that range the real number falls.

=== step === concept
## The real curve against two thousand null-world curves

Since the chance formula cannot pin down an exact number for these specific eight specifications, test them directly instead of leaning on a formula built for a different situation.

Build a world where the nudge genuinely does nothing: take the same 100 employees, and shuffle which 50 are labelled "nudge", keeping every other value, baseline sleep, shift status, post-program sleep, exactly as it was. Since the label is now attached at random, any leftover gap between the "nudge" and "control" groups in that shuffled world is there by chance alone.

Fit all 8 specifications on that one shuffled dataset, and take the median of their 8 estimates: one number summarising the whole curve. Repeat this 2000 times. That gives 2000 "null-world" medians, describing how far a specification curve's typical estimate can wander by chance alone when the nudge genuinely does nothing.

```r
# Shuffle which employees are labelled nudge, refit all 8 specifications, keep the median estimate; repeat 2000 times
set.seed(99)
null_medians <- numeric(2000)
for (b in 1:2000) {
  sleep_perm <- sleep
  sleep_perm$nudge <- sample(sleep$nudge)
  estimates <- numeric(nrow(combos))
  for (i in 1:nrow(combos)) {
    rows <- sleep_perm
    if (combos$drop_outliers[i]) rows <- sleep_perm[plausible, ]
    formula_rhs <- "nudge"
    if (combos$adjust_baseline[i]) formula_rhs <- paste(formula_rhs, "+ baseline_sleep")
    if (combos$adjust_shift[i])    formula_rhs <- paste(formula_rhs, "+ shift")
    fit <- lm(as.formula(paste("post_sleep ~", formula_rhs)), data = rows)
    estimates[i] <- coef(fit)["nudge"]
  }
  null_medians[b] <- median(estimates)
}

# Compare the real curve's median against the 2000 null-world medians
observed_median <- median(specs$estimate)
observed_median
#> [1] 0.3725
round(mean(null_medians), 3)
#> [1] 0.003
round(sd(null_medians), 3)
#> [1] 0.199

hist(null_medians, breaks = 30, col = "grey85", border = "white",
     main = "2,000 null-world curves: the nudge label shuffled, nothing else changed",
     xlab = "Median nudge estimate across the 8 specifications (hours)")
abline(v = observed_median, col = "red", lwd = 2)
abline(v = -observed_median, col = "red", lwd = 2, lty = 2)

sum(abs(null_medians) >= abs(observed_median))
#> [1] 138
round(mean(abs(null_medians) >= abs(observed_median)), 3)
#> [1] 0.069
```

The null-world medians cluster near zero, mean 0.003, with a spread of 0.199 hours. The real curve's median, 0.3725 hours, sits further from zero than all but 138 of the 2000 null-world medians, counting both directions: a two-sided **permutation test** p-value of 0.069.

0.069 is suggestive. Fewer than 1 in 10 null-world curves wander out this far by chance alone. But it falls short of the conventional 0.05 cutoff. So the specification curve, taken as a whole, leans toward the nudge having a real effect, without clearing the bar that would make the case conclusive.

=== step === concept
## The honest limit: a multiverse over the choices you thought of

::prose-only a restatement of the method's scope: which choices this curve covered and which it did not, no new numbers

This curve varied exactly the three choices named earlier: whether to adjust for baseline sleep, whether to adjust for shift, and whether to drop the 5 implausible readings.

It says nothing about a choice nobody thought to list. A different outcome measure, say self-reported sleep quality instead of tracker hours. A different model, say one that uses every night's reading instead of a single post-program average. A different population, say only employees who opened the app at least three times a week. Each of those would need a curve of its own.

Researchers call a curve built from a fixed set of named forks a **multiverse**: every combination of the choices actually listed in advance, not every analysis that could conceivably have been run. Building a multiverse over 3 named forks is honest about those 3 forks, and silent about every fork nobody named.

=== step === quiz
## Your result: reading a two-sided p of .069

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- 6.9% of the eight specifications were significant. ::no
- About 6.9% of curves built from data where the nudge truly does nothing would show a median at least as far from zero as 0.3725, in either direction. That is suggestive, but it falls short of the conventional .05 bar. ::ok Right. The permutation test never touches whether the nudge actually works. It only asks how often a world with no nudge effect at all would produce a curve this far from zero by chance, and the answer is about 6.9% of the time: close to the conventional bar, but short of it.
- The app's effect has been disproven, since .069 is above .05. ::no Both readings miss what the permutation test compares. It says nothing about how many of the eight specifications individually cleared .05, that count was already 4 out of 8 back when the curve was first sorted. And a p-value just above .05 is not proof of no effect; it only means this one comparison against the null world fell short of the conventional cutoff.

=== step === tryit
## Your turn: the specification curve's summary numbers

`specs` still holds the 8 unsorted estimates and p-values built a few steps back. Compute the median of `specs$estimate`, the curve's one-number summary, and separately count how many rows have `specs$p_value` under 0.05.

```r
# specs still holds the 8 unsorted estimates and p-values from a few steps back.
# Compute the median of specs$estimate, then count how many rows have
# specs$p_value under 0.05. Two lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*median[(]specs\\$estimate[)])(?=[\\s\\S]*sum[(][\\s\\S]*specs\\$p_value\\s*<\\s*0?\\.05[\\s\\S]*[)])", "gate": true, "difficulty": "intermediate", "ok": "Right: median(specs$estimate) comes out at 0.3725, which rounds to 0.37, and sum(specs$p_value < 0.05) counts 4 of the 8. The curve agrees on direction and roughly on size, even though only half of the eight specifications individually clear the conventional bar.", "no": "Write two lines: median(specs$estimate) for the curve's centre, and sum(specs$p_value < 0.05) for how many of the eight specifications clear the conventional bar."}
::solution
```r
# The two lines that answer the try-it
median(specs$estimate)
#> [1] 0.3725
sum(specs$p_value < 0.05)
#> [1] 4
```

=== step === concept
## References

- [Specification curve analysis](https://doi.org/10.1038/s41562-020-0912-z) - Simonsohn, Simmons and Nelson (2020), Nature Human Behaviour 4, 1208-1214. The paper this lesson's method comes from, including the permutation test against a null-world curve.
- [Increasing transparency through a multiverse analysis](https://doi.org/10.1177/1745691616658637) - Steegen, Tuerlinckx, Gelman and Vanpaemel (2016), Perspectives on Psychological Science 11(5), 702-712. The source of the "multiverse" framing used to state the method's honest limit.
- [False-positive psychology: undisclosed flexibility in data collection and analysis allows presenting anything as significant](https://doi.org/10.1177/0956797611417632) - Simmons, Nelson and Simonsohn (2011), Psychological Science 22(11), 1359-1366. The original demonstration of how a handful of defensible choices inflate a false-positive rate.
- [Assessment of vibration of effects due to model specification can demonstrate the instability of observational associations](https://doi.org/10.1016/j.jclinepi.2015.05.029) - Patel, Burford and Ioannidis (2015), Journal of Clinical Epidemiology 68(9), 1046-1058. The same idea applied to observational epidemiology, under the name "vibration of effects".

=== step === complete
## One curve, read honestly

The same 100 employees. The same eight defensible choices.

One analysis alone, the plain unadjusted comparison, gave a gap of 0.477 hours and a p-value of 0.111. On its own, that result said little: promising, but not significant.

The full curve said more. Every one of the eight specifications pointed the same direction. The size moved nearly fourfold across them, from 0.153 to 0.607 hours. And when the curve's own median was tested against 2000 null-world curves built by shuffling the nudge label, the real curve landed in the thin tail, but not thin enough: a two-sided p-value of 0.069, suggestive and short of the conventional 0.05.

What the method cannot do is cover a choice nobody thought to list. This curve varied three choices. A different outcome, a different model, or a different population would each need a curve of its own.

- A specification is one complete, defensible way of running an analysis: one option per choice, nothing left open.
- Sorting every defensible specification into a curve checks whether a result's sign and its size survive the choices behind it.
- Counting how many specifications clear p < .05 overstates the evidence, because the specifications share the same data and are not independent tests.
- Comparing the curve's own summary statistic to a null distribution, built by permutation, is the honest way to ask whether the whole curve is more extreme than chance alone would produce.

That is the honest version of the result: a direction you can trust, a size still uncertain, and a pattern that leans real without quite clearing the bar.
