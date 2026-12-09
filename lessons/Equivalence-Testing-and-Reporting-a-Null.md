---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "5"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Bayesian-A-B-Testing.html"
course_next: "The-Experiment-Readout.html"
curriculum_id: "3.100.5"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 5: Equivalence Testing and How to Report a Null Result"
catalog_blurb: "How to test against a margin set in advance, so a null result counts."
description: "Harborlane's CDN swap comes back p = 0.95, not significant. That does not prove it's safe. Here's how to test for safety properly, and report it honestly."
keywords: "equivalence testing, TOST, two one-sided tests, equivalence margin, non-inferiority testing, confidence interval shortcut, reporting a null result, statistical versus practical significance, A/B testing, Schuirmann"
mathjax: false
webr: true
---

=== step === cover
## Equivalence Testing and How to Report a Null Result

Today let's understand how to test for "no meaningful difference" properly, using a simple and practical example.

Harborlane, an online retailer, wants to swap its product-image CDN, the service that delivers the photos on every product page, for a cheaper one, to cut hosting costs. Before making the swap, Harborlane ran an A/B test: half the visitors got the old CDN, half got the new one, and the team tracked revenue per visitor (RPV), the average amount each visitor spent, in both arms. The team agreed beforehand that a drop of more than $0.50 per visitor would wipe out the savings from the cheaper CDN. Anything smaller than that does not matter to the business.

So the question is not whether the two arms came out exactly equal. It is whether any difference between them is small enough to not matter. Here is how the two arms compared, on the run of this test used throughout this lesson.

::widget chart-plotter {"data":[{"x":"Control (old CDN)","y":24.91},{"x":"Treatment (new CDN)","y":24.89}],"geoms":["bar"],"x":"CDN version","y":"average revenue per visitor (dollars)"}

The two bars sit close together: $24.91 against $24.89, a gap of about two cents. Whether a gap that small (or a bigger one hiding behind it) is close enough to call the swap safe is a question about a boundary agreed on beforehand, not a question the bars can answer by themselves.

=== step === concept
## Why doesn't "not significant" mean "no effect"?

To test the CDN swap honestly, Harborlane needs more than one experiment to look at. This lesson uses five simulated versions of the same RPV test, one for each situation it needs to show you. Press Run to create them.

```r
# Create five simulated RPV experiments and the $0.50 equivalence margin
set.seed(2026)
control_a <- rnorm(3000, mean = 25.00, sd = 8)      # n = 3000, true gap $0.15
treatment_a <- rnorm(3000, mean = 24.85, sd = 8)
control_b <- rnorm(150, mean = 25.00, sd = 8)       # n = 150, true gap $0.15
treatment_b <- rnorm(150, mean = 24.85, sd = 8)
control_c <- rnorm(2000, mean = 25.00, sd = 8)      # n = 2000, true gap $1.40
treatment_c <- rnorm(2000, mean = 23.60, sd = 8)
control_d <- rnorm(200000, mean = 25.00, sd = 8)    # n = 200000, true gap $0.05
treatment_d <- rnorm(200000, mean = 24.95, sd = 8)
control_e <- rnorm(800, mean = 25.00, sd = 8)       # n = 800, true gap $0.30
treatment_e <- rnorm(800, mean = 24.70, sd = 8)

margin <- 0.50   # the equivalence margin, in dollars of RPV
```

Each pair is the same kind of test: RPV for visitors who saw the old CDN against RPV for visitors who saw the new one, drawn from a normal distribution with a standard deviation of $8, a realistic spread for how much individual visitors spend. Only the sample size and the true underlying gap differ from pair to pair, and that is on purpose. It lets this lesson run the same question under different conditions and watch what changes.

Start with `control_b` and `treatment_b`, a small test: 150 visitors per arm.

```r
# The small test: 150 visitors per arm, ordinary two-sided t-test
t.test(control_b, treatment_b)
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  control_b and treatment_b
#> t = 1.1481, df = 295.16, p-value = 0.2519
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -0.7648217  2.9067362
#> sample estimates:
#> mean of x mean of y 
#>  25.57536  24.50440 
```

The control group averaged $25.58, the treatment group $24.50, a gap of $1.07. But p = 0.2519, well above the usual 0.05 cutoff, so this result is not significant: there is not enough evidence here to say the two arms differ at all.

Here is the trap. The easy read of "not significant" is "the swap is safe." But look at the 95% confidence interval: -0.76 to 2.91. That is the range of true RPV differences this data is consistent with, and it runs from a $0.76 drop to a $2.91 rise, more than five times wider than the $0.50 margin on either side.

[NOTE]
A non-significant test does not mean the two arms are the same. It can just as easily mean the test did not collect enough data to tell them apart. A true difference of exactly $0 and a true difference of $2 a visitor are both comfortably inside this interval.

So "not significant" told Harborlane nothing about whether the swap is safe. It only told them this test, with this many visitors, could not rule out a difference big enough to matter. To actually show the swap is safe, Harborlane needs a test built to answer "is this small enough," not "is this exactly zero."

=== step === concept
## The equivalence margin, set before you look at the data

That "small enough" boundary already has a name in this lesson: the $0.50 Harborlane agreed on before the test ran. In statistics it is called the equivalence margin: the size of difference the business has already decided it can live with, set from a cost-and-benefit decision, not from the data.

```r
# Draw the equivalence margin as a region on a number line
plot(NULL, xlim = c(-1, 1), ylim = c(0, 1), yaxt = "n", ylab = "",
     xlab = "difference in revenue per visitor (dollars)",
     main = "The equivalence margin")
rect(-margin, 0, margin, 1, col = "grey90", border = NA)
abline(v = c(-margin, 0, margin), lty = c(2, 1, 2))
text(c(-margin, 0, margin), 0.9, labels = c("-$0.50", "$0", "+$0.50"))
```

The shaded band is the margin: any true difference that lands inside it, a drop of less than $0.50 or a rise of less than $0.50, does not matter to the business. Anything outside it does.

Three things make a margin usable:

- It is a number, not a feeling. $0.50 a visitor, not "a small amount."
- It is set before the test runs, from what the business already knows it can afford, never adjusted afterward to fit whatever the data turned out to say.
- It has two sides. A margin this wide rules out a meaningful drop and a meaningful rise, because either one changes the decision.

With the margin fixed, Harborlane now has a real target: show that the true difference in RPV sits inside that band, not just that a test failed to find a difference.

=== step === quiz
## Quick check: is "not significant" the same as "equivalent"?

Here's that small test again: control_b against treatment_b, a $1.07 gap, p = 0.2519, 95% confidence interval -0.76 to 2.91. Against the $0.50 margin, what does that result actually show about whether the CDN swap is safe?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- The swap is safe. The test found no significant difference, so the two arms perform the same. ::no
- Nothing much. The interval runs from a $0.76 drop to a $2.91 rise, far wider than the $0.50 margin on either side, so the test could not rule out a meaningful difference either way. ::ok Right. A result that could just as easily be a real $2 gain as a real $1 loss has not shown anything close to equivalence. The test simply did not collect enough data to tell.
- The swap hurt revenue. The sample shows a $1.07 drop for the treatment group, and that is bigger than the margin. ::no
- The test needs a wider margin, not more visitors. ::no A wider margin would only make it easier to call something equivalent. It would not fix the real problem: this test did not collect enough data to tell a true $0 difference apart from a true $2 difference. A point estimate on its own, without knowing how much it could be off by, proves nothing. The fix is a bigger sample, not a looser bar.

=== step === concept
## The two one-sided tests behind TOST

Equivalence needs a test built for it, and the standard one is called TOST, short for "two one-sided tests." The idea is to flip the usual test on its head. Instead of asking "is the difference zero," TOST asks two narrower questions, one for each edge of the margin:

- Is the true difference greater than -$0.50? (ruling out a meaningful drop)
- Is the true difference less than +$0.50? (ruling out a meaningful rise)

Only if both questions get a yes can Harborlane call the result equivalent. Run both on `control_a` and `treatment_a`, the bigger test from the setup block: 3,000 visitors per arm.

```r
# The two one-sided tests behind TOST, run on control_a / treatment_a
lower_test <- t.test(control_a, treatment_a, mu = -margin, alternative = "greater")
lower_test
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  control_a and treatment_a
#> t = 2.4776, df = 5993.2, p-value = 0.006627
#> alternative hypothesis: true difference in means is greater than -0.5
#> 95 percent confidence interval:
#>  -0.3280014        Inf
#> sample estimates:
#> mean of x mean of y 
#>  24.90677  24.89488 
```

The `mu = -margin` argument tells `t.test()` to test against -$0.50 instead of 0, and `alternative = "greater"` asks whether the true difference sits above that boundary. The two means, $24.91 and $24.89, put the observed gap at about $0.01, and t measures how many standard errors that tiny gap sits above -$0.50: t = 2.48, with p = 0.0066. That clears 0.05, so this first question gets a yes: the data rules out a true drop of $0.50 or worse.

Now the other edge, mu = +margin, checking the gap is not a meaningful rise either.

```r
# The other one-sided test: is the gap below the +$0.50 edge of the margin?
upper_test <- t.test(control_a, treatment_a, mu = margin, alternative = "less")
upper_test
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  control_a and treatment_a
#> t = -2.3625, df = 5993.2, p-value = 0.009093
#> alternative hypothesis: true difference in means is less than 0.5
#> 95 percent confidence interval:
#>       -Inf 0.3517892
#> sample estimates:
#> mean of x mean of y 
#>  24.90677  24.89488 
```

p = 0.0091 here, also under 0.05. Both edges clear the bar, so both one-sided questions get a yes.

Since equivalence needs BOTH tests to pass, the overall result is only as strong as its weaker half. That is why TOST's own p-value is defined as the larger of the two: here, 0.0091.

```r
# TOST's p-value is the larger (weaker) of the two one-sided p-values
tost_p <- max(lower_test$p.value, upper_test$p.value)
round(tost_p, 4)
#> [1] 0.0091
```

A widget makes the lower test's logic easier to see. It always draws its null distribution centered at zero, so to use it for a test centered at -$0.50, first standardize: ask how many standard errors the observed $0.01 gap sits above -$0.50. That distance is exactly the lower test's own t-statistic, 2.48.

::widget null-distribution {"tails":1,"max":4,"start":2.48,"label":"lower-test t"}

Drag the slider down toward zero and watch the shaded tail grow. That tail is the lower test's p-value. At 2.48 it has shrunk to 0.0066, which is small enough to say the $0.01 gap sits reliably above -$0.50, not just by luck.

=== step === concept
## How to read a TOST verdict off a confidence interval

Running two one-sided tests by hand every time is more work than most people want. There is a shortcut, and it gives the exact same verdict from one line of code: a 90% confidence interval.

Why 90% and not the usual 95%? Each one-sided test above used up 5% of risk on one side only. A 90% two-sided interval spends that same 5% on each side, split the same way, so the two add up to the identical risk budget as the pair of one-sided tests. If the whole 90% interval sits inside the margin, both one-sided tests have already passed.

```r
# The same verdict, read off a 90% confidence interval
ci_a <- t.test(control_a, treatment_a, conf.level = 0.90)$conf.int
round(ci_a, 2)
#> [1] -0.33  0.35
```

-0.33 to 0.35 sits entirely inside -0.50 to 0.50. Same verdict as the two tests above, in one line instead of two.

Sample size decides whether the interval fits. Here is the same 90% interval at the small test's 150 visitors per arm, and again at a much bigger one, 200,000 per arm.

```r
# The same 90% CI at two other sample sizes
ci_b <- t.test(control_b, treatment_b, conf.level = 0.90)$conf.int
ci_d <- t.test(control_d, treatment_d, conf.level = 0.90)$conf.int
round(ci_b, 2)
#> [1] -0.47  2.61
round(ci_d, 2)
#> [1] 0.02 0.10
```

At 150 visitors per arm the interval runs from -0.47 to 2.61: it crosses the margin on the high side, so it rules nothing out. At 3,000 it sits entirely inside, -0.33 to 0.35. At 200,000 it narrows further still, 0.02 to 0.10, and stays comfortably inside. More visitors narrow the interval, and a narrow enough interval is what actually buys the verdict "equivalent."

=== step === concept
## The four outcomes a TOST pair can return

Every test Harborlane runs now returns two numbers: the ordinary two-sided p-value, and the TOST p-value. Together they sort any result into one of four outcomes, depending on whether each one clears 0.05.

Run both on all four scenarios from the setup block.

```r
# The TOST p-value as a reusable function, then all four scenarios at once
tost <- function(ctrl, trt, margin) {
  lower <- t.test(ctrl, trt, mu = -margin, alternative = "greater")
  upper <- t.test(ctrl, trt, mu = margin, alternative = "less")
  max(lower$p.value, upper$p.value)
}

results <- data.frame(
  scenario = c("a: n=3000", "b: n=150", "c: n=2000", "d: n=200000"),
  ordinary_p = c(t.test(control_a, treatment_a)$p.value,
                 t.test(control_b, treatment_b)$p.value,
                 t.test(control_c, treatment_c)$p.value,
                 t.test(control_d, treatment_d)$p.value),
  tost_p = c(tost(control_a, treatment_a, margin),
             tost(control_b, treatment_b, margin),
             tost(control_c, treatment_c, margin),
             tost(control_d, treatment_d, margin))
)
results$ordinary_p <- format(signif(results$ordinary_p, 3), scientific = TRUE)
results$tost_p <- format(signif(results$tost_p, 3), scientific = TRUE)
print(results, row.names = FALSE)
#>     scenario ordinary_p   tost_p
#>    a: n=3000   9.54e-01 9.09e-03
#>     b: n=150   2.52e-01 7.30e-01
#>     c: n=2000   1.82e-09 1.00e+00
#>  d: n=200000   1.44e-02 1.76e-67
```

Place all four on a grid: significant or not along one side, equivalent or not along the other.

```r
# Place the four scenarios on a significant/equivalent grid
plot(NULL, xlim = c(0, 2), ylim = c(0, 2), xaxt = "n", yaxt = "n",
     xlab = "", ylab = "", main = "The four outcomes a TOST pair can return")
abline(h = 1, v = 1, lty = 2)
axis(1, at = c(0.5, 1.5), labels = c("not significant", "significant"))
axis(2, at = c(0.5, 1.5), labels = c("not equivalent", "equivalent"))
text(0.5, 1.5, "a: equivalent")
text(0.5, 0.5, "b: inconclusive")
text(1.5, 0.5, "c: meaningfully different")
text(1.5, 1.5, "d: significant but trivial")
```

Read the four cells:

- **Meaningfully different** (scenario c, the true $1.40 drop): significant and not equivalent. The ordinary test found a real effect, and it is too big to fit inside the margin either. This is the result Harborlane should act on and hold the swap for.
- **Significant but trivial** (scenario d, 200,000 visitors): significant and equivalent at the same time. That test was built with a true gap of just $0.05, and with 200,000 visitors per arm, even a gap that tiny still clears 0.05. But the margin says a nickel does not matter, so this is still safe to ship.
- **Equivalent** (scenario a, 3,000 visitors): not significant, and equivalent. The ordinary test found nothing, and the margin confirms why: the true gap is small enough that it was never going to show up as "significant" in the first place.
- **Inconclusive** (scenario b, 150 visitors): not significant, and not equivalent either. This is the one that actually needs more data. Nothing here lets Harborlane say the swap is safe or unsafe.

"Not significant" only ever lands in the bottom row, and it splits into two very different stories: equivalent, where the sample was big enough to show the gap is genuinely small, and inconclusive, where it was not. Mixing those two up is the mistake this whole lesson is built to stop.

=== step === concept
## How to report a null result without overclaiming

Harborlane's actual result was scenario a: 3,000 visitors per arm, margin $0.50, 90% confidence interval -0.33 to 0.35. A report of this result needs exactly three numbers: the margin that was agreed on, the interval the data produced, and the verdict those two numbers support together.

::widget styled-table {"cols":["margin","90% CI","verdict"],"rows":[["$0.50","-$0.33 to $0.35","equivalent"]],"title":"Harborlane CDN swap: RPV equivalence result","note":"n = 3000 visitors per arm. Margin agreed before the test ran."}

Toggle to the raw print and back. The report table adds nothing the raw numbers did not already have. It only arranges them so a reader can check the claim in one glance: the margin was $0.50, the interval landed at -0.33 to 0.35, which sits inside it, so the swap is equivalent.

Compare that against the dishonest shortcut: reporting the small test's result, control_b against treatment_b, as "p = 0.2519, not significant, so the swap is safe." That sentence never mentions a margin, never shows an interval, and uses "not significant" to mean "equivalent," when the two sit in different cells of the four outcomes: one is a genuine finding, the other is just a test that never had the power to find out.

[TIP]
Report the margin, the interval, and the verdict together, every time. A p-value alone cannot carry the claim "this difference is too small to matter." Only a margin set in advance, and an interval that lands inside it, can.

=== step === quiz
## Quick check: which of the four outcomes is this?

Scenario d, the 200,000-visitors-per-arm test: ordinary two-sided p = 0.0144, TOST p far below 0.0001, 90% confidence interval $0.02 to $0.10. Which of the four outcomes does that combination match?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Meaningfully different. The ordinary test is significant, so there is a real effect here. ::no
- Significant but trivial. The test is significant, and the equivalence test also passes, so the difference is real but too small to matter. ::ok Right. A result can be statistically significant and equivalent at the same time. This test was built with a true gap of just $0.05, and with 200,000 visitors per arm, even a gap that tiny clears the 0.05 bar. The margin is what tells you a nickel is not worth acting on.
- Equivalent. The 90% interval sits entirely inside the margin. ::no
- Inconclusive. A result cannot be both significant and equivalent, so something here does not add up. ::no A result can absolutely be both. Significant only says the difference is probably not exactly zero. Equivalent says the difference, whatever it is, is small enough not to matter. With enough visitors, as here, both can be true of the very same nickel.

=== step === tryit
## Your turn: run the test and write the verdict

One more Harborlane test, held back until now: `control_e` and `treatment_e`, 800 visitors per arm, already sitting in your session from the setup block at the start of this lesson. Run the TOST on them and work out the verdict.

```r
# Run the TOST on control_e / treatment_e and state the verdict
diff_e <- mean(control_e) - mean(treatment_e)
round(diff_e, 4)

# Fill in the two one-sided tests against the margin: lower_e with
# mu = -margin and alternative = "greater", upper_e with mu = margin
# and alternative = "less". Then tost_p_e <- max of their two
# p-values, and verdict_e <- "equivalent" if tost_p_e < 0.05, else
# "inconclusive". Four lines. Press Check when you have them.
```
::check {"regex": "alternative\\s*=\\s*\"greater\"[\\s\\S]*alternative\\s*=\\s*\"less\"[\\s\\S]*verdict_e\\s*<-\\s*\"inconclusive\"", "gate": true, "difficulty": "intermediate", "ok": "Right: the TOST p-value comes out to 0.1089, above 0.05, so the test cannot rule out a difference as large as the margin in either direction. The ordinary p-value is 0.9918, so neither test found anything. This result is inconclusive, not equivalent.", "no": "Write lower_e <- t.test(control_e, treatment_e, mu = -margin, alternative = \"greater\"), then upper_e the same way with mu = margin and alternative = \"less\". Take tost_p_e <- max(lower_e$p.value, upper_e$p.value), then set verdict_e to \"equivalent\" if tost_p_e < 0.05, else \"inconclusive\"."}
::solution
```r
# Fill in the two one-sided tests, then the TOST p-value and the verdict
lower_e <- t.test(control_e, treatment_e, mu = -margin, alternative = "greater")
upper_e <- t.test(control_e, treatment_e, mu = margin, alternative = "less")
tost_p_e <- max(lower_e$p.value, upper_e$p.value)
verdict_e <- if (tost_p_e < 0.05) "equivalent" else "inconclusive"

round(c(diff = diff_e, lower_p = lower_e$p.value, upper_p = upper_e$p.value, tost_p = tost_p_e), 4)
#>    diff lower_p upper_p  tost_p 
#>  0.0042  0.1051  0.1089  0.1089 
verdict_e
#> [1] "inconclusive"
```

A gap of $0.0042 is one of the smallest gaps in this entire lesson, closer to zero than even scenario a's, yet this is the one scenario of the five that stays inconclusive. The gap itself was never the problem. 800 visitors per arm was not enough to pin the true difference down tightly enough to rule out a $0.50 move in either direction. A small observed gap does not automatically mean a safer verdict. It means nothing at all until the test around it is narrow enough to trust.

=== step === concept
## References

- [A comparison of the two one-sided tests procedure and the power approach for assessing the equivalence of average bioavailability](https://doi.org/10.1007/BF01068419) - Schuirmann, D.J. (1987), Journal of Pharmacokinetics and Biopharmaceutics, 15(6), 657-680. The original paper behind the two one-sided tests this lesson runs on the Harborlane data.
- [Understanding equivalence and noninferiority testing](https://doi.org/10.1007/s11606-010-1513-8) - Walker, E., and Nowacki, A.S. (2011), Journal of General Internal Medicine, 26(2), 192-196. A plain walkthrough of the margin and the 90% confidence interval shortcut used in this lesson.
- [Equivalence tests: a practical primer for t-tests, correlations, and meta-analyses](https://doi.org/10.1177/1948550617697177) - Lakens, D. (2017), Social Psychological and Personality Science, 8(4), 355-362. Worked TOST examples across several common test types.
- [Equivalence testing for psychological research: a tutorial](https://doi.org/10.1177/2515245918770963) - Lakens, D., Scheel, A.M., and Isager, P.M. (2018), Advances in Methods and Practices in Psychological Science, 1(2), 259-269. Covers how to choose a defensible margin before collecting data.

=== step === complete
## What you can now report

A margin set in advance turns "we found no effect" from a failure into an actual finding. Here is the full arc:

- An equivalence margin is a number, agreed before the data are seen, that marks how big a difference would actually matter.
- TOST runs two one-sided tests against that margin's two edges, or equivalently, checks whether a 90% confidence interval sits entirely inside it.
- Every result sorts into one of four outcomes: meaningfully different, significant but trivial, equivalent, or inconclusive. Only one of those four, equivalent, is a safe "ship it."
- Report it with three numbers together: the margin, the interval, and the verdict. Never a bare p-value standing in for all three.

Next, this lesson's result becomes one piece of a bigger document: a full experiment readout, with the other charts and caveats a stakeholder actually needs alongside it.
