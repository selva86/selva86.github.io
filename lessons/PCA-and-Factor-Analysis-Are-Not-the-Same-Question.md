---
title: "Multivariate Measurement and Missing Data Lesson 2: PCA and factor analysis are not the same question"
catalog_blurb: "Why PCA and factor analysis give different numbers on the same correlated survey items."
description: "PCA and factor analysis both split correlated survey items into groups, but their loadings disagree. See which one to trust when someone claims a real cause."
keywords: "PCA vs factor analysis, principal component analysis in R, factanal in R, eigenvalues and eigenvectors, factor loadings, communality, uniqueness, Kaiser rule, scree plot, hierarchical clustering dendrogram, exploratory factor analysis"
post_type: "LESSON"
curriculum_id: "4.150.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "2"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "Does-Your-Scale-Measure-Anything.html"
course_prev: "Several-Outcomes-at-Once.html"
---

=== step === cover
## PCA and factor analysis are not the same question

Today let's understand why two of the most commonly confused tools in data science, PCA and factor analysis, actually answer two different questions, using a clinic's six-item survey as the running example.

Riverside Clinic asks every patient leaving its program to rate six things about their stay, from 1 to 7: sleep, energy, appetite, mood, calm and social enjoyment. Look at how those six items move together across 60 patients.

::widget correlation-heatmap {"vars": ["sleep", "energy", "appetite", "mood", "calm", "social"], "matrix": [[1,0.74,0.38,0.04,0.08,-0.19],[0.74,1,0.44,0.07,0.18,-0.18],[0.38,0.44,1,0.03,0.16,-0.07],[0.04,0.07,0.03,1,0.33,0.30],[0.08,0.18,0.16,0.33,1,0.22],[-0.19,-0.18,-0.07,0.30,0.22,1]]}

Sleep, energy and appetite move together, correlating .38 to .74 with each other. Mood, calm and social enjoyment also move together, correlating .22 to .33 with each other. But a sleep-energy-appetite item barely moves with a mood-calm-social item at all, from -.19 to .18.

Six numbers have already split themselves into two visible blocks, before either PCA or factor analysis has touched the data. What these two methods disagree about is what to do with that split, and that disagreement is this lesson's whole subject.

=== step === concept
## Six numbers, built from two causes

To see how PCA and factor analysis treat this split differently, it helps to build the six items ourselves, from a cause we already know. That way, later in the lesson, we can check each method's answer against the truth instead of just trusting it.

Give each of Riverside's 60 patients two things nobody measures directly: a physical-recovery score and an emotional-recovery score. Physical recovery drives sleep, energy and appetite, at loadings of .85, .80 and .65. Emotional recovery drives mood, calm and social enjoyment, at loadings of .75, .70 and .60, and every item also carries its own share of randomness that has nothing to do with either cause.

A loading is just how strongly an item responds to its underlying cause. .85 for sleep means sleep tracks the physical-recovery score closely, while .65 for appetite means appetite tracks it more loosely and carries more of its own noise.

We chose these exact loadings on purpose. No real clinic could ever tell you the true loadings behind its survey, but because we built this one ourselves, we know them, and we can check later which method's answer actually lands closest to them.

Press Run to build the 60 patients and look at four of them.

```r
# Simulate Riverside Clinic's 60 patients, each scored on six survey items from 1 to 7
set.seed(123)
n <- 60

physical  <- rnorm(n)   # unmeasured physical-recovery score
emotional <- rnorm(n)   # unmeasured emotional-recovery score

to_scale <- function(x) 4 + 0.8 * x   # map the simulated score onto the 1-to-7 survey scale

sleep    <- to_scale(0.85 * physical  + sqrt(1 - 0.85^2) * rnorm(n))
energy   <- to_scale(0.80 * physical  + sqrt(1 - 0.80^2) * rnorm(n))
appetite <- to_scale(0.65 * physical  + sqrt(1 - 0.65^2) * rnorm(n))
mood     <- to_scale(0.75 * emotional + sqrt(1 - 0.75^2) * rnorm(n))
calm     <- to_scale(0.70 * emotional + sqrt(1 - 0.70^2) * rnorm(n))
social   <- to_scale(0.60 * emotional + sqrt(1 - 0.60^2) * rnorm(n))

survey <- data.frame(sleep, energy, appetite, mood, calm, social)
print(round(head(survey, 4), 2), row.names = FALSE)
#>  sleep energy appetite mood calm social
#>   3.67   3.13     3.23 3.85 4.10   5.32
#>   3.44   4.46     3.57 3.30 4.09   3.94
#>   4.85   4.83     5.72 3.30 3.97   3.92
#>   3.94   3.63     3.35 2.83 4.02   4.33
```

Each row is one patient's six scores. Patient 1 scored low on sleep, energy and appetite, all near 3, but high on social enjoyment at 5.32. Patient 3 scored high on sleep, energy and appetite, all near 5, but only middling on mood, calm and social enjoyment. That is the physical-recovery and emotional-recovery scores already showing through in the numbers, exactly as we built them to.

=== step === concept
## PCA: a rotation, not a model

PCA starts from the same correlation matrix shown on the cover and asks one question: what is the smallest number of new variables, each uncorrelated with the rest, that still carries almost all the spread in the original six.

Those new variables are called components, and here is exactly how PCA builds one. Standardize the six items first, so each one has mean 0 and variance 1. Then multiply that standardized data by a set of six numbers, one per item, called an eigenvector.

The result, for each patient, is their score on that component. A different eigenvector gives a different component, and PCA always picks the first eigenvector to be the one whose resulting scores spread out as much as possible.

Each component also carries an eigenvalue, which is exactly how much of the total variance, fixed at 6 since there are six standardized items, that component captures. The picture below shows this kind of projection on different data: each point is one subject, and several correlated measurements have been projected onto PC1 and PC2, the first two components, chosen because together they carry the most spread. PCA builds the same kind of projection for Riverside's six items, just with two visible blocks of patients instead of three visible species.

::widget pca-projection {}

Press Run to compute the eigen decomposition of Riverside's own correlation matrix and see how much variance each of the six components actually carries.

```r
# Find the correlation matrix's eigenvalues: how much variance each new axis carries
eig <- eigen(cor(survey))
eig$vectors <- -eig$vectors   # an eigenvector's sign is arbitrary; flip it so loadings read positive

round(eig$values, 3)
#> [1] 2.154 1.572 0.727 0.693 0.604 0.250

round(100 * eig$values / sum(eig$values), 1)
#> [1] 35.9 26.2 12.1 11.6 10.1  4.2
```

The six eigenvalues sum to 6, exactly the total variance in six standardized items. The first component alone carries 35.9% of it, the second another 26.2%, and the remaining four components share what is left, each carrying less than the one before.

A variable's loading on a component, the number we will compare against factor analysis's loadings later, is that variable's eigenvector entry scaled by the square root of the component's eigenvalue. Scaled this way, a loading is exactly the correlation between the original item and the component score, which is why loadings run from -1 to 1 and are easy to read.

Nowhere in any of this did PCA ask why sleep, energy and appetite move together. It only reorganizes the existing correlation onto new, uncorrelated axes, carrying every bit of the original variance forward. That is what "PCA is a rotation, not a model" means: there is no story about a hidden cause anywhere in the computation, only arithmetic on the correlation matrix.

=== step === concept
## PCA loses nothing: it is exactly reversible

Carrying every bit of the original variance forward is not just a phrase. If you keep all six components, you can rebuild the original standardized data from them exactly, with no loss at all.

Press Run to standardize the six items, project them onto all six components, then multiply back the other way and compare the result with where we started.

```r
# Standardize the six items, project them onto all 6 components, then reconstruct and compare
Z      <- scale(survey)
V      <- eig$vectors
scores <- Z %*% V
recon  <- scores %*% t(V)
max(abs(recon - Z))
#> [1] 2.88658e-15
```

`scores` holds every patient's six component scores. Multiplying those scores back by the transposed eigenvector matrix undoes the projection, and `recon` is what comes out. The biggest difference anywhere between `recon` and the original standardized data `Z` is about 0.000000000000003, which is floating-point rounding and nothing more.

So when every component is kept, PCA has not assumed anything away or compressed anything. It has only rotated the same six numbers onto new axes, and rotating back recovers them exactly.

=== step === concept
## How many components to keep

Keeping all six components reconstructs the data exactly, but it also defeats the point, since you would still have six numbers instead of fewer. The usual move is to keep only the components whose eigenvalue clears a bar, and drop the rest.

```r
# Print the eigenvalues again alongside their running share of the total variance
round(eig$values, 3)
#> [1] 2.154 1.572 0.727 0.693 0.604 0.250

round(cumsum(eig$values) / sum(eig$values) * 100, 1)
#> [1]  35.9  62.1  74.2  85.8  95.8 100.0

plot(eig$values, type = "b", xlab = "component", ylab = "eigenvalue", main = "Scree plot")
abline(h = 1, lty = 2)
```

Kaiser's rule says keep any component whose eigenvalue exceeds 1, the variance carried by a single original item on its own. Only the first two clear that bar, at 2.154 and 1.572, and the third, at 0.727, falls well short. The scree plot tells the same story a different way: plot the eigenvalues in order and look for the elbow, the point where the line flattens out. It bends sharply after the second point and barely drops after that.

Either rule keeps two components here, which together carry 62.1% of the total variance. That agreement is a little lucky. With a messier sequence of eigenvalues, Kaiser's rule and the scree elbow can disagree, and retention becomes a genuine judgment call rather than something a formula settles for you.

=== step === concept
## Factor analysis: a model with causes behind it

Factor analysis starts from a different question altogether: is there a small number of real, unmeasured causes, like Riverside's physical-recovery and emotional-recovery scores, that produced these six correlated items in the first place?

To answer that, it proposes a specific model for each item: the item equals its loading times an unmeasured common factor, plus a unique part that belongs to that item alone. The common part is what the item shares with the other items through the hidden factor. The unique part is everything else, including the item's own measurement noise.

Press Run to fit a two-factor model to Riverside's six items.

```r
# Fit a two-factor model: each item's variance splits into a common part and a unique part
fa <- factanal(survey, factors = 2)
fa
#> Uniquenesses:
#>    sleep   energy appetite     mood     calm   social 
#>    0.379    0.115    0.772    0.637    0.680    0.711 
#> 
#> Loadings:
#>          Factor1 Factor2
#> sleep     0.786         
#> energy    0.940         
#> appetite  0.474         
#> mood              0.600 
#> calm      0.171   0.539 
#> social   -0.208   0.496 
#> 
#> Test of the hypothesis that 2 factors are sufficient.
#> The chi square statistic is 0.77 on 4 degrees of freedom.
#> The p-value is 0.943 
```

The uniquenesses are each item's share of variance that the two factors do not explain. Energy's uniqueness is only 0.115, so energy is mostly common, shared with the other items through its factor. Appetite's uniqueness is 0.772, so appetite is mostly its own, barely explained by the factor at all.

The loadings split cleanly: sleep, energy and appetite load on Factor1, mood, calm and social enjoyment load on Factor2, matching the two blocks we saw on the cover.

At the bottom sits something PCA has no equivalent of: a chi-square test of whether two factors are actually enough. Here it comes back at 0.77 on 4 degrees of freedom, p = 0.943, nowhere near rejecting the two-factor model. That test could have come back small, meaning two factors were not enough to explain the correlations. It did not have to agree with the data, and this time, it did.

=== step === quiz
## Quick check: what makes one of these a model and the other not

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- PCA is a model too. It just assumes every item has the same variance. ::no
- PCA always succeeds, because it only rotates the existing variance onto new axes, while factor analysis is a model whose chi-square test could have rejected the two-factor structure. ::ok Right. PCA is pure arithmetic on the correlation matrix: it reorganizes variance onto new axes and always succeeds at that, with nothing to fail. Factor analysis proposes a specific model, common variance plus unique variance, and its chi-square test, 0.77 on 4 degrees of freedom with p = 0.943 here, could have come back small enough to reject that model. Since it did not, the two-factor model fit the data without that being guaranteed.
- Factor analysis always fits exactly as well as PCA, since both summarize the same correlation matrix. ::no
- The chi-square test only checks whether the six items are correlated with each other at all. ::no Not quite. The chi-square test checks something more specific: whether a two-factor model reproduces the observed correlations well enough. PCA has no equivalent test, because PCA only rotates variance onto new axes and can never fail to do that. Factor analysis's test could have come back small, meaning the two-factor model did not fit, which is exactly the difference that makes one a model and the other not.

=== step === concept
## Same data, two different sets of numbers

PCA and factor analysis just ran on the exact same six items. Put their loadings side by side and see how well they agree.

```r
# Compare PCA's and factor analysis's loadings on the same six items
pca_loadings <- eig$vectors %*% diag(sqrt(eig$values))
fa_loadings  <- unclass(fa$loadings)
compare <- data.frame(
  item = colnames(survey),
  pca  = round(c(pca_loadings[1:3, 1], pca_loadings[4:6, 2]), 3),
  fa   = round(c(fa_loadings[1:3, 1],  fa_loadings[4:6, 2]), 3)
)
print(compare, row.names = FALSE)
#>      item   pca    fa
#>     sleep 0.857 0.786
#>    energy 0.899 0.940
#>  appetite 0.681 0.474
#>      mood 0.758 0.600
#>      calm 0.693 0.539
#>    social 0.707 0.496
```

Both methods agree on the grouping: sleep, energy and appetite together, mood, calm and social enjoyment together. But the numbers themselves disagree, and they disagree most for appetite, 0.681 against 0.474, and social enjoyment, 0.707 against 0.496.

That gap is not noise. PCA's loading for an item carries all of that item's variance, since PCA keeps every bit of variance by construction. Factor analysis's loading only carries the part of the item's variance its uniqueness does not claim as the item's own, and appetite and social enjoyment both have large uniquenesses, 0.772 and 0.711, so factor analysis knocks more off their loadings. The data is the same and the rough grouping is the same, but the numbers come out genuinely different, for a reason that traces straight back to what each method assumes.

=== step === concept
## Checking the two methods against the truth we built in

At 60 patients, neither method's loadings can actually be graded, since a real clinic never discloses the true loadings its survey was built from. But Riverside's survey is not real. We built it ourselves from declared true loadings, physical recovery at .85, .80 and .65, emotional recovery at .75, .70 and .60, so we can check both methods directly against those exact numbers, if we give the comparison enough patients for sampling noise to wash out.

Press Run to repeat the identical simulation at 5,000 patients and grade both methods against those true loadings.

```r
# Repeat the simulation at 5,000 patients and grade both methods against the true loadings
set.seed(123)
n2 <- 5000
physical2  <- rnorm(n2)
emotional2 <- rnorm(n2)
sleep2    <- 0.85 * physical2  + sqrt(1 - 0.85^2) * rnorm(n2)
energy2   <- 0.80 * physical2  + sqrt(1 - 0.80^2) * rnorm(n2)
appetite2 <- 0.65 * physical2  + sqrt(1 - 0.65^2) * rnorm(n2)
mood2     <- 0.75 * emotional2 + sqrt(1 - 0.75^2) * rnorm(n2)
calm2     <- 0.70 * emotional2 + sqrt(1 - 0.70^2) * rnorm(n2)
social2   <- 0.60 * emotional2 + sqrt(1 - 0.60^2) * rnorm(n2)
survey_big <- data.frame(sleep = sleep2, energy = energy2, appetite = appetite2,
                          mood = mood2, calm = calm2, social = social2)

true_loading <- c(0.85, 0.80, 0.65, 0.75, 0.70, 0.60)

fa_big <- factanal(survey_big, factors = 2)
fa_big_loadings <- unclass(fa_big$loadings)
fa_recovered <- abs(c(fa_big_loadings[1:3, 1], fa_big_loadings[4:6, 2]))

pc_big <- prcomp(survey_big, scale. = TRUE)
pc_big_loadings <- pc_big$rotation %*% diag(pc_big$sdev)
pca_recovered <- abs(c(pc_big_loadings[1:3, 1], pc_big_loadings[4:6, 2]))

result <- data.frame(
  item     = colnames(survey_big),
  true     = true_loading,
  factanal = round(fa_recovered, 3),
  pca      = round(pca_recovered, 3)
)
print(result, row.names = FALSE)
#>      item true factanal   pca
#>     sleep 0.85    0.844 0.876
#>    energy 0.80    0.793 0.861
#>  appetite 0.65    0.665 0.806
#>      mood 0.75    0.750 0.826
#>      calm 0.70    0.722 0.816
#>    social 0.60    0.573 0.748
cat("factor analysis average miss:", round(mean(abs(fa_recovered - true_loading)), 3), "\n")
cat("PCA average miss:", round(mean(abs(pca_recovered - true_loading)), 3), "\n")
#> factor analysis average miss: 0.013 
#> PCA average miss: 0.097 
```

Look at the `factanal` column against `true`. Every one of factor analysis's six loadings lands within 0.03 of the value we built in, and its average miss is just 0.013.

Now look at the `pca` column. Every single one of PCA's six loadings comes out too high, and its average miss is 0.097, about seven times bigger than factor analysis's. That is not a coincidence. PCA's loading carries all of an item's variance, including the part that is really just that item's own noise, so it systematically overstates how strongly an item ties to the underlying cause. Factor analysis subtracts the uniqueness first, and that is exactly why it lands closer to the truth.

=== step === widget
## A third way to see the two groups, without fitting anything

PCA and factor analysis both found the same two blocks, but each one did it by fitting something, an eigen decomposition or a common-factor model. There is a third, simpler way to see the same split: measure how dissimilar every pair of items is and cluster them, with no model and no fitted equation at all.

The picture below shows that kind of clustering on different data: each leaf is one item, items merge into bigger groups as you move up, and the height of a merge is how dissimilar the two groups were. Drag the slider and watch the tree split into more or fewer clusters.

::widget dendrogram {}

Riverside's six items cluster the same way. Press Run to build the real tree from their correlations.

```r
# Cluster the six items by how dissimilar they are, then cut the tree into two groups
hc <- hclust(as.dist(1 - abs(cor(survey))), method = "average")
round(hc$height, 3)
#> [1] 0.262 0.590 0.668 0.742 0.890

cutree(hc, k = 2)
#>    sleep   energy appetite     mood     calm   social 
#>        1        1        1        2        2        2 
```

Sleep and energy merge first, at height 0.262, the two items that correlated most closely on the cover. Appetite joins them at 0.590. Separately, calm and social enjoyment merge at 0.668, mood joins at 0.742, and only at height 0.890 do the two whole blocks finally merge into one.

Cut that tree at two clusters, and `cutree()` hands back exactly the same split PCA and factor analysis found, sleep, energy and appetite in cluster 1, mood, calm and social enjoyment in cluster 2. But notice what this method never gave you: no loading, no number saying how strongly any item ties to its group, just the grouping itself.

=== step === concept
## Picking the right tool for the question you are asking

::prose-only the two worked answers already on the page, the chi-square test and the recovery check against the true loadings, are what settles which tool answers which question

Three tools just landed on one grouping. The thing that actually decides which one to reach for is the question you are asking, not which one happens to run.

PCA answers "what is the fewest uncorrelated numbers that still carry most of this variance." That is useful whenever you need to feed correlated items into a method that wants uncorrelated inputs, and it makes no claim at all about why the items correlate in the first place.

Factor analysis answers a different question: "is there a smaller number of real, unmeasured causes behind these six items." Its chi-square test backs that claim up, by giving the model a real chance to fail, and the recovery check against the true loadings backs it up again, by showing factor analysis's loadings land close to a known truth while PCA's do not.

Picking PCA when you actually mean to claim a cause reports a rotation as if it had measured one. The dendrogram you just built shows the same risk from a third angle: a grouping, on its own, from any of these three tools, never tells you the groups are real causes.

=== step === quiz
## Quick check: which tool actually answers which question

Your colleague has six correlated survey items, already shown by the dendrogram to split into the same two groups, and wants to claim two real underlying traits caused that pattern. Which check actually backs that claim up?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Either tool works, since PCA and factor analysis group the same six items into the same two blocks. ::no
- Run factor analysis and look at its loadings and its chi-square fit statistic, not PCA's loadings, since factor analysis is the method built to test whether a smaller number of causes explains the correlations, and PCA's loadings were just shown to systematically overstate the truth. ::ok Right. Grouping alone, whether from PCA, factor analysis or a dendrogram, never tells you the groups reflect real causes. Factor analysis is the method built to test that claim: its chi-square statistic can reject a bad model, and its loadings, as the 5,000-patient check showed, land close to the true values. PCA's loadings looked similar on the surface but ran about seven times further from the truth.
- Use PCA, because its first two components explain more raw variance than factor analysis's two factors do. ::no
- The dendrogram's grouping is proof enough. Two traits already caused the split, so no further check is needed. ::no Not quite. A dendrogram only shows that six items cluster into two groups once you measure them by correlation distance. It carries no test and no loadings, so it cannot tell you whether real traits caused that grouping or whether the grouping is coincidental. Factor analysis is the tool built to check that, through its loadings and its chi-square fit statistic. PCA's loadings do not help here either, since the 5,000-patient check showed they systematically overstate the truth.

=== step === tryit
## Your turn: check the split factor analysis makes

The factor analysis fit earlier already printed each item's uniqueness. An item's communality, the share of its variance the two factors do explain, is the sum of its squared loadings across both factors, and it should equal 1 minus that item's uniqueness. Compute both and check they match.

```r
# fa already holds the two-factor fit, with each item's uniqueness printed
loadings_fa <- unclass(fa$loadings)
cat("Uniquenesses are already printed above.\n")

# Add: compute each item's communality as the row sums of loadings_fa squared
# Then print it alongside 1 minus fa$uniquenesses, and check the two match
# Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*loadings[\\s\\S]*\\^\\s*2)(?=[\\s\\S]*1\\s*-\\s*fa\\$uniquenesses)", "gate": true, "difficulty": "intermediate", "ok": "Right: every item's communality, the sum of its squared loadings, lands exactly on 1 minus its uniqueness. Energy's communality is 0.885 against a uniqueness of 0.115, and appetite's is 0.228 against a uniqueness of 0.772. The two numbers have to agree, because together they are built to add up to all of an item's variance.", "no": "Sum each item's squared loadings across both factors with rowSums(loadings_fa^2), then compare that against 1 - fa$uniquenesses."}
::solution
```r
# Compute each item's communality: the sum of its squared loadings across both factors
loadings_fa <- unclass(fa$loadings)
communality <- rowSums(loadings_fa^2)
round(communality, 3)
#>    sleep   energy appetite     mood     calm   social 
#>    0.621    0.885    0.228    0.363    0.320    0.289 
round(1 - fa$uniquenesses, 3)
#>    sleep   energy appetite     mood     calm   social 
#>    0.621    0.885    0.228    0.363    0.320    0.289 
```

Every item's two numbers match exactly, because communality and uniqueness are built to split each item's variance into two parts that always sum to 1. Energy's communality of 0.885 confirms what its tiny 0.115 uniqueness already said: energy is almost entirely explained by the two factors. Appetite's communality of 0.228 says the opposite: most of appetite's variance is its own, not shared through either factor.

=== step === concept
## References

- [Principal Component Analysis, 2nd edition](https://doi.org/10.1007/b98835) - Jolliffe (2002), Springer. The eigen decomposition behind PCA and the algebra of exact reversibility.
- [Evaluating the use of exploratory factor analysis in psychological research](https://doi.org/10.1037/1082-989X.4.3.272) - Fabrigar, Wegener, MacCallum and Strahan (1999), Psychological Methods 4(3), 272-299. The common-versus-unique variance distinction that separates factor analysis from PCA.
- [The application of electronic computers to factor analysis](https://doi.org/10.1177/001316446002000116) - Kaiser (1960), Educational and Psychological Measurement 20(1), 141-151. Where the eigenvalue-above-1 retention rule comes from.
- [The scree test for the number of factors](https://doi.org/10.1207/s15327906mbr0102_10) - Cattell (1966), Multivariate Behavioral Research 1(2), 245-276. The scree-elbow retention rule used alongside Kaiser's.
- [factanal](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/factanal.html) - R Core Team, the documentation for `factanal()` and `prcomp()`, the two functions this lesson ran.

=== step === complete
## What six correlated numbers taught us

PCA is a rotation. It re-expresses the six items on new, uncorrelated axes, keeps every bit of the original variance, and assumes nothing at all about where the correlation between items came from.

Factor analysis is a model. It splits each item's variance into a common part, shared through an unmeasured factor, and a unique part that belongs to the item alone, and it carries a chi-square test that could have told you the model does not fit.

Retention, Kaiser's rule and the scree elbow, and the variable dendrogram are both supporting judgment calls, not separate tools competing with the two above. They help you decide how many groups to keep or confirm what grouping is there, but neither one tests whether a real cause produced it.

The next lesson in this course asks a question one step earlier than this one: whether a set of survey items measures anything real at all, before asking how many things they measure.
