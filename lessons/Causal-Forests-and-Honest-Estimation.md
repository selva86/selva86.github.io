---
title: "Heterogeneous Treatment Effects Lesson 4: Causal Forests and Honest Estimation"
catalog_blurb: "Why a found subgroup's own number overstates its effect, and what fixes it."
description: "DeskHop's best-looking subgroup reads +12.27 points on the data that found it, only +6.87 once scored on data that never searched, and +4.00 is the truth."
keywords: "causal forest, honest estimation, heterogeneous treatment effects, sample splitting, overfitting bias, subgroup search, uplift modeling, grf, CATE, treatment effect estimation, A/B testing"
post_type: "LESSON"
curriculum_id: "3.70.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "4"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Multi-Armed-Bandits.html"
course_prev: "Uplift-Modelling.html"
---

=== step === cover
## Causal Forests and Honest Estimation

Today let's understand causal forests and honest estimation: how to go looking for the subgroup a treatment helps most without fooling yourself about how big that help turns out to be.

DeskHop, a desk-booking SaaS, ran a concierge onboarding call against 8,000 trial users and wanted to know who the call helps most. Someone scanned the data for the best-looking split and came back with this one: among users who invited 5 or more teammates during the trial, the call lifts paid conversion by 12.27 percentage points. Among everyone else, the lift is only 3.52 points. That's a gap nearly three and a half times as big.

::widget tree-diagram {"root": "num_invites 5 or more?", "l": "High invite (n=201)", "r": "Low invite (n=3,802)", "leaves": ["+12.27pp", "+12.27pp", "+3.52pp", "+3.52pp"]}

Above the line sits a small group, 201 heavy inviters, each apparently worth 12.27 points. Below it sit the other 3,802, worth only 3.52. That reads like a clear targeting win: call the heavy inviters, skip everyone else.

But that 12.27-point number came from the same search that went looking for it. Is it real, or does it only look that big because of how it was found?

=== step === concept
## The DeskHop concierge-call experiment

Let's set up the experiment itself, because every number in this lesson comes from this exact dataset.

DeskHop ran this test on 8,000 trial users. Half of them, picked at random, got a concierge onboarding call during their 14-day trial. The other half got the ordinary self-serve onboarding, no call. Thirty days later, each user is marked as converted to a paid plan or not.

Alongside the outcome, DeskHop also recorded `num_invites`: how many teammates each user invited during the trial, before the 30-day window closed. It's the one covariate this lesson uses to look for who the call helps most.

Build the dataset and look at the plain, no-segment-splitting result first.

```r
# Build the DeskHop trial dataset and compute the overall conversion lift
set.seed(42)
num_invites <- rpois(8000, lambda = 2)      # teammates invited during the 14-day trial
treat <- rbinom(8000, 1, 0.5)               # 1 = got the concierge call, 0 = no call
prob <- 0.20 + treat * ifelse(num_invites >= 3, 0.04, 0.02)   # each user's true conversion probability
convert <- rbinom(8000, 1, prob)            # 1 = paid within 30 days

control_rate <- 100 * mean(convert[treat == 0])
treat_rate <- 100 * mean(convert[treat == 1])

data.frame(
  group = c("control (no call)", "treatment (call)"),
  n = c(sum(treat == 0), sum(treat == 1)),
  conversions = c(sum(convert[treat == 0]), sum(convert[treat == 1])),
  rate_pct = round(c(control_rate, treat_rate), 2)
)
#>               group    n conversions rate_pct
#> 1 control (no call) 4023         783    19.46
#> 2  treatment (call) 3977         908    22.83
cat("lift (points):", round(treat_rate - control_rate, 2), "\n")
#> lift (points): 3.37
```

4,023 users got no call and converted at 19.46%. 3,977 got the call and converted at 22.83%. So the call lifts conversion by 3.37 points overall, averaged across every user regardless of how many teammates they invited.

But an average hides whoever the call helps a lot and whoever it barely moves at all. That's exactly the question `num_invites` might answer: if the call works better for heavy inviters than for light ones, a flat 3.37-point average buries that difference. So let's go looking for it. How we go looking for it is the whole point of this lesson.

=== step === concept
## Splitting the data before you search

Here's the part that's easy to skip and expensive to skip: before searching for any subgroup, cut the 8,000 users into two separate pieces, and decide upfront what each piece is allowed to do.

One piece, call it the decide-half, is the only one allowed to go looking for a split. It can scan thresholds, compare leaves, pick whichever looks best. The other piece, the estimate-half, never searches. It only ever reports a number for a split somebody else already chose.

This separation has a name: a split is honest when the data that decided its shape is never the same data used to report its size. Keep the two jobs apart, and the half that reports a number has no way to have picked that split because it happened to flatter itself.

```r
# Split the 8,000 users into a decide-half and an estimate-half, before any search
half <- rbinom(8000, 1, 0.5)   # 1 = decide-half (will search), 0 = estimate-half (will never search)

c(decide_half_n = sum(half == 1), estimate_half_n = sum(half == 0))
#>   decide_half_n estimate_half_n 
#>            4003            3997 
```

4,003 users land in the decide-half, 3,997 in the estimate-half, an ordinary 50/50 split with the usual bit of noise. From here on, the decide-half does all the searching, and the estimate-half does not even look at the data until a split has already been chosen.

=== step === concept
## Searching for the best-looking split

With the decide-half set aside for searching, let's actually do the search: scan `num_invites` at thresholds 1 through 5, splitting each time into a high-invite leaf (`num_invites` at or above the threshold) and a low-invite leaf (below it), and see which threshold shows the biggest difference between the two.

```r
# Scan num_invites thresholds 1 to 5 on the decide-half only, and compare each split's two leaves
decide <- half == 1

threshold_scan <- data.frame(t = 1:5, high_lift = NA, low_lift = NA, diff = NA, n_high = NA, n_low = NA)
for (i in 1:5) {
  t <- threshold_scan$t[i]
  hi <- decide & (num_invites >= t)
  lo <- decide & (num_invites < t)
  high_lift <- 100 * (mean(convert[hi & treat == 1]) - mean(convert[hi & treat == 0]))
  low_lift  <- 100 * (mean(convert[lo & treat == 1]) - mean(convert[lo & treat == 0]))
  threshold_scan$high_lift[i] <- round(high_lift, 2)
  threshold_scan$low_lift[i] <- round(low_lift, 2)
  threshold_scan$diff[i] <- round(high_lift - low_lift, 2)
  threshold_scan$n_high[i] <- sum(hi)
  threshold_scan$n_low[i] <- sum(lo)
}
threshold_scan
#>   t high_lift low_lift diff n_high n_low
#> 1 1      4.29     1.87 2.42   3428   575
#> 2 2      5.75     1.36 4.39   2360  1643
#> 3 3      9.53     1.33 8.19   1273  2730
#> 4 4      8.77     3.20 5.57    542  3461
#> 5 5     12.27     3.52 8.75    201  3802
```

Look at the `diff` column: 2.42, 4.39, 8.19, 5.57, 8.75. It climbs unevenly, dips back down at t = 4, then rises again at t = 5. The threshold with the biggest gap, 8.75 points, is t = 5, narrowly ahead of t = 3's 8.19. So the search keeps `num_invites >= 5` as the winning split: a high-invite leaf of 201 people reading 12.27 points, against a low-invite leaf of 3,802 reading 3.52.

Here is the part worth sitting with. The search did not pick t = 5 because it is the true boundary in how DeskHop's users behave. It picked t = 5 because, in this one sample, on this one random half, that threshold happened to produce the biggest-looking number. A search like this always returns a winner, and the winner is always the biggest number the search happened to turn up, whether or not anything in the data genuinely changes at that exact point.

=== step === quiz
## Quick check: why the search half's own number is the wrong one to trust

The decide-half's own high-invite leaf reads 12.27 points, a big number from the very data that searched for and picked this split. Which explanation is right?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- A bigger sample would always remove this kind of bias, so 4,003 users should already be enough. ::no
- The decide-half picked `num_invites >= 5` because, among the five thresholds it tried, that one happened to look biggest in this specific sample. A different random half would likely try the same five thresholds and land on a different winner with a different number. ::ok Exactly. The bias does not come from a small sample, it comes from reusing the same data that searched to also report the result. Run the search on a different random half and you would not expect the same threshold, let alone the same 12.27 points.
- The number is biased low, because small subgroups like the 201-person leaf tend to understate how big a real effect is. ::no
- Rerunning the exact same search on the exact same 8,000 users through a different random half-split would give back the same leaf numbers every time. ::no The decide-half did not get unlucky. It did exactly what a search does: tried several thresholds and kept whichever looked biggest in that specific sample. Rerun the same search on a different random half and you would likely land on a different threshold with a different number, not a repeat of 12.27 points. That reuse, not bad luck, is the source of the bias, and no sample size fixes it on its own.

=== step === concept
## The honest estimate: scoring the same split on unseen data

The decide-half's job is done. It found `num_invites >= 5`, and from here on that split is fixed. Nobody re-searches it. The question now is what that exact split is worth, measured on data that never went looking for it.

That data is the estimate-half, the 3,997 users that have sat untouched this whole time. Apply the same `num_invites >= 5` split to them, and read off the two leaves' own conversion rates.

```r
# Score the chosen split (num_invites >= 5) on the estimate-half, which never searched
estimate <- half == 0
hi_e <- estimate & (num_invites >= 5)
lo_e <- estimate & (num_invites < 5)

honest <- data.frame(
  leaf = c("high invite (>= 5)", "low invite (< 5)"),
  control_n = c(sum(hi_e & treat == 0), sum(lo_e & treat == 0)),
  control_conv = c(sum(convert[hi_e & treat == 0]), sum(convert[lo_e & treat == 0])),
  treat_n = c(sum(hi_e & treat == 1), sum(lo_e & treat == 1)),
  treat_conv = c(sum(convert[hi_e & treat == 1]), sum(convert[lo_e & treat == 1]))
)
honest$control_rate <- round(100 * honest$control_conv / honest$control_n, 2)
honest$treat_rate <- round(100 * honest$treat_conv / honest$treat_n, 2)
honest$lift <- round(honest$treat_rate - honest$control_rate, 2)
honest
#>                 leaf control_n control_conv treat_n treat_conv control_rate
#> 1 high invite (>= 5)       110           23     108         30        20.91
#> 2   low invite (< 5)      1906          365    1873        406        19.15
#>   treat_rate lift
#> 1      27.78 6.87
#> 2      21.68 2.53
```

In the high-invite leaf, 110 control users converted at 20.91%, and 108 treatment users converted at 27.78%, a lift of 6.87 points. In the low-invite leaf, 1,906 control users converted at 19.15% and 1,873 treatment users at 21.68%, a lift of 2.53 points.

Put the two numbers for the high-invite leaf side by side: 12.27 points on the decide-half, which found this split, against 6.87 points on the estimate-half, which only ever scored it. The number drops by nearly half the moment it is measured on data that never searched for it. That drop is the cost of the decide-half's own optimism, now removed.

=== step === concept
## How close the honest number gets to the truth

Because this dataset is simulated rather than collected from real DeskHop users, the true effect used to generate it is known exactly. It was built so that for `num_invites >= 3`, the call truly lifts conversion by 4.00 points, and below that, by 2.00 points.

That lets us check all three numbers, the decide-half's own leaf, the estimate-half's honest leaf, and the truth, side by side.

::widget styled-table {"cols": ["leaf", "Decide-half (reused)", "Estimate-half (honest)", "True"], "rows": [["High invite", 0.1227, 0.0687, 0.0400], ["Low invite", 0.0352, 0.0253, 0.0257]], "formats": {"Decide-half (reused)": "pct", "Estimate-half (honest)": "pct", "True": "pct"}, "title": "Same split, three different numbers", "note": "Decide-half chose this split and is scoring itself. Estimate-half never searched, it only scores the split already chosen."}

For the high-invite leaf, the number runs 12.27, then 6.87, then 4.00. For the low-invite leaf, it runs 3.52, then 2.53, then 2.57. In both leaves, the honest estimate-half number sits a lot closer to the truth than the decide-half's own number did. That is honesty doing its job.

But look closely at the low-invite leaf's true value: 2.57, not the 2.00 you might expect from a clean split at `num_invites >= 3`. The reason is that the chosen threshold, `num_invites >= 5`, is not the true boundary. The true boundary sits at 3. So the low-invite leaf, everyone with `num_invites < 5`, actually contains a mix: most of it is truly 2.00-point users, but about 28.6% of it is 3 and 4-invite users who are truly 4.00-point users, pulled in because the search settled on 5 as the cutoff rather than 3. Average those two groups together and you land on 2.57, not 2.00.

The low-invite leaf's honest number, 2.53, already lands almost exactly on that 2.57 truth, because 3,779 people is a big enough group that the noise mostly washes out. The high-invite leaf's honest number, 6.87, still sits well above its 4.00 truth, because 218 people is not enough to wash the noise out completely. Honesty removes the reuse bias a search creates. It does not, and cannot, remove the noise that comes from a leaf simply being small.

=== step === concept
## From one honest split to a forest of them

Step back and look at what the last few steps actually depended on. One random half-and-half division of the 8,000 users. One scan of five thresholds on that one decide-half. A different random half-division would very likely try the same five thresholds and land on a different winner, the same way a different random sample would likely hand the search a different winning threshold. That dependence on exactly which random half you happened to draw is the same leftover noise that kept the small high-invite leaf's honest number running above the truth.

A causal forest's answer to that leftover noise is to stop relying on one decide/estimate split at all. Instead, it grows a large number of trees. Each tree draws its own random resample of the users, splits that resample into its own decide and estimate portions, decides where to split using only its own decide portion, and scores its own leaves using only its own estimate portion, exactly the same decide/estimate discipline, repeated tree by tree. Every tree is honest on its own terms.

Then, for each user, the forest averages every tree's estimate of that user's effect into one number. Averaging many separately honest numbers shrinks the leftover noise the same way averaging any set of noisy numbers does, the way ten coin-flip trials average out closer to 50% than any one trial does. The standard tool for this is the R package `grf`, short for generalized random forests, and its `causal_forest()` function, built around the honest sample-splitting idea from Wager and Athey (2018).

```r-static
# Run this locally: grf is not available in the browser
library(grf)

cf <- causal_forest(
  X = matrix(num_invites, ncol = 1),
  Y = convert,
  W = treat,
  honesty = TRUE
)

tau_hat <- predict(cf)$predictions   # one estimated effect per user, averaged across many honest trees
```

Each call to `causal_forest()` grows its trees this way automatically. `honesty = TRUE` is in fact the default, named here just to make the mechanism explicit. The output, `tau_hat`, is not two leaf numbers anymore. It is one estimated effect per user.

=== step === concept
## Ranking every user by a forest's predicted effect

A single `num_invites >= 5` split only ever gives two groups: treat the 201, or don't. A forest gives something richer, because averaging many honest trees produces a separate predicted effect for every user, not just two leaf averages. That turns the population into a ranked list, from the user the call is predicted to help most, down to the user it is predicted to help least, or even hurt.

Ranking by predicted effect and targeting from the top is exactly what's plotted below. The widget below uses its own built-in population, not DeskHop's: picture the same idea applied to DeskHop's 8,000 trial users, ranked by their own forest-predicted effect instead of being split only at `num_invites >= 5`.

::widget uplift-curve {}

The model curve, built by ranking every unit by its predicted effect and targeting from the top, sits above the random-targeting diagonal: for the same fraction of the population targeted, ranking by predicted effect wins more cumulative incremental conversions than targeting at random. That gap between the two lines is what a forest's per-user ranking buys over a single two-leaf split.

=== step === quiz
## Quiz: what honesty fixes, and what it doesn't

A colleague looks at all this and proposes a shortcut: skip honest splitting altogether, just grow 500 trees on the full data and average them. Is that colleague right?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Yes. 500 trees is already the usual size for a forest, so a forest that big is honest automatically, regardless of how each tree picks its splits. ::no
- Yes. Honesty is only a concern for a single tree working alone. Once hundreds of trees are being averaged together, it stops mattering which data each tree used to decide its own splits. ::no
- No. Averaging 500 trees shrinks variance, the kind of leftover noise that still sat on the 201-person high-invite leaf even after it was scored honestly. But if every one of those 500 trees reuses the same full data to both decide its splits and score its own leaves, every tree carries the same reuse bias the decide-half's own number already showed, and averaging 500 biased numbers does not make the average unbiased. ::ok Exactly right. Averaging and honesty fix two different problems: averaging cancels the noise from which particular sample a tree happened to draw, honesty removes the bias from a tree scoring the very split it searched for. Skip honesty and 500 trees just average 500 copies of the same optimistic bias.
- Yes. The only thing a forest adds over one `num_invites >= 5` split is more votes confirming that same split, so skipping honesty costs nothing extra. ::no A forest's advantage over one tree is not just more votes on one split: averaging many trees gives each user a separate, ranked predicted effect, something a single two-leaf split never gives you. And averaging only ever cancels noise, the randomness in which sample a tree happened to see. It does not cancel bias. If every tree in the forest reuses the same data to pick its splits and then score its own leaves, every tree shares the same optimism the decide-half's own number already showed, and averaging a hundred copies of that same bias leaves the bias exactly where it was.

=== step === tryit
## Your turn: scoring a found split honestly

`half`, `num_invites`, `treat` and `convert` are still sitting on this page. The honest lift for the high-invite leaf is already worked out: 6.87 points. Now do the low-invite leaf yourself.

Filter to the estimate-half (`half == 0`) and the low-invite leaf (`num_invites < 5`). Compute the treatment group's conversion rate and the control group's conversion rate with `mean()`, then take their difference.

```r
# half, num_invites, treat and convert already exist on this page.
# Filter to the estimate-half (half == 0) and the low-invite leaf (num_invites < 5).
# Compute the treatment rate and the control rate with mean(), then their difference.
# Two or three lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*half\\s*==\\s*0)(?=[\\s\\S]*num_invites\\s*<\\s*5)(?=[\\s\\S]*mean[(])", "gate": true, "difficulty": "intermediate", "ok": "Right: 2.53 points, exactly the honest low-invite leaf lift for this split. The 3,779-person leaf is big enough that this honest number already sits close to its 2.57-point truth.", "no": "Filter to the estimate-half and the low-invite leaf first: half == 0 & num_invites < 5. Then take mean() of convert within that filter once for treat == 1 and once for treat == 0, and subtract."}
::solution
```r
# Score the chosen split on the estimate-half's low-invite leaf
low_leaf_treat_rate <- mean(convert[half == 0 & num_invites < 5 & treat == 1])
low_leaf_control_rate <- mean(convert[half == 0 & num_invites < 5 & treat == 0])
round(100 * (low_leaf_treat_rate - low_leaf_control_rate), 2)
#> [1] 2.53
```

That lands exactly on the honest low-invite leaf lift for this split, 2.53 points, well short of the decide-half's own 3.52, and close to the 2.57-point truth.

=== step === concept
## References

- [Wager and Athey (2018), Estimation and Inference of Heterogeneous Treatment Effects using Random Forests (JASA)](https://doi.org/10.1080/01621459.2017.1319839) - the causal forest, and the honest sample-splitting guarantee used throughout this lesson.
- [Athey, Tibshirani and Wager (2019), Generalized Random Forests (Annals of Statistics)](https://doi.org/10.1214/18-AOS1709) - the general estimator behind `grf`'s `causal_forest()` and its honesty argument.
- [Athey and Imbens (2016), Recursive Partitioning for Heterogeneous Causal Effects (PNAS)](https://doi.org/10.1073/pnas.1510489113) - honest splitting worked out for a single causal tree, the building block a forest repeats many times over.
- [grf: Generalized Random Forests](https://grf-labs.github.io/grf/) - the package documentation for `causal_forest()` and its arguments, including `honesty`.

=== step === complete
## What you can do now with an honest causal forest estimate

DeskHop's own numbers tell the whole story. A search found a split that looked worth 12.27 points on the very data that searched for it. Scored on data that never searched, the same split was worth 6.87 points. And once the generating truth is known, the real value was 4.00 points all along, with the gap that remains explained by nothing more than a 218-person leaf still being a small, noisy group.

A causal forest takes that one honest decide/estimate split and repeats it across many trees, each on its own random resample, each honest on its own terms, then averages every tree's estimate into one steadier, per-user number. You can now tell a found subgroup's own number from an honest one, and explain why a forest needs both honesty on every tree and averaging across many of them.

The next question is how to turn those steady per-user estimates into an actual decision about who to treat, when you only get to act once.
