---
title: "Bayesian Modeling Lesson 1: The Bayesian Update"
description: "Learn the Bayesian update from scratch in base R: combine prior beliefs with binomial likelihoods via grid approximation, then read posterior summaries and credible intervals."
post_type: LESSON
curriculum_id: "6.160.1"
course_id: "ds-bayesian"
course_title: "Bayesian Modeling"
course_lesson: "1"
course_total: "8"
course_landing: "R-Bayesian-Modeling-Course.html"
course_prev: ""
course_next: "Conjugacy-and-Choosing-Priors.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
catalog_blurb: "Combine prior beliefs with binomial data using grid approximation in R."
---

=== step === cover
## The Bayesian Update

<img src="www/lesson-scenes/The-Bayesian-Update.webp" alt="A glass water test tank on a wooden tray holding ten bicycle-light pods on a wire rack: eight sealed in emerald green and two tilted amber pods releasing rising air bubbles" class="lesson-scene-img">

You run quality control at a bicycle-light workshop. Across past batches from similar suppliers, rubber seals leaked around 10% of the time in the water tank.

A new supplier sends a trial batch promising tighter seals, so you dunk 10 lights. Two leak bubbles (a 20% sample rate), which looks twice as bad as your usual 10%.

A small test of 10 lights can easily be unlucky, yet tossing out past experience or ignoring those two leaks both waste money. How do you combine what you expected before the test with the two leaks you just saw?

=== step === concept
## Four Candidate Leak Rates

Start small so every number is easy to inspect. For this warm-up, instead of testing every possible decimal rate at once, imagine only four candidate leak rates could be true: `0.10`, `0.20`, `0.30`, and `0.40`.

Before dunking the new batch, you record how plausible each rate looks based on past suppliers: rate `0.10` gets `0.40`, rate `0.20` gets `0.30`, rate `0.30` gets `0.20`, and rate `0.40` gets `0.10`, so the four weights add up to `1`.

That starting list of probabilities is your **prior**. It captures what you believe about the unknown leak rate before seeing the new test data.

```r
# Define four candidate leak rates and our prior beliefs
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
data.frame(rate = rates, prior = prior)
sum(prior)
#>   rate prior
#> 1  0.1   0.4
#> 2  0.2   0.3
#> 3  0.3   0.2
#> 4  0.4   0.1
#> [1] 1
```

Notice `sum(prior)` is `1`. Because you are splitting 100% of your starting belief across these four candidates, a valid prior always sums to `1` (or gets rescaled to sum to `1`).

=== step === concept
## Scoring Each Candidate Against the Data

Now bring in the water-tank result: **2 leaks out of 10 lights**. Each candidate rate gets tested with a "what-if" question: if that candidate rate were the true leak rate, how probable would it be to see 2 leaks in 10 lights?

In base R, `dbinom(2, size = 10, prob = rates)` answers that question for all four rates at once. That vector of scores is the **likelihood**: how well each candidate rate explains the data you actually observed.

```r
# Score each candidate rate against 2 leaks in 10 lights
rates <- c(0.10, 0.20, 0.30, 0.40)
lik <- dbinom(2, size = 10, prob = rates)
data.frame(rate = rates, likelihood = round(lik, 4))
round(sum(lik), 4)
#>   rate likelihood
#> 1  0.1     0.1937
#> 2  0.2     0.3020
#> 3  0.3     0.2335
#> 4  0.4     0.1209
#> [1] 0.8501
```

Read `sum(lik)` carefully: it is `0.8501`, not `1`. A likelihood does not have to sum to `1` because each number comes from a separate "what-if" world rather than splitting one probability pie across the four rates.

Unsurprisingly, `0.20` gets the highest likelihood (`0.3020`) because 2 out of 10 is exactly 20%. Still, `0.10` scores `0.1937`, so seeing 2 leaks in a tiny batch of 10 is hardly shocking at a 10% leak rate.

=== step === quiz
## Check What Prior and Likelihood Measure

Match each piece of the four-rate setup to what it measures.

::match {"gate":true, "prompt":"Match each term or expression to its plain-words meaning.", "pairs":[["prior","Plausibility of each candidate rate before the new test"],["likelihood","Probability of 2 leaks in 10 lights if a rate were true"],["dbinom(2, 10, 0.20)","Likelihood score when the candidate rate is 0.20"],["sum(lik)","Does not have to equal 1"]], "ok":"Exactly right. The prior splits 100% starting belief across candidates, while the likelihood asks a separate what-if question for each candidate and does not need to sum to 1.", "no":"Look back at the question each vector answers: one exists before the tank test, and the other scores how likely 2 leaks in 10 would be under each separate rate."}
::hint Ask which quantity you can write down before dunking any lights in the tank.
::hint Remember `sum(lik)` printed `0.8501` because each entry comes from its own binomial model.

=== step === concept
## Why Multiply Prior by Likelihood

::prose-only this step uses a short concrete contrast to explain why Bayesian updating multiplies prior and likelihood rather than adding them

A candidate rate deserves high belief after the test only when two things line up: it was plausible going in (**prior**) and it explains the observed leaks well (**likelihood**).

Why multiply instead of add? Suppose you had given a `0%` leak rate a prior of `0.40`, yet you saw 2 leaks (`lik = 0`). Adding keeps it alive (`0.40 + 0 = 0.40`), whereas multiplying (`0.40 * 0 = 0`) eliminates it immediately.

Next, multiply every candidate's prior by its likelihood and rescale the results into probabilities.

=== step === concept
## Multiply, Then Normalize

Multiply each candidate's prior by its likelihood (`prior * lik`) to form the raw products (`unnorm`):

- Rate `0.10`: `0.40 * 0.1937 = 0.0775`
- Rate `0.20`: `0.30 * 0.3020 = 0.0906`
- Rate `0.30`: `0.20 * 0.2335 = 0.0467`
- Rate `0.40`: `0.10 * 0.1209 = 0.0121`

Those four raw products sum to `0.2269`, not `1`. Dividing each entry by `0.2269` rescales them to sum to `1` (keeping full precision gives `0.3415` for `0.10` and `0.3993` for `0.20`). That rescaling is called **normalizing**, and the resulting probability vector is the **posterior**: your updated belief after seeing the data.

<img src="www/lesson-diagrams/The-Bayesian-Update/update-pipeline.svg" alt="Four-rate Bayesian update diagram showing Prior bars multiplied by Likelihood bars, divided by 0.2269, producing Posterior bars summing to 1" class="lesson-diagram">

=== step === concept
## Run the Four-Rate Update in R

Now compute that exact multiply-then-normalize update in base R across all four candidate rates (`0.10`, `0.20`, `0.30`, `0.40`) for 2 leaks in 10 lights.

```r
# Multiply prior by likelihood, then normalize to get the posterior
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
lik <- dbinom(2, size = 10, prob = rates)
unnorm <- prior * lik
post <- unnorm / sum(unnorm)
data.frame(rate = rates, prior = prior, lik = round(lik, 4),
           unnorm = round(unnorm, 4), post = round(post, 4))
c(unnorm_sum = round(sum(unnorm), 4), post_sum = sum(post))
#>   rate prior    lik unnorm   post
#> 1  0.1   0.4 0.1937 0.0775 0.3415
#> 2  0.2   0.3 0.3020 0.0906 0.3993
#> 3  0.3   0.2 0.2335 0.0467 0.2058
#> 4  0.4   0.1 0.1209 0.0121 0.0533
#> unnorm_sum   post_sum
#>     0.2269     1.0000
```

Seeing 2 leaks pushed `0.20` into first place (`0.3993`), yet `0.10` stays close behind (`0.3415`) because your prior backed it strongly and 10 lights is a small sample. Meanwhile `0.40` dropped almost in half, from `0.10` down to `0.0533`.

=== step === quiz
## Put the Update Steps in Order

Arrange the four actions from start to finish to perform a single Bayesian update on the four candidate rates.

::reorder {"gate":true, "prompt":"Drag the four operations into the order they run.", "ok":"Clean sequence: start with the prior, score each candidate with the likelihood, multiply them together, and divide by the sum to normalize.", "no":"Think about dependencies: you cannot multiply until both the prior and likelihood exist, and you cannot normalize until after you multiply them."}
- List the candidate rates and assign a prior weight to each one.
- Compute the likelihood of the observed data at every candidate rate.
- Multiply each prior weight by its matching likelihood.
- Divide those products by their total sum to get the posterior.
::hint First come the two inputs that get multiplied together: prior first, then data likelihood.
::hint Normalizing always comes last so the final posterior probabilities sum to 1.

=== step === concept
## What Happens With a Flat Prior

So far our prior favored `0.10`. Now suppose you have no past supplier record, so you give all four rates the exact same starting weight (`0.25` each). That equal-weight starting belief is a **flat prior**.

Watch what happens when you run the update, still with 2 leaks in 10 lights (using `rep(0.25, 4)` to repeat `0.25` four times). Multiplying every likelihood by the same constant `0.25` and then dividing by the total cancels `0.25` completely, so the posterior matches `lik / sum(lik)`.

```r
# Update with a flat prior and compare to the rescaled likelihood
rates <- c(0.10, 0.20, 0.30, 0.40)
flat <- rep(0.25, 4)
lik <- dbinom(2, size = 10, prob = rates)
post_flat <- (flat * lik) / sum(flat * lik)
lik_scaled <- lik / sum(lik)
round(post_flat, 4)
max(abs(post_flat - lik_scaled))
#> [1] 0.2279 0.3552 0.2746 0.1423
#> [1] 0
```

The maximum absolute difference (`max(abs(...))`) is `0`. Without a prior favoring `0.10`, the probability of `0.10` drops from `0.3415` (from our earlier history-based prior) to `0.2279`, and `0.30` rises above it (`0.2746`).

=== step === concept
## Never Assign Zero Prior to a Plausible Rate

::prose-only this step gives a short concrete warning against zero priors before predicting the effect in code

A flat prior spreads starting belief equally across every rate. The opposite mistake is giving a plausible rate a prior weight of zero.

Suppose a new test shows 1 leak in 10 lights, giving rate `0.10` a strong likelihood of `0.3874` (from `dbinom(1, 10, 0.10)`).

With even a tiny positive prior like `0.01`, the product stays alive (`0.01 * 0.3874 = 0.0039`), so more data can raise it. With a prior of `0`, the product is `0 * 0.3874 = 0`, and no amount of future data can ever revive that candidate.

One sharp rule follows from multiplication: never assign a prior of `0` to a rate that could actually be true.

=== step === quiz
## Predict the Posterior Value

Read the short R snippet below and predict what the final line prints without running it.

::predict {"correct":1, "gate":true, "code":"rates <- c(0.10, 0.20, 0.30)\nprior <- c(0, 0.50, 0.50)\nunnorm <- prior * dbinom(1, 10, rates)\nunnorm[1] / sum(unnorm)", "ok":"Right: prior[1] is 0, so multiplying by the likelihood keeps unnorm[1] at 0 no matter how high dbinom(1, 10, 0.10) is.", "no":"Look at prior[1] before worrying about the likelihood. What happens when you multiply any number by zero?"}
- 0
- 0.3874 (the likelihood at 0.10)
- 0.50 (splits with the remaining rates)
::hint Compute only the first element of `prior` times `dbinom(1, 10, rates)`.
::hint Zero times `0.3874` is still `0`, and dividing `0` by a positive sum stays `0`.

=== step === concept
## Same 20% Rate, Ten Times the Data

With only 10 lights tested (`2` leaks), the prior pulled hard enough to keep `0.10` almost tied with `0.20`. Now imagine you test **100 lights** and see **20 leaks**: the exact same 20% sample rate, with ten times the evidence.

Keep the exact same prior (`0.40, 0.30, 0.20, 0.10`) and compare `post_10` against `post_100`.

```r
# Compare 2 leaks in 10 lights with 20 leaks in 100 lights
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
lik_10 <- dbinom(2, size = 10, prob = rates)
lik_100 <- dbinom(20, size = 100, prob = rates)
post_10 <- (prior * lik_10) / sum(prior * lik_10)
post_100 <- (prior * lik_100) / sum(prior * lik_100)
data.frame(rate = rates, lik_100 = round(lik_100, 4),
           post_10 = round(post_10, 4), post_100 = round(post_100, 4))
#>   rate lik_100 post_10 post_100
#> 1  0.1  0.0012  0.3415   0.0147
#> 2  0.2  0.0993  0.3993   0.9375
#> 3  0.3  0.0076  0.2058   0.0477
#> 4  0.4  0.0000  0.0533   0.0000
```

Look at the `lik_100` column to see why the shift is so dramatic. At `n = 100`, seeing 20 leaks is about 85 times more likely (using unrounded values) if the true rate is `0.20` (`0.0993`) than if it is `0.10` (`0.0012`).

As sample size grows, the likelihood sharpens around the observed rate and overwhelms the prior, piling `93.8%` of the posterior weight onto `0.20`.

=== step === quiz
## Check How Sample Size Shifts the Posterior

Suppose you keep the exact same prior and the exact same 20% sample leak rate, but increase the test from 10 lights (2 leaks) to 100 lights (20 leaks). Which statements are true?

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. More data makes the likelihood far sharper around 0.20, so the posterior concentrates near 20% and the prior carries much less sway.", "no":"Compare `post_10` and `post_100`: `0.20` jumps from `0.3993` to `0.9375`, while `0.10` falls from `0.3415` to `0.0147`. The update formula itself never changes."}
- The posterior puts much more probability near 20%.
- The prior has less influence on the final posterior.
- The posterior becomes wider because more lights can leak.
- Multiplying prior by likelihood is replaced by a different formula.
::hint Two of these statements are true; look back at `post_100` where `0.20` holds `0.9375` of the mass.
::hint Ask whether adding more observations makes you more certain or less certain about the leak rate.

=== step === concept
## One Batch at a Time Gives the Same Answer

Real workshops test batches as they arrive. Suppose next week you dunk 10 more lights from the same supplier and see **1 leak** (so across both weeks you have tested 20 lights with 3 leaks total).

You do not have to throw away last week's work. In Bayesian updating, **yesterday's posterior becomes today's prior**: multiply `post_1` (after last week's 2 leaks in 10 lights) by the new batch's likelihood `dbinom(1, 10, rates)` and normalize again.

```r
# Update one batch at a time and compare to updating all 20 lights at once
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
post_1 <- (prior * dbinom(2, 10, rates)) / sum(prior * dbinom(2, 10, rates))
post_2 <- (post_1 * dbinom(1, 10, rates)) / sum(post_1 * dbinom(1, 10, rates))
post_all <- (prior * dbinom(3, 20, rates)) / sum(prior * dbinom(3, 20, rates))
round(post_2, 4)
max(abs(post_2 - post_all))
#> [1] 0.4964 0.4021 0.0935 0.0081
#> [1] 5.551115e-17
```

That cleaner second batch (1 leak in 10) moves `0.10` back into first place at `0.4964`, ahead of `0.20` at `0.4021`, while `0.30` drops to `0.0935` and `0.40` to `0.0081`.

The maximum difference between updating sequentially and updating all 20 lights at once is `5.55e-17` (pure computer rounding noise, essentially zero).

=== step === concept
## A Constant Multiplier Cancels When You Normalize

Why did updating after Week 1 and Week 2 give the exact same posterior as pooling all 20 lights at once? Compare the multiplied two-batch likelihood against the combined 20-light likelihood across all four rates:

```r
# Divide the two-batch likelihood product by the pooled 20-light likelihood
rates <- c(0.10, 0.20, 0.30, 0.40)
lik_1 <- dbinom(2, 10, rates)
lik_2 <- dbinom(1, 10, rates)
lik_pooled <- dbinom(3, 20, rates)
ratio <- (lik_1 * lik_2) / lik_pooled
round(ratio, 4)
#> [1] 0.3947 0.3947 0.3947 0.3947
```

Every single candidate rate prints the exact same ratio (`0.3947`), so `lik_1 * lik_2` is approximately `0.3947 * lik_pooled` at every rate:

- Week 1's posterior already divided by its unnormalized sum (`0.2269`, called a **normalizing constant**): `post_1 = (prior * lik_1) / 0.2269`.
- Multiplying by `lik_2` gives `post_1 * lik_2 = (prior * lik_1 * lik_2) / 0.2269`.
- Replacing `lik_1 * lik_2` with approximately `0.3947 * lik_pooled` leaves `(0.3947 / 0.2269) * (prior * lik_pooled)`.

Because every candidate rate shares that same constant multiplier, dividing by `sum()` cancels it completely, just like a flat prior's `0.25`.

=== step === tryit
## Try It: Update Four Candidate Rates

A second supplier sends a batch of 10 lights and only **1 light leaks** (`k = 1`, `n = 10`). Starting from the same `rates` and `prior`, fill in the two blanks using `dbinom()` and `sum()` so `post` holds the normalized posterior.

You can either multiply `prior` by `lik` directly inside the `post` line, or add an `unnorm` line first and divide by `sum(unnorm)`.

```r
# Compute the posterior after 1 leak in 10 lights on four candidate rates
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
lik <- ____
post <- ____
round(post, 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rates[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*0?\\.10?[ \\t]*,[ \\t]*0?\\.20?[ \\t]*,[ \\t]*0?\\.30?[ \\t]*,[ \\t]*0?\\.40?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prior[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*0?\\.40?[ \\t]*,[ \\t]*0?\\.30?[ \\t]*,[ \\t]*0?\\.20?[ \\t]*,[ \\t]*0?\\.10?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lik[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?dbinom[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?10L?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?rates|x[ \\t]*=[ \\t]*1L?[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*10L?|size[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*1L?[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*rates|size[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*1L?|prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*1L?[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*10L?|prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*1L?|1L?[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*size[ \\t]*=[ \\t]*10L?|size[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?rates|prob[ \\t]*=[ \\t]*rates[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*10L?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*unnorm[ \\t]*(?:<-|=)[ \\t]*(?:(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)|[(][ \\t]*(?:(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)[ \\t]*(?:(?:unnorm|[(][ \\t]*unnorm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:unnorm|[(][ \\t]*unnorm[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:(?:unnorm|[(][ \\t]*unnorm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:unnorm|[(][ \\t]*unnorm[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)|[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)]|[(][ \\t]*(?:(?:(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)|[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rates[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rates[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prior[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prior[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lik[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lik[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*unnorm[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*unnorm[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*unnorm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blik\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lik[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blik\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lik[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bunnorm\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*unnorm[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Nice work! With 1 leak in 10 lights reinforcing a prior that already favored 0.10, the posterior probability at 0.10 jumps to 0.5876.", "no":"Check both blanks: `lik` needs `dbinom(1, size = 10, prob = rates)` and `post` must multiply `prior` by `lik` and divide by the sum of those products (not `sum(lik)`)."}
::hint For `lik`, pass `1` leak, `size = 10`, and `prob = rates` into `dbinom()`.
::hint To normalize, compute `unnorm <- prior * lik` followed by `post <- unnorm / sum(unnorm)` (or write `post <- (prior * lik) / sum(prior * lik)` directly).
::solution
```r
# Compute the posterior after 1 leak in 10 lights on four candidate rates
rates <- c(0.10, 0.20, 0.30, 0.40)
prior <- c(0.40, 0.30, 0.20, 0.10)
lik <- dbinom(1, size = 10, prob = rates)
unnorm <- prior * lik
post <- unnorm / sum(unnorm)
round(post, 4)
#> [1] 0.5876 0.3053 0.0918 0.0153
```

=== step === concept
## From Four Rates to a Fine Grid

In the real workshop, a seal's leak rate is not forced to land on `0.10`, `0.20`, `0.30`, or `0.40`. It could just as easily be `0.14`, `0.17`, or `0.23`.

To cover the entire range from `0` to `1`, replace the 4-element vector with a dense sequence of **101 candidate rates** spaced by `0.01`: `seq(0, 1, by = 0.01)`. Running the exact same multiply-and-normalize recipe on a finely spaced vector of candidates is called **grid approximation**.

Start with a flat prior `rep(1, length(grid))` (repeating `1` for every grid point), still for 2 leaks in 10 lights. Using `1`s instead of `1/101` gives the exact same posterior after dividing by `sum()`, because that common factor cancels out.

```r
# Build a 101-point grid with a flat prior and update for 2 leaks in 10 lights
grid <- seq(0, 1, by = 0.01)
prior <- rep(1, length(grid))
lik <- dbinom(2, size = 10, prob = grid)
post <- (prior * lik) / sum(prior * lik)
c(points = length(grid), total = sum(post))
# preview rates 0.0, 0.1, 0.2, 0.3, 0.4
idx <- c(1, 11, 21, 31, 41)
data.frame(rate = grid[idx], post = round(post[idx], 4))
#> points  total
#>    101      1
#>   rate   post
#> 1  0.0 0.0000
#> 2  0.1 0.0213
#> 3  0.2 0.0332
#> 4  0.3 0.0257
#> 5  0.4 0.0133
```

Each single probability looks small (around `0.0332` at `0.20`) only because 100% probability is now shared across 101 fine steps instead of 4 coarse ones. Notice `post` is `0` at `0.0`: since you saw 2 leaks, a zero-leak rate is mathematically impossible.

=== step === widget
## Explore the Posterior Shape

Before jumping straight to summary numbers, look at the shape of that flat-prior posterior after **2 leaks in 10 lights**. To keep every bar easy to read, this chart uses a coarser 11-point grid (`0`, `0.1`, ..., `1.0`), where each bar is rounded to three decimal places so the heights add to `1.000`.

Toggle between **bar** (discrete probability at each grid point) and **line** (a connected curve pointing toward the smoother 101-point grid), and press **Run** to render the chart in R.

::widget chart-plotter {"data":[{"x":0,"y":0},{"x":0.1,"y":0.214},{"x":0.2,"y":0.333},{"x":0.3,"y":0.258},{"x":0.4,"y":0.133},{"x":0.5,"y":0.048},{"x":0.6,"y":0.012},{"x":0.7,"y":0.002},{"x":0.8,"y":0},{"x":0.9,"y":0},{"x":1,"y":0}], "geoms":["bar","line"], "x":"rate", "y":"posterior"}

Notice the right skew: the curve peaks at `0.20`, drops off sharply on the left (it cannot go below `0`), and stretches out in a longer tail toward `0.50` and `0.60`.

=== step === quiz
## Read the Right-Skewed Posterior

Think about the shape you just plotted for **2 leaks in 10 lights** under a flat prior. Which statement matches this posterior?

::quiz {"correct":1, "gate":true, "ok":"Right! Two observed leaks rule out a true leak rate of 0, while the long right tail leaves higher rates plausible on just 10 lights.", "no":"Look at the left and right ends of the chart: after seeing 2 leaks, can the true leak rate be 0? And which side stretches out farther?"}
- It is 0 at a rate of 0 and stretches farther to the right than to the left.
- It peaks at 0.20 and drops off equally fast on both sides.
- Every rate keeps a probability near 0.20 because grid spacing does not affect bar heights.
::hint You observed 2 leaks, so ask what `dbinom(2, size = 10, prob = 0)` equals.
::hint Compare how many bars have noticeable height below `0.20` versus above `0.20`.

=== step === concept
## Point Estimates: Mode and Posterior Mean

A 101-point vector is great for plotting, yet your workshop manager often asks for one single leak rate. Suppose only two rates were possible: `0.10` with weight `0.75` and `0.30` with weight `0.25`.

An unweighted average ignores those weights and gives `0.20`. Weighting each rate by its probability gives `0.10 * 0.75 + 0.30 * 0.25 = 0.15`, pulling the summary toward the heavier candidate.

That idea gives two common single-number summaries on a grid:

- **Posterior mode**: the single rate with the tallest bar, found with `grid[which.max(post)]` (`which.max()` returns the position of the largest probability).
- **Posterior mean**: the probability-weighted average rate, computed with `sum(grid * post)`.

Run both on the 101-point flat-prior posterior for 2 leaks in 10 lights.

```r
# Compute the posterior mode and mean for 2 leaks in 10 lights
grid <- seq(0, 1, by = 0.01)
prior <- rep(1, length(grid))
lik <- dbinom(2, size = 10, prob = grid)
post <- (prior * lik) / sum(prior * lik)
post_mode <- grid[which.max(post)]
post_mean <- sum(grid * post)
c(mode = post_mode, mean = round(post_mean, 4))
#> mode mean
#> 0.20 0.25
```

The **mode** sits at the `0.20` peak, while the long right tail pulls the **mean** upward to `0.25`, reminding you that rates above 20% remain plausible on just 10 lights.

=== step === concept
## Direct Probability Statements

A single point estimate hides risk. Your workshop sets a **25% danger threshold**: above 25% leaks, a bike-light batch is too risky to ship. A grid posterior lets you measure that risk directly by adding the probabilities above `0.25`.

Write this as `P(rate > 0.25 | data)`, where the vertical bar `|` means "given the data."

In base R, `post[grid > 0.25]` uses **logical subsetting** to keep only the entries where `grid > 0.25` is `TRUE`. Because a flat prior's constant weight cancels when normalizing, `post <- lik / sum(lik)` gives the exact same posterior for 2 leaks in 10 lights.

```r
# Compute P(rate > 0.25 | data) (flat prior: constant weight cancels)
grid <- seq(0, 1, by = 0.01)
lik <- dbinom(2, size = 10, prob = grid)
post <- lik / sum(lik)
over_25 <- sum(post[grid > 0.25])
c(over_25 = round(over_25, 4))
#> over_25
#>  0.4398
```

`over_25` is `0.4398`: a `44.0%` probability the true leak rate exceeds the 25% danger threshold. Nearly half the belief sits in the unsafe zone, so 10 lights are far too few to clear this supplier.

=== step === concept
## What a 95% Credible Interval Means

::prose-only this step builds running-total intuition for a 95% credible interval before coding it with cumsum() and which()

Beyond checking one threshold, you often want a plausible range of rates. Track a running total of posterior weights from left to right with `cumsum()`. For four weights `0.10, 0.30, 0.45, 0.15`, the running total reads `0.10, 0.40, 0.85, 1.00`.

To leave `95%` of posterior belief in the middle, split the remaining `5%` evenly into `2.5%` per tail: `0.025` on the left and `1 - 0.025 = 0.975` on the right. The range between those two cutoffs is a **95% credible interval**.

=== step === quiz
## Check the Tail Cutoffs

To trim 2.5% from each end of a posterior distribution and leave a **95% credible interval** in the middle, which two running-total (`cumsum()`) cutoffs do you locate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Spot on. Stopping at 0.025 trims 2.5% on the left, and stopping at 0.975 trims 2.5% on the right, leaving 95% in the middle.", "no":"Split the remaining 5% evenly between the left tail (2.5% = 0.025) and the right tail (2.5% above 0.975)."}
- `0.05` and `0.95`
- `0.025` and `0.975`
- `0.00` and `0.95`
::hint Outside a 95% middle range sits 5% total probability, split equally across two tails.

=== step === concept
## Why Discrete Grid Steps Keep at Least 95%

On a discrete `0.01` grid, the running total rarely lands on `0.025` or `0.975` on the nose. We pick the first rate where the total reaches `0.025` as `lo`, and the first rate where it reaches `0.975` as `hi`, keeping both endpoint rates inside `[lo, hi]`:

- **Left edge** (`lo`): If the running total jumps from `0.019` to `0.031`, keeping the `lo` rate where it crosses `0.025` leaves only `0.019` (strictly under `2.5%`) below `lo`.
- **Right edge** (`hi`): If the running total jumps from `0.970` to `0.982`, keeping the `hi` rate where it crosses `0.975` leaves only `1 - 0.982 = 0.018` (under `2.5%` here, and always at most `2.5%`) above `hi`.

Because both trimmed tails stay at or under `2.5%`, the middle `[lo, hi]` holds at least `95%` of posterior belief.

=== step === concept
## Find the 95% Credible Interval in R

Store the running cumulative probability in `cdf <- cumsum(post)` (`cdf` stands for cumulative distribution function). Then `which(cdf >= 0.025)` lists every position reaching `0.025`, and `[1]` picks the first one to locate `lo` (and `0.975` locates `hi`).

On the last line, `post[grid >= lo & grid <= hi]` extends logical subsetting with `&` ("and") to verify the exact probability mass inside `[lo, hi]`.

```r
# Compute the 95% credible interval (flat prior: constant weight cancels)
grid <- seq(0, 1, by = 0.01)
lik <- dbinom(2, size = 10, prob = grid)
post <- lik / sum(lik)
cdf <- cumsum(post)
lo <- grid[which(cdf >= 0.025)[1]]
hi <- grid[which(cdf >= 0.975)[1]]
c(ci_lo = lo, ci_hi = hi, ci_mass = round(sum(post[grid >= lo & grid <= hi]), 4))
#>   ci_lo   ci_hi ci_mass
#>  0.0600  0.5200  0.9581
```

Given 2 leaks in 10 lights and a flat prior, there is a `95.8%` (`0.9581`) posterior probability the true leak rate lies between `0.06` and `0.52`. It sits slightly above `0.9500` because discrete `0.01` steps cannot hit `95%` on the nose.

=== step === quiz
## Match the Summary Terms

Complete the two blanks describing how we read a grid-approximated posterior in base R.

::fill-blank {"gate":true, "prompt":"The single rate with the tallest posterior bar is the ___, while adding probabilities from left to right with ___ lets you slice off a 95% credible interval.", "blanks":["mode","cumsum"], "bank":["mode","mean","cumsum","dbinom"], "ok":"Spot on! The mode picks the single highest peak with which.max(), and cumsum() tracks the running total so you can locate the 0.025 and 0.975 cutoffs.", "no":"Think about what each helper does: one names the peak of the curve (not the weighted average), and the other computes a running total across the grid."}
::hint The taller right tail pulls the weighted average above the peak; pick the name for the peak itself.
::hint `dbinom()` computes the likelihood; pick the function that builds a running cumulative sum.

=== step === concept
## Build a Tent Prior on the Grid

Now bring your workshop history onto the 101-point grid with a **tent prior** peaking at your usual `0.10` leak rate. Before dividing by the sum to normalize, picture four raw rate-to-weight pairs across both sides of the peak: `0.00 -> 0.6`, `0.10 -> 1.0`, `0.20 -> 0.6`, and `0.35` or higher `-> 0.05`.

Three short pieces build those weights in base R:

- `abs(grid - 0.10)` measures each rate's distance from `0.10`.
- `1 - abs(grid - 0.10) / 0.25` drops the weight from `1` (at `0.10`) down to `0` at distance `0.25` (rate `0.35`). At distance `0.10` (both `0.00` and `0.20`), it gives `1 - 0.10 / 0.25 = 0.60`.
- `pmax(0.05, ...)` floors every entry at `0.05` element by element (unlike `max()`, which collapses a vector to one number), so no rate is ever ruled out with zero weight.

```r
# Preview raw tent-prior weights at four key rates before normalizing
grid <- seq(0, 1, by = 0.01)
raw_tent <- pmax(0.05, 1 - abs(grid - 0.10) / 0.25)
idx <- c(1, 11, 21, 36) # rates 0.00, 0.10, 0.20, 0.35
data.frame(rate = grid[idx], raw_weight = round(raw_tent[idx], 2))
#>   rate raw_weight
#> 1 0.00       0.60
#> 2 0.10       1.00
#> 3 0.20       0.60
#> 4 0.35       0.05
```

Every rate matches our four target weights (`0.60`, `1.00`, `0.60`, `0.05`), and dividing `raw_tent` by `sum(raw_tent)` rescales all 101 weights so they add up to `1`.

=== step === concept
## Watch Sample Size Win Under the Tent Prior

Now update that normalized tent prior with **2 leaks in 10 lights** versus **20 leaks in 100 lights**. In the chart below, compare three curves: the dashed tent prior peaking at `0.10`, the wide amber posterior after `10` lights, and the narrow green posterior after `100` lights.

<img src="www/lesson-diagrams/The-Bayesian-Update/sample-size-shift.svg" alt="Overlay showing the dashed tent prior peaking at 0.10, the wide amber posterior after 2 leaks in 10 lights, and the narrow green posterior after 20 leaks in 100 lights" class="lesson-diagram">

With `10` lights, the wide amber curve stays pulled left toward the `0.10` prior peak; with `100` lights, the narrow green curve shifts right to `0.20` and towers over the prior.

=== step === concept
## Check the Tent-Prior Means in R

Verify that visual shift in R by normalizing `tent` and updating it with both sample sizes (`2` of `10` and `20` of `100` lights).

```r
# Normalize the tent prior and update at 2 of 10 vs 20 of 100 lights
grid <- seq(0, 1, by = 0.01)
tent <- pmax(0.05, 1 - abs(grid - 0.10) / 0.25)
tent <- tent / sum(tent)
p10 <- (tent * dbinom(2, 10, grid)) / sum(tent * dbinom(2, 10, grid))
p100 <- (tent * dbinom(20, 100, grid)) / sum(tent * dbinom(20, 100, grid))
c(tent_mean_10 = round(sum(grid * p10), 4),
  tent_mean_100 = round(sum(grid * p100), 4))
#>  tent_mean_10 tent_mean_100
#>        0.1716        0.1949
```

With only 10 lights tested (`2` leaks), the tent prior pulls the posterior mean down to `0.1716`, below the `0.20` sample rate. With 100 lights tested (`20` leaks), the sharper likelihood pulls the posterior mean back up to `0.1949`, close to `0.20`.

=== step === quiz
## Check Why the Tent Prior Keeps a Floor

Why did we wrap the tent formula in `pmax(0.05, ...)` instead of letting weights at or above `0.35` drop to `0` (or below)?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Giving any rate a prior weight of 0 multiplies every future likelihood by 0, locking that rate out no matter how many leaks you observe later.", "no":"Think back to multiplying prior by likelihood: what happens if a candidate rate starts with prior weight 0?"}
- A prior weight of `0` permanently rules out those rates even if future data points straight at them.
- `pmax(0.05, ...)` automatically rescales all 101 weights so they sum to `1`.
- `dbinom()` returns an error if any prior weight equals `0`.
::hint Remember the zero-prior check earlier: `0 * likelihood` is always `0`.

=== step === concept
## Tent vs Flat: Prior Pull Shrinks as Data Grows

Compare that tent prior side by side with a flat prior at **2 leaks in 10 lights** and **20 leaks in 100 lights** to see how much the choice of prior changes the posterior mean.

```r
# Compare tent vs flat posterior means at 2 of 10 and 20 of 100 lights
grid <- seq(0, 1, by = 0.01)
tent <- pmax(0.05, 1 - abs(grid - 0.10) / 0.25)
tent <- tent / sum(tent)
p10 <- (tent * dbinom(2, 10, grid)) / sum(tent * dbinom(2, 10, grid))
p100 <- (tent * dbinom(20, 100, grid)) / sum(tent * dbinom(20, 100, grid))
f10 <- dbinom(2, 10, grid) / sum(dbinom(2, 10, grid))
f100 <- dbinom(20, 100, grid) / sum(dbinom(20, 100, grid))
round(c(flat_10 = sum(grid * f10), tent_10 = sum(grid * p10),
        flat_100 = sum(grid * f100), tent_100 = sum(grid * p100)), 4)
#>  flat_10  tent_10 flat_100 tent_100
#>   0.2500   0.1716   0.2059   0.1949
```

At `n = 10`, switching priors moves the posterior mean by nearly 8 percentage points (`0.2500` flat vs `0.1716` tent). At `n = 100`, both priors land within about 1 percentage point (`0.2059` vs `0.1949`).

=== step === concept
## How Risk and Intervals Tighten With More Data

Under that same tent prior, check how `P(rate > 0.25 | data)` and the 95% credible interval respond as the test grows from **2 leaks in 10 lights** to **20 leaks in 100 lights**.

```r
# Tent-prior threshold risk and 95% credible intervals at n = 10 vs n = 100
grid <- seq(0, 1, by = 0.01)
tent <- pmax(0.05, 1 - abs(grid - 0.10) / 0.25)
tent <- tent / sum(tent)
p10 <- (tent * dbinom(2, 10, grid)) / sum(tent * dbinom(2, 10, grid))
p100 <- (tent * dbinom(20, 100, grid)) / sum(tent * dbinom(20, 100, grid))
cdf10 <- cumsum(p10)
cdf100 <- cumsum(p100)
round(c(over25_10 = sum(p10[grid > 0.25]), over25_100 = sum(p100[grid > 0.25])), 4)
c(ci10_lo = grid[which(cdf10 >= 0.025)[1]], ci10_hi = grid[which(cdf10 >= 0.975)[1]],
  ci100_lo = grid[which(cdf100 >= 0.025)[1]], ci100_hi = grid[which(cdf100 >= 0.975)[1]])
#>  over25_10 over25_100
#>     0.1303     0.0569
#>  ci10_lo  ci10_hi ci100_lo ci100_hi
#>     0.05     0.34     0.13     0.27
```

Even though the tent-prior mean rose slightly (`0.1716` to `0.1949`), the narrower curve leaves far less tail above `0.25`: the chance of exceeding the 25% danger threshold drops from `0.1303` (`13.0%`) down to `0.0569` (`5.7%`), and the 95% credible interval tightens from `[0.05, 0.34]` down to `[0.13, 0.27]`.

=== step === quiz
## Estimate the Posterior Mean

Before coding summaries on a fine grid yourself, warm up with a quick two-rate posterior mean.

Suppose a small posterior leaves only two candidate leak rates: `0.10` with posterior probability `0.20`, and `0.20` with posterior probability `0.80`.

::slider-guess {"gate":true, "min":0.05, "max":0.25, "step":0.01, "start":0.12, "answer":0.18, "tol":0.005, "label":"Slide to the posterior mean", "unit":"", "ok":"Exact! 0.10 times 0.20 is 0.02, and 0.20 times 0.80 is 0.16, so the probability-weighted average is 0.18.", "no":"Multiply each rate by its posterior probability and add the two products: 0.10 times 0.20, plus 0.20 times 0.80."}
::hint Because 80% of the weight sits on `0.20`, the mean will sit much closer to `0.20` than to `0.10`.
::hint Add `0.02` and `0.16`.

=== step === tryit
## Try It: Summarize a Fine-Grid Posterior

A third trial batch produces **3 leaks out of 12 lights** (`k = 3`, `n = 12`). The starter code already computes the 101-point flat-prior posterior `post`.

Fill in the two blanks to compute the posterior mean (the probability-weighted average using `sum()`) and the direct probability that the true leak rate is strictly above `0.30` (using logical subsetting on `post` and `sum()`).

```r
# Summarize the flat-prior posterior after 3 leaks in 12 lights
grid <- seq(0, 1, by = 0.01)
prior <- rep(1, length(grid))
lik <- dbinom(3, size = 12, prob = grid)
post <- (prior * lik) / sum(prior * lik)

post_mean <- ____
prob_over_30 <- ____
c(mean = round(post_mean, 4), over_30 = round(prob_over_30, 4))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grid[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?0(?:\\.0+)?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?1(?:\\.0+)?[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?0?\\.01[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prior[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?rep[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?1(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:times[ \\t]*=[ \\t]*)?(?:(?:base::)?length[ \\t]*[(][ \\t]*grid[ \\t]*[)]|101L?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lik[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?dbinom[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?3L?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?12L?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?grid[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)|[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:prior[ \\t]*\\*[ \\t]*lik|lik[ \\t]*\\*[ \\t]*prior)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:grid[ \\t]*\\*[ \\t]*post|post[ \\t]*\\*[ \\t]*grid)[ \\t]*[)](?:[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*post[ \\t]*[)])?|(?:stats::)?weighted\\.mean[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?grid[ \\t]*,[ \\t]*(?:w[ \\t]*=[ \\t]*)?post|w[ \\t]*=[ \\t]*post[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*grid)[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:grid[ \\t]*\\*[ \\t]*post|post[ \\t]*\\*[ \\t]*grid)[ \\t]*[)](?:[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*post[ \\t]*[)])?|(?:stats::)?weighted\\.mean[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?grid[ \\t]*,[ \\t]*(?:w[ \\t]*=[ \\t]*)?post|w[ \\t]*=[ \\t]*post[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*grid)[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_over_30[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:post[ \\t]*\\x5B[ \\t]*(?:(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)|(?:base::)?which[ \\t]*[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)])[ \\t]*\\x5D|post[ \\t]*\\*[ \\t]*[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)]|[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)][ \\t]*\\*[ \\t]*post)[ \\t]*[)](?:[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*post[ \\t]*[)])?|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:post[ \\t]*\\x5B[ \\t]*(?:(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)|(?:base::)?which[ \\t]*[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)])[ \\t]*\\x5D|post[ \\t]*\\*[ \\t]*[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)]|[(][ \\t]*(?:grid[ \\t]*>[ \\t]*(?:0?\\.30?)|(?:0?\\.30?)[ \\t]*<[ \\t]*grid)[ \\t]*[)][ \\t]*\\*[ \\t]*post)[ \\t]*[)](?:[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*post[ \\t]*[)])?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grid[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*grid[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prior[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prior[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lik[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lik[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post_mean[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_over_30[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prob_over_30[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpost\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_over_30[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpost\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Well done! Under a flat prior, 3 leaks in 12 lights gives a posterior mean of 0.2857 and a 40.5% probability that the true leak rate exceeds 0.30.", "no":"Check both formulas: `post_mean` weights every `grid` value by `post` and sums them, while `prob_over_30` sums only the entries of `post` where `grid > 0.30`."}
::hint Remember `mean(grid)` ignores the posterior weights; multiply `grid` by `post` before calling `sum()`.
::hint Use strict inequality `>` to subset `post` where `grid` is above `0.30`, then add those entries with `sum()`.
::solution
```r
# Summarize the flat-prior posterior after 3 leaks in 12 lights
grid <- seq(0, 1, by = 0.01)
prior <- rep(1, length(grid))
lik <- dbinom(3, size = 12, prob = grid)
post <- (prior * lik) / sum(prior * lik)

post_mean <- sum(grid * post)
prob_over_30 <- sum(post[grid > 0.30])
c(mean = round(post_mean, 4), over_30 = round(prob_over_30, 4))
#>    mean over_30
#>  0.2857  0.4051
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Johnson, A. A., Ott, M. Q., and Dogucu, M. (2022). [Bayes Rules! An Introduction to Applied Bayesian Modeling](https://www.bayesrulesbook.com/). Chapters 1 to 2 introduce prior, likelihood, and posterior updating with binomial data.
- McElreath, R. (2020). [Statistical Rethinking](https://xcelab.net/rm/). Chapter 2 develops grid approximation and the mechanics of Bayesian updating in R.
- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., and Rubin, D. B. (2013). [Bayesian Data Analysis (3rd ed.)](https://stat.columbia.edu/~gelman/book/). Chapter 1 covers foundational probability and posterior inference.
- R Core Team. [R Documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html). Official reference for `dbinom()`.

=== step === complete
## What You Can Now Do

You can explain what the prior, likelihood, and posterior each measure, predict how adding more data sharpens the posterior and reduces the pull of the prior, and update beliefs sequentially one batch at a time.

In base R, you can compute a grid-approximated posterior (`prior * dbinom(...)`, normalized by `sum()`), pull out the posterior mode, mean, and 95% credible interval with `which.max()` and `cumsum()`, and answer direct probability questions like `P(rate > 0.30 | data)` (the probability the rate exceeds `0.30` given the data).
