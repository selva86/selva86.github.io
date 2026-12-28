---
title: "Bayesian Data Analysis Lesson 1: Priors, Posteriors, and Conjugate Updating"
description: "Represent prior belief about a proportion as a Beta distribution of pseudo-counts, update it cleanly with new trial data, and interpret posterior means, exceedance probabilities, and 95% credible intervals in R."
catalog_blurb: "Update a prior belief about a rate using new trial counts."
post_type: "LESSON"
curriculum_id: "4.110.1"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: 1
course_total: 8
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: ""
course_next: "Why-Sampling-Works-When-Algebra-Does-Not"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Priors, Posteriors, and Conjugate Updating

<img src="www/lesson-scenes/Updating-a-Belief-with-One-Dataset.webp" alt="Balance scale weighing a small 5-cell tray of 5 green tomato sprouts against a larger 10-cell tray with 8 green sprouts and 2 amber unsprouted seeds" class="lesson-scene-img">

Mara sells heirloom tomato seeds. Across past seasons, about 80% of her uncoated seeds (4 out of 5) sprouted.

This spring she tests a new organic seed coating on a tiny pilot tray of 5 seeds. All 5 sprout, giving a raw germination rate of 100%.

Should Mara print "100% germination" on every seed packet after watching just 5 seeds?

=== step === concept
## Why Raw Rates Mislead on Small Samples

A tiny batch leaves Mara stuck between two bad habits. Printing **100%** treats 5 lucky seeds as ironclad truth. Keeping **80%** throws away fresh evidence that the coating helped.

The middle ground is simple: record past experience as a small batch of earlier counts, then add the new tray to it.

Because the coating is new (and you do not want old uncoated seasons to overwhelm fresh tests), suppose past seasons feel like **8 sprouts and 2 duds** (10 seeds total, 80%). Now add the pilot's **5 sprouts and 0 duds**:

| Source | Sprouts | Duds | Total seeds | Rate |
|---|---:|---:|---:|---:|
| Past seasons (prior belief) | 8 | 2 | 10 | 80.0% |
| New pilot tray (data) | 5 | 0 | 5 | 100.0% |
| Combined belief | 13 | 2 | 15 | 86.7% |

Adding those counts puts the estimate at **13 out of 15 (86.7%)**. That sits cleanly between 80% and 100%, nudged upward by the pilot without jumping to an extreme claim.

=== step === concept
## Representing a Belief as a Beta Distribution

A single number like `0.80` hides how confident you are. To capture both the expected rate and your certainty, represent the unknown germination rate `p` (a value between 0 and 1) with a **Beta distribution**, written `Beta(a, b)`.

Think of its two parameters as **pseudo-counts**: counts that stand in for earlier experience even though you have not planted this exact coating before (for Mara, `8` sprouts and `2` duds give `Beta(8, 2)`):

- `a` counts prior successes (sprouts).
- `b` counts prior failures (duds).
- `a + b` measures **prior strength**, the effective number of earlier seeds baked into your belief (`8 + 2 = 10`).
- `a / (a + b)` gives the **prior mean**, the balance point of its curve (shown next, `8 / 10 = 0.80`).

=== step === concept
## How Prior Counts Shape the Beta Curve

<img src="www/lesson-diagrams/Updating-a-Belief-with-One-Dataset/beta-prior-shapes.svg" alt="Three Beta distribution density curves from 0 to 1: flat Beta(1, 1), modest emerald Beta(8, 2) centered near 0.80, and tall narrow amber Beta(80, 20) centered near 0.80" class="lesson-diagram">

Look at the three curves above. In the Beta family, `Beta(1, 1)` is the flat starting baseline: it assigns the exact same height to every rate from `0` to `1` (mean `0.50`), and when new data arrive it still contributes `1 + 1 = 2` starter counts.

Larger counts pull the curve into a mound whose balance point sits at mean `a / (a + b)`. Both `Beta(8, 2)` and `Beta(80, 20)` share the exact same mean of **0.80**, yet `Beta(80, 20)` packs ten times the pseudo-seeds (`100` vs `10`), making its curve much taller and tighter.

=== step === quiz
## Quick Check: Reading Prior Parameters

Match each Beta prior to the belief it represents before any new seeds are planted.

::match {"gate":true, "prompt":"Pair each Beta(a, b) prior with its plain-English meaning.", "pairs":[["Beta(1, 1)","No preference across rates from 0 to 1"],["Beta(8, 2)","Modest 80% belief worth 10 seeds"],["Beta(80, 20)","Strong 80% belief worth 100 seeds"]], "ok":"Exact match. The ratio a / (a + b) sets the center, while the sum a + b sets how tightly the belief holds onto that center.", "no":"Check both numbers: a / (a + b) gives the prior mean, and a + b gives the effective sample size (strength)."}
::hint Add a and b to get the pseudo-seed count (strength): 2, 10, or 100.

=== step === concept
## Adding Data: The Conjugate Update

When you plant `n` new coated seeds and count `k` sprouts (so `n - k` fail to sprout), each seed is an independent yes-or-no trial with the same unknown rate `p`. Those counts follow a binomial model.

<img src="www/lesson-diagrams/Updating-a-Belief-with-One-Dataset/conjugate-tray-merge.webp" alt="A 2-by-5 kraft prior tray with 8 emerald sprouts and 2 amber seeds and a 1-by-5 pilot tray with 5 emerald sprouts snapping together via charcoal arrows into one unified 3-by-5 tray holding 13 sprouts and 2 amber seeds" data-caption="Prior counts (8 sprouts, 2 amber duds) and 5 new sprouts snap straight into one combined Beta(13, 2) tray." class="lesson-intuition-img">

Combining a Beta prior with binomial count data yields a **conjugate update** (a Beta-Binomial update): the updated curve, called the **posterior**, is still a Beta distribution. You never need calculus to find it, just add the observed counts directly to the prior pseudo-counts:

`Beta(a, b) + (k sprouts, n - k duds)  ->  Beta(a + k, b + n - k)`

For Mara's pilot (`k = 5`, `n = 5`, so `0` duds) added to `Beta(8, 2)`, the posterior is `Beta(8 + 5, 2 + 0) = Beta(13, 2)`.

=== step === concept
## Computing the Posterior in Base R

Now run that exact count-addition rule in base R to compute Mara's updated parameters and posterior mean:

```r
# Update Beta(8, 2) with 5 sprouts out of 5 pilot seeds
a_prior <- 8; b_prior <- 2
k <- 5; n <- 5
a_post <- a_prior + k
b_post <- b_prior + (n - k)
post_mean <- a_post / (a_post + b_post)
c(a_post = a_post, b_post = b_post,
  post_mean = round(post_mean, 3))
#>    a_post    b_post post_mean 
#>    13.000     2.000     0.867
```

Adding those 5 sprouts lifts the posterior mean from **0.80** up to **0.867** (13 out of 15 combined seeds), nudged upward without leaping to 100%.

=== step === quiz
## Quick Check: Predict the Posterior Mean

Suppose Mara had seen **4 sprouts in 5 seeds** (80%) instead of 5 out of 5, starting from the same `Beta(8, 2)` prior. What does this R code print?

::predict {"correct":1, "gate":true, "code":"a_post <- 8 + 4; b_post <- 2 + 1; round(a_post / (a_post + b_post), 2)", "ok":"Right! (8 + 4) / (10 + 5) = 12 / 15 = 0.8. When new data match your prior mean, the center stays put even though your certainty grows (15 pseudo-seeds instead of 10).", "no":"Add first, then divide: a_post is 12 and b_post is 3, so divide 12 by 12 + 3 = 15."}
- 0.8
- 0.87
- 0.9
::hint Compute a_post / (a_post + b_post) with a_post = 12 and b_post = 3.

=== step === tryit
## Try It: Update a Second Seed Batch

Now try Mara's bell pepper seeds. Her prior belief is `Beta(6, 4)` (mean 0.60, strength 10). She tests a fresh batch of `n = 20` coated seeds, and `k = 18` sprout (`2` do not).

Replace the two `____` blanks below to compute `a_post` and `b_post`, then run the code to verify the updated posterior mean (`0.8`).

```r
# Update Beta(6, 4) after observing k = 18 sprouts in n = 20 seeds
a_prior <- 6; b_prior <- 4
k <- 18; n <- 20
a_post <- ____
b_post <- ____
round(a_post / (a_post + b_post), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a_post[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a_post[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_post[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_post[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a_post[ \\t]*(?:<-|=)[ \\t]*(?:(?:a_prior|6)[ \\t]*\\+[ \\t]*(?:k|18)|(?:k|18)[ \\t]*\\+[ \\t]*(?:a_prior|6)|24|[(][ \\t]*(?:(?:a_prior|6)[ \\t]*\\+[ \\t]*(?:k|18)|(?:k|18)[ \\t]*\\+[ \\t]*(?:a_prior|6)|24)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_post[ \\t]*(?:<-|=)[ \\t]*(?:(?:b_prior|4)[ \\t]*\\+[ \\t]*[(][ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*[)]|(?:b_prior|4)[ \\t]*\\+[ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)|[(][ \\t]*(?:b_prior|4)[ \\t]*\\+[ \\t]*(?:n|20)[ \\t]*[)][ \\t]*-[ \\t]*(?:k|18)|[(][ \\t]*(?:n|20)[ \\t]*\\+[ \\t]*(?:b_prior|4)[ \\t]*[)][ \\t]*-[ \\t]*(?:k|18)|(?:n|20)[ \\t]*\\+[ \\t]*(?:b_prior|4)[ \\t]*-[ \\t]*(?:k|18)|(?:b_prior|4)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*\\+[ \\t]*(?:n|20)|[(][ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*[)][ \\t]*\\+[ \\t]*(?:b_prior|4)|(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*\\+[ \\t]*(?:b_prior|4)|(?:b_prior|4)[ \\t]*\\+[ \\t]*2|2[ \\t]*\\+[ \\t]*(?:b_prior|4)|6|[(][ \\t]*(?:(?:b_prior|4)[ \\t]*\\+[ \\t]*[(][ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*[)]|(?:b_prior|4)[ \\t]*\\+[ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)|[(][ \\t]*(?:b_prior|4)[ \\t]*\\+[ \\t]*(?:n|20)[ \\t]*[)][ \\t]*-[ \\t]*(?:k|18)|[(][ \\t]*(?:n|20)[ \\t]*\\+[ \\t]*(?:b_prior|4)[ \\t]*[)][ \\t]*-[ \\t]*(?:k|18)|(?:n|20)[ \\t]*\\+[ \\t]*(?:b_prior|4)[ \\t]*-[ \\t]*(?:k|18)|(?:b_prior|4)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*\\+[ \\t]*(?:n|20)|[(][ \\t]*(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*[)][ \\t]*\\+[ \\t]*(?:b_prior|4)|(?:n|20)[ \\t]*-[ \\t]*(?:k|18)[ \\t]*\\+[ \\t]*(?:b_prior|4)|(?:b_prior|4)[ \\t]*\\+[ \\t]*2|2[ \\t]*\\+[ \\t]*(?:b_prior|4)|6)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Beta(6, 4) updated with 18 sprouts and 2 duds becomes Beta(24, 6), giving a posterior mean of 24 / 30 = 0.80.", "no":"Add observed successes k to a_prior, and add observed failures (n - k) to b_prior."}
::hint For a_post, add k to a_prior. For b_post, subtract k from n first, then add b_prior.
::solution
```r
# Update Beta(6, 4) after observing k = 18 sprouts in n = 20 seeds
a_prior <- 6; b_prior <- 4
k <- 18; n <- 20
a_post <- a_prior + k
b_post <- b_prior + (n - k)
round(a_post / (a_post + b_post), 3)
#> [1] 0.8
```

=== step === concept
## Seeing the Shift: Prior vs Posterior Curves

<img src="www/lesson-diagrams/Updating-a-Belief-with-One-Dataset/prior-to-posterior-shift.svg" alt="Density curves showing Beta(8, 2) prior dashed slate, Beta(13, 2) after 5 of 5 sprouts in amber, and tall narrow emerald Beta(55, 5) after 47 of 50 sprouts, with 95% plausible range bars narrowing from [0.52, 0.97] to [0.84, 0.97]" class="lesson-diagram">

Back to Mara's tomato seeds: suppose instead of stopping at the 5-seed pilot, she tests a **fresh greenhouse tray of 50 coated tomato seeds** starting from her `Beta(8, 2)` prior. Out of 50 seeds, **47 sprout** and **3 fail** (a raw rate of 94%). Adding `(47, 3)` gives `Beta(55, 5)`.

Compared with the dashed prior and the amber `Beta(13, 2)` pilot curve, this 47-of-50 batch changes the curve in two ways: it **slides** the peak toward 0.94 and **squeezes** the curve narrower as uncertainty shrinks.

The bars below the axis show the 95% plausible range narrowing from `[0.52, 0.97]` for the `Beta(8, 2)` prior to `[0.84, 0.97]` for the `Beta(55, 5)` 50-seed trial.

=== step === concept
## Checking Curve Heights in R with dbeta()

To read exact curve heights off those three Beta curves, use `dbeta(rate, a, b)`. Pass a candidate germination rate first, followed by `a` and `b`. Passing a vector like `rates` computes all four heights at once:

```r
# Compare Beta density at four candidate germination rates
rates <- c(0.70, 0.80, 0.90, 0.95)
round(data.frame(
  rate = rates,
  prior_8_2 = dbeta(rates, 8, 2),
  pilot_13_2 = dbeta(rates, 13, 2),
  trial_55_5 = dbeta(rates, 55, 5)
), 2)
#>   rate prior_8_2 pilot_13_2 trial_55_5
#> 1 0.70      1.78       0.76       0.00
#> 2 0.80      3.02       2.50       0.23
#> 3 0.90      3.44       5.14       8.46
#> 4 0.95      2.51       4.92       9.81
```

After 50 seeds, density at `0.70` drops virtually to zero while density at `0.95` jumps nearly fourfold, from `2.51` in the prior to `9.81` (density is height per unit width, so it can exceed 1).

=== step === quiz
## Quick Check: Estimate the Posterior Mean

Mara's prior is `Beta(8, 2)` (mean 0.80, strength 10). On a fresh 50-seed tray, 47 seeds sprout and 3 do not (raw rate 0.94), producing `Beta(55, 5)`. Slide to the approximate posterior mean.

::slider-guess {"gate":true, "min":0.75, "max":1.0, "step":0.01, "start":0.82, "answer":0.92, "tol":0.015, "label":"Posterior mean of Beta(55, 5)", "unit":"", "ok":"Spot on! (8 + 47) / (10 + 50) = 55 / 60 = 0.917, which rounds to 0.92. Because 50 seeds outweigh 10 pseudo-seeds 5 to 1, the mean lands close to the observed 0.94.", "no":"Divide prior plus observed sprouts (55) by total pseudo-seeds (60). That lands just above 0.90."}
::hint Compute a_post / (a_post + b_post) = 55 / 60.

=== step === concept
## Exceedance Probability with pbeta()

Suppose Mara wants to print **"85%+ germination"** on her seed packets. A posterior mean alone cannot answer her real question: **what is the chance the coated rate beats 0.85?**

In base R, `pbeta(0.85, a, b)` returns the area under the Beta curve **below** `0.85`. Subtracting that from 1 gives the area **above** `0.85`. Compare the 5-seed pilot (`Beta(13, 2)`) against the 50-seed tray (`Beta(55, 5)`):

```r
# Compare P(p above 0.85) after 5 seeds vs 50 seeds
p_pilot <- 1 - pbeta(0.85, 13, 2)
p_trial <- 1 - pbeta(0.85, 55, 5)
round(c(pilot_prob = p_pilot, trial_prob = p_trial), 3)
#> pilot_prob trial_prob 
#>      0.643      0.953
```

That upper-tail area is called an **exceedance probability**. After 5 seeds, there is only a **64.3%** chance the coated rate beats 0.85; after 50 seeds, that climbs to **95.3%**.

=== step === concept
## 95% Credible Intervals with qbeta()

Mara also wants the central range of plausible germination rates. In base R, `qbeta(c(0.025, 0.975), a, b)` cuts off 2.5% from each tail and returns the lower and upper bounds holding the middle 95%.

Compare the 5-seed pilot (`Beta(13, 2)`) against the 50-seed tray (`Beta(55, 5)`):

```r
# Compare 95% credible intervals after 5 seeds vs 50 seeds
ci_pilot <- qbeta(c(0.025, 0.975), 13, 2)
ci_trial <- qbeta(c(0.025, 0.975), 55, 5)
round(rbind(pilot_13_2 = ci_pilot, trial_55_5 = ci_trial), 3)
#>             [,1]  [,2]
#> pilot_13_2 0.661 0.982
#> trial_55_5 0.835 0.972
```

Notice how the lower bound jumps sharply from **0.661** to **0.835** while the upper bound barely budges (**0.982** vs **0.972**), because germination rates cannot exceed `1.0` so extra sprouts mainly lift the lower bound. That central range is a **95% credible interval**: given your prior and data, there is a 95% probability the true rate `p` lies inside it.

Across R's Beta family, the prefix tells you the job: `dbeta()` for curve height, `pbeta()` for area below a cutoff, `qbeta()` for rate bounds, and `rbeta()` for random draws.

=== step === quiz
## Quick Check: Reading pbeta() and qbeta()

Pick the right base R function name for each blank.

::fill-blank {"gate":true, "prompt":"To find the probability that the true rate is above 0.85, subtract ___ from 1. To get the lower and upper bounds of a 95% credible interval, call ___ with probabilities 0.025 and 0.975.", "blanks":["pbeta","qbeta"], "bank":["pbeta","qbeta","dbeta","rbeta"], "ok":"Correct! pbeta() gives cumulative probability below a cutoff (so 1 minus pbeta() gives the upper tail), and qbeta() inverts probability into rate bounds.", "no":"Remember the R prefix rule: d = density height, p = cumulative probability below a value, q = quantile cutoff for a given probability, r = random draw."}
::hint Match p for probability (area) and q for quantile (axis cutoff).

=== step === tryit
## Try It: Check the Bell Pepper Batch

Return to Mara's bell pepper posterior `Beta(24, 6)` (from `Beta(6, 4)` plus 18 sprouts in 20 seeds). Mara wonders how confident she can be that the coating beats **0.75** germination, and what the **95% credible interval** looks like.

Fill both `____` blanks using `pbeta()` and `qbeta()`, then run the code (`prob` should be `0.768` and `ci` should be `0.642` to `0.920`).

```r
# Compute probability above 0.75 and 95% credible interval for Beta(24, 6)
a_post <- 24; b_post <- 6
prob_above_75 <- ____
ci_95 <- ____
list(prob = round(prob_above_75, 3), ci = round(ci_95, 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_above_75[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prob_above_75[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci_95[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ci_95[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_above_75[ \\t]*(?:<-|=)[ \\t]*(?:1[ \\t]*-[ \\t]*(?:stats::)?pbeta[ \\t]*[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*q[ \\t]*=[ \\t]*0?\\.750*)(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?)[ \\t]*[)]|(?:stats::)?pbeta[ \\t]*[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*q[ \\t]*=[ \\t]*0?\\.750*)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)|lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24)))[ \\t]*[)]|[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:stats::)?pbeta[ \\t]*[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*q[ \\t]*=[ \\t]*0?\\.750*)(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?)[ \\t]*[)]|(?:stats::)?pbeta[ \\t]*[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*q[ \\t]*=[ \\t]*0?\\.750*)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)|lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:q[ \\t]*=[ \\t]*)?0?\\.750*[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24)))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci_95[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?qbeta[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*[ \\t]*[)][ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*[ \\t]*[)])(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:stats::)?qbeta[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.0250*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.0250*)(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*,[ \\t]*(?:stats::)?qbeta[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.9750*[ \\t]*,[ \\t]*(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))|(?:(?:shape1[ \\t]*=[ \\t]*)?(?:a_post|24)[ \\t]*,[ \\t]*(?:shape2[ \\t]*=[ \\t]*)?(?:b_post|6)|shape2[ \\t]*=[ \\t]*(?:b_post|6)[ \\t]*,[ \\t]*shape1[ \\t]*=[ \\t]*(?:a_post|24))[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.9750*)(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! There is a 76.8% posterior probability that the bell pepper rate beats 0.75, with a 95% credible interval from 0.642 to 0.920.", "no":"Use 1 - pbeta(0.75, a_post, b_post) (or lower.tail = FALSE) for the probability above 0.75, and qbeta(c(0.025, 0.975), a_post, b_post) for the 95% interval."}
::hint Pass a_post and b_post in that exact order, and use c(0.025, 0.975) inside qbeta() to leave 2.5% in each tail.
::solution
```r
# Compute probability above 0.75 and 95% credible interval for Beta(24, 6)
a_post <- 24; b_post <- 6
prob_above_75 <- 1 - pbeta(0.75, a_post, b_post)
ci_95 <- qbeta(c(0.025, 0.975), a_post, b_post)
list(prob = round(prob_above_75, 3), ci = round(ci_95, 3))
#> $prob
#> [1] 0.768
#> 
#> $ci
#> [1] 0.642 0.920
```

=== step === concept
## Prior Strength vs Sample Size: The Tug-of-War

Leave the bell pepper tray for a moment and return to Mara's 50-seed tomato trial (`47` sprouts, `3` duds, raw rate `0.94`), starting from her modest `Beta(8, 2)` prior (strength `10`, mean `0.80`).

<img src="www/lesson-diagrams/Updating-a-Belief-with-One-Dataset/prior-data-lever.webp" alt="A level horizontal charcoal lever resting on an off-center amber fulcrum, balancing 1 small kraft tray with 4 emerald sprouts and 1 amber seed on the long left arm against a vertical stack of 5 sprouting kraft trays on the short right arm" data-caption="The amber balance point sits close to the 5-tray dataset because 50 new seeds outweigh 10 prior seeds five to one." class="lesson-intuition-img">

Because `10` prior seeds at `0.80` represent `8` sprouts and `50` new seeds at `0.94` represent `47` sprouts, the ratio `(8 + 47) / 60` splits into a weighted average:

`(10/60) * 0.80 + (50/60) * 0.94 = 0.917`

In general, any conjugate Beta posterior mean follows that tug-of-war:

`posterior mean = (1 - w) * prior mean + w * (k / n)`

Here the **data pull weight** is `w = n / (a + b + n)` (leaving `1 - w = (a + b) / (a + b + n)` on the prior), decided strictly by the sample size `n` compared against the prior strength `a + b`.

=== step === concept
## Comparing Three Priors on the Same 47-of-50 Trial

How much does the answer shift if three growers bring weak (`Beta(1, 1)`, mean `0.50`), modest (`Beta(8, 2)`, mean `0.80`), or strong (`Beta(80, 20)`, mean `0.80`) priors to that exact same `47/50` tomato tray?

In the block below, R pairs entries element-by-element across prior vectors (`a0`, `b0`) and posterior vectors (`a1`, `b1`), computing all three posteriors at once:

```r
# Compare weak, modest, and strong priors on the same 47-of-50 trial
a0 <- c(1, 8, 80)
b0 <- c(1, 2, 20)
a1 <- a0 + 47
b1 <- b0 + 3
data.frame(
  prior = c("Beta(1, 1)", "Beta(8, 2)", "Beta(80, 20)"),
  strength = a0 + b0,
  pull_pct = round(100 * 50 / (a0 + b0 + 50), 1),
  post_mean = round(a1 / (a1 + b1), 3),
  ci_low = round(qbeta(0.025, a1, b1), 3),
  ci_high = round(qbeta(0.975, a1, b1), 3)
)
#>          prior strength pull_pct post_mean ci_low ci_high
#> 1   Beta(1, 1)        2     96.2     0.923  0.838   0.978
#> 2   Beta(8, 2)       10     83.3     0.917  0.835   0.972
#> 3 Beta(80, 20)      100     33.3     0.847  0.785   0.900
```

The weak `Beta(1, 1)` prior and the modest `Beta(8, 2)` prior nearly agree after 50 seeds (**0.923** vs **0.917**), because the data carry over 80% of the weight. Even though `Beta(1, 1)` starts much lower at `0.50`, its tiny strength puts 96.2% of the weight on the `0.94` sample (compared with 83.3% for `Beta(8, 2)`), so it edges slightly higher.

The stubborn `Beta(80, 20)` prior behaves like 100 earlier seeds, so 50 new seeds pull it only **33.3%** of the way toward 0.94, leaving the mean pinned at **0.847**. Its 150 combined seeds also squeeze the 95% credible interval (`ci_low` to `ci_high`) narrowest at `[0.785, 0.900]`.

=== step === widget
## Explore: How Growing Samples Pull the Posterior

Now flip that comparison: hold the prior fixed at `Beta(8, 2)` (strength 10, mean **80.0%**) and suppose every trial you run observes exactly **90.0%** germination.

Toggle between `point`, `bar`, and `line` below to inspect how the posterior climbs as batch size `n` grows from `0` to `200`: `point` shows the six batch sizes cleanly, `line` highlights the curve flattening toward 90%, and `bar` shows the climb on the full 0-to-100% scale.

Notice the midpoint: when `n = 10` matches the prior's strength of 10, the posterior lands squarely halfway at **85.0%**.

::widget chart-plotter {"data":[{"x":"n = 0","y":80},{"x":"n = 10","y":85},{"x":"n = 20","y":86.7},{"x":"n = 50","y":88.3},{"x":"n = 100","y":89.1},{"x":"n = 200","y":89.5}],"geoms":["point","bar","line"],"x":"batch","y":"post_mean","code":{"bar":"ggplot(pull_df, aes(x = factor(batch, levels = batch), y = post_mean)) + geom_col(fill = \"#1f7a55\") + geom_hline(yintercept = 90, linetype = \"dashed\", color = \"#64748b\") + labs(x = \"Batch size (90% sprout rate)\", y = \"Posterior mean (%)\") + coord_cartesian(ylim = c(0, 100))","line":"ggplot(pull_df, aes(x = factor(batch, levels = batch), y = post_mean, group = 1)) + geom_line(color = \"#1f7a55\", linewidth = 1.2) + geom_point(color = \"#1f7a55\", size = 2.5) + geom_hline(yintercept = 90, linetype = \"dashed\", color = \"#64748b\") + labs(x = \"Batch size (90% sprout rate)\", y = \"Posterior mean (%)\") + coord_cartesian(ylim = c(75, 95))","point":"ggplot(pull_df, aes(x = factor(batch, levels = batch), y = post_mean)) + geom_point(color = \"#1f7a55\", size = 3) + geom_hline(yintercept = 90, linetype = \"dashed\", color = \"#64748b\") + labs(x = \"Batch size (90% sprout rate)\", y = \"Posterior mean (%)\") + coord_cartesian(ylim = c(75, 95))"}}

=== step === quiz
## Quick Check: When Does the Data Dominate?

Select **all** true statements about updating a `Beta(a, b)` prior with `k` successes in `n` trials.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Equal weights (n = a + b) split the difference halfway, and large n swamps moderate priors so they converge on the data.", "no":"Check how a + b enters the pull weight w = n / (a + b + n) and how total count (a + b + n) affects the width of the 95% credible interval."}
- When n equals a + b, the posterior mean lands halfway between the prior mean and k / n.
- Doubling both a and b keeps the prior mean the same and leaves the posterior unchanged.
- As n grows much larger than a + b, weak and modest priors produce nearly the same posterior.
- Collecting more seeds at the same germination rate makes the 95% credible interval wider.
::hint Doubling a and b doubles the prior strength, making it harder for the data to move the mean. More seeds at the same germination rate always tighten the 95% credible interval.

=== step === quiz
## Quick Check: Put the Workflow in Order

Arrange the four steps of a conjugate Beta-Binomial update from start to finish.

::reorder {"gate":true, "prompt":"Drag the steps into the order you run a Beta-Binomial update.", "ok":"Exact order: encode the prior as pseudo-counts, collect trial counts, add them to get the posterior, then summarize with the mean, pbeta(), and qbeta().", "no":"Start with your belief before seeing data, then gather the new counts, add them together, and summarize the resulting Beta curve last."}
- Express prior belief about the rate as Beta(a, b) pseudo-counts.
- Observe k successes and n - k failures in the new dataset.
- Add the counts to form the posterior Beta(a + k, b + n - k).
- Summarize the posterior with its mean, 1 - pbeta(), and qbeta().
::hint The posterior must exist before you can summarize it with pbeta() or qbeta().

=== step === concept
## What This Shortcut Requires

::prose-only states two modeling assumptions and the scope boundary without introducing a visualizable shape

The add-the-counts shortcut feels effortless, and it gives exact answers, provided two conditions hold:

- Every observation is an independent binary outcome (sprouted or did not) with a shared, constant underlying probability `p`.
- Your prior belief is written as a `Beta(a, b)` distribution.

When your data model and prior do not form a conjugate pair, typically no simple addition rule exists. That happens often with custom priors or multi-parameter models. In those problems, analysts keep the same prior-plus-data idea and use computer sampling to draw random values from the posterior instead.

=== step === quiz
## Final Check: Mara's Seed-Packet Decision

Mara will print **"85%+ germination"** on her seed packets only if the posterior probability that `p` exceeds `0.85` is **above 90%**. Starting from her `Beta(8, 2)` prior, she saw:

- Pilot (`5 of 5` sprouts): `Beta(13, 2)`, mean `0.867`, `P(p above 0.85) = 0.643`
- Full trial (`47 of 50` sprouts): `Beta(55, 5)`, mean `0.917`, `P(p above 0.85) = 0.953`

What should Mara conclude?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! The 5-seed pilot alone only clears a 64.3% chance of beating 0.85, far below her 90% bar. The 50-seed trial pushes that probability to 95.3% and tightens the 95% credible interval to [0.835, 0.972].", "no":"Compare both P(p above 0.85) values directly against Mara's 90% threshold rather than relying on the raw sample percentage alone."}
- Print the 85%+ claim after the 5-seed pilot because all 5 seeds sprouted (100%).
- Hold off after the 5-seed pilot (only 64.3% probability), and print the 85%+ claim after the 50-seed trial (95.3% probability).
- Print neither claim because the posterior mean of 0.917 is below the observed 0.94 rate.
::hint Check which dataset clears Mara's 90% probability bar for p exceeding 0.85.

=== step === concept
## References

::prose-only the sources are text links, not a visual

- Johnson, Ott, and Dogucu, [Bayes Rules! An Introduction to Applied Bayesian Modeling, Chapter 3: The Beta-Binomial Bayesian Model](https://www.bayesrulesbook.com/chapter-3) (full walkthrough of Beta priors, binomial likelihoods, and conjugate posteriors in R).
- R Core Team, [The Beta Distribution (stats package documentation)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Beta.html) (exact definitions for `dbeta()`, `pbeta()`, and `qbeta()`).
- Gelman, Carlin, Stern, Dunson, Vehtari, and Rubin, [Bayesian Data Analysis, 3rd Edition](https://sites.stat.columbia.edu/gelman/book/) (foundational treatment of single-parameter conjugate models).
- Vehtari, A., [Bayesian Data Analysis Course Materials](https://avehtari.github.io/BDA_course_Aalto/) (open lecture notes and R demos accompanying BDA3 Chapter 2).

=== step === complete
## Lesson Complete

You turned a real-world belief about an unknown proportion into `Beta(a, b)` pseudo-counts, updated it cleanly by adding observed successes and failures, and read practical decisions directly from the posterior mean, `1 - pbeta()`, and `qbeta()`.

You also saw how the tug-of-war between prior strength (`a + b`) and sample size (`n`) controls whether prior belief or fresh data dominates. Next up, you will carry this exact prior-to-posterior mindset into models where no add-the-counts formula exists and sampling takes over.
