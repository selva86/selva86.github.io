---
title: "Causal Inference Without Randomisation Lesson 4: Matching"
catalog_blurb: "Why the matched estimate describes a smaller, different group than you started with."
description: "Northflow's AI Summary adopters already used the app more before launch. Fit a propensity score, match similar users, and see what matching really costs."
keywords: "matching, propensity score matching, nearest neighbor matching, caliper, standardized mean difference, covariate balance, confounding, causal inference, observational data, treatment effect"
post_type: "LESSON"
curriculum_id: "3.80.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "4"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_next: "Difference-in-Differences.html"
course_prev: "Propensity-Scores-and-Inverse-Probability-Weighting.html"
---

=== step === cover
## Matching

Today let's understand matching: a way to compare two groups fairly when nobody flipped a coin to decide who got the treatment and who did not.

Northflow is a project-management app. It gave 160 users the option to turn on a new feature called AI Summary, which auto-generates notes from a meeting. 86 of them turned it on. 74 did not.

Here are 7 of those 160 users, sorted by how much they already used Northflow before AI Summary even existed.

::widget styled-table {"cols": ["user","prior_usage","turned_on_ai_summary","post_usage"], "rows": [[18,5.0,0,5.3],[74,25.7,0,21.9],[143,33.3,1,42.2],[10,39.1,1,39.3],[3,45.4,1,59.0],[33,55.5,1,62.4],[118,80.5,1,91.5]], "title": "Northflow: who turned on AI Summary"}

`prior_usage` is each user's average daily minutes in Northflow over the 30 days before AI Summary existed. `post_usage` is that same average over the 30 days after. Look at the pattern: the users who barely used Northflow before launch (5.0, 25.7 minutes a day) mostly left AI Summary off, and the users who already used it the most (55.5, 80.5 minutes a day) mostly turned it on.

=== step === concept
## Why the naive comparison overstates AI Summary's effect

The obvious thing to do is compare the two groups directly: average `post_usage` for the 86 users who turned AI Summary on, against average `post_usage` for the 74 who did not.

Let's build the full dataset of all 160 users and do exactly that.

```r
# Create Northflow's 160 users and compare post-feature usage the naive way
set.seed(42)
n <- 160
prior_usage <- round(pmax(rnorm(n, 40, 15), 5), 1)
treatment <- rbinom(n, 1, plogis((prior_usage - 40) / 10))
post_usage <- round(prior_usage + 6 * treatment + rnorm(n, 0, 6), 1)
df <- data.frame(user = 1:n, prior_usage = prior_usage, treatment = treatment, post_usage = post_usage)

mean_prior_on  <- round(mean(df$prior_usage[df$treatment == 1]), 1)
mean_prior_off <- round(mean(df$prior_usage[df$treatment == 0]), 1)
mean_post_on   <- round(mean(df$post_usage[df$treatment == 1]), 1)
mean_post_off  <- round(mean(df$post_usage[df$treatment == 0]), 1)
naive_gap      <- round(mean_post_on - mean_post_off, 1)

c(prior_on = mean_prior_on, prior_off = mean_prior_off,
  post_on = mean_post_on, post_off = mean_post_off, naive_gap = naive_gap)
#>  prior_on prior_off   post_on  post_off naive_gap 
#>       46.4      31.5      53.0      31.2      21.8 
```

`treatment` is 1 for a user who turned AI Summary on and 0 for a user who did not. `post_on` and `post_off` show `post_usage` averaging 53.0 minutes a day for the group that turned AI Summary on, against 31.2 for the group that did not. That is a naive gap of 21.8 minutes a day, and on its own it looks like AI Summary did a lot of work.

But look at `prior_on` and `prior_off`. Before AI Summary even existed, the group that went on to turn it on was already averaging 46.4 minutes a day, against 31.5 for the group that did not. That is a 14.9-minute gap that has nothing to do with AI Summary, because AI Summary had not launched yet.

`prior_usage` is a **confounder** here: a variable that affects both who adopts AI Summary (heavier users were more likely to try it) and `post_usage` itself (heavier users keep being heavier users, feature or no feature). Comparing the two groups directly mixes AI Summary's own effect in with this pre-existing gap, and the naive gap of 21.8 has no way of telling the two apart.

=== step === concept
## The propensity score: one number for each user's chance of adopting

The real problem with the naive comparison is that "heavy prior user" and "light prior user" are mixed together unevenly between the two groups. To fix that, you first need one number that captures how likely each user was to adopt AI Summary, given how much they already used Northflow.

That number is the **propensity score**: the probability that a user turns on AI Summary, given their `prior_usage`. Logistic regression gives you exactly that, since its whole job is predicting the probability of a yes or no outcome from one or more predictors.

Let's fit it from `prior_usage`, and look at the 7 spotlight users again.

```r
# Fit a propensity score from prior_usage alone
fit <- glm(treatment ~ prior_usage, data = df, family = binomial)
round(coef(fit), 4)
#> (Intercept) prior_usage 
#>     -3.5098      0.0941 

df$pscore <- predict(fit, type = "response")

spotlight <- df[df$user %in% c(18, 74, 143, 10, 3, 33, 118), ]
spotlight <- spotlight[order(spotlight$prior_usage), ]
spotlight$pscore <- round(spotlight$pscore, 3)
print(spotlight[, c("user", "prior_usage", "treatment", "post_usage", "pscore")], row.names = FALSE)
#>  user prior_usage treatment post_usage pscore
#>    18         5.0         0        5.3  0.046
#>    74        25.7         0       21.9  0.252
#>   143        33.3         1       42.2  0.407
#>    10        39.1         1       39.3  0.543
#>     3        45.4         1       59.0  0.682
#>    33        55.5         1       62.4  0.847
#>   118        80.5         1       91.5  0.983
```

`predict(fit, type = "response")` turns the model's coefficients back into a probability for every user, stored here as `pscore`. Look at user 18, with 5.0 minutes a day of `prior_usage`: a `pscore` of 0.046, close to zero, since almost no user that light turned AI Summary on in this data. User 118, at 80.5 minutes a day, gets a `pscore` of 0.983, close to one.

Notice `pscore` climbs steadily with `prior_usage`, exactly as the coefficient 0.0941 on `prior_usage` says it should: a positive coefficient means more `prior_usage` pushes the predicted probability of adopting up. The propensity score has not changed any user's actual `post_usage`. It has only given every one of the 160 users one honest number for how expected it was that they would adopt, which is exactly what you need to build a fair comparison.

=== step === concept
## Pairing each treated user with its nearest-propensity match

Now that every user has one `pscore`, comparing adopters to non-adopters becomes a much narrower, fairer job: for each adopter, find the non-adopter whose `pscore` is closest, and compare that pair alone.

This is called **nearest-neighbor matching**: pick a treated user, and look through every untreated user for the one with the smallest gap in `pscore`. Let's do it by hand for one adopter first.

```r
# Find adopter 115's nearest untreated match by pscore
adopter_pscore <- round(df$pscore[df$user == 115], 3)
controls <- df[df$treatment == 0, ]
match_gaps <- abs(round(controls$pscore, 3) - adopter_pscore)
nearest <- which.min(match_gaps)

c(adopter = 115, nearest_control = controls$user[nearest])
#>         adopter nearest_control 
#>             115              36 

c(adopter_pscore = adopter_pscore, control_pscore = round(controls$pscore[nearest], 3),
  pscore_gap = round(match_gaps[nearest], 3))
#> adopter_pscore control_pscore     pscore_gap 
#>          0.110          0.102          0.008 
```

Adopter 115 used Northflow 15.1 minutes a day before AI Summary launched, with a `pscore` of 0.110. Scanning through all 74 non-adopters, user 36 comes out closest: 14.2 minutes a day of `prior_usage`, a `pscore` of 0.102, a gap of only 0.008. These two users looked almost equally likely to adopt AI Summary, so comparing their `post_usage` values against each other is a much fairer comparison than averaging all 86 adopters against all 74 non-adopters.

`which.min()` is doing the actual search: it looks at every gap in `match_gaps` and returns the position of the smallest one. That is the whole rule behind nearest-neighbor matching: compute every candidate's gap, then keep only the smallest.

=== step === concept
## The caliper: when a match is too far to count

Matching adopter 115 to user 36 worked because the closest available non-adopter still had a `pscore` gap of only 0.008. But not every adopter will be so lucky. Some adopters have a `pscore` that no non-adopter comes close to, simply because too few non-adopters with that kind of `prior_usage` exist.

A **caliper** fixes that: a maximum `pscore` gap a match is allowed to have. Pick a candidate match whose gap is larger than the caliper, and you refuse it, leaving that adopter with no match at all rather than a bad one. Here, the caliper is 0.1 on the `pscore` scale, a common default.

Let's run the matching rule from the last paragraph for every adopter in turn, in a random order, each time picking the closest non-adopter still available and checking it against the caliper.

```r
# Match every adopter to its nearest unused non-adopter, within a caliper of 0.1
caliper <- 0.1
treated_idx <- which(df$treatment == 1)
order_treated <- sample(treated_idx)

used_control <- rep(FALSE, n)
match_of <- rep(NA_integer_, n)
dropped <- c()

for (ti in order_treated) {
  available <- which(df$treatment == 0 & !used_control)
  gaps_i <- abs(df$pscore[available] - df$pscore[ti])
  best <- which.min(gaps_i)
  if (gaps_i[best] <= caliper) {
    used_control[available[best]] <- TRUE
    match_of[ti] <- available[best]
  } else {
    dropped <- c(dropped, ti)
  }
}

n_matched <- sum(!is.na(match_of))
n_dropped <- length(dropped)
n_unused <- sum(df$treatment == 0 & !used_control)
c(matched = n_matched, dropped = n_dropped, unused_controls = n_unused)
#>         matched         dropped unused_controls 
#>              43              43              31 
```

The loop goes through the 86 adopters one at a time, in a random order, so that no adopter gets an unfair head start on claiming the best non-adopter. For each adopter, `available` is every non-adopter not already claimed by an earlier adopter in this loop, `gaps_i` is that adopter's `pscore` gap to each of them, and `best` is the position of the smallest gap, the nearest-neighbor rule applied once per adopter. The `if` line is the caliper doing its job: if even the closest available non-adopter has a gap bigger than 0.1, that adopter joins `dropped` instead of getting a match.

The result is blunt. Only 43 of the 86 adopters end up matched. The other 43 are dropped entirely, not because anything is wrong with their data, but because no non-adopter with a similar enough `prior_usage` was left by the time the loop reached them. On the other side, 31 of the 74 non-adopters are never claimed by anyone, since they simply did not look enough like any adopter. Matching has not reweighted anyone here. It has thrown away roughly half of the 160 users and kept only the 43 pairs where the two members genuinely resemble each other.

=== step === widget
## Checking the match with the standardized mean difference

Matching only helps if it actually makes the two groups look alike on `prior_usage`. Eyeballing two histograms is one way to check that, but a single number is easier to report and compare across studies.

That number is the **standardized mean difference** (SMD): `(mean_treated - mean_control) / pooled_sd`, the gap between the two groups' means divided by their pooled standard deviation.

Dividing by the pooled standard deviation puts the gap in units of how spread out `prior_usage` normally is, so an SMD of 1 means the two groups' means are a full standard deviation apart. A common rule of thumb treats anything under 0.1 as close enough to call the groups balanced.

```r
# Standardized mean difference on prior_usage, before and after matching
pooled_sd <- function(x1, x2) sqrt((var(x1) + var(x2)) / 2)

smd_before <- (mean(df$prior_usage[df$treatment == 1]) - mean(df$prior_usage[df$treatment == 0])) /
  pooled_sd(df$prior_usage[df$treatment == 1], df$prior_usage[df$treatment == 0])

matched_treated <- which(!is.na(match_of))
matched_control <- match_of[matched_treated]

smd_after <- (mean(df$prior_usage[matched_treated]) - mean(df$prior_usage[matched_control])) /
  pooled_sd(df$prior_usage[matched_treated], df$prior_usage[matched_control])

c(smd_before = round(smd_before, 3), smd_after = round(smd_after, 3))
#> smd_before  smd_after 
#>      1.171      0.059 
```

Before matching, the SMD on `prior_usage` is 1.171: more than a full standard deviation apart, which matches how different the two groups looked when you first compared their raw averages. After keeping only the 43 matched pairs, the SMD drops to 0.059, comfortably under the 0.1 rule of thumb. The 43 adopters and their 43 matched non-adopters now look close to identical on `prior_usage`, which is exactly the point of matching on the propensity score in the first place.

The widget below runs this same before and after check on its own simulated treated and control groups, not Northflow's: propensity-score histograms that start far apart and move close together, with an SMD that drops the same way the 1.171-to-0.059 you just computed did.

::widget matching-overlap {}

=== step === widget
## The matched sample as a table

The SMD said the 43 matched pairs look alike on `prior_usage` as a group. Let's check that pair by pair, and see what is still different between them.

```r
# Build a table of the 43 matched pairs, sorted by prior_usage
pairs <- data.frame(
  adopter = df$user[matched_treated],
  match = df$user[matched_control],
  prior_usage_adopter = df$prior_usage[matched_treated],
  prior_usage_match = df$prior_usage[matched_control],
  post_usage_adopter = df$post_usage[matched_treated],
  post_usage_match = df$post_usage[matched_control]
)
pairs$pair_diff <- pairs$post_usage_adopter - pairs$post_usage_match
pairs <- pairs[order(pairs$prior_usage_adopter), ]
print(head(pairs, 7), row.names = FALSE)
#>  adopter match prior_usage_adopter prior_usage_match post_usage_adopter
#>      115    36                15.1              14.2               18.4
#>      122    98                17.9              18.1               17.4
#>       85   129                22.1              21.6               39.0
#>      150    95                24.2              23.3               34.3
#>       71    80                24.4              23.5               30.0
#>      103   136                25.0              23.5               28.4
#>      124    74                25.1              25.7               29.1
#>  post_usage_match pair_diff
#>              22.1      -3.7
#>              10.3       7.1
#>              19.1      19.9
#>              29.2       5.1
#>              29.8       0.2
#>              19.4       9.0
#>              21.9       7.2
```

Look at `prior_usage_adopter` against `prior_usage_match` in every row: 15.1 against 14.2, 17.9 against 18.1, 25.1 against 25.7, always within about a minute of each other. That is the caliper's work made visible, one pair at a time.

Now look at `pair_diff`, the gap in `post_usage` within each pair. It swings from -3.7 up to 19.9, nothing like as tidy as the `prior_usage` columns. Matching only forces the two members of a pair to look alike on `prior_usage`, the variable it matched on. It does nothing to make their `post_usage` outcomes agree, since that outcome still carries AI Summary's effect, plus ordinary noise from one user to the next.

Here is the same 7 pairs again, with a toggle between the raw numbers above and a formatted, report-ready version.

::widget styled-table {"cols": ["adopter","match","prior_usage_adopter","prior_usage_match","post_usage_adopter","post_usage_match","pair_diff"], "rows": [[115,36,15.1,14.2,18.4,22.1,-3.7],[122,98,17.9,18.1,17.4,10.3,7.1],[85,129,22.1,21.6,39.0,19.1,19.9],[150,95,24.2,23.3,34.3,29.2,5.1],[71,80,24.4,23.5,30.0,29.8,0.2],[103,136,25.0,23.5,28.4,19.4,9.0],[124,74,25.1,25.7,29.1,21.9,7.2]], "title": "Northflow: 7 of the 43 matched pairs"}

=== step === concept
## The matched-pairs estimate, next to the naive gap

`pair_diff` already holds each pair's gap in `post_usage`. Averaging all 43 of them gives one number: Northflow's best estimate of what AI Summary actually does, built from comparisons that are fair on `prior_usage`.

```r
# Average the 43 pair-wise differences in post_usage
mean_pair_diff <- round(mean(pairs$pair_diff), 2)
c(naive_gap = naive_gap, matched_estimate = mean_pair_diff)
#>        naive_gap matched_estimate 
#>            21.80             8.08 
```

The matched-pairs estimate comes out to 8.08 minutes a day. That is well below the naive gap of 21.8, which makes sense: the naive gap was inflated by the 14.9-minute head start adopters already had, and matching removed most of that head start before the comparison was even made.

This dataset was simulated with a true effect of 6 minutes a day built into it on purpose, which is the only reason anyone can say what the "right" answer actually is here. In a real dataset you would never know that number. 8.08 lands far closer to 6 than 21.8 does, but it is still not exact, for two honest reasons: it is an average over only 43 of the 160 users, not all of them, and `post_usage` still carries ordinary noise from one user to the next on top of the true effect.

=== step === quiz
## Quick check: who is the matched estimate actually about?

::prose-only the quiz options are the visual for this step

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- All 86 users who turned AI Summary on. ::no 43 of those 86 were dropped entirely for having no close enough match, and their post_usage never entered the 8.08 average.
- The 43 adopters who found a match within the caliper, nothing wider. ::ok Exactly right. 43 of the 86 adopters were dropped for having no close enough match, and the matched-pairs table only ever showed those 43 pairs. 8.08 is an average over exactly those 43 adopters, not over every adopter who turned AI Summary on.
- All 160 Northflow users in the dataset. ::no Matching started from the 86 adopters and 74 non-adopters, then dropped 43 adopters and left 31 non-adopters unused. The estimate describes a far narrower group than all 160 users.
- It doesn't matter, since matching is supposed to answer the question for everyone. ::no Matching buys balance on prior_usage by narrowing the group it can honestly speak for. 8.08 is a statement about the 43 matched pairs alone, and naming that group correctly is part of reporting the result honestly.

=== step === tryit
## Your turn: find this adopter's nearest match

Adopter 38 turned AI Summary on, with a `pscore` of 0.279. Here are four non-adopters, none of them shown on this page before now.

```r
# Adopter 38's pscore, and four candidate non-adopters' pscores
adopter_pscore <- 0.279
candidates <- data.frame(
  user = c(13, 19, 34, 96),
  pscore = c(0.154, 0.046, 0.354, 0.277)
)
candidates
#>   user pscore
#> 1   13  0.154
#> 2   19  0.046
#> 3   34  0.354
#> 4   96  0.277
```

Using the nearest-neighbor rule, find which of these four candidates sits closest to adopter 38 on the `pscore` scale. Then check whether that gap clears the 0.1 caliper.

```r
# candidates holds 4 non-adopters, and adopter_pscore holds adopter 38's pscore.
# Find which candidate's pscore is closest to adopter_pscore.
# Then print that candidate's row, and the size of the gap.
# Two lines. Press Check when you have them.
```
::check {"regex": "which[.]min\\s*[(]\\s*abs\\s*[(]\\s*(candidates\\$pscore\\s*-\\s*adopter_pscore|adopter_pscore\\s*-\\s*candidates\\$pscore)\\s*[)]\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: user 96 is the nearest, a pscore gap of 0.002, well inside the 0.1 caliper. This pair would be kept.", "no": "Compare adopter_pscore against every value in candidates$pscore and keep the smallest absolute gap: which.min(abs(candidates$pscore - adopter_pscore))."}
::solution
```r
# Find the candidate closest to adopter_pscore, then look at its row and gap
nearest <- which.min(abs(candidates$pscore - adopter_pscore))
candidates[nearest, ]
#>   user pscore
#> 4   96  0.277
abs(candidates$pscore[nearest] - adopter_pscore)
#> [1] 0.002
```

=== step === concept
## References

- [The central role of the propensity score in observational studies for causal effects](https://doi.org/10.1093/biomet/70.1.41) - Rosenbaum, P.R., Rubin, D.B. (1983), Biometrika, 70(1), 41-55. The paper that introduced the propensity score this lesson fits with `glm`.
- [Matching Methods for Causal Inference: A Review and a Look Forward](https://doi.org/10.1214/09-STS313) - Stuart, E.A. (2010), Statistical Science, 25(1), 1-21. A survey of nearest-neighbor and caliper matching, and how to check balance after matching.
- [An introduction to propensity score methods for reducing the effects of confounding in observational studies](https://doi.org/10.1080/00273171.2011.568786) - Austin, P.C. (2011), Multivariate Behavioral Research, 46(3), 399-424. A practitioner-level guide to matching, including the standardized mean difference used here.
- [MatchIt: Nonparametric Preprocessing for Parametric Causal Inference](https://kosukeimai.github.io/MatchIt/) - Ho, D., Imai, K., King, G., Stuart, E.A. (2011), Journal of Statistical Software. The R package that runs nearest-neighbor caliper matching and its balance diagnostics in a few lines.

=== step === complete
## What matching changes about the question you're answering

::prose-only closing recap, no new visual needed

Three numbers carried this whole lesson. The naive gap was 21.8 minutes a day, inflated by a pre-existing 14.9-minute difference in `prior_usage` between the two groups. The matched-pairs estimate was 8.08, built only from the 43 adopters who found a close enough match. The true effect, known here only because the data was simulated, was 6.

Matching bought that improvement with a real trade. It balanced `prior_usage` almost perfectly on the 43 pairs that remain, taking the SMD from 1.171 down to 0.059. But it paid for that balance by dropping 43 adopters and leaving 31 non-adopters unused, and the 8.08 estimate only ever describes the 43 who stayed.

That is the trade every matching analysis makes: better balance on the units you keep, bought by naming a narrower group and being honest that the units you dropped are simply not part of the answer anymore.

Matching is not the only way to handle this problem. Another method could keep every one of the 160 users by reweighting them instead of dropping any, which is a different trade with its own cost.
