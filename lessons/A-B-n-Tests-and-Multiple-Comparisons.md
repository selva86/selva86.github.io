---
title: "Experiment Sensitivity Lesson 7: A/B/n Tests and Multiple Comparisons"
catalog_blurb: "How to test several variants against one control without inflating false positives."
description: "Juniper tests three product photos against one control at once. Three tests inflate false positives, until a Bonferroni correction brings the rate back down."
keywords: "A/B/n test, multiple comparisons, Bonferroni correction, Holm correction, family-wise error rate, false positive rate, multiplicity, p-value adjustment, online experiments, hypothesis testing"
post_type: "LESSON"
curriculum_id: "3.50.7"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "7"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "Interleaving.html"
course_prev: "Sequential-Testing-and-Always-Valid-Inference.html"
---

=== step === cover
## A/B/n Tests and Multiple Comparisons

Today let's understand what happens when you test several new ideas against one control at the same time, instead of testing them one at a time.

Juniper is an online retailer that wants a better photo on its product page. Instead of picking one new photo and testing it against the current one, Juniper tests three new photos, call them B, C and D, against the current photo, A, all in the same experiment.

Juniper splits a pool of 80,000 visits evenly across the four versions, 20,000 each, over the same test window, and tracks the add-to-cart rate: the share of visits where the shopper adds the product to their cart. Here is what each version earned.

::widget chart-plotter {"data":[{"x":"A","y":8.000},{"x":"B","y":8.405},{"x":"C","y":8.650},{"x":"D","y":8.145}],"geoms":["bar"],"x":"arm","y":"rate"}

Three of those four bars sit above A's 8.000%, and C sits furthest out, at 8.650%. Whether that gap is large enough to trust, once you are testing three new ideas instead of one, is exactly what this lesson works out.

=== step === concept
## What makes a test an A/B/n test

An experiment that tests one new idea against the current version is called an A/B test: A is the control, the version already running, and B is the one change being tried against it.

Juniper's test adds two more new versions into the same experiment: B, C and D, all tested against A at once. A test built that way, one control and more than one variant, is called an A/B/n test. The n simply stands for however many variants are running, three in Juniper's case, so this one could just as easily be called an A/B/C/D test.

Here is Juniper's test laid out in full: how many visits each version got, how many of those visits ended in an add-to-cart, and the rate that works out to.

::widget styled-table {"cols":["arm","visits","add-to-carts","rate"],"rows":[["A",20000,1600,"8.000%"],["B",20000,1681,"8.405%"],["C",20000,1730,"8.650%"],["D",20000,1629,"8.145%"]],"formats":{"visits":"comma","add-to-carts":"comma"},"title":"Add-to-cart rate by arm","note":"20,000 visits per arm, over the identical test window."}

Every visit landed on exactly one of the four versions, 20,000 each, drawn from the same pool of 80,000 visits over the same test window.

=== step === concept
## Why one shared control instead of three separate tests

::prose-only states why one shared window beats three separate tests, against the counts already on the page; no new numbers needed

Juniper could have tested the three new photos one at a time instead: run B against A for a month, then test C against how A performed when it was last measured, then D the same way, each against its own separate control.

The trouble is that A's own rate does not hold still from month to month. Traffic mix shifts, a promotion runs, the season changes, and the add-to-cart rate drifts for reasons that have nothing to do with any photo. Test B against this month's A and C against a different month's A, and any drift in A's own rate gets mixed in with whatever the photo itself did.

Running all four versions over the identical window instead, 20,000 visits apiece, removes that problem. A's rate over that same window is the one fixed number every variant gets measured against, so whatever traffic shifted or season changed, it shifted and changed for A, B, C and D alike. The comparison is then between photos, not between months.

=== step === quiz
## Quick check: what the control actually buys you

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- It is cheaper to run one four-arm test than three separate ones. ::no That is true as a side effect, but it is not the statistical reason every version runs over the same window.
- Every version is measured against the same baseline traffic, in the same window, so a difference cannot be mistaken for a change in traffic over time. ::ok Exactly. The rate the control earned in that window is the one fixed number every variant is judged against, so whatever shifted in traffic shifted for all four versions together.
- Once there are three new variants, the current page no longer needs to keep running at all. ::no There has to be something for a variant rate to be compared against. Drop the control and there is nothing left to call a win or a loss.

=== step === concept
## Three variants, three separate questions

Testing B, C and D against A in the same experiment still means asking three separate questions: does B's rate differ from A's, does C's differ from A's, and does D's differ from A's. Each of those is its own two-proportion test, run at the usual 0.05 significance level, the same as if only one variant were being tested.

The difference is that Juniper is not running that test once. It is running it three times, once per variant, which means three separate chances for a false positive, a test coming back below 0.05 on a variant that is really no different from A.

Here is what the three tests actually return, run on the counts behind each version's rate.

```r
# Run a two-proportion test for each variant against the shared control, A
juniper <- data.frame(
  arm = c("A", "B", "C", "D"),
  add_to_cart = c(1600, 1681, 1730, 1629),
  visits = c(20000, 20000, 20000, 20000)
)

test_B <- prop.test(juniper$add_to_cart[c(2, 1)], juniper$visits[c(2, 1)], correct = FALSE)
test_C <- prop.test(juniper$add_to_cart[c(3, 1)], juniper$visits[c(3, 1)], correct = FALSE)
test_D <- prop.test(juniper$add_to_cart[c(4, 1)], juniper$visits[c(4, 1)], correct = FALSE)

round(c(B = test_B$p.value, C = test_C$p.value, D = test_D$p.value), 4)
#>      B      C      D 
#> 0.1400 0.0186 0.5945 
```

Setting correct = FALSE turns off a small continuity adjustment that prop.test() applies by default, so the result lines up exactly with the plain two-proportion z-test.

B's p-value, 0.1400, and D's, 0.5945, both sit well above 0.05. C's, 0.0186, sits below it, which taken alone would look like a real win. But C's p-value is one of three Juniper ran, not the only one, and running three tests instead of one changes how much a p-value below 0.05 is actually worth.

=== step === widget
## Watching the false-positive rate climb, and fall back under correction

Each of Juniper's three tests carries its own 5% chance of a false positive, on its own. But run three such tests on a true null, nothing really different in any variant, and the chance that at least one of the three comes back below 0.05 is higher than 5%, because there are now three separate chances for one of them to trip the wire.

Here is that effect simulated directly. The widget below is its own pool of simulated tests, not Juniper's real numbers, every one of them drawn under a true null so nothing in it is actually different. The slider sets k, the number of tests in the family, starting at k = 3 to match Juniper's three variants.

::widget multiplicity-sim {"kMax":15,"kStart":3,"alpha":0.05,"nStudies":4000,"corrections":["none","bonferroni","holm"],"seed":11,"study":1}

With no correction switched on, the chance of at least one false positive climbs well past 5% as k grows. The formula behind the dashed line is \(1 - (1 - \alpha)^k\), with \(\alpha = 0.05\): it works out to 14.26% at k = 3, 22.62% at k = 5, and 40.13% at k = 10. That is not a quirk of Juniper's data. It is what happens to the false-positive rate of any family of independent tests once you stop running just one.

Switching the toggle to Bonferroni or Holm brings that rate back down to 5%, at every value of k. Both corrections work by judging each individual test against a stricter bar than 0.05, so that the chance across the whole family of tests stays at 5%, not just the chance for any one test by itself.

=== step === concept
## Bonferroni and Holm, applied to Juniper's own p-values

Judging each test against a stricter bar than 0.05 is what keeps a whole family's false-positive rate at 5% instead of letting it climb. The simplest way to set that stricter bar is the Bonferroni correction: divide alpha by k, the number of tests in the family, and judge every test against that smaller number instead of 0.05.

For Juniper's three tests, k = 3, so the Bonferroni bar is alpha / 3 = 0.05 / 3 = 0.0167 instead of 0.05. Each of B, C and D's p-values now has to clear that smaller number before Juniper can call it a real difference.

R's p.adjust() function applies this correction directly, handing back adjusted p-values that can be compared to the plain 0.05 bar instead of comparing the raw p-values to alpha / k by hand.

```r
# Recreate the three raw p-values, then apply both corrections
juniper <- data.frame(
  arm = c("A", "B", "C", "D"),
  add_to_cart = c(1600, 1681, 1730, 1629),
  visits = c(20000, 20000, 20000, 20000)
)

raw_p <- c(
  B = prop.test(juniper$add_to_cart[c(2, 1)], juniper$visits[c(2, 1)], correct = FALSE)$p.value,
  C = prop.test(juniper$add_to_cart[c(3, 1)], juniper$visits[c(3, 1)], correct = FALSE)$p.value,
  D = prop.test(juniper$add_to_cart[c(4, 1)], juniper$visits[c(4, 1)], correct = FALSE)$p.value
)

bonferroni_p <- p.adjust(raw_p, method = "bonferroni")
holm_p <- p.adjust(raw_p, method = "holm")

round(bonferroni_p, 4)
#>      B      C      D 
#> 0.4199 0.0559 1.0000 
round(holm_p, 4)
#>      B      C      D 
#> 0.2799 0.0559 0.5945 
```

Bonferroni multiplies each test's own raw p-value by k = 3, capping the result at 1. B's raw p-value becomes 0.4199, C's becomes 0.0559, and D's becomes 1.0000. All three are now compared to the plain 0.05 bar instead of 0.0167.

Holm's adjusted p-values, 0.2799, 0.0559 and 0.5945, are not identical to Bonferroni's on B and D, but they agree exactly on C, the smallest of the three raw p-values. That is not a coincidence. Holm's own first step multiplies the smallest p-value by k, exactly like Bonferroni does, so whenever the smallest p-value is the one that matters, the two corrections land on the same number.

=== step === concept
## What the extra arms cost you

Juniper split one pool of 80,000 visits across four versions, 20,000 each. Had Juniper tested only one new photo against A instead of three, the same 80,000 visits over the same window would have split across just two versions, 40,000 each, twice the sample behind that one comparison.

Here is that split, computed directly.

```r
# Compare the per-arm sample size in a four-arm test against a plain two-arm test
pool <- 80000
four_arm <- pool / 4
two_arm <- pool / 2
four_arm
#> [1] 20000
two_arm
#> [1] 40000
```

A smaller sample per arm makes a real difference harder to detect, since it has fewer visits to show itself in. On top of that, each comparison is also judged against alpha / 3 = 0.0167 instead of the plain 0.05, a stricter bar for the exact same gap to clear.

Both work in the same direction: a smaller sample makes a real effect harder to see, and a stricter bar makes it harder to call significant even once you do see it. That is the price Juniper pays for testing three new photos together instead of one.

=== step === widget
## Zooming into one test: variant C against the corrected bar

Every two-proportion test boils down to one number, a test statistic, measuring how far the observed gap sits from zero in standardized units. The widget below shows the same bell-shaped null distribution any such test is measured against, with a slider for how far out that test statistic sits and the matching p-value read off both tails.

Here is variant C's own test statistic, found the same way any two-proportion test produces one.

```r
# Find the test statistic behind variant C's p-value, the number the widget below drags along
juniper_c <- data.frame(
  arm = c("A", "C"),
  add_to_cart = c(1600, 1730),
  visits = c(20000, 20000)
)

c_test <- prop.test(juniper_c$add_to_cart[c(2, 1)], juniper_c$visits[c(2, 1)], correct = FALSE)
z <- sqrt(c_test$statistic)
round(z, 3)
#> X-squared 
#>     2.353 
```

That 2.353 is C's chi-squared test statistic, square-rooted. A two-proportion test without the continuity correction and its chi-squared cousin always agree this way, so this is the same number either test produces for C. Drag the widget's slider to 2.35 and it reproduces C's test.

::widget null-distribution {"tails":2,"max":4,"start":2.35,"label":"z for variant C vs control"}

At 2.35, the widget reads a p-value of about 0.019, matching C's real p-value, 0.0186, to the precision shown. The widget marks this as reject H0 because it is only comparing that one number to the plain 0.05 line it is built around. But the Bonferroni bar for this test is 0.0167, not 0.05, and 0.0186 sits just above 0.0167, not below it. The plain reading and the corrected reading disagree here: one calls it significant, the other does not quite.

=== step === concept
## The call: what ships, and what does not yet

With alpha / 3 = 0.0167 as the bar every test has to clear, here is where B, C and D's adjusted p-values land, alongside the plain decision each one earns.

::widget styled-table {"cols":["variant","raw p","adjusted p","decision"],"rows":[["B","0.1400","0.4199","no"],["C","0.0186","0.0559","not yet"],["D","0.5945","1.0000","no"]],"title":"Corrected verdicts for B, C and D","note":"Each adjusted p-value is judged against the plain 0.05 bar."}

B's adjusted p-value, 0.4199, and D's, 1.0000, are nowhere near 0.0167 or even the plain 0.05, so neither ships on this data. C's adjusted p-value, 0.0559, is the closest of the three, but it sits above 0.0167, and above the plain 0.05 too once corrected, so it does not clear the bar either, not yet.

The honest call is that nothing ships on this round of data, and that is not the same as saying the test failed. C's raw gap, 8.650% against A's 8.000%, is exactly the kind of result that three-variant testing makes you double-check before trusting: a result that looks real on its own and stops looking quite as real once the other two tests running alongside it are accounted for.

=== step === quiz
## Closing quiz: reading a corrected result right

A teammate sees the raw p-value for variant C, 0.0186, notices it clears 0.05, and wants to ship it. Which call is right?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Ship it. The raw p-value is what decides this, and 0.0186 is below 0.05. ::no The raw p-value only answers the question for a single test run alone. Variant C ran alongside two other tests, and its p-value has to be judged against all three together.
- Switch to the Holm correction instead of Bonferroni, since Holm is less strict and variant C might pass under it. ::no Holm and Bonferroni land on exactly the same adjusted value for variant C, 0.0559, because the first step of Holm is the same comparison Bonferroni makes on the smallest p-value. Switching methods does not change the verdict here.
- The adjusted p-value, 0.0559, is what the three-comparison test has to clear, and it does not. ::ok Right. The raw p-value for variant C only looks clean when it is judged alone. Once it is judged against the other two tests that ran alongside it, 0.0559 is the number that decides it, and that is still above 0.05.

=== step === tryit
## Your turn: correct a new set of p-values

A different team runs its own test with four variants against one control, k = 4, and gets back four raw p-values: 0.03, 0.12, 0.009 and 0.045. Three of those four clear the plain 0.05 bar on their own.

Compute the Bonferroni threshold for k = 4, then apply the Bonferroni correction to all four p-values, and see how many still clear 0.05 once they are judged as a family instead of one at a time.

```r
# p_try holds four raw p-values from a new study: four variants
# against one control (k = 4), nothing corrected yet.
p_try <- c(0.03, 0.12, 0.009, 0.045)
alpha <- 0.05
k <- length(p_try)

# Compute alpha / k, the Bonferroni threshold for this family of 4 tests.
# Then apply the Bonferroni correction to all four p-values at once.
# Two lines. Press Check when you have them.
```
::check {"regex": "p[.]adjust[(]\\s*p_try\\s*,\\s*method\\s*=\\s*[\"']bonferroni[\"']\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: only the 0.009 p-value survives. Its adjusted value, 0.036, is the only one under 0.05 once all four are judged as one family.", "no": "Add a line that applies the correction to the whole vector at once: p.adjust(p_try, method = \"bonferroni\"). Then compare each of the four adjusted values to 0.05."}
::solution
```r
# Apply the Bonferroni correction to all four p-values at once
p.adjust(p_try, method = "bonferroni")
#> [1] 0.120 0.480 0.036 0.180
```

Only the 0.009 p-value survives: its adjusted value, 0.036, is the only one still under 0.05. The 0.03 and 0.045 p-values looked significant on their own, but their adjusted values, 0.120 and 0.180, both land well above 0.05 once judged as a family of four.

=== step === concept
## References

- Dunn, O.J. (1961). [Multiple Comparisons Among Means](https://doi.org/10.1080/01621459.1961.10482090). Journal of the American Statistical Association, 56(293), 52 to 64. The original source for dividing alpha by the number of tests, the idea Bonferroni's name is now attached to.
- Holm, S. (1979). [A Simple Sequentially Rejective Multiple Test Procedure](https://www.jstor.org/stable/4615733). Scandinavian Journal of Statistics, 6(2), 65 to 70. The step-down correction used alongside Bonferroni in this lesson.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers A/B/n tests and the multiple-comparisons correction a family of variants requires.
- Kohavi, R., Deng, A., Frasca, B., Walker, T., Xu, Y., and Pohlmann, N. (2013). [Online Controlled Experiments at Large Scale](https://doi.org/10.1145/2487575.2488217). Proceedings of the 19th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, 1168 to 1176. On the cultural, engineering, and trust challenges of running hundreds of controlled experiments at once inside one organization.

=== step === complete
## What an A/B/n test buys you, and what it costs

Juniper tested four versions of one page against each other, and worked through what that convenience actually costs in extra scrutiny. To recap:

- One control run alongside several variants, all in the same window, removes the risk of mistaking a change in traffic over time for a change in the photo itself.
- Testing three variants against one control is three separate hypothesis tests, and running all three uncorrected lets the chance of at least one false positive climb from the usual 5% to 14.26% at three variants, and to 40.13% at ten.
- A Bonferroni or Holm correction judges each test against alpha divided by k instead of the plain alpha, which is exactly what turned Juniper's apparent winner, C, back into not yet.
- The extra arms also cost a smaller sample per arm and a stricter bar to clear, the price of testing more ideas in one experiment instead of one at a time.

Juniper's honest result this round is that nothing ships yet, not because the test failed, but because none of the three variants cleared the bar that three tests require.
