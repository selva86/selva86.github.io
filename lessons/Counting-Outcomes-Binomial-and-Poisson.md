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

Suppose you run Lindero, a small online store, and every hour you track two counts. At checkout, 20 customers reach the payment page, and some of them buy. In the support inbox, emails arrive throughout the day with no cap on how many can land in a single hour.

Both produce whole-number counts, yet they behave differently because one has a hard ceiling and the other does not. Below is one full day of Lindero's support-inbox email counts, hour by hour, showing how an uncapped count rises and falls across the day.

::widget chart-plotter {"data":[{"x":1,"y":2},{"x":2,"y":3},{"x":3,"y":4},{"x":4,"y":3},{"x":5,"y":5},{"x":6,"y":4},{"x":7,"y":3},{"x":8,"y":9},{"x":9,"y":10},{"x":10,"y":8},{"x":11,"y":6},{"x":12,"y":4},{"x":13,"y":3},{"x":14,"y":2},{"x":15,"y":3},{"x":16,"y":4},{"x":17,"y":5},{"x":18,"y":9},{"x":19,"y":10},{"x":20,"y":8},{"x":21,"y":4},{"x":22,"y":3},{"x":23,"y":2},{"x":24,"y":3}],"geoms":["bar"],"x":"hour","y":"emails","code":{"bar":"ggplot(df, aes(factor(hour), emails)) +\n  geom_col()"}}

At checkout, you always start with 20 visitors, so the buyer count can never exceed 20. In the inbox, you can get zero emails or fifty. A count from a fixed number of tries is called binomial; an open-ended count with no fixed ceiling is called Poisson.

Run the code below to see both probability charts side by side for Lindero. Do not worry about `dbinom()`, `dpois()`, or `lambda` yet; just notice where each chart ends.

```r
# A first look at Lindero's two counters: checkout and the support inbox
n <- 20; p <- 0.3; lambda <- 4
par(mfrow = c(1, 2))
barplot(dbinom(0:n, n, p), names.arg = 0:n, col = "steelblue",
        main = "Checkout: buyers per hour", xlab = "buyers out of 20", ylab = "probability")
barplot(dpois(0:12, lambda), names.arg = 0:12, col = "darkorange",
        main = "Inbox: emails per hour", xlab = "emails", ylab = "probability")
```

The left chart stops at 20 because checkout cannot produce more buyers than its 20 visitors. The right chart only displays counts up to 12, even though higher email counts remain possible. Because one count has a hard ceiling and the other has none, they require two different probability distributions.

=== step === concept
## A trial with a fixed count: the binomial setup

Start with checkout, where the count has a fixed ceiling.

Every hour, exactly 20 customers reach Lindero's payment page, a count set before anyone clicks buy. Each of those 20 customers either buys or does not, with no middle outcome. From past orders, each customer buys with probability 0.3, and one customer's choice does not influence the next customer.

Those facts match the four conditions a binomial distribution requires:

- A fixed number of trials, n. Here n = 20.
- Each trial has exactly two outcomes: buy, or do not buy.
- Each trial carries the same probability of success, p. Here p = 0.3.
- The trials are independent, so one customer's decision does not change the next customer's chance of buying.

When all four conditions hold, the count of successes X follows a binomial distribution, written `X ~ Binomial(20, 0.3)`.

The code below plots the probability for every possible buyer count. You will unpack `dbinom()` next; for now, watch where the bars peak and where they stop.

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

This bar chart shows the full `Binomial(20, 0.3)` distribution for Lindero's checkout. The bars peak around 6 buyers, taper off on both sides, and stop at 20, the maximum number of buyers 20 visitors can produce.

=== step === concept
## dbinom(): the exact probability of one count

That chart displays 21 separate probabilities, one for each possible buyer count from 0 to 20.

R calculates any single bar for you with `dbinom(x, n, p)`, which returns the probability of getting exactly x successes in n trials when each trial has probability p. Run the code below to highlight the bar for 6 buyers in red and print its exact probability.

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

In a given hour, there is about a 19.2% chance that exactly 6 of the 20 customers buy, making 6 the single most likely outcome.

Because one of those 21 outcomes from 0 to 20 must happen every hour, adding all 21 probabilities together must give 1. Check that sum in R.

```r
# Add up every possible count's probability and confirm it totals 1
total_prob <- sum(dbinom(0:n, n, p))
total_prob
#> [1] 1
```

Whenever you verify a probability distribution, summing every possible outcome's probability to 1 confirms you have accounted for all cases.

Instead of asking about one exact count like 6, you often want the probability of a range of counts, such as 6 or more buyers. Rather than adding bars with a formula, you can watch that share emerge by simulating 20 independent checkout visits over and over, each buying with probability 0.3.

::widget luck-simulator {"trials": 20, "p": 0.3, "observed": 6, "unit": "buyers"}

After a few thousand simulated hours, the share with 6 or more buyers settles near 58.4%, which matches adding up `dbinom(6:20, n, p)` from 6 buyers through 20.

=== step === concept
## The mean and variance of a binomial

The bars in the checkout chart pile up around 6 buyers. You can check whether 6 is the exact average by multiplying the number of trials by the success probability, `n * p`.

```r
# Compute the expected number of buyers two ways
n <- 20
p <- 0.3
buyers <- 0:n
mean_formula <- n * p
mean_formula
#> [1] 6
```

That gives 6 buyers on average. You get the same number the long way by multiplying each possible buyer count by its probability and summing the products, the general way to find the mean of a probability distribution.

```r
# Compute the same expected count by weighting every value by its own probability
mean_weighted <- sum(buyers * dbinom(buyers, n, p))
mean_weighted
#> [1] 6
```

Both routes return 6 because `n * p` is an algebraic shortcut for that weighted sum.

To measure how far hourly counts typically spread around 6, use the binomial variance formula: n times p times (1 minus p). When p is near zero or one, almost every customer makes the same choice so the count varies little; when p sits between them, outcomes vary more, and multiplying across n independent trials gives the total spread.

```r
# Compute the variance of the number of buyers out of 20
variance <- n * p * (1 - p)
variance
#> [1] 4.2
```

Lindero's checkout averages 6 buyers an hour with a variance of 4.2. Together, `n * p` and `n * p * (1 - p)` summarize the centre and spread of any binomial count.

=== step === quiz
## Quick check: binomial or not?

Before looking at Lindero's support inbox, check which scenario meets all four binomial conditions.

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Lindero's checkout, the way it runs every hour: 20 customers reach the checkout page, and each one independently buys with the same 0.3 probability, whatever the customers before them did. ::ok Right. All four conditions hold: n = 20 is fixed before the hour starts, every visit ends in buy or does not buy, each one carries the same 0.3 probability, and one customer's decision never changes another's. That is exactly Binomial(20, 0.3).
- Lindero's support inbox over a full day, where the number of emails that arrive has no upper limit, anywhere from zero to fifty or more. ::no
- Pulling 5 customer reviews without replacement from a folder of 20 reviews, 6 of which are five-star, and counting how many five-star reviews come out. ::no
- Asking the 8 people on Lindero's support team, sitting together in one meeting, whether they back a new response-time target, right after the team lead says which way they are leaning. ::no None of the other options fits a binomial. The support inbox has no fixed number of trials n. Pulling reviews without replacement changes the probability of a five-star review on every draw as the remaining mix in the folder shifts. And polling a team after the lead states a preference breaks independence because teammates may sway one another. Only Lindero's checkout keeps a fixed n, two outcomes per trial, a constant probability p, and independent trials.

=== step === concept
## A count with no fixed ceiling: the Poisson setup

Now look at Lindero's support inbox.

Unlike checkout, there is no fixed number of trials n. Nobody decides ahead of time how many emails might arrive this hour. You could get zero emails or fifty, with no built-in ceiling like checkout's 20 visitors.

What Lindero knows from past records is the average arrival rate: 4 emails per hour. When a count has no upper limit, events arrive at a steady average rate, and each arrival is independent of the others, the count follows a Poisson distribution. You write `Y ~ Poisson(4)`, where Y is the hourly email count and lambda = 4 is that average rate.

Run the code below to plot the probabilities for counts up to 12 emails. You will look closely at `dpois()` next; for now, notice where the bars peak and how they tail off.

```r
# Plot every possible count of emails in an hour, each with its probability
lambda <- 4
emails <- 0:12
prob_emails <- dpois(emails, lambda)
barplot(prob_emails, names.arg = emails, col = "darkorange",
        xlab = "number of emails in an hour", ylab = "probability",
        main = "Poisson(4): emails per hour at Lindero's support inbox")
```

The chart peaks near the average rate of 4 emails and tapers off to the right. It only shows counts up to 12 because bars beyond that point are too small to see, not because 13 or more emails are impossible.

=== step === concept
## dpois(): the exact probability of one count, with no ceiling

Just as `dbinom()` returns the exact probability of one binomial count, `dpois(x, lambda)` returns the exact probability of getting x events from a Poisson distribution with average rate lambda.

The code below plots the hourly email probabilities, highlights 4 emails in red and 0 emails in green, and prints the exact probability of getting 4 emails.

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

Even though 4 is the hourly average, there is only about a 19.5% chance of seeing exactly 4 emails in a given hour because the probability is spread across many possible counts.

Next, check the green bar: the chance of a quiet hour with zero emails.

```r
# Compute the chance of a totally quiet hour, zero emails
p_zero <- round(dpois(0, lambda), 4)
p_zero
#> [1] 0.0183
```

At about 1.8%, a zero-email hour is rare, happening roughly once every 55 hours.

That reveals the key difference from `dbinom()`. With 20 visitors at checkout, a 21st buyer cannot happen, so `dbinom(x, 20, 0.3)` assigns zero probability to x = 21. With `dpois()`, there is no upper wall: `dpois(50, 4)` and `dpois(100, 4)` still return tiny, nonzero probabilities because a Poisson count can take any value 0, 1, 2, 3, and upward without limit.

=== step === concept
## The mean and variance of a Poisson

For a binomial count, you needed two separate formulas: `n * p` for the centre and `n * p * (1 - p)` for the spread. A Poisson distribution ties both to one number.

Its mean is lambda, which is 4 emails per hour for Lindero's inbox because lambda is defined as the average rate. Its variance is also lambda, so 4 sets both the centre and the spread at once.

Verify both numbers the same way you checked the binomial mean earlier, by weighting the counts in the code below by their Poisson probabilities.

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

Both calculations return 4. When a distribution's variance equals its mean, that property is called equidispersion. Because a Poisson distribution locks its variance to its mean, real count data with far more spread than its mean signals that a simple Poisson model misses something.

=== step === concept
## Why the Poisson is the binomial's large-n, small-p limit

If the binomial needs a fixed n and the Poisson does not, how are the two related?

You can connect them by slicing time into tiny slots. Take Lindero's inbox, averaging 4 emails an hour, and split that hour into 3600 one-second intervals. If at most one email arrives in any single second, each second is a trial with two outcomes: an email arrives, or it does not.

That gives a fixed n = 3600 trials. Spreading an average of 4 emails evenly across 3600 seconds gives each second a tiny arrival probability of `p = 4 / 3600`, forming Binomial(3600, 4/3600) out of the same inbox.

Run the code below to plot `Binomial(3600, 4/3600)` against `Poisson(4)` and print their probabilities side by side for counts 0 through 8.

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

In the k = 4 row, the binomial gives 0.19548 and the Poisson gives 0.19537, a difference of about 0.0001. Every count from 0 to 8 agrees to within roughly 0.0002, and the two curves nearly overlap.

You can see why in the variance formula. As n grows and p shrinks while keeping `n * p` fixed at lambda, the factor (1 - p) moves closer and closer to 1. That pulls the binomial variance `n * p * (1 - p)` toward `n * p`, giving the Poisson's equidispersion where variance equals mean.

In short, the Poisson is the large-n, small-p limit of the binomial, appearing when individual trials are too numerous and rare to track separately and only their average rate `n * p` matters.

=== step === widget
## When variance stops matching the mean: overdispersion

Equidispersion works neatly in theory, where a Poisson model's variance equals its mean. Real count data often breaks that rule.

Compute the sample mean and sample variance for the 24 hourly email counts logged from Lindero's support inbox.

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

The sample mean of 4.875 emails per hour sits near the lambda = 4 rate used earlier, yet the sample variance is 6.98. Under a steady Poisson rate, the variance matches the mean, so you would expect the sample variance to sit near 4.875 rather than climbing well above it.

Divide the variance by the mean to measure how much wider the spread is.

```r
# Express the variance as a multiple of the mean
dispersion_ratio <- round(sample_var / sample_mean, 2)
dispersion_ratio
#> [1] 1.43
```

The variance is 1.43 times the mean. When observed counts show more spread than their mean, that pattern is called overdispersion. In Lindero's 24-hour log, quiet mornings mix with busy bursts of complaints, so the arrival rate is not constant across the day.

Use equidispersion as a diagnostic check: always compare the sample variance to the sample mean before relying on a Poisson model.

Explore the same pattern on a simulated support inbox below.

::widget count-dist {}

On the Poisson tab, the grey bars show the simulated inbox counts and the orange line shows what a Poisson model with the same mean predicts. Because the data is overdispersed, the bars sit higher at zero and stretch farther into the right tail than the orange Poisson curve expects.

=== step === quiz
## Practice: pick the distribution, then its variance

Lindero opens a 30-minute daily live-chat window. Each day, exactly 40 chats come through that window, and Lindero logs how many get escalated to a manager, each escalating independently with probability 0.05. Which distribution does that daily escalation count follow, and does its variance have to equal its mean?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- This is a binomial: 40 is fixed before the window opens, and each of those 40 chats escalates independently with the same 0.05 probability. Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, and those two do not have to match. ::ok Right. Because n = 40 is fixed, p = 0.05 is constant, and each chat escalates independently, the count follows Binomial(40, 0.05). Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, which do not have to match.
- This is a Poisson, because an escalation is rare: with only a 0.05 chance per chat, most days will see very few, which is exactly the shape a Poisson produces. ::no
- Whichever distribution this is, its variance has to equal its mean of 2, the way the Poisson's equidispersion worked out earlier. ::no Neither of those fits. A small probability per chat does not turn a fixed-n count into a Poisson: with n = 40 fixed before the window opens and constant p = 0.05, the exact distribution is Binomial(40, 0.05), even though Poisson(2) approximates it closely. Its exact variance is `40 * 0.05 * 0.95` = 1.9, not its mean `40 * 0.05` = 2. Equidispersion applies to the Poisson, not to every count distribution.

=== step === tryit
## Your turn: the chance of at least one email

Lindero's inbox still averages lambda = 4 emails an hour. What is the probability that at least one email arrives in a given hour?

Every hour either receives zero emails or receives at least one, so those two possibilities add up to 1. Subtract the zero-email probability `dpois(0, lambda)` from 1 to get the answer.

```r
# lambda is still 4, Lindero's inbox average emails per hour.
# Write the chance of at least one email: 1 minus the chance of
# zero emails, using dpois(0, lambda).
# One line. Press Check when you have it.
```
::check {"regex": "(?:^|[^0-9.])1\\s*-\\s*dpois[(]\\s*0\\s*,\\s*(lambda|4)\\s*[)](?:\\s*[,)\\n#]|\\s*$)", "gate": true, "difficulty": "beginner", "ok": "Right: about 0.9817. With an average of 4 emails per hour, a zero-email hour is rare, so getting at least one email is almost certain.", "no": "Subtract the zero-email probability from 1: `1 - dpois(0, lambda)`."}
::solution
```r
# At least one email arrives whenever "zero emails" does not happen
p_at_least_one <- round(1 - dpois(0, lambda), 4)
p_at_least_one
#> [1] 0.9817
```

About 98.2% of hours bring at least one email, matching the 0.0183 chance of a zero-email hour.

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

Look back at Lindero's two counters.

Checkout gave you a binomial count: a fixed n, a constant p, and two separate formulas, `n * p` for the mean and `n * p * (1 - p)` for the variance, which do not have to match. The support inbox gave you a Poisson count: no fixed ceiling, with one parameter lambda serving as both the mean and the variance, a property called equidispersion. Splitting an hour into 3600 one-second slots showed that the Poisson is the large-n, small-p limit of the binomial as `n * p` settles on a steady rate.

Use two checks before you model any count. First, ask whether the process has a fixed number of trials n with constant p (binomial) or an open-ended count arriving at a steady rate (Poisson). Second, when you suspect a Poisson count, compare the sample variance to the sample mean instead of assuming equidispersion, just as Lindero's 24-hour log showed overdispersion with a variance of 6.98 against a mean of 4.875.

Once you know which count you have, `dbinom()` or `dpois()` gives you the exact probability for any single value in one line of R.
