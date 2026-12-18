---
title: "Multivariate Measurement and Missing Data Lesson 3: Reliability, Validity, and Cronbach's Alpha"
catalog_blurb: "Compute Cronbach's alpha by hand and learn what it cannot tell you."
description: "Compute Cronbach's alpha from an item covariance matrix, then see why it climbs with item count alone and still hides a scale measuring two different things."
keywords: "Cronbach's alpha, scale reliability, item-total correlation, construct validity, internal consistency, item covariance matrix, criterion validity, reliability vs validity, survey scale validation, psychometrics in R"
post_type: "LESSON"
curriculum_id: "4.150.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "3"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "Fitting-a-Model-of-How-Things-Relate.html"
course_prev: "PCA-and-Factor-Analysis-Are-Not-the-Same-Question.html"
---

=== step === cover
## Reliability, Validity, and Cronbach's Alpha

Today let's understand how to tell whether a survey scale measures one real thing, using a dashboard usability rating as the running example.

Lumen Analytics just shipped a new dashboard and wants to know whether people find it usable. So it asks 150 users to rate six things about it, each from 1 to 5: how easy it is, how fast it feels, how clear the layout is, how confident they feel using it, how easy it is to navigate, and how good it looks visually.

Look at how those six ratings move together across the 150 users.

::widget correlation-heatmap {"vars": ["ease", "speed", "clarity", "confidence", "navigation", "visual"], "matrix": [[1,0.59,0.52,0.53,0.50,0.14],[0.59,1,0.42,0.49,0.49,0.20],[0.52,0.42,1,0.43,0.44,0.11],[0.53,0.49,0.43,1,0.30,0.13],[0.50,0.49,0.44,0.30,1,0.03],[0.14,0.20,0.11,0.13,0.03,1]]}

Ease, speed, clarity, confidence and navigation move together, correlating .30 to .59 with each other. But visual barely moves with any of them, correlating only .03 to .20.

=== step === concept
## Reliability and validity are two different questions
::prose-only states reliability and validity as two separate questions, each answered later by its own evidence; no new computation yet

You need to keep two questions apart, because people mix them up constantly: is Lumen's new scale reliable, and is it valid?

Reliability asks whether the scale gives a consistent score. If Lumen handed the same six questions to the same 150 users again next week, would each of them land close to the same score as before?

Validity asks a different question: is that score usability, or something else entirely, like how familiar a user already is with dashboards in general?

So a scale can be reliable without being valid. It could give the same person the same score every time and still measure the wrong thing. Each question needs its own kind of evidence, and you will collect both for Lumen's six items, starting with reliability.

=== step === concept
## A scale built from a known truth, including one weak item

To check whether you can trust Lumen's numbers, start with data where you already know the truth. Picture each of the 150 users carrying one real usability score inside them, which no survey question can see directly.

All six items come from that one real score, but they do not track it equally well. Ease tracks it at a loading of .80, speed at .75, clarity at .68, confidence at .60 and navigation at .57. Visual tracks it at only .12.

A loading is how strongly an item responds to the real score behind it. Square the loading and you get the share of the item's variance tied to that score. For visual, .12 squared is about .01, so only about 1% of the variation in visual has anything to do with usability. The rest is noise specific to visual.

Press Run to build the 150 users and look at the first four of them, across all six items.

```r
# Simulate Lumen Analytics' 150 users on a 6-item scale built from one true usability score
set.seed(403)
n <- 150
usability <- rnorm(n)

item_from_loading <- function(loading) {
  3 + 0.7 * (loading * usability + sqrt(1 - loading^2) * rnorm(n))
}

ease       <- item_from_loading(0.80)
speed      <- item_from_loading(0.75)
clarity    <- item_from_loading(0.68)
confidence <- item_from_loading(0.60)
navigation <- item_from_loading(0.57)
visual     <- item_from_loading(0.12)

scale_data <- data.frame(ease, speed, clarity, confidence, navigation, visual)
round(head(scale_data, 4), 2)
#>   ease speed clarity confidence navigation visual
#> 1 3.01  2.23    3.45       2.18       2.28   2.90
#> 2 1.67  1.76    2.96       2.16       3.30   2.34
#> 3 2.72  1.99    2.57       3.01       3.38   2.05
#> 4 3.19  3.66    3.60       3.32       2.47   3.28
```

Each row holds one user's six answers. Behind them sits that user's `usability` score, which you built in on purpose so you can check every number from here on against something known.

=== step === concept
## Cronbach's alpha, computed from the item covariance matrix

Cronbach's alpha is the number that is supposed to say whether these six items hang together. You compute it from the item covariance matrix. The diagonal of that matrix holds each item's variance, and every other cell holds how one pair of items varies together.

```r
# Compute Cronbach's alpha from the item covariance matrix, by hand
item_cov <- cov(scale_data)
round(item_cov, 3)
#>             ease speed clarity confidence navigation visual
#> ease       0.458 0.293   0.225      0.242      0.239  0.064
#> speed      0.293 0.537   0.200      0.243      0.255  0.101
#> clarity    0.225 0.200   0.416      0.188      0.200  0.050
#> confidence 0.242 0.243   0.188      0.457      0.144  0.062
#> navigation 0.239 0.255   0.200      0.144      0.498  0.016
#> visual     0.064 0.101   0.050      0.062      0.016  0.485

item_var_sum <- sum(diag(item_cov))   # each item's own variance, added up
total_var    <- sum(item_cov)         # the total score's variance, every cell added up
k            <- ncol(scale_data)      # number of items

round(item_var_sum, 3)
#> [1] 2.85
round(total_var, 3)
#> [1] 7.892

alpha <- (k / (k - 1)) * (1 - item_var_sum / total_var)
round(alpha, 3)
#> [1] 0.767
```

Read the diagonal first. The item variances run from .416 for clarity up to .537 for speed. Add all six and you get 2.85, which is how much the six items would vary if they shared nothing with each other.

For the variance of the total score, add up every cell in the matrix, off the diagonal as well as on it, and you get 7.892. That sum is the diagonal's 2.85 plus every pairwise covariance, so it grows past 2.85 only as far as the items move together.

Alpha compares the two. With `k` items, alpha equals k over (k minus 1), times one minus the item variances divided by the total variance. For Lumen's six items that is (6/5) times (1 minus 2.85/7.892), which comes out to .767.

An alpha of .767 means about 77% of the total score's variance is a signal shared across the six items, not noise private to any one item. That shared signal is the closest these six numbers can get to "usability" on their own.

You will reuse this formula on several other versions of the scale, so wrap it in a function once instead of retyping it each time.

```r
# Wrap the same formula in a function, to reuse on other versions of the scale
cronbach_alpha <- function(df) {
  k <- ncol(df)
  (k / (k - 1)) * (1 - sum(diag(cov(df))) / sum(cov(df)))
}
round(cronbach_alpha(scale_data), 3)
#> [1] 0.767
```

The function returns the same .767, so you can now call it on the other versions of the scale.

[KEY INSIGHT]
Alpha is a statement about shared variance, nothing more. It tells you how much shared signal there is, not whether that signal is the right thing to measure.

=== step === concept
## Alpha rises with the number of items, not their quality

You can raise alpha just by adding items, and that is the first way this shared-variance number can mislead you. Picture a much weaker version of a scale: 20 items, each barely related to the real score behind it, at a loading of only .30. Any two of those 20 items correlate about .08 with each other, about as weak a relationship as a researcher would still bother calling real.

Compute alpha on the first 4 of those items, then again on the first 8, 12 and 20, adding nothing but more of the same weak items.

```r
# Build a much weaker scale: 20 items, each correlating only about .08 with every other item
set.seed(405)
n_weak <- 150
true_score <- rnorm(n_weak)
weak_loading <- 0.30

weak_items <- sapply(1:20, function(i) {
  weak_loading * true_score + sqrt(1 - weak_loading^2) * rnorm(n_weak)
})

round(cor(weak_items[, 1], weak_items[, 2]), 2)
#> [1] 0.08

alpha_at_k <- function(k) cronbach_alpha(as.data.frame(weak_items[, 1:k]))

item_counts <- c(4, 8, 12, 20)
alphas <- sapply(item_counts, alpha_at_k)
names(alphas) <- item_counts
round(alphas, 3)
#>     4     8    12    20 
#> 0.197 0.387 0.536 0.674 
```

See how alpha climbs as the item count grows.

::widget chart-plotter {"data": [{"x":4,"y":0.197},{"x":8,"y":0.387},{"x":12,"y":0.536},{"x":20,"y":0.674}], "geoms": ["line","point"], "x": "item_count", "y": "alpha"}

Alpha climbs from .197 at 4 items, to .387 at 8, to .536 at 12, to .674 at 20. No item got any better at measuring anything: the only change between versions is the number of equally weak items.

That climb is the limitation: length alone raises alpha, whether or not the items are any good. A twenty-item scale built out of junk can out-alpha a well-built six-item scale just by being longer.

=== step === quiz
## Quick check: what a climbing alpha actually tells you

Lumen's real 6-item scale reaches alpha .767. The hypothetical 20-item scale built from items loading only .30 each reaches alpha .674.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Lumen's lower alpha, .767 against the weak scale's .674, must mean Lumen's six items are worse at measuring usability than the weak scale's twenty items ::no
- Alpha estimates how much of the total score's variance comes from a signal shared across items. The weak scale's climb from .197 to .674 came only from adding more items at the same loading, not from any item measuring usability any better, so item count alone can never rank how well two scales measure something ::ok Right. Alpha is the share of variance the items have in common, and adding items raises that share by itself. Lumen's .767 on six items still beats the weak scale's .674 on twenty, but alpha alone never tells you which scale has the better items.
- Alpha can never be compared across two scales that have different numbers of items at all ::no
- The weak scale's climb to .674 proves it is the more valid scale ::no Alpha says nothing about validity. It only estimates how much of a score's variance is a signal shared across items, and that share climbs with item count alone, as it did here. Whether the shared signal is the right thing to measure is a separate question, and these twenty items never answer it.

=== step === concept
## A high alpha is consistent with measuring two different things

The second limitation of alpha is sharper than the first: a high value such as .788 gives you no warning that a scale is measuring two different things.

Picture a bundled version of Lumen's scale. It has three usability items (ease, speed and clarity), loading .82, .78 and .70 on the real usability score. It also has three completely different items about the support chat: wait time, how clear the agent's answer was, and whether the problem got solved. Those three load .80, .75 and .68 on a real support-quality score. The two real scores are themselves correlated at .50, since a user having a rough day probably rates both a little lower.

```r
# Build a hypothetical bundled scale: 3 usability items plus 3 unrelated support-chat items
set.seed(402)
n_bundled <- 150
true_usability <- rnorm(n_bundled)
true_support   <- 0.50 * true_usability + sqrt(1 - 0.50^2) * rnorm(n_bundled)

bundle_from_loading <- function(loading, true_score) {
  3 + 0.7 * (loading * true_score + sqrt(1 - loading^2) * rnorm(n_bundled))
}

bundled <- data.frame(
  ease    = bundle_from_loading(0.82, true_usability),
  speed   = bundle_from_loading(0.78, true_usability),
  clarity = bundle_from_loading(0.70, true_usability),
  wait    = bundle_from_loading(0.80, true_support),
  clear   = bundle_from_loading(0.75, true_support),
  solve   = bundle_from_loading(0.68, true_support)
)

round(cronbach_alpha(bundled), 3)
#> [1] 0.788
```

Alpha reaches .788, a number most teams would wave through without a second look.

But look at how the six items move together.

::widget correlation-heatmap {"vars": ["ease", "speed", "clarity", "wait", "clear", "solve"], "matrix": [[1,0.59,0.61,0.27,0.35,0.30],[0.59,1,0.50,0.24,0.32,0.20],[0.61,0.50,1,0.20,0.24,0.30],[0.27,0.24,0.20,1,0.62,0.53],[0.35,0.32,0.24,0.62,1,0.48],[0.30,0.20,0.30,0.53,0.48,1]]}

Ease, speed and clarity correlate .50 to .61 with each other, and wait, clear and solve correlate .48 to .62. But a usability item and a support item correlate only .20 to .35. The heatmap shows you that split into two blocks, and a single alpha never does.

[KEY INSIGHT]
A high alpha only says the items share enough signal. It never confirms that they share just one.

=== step === concept
## What reliability cannot tell you
::prose-only names the three kinds of outside evidence the next three steps supply; no new number yet

You have now seen two limitations of alpha: it rises with item count alone, and a high value tolerates a scale that secretly measures two different things. Both of those came from inside the six items themselves.

Alpha, like any number computed only from the items, can check whether the items hang together. It cannot check what they are hanging together on, and that is the limit of what it can tell you.

To answer that, you need evidence from outside the item set: how each item relates to the rest of the scale, how the total score relates to something it should predict, and what to do about an item that is dragging the whole scale down.

=== step === concept
## Testing the scale against an outside criterion

Start with the most direct outside check: does Lumen's usability score predict something real?

An easier dashboard should mean fewer support tickets the following week. So usability ought to predict ticket counts, and those counts come from completely outside the six survey items.

```r
# Generate next week's support ticket counts and test whether the score predicts them
set.seed(404)
tickets <- pmax(0, round(3 - 0.5 * usability + rnorm(n, sd = 1.1)))

total_score <- rowSums(scale_data)
criterion_r <- cor(total_score, tickets)
round(criterion_r, 3)
#> [1] -0.405
```

The correlation comes out to -.405, a moderate negative relationship: the higher a user's usability score, the fewer tickets they tend to file the following week.

A single correlation is never proof. But this one is the kind of evidence validity needs, because it checks the score against something outside the survey, not against more of the same six items.

=== step === concept
## The item-total correlation: a cutoff for a weak item

Now check the items against each other in a different way: correlate each item with the sum of the other five.

```r
# Correlate each item against the sum of the other five
item_total_r <- sapply(names(scale_data), function(item) {
  other_items <- scale_data[setdiff(names(scale_data), item)]
  cor(scale_data[[item]], rowSums(other_items))
})
round(item_total_r, 2)
#>       ease      speed    clarity confidence navigation     visual 
#>       0.68       0.66       0.56       0.55       0.51       0.16 
```

Ease, speed, clarity, confidence and navigation cluster between .51 and .68. Visual sits far below the rest, at .16.

::widget styled-table {"cols": ["item", "item-total r", "flag"], "rows": [["ease", 0.68, "within range"], ["speed", 0.66, "within range"], ["clarity", 0.56, "within range"], ["confidence", 0.55, "within range"], ["navigation", 0.51, "within range"], ["visual", 0.16, "below .30 cutoff"]], "formats": {"item-total r": "1dp"}, "title": "Item-total correlation for each of the six items", "note": "A common rule flags anything under about .30 as a candidate to cut or rewrite."}

Visual misses the .30 cutoff by a wide margin, which makes it a candidate to cut or rewrite.

=== step === concept
## Dropping the weak item and recomputing alpha

Visual's item-total correlation was the warning sign. Now see what dropping visual does to alpha.

```r
# Drop the weak item and recompute alpha on the remaining five
reduced_data <- scale_data[, setdiff(names(scale_data), "visual")]
round(cronbach_alpha(reduced_data), 3)
#> [1] 0.817

c(six_items = round(cronbach_alpha(scale_data), 3), five_items = round(cronbach_alpha(reduced_data), 3))
#>  six_items five_items 
#>      0.767      0.817 
```

Alpha rises from .767 on six items to .817 on five, even though the scale just lost an item. With the weak items, the length effect raised alpha as you added more of them. Here you raise alpha by doing the opposite and removing one weak item. Visual's low item-total correlation had been pulling the shared signal down by more than losing one item costs through length alone.

In practice, you have three honest choices for an item like visual: cut it, rewrite it and test it again, or treat it as measuring something else entirely, which the bundled scale showed is possible.

=== step === quiz
## Quick check: when a high alpha hides a real problem

A 100-item scale reports alpha = .90. Each item correlates only .29 with the shared signal behind the scale, so that signal explains under 9% of each item's variance. A correlation heatmap of all 100 items shows them splitting into several distinct blocks.

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- An alpha of .90 on its own already proves this is an excellent, valid scale ::no
- This alpha mainly reflects the item count, not the quality of any one item or a single construct (the one real thing a set of items is supposed to measure), so a high value here says nothing about whether the scale measures one thing well ::ok Right. A hundred items at this loading push alpha up through item count alone, just as the twenty-item scale's alpha climbed. The blocks in the heatmap show the multidimensionality limitation directly: a high alpha tolerates a scale that may be measuring more than one thing.
- The blocks visible in the correlation heatmap do not matter once alpha itself confirms the items belong together ::no
- Such a high alpha alongside such weak items must mean the loadings were miscalculated ::no Weak items can produce a high alpha like this, because alpha climbs with item count alone, as the twenty-item scale showed. A scale that secretly measures several different things can produce it too, as the bundled scale showed. Neither one points to a miscalculation. Both are properties of alpha itself.

=== step === tryit
## Your turn: drop the weak item and recompute alpha

Reproduce the item-total correlations for these six items, find the item with the lowest one, drop it, and recompute alpha.

```r
# Find the item with the lowest item-total correlation, drop it, and recompute alpha
item_total_r <- sapply(names(scale_data), function(item) {
  other_items <- scale_data[setdiff(names(scale_data), item)]
  cor(scale_data[[item]], rowSums(other_items))
})

weakest_item <- NA
reduced_data <- scale_data[, setdiff(names(scale_data), weakest_item)]
round(cronbach_alpha(reduced_data), 3)
#> [1] 0.767
```

Replace the `NA` with the name of the item with the smallest item-total correlation. Press Check when you have it.

::check {"regex": "names[(]item_total_r[)]\\s*[[]\\s*which\\.min[(]item_total_r[)]\\s*\\]", "gate": true, "difficulty": "intermediate", "ok": "Right: visual has the smallest item-total correlation, .16, so dropping it raises alpha to .817, even though the scale now has one fewer item.", "no": "Replace the NA with names(item_total_r)[which.min(item_total_r)]: which.min(item_total_r) finds the position of the smallest correlation, and names() reads off which item sits at that position."}
::solution
```r
# Drop the item with the lowest item-total correlation and recompute alpha
weakest_item <- names(item_total_r)[which.min(item_total_r)]
weakest_item
#> [1] "visual"

reduced_data <- scale_data[, setdiff(names(scale_data), weakest_item)]
round(cronbach_alpha(reduced_data), 3)
#> [1] 0.817
```

=== step === concept
## References

- Cronbach, L.J. (1951). "Coefficient Alpha and the Internal Structure of Tests." Psychometrika, 16(3), 297-334. The original derivation of alpha from the item covariance matrix. [Link](https://doi.org/10.1007/BF02310555)
- Cortina, J.M. (1993). "What Is Coefficient Alpha? An Examination of Theory and Applications." Journal of Applied Psychology, 78(1), 98-104. Alpha's dependence on item count and its blindness to multidimensionality. [Link](https://doi.org/10.1037/0021-9010.78.1.98)
- Streiner, D.L. (2003). "Starting at the Beginning: An Introduction to Coefficient Alpha and Internal Consistency." Journal of Personality Assessment, 80(1), 99-103. A practical review of what alpha does and does not show.
- Cronbach, L.J. and Meehl, P.E. (1955). "Construct Validity in Psychological Tests." Psychological Bulletin, 52(4), 281-302. The classic case for validity evidence from outside the item set. [Link](http://psychclassics.yorku.ca/Cronbach/construct.htm)
- Nunnally, J.C. and Bernstein, I.H. (1994). "Psychometric Theory" (3rd ed.). McGraw-Hill. Item-total correlation conventions and alpha benchmarks.

=== step === complete
## What a single reliability number does and does not tell you
::prose-only recaps numbers already shown in earlier steps; no new computation

You started with six numbers on a 1-to-5 scale and one statistic, and that statistic needs a lot more context than its single value suggests.

- Alpha estimates how much of a total score's variance is a signal shared across its items. Do not read it as a quality mark: length alone raises it, and a high value tolerates a scale that is secretly measuring two different constructs.
- Validity needs evidence the items themselves cannot supply. An item-total correlation catches a single weak item, and a criterion from outside the survey checks whether the total score predicts something real.
- Cutting a weak item can raise alpha even as the scale gets shorter, the opposite of what the length effect alone would predict.

Once you trust a scale like this, you will fit it into a model of how it relates to other things in the next lesson.
