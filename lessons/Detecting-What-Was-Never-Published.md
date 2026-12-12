---
title: "Meta-Analysis and Defensible Reporting Lesson 5: Detecting what was never published"
catalog_blurb: "See how publication bias inflates a pooled estimate, and how to catch it."
description: "See how keeping only the significant trials from 100 simulated ones inflates the pooled estimate, and test it with Egger's regression and trim-and-fill."
keywords: "publication bias, Egger's regression, trim-and-fill, funnel plot asymmetry, MNAR, missing not at random, file drawer problem, Duval and Tweedie, meta-analysis, meta-analysis in R"
post_type: "LESSON"
curriculum_id: "4.160.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "5"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "The-Garden-of-Forking-Paths.html"
course_prev: "Reading-a-Forest-Plot-and-a-Funnel-Plot.html"
---

=== step === cover
## Detecting what was never published

Today let's find out what a literature search quietly leaves out, and how to catch it.

Say a new sleep aid has been tested against a placebo in dozens of randomized trials, each one reporting its result as a standardized mean difference, SMD for short, in minutes of extra sleep. You search the published literature for every trial you can find, and twenty of them turn up.

Here is what those twenty trials show, pooled into one picture.

::widget forest-plot {"studies": [{"name":"Trial 01","est":0.786,"lo":0.261,"hi":1.311},{"name":"Trial 02","est":0.472,"lo":0.124,"hi":0.819},{"name":"Trial 16","est":0.288,"lo":0.003,"hi":0.574},{"name":"Trial 19","est":0.264,"lo":0.022,"hi":0.507},{"name":"Trial 29","est":0.577,"lo":0.176,"hi":0.978},{"name":"Trial 35","est":0.400,"lo":0.129,"hi":0.671},{"name":"Trial 40","est":0.386,"lo":0.063,"hi":0.709},{"name":"Trial 42","est":0.292,"lo":0.048,"hi":0.536},{"name":"Trial 43","est":0.460,"lo":0.193,"hi":0.728},{"name":"Trial 45","est":0.299,"lo":0.022,"hi":0.577},{"name":"Trial 53","est":0.527,"lo":0.222,"hi":0.832},{"name":"Trial 63","est":0.324,"lo":0.075,"hi":0.574},{"name":"Trial 65","est":0.366,"lo":0.057,"hi":0.675},{"name":"Trial 68","est":0.662,"lo":0.383,"hi":0.941},{"name":"Trial 73","est":0.269,"lo":0.007,"hi":0.532},{"name":"Trial 78","est":0.566,"lo":0.229,"hi":0.903},{"name":"Trial 83","est":0.255,"lo":0.008,"hi":0.501},{"name":"Trial 86","est":0.366,"lo":0.108,"hi":0.624},{"name":"Trial 91","est":0.455,"lo":0.004,"hi":0.906},{"name":"Trial 100","est":0.497,"lo":0.206,"hi":0.788}], "xlab": "Standardised mean difference (SMD)", "effect": "SMD"}

Every one of the twenty lines sits clear of the dashed zero line, and so does the diamond at the bottom, pooled at about 0.39. On this evidence alone, the sleep aid looks like a real, respectable effect. But a search like this stops at twenty trials, and what never turned up is what changes the answer.

=== step === concept
## A result that goes missing because of its own value
::prose-only the MNAR concept defined in words; the simulation in the next step supplies the evidence

Sometimes data goes missing for reasons that have nothing to do with its value. A lab misplaces a blood sample, a sensor drops out during a storm, a participant moves away and cannot be reached for a follow-up call. None of those reasons care what the missing number would have been.

A trial that found nothing behaves differently. Picture twenty teams running the same sleep aid trial. The ones that find a clear benefit write it up and get it published without much trouble. The ones that find almost no difference, or a difference too small to be sure about, often never get written up at all: no journal wants a null result, or the team itself loses interest and moves to the next drug.

Notice what decided whether each trial disappeared. Not a coin flip, not a lost sample. The trial's own result decided its own fate, because a null result is far more likely to go unpublished than a positive one.

Statisticians have a name for exactly this pattern: when whether a value is missing depends on the value itself, it is called missing not at random, MNAR for short. Publication bias is a textbook case of it. Next, build one literature where MNAR can be seen happening in full view: every trial, published or not, is one whose truth is already known.

=== step === concept
## Building a literature where the truth is known

To see publication bias clearly, you need a literature where you already know the honest answer, which real data never gives you. So build one instead: simulate 100 trials of the sleep aid, every one of them drawn from the exact same true effect, an SMD of 0.20.

Real trials do not all enrol the same number of people, so give each of the 100 trials its own sample size, somewhere between 15 and 150 people per arm. A trial's precision depends on that size: with n people in each of the two arms, an SMD's standard error works out to roughly the square root of 2/n plus the SMD squared over 4n. Fewer people per arm means a bigger standard error, a noisier estimate.

Each trial's own result is then a draw from a normal distribution centred on the true 0.20, with that trial's own standard error setting how far the draw can wander. Once every trial has its estimate, it only reaches publication if its own two-sided p-value comes in under 0.05, the same bar any real result would have to clear.

```r
# Simulate 100 trials of one true effect and see how many would actually get published
set.seed(123)
n_per_arm <- sample(15:150, 100, replace = TRUE)
true_effect <- 0.20
se <- sqrt(2 / n_per_arm + 0.04 / (4 * n_per_arm))
est <- rnorm(100, true_effect, se)

z <- est / se
p_value <- 2 * (1 - pnorm(abs(z)))
published <- p_value < 0.05

table(published)
#> published
#> FALSE  TRUE 
#>    80    20 
```

Out of 100 trials built from one honest effect, only 20 clear the bar. The other 80 are not wrong. They measured the same true 0.20 with the same honesty, and just happened to land close enough to zero that their own test called them non-significant. Those 80 are exactly the file drawer: real results that a literature search will never see.

=== step === concept
## How far the survivors overstate the truth

You now have two literatures built from the identical 100 trials: the full, honest set of 100, and the 20 that would actually get published. Pool each one the same way, inverse-variance weighting, where every trial counts in proportion to 1 over its own standard error squared, so a precise trial pulls harder on the pooled answer than an imprecise one.

```r
# Pool the honest 100 and the published-only 20, the identical way, and compare
pool <- function(est, se) {
  w <- 1 / se^2
  pooled_est <- sum(w * est) / sum(w)
  pooled_se <- sqrt(1 / sum(w))
  ci <- pooled_est + c(-1, 1) * qnorm(0.975) * pooled_se
  c(est = pooled_est, se = pooled_se, lo = ci[1], hi = ci[2])
}

survivors <- data.frame(est, se)[published, ]

pooled_honest <- pool(est, se)
pooled_published <- pool(survivors$est, survivors$se)

round(pooled_honest, 3)
#>   est    se    lo    hi 
#> 0.191 0.016 0.160 0.221 
round(pooled_published, 3)
#>   est    se    lo    hi 
#> 0.393 0.033 0.327 0.458 
round(unname(pooled_published["est"] / pooled_honest["est"]), 2)
#> [1] 2.06
```

Pooling all 100 trials gives 0.191, close to the known truth of 0.20. Pooling only the 20 that got published gives 0.393, roughly double. Both numbers came out of the identical generating process, the same 100 trials, the same true effect. The only thing that differs between them is which trials a literature search would actually find, and that difference alone is enough to double the answer a reviewer would report.

=== step === widget
## What a funnel plot shows when trials go missing

A funnel plot takes the same trials and plots each one's own estimate against its own standard error, with standard error running down the page instead of across it. The most precise trials, the ones with the smallest standard error, sit near the top, and the least precise ones spread out along the wide bottom. A dashed funnel around the pooled line marks where trials should fall if nothing but ordinary sampling error is spreading them out.

Plot the 20 published trials this way, and add back six of the 80 non-significant trials, drawn as hollow markers at their own true, mostly near-zero positions, to see what the full picture would have looked like.

::widget funnel-plot {"studies": [{"name":"Trial 01","est":0.786,"se":0.2679},{"name":"Trial 02","est":0.472,"se":0.1772},{"name":"Trial 16","est":0.288,"se":0.1455},{"name":"Trial 19","est":0.264,"se":0.1239},{"name":"Trial 29","est":0.577,"se":0.2046},{"name":"Trial 35","est":0.400,"se":0.1384},{"name":"Trial 40","est":0.386,"se":0.1648},{"name":"Trial 42","est":0.292,"se":0.1243},{"name":"Trial 43","est":0.460,"se":0.1364},{"name":"Trial 45","est":0.299,"se":0.1418},{"name":"Trial 53","est":0.527,"se":0.1556},{"name":"Trial 63","est":0.324,"se":0.1273},{"name":"Trial 65","est":0.366,"se":0.1575},{"name":"Trial 68","est":0.662,"se":0.1425},{"name":"Trial 73","est":0.269,"se":0.1340},{"name":"Trial 78","est":0.566,"se":0.1719},{"name":"Trial 83","est":0.255,"se":0.1258},{"name":"Trial 86","est":0.366,"se":0.1316},{"name":"Trial 91","est":0.455,"se":0.2300},{"name":"Trial 100","est":0.497,"se":0.1486}], "missing": [{"est":0.176,"se":0.2025},{"est":-0.085,"se":0.1390},{"est":0.337,"se":0.1745},{"est":0.036,"se":0.1732},{"est":0.194,"se":0.1830},{"est":0.119,"se":0.1912}], "xlab": "Standardised mean difference (SMD)", "showFunnel": true}

Look at where the solid dots sit against the hollow ones. Every published trial lands on the positive side of the pooled line, at every level of precision. The hollow markers, the trials a search would miss, cluster near zero and sit at the wide, low-precision bottom, right where a null result would fall. That gap, a hole on the near-zero side of the funnel, is the visible signature of trials disappearing because of their own result.

=== step === quiz
## Quick check: what the gap does and does not show
::prose-only a one-question check on the MNAR framing and the funnel plot's gap already shown

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- The gap proves that exactly 80 trials were suppressed, since that is how many are missing from the 20 shown. ::no
- The gap sits at low precision and near-zero estimates, exactly where a suppressed null trial would land. That is consistent with publication bias, but it does not by itself name which trials were actually hidden. ::ok Right. A funnel plot's gap is a shape, and a shape is evidence, not an identification. It tells you where trials are missing from, not which specific trials went missing or how many.
- The gap shows nothing at all, since a funnel plot can only report the studies it is actually given. ::no A funnel plot only draws the studies you hand it, but the shape those studies make still carries information. A gap sitting exactly where a null, imprecise trial would sit is consistent with publication bias, even though the picture alone cannot name which trials are missing or prove they were suppressed on purpose.

=== step === widget
## A formal test for the gap: Egger's regression

A funnel plot's gap is something you read by eye, which makes it a judgment call. Egger's regression turns the same idea into a number. It regresses each trial's standardized estimate, its own estimate divided by its own standard error, on that trial's precision, 1 over its standard error.

If the funnel were symmetric, that regression line should pass close to zero when precision is zero, because an imprecise trial should be no more likely to land on one side of the pooled line than the other. A regression intercept that sits far from zero is funnel asymmetry, caught as a number instead of an impression.

Run that same regression on the 20 published trials.

::widget funnel-plot {"studies": [{"name":"Trial 01","est":0.786,"se":0.2679},{"name":"Trial 02","est":0.472,"se":0.1772},{"name":"Trial 16","est":0.288,"se":0.1455},{"name":"Trial 19","est":0.264,"se":0.1239},{"name":"Trial 29","est":0.577,"se":0.2046},{"name":"Trial 35","est":0.400,"se":0.1384},{"name":"Trial 40","est":0.386,"se":0.1648},{"name":"Trial 42","est":0.292,"se":0.1243},{"name":"Trial 43","est":0.460,"se":0.1364},{"name":"Trial 45","est":0.299,"se":0.1418},{"name":"Trial 53","est":0.527,"se":0.1556},{"name":"Trial 63","est":0.324,"se":0.1273},{"name":"Trial 65","est":0.366,"se":0.1575},{"name":"Trial 68","est":0.662,"se":0.1425},{"name":"Trial 73","est":0.269,"se":0.1340},{"name":"Trial 78","est":0.566,"se":0.1719},{"name":"Trial 83","est":0.255,"se":0.1258},{"name":"Trial 86","est":0.366,"se":0.1316},{"name":"Trial 91","est":0.455,"se":0.2300},{"name":"Trial 100","est":0.497,"se":0.1486}], "missing": [{"est":0.176,"se":0.2025},{"est":-0.085,"se":0.1390},{"est":0.337,"se":0.1745},{"est":0.036,"se":0.1732},{"est":0.194,"se":0.1830},{"est":0.119,"se":0.1912}], "xlab": "Standardised mean difference (SMD)", "showFunnel": true}

Press "Run Egger's test on these studies" above and read the two numbers it returns: an intercept of 3.02, with p = 0.003. The slider below places that same 3.02 on a standard null distribution, so you can drag it and see directly how far out in the tail it sits.

::widget null-distribution {"tails": 2, "max": 4, "start": 3.02, "label": "Egger intercept"}

An intercept this far from zero, with a p-value this small, would be rare if the funnel were really symmetric. Both numbers agree with what the plot already showed by eye: these 20 trials are not scattered evenly around the pooled line.

=== step === concept
## Trying to repair it: trim-and-fill

Once you suspect trials are missing, the next question is obvious: can you estimate how many, and correct for them? Trim-and-fill, due to Duval and Tweedie, tries exactly that.

The idea works like this. Centre every published trial's estimate on the pooled value, then rank them by how far each one sits from that centre, keeping track of which side of the centre each one falls on. If the funnel were symmetric, roughly as much rank should sit on one side as the other.

The amount of imbalance in that ranking tells you how many studies would need to be added, on the empty side, to even it back out. Once that count is estimated, mirror that many of the most extreme published trials across the pooled value, as stand-ins for the missing ones, and pool everything, published and mirrored, together again.

```r
# Hand-build Duval and Tweedie's trim-and-fill: estimate how many studies are missing, then mirror them in
rank_sum_missing <- function(est, se) {
  pooled0 <- pool(est, se)["est"]
  centered <- est - pooled0
  ranks <- rank(abs(centered))
  positive_rank_sum <- sum(ranks[centered > 0])
  n <- length(est)
  (4 * positive_rank_sum - n * (n + 1)) / (2 * n - 1)
}

k0 <- round(rank_sum_missing(survivors$est, survivors$se))
k0
#> [1] 2

pooled0 <- pool(survivors$est, survivors$se)["est"]
most_extreme <- order(survivors$est, decreasing = TRUE)[seq_len(k0)]
mirrored_est <- 2 * pooled0 - survivors$est[most_extreme]
mirrored_se <- survivors$se[most_extreme]

filled_est <- c(survivors$est, mirrored_est)
filled_se <- c(survivors$se, mirrored_se)

round(pool(survivors$est, survivors$se), 3)
#>   est    se    lo    hi 
#> 0.393 0.033 0.327 0.458 
round(pool(filled_est, filled_se), 3)
#>   est    se    lo    hi 
#> 0.373 0.032 0.310 0.436 
```

The procedure estimates 2 missing studies and mirrors them in. The filled pooled estimate moves from 0.393 down to 0.373, closer to the honest 0.191 than the raw survivor-only number was, but nowhere near it. Trim-and-fill nudges the estimate in the right direction. It does not recover the truth, because it is reconstructing two imagined studies from a shape in the data, not finding the 80 real trials that actually went missing.

=== step === concept
## What a significant Egger's test does not prove

Egger's regression and trim-and-fill both respond to the same thing: a funnel that leans to one side. But a lopsided funnel has more than one possible cause, and it is worth seeing the other one before trusting either tool as a verdict.

Build a second, completely different hundred-trial literature. This time, nothing gets suppressed. Every one of the 100 trials gets published, no matter what it finds.

But the true effect itself is no longer one fixed number: smaller trials genuinely carry a bigger true effect than larger ones, 0.20 plus 3 divided by the trial's own sample size. That is a real pattern in the world, not a missing-data problem at all.

```r
# A second hundred-trial run where nothing is suppressed, but smaller trials carry a bigger true effect
set.seed(7)
n_per_arm2 <- sample(15:150, 100, replace = TRUE)
true_effect2 <- 0.20 + 3 / n_per_arm2
se2 <- sqrt(2 / n_per_arm2 + 0.04 / (4 * n_per_arm2))
est2 <- rnorm(100, true_effect2, se2)

pooled_sim2 <- pool(est2, se2)
round(pooled_sim2, 3)
#>   est    se    lo    hi 
#> 0.259 0.016 0.229 0.290 

egger2 <- lm(I(est2 / se2) ~ I(1 / se2))
coefs2 <- summary(egger2)$coefficients
cat(sprintf("Egger intercept %.2f (p = %.3f)\n", coefs2[1, "Estimate"], coefs2[1, "Pr(>|t|)"]))
#> Egger intercept 0.97 (p = 0.009)
```

With all 100 trials published, nothing hidden at all, Egger's regression still returns an intercept of 0.97 with p = 0.009, comfortably significant. The pooled estimate, 0.259, is already a bit high because small trials really do carry a bigger effect here, and that same real pattern tilts the funnel exactly the way missing trials would. Egger's test cannot tell those two stories apart. It detects asymmetry, a lopsided funnel, and asymmetry has more than one honest cause.

=== step === quiz
## Quick check: where the overstatement comes from
::prose-only a closing quiz synthesising the two pooled estimates, the trim-and-fill repair, and the honest limit of Egger's test

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Pooling only the 20 significant trials gives 0.393, about double the 0.191 from the full honest population, a gap produced entirely by which trials happened to get published, since both pools came from one identical generating process. ::ok Right. The 100 trials and the 20 survivors share one true effect and one simulation. Nothing about sample size or the trials themselves changed between the two pools, only which ones a literature search would actually see.
- 0.393 is the trustworthy estimate, since every one of its 20 trials individually cleared statistical significance. ::no
- Running the trim-and-fill repair again would close this gap completely, since that is exactly what trim-and-fill is for. ::no Clearing significance tells you a trial's own result was unlikely under no effect, not that the set of trials that cleared it is a fair sample of every trial that was run. And trim-and-fill only partly closes the gap: it moved the estimate from 0.393 to 0.373, still well short of the honest 0.191, because it is reconstructing an imagined shape, not recovering the real missing trials.

=== step === tryit
## Your turn: judge a result from its two numbers alone

Suppose a different meta-analysis reports an Egger intercept of 1.8, with p = 0.04, and a trim-and-fill correction that shifts the pooled estimate by only 0.01, against a pooled standard error of 0.03. Work out whether that shift is large or small next to the standard error, the same kind of comparison that showed a trim-and-fill correction can still fall well short of an honest answer, and print a one-line verdict.

```r
# A third, unlabelled case: Egger intercept 1.8 (p = 0.04), trim-and-fill shifts the pooled estimate by 0.01
egger_intercept <- 1.8
egger_p <- 0.04
trim_fill_shift <- 0.01
pooled_se <- 0.03

# Compare trim_fill_shift to pooled_se, then cat() a verdict:
# "small" if the shift is less than one standard error, "large" otherwise.
```
::check {"regex": "trim_fill_shift\\s*[/<]\\s*pooled_se", "gate": true, "difficulty": "intermediate", "ok": "Right. 0.01 against a pooled se of 0.03 is about a third of one standard error, nowhere near large. A significant Egger's test paired with a correction that small is weak evidence of bias: the intercept says the funnel tilts, but the repair barely moves the number that matters.", "no": "Compare trim_fill_shift to pooled_se directly, for example trim_fill_shift / pooled_se or trim_fill_shift < pooled_se, then cat() whether that makes the correction small or large."}
::solution
```r
# Compare the trim-and-fill shift to the pooled standard error, then print a verdict
ratio <- trim_fill_shift / pooled_se
round(ratio, 2)
#> [1] 0.33

if (trim_fill_shift < pooled_se) {
  cat("small correction relative to the standard error\n")
} else {
  cat("large correction relative to the standard error\n")
}
#> small correction relative to the standard error
```

A significant Egger's test (p = 0.04) sitting next to a trim-and-fill shift this small is weak evidence of bias at best. The regression is picking up some tilt in the funnel, but whatever is causing it is not moving the pooled answer by anything that matters.

=== step === concept
## References

- [Bias in meta-analysis detected by a simple, graphical test](https://www.bmj.com/content/315/7109/629) - Egger, Davey Smith, Schneider and Minder (1997), BMJ 315(7109), 629-634. The paper that introduced the regression built by hand here.
- [Trim and fill: a simple funnel-plot-based method of testing and adjusting for publication bias in meta-analysis](https://doi.org/10.1111/j.0006-341X.2000.00455.x) - Duval and Tweedie (2000), Biometrics 56(2), 455-463. The source of the trim-and-fill procedure.
- [Funnel plots for detecting bias in meta-analysis: guidelines on choice of axis](https://doi.org/10.1016/S0895-4356(01)00377-8) - Sterne and Egger (2001), Journal of Clinical Epidemiology 54(10), 1046-1055. Why standard error belongs on a funnel plot's vertical axis.
- [Recommendations for examining and interpreting funnel plot asymmetry in meta-analyses of randomised controlled trials](https://www.bmj.com/content/343/bmj.d4002) - Sterne, Sutton, Ioannidis and colleagues (2011), BMJ 343, d4002. The paper behind the warning that asymmetry has more than one honest cause.
- [Publication Bias in Meta-Analysis: Prevention, Assessment and Adjustments](https://onlinelibrary.wiley.com/doi/book/10.1002/0470870168) - Rothstein, Sutton and Borenstein, eds (2005), Wiley. A full treatment of the file drawer problem and the tools built to catch it.

=== step === complete
## What two numbers can and cannot tell you

Egger's regression tests one specific thing: whether a trial's precision predicts its standardized estimate, which is what a lopsided funnel looks like as a number. Trim-and-fill answers a different question: if that lopsidedness were entirely caused by missing studies, what would the honest pooled estimate look like once you imagine them back in.

Neither one names which trials are actually missing, and neither one can tell publication bias apart from an honest pattern where smaller trials really do carry a different effect, because both causes bend a funnel the same way. A significant intercept paired with a correction too small to matter, as you just saw, is weak evidence at best.

That is why a sensitivity check, running both tools and reading them against each other, beats either one handed back alone as a verdict.
