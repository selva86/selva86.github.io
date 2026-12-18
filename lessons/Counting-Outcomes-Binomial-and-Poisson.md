---
title: "Probability and Estimation Lesson 3: Binomial and Poisson Distributions"
catalog_blurb: "Tell a fixed-count problem from an open-ended one, and compute either exactly."
description: "A binomial counts fixed trials, a Poisson counts open-ended events. Learn dbinom, dpois, their mean and variance, and when real counts break equidispersion."
keywords: "binomial distribution, Poisson distribution, dbinom, dpois, probability mass function, equidispersion, overdispersion, R"
post_type: "LESSON"
curriculum_id: "4.10.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "3"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Why-Averages-Go-Normal.html"
course_prev: "The-Four-Distributions-Inference-Runs-On.html"
---

=== step === cover
## Binomial and Poisson Distributions

Suppose you run Lindero, a small online store, and you track two counts every hour. At checkout, 20 customers reach the payment page, and some of them buy. In the support inbox, emails arrive through the day with no cap on how many can land in an hour.

Both are counts, yet they behave differently enough that using the wrong model gives the wrong probabilities.

A count distribution puts observed data next to a model: grey bars show how often each count actually occurred, and the line shows what a probability model predicts.

::widget count-dist {}

Checkout gives you a fixed number of chances to buy, 20 every hour. The inbox has no ceiling at all, so zero emails and fifty emails are both possible. A count out of a fixed number of trials is called a binomial. An open-ended count with no upper cap is called a Poisson.

Run the code below to put Lindero's two counters side by side.

```r
# A first look at Lindero's two counters: checkout and the support inbox
n <- 20; p <- 0.3; lambda <- 4
par(mfrow = c(1, 2))
barplot(dbinom(0:n, n, p), names.arg = 0:n, col = "steelblue",
        main = "Checkout: buyers per hour", xlab = "buyers out of 20", ylab = "probability")
barplot(dpois(0:12, lambda), names.arg = 0:12, col = "darkorange",
        main = "Inbox: emails per hour", xlab = "emails", ylab = "probability")
```

Look at the right edge of each chart. The checkout chart ends at 20 because checkout cannot produce more buyers than it had visitors. The inbox chart is drawn out to 12, but the possible email counts keep going past 12 because nothing caps how many messages can arrive. That boundary, a hard cap versus no cap at all, is why checkout and the inbox need different distributions.

=== step === concept
## A trial with a fixed count: the binomial setup

Start with checkout, where the number of chances to buy is fixed ahead of time.

Every hour, exactly 20 customers reach Lindero's checkout page. That total is set before the hour begins and does not change based on how many people buy. Each of those 20 visitors has only two possible results: buy or leave without buying. From past data, each visitor buys with probability 0.3, and one visitor's choice has no effect on the next visitor.

Those details give you all four conditions for a binomial distribution:

- A fixed number of trials, n. Here n = 20.
- Exactly two outcomes on each trial: buy, or do not buy.
- The same probability of success, p, on every trial. Here p = 0.3.
- Independent trials, so one customer's decision does not change the next customer's probability of buying.

When all four conditions hold, the count of successes, X, follows a binomial distribution. In shorthand, you write `X ~ Binomial(20, 0.3)`, listing the trial count first and the success probability second.

Plot the probability of every possible count of buyers to see the full distribution.

```r
# Plot every possible count of buyers out of 20 checkouts, each with its probability
n <- 20
p <- 0.3
buyers <- 0:n
prob_buyers <- dbinom(buyers, n, p)
barplot(prob_buyers, names.arg = buyers, col = "steelblue",
        xlab = "number of buyers out of 20", ylab = "probability",
        main = "Binomial(20, 0.3): buyers per hour at Lindero's checkout")
```

The bars peak around 6 buyers, taper off on both sides, and stop at 20, the most buyers that 20 visitors can produce.

=== step === concept
## dbinom(): the exact probability of one count

That chart displays 21 separate probabilities, one for each possible buyer count from 0 to 20.

In R, `dbinom(x, n, p)` computes any one of those probabilities directly: the chance of getting exactly x successes in n trials when each trial succeeds with probability p.

Ask R for the probability that exactly 6 of Lindero's 20 customers buy and highlight that bar on the chart.

```r
# Highlight the exactly-6-buyers bar on the same chart, and read its probability
n <- 20
p <- 0.3
buyers <- 0:n
prob_buyers <- dbinom(buyers, n, p)
bar_colors <- ifelse(buyers == 6, "firebrick", "steelblue")
barplot(prob_buyers, names.arg = buyers, col = bar_colors,
        xlab = "number of buyers out of 20", ylab = "probability")

p_exactly_6 <- round(dbinom(6, n, p), 4)
p_exactly_6
#> [1] 0.1916
```

So there is about a 19.2% chance that exactly 6 of the 20 customers buy in a given hour. Not the single most likely count, but close to it, which is why that bar sits right near the peak.

Because X can only take 21 values, 0 through 20, one of those 21 outcomes has to occur every hour.

Add all 21 probabilities to check that they sum to 1.

```r
# Add up every possible count's probability and confirm it totals 1
total_prob <- sum(dbinom(0:n, n, p))
total_prob
#> [1] 1
```

That gives you a useful check for any probability distribution: the probabilities of all possible outcomes have to add up to 1.

You can also see the 0.1916 figure build up empirically instead of from the formula.

Simulate 20 independent checkout visits many times, each with a 0.3 chance of buying, and watch how often 6 or more customers buy.

::widget luck-simulator {"trials": 20, "p": 0.3, "observed": 6, "unit": "buyers"}

After a few thousand runs, the share of hours with 6 or more buyers settles near 58.4%, matching the sum of `dbinom(6:20, n, p)` from 6 buyers up to 20.

=== step === concept
## The mean and variance of a binomial

On the checkout chart, the bars pile up around 6 buyers. You can check whether 6 is the exact long-run average or only close to it.

For a binomial distribution, the expected number of successes is the number of trials times the probability of success, n times p, because each trial contributes a probability p to the total.

Compute that average for Lindero's checkout.

```r
# Compute the expected number of buyers two ways
n <- 20
p <- 0.3
buyers <- 0:n
mean_formula <- n * p
mean_formula
#> [1] 6
```

The shortcut gives 6. You can also compute the same expected value the long way, by multiplying every possible count by its probability and summing the results, just as you would for any distribution.

```r
# Compute the same expected count by weighting every value by its own probability
mean_weighted <- sum(buyers * dbinom(buyers, n, p))
mean_weighted
#> [1] 6
```

Both methods give 6 because n times p is an exact shortcut for that probability-weighted sum.

The spread around that average has a short formula too. The variance multiplies the expected count, n times p, by the chance of not buying, (1 minus p).

```r
# Compute the variance of the number of buyers out of 20
variance <- n * p * (1 - p)
variance
#> [1] 4.2
```

Lindero's checkout averages 6 buyers an hour with a variance of 4.2. Those two formulas, `n * p` and `n * p * (1 - p)`, describe a binomial's centre and spread, and they produce two separate numbers.

=== step === quiz
## Quick check: binomial or not?

Test the four binomial conditions on four scenarios from Lindero. Which one is a genuine binomial setup?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Lindero's checkout, the way it runs every hour: 20 customers reach the checkout page, and each one independently buys with the same 0.3 probability, whatever the customers before them did. ::ok Right. All four conditions hold: n = 20 is fixed before the hour starts, every visit ends in buy or does not buy, each one carries the same 0.3 probability, and one customer's decision never changes another's. That is exactly Binomial(20, 0.3).
- Lindero's support inbox over a full day, where the number of emails that arrive has no upper limit, anywhere from zero to fifty or more. ::no
- Pulling 5 customer reviews without replacement from a folder of 20 reviews, 6 of which are five-star, and counting how many five-star reviews come out. ::no
- Asking the 8 people on Lindero's support team, sitting together in one meeting, whether they back a new response-time target, right after the team lead says which way they are leaning. ::no Each of the other three options breaks one of the four binomial conditions. The inbox count has no fixed n. Pulling reviews without replacement changes the probability of a five-star review after every draw because the remaining folder shrinks and its mix shifts, unlike checkout's constant 0.3. Asking a team right after the lead speaks breaks independence because one person's answer can sway the rest. Only Lindero's checkout keeps all four conditions at once: a fixed n, two outcomes per trial, one constant probability, and independent trials.

=== step === concept
## A count with no fixed ceiling: the Poisson setup

Now look at Lindero's support inbox.

Unlike checkout, there is no fixed n here. Nobody sets a cap on how many emails can arrive in an hour. Zero emails can land, and so can fifty; there is no built-in ceiling the way 20 checkout visitors capped the buyer count.

What Lindero does know from past logs is the average rate: 4 emails per hour. That single rate, called lambda, is the only parameter this distribution needs. When events have no fixed upper limit, occur at a steady average rate, and arrive independently of one another, their count follows a Poisson distribution, written `Y ~ Poisson(4)`. Here Y is the number of emails in an hour and lambda = 4 is the average hourly rate.

Plot the first batch of probabilities to see the shape of that distribution.

```r
# Plot every possible count of emails in an hour, each with its probability
lambda <- 4
emails <- 0:12
prob_emails <- dpois(emails, lambda)
barplot(prob_emails, names.arg = emails, col = "darkorange",
        xlab = "number of emails in an hour", ylab = "probability",
        main = "Poisson(4): emails per hour at Lindero's support inbox")
```

The bars peak around 4 emails, matching the average rate, and taper off to the right. Unlike the binomial chart that ended at 20, this distribution has no hard stop. The plot stops at 12 only because the bars past that point are too short to see, not because 13 emails is impossible.

=== step === concept
## dpois(): the exact probability of one count, with no ceiling

Just as `dbinom()` returns the probability of one exact binomial count, `dpois(x, lambda)` returns the probability of seeing exactly x events from a Poisson distribution with average rate lambda.

Compute the probability of getting exactly 4 emails, right at the hourly average.

```r
# Highlight the exactly-4 and exactly-0 bars, and read their probabilities
lambda <- 4
emails <- 0:12
prob_emails <- dpois(emails, lambda)
bar_colors <- ifelse(emails == 4, "firebrick", ifelse(emails == 0, "forestgreen", "darkorange"))
barplot(prob_emails, names.arg = emails, col = bar_colors,
        xlab = "number of emails in an hour", ylab = "probability")

p_exactly_4 <- round(dpois(4, lambda), 4)
p_exactly_4
#> [1] 0.1954
```

That comes to about 19.5%. Even though 4 is the average, the probability is spread across many possible counts, so hitting the average on the nose is still far from certain.

Now check the quiet end: an hour with zero emails.

```r
# Compute the chance of a totally quiet hour, zero emails
p_zero <- round(dpois(0, lambda), 4)
p_zero
#> [1] 0.0183
```

That probability is about 1.8%, rare enough to happen roughly once every 55 hours.

Notice how `dpois()` differs from `dbinom()` at large counts. For `dbinom(x, 20, 0.3)`, asking about x = 21 returns zero because there is no 21st customer to buy. By contrast, `dpois()` has no upper wall: `dpois(50, 4)` and `dpois(100, 4)` both return a tiny positive probability. A Poisson count can take 0, 1, 2, 3, and every whole number upward, with the probabilities shrinking toward 0 as the count grows.

=== step === concept
## The mean and variance of a Poisson

For a binomial, you needed two separate formulas: `n * p` for the centre and `n * p * (1 - p)` for the spread. A Poisson needs only one number.

Its mean is lambda. For Lindero's inbox, that is 4 emails an hour, because lambda already is the average rate.

Its variance is also lambda, so the same number, 4, sets both the centre and the spread.

Verify both values the way you checked the binomial mean, by weighting counts by their probabilities and summing.

```r
# Compute the Poisson's mean and variance by weighting every count by its probability
lambda <- 4
mean_pois <- sum(0:30 * dpois(0:30, lambda))
mean_pois
#> [1] 4

var_pois <- sum((0:30 - lambda)^2 * dpois(0:30, lambda))
var_pois
#> [1] 4
```

Both sums come out to 4. Having the variance equal the mean is called equidispersion (literally, equal dispersion). That rule holds for every Poisson distribution, which means comparing a dataset's variance to its mean gives you a direct check on whether a Poisson model fits.

=== step === concept
## Why the Poisson is the binomial's large-n, small-p limit

A binomial needs a fixed n and a Poisson does not, so how are the two connected?

Slice Lindero's hour, which averages 4 emails, into 3600 one-second slots. In any single second, at most one email plausibly arrives, so treat each second as a trial with two outcomes: an email arrives, or none does.

Now you have a fixed n of 3600 trials. With 4 emails arriving per hour on average across 3600 seconds, the probability of an email in any single second is tiny: `p = 4 / 3600`.

That turns the same inbox into a binomial distribution, Binomial(3600, 4/3600).

Compare its probabilities to Poisson(4), count by count.

```r
# Compare the fine-grained binomial to the Poisson across k = 0 to 8
lambda <- 4
n_big <- 3600
p_small <- lambda / n_big
k <- 0:8
binom_probs <- dbinom(k, n_big, p_small)
pois_probs <- dpois(k, lambda)

plot(k, pois_probs, type = "b", pch = 16, col = "darkorange", lwd = 2,
     xlab = "k", ylab = "probability", main = "Binomial(3600, 4/3600) vs Poisson(4)")
lines(k, binom_probs, type = "b", pch = 1, col = "steelblue", lwd = 2, lty = 2)
legend("topright", legend = c("Poisson(4)", "Binomial(3600, 4/3600)"),
       col = c("darkorange", "steelblue"), pch = c(16, 1), lty = c(1, 2))

comparison <- data.frame(
  k = k,
  binomial = round(binom_probs, 5),
  poisson  = round(pois_probs, 5)
)
print(comparison, row.names = FALSE)
#>  k binomial poisson
#>  0  0.01827 0.01832
#>  1  0.07318 0.07326
#>  2  0.14648 0.14653
#>  3  0.19542 0.19537
#>  4  0.19548 0.19537
#>  5  0.15638 0.15629
#>  6  0.10422 0.10420
#>  7  0.05952 0.05954
#>  8  0.02974 0.02977
```

Look at the k = 4 row: 0.19548 for the fine-grained binomial versus 0.19537 for the Poisson, a difference of about 0.0001. Every row from 0 to 8 matches within roughly 0.0002, and the two curves on the plot nearly overlap.

The algebra behind the variance shows why this happens for any fine split, whether you choose 3600 seconds or even smaller slices. As n grows and p shrinks while keeping their product `n * p` fixed at lambda, the factor (1 - p) in the binomial variance `n * p * (1 - p)` approaches 1. Once p is tiny, `n * p * (1 - p)` is virtually indistinguishable from the mean `n * p`, which reproduces the Poisson's equidispersion from the previous step.

In short, a Poisson is what a binomial becomes when n grows huge and p shrinks so small that individual trials fade into the background, leaving only the average rate.

=== step === widget
## When variance stops matching the mean: overdispersion

Equidispersion, variance equal to mean, holds cleanly for a theoretical Poisson. Real count data often breaks it.

Here are 24 real hourly counts logged from Lindero's support inbox.

```r
# Check whether Lindero's real hourly counts still look Poisson
lindero_hours <- c(2,3,4,3,5,4,3,9,10,8,6,4,3,2,3,4,5,9,10,8,4,3,2,3)
sample_mean <- mean(lindero_hours)
sample_mean
#> [1] 4.875

sample_var <- var(lindero_hours)
sample_var
#> [1] 6.983696
```

The mean, 4.875 emails an hour, sits reasonably close to the lambda = 4 rate used earlier. The variance, 6.98, does not match the mean at all. For counts drawn from a true Poisson, you would expect the variance to sit close to the mean of 4.875, matching the equidispersion rule from two steps back.

Compute the ratio of variance to mean to measure the gap.

```r
# Express the variance as a multiple of the mean
dispersion_ratio <- round(sample_var / sample_mean, 2)
dispersion_ratio
#> [1] 1.43
```

The variance runs 1.43 times the mean. When a dataset's variance exceeds its mean like this, it is called overdispersion: more spread than a Poisson model allows. Lindero's actual hourly counts vary more than a steady lambda = 4 process would predict, likely because quiet mornings alternate with bursts of complaints instead of emails arriving at one constant rate all day.

Equidispersion is therefore a diagnostic check: before trusting a Poisson model on real counts, compare the sample variance to the sample mean.

Try the same check on a different, simulated support inbox.

::widget count-dist {}

On the Poisson tab, the orange line shows what a Poisson model expects at each count, and the grey bars show what this simulated inbox produced. The bars rise higher at zero and stretch further into the right tail than the orange line predicts, another example of overdispersion where real counts spread wider than a Poisson allows, just like Lindero's 24 hours.

=== step === quiz
## Practice: pick the distribution, then its variance

One more scenario to test everything so far at once.

Lindero opens a 30-minute daily live-chat window. Each day, roughly 40 chats come through that window, and Lindero logs how many get escalated to a manager, each escalating independently with probability 0.05. Which distribution does that daily escalation count follow, and does its variance have to equal its mean?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- This is a binomial: 40 is fixed before the window opens, and each of those 40 chats escalates independently with the same 0.05 probability. Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, and those two do not have to match. ::ok Right. n = 40 is fixed, p = 0.05 is constant, and each chat's escalation is independent of the others, so this is Binomial(40, 0.05). Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9. The two do not match, and for a binomial they are not supposed to.
- This is a Poisson, because an escalation is rare: with only a 0.05 chance per chat, most days will see very few, which is exactly the shape a Poisson produces. ::no
- Whichever distribution this is, its variance has to equal its mean of 2, the way the Poisson's equidispersion worked out earlier. ::no Neither of those is right. A low probability per trial does not by itself make a count Poisson: the Poisson limit shown earlier needed n growing large and p shrinking toward 0 together, with n times p held fixed, and 40 trials is nowhere near that limit. This is still a fixed n = 40, constant p = 0.05 binomial, and its variance, `40 * 0.05 * 0.95` = 1.9, does not equal its mean, `40 * 0.05` = 2. Equidispersion, variance equal to mean, is a property of the Poisson, not a rule every count obeys.

=== step === tryit
## Your turn: the chance of at least one email

Lindero's inbox still averages lambda = 4 emails an hour. What is the probability that at least one email arrives in an hour? You already computed the missing piece earlier: `dpois(0, lambda)`, the probability of a quiet hour with zero emails.

Because every outcome other than zero counts as at least one email, subtract that quiet-hour probability from 1.

```r
# lambda is still 4, Lindero's inbox average emails per hour.
# Write the chance of at least one email: 1 minus the chance of
# zero emails, using dpois(0, lambda).
# One line. Press Check when you have it.
```
::check {"regex": "1\\s*-\\s*dpois[(]\\s*0\\s*,\\s*(lambda|4)\\s*[)]", "gate": true, "difficulty": "beginner", "ok": "Right: about 0.9817. In an inbox averaging 4 emails an hour, a totally quiet hour is rare, so at least one email is close to a sure thing.", "no": "Write the quiet-hour probability from a few steps back, subtracted from 1: `1 - dpois(0, lambda)`."}
::solution
```r
# At least one email arrives whenever "zero emails" does not happen
p_at_least_one <- round(1 - dpois(0, lambda), 4)
p_at_least_one
#> [1] 0.9817
```

About 98.2% of hours see at least one email, the complement of the `dpois(0, lambda)` = 0.0183 probability of a quiet hour.

=== step === concept
::prose-only the sources are text, not a visual
## References

- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 3, Common Families of Distributions, covering the binomial and Poisson](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036)
- [Ross, S., *A First Course in Probability* (10th ed., Pearson)](https://www.pearson.com/en-us/subject-catalog/p/first-course-in-probability-a/P200000006334) - the Poisson distribution derived as a limit of the binomial.
- [Wasserman, L., *All of Statistics* (Springer), Chapter 2, Random Variables](https://doi.org/10.1007/978-0-387-21736-9) - the standard discrete distributions and their moments.
- [R documentation for the binomial family](https://search.r-project.org/CRAN/refmans/stats/html/Binomial.html) - R Core Team, the `dbinom()` reference page, which links onward to the matching `dpois()` page for the Poisson family.
- [Cameron, A.C. and Trivedi, P.K., *Regression Analysis of Count Data* (2nd ed., Cambridge University Press), Chapter 2](https://www.cambridge.org/core/books/regression-analysis-of-count-data/2AB83B406C5798030F7C91ECC99B1BE4) - overdispersion and the variance-to-mean ratio in real count data.

=== step === complete
## Reading a count before you model it

Lindero's two counters capture the split between binomial and Poisson counts. Checkout gave you a binomial: a fixed n, a constant p, and separate formulas for the mean (`n * p`) and variance (`n * p * (1 - p)`). The support inbox gave you a Poisson: no fixed ceiling and one rate, lambda, setting both the mean and the variance through equidispersion. Splitting that inbox into 3600 one-second slots showed how the two connect: a Poisson is what a binomial approaches when n grows large and p shrinks small while `n * p` stays at a steady rate.

Two practical checks guide your choice on new data. First, ask whether you are counting successes out of a fixed n with constant p, or open-ended events arriving at a steady rate. Second, whenever you consider a Poisson model, compare the sample variance to the sample mean instead of assuming equidispersion, just as Lindero's 24 hourly counts revealed overdispersion with a variance of 6.98 and a mean of 4.875.

In R, `dbinom()` and `dpois()` each compute the exact probability of a single count in one line, once you know which kind of count you have.
