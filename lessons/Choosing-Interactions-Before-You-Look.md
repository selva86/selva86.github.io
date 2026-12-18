---
title: "Regression Modeling Strategies Lesson 3: Pre-Specifying Regression Interactions"
catalog_blurb: "Why testing every possible interaction almost always turns up one that isn't real."
description: "Testing all 45 possible interactions in a 10-predictor model finds 3 that look real by chance alone. Learn why, and how to choose interactions honestly instead."
keywords: "interaction effects, data dredging, multiple comparisons, Bonferroni correction, degrees of freedom, subgroup analysis, p-hacking, regression modeling, R"
post_type: "LESSON"
curriculum_id: "4.70.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "3"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_next: "Paying-a-Penalty-to-Get-a-Better-Model.html"
course_prev: "Fitting-a-Curve-Without-Guessing-Its-Shape.html"
---

=== step === cover
## Pre-Specifying Regression Interactions

Today let's understand why hunting for interactions in a regression model is riskier than it looks.

Say you are building a regression model with ten candidate predictors, x1 through x10. You can add a term for how two of them might work together. That term is called an interaction: one predictor's effect on the outcome depends on the value of another. The trouble starts when you ask how many such pairs exist.

Ten predictors offer forty-five possible two-way pairings. Test every one against the usual 5% threshold, and something is going to come back looking real, whether or not anything is there.

::widget process-flow {"steps": [{"title": "Ten candidate predictors", "sub": "already sitting in the model"}, {"title": "Forty-five possible pairs", "sub": "every two-predictor interaction you could add"}, {"title": "Test every pair", "sub": "fit each one, read its p-value"}, {"title": "Some will look real", "sub": "purely by chance, not because anything is there"}]}

In the flow above, you search through many candidate pairs and end up with a result that looks like a discovery even when it is not one.

=== step === concept
## Ten predictors, forty-five interactions

Before you test anything, see where that number forty-five comes from.

With p predictors, you can form p(p-1)/2 distinct pairs. Order does not matter here: x1 paired with x2 is the same pair as x2 paired with x1, so you count each pair only once. For 10 predictors that works out to 10*9/2 = 45.

The dataset has 300 observations on 10 predictors named x1 through x10, with an outcome y built to have no relationship to any of them. Press Run to build it and confirm the count of pairs.

```r
# Build the running noise dataset: 300 observations, 10 predictors unrelated to y, and count the possible interaction pairs
set.seed(42)
n <- 300
p <- 10
X <- matrix(rnorm(n * p), nrow = n, ncol = p)
colnames(X) <- paste0("x", 1:p)
y <- rnorm(n)
noise_data <- data.frame(y = y, X)
choose(10, 2)
#> [1] 45
```

`rnorm(n * p)` draws 3,000 independent values from a standard normal distribution, and `matrix()` arranges them into 300 rows and 10 columns, one column per predictor. The code draws `y` the same way, completely separately from `X`, so nothing links any predictor to the outcome. Every true main effect and every true interaction in this dataset is exactly zero, by construction. So whatever looks significant later on came from chance alone, because there is nothing here to find.

=== step === concept
## A test decided before you saw the data

Suppose you had a reason to expect x1 and x2 to interact before you collected any of this data, perhaps a subject-matter argument for why the two would work together. You decide, in advance, to test that one pair and nothing else.

Fit the model with that single interaction and read its row in the coefficient table.

```r
# Fit the one interaction chosen before looking, x1:x2, and read its coefficient table
fit_x1x2 <- lm(y ~ x1 + x2 + x1:x2, data = noise_data)
summary(fit_x1x2)$coefficients
#>                 Estimate Std. Error     t value  Pr(>|t|)
#> (Intercept) -0.030431956 0.05828319 -0.52213952 0.6019637
#> x1           0.024251455 0.05909149  0.41040523 0.6818056
#> x2          -0.001856129 0.05932773 -0.03128603 0.9750625
#> x1:x2        0.060023110 0.06763074  0.88751228 0.3755237
```

Look at the x1:x2 row. Its p-value is 0.3755, nowhere near the usual 0.05 cutoff. That is the correct answer, because x1 and x2 do not interact in this data. When there is nothing to find, an honest, pre-specified test gives you a p-value that says so, plainly.

=== step === concept
## What happens when you test every pair

Now do the opposite. Instead of picking one pair in advance, test all 45 possible pairs on this same data and see what turns up.

```r
# Test every one of the 45 possible interactions on the identical data, and keep each one's estimate and p-value
vars <- paste0("x", 1:10)
pair_names <- c()
pair_pvals <- c()
pair_ests  <- c()
for (i in 1:9) {
  for (j in (i + 1):10) {
    f <- as.formula(paste0("y ~ ", vars[i], " + ", vars[j], " + ", vars[i], ":", vars[j]))
    fit_ij <- lm(f, data = noise_data)
    co <- summary(fit_ij)$coefficients
    pair_names <- c(pair_names, paste0(vars[i], ":", vars[j]))
    pair_pvals <- c(pair_pvals, co[4, 4])
    pair_ests  <- c(pair_ests, co[4, 1])
  }
}
sum(pair_pvals < 0.05)
#> [1] 3
pair_names[which.min(pair_pvals)]
#> [1] "x6:x9"
pair_ests[which.min(pair_pvals)]
#> [1] -0.1508463
min(pair_pvals)
#> [1] 0.006288086
```

The loop builds every pair from x1:x2 up to x9:x10, fits the same two-predictor-plus-interaction model 45 times, and keeps each interaction's estimate and p-value. Three of the 45 pairs come back below 0.05, even though not one interaction in this data is real. The smallest p-value belongs to x6:x9, with an estimate of -0.1508 and p = 0.0063. On its own, that result looks like a solid finding.

If the 45 tests were independent of each other, a rough formula would give you the chance of at least one false alarm: 1 minus the chance that no test raises one, which is 0.95 raised to the power of 45.

```r
# The rough chance that at least one of 45 independent 5%-risk tests comes back "significant"
1 - 0.95^45
#> [1] 0.9005597
```

That comes to about 90%. When you run 45 tests, each with a 5% chance of a false alarm, the odds are close to 9 in 10 that at least one of them clears the bar by chance alone, even when nothing in the data is real. The 45 pairs here share predictors with each other, so they are not quite independent, and the formula is only an approximation. The loop above already gave you the real count on this exact data: 3 out of 45.

In the widget below, you can try the same idea on any number of tests, not just 45.

::widget multiplicity-sim {"kMax": 45, "kStart": 1, "alpha": 0.05, "corrections": ["none"]}

Drag the slider up toward 45 with no correction switched on. The share of studies with at least one false "significant" result climbs toward the same near-90% figure the formula above just gave you. The widget is the general version of the one loop you ran on the noise data.

=== step === quiz
## Quick check: why does testing every pair find something?

You test all 45 interactions among the 10 noise predictors, and 3 of them come back below p = 0.05. Which statement reads that result correctly?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- A p-value below 0.05 is trustworthy no matter how many pairs were tested alongside it. ::no The p-value formula does not know how many other tests ran alongside this one. It assumes one test, decided on in advance. Here you ran 45, and the smallest p-value among them is not by itself a sign of anything real.
- Testing more pairs lowers each individual pair's own chance of a false positive. ::no Each pair still carries a 5% chance of a false positive, exactly as if you tested it alone. Adding more pairs leaves the risk for any one pair unchanged. It raises the chance that at least one of the 45 clears the bar by luck.
- Each test keeps its own 5% chance of a false positive, so testing 45 of them makes at least one false "finding" close to certain, which is not a sign that anything real was found. ::ok Right. Each of the 45 tests carries a 5% false-positive risk, and running that many of them makes at least one false alarm close to certain, near the 90% that the loop and widget both showed. Finding 3 "significant" pairs says nothing about whether any interaction here is real.
- Finding 3 of 45 pairs significant shows that most of the 45 interactions are real. ::no Every interaction in this dataset was built to be exactly zero. Finding 3 of 45 below 0.05 is close to what pure chance alone produces with that many tests. It is not evidence that any of those interactions, let alone most, are real.

=== step === concept
## What the search costs

When you test every pair instead of one, you pay two separate costs, and both come from the same cause: a search.

The first cost hits the p-value itself. The 0.0063 for x6:x9 did not come from a single test; it was the smallest of 45. A Bonferroni correction accounts for that by multiplying a p-value by the number of tests performed, which scales back a result that only looks strong because it was the best of many.

```r
# Correct the smallest found p-value for having tried 45 pairs
p.adjust(min(pair_pvals), method = "bonferroni", n = 45)
#> [1] 0.2829639
```

Once you account for 45 tests, the p-value for x6:x9 rises from 0.0063 to 0.283, nowhere near significant. Compare that against x1:x2 from two steps back. You chose that pair before looking, so it needed no correction at all: its honest p-value was already 0.3755. Both pairs end up in the same unremarkable place, and only x6:x9 needed a correction to get there.

The second cost hits the degrees of freedom, the amount of information left over once the model has used some of it to pin down its own coefficients. A model pays for every parameter it estimates out of the data's degrees of freedom. An interaction is not free: fitting one spends one more of them.

```r
# Compare degrees of freedom left over after fitting no interactions, one, and all 45
mains_only <- lm(y ~ x1 + x2 + x3 + x4 + x5 + x6 + x7 + x8 + x9 + x10, data = noise_data)
mains_plus_one <- lm(y ~ x1 + x2 + x3 + x4 + x5 + x6 + x7 + x8 + x9 + x10 + x1:x2, data = noise_data)
all_terms <- paste(pair_names, collapse = " + ")
mains_plus_all <- lm(as.formula(paste0("y ~ ", paste(vars, collapse = " + "), " + ", all_terms)), data = noise_data)
df.residual(mains_only)
#> [1] 289
df.residual(mains_plus_one)
#> [1] 288
df.residual(mains_plus_all)
#> [1] 244
```

The 10 main effects alone leave 289 residual degrees of freedom out of 300 observations. The one pre-specified interaction costs exactly one more, leaving 288. All 45 interactions cost 45, leaving 244. Forty-four of those 45 go on interactions nobody is ever going to report, let alone defend.

=== step === widget
## Interactions with a reason, and one without

You can choose an interaction by searching through 45 pairs. The right way is to decide on it beforehand, from a reason grounded in how the two predictors work together. Three real cases make the point, set against one famous refusal.

1. Dose and kidney function. A drug the kidneys clear out of the body acts longer, and more strongly, in a patient whose kidneys clear less of it. You expect dose and kidney function to interact before a single patient is enrolled, because that is how the drug physically works.
2. Treatment and how sick a patient started out. A patient who starts further from healthy has more room to improve. That mechanism lets you state in advance that a treatment's benefit should show up more strongly in sicker patients. You do not have to go looking for it afterward.
3. Price and income. A buyer with less income has less room in their budget to absorb a price rise, so the same price increase can shrink their purchases far more than it shrinks a wealthier buyer's. The numbers below work out that mechanism. They are a separate illustrative case, not the 10-predictor noise dataset.

The chart below plots one product's price against the quantity sold, split by the buyer's income bracket.

::widget facet-grid {"data": [{"x":10,"y":100,"facet":"below-median income"},{"x":20,"y":82,"facet":"below-median income"},{"x":30,"y":64,"facet":"below-median income"},{"x":40,"y":46,"facet":"below-median income"},{"x":50,"y":28,"facet":"below-median income"},{"x":60,"y":10,"facet":"below-median income"},{"x":10,"y":90,"facet":"above-median income"},{"x":20,"y":87,"facet":"above-median income"},{"x":30,"y":84,"facet":"above-median income"},{"x":40,"y":81,"facet":"above-median income"},{"x":50,"y":77,"facet":"above-median income"},{"x":60,"y":73,"facet":"above-median income"}], "geom": "line", "x": "price", "y": "quantity", "facetVar": "income bracket"}

Toggle to facet_wrap and the two slopes separate cleanly. As price climbs from 10 to 60, below-median income buyers cut their purchases from 100 down to 10, a steep line. Above-median income buyers barely move, from 90 down to 73 over the identical price range. One combined chart would blur those two slopes into one average slope. Splitting them into facets makes the interaction between price and income visible as two different slopes.

Now look at the refusal. In 1988, the ISIS-2 trial tested aspirin against placebo in over 17,000 patients with a suspected heart attack, and found a large, highly significant benefit. Before publishing, the investigators deliberately added one more subgroup to the results table: patients grouped by their astrological birth sign. For patients born under Gemini or Libra, aspirin's advantage lost statistical significance; for every other birth sign, the same strong benefit held up clearly. The investigators were not claiming birth sign changes how aspirin works. They added the subgroup on purpose, as a warning. No mechanism connects a patient's birth month to a drug's action in the body, so you refuse this subgroup, however it looks on paper and regardless of its p-value. The three cases above pass the test the zodiac subgroup fails: each one names a mechanism, decided before the data arrived, that explains why the interaction should exist.

=== step === widget
## A fixed penalty instead of a search

Sometimes you cannot avoid searching across many candidate interactions, because there may be no way to name all of them in advance. A lasso-type penalty is then the least-bad version of a search: its cost is fixed and declared up front instead of hidden inside a reported p-value.

::widget coef-path {}

Drag the penalty, called lambda, from weak to strong. As lambda grows, lasso drives the weakest coefficients all the way to exactly zero, and each coefficient that survives has paid an explicit, known penalty. That penalty is fixed before the model ever sees how any one coefficient turns out. The 45-pair search two steps back did the opposite: the cost of looking at every pair never showed up anywhere in the reported numbers. This widget runs a separate six-predictor example, not the 45 interactions, but the point is the same.

=== step === quiz
## Quiz: reading a colleague's found interaction

A colleague tests all 45 interactions among 10 predictors in a new dataset, reports x3:x8 at p = 0.004, and wants to publish it. No one proposed a reason to expect x3 and x8 to interact before the data arrived. Which conclusion is best supported?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- A p-value of 0.004 is trustworthy exactly as reported, since it cleared 0.05 by a wide margin. ::no A wide margin below 0.05 does not exempt a p-value from correction. The 0.004 was still the smallest result out of 45 tried, the same position x6:x9 held earlier, where the correction sent 0.0063 up to 0.283.
- The p-value needs the same correction this lesson applied to x6:x9, and even without correcting it, an interaction nobody expected in advance is exactly what a 45-test search produces on its own, not a discovery. ::ok Right. The correction argument and the mechanism argument point the same way here. A Bonferroni correction across 45 tests would very likely send 0.004 back up past 0.05. Even setting that aside, nobody proposed a mechanism for x3 and x8 before the data arrived, and a find like that is exactly what your loop produced from data built to contain nothing.
- Correction for multiple testing only starts to matter once more than 100 pairs have been tried. ::no No count exists where correction suddenly starts to matter. You already needed it at 45 tests, where it sent x6:x9 from 0.0063 to 0.283. A hundred is not a threshold, just a bigger version of the same problem.
- If some of the 10 main effects are significant, the interaction found by searching does not need to be corrected. ::no Whether a main effect is significant has nothing to do with how many interactions your colleague searched afterward. x3:x8 was still the best of 45 candidates tried, and that is what needs correcting, regardless of what the main-effect rows in the same table show.

=== step === tryit
## Your turn: pre-specify, then search, and judge

Now run both the pre-specified test and the search yourself, on data you have not seen analyzed yet.

The fresh noise dataset has 150 observations and 6 predictors named x1 through x6, so there are 15 possible pairs instead of 45. It uses a new seed that has not appeared earlier. The code below already fits the pre-specified test, chosen before looking, exactly the way x1:x2 was two steps back.

```r
# A fresh noise dataset: 150 observations, 6 predictors, none related to the outcome
set.seed(7)
n <- 150
p <- 6
X <- matrix(rnorm(n * p), nrow = n, ncol = p)
colnames(X) <- paste0("x", 1:p)
y <- rnorm(n)
tryit_data <- data.frame(y = y, X)

# The pre-specified test, chosen before looking
fit_pre <- lm(y ~ x1 + x2 + x1:x2, data = tryit_data)
summary(fit_pre)$coefficients

# Now loop over all 15 possible pairs among x1 to x6, the way the earlier
# step looped over 45. Collect each pair's interaction p-value, find the
# smallest one with min(), and correct it with p.adjust(..., method =
# "bonferroni", n = 15). Finish with one comment line judging whether
# either result, the pre-specified test or the searched one, is evidence
# of a real interaction. Press Check when you have it.
```
::check {"regex": "p[.]adjust[(][\\s\\S]*?bonferroni[\\s\\S]*?#\\s*[A-Za-z]", "gate": true, "difficulty": "intermediate", "ok": "Right. The pre-specified x1:x2 test and the Bonferroni-corrected search both land nowhere near significant, exactly what should happen on data built to contain no real interaction.", "no": "Loop over the 15 pairs the way the earlier step looped over 45, find the minimum p-value with min(), correct it with p.adjust(..., method = \"bonferroni\", n = 15), and finish with a comment line judging whether either result is evidence of a real interaction."}
::solution
```r
# Loop over the 15 pairs, Bonferroni-correct the smallest p-value, and judge the result
vars6 <- paste0("x", 1:6)
pair_pvals6 <- c()
for (i in 1:5) {
  for (j in (i + 1):6) {
    f <- as.formula(paste0("y ~ ", vars6[i], " + ", vars6[j], " + ", vars6[i], ":", vars6[j]))
    fit_ij <- lm(f, data = tryit_data)
    pair_pvals6 <- c(pair_pvals6, summary(fit_ij)$coefficients[4, 4])
  }
}
min(pair_pvals6)
#> [1] 0.02323664
p.adjust(min(pair_pvals6), method = "bonferroni", n = 15)
#> [1] 0.3485496
# Neither test gives evidence of a real interaction: the pre-specified
# x1:x2 test came back at p = 0.849, and the smallest of 15 searched
# pairs, corrected for having searched, lands at p = 0.349.
```

=== step === concept
## References

- [Regression Modeling Strategies, course notes](https://hbiostat.org/rmsc) - Harrell, F.E. Companion to the book (2nd ed., Springer, 2015); the chapter on modeling strategy argues for choosing predictors and interactions from subject-matter grounds rather than from a search of the data.
- [Randomised trial of intravenous streptokinase, oral aspirin, both, or neither among 17,187 cases of suspected acute myocardial infarction](https://doi.org/10.1016/S0140-6736(88)92833-4) - ISIS-2 Collaborative Group (1988), Lancet 2(8607), 349-360. The trial behind the astrological-sign subgroup in this lesson.
- [Subgroup analysis and other (mis)uses of baseline data in clinical trials](https://doi.org/10.1016/S0140-6736(00)02039-0) - Assmann, S.F., Pocock, S.J., Enos, L.E. & Kasten, L.E. (2000), Lancet 355(9209), 1064-1069.
- [No adjustments are needed for multiple comparisons](https://pubmed.ncbi.nlm.nih.gov/2081237/) - Rothman, K.J. (1990), Epidemiology 1(1), 43-46. An argument, from the other side of this debate, for when correction is and is not the right response to multiple testing.

=== step === complete
## Choose from theory, not from the smallest p-value

Ten predictors offered 45 possible interactions. When you tested all of them, 3 looked "significant" by chance alone. The smallest was x6:x9 at p = 0.0063, which faded to p = 0.283 once you corrected for the search that found it. The one interaction chosen before looking, x1:x2, honestly found nothing at p = 0.376. It cost the model one degree of freedom, against the 45 a full search would have spent.

The fix is not a cleverer search. Choose an interaction the same way you choose a predictor: from a reason to expect it, stated before the data arrives. Dose and kidney function, treatment and baseline severity, and price and income all had such a reason. Refuse any interaction you found only by looking, however good its p-value looks, the way the ISIS-2 investigators refused their astrological subgroup.
