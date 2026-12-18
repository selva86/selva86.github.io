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

Suppose you run Lindero, a small online store. Every hour, two numbers matter to you: how many customers finish checking out, and how many support emails land in the inbox. At checkout, 20 customers reach the payment page each hour, and some of them buy. In the support inbox, messages arrive throughout the day with no cap on how many can show up in an hour.

Both numbers are counts, yet they obey different rules. Use the wrong probability model for a count and your probabilities come out wrong.

To see what an open-ended count looks like in practice, look at one full day of hourly email counts from Lindero's support inbox.

::widget chart-plotter {"data":[{"x":1,"y":2},{"x":2,"y":3},{"x":3,"y":4},{"x":4,"y":3},{"x":5,"y":5},{"x":6,"y":4},{"x":7,"y":3},{"x":8,"y":9},{"x":9,"y":10},{"x":10,"y":8},{"x":11,"y":6},{"x":12,"y":4},{"x":13,"y":3},{"x":14,"y":2},{"x":15,"y":3},{"x":16,"y":4},{"x":17,"y":5},{"x":18,"y":9},{"x":19,"y":10},{"x":20,"y":8},{"x":21,"y":4},{"x":22,"y":3},{"x":23,"y":2},{"x":24,"y":3}],"geoms":["bar"],"x":"hour","y":"emails","code":{"bar":"ggplot(df, aes(factor(hour), emails)) +\n  geom_col()"}}

Notice how the hourly counts rise and fall with no fixed ceiling: zero emails and fifty emails are both possible. Checkout works the opposite way, because every hour gives you a fixed cap of 20 chances to make a sale. Statisticians call a fixed-cap count like checkout a binomial distribution, and an open-ended count like the inbox a Poisson distribution.

Run the preview code below to see the probability charts for both models side by side. Do not worry about the R functions yet; focus on where each chart ends.

```r
# A first look at Lindero's two counters: checkout and the support inbox
n <- 20; p <- 0.3; lambda <- 4
par(mfrow = c(1, 2))
barplot(dbinom(0:n, n, p), names.arg = 0:n, col = "steelblue",
        main = "Checkout: buyers per hour", xlab = "buyers out of 20", ylab = "probability")
barplot(dpois(0:12, lambda), names.arg = 0:12, col = "darkorange",
        main = "Inbox: emails per hour", xlab = "emails", ylab = "probability")
```

The left chart stops dead at 20, because checkout cannot produce more buyers than visitors. The right chart still trails off past 12, because nothing prevents another email from arriving. That contrast, a fixed ceiling versus an open-ended count, is why checkout and the inbox belong to two different probability distributions.

=== step === concept
## A trial with a fixed count: the binomial setup

Start with Lindero's checkout, where the count has a fixed ceiling.

Every hour, exactly 20 customers reach the payment page. That count is set before the hour begins and does not depend on how many people buy. Each of those 20 visits ends in one of two ways: the customer buys, or they leave. Based on Lindero's past conversion rate, every customer buys with probability 0.3, and one person's choice has no effect on anyone else's.

Those four details are the exact conditions a binomial distribution requires:

- A fixed number of trials, n. Here n = 20.
- Each trial has exactly two outcomes: buy, or do not buy.
- Each trial has the same probability of success, p. Here p = 0.3.
- The trials are independent, so one customer's decision never shifts the next customer's chance of buying.

When all four conditions hold, the count of successes, X, follows a binomial distribution, written `X ~ Binomial(20, 0.3)`.

Run the code below to plot every possible value of X alongside its probability. Do not worry about the R function that computes those heights yet; focus on the overall shape of the bars.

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

The bars peak around 6 buyers, taper off toward both ends, and stop at 20, because 20 is the highest count of buyers that hour can produce.

=== step === concept
## dbinom(): the exact probability of one count

That bar chart holds 21 separate probabilities, one for each possible buyer count from 0 to 20.

R computes any single bar height directly. `dbinom(x, n, p)` returns the probability of getting exactly x successes in n trials when each trial succeeds with probability p.

Run the code below to compute the chance that exactly 6 of Lindero's 20 customers buy, and highlight that bar on the chart.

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

There is about a 19.2% chance that exactly 6 of the 20 customers buy in a given hour. Even though 6 sits at the peak as the single most likely outcome, the rest of the probability spreads across the other counts.

Since X can only land on one of 21 values, 0 through 20, one of those 21 outcomes has to occur every hour. Add all 21 probabilities together to verify they total 1.

```r
# Add up every possible count's probability and confirm it totals 1
total_prob <- sum(dbinom(0:n, n, p))
total_prob
#> [1] 1
```

They sum to 1, a quick sanity check for any valid probability distribution: every possible outcome combined must account for all of the probability.

Often you care about a range of counts rather than one exact number, such as the chance that 6 or more customers buy. Adding the probabilities across that range gives a cumulative binomial probability, and you can also watch that same long-run share emerge by simulating 20 independent checkout visits over and over, each buying with probability 0.3.

::widget luck-simulator {"trials": 20, "p": 0.3, "observed": 6, "unit": "buyers"}

Run the simulation a few thousand times. The share of hours reaching 6 or more buyers settles close to 58.4%, matching the sum of `dbinom(6:20, n, p)` across every count from 6 buyers up to 20.

=== step === concept
## The mean and variance of a binomial

On the checkout chart, the bars peak right around 6 buyers. Does the long-run average land on 6 exactly, or just close to it?

Each of the n customers independently contributes an average of p purchases, so the expected number of successes in a binomial distribution is n times p. Compute that for Lindero's checkout.

```r
# Compute the expected number of buyers two ways
n <- 20
p <- 0.3
buyers <- 0:n
mean_formula <- n * p
mean_formula
#> [1] 6
```

The formula gives 6 exactly. You can check that answer the long way by multiplying every possible buyer count by its probability and adding the products, the general definition of a distribution's mean.

```r
# Compute the same expected count by weighting every value by its own probability
mean_weighted <- sum(buyers * dbinom(buyers, n, p))
mean_weighted
#> [1] 6
```

Both calculations return 6, because n times p is the algebraic shortcut for that exact weighted sum.

To measure how much hourly buyer counts scatter around that average, compute the variance: n times p times (1 minus p). That extra factor reflects how unpredictable each trial is; when p is tiny or nearly certain, almost every customer behaves the same way and the spread shrinks, while middling probabilities produce wider swings.

```r
# Compute the variance of the number of buyers out of 20
variance <- n * p * (1 - p)
variance
#> [1] 4.2
```

Lindero's checkout averages 6 buyers an hour with a variance of 4.2. Together, `n * p` and `n * p * (1 - p)` summarize the centre and spread of any binomial count.

=== step === quiz
## Quick check: binomial or not?

Test the four binomial conditions on four scenarios from Lindero. Which one is a genuine binomial setup?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Lindero's checkout, the way it runs every hour: 20 customers reach the checkout page, and each one independently buys with the same 0.3 probability, whatever the customers before them did. ::ok Right. All four conditions hold: n = 20 is fixed before the hour starts, every visit ends in a purchase or not, each carries the same 0.3 probability, and one customer's decision never shifts another's. That gives Binomial(20, 0.3).
- Lindero's support inbox over a full day, where the number of emails that arrive has no upper limit, anywhere from zero to fifty or more. ::no
- Pulling 5 customer reviews without replacement from a folder of 20 reviews, 6 of which are five-star, and counting how many five-star reviews come out. ::no
- Asking the 8 people on Lindero's support team, sitting together in one meeting, whether they back a new response-time target, right after the team lead says which way they are leaning. ::no Not quite. None of the other three setups satisfies all four binomial conditions. The inbox count has no fixed n. Pulling reviews without replacement changes the chance of a five-star review on every draw as the remaining mix in the folder shifts, breaking the constant 0.3 probability. Asking a team right after the lead states a preference breaks independence, because people can sway one another. A binomial requires all four conditions at once: a fixed n, two outcomes per trial, one constant probability, and independent trials. Only Lindero's checkout meets all four.

=== step === concept
## A count with no fixed ceiling: the Poisson setup

Now turn to Lindero's support inbox.

Unlike checkout, there is no fixed n here. No predetermined batch of emails is waiting to arrive each hour. Zero emails can land in an hour, and so can fifty; nothing imposes an upper ceiling the way checkout's 20 visitors capped the buyer count.

What Lindero knows from past hours is the average arrival rate: 4 emails per hour. When a count has no fixed ceiling, arrives at a steady average rate, and each arrival happens independently of the others, that single rate parameter, lambda, determines the whole distribution. Such a count follows a Poisson distribution, written `Y ~ Poisson(4)`, where Y is the number of emails in an hour and lambda = 4 is the average rate.

Run the code below to plot the main portion of that distribution. Do not worry about the R function name yet; focus on the shape of the bars.

```r
# Plot every possible count of emails in an hour, each with its probability
lambda <- 4
emails <- 0:12
prob_emails <- dpois(emails, lambda)
barplot(prob_emails, names.arg = emails, col = "darkorange",
        xlab = "number of emails in an hour", ylab = "probability",
        main = "Poisson(4): emails per hour at Lindero's support inbox")
```

The bars peak around 4 emails, matching the average rate, and trail off to the right. Unlike the binomial chart that ended at 20, this distribution has no hard stop: the plot cuts off at 12 only because higher bars are too tiny to see, even though 13 or more emails remain possible.

=== step === concept
## dpois(): the exact probability of one count, with no ceiling

Just as `dbinom()` computes the exact probability of one count for a binomial, `dpois(x, lambda)` computes the exact probability of one count for a Poisson.

Start with the chance of receiving exactly 4 emails, right at the average, and highlight both that bar and zero on the chart.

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

The chance is about 19.5%. Even though 4 is the hourly average, it is still just one outcome among many possible counts, so hitting it on the nose is far from guaranteed.

Next, check the chance of a completely quiet hour with zero emails.

```r
# Compute the chance of a totally quiet hour, zero emails
p_zero <- round(dpois(0, lambda), 4)
p_zero
#> [1] 0.0183
```

That comes out to about 1.8%, rare enough to happen roughly once every 55 hours, yet still well within reach.

Notice the key difference from `dbinom()`. With `dbinom(x, 20, 0.3)`, x = 21 is impossible because there is no 21st customer to buy, so its probability drops to zero. With `dpois()`, there is no upper wall: `dpois(50, 4)` and `dpois(100, 4)` both return tiny, positive probabilities. A Poisson count can take any value in 0, 1, 2, 3, and onward forever, with probabilities shrinking closer to 0 the higher you go.

=== step === concept
## The mean and variance of a Poisson

For a binomial, you needed two separate formulas: `n * p` for the mean and `n * p * (1 - p)` for the variance. A Poisson is tighter than that.

Its mean is simply lambda. For Lindero's inbox, lambda is already the average rate of 4 emails an hour, so there is nothing left to compute.

Its variance is also lambda. The same number, 4, governs both the centre of the distribution and how widely hourly counts spread around it.

Verify both directly by weighting each count by its probability, the same check you ran for the binomial mean.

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

Both calculations return 4. Because one parameter locks in both centre and spread, a Poisson distribution always has variance equal to its mean. That property is called equidispersion (equal dispersion), and it gives you a direct way to test whether real count data actually behaves like a Poisson.

=== step === concept
## Why the Poisson is the binomial's large-n, small-p limit

A binomial requires a fixed number of trials n, while a Poisson has no fixed n at all. How can the two distributions be connected?

To see the link, take Lindero's inbox, averaging 4 emails an hour, and slice that hour into 3600 one-second slots. In any single second, at most one email is likely to arrive, so treat each second as a tiny trial: either an email arrives, or it does not.

Now you have a fixed n of 3600 trials. Spread 4 expected emails evenly across 3600 seconds, and each second's arrival probability is tiny: `p = 4 / 3600`. That turns the inbox into a binomial model, Binomial(3600, 4/3600).

Run the code below to overlay its probabilities on the Poisson(4) model and compare both curves count by count in a table.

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

Check the k = 4 row: the fine-grained binomial gives 0.19548 and the Poisson gives 0.19537, a difference of about 0.0001. Every row from 0 to 8 matches to within roughly 0.0002, and the two curves practically overlap on the chart.

The same convergence holds whenever you keep slicing finer than 3600 slots. As n grows and p shrinks while keeping `n * p` fixed at lambda, the binomial variance `n * p * (1 - p)` creeps closer to its mean `n * p`. Once p becomes tiny, (1 - p) sits so close to 1 that `n * p * (1 - p)` and `n * p` are virtually equal, giving you the exact equidispersion property of the Poisson.

In other words, the Poisson is the limiting form of a binomial when trials become huge in number and tiny in individual probability, leaving only the average arrival rate behind.

=== step === widget
## When variance stops matching the mean: overdispersion

Two steps back, equidispersion looked neat: a Poisson distribution's variance always equals its mean. Real count data often breaks that balance.

Compute the mean and variance of the 24 real hourly counts logged from Lindero's support inbox.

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

The sample mean is 4.875 emails an hour, reasonably close to the lambda = 4 rate used earlier. The sample variance, however, climbs to 6.98. Under a true Poisson process with a steady arrival rate, the variance matches the mean, so you would expect the spread of these counts to sit near 4.875 rather than pulling so far above it.

Divide the variance by the mean to measure that gap directly.

```r
# Express the variance as a multiple of the mean
dispersion_ratio <- round(sample_var / sample_mean, 2)
dispersion_ratio
#> [1] 1.43
```

The variance is 1.43 times the mean. When real counts spread out wider than a Poisson model expects, statisticians call it overdispersion. Lindero's hourly inbox counts are noisier than a single steady lambda = 4 model assumes, likely because quiet hours alternate with sudden bursts of complaints instead of emails trickling in at one constant rate all day.

That makes equidispersion a practical check: before trusting a Poisson model, compare your sample variance against your sample mean.

Explore the same pattern in the interactive view below, which uses a different, simulated support inbox.

::widget count-dist {}

Switch to the Poisson tab to compare the two shapes. The orange line shows what a Poisson model expects at each count, while the grey bars show what that inbox actually produced. Just like Lindero's real 24 hours, the grey bars stand taller at zero and stretch further into the right tail than the orange Poisson curve predicts.

=== step === quiz
## Practice: pick the distribution, then its variance

Suppose Lindero runs a 30-minute daily live-chat window. Each day, exactly 40 chats arrive during that window, and Lindero counts how many escalate to a manager, with each chat escalating independently with probability 0.05. Which distribution describes that daily escalation count, and must its variance equal its mean?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- This is a binomial: 40 is fixed before the window opens, and each of those 40 chats escalates independently with the same 0.05 probability. Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, and those two do not have to match. ::ok Right. Because n = 40 is fixed, p = 0.05 stays constant, and chats escalate independently, the count follows Binomial(40, 0.05). Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, which stay distinct for a binomial.
- This is a Poisson, because an escalation is rare: with only a 0.05 chance per chat, most days will see very few, which is exactly the shape a Poisson produces. ::no
- Whichever distribution this is, its variance has to equal its mean of 2, the way the Poisson's equidispersion worked out earlier. ::no Neither of those holds. A small probability per trial alone does not turn a fixed-trial count into a Poisson: with n = 40 fixed in advance and p = 0.05 constant, the exact distribution is Binomial(40, 0.05), even though Poisson(2) closely approximates it numerically. Its exact variance is `40 * 0.05 * 0.95` = 1.9, slightly below its mean of `40 * 0.05` = 2. Equidispersion belongs to the Poisson, rather than to every count distribution.

=== step === tryit
## Your turn: the chance of at least one email

Lindero's inbox still averages lambda = 4 emails an hour. What is the probability that at least one email arrives in a given hour? You already computed the piece you need earlier: `dpois(0, lambda)`, the chance of a completely quiet hour.

Every hour either gets zero emails or at least one, so subtract the quiet-hour probability from 1.

```r
# lambda is still 4, Lindero's inbox average emails per hour.
# Write the chance of at least one email: 1 minus the chance of
# zero emails, using dpois(0, lambda).
# One line. Press Check when you have it.
```
::check {"regex": "(?:^|[^0-9.])1\\s*-\\s*dpois[(]\\s*0\\s*,\\s*(lambda|4)\\s*[)](?:\\s*[,)\\n#]|\\s*$)", "gate": true, "difficulty": "beginner", "ok": "Right: about 0.9817. At an average of 4 emails an hour, quiet hours are rare, so almost every hour brings at least one message.", "no": "Subtract the zero-email probability from 1 using `1 - dpois(0, lambda)`."}
::solution
```r
# At least one email arrives whenever "zero emails" does not happen
p_at_least_one <- round(1 - dpois(0, lambda), 4)
p_at_least_one
#> [1] 0.9817
```

About 98.2% of hours bring at least one email, matching the complement of the `dpois(0, lambda)` = 0.0183 quiet-hour probability you computed earlier.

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

Lindero's two counters capture the main divide in count data.

Checkout follows a binomial distribution: a fixed number of trials n, a constant success probability p, and separate formulas for its mean (`n * p`) and variance (`n * p * (1 - p)`), which do not match the way a Poisson's do. The support inbox follows a Poisson distribution: no fixed ceiling, with one parameter lambda governing both mean and variance through equidispersion. Slicing that inbox into 3600 one-second slots connects the two directly, showing that a Poisson emerges from a binomial as n grows huge and p shrinks while `n * p` stays fixed at a steady rate.

Two practical checks guide how you model any new count dataset. First, look at how the counts are generated: a fixed n with constant, independent success probability calls for a binomial, whereas an open-ended count arriving at a steady rate calls for a Poisson. Second, when a Poisson seems plausible, test equidispersion on your observed counts before trusting the model, just as Lindero's 24 logged hours revealed overdispersion with a variance of 6.98 against a mean of 4.875.

In R, `dbinom()` and `dpois()` compute exact probabilities for any single count in one line. Picking the right one always starts with checking what kind of count generated your data.
