---
title: "Multivariate Measurement and Missing Data Lesson 1: MANOVA, Discriminant Analysis, and Canonical Correlation"
catalog_blurb: "Why four separate t-tests waste the correlation between four outcomes."
description: "Four correlated outcomes, tested one at a time, miss what MANOVA, discriminant analysis and canonical correlation catch when you test them jointly instead."
keywords: "MANOVA in R, multivariate analysis of variance, Wilks lambda, discriminant analysis in R, MASS lda, canonical correlation in R, cancor, correlated outcomes, multiple t-tests, multiplicity, mean vector, between-group covariance, within-group covariance"
post_type: "LESSON"
curriculum_id: "4.150.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "1"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "PCA-and-Factor-Analysis-Are-Not-the-Same-Question.html"
course_prev: ""
---

=== step === cover
## MANOVA, Discriminant Analysis, and Canonical Correlation

Today let's understand what changes when a study measures several outcomes on the same subject instead of just one, using a clinic that tracked four of them on the same 48 patients.

Riverside Clinic ran a trial comparing its usual care against a new, 8-week stress management program. Every single patient, in either arm, was scored on four separate outcomes: sleep quality, perceived stress, resting heart rate and mood.

These four outcomes rarely move on their own. A patient who sleeps better during the trial also tends to report less stress, a steadier heart rate and a better mood, all at once. The heatmap below shows exactly how strongly each pair of these four outcomes moves together, computed from all 48 patients.

::widget correlation-heatmap {"vars": ["sleep", "stress", "hr", "mood"], "matrix": [[1, -0.86, -0.65, 0.77], [-0.86, 1, 0.79, -0.80], [-0.65, 0.79, 1, -0.58], [0.77, -0.80, -0.58, 1]]}

Every one of those six numbers runs from 0.58 to 0.86 in size, none of them small. None of the four outcomes is independent of the rest, and that single fact is the reason testing them one at a time, the obvious next move, ends up wasting information.

=== step === concept
## Four scores, one patient

Riverside Clinic enrolled 48 patients and split them into two equal groups. 24 continued their usual care, and 24 joined the new stress management program.

Every patient, in either group, was scored on all four outcomes, not just one. Sleep quality and perceived stress were each rated on a 0 to 100 scale, where a lower stress score is better. Resting heart rate was measured in beats per minute, and mood was rated on a 1 to 7 scale.

So each patient is really one row carrying four numbers, not four separate patients each contributing one number. That distinction matters for everything that follows in this lesson. Press Run to simulate the 48 patients and look at the first three from each group.

```r
# Simulate Riverside Clinic's 48 patients, each scored on four outcomes
library(MASS)

set.seed(42)

mu_control <- c(sleep = 60, stress = 55, hr = 72, mood = 4.0)
sd_vec     <- c(sleep = 12, stress = 13, hr = 7,  mood = 0.9)

outcome_cor <- matrix(c(
   1.00, -0.80, -0.60,  0.70,
  -0.80,  1.00,  0.75, -0.75,
  -0.60,  0.75,  1.00, -0.55,
   0.70, -0.75, -0.55,  1.00
), nrow = 4, byrow = TRUE)

Sigma <- diag(sd_vec) %*% outcome_cor %*% diag(sd_vec)

mu_program <- mu_control + c(sleep = 2.26, stress = 5.44, hr = -1.18, mood = 0.09)

usual_care  <- as.data.frame(mvrnorm(24, mu_control, Sigma))
new_program <- as.data.frame(mvrnorm(24, mu_program, Sigma))

usual_care$group  <- "usual care"
new_program$group <- "new program"

clinic <- rbind(usual_care, new_program)
clinic$group <- factor(clinic$group, levels = c("usual care", "new program"))

print(round(head(clinic[clinic$group == "usual care", 1:4], 3), 1), row.names = FALSE)
#>  sleep stress   hr mood
#>   83.4   42.2 71.3  5.3
#>   52.3   62.3 71.6  3.0
#>   63.1   50.4 68.2  3.9
print(round(head(clinic[clinic$group == "new program", 1:4], 3), 1), row.names = FALSE)
#>  sleep stress   hr mood
#>   42.7   69.6 74.2  3.4
#>   40.3   77.1 70.8  3.5
#>   63.3   58.7 72.4  4.1
```

Look at those two tables. Each row is one patient, and every patient carries values for all four outcomes at once. That is the shape this whole lesson works with: several measurements on one subject, not one measurement spread across many subjects.

=== step === concept
## Why four separate t-tests falls short twice

The obvious first move is to run a two-sample t-test on each outcome by itself, comparing usual care against the new program. Press Run.

```r
# Run a separate two-sample t-test on each of the four outcomes
p_values <- c(
  sleep  = t.test(sleep  ~ group, data = clinic)$p.value,
  stress = t.test(stress ~ group, data = clinic)$p.value,
  hr     = t.test(hr     ~ group, data = clinic)$p.value,
  mood   = t.test(mood   ~ group, data = clinic)$p.value
)
round(p_values, 2)
#>  sleep stress     hr   mood
#>   0.91   0.13   0.78   0.72
```

None of those four p-values comes anywhere near the usual 0.05 cutoff. Taken one at a time, nothing in this dataset looks interesting.

But running four separate tests like this is the wrong default, for two separate reasons.

First, there is **multiplicity**: the cost of running more than one test on the same question. Each test alone carries a 5% chance of a false positive at the usual alpha = 0.05 cutoff. Run four of them, and the chance that at least one comes back a false positive climbs to 1 minus 0.95 to the power 4, which works out to about 18.5%, well past the 5% any single test carries.

Second, each of those four t-tests looks at its own outcome in total isolation. It has no way to use the fact, already visible in the heatmap on the cover, that sleep, stress, heart rate and mood move together. Throwing that correlation away throws away real information, information a test that looks at all four outcomes together can still put to use.

=== step === concept
## What MANOVA actually tests

Every one of the four separate outcomes, on its own, showed nothing unusual. But a t-test on sleep only ever looks at sleep's one number for each group. It has no way to ask about all four outcomes together.

That is exactly what MANOVA changes. Instead of comparing one mean against another mean, it compares one **mean vector** against another mean vector: four numbers held together as one object, one for each outcome, rather than four separate numbers compared four separate times.

Here is Riverside Clinic's two mean vectors, computed from all 48 patients.

```r
# Each group's own mean on all four outcomes, held together as one vector
round(sapply(split(clinic[c("sleep", "stress", "hr", "mood")], clinic$group), colMeans), 1)
#>        usual care new program
#> sleep        60.5        60.1
#> stress       53.4        60.1
#> hr           70.1        70.7
#> mood          4.1         4.0
```

Look at those eight numbers. None of the four rows, taken on its own, looks far from its neighbor. That matches what the separate t-tests already found.

But MANOVA does not compare these two vectors the way you would compare two plain lists of numbers. It scales the distance between them by how the four outcomes vary and covary inside each group, the same correlation the cover's heatmap already showed. Two mean vectors that look close on every single row can still sit meaningfully far apart once you account for how those four outcomes move together, and that is the whole reason a joint test can catch something four separate tests miss.

[KEY INSIGHT]
MANOVA never asks "is sleep different, and is stress different, and is heart rate different, and is mood different." It asks one question about all four at once: do the two mean vectors, scaled by how the outcomes vary and covary, sit far enough apart to be more than noise.

=== step === concept
## The between-group and within-group covariance matrices, by hand

To see where MANOVA's test statistic actually comes from, work it out by hand on a small slice of the data: just the first four patients of each group, and just two of the four outcomes, sleep and stress.

```r
# The first 4 patients of each group, on sleep and stress only
usual_care8  <- head(clinic[clinic$group == "usual care",  c("sleep", "stress")], 4)
new_program8 <- head(clinic[clinic$group == "new program", c("sleep", "stress")], 4)
print(round(usual_care8, 1), row.names = FALSE)
#>  sleep stress
#>   83.4   42.2
#>   52.3   62.3
#>   63.1   50.4
#>   58.5   40.5
print(round(new_program8, 1), row.names = FALSE)
#>  sleep stress
#>   42.7   69.6
#>   40.3   77.1
#>   63.3   58.7
#>   64.7   48.6
```

Each group has its own mean on these two outcomes, computed from just these four patients.

```r
# Each group's own mean, from just these 4 patients
mean_control <- colMeans(usual_care8)
mean_program <- colMeans(new_program8)
round(mean_control, 2)
#>  sleep stress
#>  64.33  48.85
round(mean_program, 2)
#>  sleep stress
#>  52.75  63.49
```

The **within-group matrix** measures how much the patients inside each group scatter around their own group's mean. For every patient, subtract their own group's mean, then multiply that gap by itself the way a variance does, and add the results up across every patient in both groups.

```r
# Within-group matrix: each patient's distance from its own group's mean, squared and crossed, summed over both groups
dev_control <- sweep(usual_care8,  2, mean_control, "-")
dev_program <- sweep(new_program8, 2, mean_program, "-")
W <- as.matrix(t(dev_control)) %*% as.matrix(dev_control) +
     as.matrix(t(dev_program)) %*% as.matrix(dev_program)
round(W, 1)
#>         sleep stress
#> sleep  1052.6 -700.3
#> stress -700.3  763.9
```

The **between-group matrix** measures how far apart the two group means sit from the grand mean of all eight patients: the same squaring-and-crossing move, applied to the two group means instead of to each patient, and weighted by how many patients each group mean stands for.

```r
# Between-group matrix: each group's mean, weighted by its size, distance from the grand mean of all 8 patients
grand_mean <- colMeans(rbind(usual_care8, new_program8))
dev_c <- mean_control - grand_mean
dev_p <- mean_program - grand_mean
B <- 4 * (outer(dev_c, dev_c) + outer(dev_p, dev_p))
round(B, 1)
#>        sleep stress
#> sleep  268.1 -339.2
#> stress -339.2  429.0
```

W holds how much the two groups scatter inside themselves. B holds how far apart their two means sit. Both are needed before the next step can turn them into one test statistic.

=== step === concept
## From two matrices to one test statistic

Wilks' Lambda turns W and B into one number: the determinant of W, divided by the determinant of W plus B. A small Lambda means the two groups sit far apart relative to how much they scatter inside themselves, and a Lambda close to 1 means the groups barely differ once their own scatter is accounted for.

```r
# Wilks' Lambda on the worked 8-patient example: det(within) over det(within + between)
det(W) / det(W + B)
#> [1] 0.6336
```

On just these 8 patients and 2 outcomes, Lambda comes out at 0.63. That number is not Riverside Clinic's real result, since it only uses a small worked slice of the data. The real test uses every one of the 48 patients and all four outcomes together.

```r
# The real MANOVA: all 48 patients, all four outcomes together
fit <- manova(cbind(sleep, stress, hr, mood) ~ group, data = clinic)
summary(fit, test = "Wilks")
#>           Df   Wilks approx F num Df den Df  Pr(>F)
#> group      1 0.75495   3.4894      4     43 0.01487 *
#> Residuals 46
```

Wilks' Lambda here is 0.755, and the approx F statistic built from it is 3.49 on 4 and 43 degrees of freedom, giving p = 0.0149. That clears the usual 0.05 cutoff, even though every single one of the four separate t-tests on these outcomes came back far from it. This is the payoff of holding the data as mean vectors instead of four separate means: the same correlation between sleep, stress, heart rate and mood that the cover's heatmap showed is exactly what let MANOVA see a signal the univariate tests missed.

=== step === widget
## Is this combination surprising under the null?

Riverside Clinic's MANOVA p-value, 0.0149, can be read the same way as any other test's p-value: as a tail area under a null distribution. Standardized to a z-equivalent, that result sits at 2.17 on a standard normal curve.

::widget null-distribution {"tails": 1, "max": 4, "start": 2.17, "label": "the joint MANOVA statistic, standardized to match p = 0.0149"}

Drag the slider down to about 0, roughly where the least remarkable of the four separate outcomes, mood at p = 0.72, would have landed. Watch the shaded tail swell as you do it. That shaded area is the chance of seeing a result this far from zero, or further, if the two groups were really identical. At 2.17 the tail has shrunk to under 0.015, while at 0 it covers about half the curve. That gap is the same gap in extremeness between the four separate t-tests and the one joint MANOVA test.

=== step === quiz
## Quick check: what the joint test sees that four t-tests miss

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- One of the four t-tests must have been computed wrong, since real data should not look flat on every single outcome. ::no
- MANOVA just uses a lower significance bar than a t-test, which is why it can come out significant when the t-tests do not. ::no
- MANOVA uses the correlation between the four outcomes, so a small coordinated shift across all four adds up to more evidence than any one outcome shows on its own. ::ok Right. MANOVA folds in how the four outcomes covary, so the same small shift that looks like noise in each separate t-test can still add up to real, joint evidence once the correlation between them is accounted for.
- MANOVA and the four t-tests are testing unrelated hypotheses, so one coming back significant while the others do not means nothing. ::no Not unrelated. Both are testing whether usual care and the new program differ, but the four t-tests look at each outcome alone while MANOVA looks at all four together and uses how they move together. That is exactly why a shift too small to show up in any one outcome can still add up to a real joint signal.

=== step === concept
## Which combination separates the groups: discriminant analysis

Where should you look first for the combination that tells the two groups apart? That is the question discriminant analysis answers.

Linear discriminant analysis, or LDA, does not pick the single best outcome out of the four. It builds one new combination out of all four outcomes together, chosen specifically to separate usual care from the new program as cleanly as possible. The picture below shows the same idea on different data: each point is one subject, several correlated measurements have been combined down to a plane, and the three colors are three labeled groups. Discriminant analysis builds exactly this kind of combined plane, just tuned to pull Riverside Clinic's two groups apart rather than to spread the data out in general.

::widget pca-projection {}

Press Run to fit the discriminant analysis on all four of Riverside Clinic's outcomes and see how well its one combination tells the two groups apart.

```r
# Fit a discriminant analysis combining all four outcomes, then classify every patient with it
lda_fit <- lda(group ~ sleep + stress + hr + mood, data = clinic)
pred    <- predict(lda_fit)
table(Actual = clinic$group, Predicted = pred$class)
#>              Predicted
#> Actual        usual care new program
#>   usual care          17           7
#>   new program          4          20
```

Add up the diagonal, 17 plus 20, and the combination gets 37 of the 48 patients right, about 77%. None of the four separate outcomes came anywhere near that on their own. The one combination discriminant analysis builds is doing real work that no single outcome could do alone.

=== step === concept
## Which pairs of combinations move together: canonical correlation

Discriminant analysis needed group labels to work. What if there are no groups at all, just two separate sets of variables, and the question is how strongly they move together?

That is the question canonical correlation answers. Split Riverside Clinic's four outcomes into two sets: a physiological pair, sleep and heart rate, and a psychological pair, stress and mood. Canonical correlation looks for one combination from each set, picked so that the two combinations correlate with each other as strongly as possible.

```r
# Find the pair of combinations, one physiological and one psychological, that correlate most strongly
cc <- cancor(clinic[c("sleep", "hr")], clinic[c("stress", "mood")])
round(cc$cor, 3)
#> [1] 0.913 0.264
```

The first of those two numbers, 0.913, is the strongest correlation this lesson has seen. It beats every pairwise correlation on the cover's heatmap, where the strongest pair, sleep and stress, only reached -0.86. The second number, 0.264, belongs to a second, weaker pair of combinations and is too small to be worth reporting on its own.

So the best-correlating combination of the physiological pair and the best-correlating combination of the psychological pair track each other almost perfectly, even though no single pairwise correlation between any two raw outcomes got that high.

=== step === quiz
## Quick check: telling the two follow-up questions apart

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Discriminant analysis asks which pair of combinations, one from each of two variable sets, move together most strongly, and canonical correlation asks which one combination separates two labeled groups. ::no
- Discriminant analysis asks which one combination of the outcomes best separates two groups that are already labeled, while canonical correlation asks which pair of combinations, one from each of two variable sets, correlate most strongly, with no groups involved at all. ::ok Right. Discriminant analysis needs labeled groups, usual care versus the new program here, and finds the one combination that tells them apart best. Canonical correlation needs no groups at all. It only takes two sets of variables, physiological and psychological here, and finds the pair of combinations that correlate with each other most strongly.
- Discriminant analysis and canonical correlation always return the same answer, since both just combine the same four correlated outcomes. ::no
- Canonical correlation needs group labels too, the same way discriminant analysis does. ::no Not quite. Canonical correlation never looks at group labels at all, it only ever looks at two sets of variables and asks how strongly a combination from one set correlates with a combination from the other. Discriminant analysis is the one that needs labeled groups, since its whole job is separating them.

=== step === tryit
## Your turn: does dropping two outcomes cost much accuracy?

The four-outcome discriminant analysis classified 37 of the 48 patients correctly, about 77%. Refit it using only two of those outcomes, sleep and mood, and see how much that smaller combination costs.

```r
# The four-outcome discriminant analysis classified 37 of 48 patients correctly
cat("All four outcomes: 37 of 48 correct\n")

# Now call lda() with group on the left and only sleep + mood on the right, using data = clinic
# Then predict() from that fit and print table(Actual = clinic$group, Predicted = ...$class)
# Press Check when you have it.
```
::check {"regex": "(?=[\\s\\S]*lda[(]\\s*group\\s*~\\s*(sleep\\s*\\+\\s*mood|mood\\s*\\+\\s*sleep))(?=[\\s\\S]*table[(])", "gate": true, "difficulty": "intermediate", "ok": "Right: 27 of 48 correct, about 56%, down from 37 of 48 with all four outcomes. Dropping stress and heart rate costs real accuracy, which is exactly the kind of trade a smaller combination of correlated outcomes can make.", "no": "Call lda() with group on the left, sleep + mood on the right, and data = clinic, then predict() from that fit and print table(Actual = clinic$group, Predicted = ...$class), the same two steps used earlier with fewer outcomes."}
::solution
```r
# Refit the discriminant analysis using only sleep and mood
lda_fit2 <- lda(group ~ sleep + mood, data = clinic)
pred2    <- predict(lda_fit2)
table(Actual = clinic$group, Predicted = pred2$class)
#>              Predicted
#> Actual        usual care new program
#>   usual care          14          10
#>   new program         11          13
```

14 plus 13 is 27 of 48, about 56%. That is a real drop from the 77% all four outcomes managed together. Sleep and mood alone still carry some of the signal, but stress and heart rate were doing real work, and dropping them costs real accuracy.

=== step === concept
## References

- Rencher, A.C. and Christensen, W.F. (2012). "Methods of Multivariate Analysis." Wiley. The MANOVA and discriminant analysis chapters behind the hand computation in this lesson.
- Johnson, R.A. and Wichern, D.W. (2019). "Applied Multivariate Statistical Analysis." Pearson. The MANOVA and canonical correlation chapters this lesson's test statistics come from.
- Venables, W.N. and Ripley, B.D. MASS package reference manual, `lda()` documentation. [Link](https://stat.ethz.ch/R-manual/R-devel/library/MASS/html/lda.html)
- Tabachnick, B.G. and Fidell, L.S. (2019). "Using Multivariate Statistics." Pearson. A practical walkthrough of when MANOVA beats separate univariate tests.
- R Core Team. `manova()` documentation. [Link](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/manova.html)
- R Core Team. `cancor()` documentation. [Link](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cancor.html)

=== step === complete
## What the four outcomes added up to

Four correlated outcomes on the same 48 patients turned out to need three different tools, each answering its own question.

- MANOVA asks whether the two groups differ at all, once the correlation between the four outcomes is accounted for. On Riverside Clinic's data it found a joint signal that none of the four separate t-tests could see alone.
- Discriminant analysis asks which one combination of the outcomes separates two labeled groups best. Here, a single combination of all four outcomes classified 37 of the 48 patients correctly.
- Canonical correlation asks which pair of combinations, one from each of two separate sets of variables, moves together most strongly, with no groups involved at all. Here, the physiological pair and the psychological pair moved together at 0.913.

The next lesson asks a version of this same question with no groups to compare at all, just the smallest number of combinations that still capture what several correlated measurements, on their own, are saying.
