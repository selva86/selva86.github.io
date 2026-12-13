---
title: "Probability and Estimation Lesson 3: Counting Outcomes: Binomial and Poisson"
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
## Counting Outcomes: Binomial and Poisson

Today let's understand two of the most common ways to count outcomes in data: the binomial and the Poisson.

Let's say you run Lindero, a small online store. Two things happen there every hour that you might want to count. At checkout, 20 customers reach the payment page, and some of them buy. In the support inbox, emails arrive through the day, with no cap on how many can land in an hour.

Both are counts, but they behave differently. If you mix them up, you use the wrong formula and get the wrong answer.

The chart below shows what a count distribution generally looks like. The bars are what happened, and the line is what a model expects.

::widget count-dist {}

Checkout has a fixed number of chances to buy every hour, 20 of them. The inbox has no such limit, so zero emails and fifty are both possible. The checkout count is called binomial. The inbox count is called Poisson.

Compare the two distributions for Lindero side by side.

```r
# A first look at Lindero's two counters: checkout and the support inbox
n <- 20; p <- 0.3; lambda <- 4
par(mfrow = c(1, 2))
barplot(dbinom(0:n, n, p), names.arg = 0:n, col = "steelblue",
        main = "Checkout: buyers per hour", xlab = "buyers out of 20", ylab = "probability")
barplot(dpois(0:12, lambda), names.arg = 0:12, col = "darkorange",
        main = "Inbox: emails per hour", xlab = "emails", ylab = "probability")
```

Press Run and look at the two charts. The left one stops dead at 20, because checkout cannot produce more buyers than it had visitors. The right one is cut off at 12, but the inbox count can go higher, because nothing in the inbox says it has to stop there. Checkout has a hard stop and the inbox has none, and that is why they need two different distributions.

=== step === concept
## A trial with a fixed count: the binomial setup

Start with checkout, the fixed count side of Lindero's business.

Every hour, exactly 20 customers reach the checkout page. That number is fixed before the hour starts, so it does not depend on how many of them end up buying. Each of those 20 customers either buys or does not: two outcomes and nothing in between. Lindero's historical conversion rate puts each customer's probability of buying at 0.3, independent of what the customer before them did.

Put those three facts together and you get the four conditions a binomial distribution needs:

- A fixed number of trials, n. Here n = 20.
- Each trial has exactly two outcomes: buy, or do not buy.
- Each trial carries the same probability of success, p. Here p = 0.3.
- The trials are independent, so one customer's decision does not change the next customer's odds.

Call the count of successes X. When all four conditions hold, X follows a binomial distribution, written `X ~ Binomial(20, 0.3)`.

Plot every possible value of X at once and you get the full shape of that distribution.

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

That chart is the binomial distribution for Lindero's checkout. It peaks around 6 buyers, tapers off on both sides, and never goes past 20, because 20 is as many buyers as that hour can produce.

=== step === concept
## dbinom(): the exact probability of one count

The chart you just built holds 21 separate numbers: one probability for each possible count of buyers, from 0 to 20.

R gives you each of those numbers directly. `dbinom(x, n, p)` returns the probability of getting exactly x successes out of n trials, each with probability p.

Ask `dbinom()` for the chance that exactly 6 of Lindero's 20 customers buy, and see where that bar sits on the same chart.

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

X can only take 21 values, 0 through 20, and one of those 21 outcomes is guaranteed to happen every hour. So add up all 21 probabilities and confirm they total exactly 1.

```r
# Add up every possible count's probability and confirm it totals 1
total_prob <- sum(dbinom(0:n, n, p))
total_prob
#> [1] 1
```

They do. Run this check whenever you build a probability distribution: the probabilities of all the values it can take have to add up to 1.

You can also see the 0.1916 figure build up empirically instead of from the formula.

Simulate 20 independent checkout visits many times, each buying with probability 0.3, and watch how often 6 or more of them buy.

::widget luck-simulator {"trials": 20, "p": 0.3, "observed": 6, "unit": "buyers"}

Run it a few thousand times and the share reaching 6 or more buyers should settle in close to 58.4%, the same number you get by adding up `dbinom(6:20, n, p)`, every probability from 6 buyers up to 20.

=== step === concept
## The mean and variance of a binomial

On the chart, the bars pile up highest somewhere around 6 buyers. Is 6 exactly right, or just close?

For a binomial distribution, the expected number of successes is the number of trials times the probability of success, n times p.

Compute n times p for Lindero's checkout.

```r
# Compute the expected number of buyers two ways
n <- 20
p <- 0.3
buyers <- 0:n
mean_formula <- n * p
mean_formula
#> [1] 6
```

Exactly 6. You can also reach that number the long way: weight every possible count by its probability and add up the results, just as you would to compute the mean of any distribution.

```r
# Compute the same expected count by weighting every value by its own probability
mean_weighted <- sum(buyers * dbinom(buyers, n, p))
mean_weighted
#> [1] 6
```

Both routes give 6, because n times p is a shortcut for that weighted sum.

The variance measures the spread around that mean, and it has a formula too: n times p times (1 minus p).

```r
# Compute the variance of the number of buyers out of 20
variance <- n * p * (1 - p)
variance
#> [1] 4.2
```

So Lindero's checkout averages 6 buyers an hour, with a variance of 4.2. Those two numbers, `n * p` and `n * p * (1 - p)`, are everything you need to describe a binomial's centre and spread. The Poisson needs something simpler still.

=== step === quiz
## Quick check: binomial or not?

Before you move on to the Poisson count in the inbox, test yourself on the four binomial conditions. Which of these describes a binomial setup?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- Lindero's checkout, the way it runs every hour: 20 customers reach the checkout page, and each one independently buys with the same 0.3 probability, whatever the customers before them did. ::ok Right. All four conditions hold: n = 20 is fixed before the hour starts, every visit ends in a purchase or no purchase, each customer buys with the same 0.3 probability, and no customer changes what another one does. That makes the count Binomial(20, 0.3).
- Lindero's support inbox over a full day, where the number of emails that arrive has no upper limit, anywhere from zero to fifty or more. ::no
- Pulling 5 customer reviews without replacement from a folder of 20 reviews, 6 of which are five-star, and counting how many five-star reviews come out. ::no
- Asking the 8 people on Lindero's support team, sitting together in one meeting, whether they back a new response-time target, right after the team lead says which way they are leaning. ::no Only the checkout setup at Lindero meets all four conditions. The inbox count has no fixed n, while checkout always has one. Pulling reviews without replacement changes the odds of a five-star review on every draw, because the folder shrinks and its mix changes, unlike the constant 0.3 at checkout. Asking a team that just heard the opinion of the team lead breaks independence, because one answer can shift another, which never happens with customers at checkout. A binomial needs all four conditions at once: a fixed n, two outcomes per trial, one constant probability, and trials that do not influence each other.

=== step === concept
## A count with no fixed ceiling: the Poisson setup

Now turn to Lindero's support inbox.

The inbox has no n. No fixed number of emails was ever going to arrive this hour. You could get zero emails or fifty, because the inbox has no built-in ceiling, unlike checkout, where 20 visitors capped the buyer count.

Lindero does know the average rate from history: 4 emails land in the inbox per hour. This kind of count needs only that one number, called lambda. A count follows a Poisson distribution when it has no fixed ceiling, its arrivals come at a steady average rate, and each arrival does not depend on the others. For the inbox, you write `Y ~ Poisson(4)`, where Y is the number of emails in an hour and lambda = 4 is the average rate.

Plot every possible value of Y and you get its shape too.

```r
# Plot every possible count of emails in an hour, each with its probability
lambda <- 4
emails <- 0:12
prob_emails <- dpois(emails, lambda)
barplot(prob_emails, names.arg = emails, col = "darkorange",
        xlab = "number of emails in an hour", ylab = "probability",
        main = "Poisson(4): emails per hour at Lindero's support inbox")
```

The chart shows the Poisson distribution for Lindero's inbox. It peaks around 4 emails, which makes sense since that is the average rate, and it tapers off from there. The binomial chart stopped at 20, but this distribution does not stop anywhere. The chart ends at 12 only because the bars past that point get too small to see, not because 13 emails is impossible.

=== step === concept
## dpois(): the exact probability of one count, with no ceiling

Just like `dbinom()` gave you one exact probability out of a binomial, `dpois(x, lambda)` gives you one exact probability out of a Poisson.

Ask `dpois()` for the chance of exactly 4 emails, right at the average.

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

About 19.5%. Even though 4 is the average, it is still just one of many possible counts, so its probability is nowhere near certain.

Now ask for the other end: a quiet hour with zero emails.

```r
# Compute the chance of a totally quiet hour, zero emails
p_zero <- round(dpois(0, lambda), 4)
p_zero
#> [1] 0.0183
```

About 1.8%. An hour with zero emails is rare but not impossible: it happens roughly once every 55 hours.

`dbinom(x, 20, 0.3)` could never be asked about x = 21, because there is no 21st customer to buy. `dpois()` has no such wall: `dpois(50, 4)` and `dpois(100, 4)` both hand back a tiny but real probability. The possible counts for a Poisson run 0, 1, 2, 3, and onward forever, even as the probability keeps shrinking toward 0 the further out you go.

=== step === concept
## The mean and variance of a Poisson

Earlier you worked out the binomial's mean and variance with two separate formulas, `n * p` for the centre and `n * p * (1 - p)` for the spread. The Poisson works differently.

The mean of a Poisson is just lambda. For Lindero's inbox, that is 4 emails an hour, and you have nothing to compute because lambda already is the average.

The variance is the part that is easy to miss: it is also lambda, the same number, 4.

Check both the way you checked the binomial's mean, by weighting every possible count by its probability.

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

Both come out to 4. One number, lambda, sets the centre and the spread of the whole distribution. A variance that always equals the mean is called equidispersion, meaning equal dispersion. Equidispersion is a specific claim about the Poisson that you can check, not a coincidence in Lindero's inbox.

=== step === concept
## Why the Poisson is the binomial's large-n, small-p limit

The binomial needs a fixed n and the Poisson does not, so how can the two be related?

They are related, and one trick shows how. Take Lindero's inbox, averaging 4 emails an hour, and carve that hour into 3600 one-second slots. In any given second, at most one email can plausibly land, so call each second a trial: an email arrives, or it does not.

That gives you a fixed n of 3600 trials. With 4 emails an hour on average, spread evenly across 3600 seconds, the chance of an email in any one second is tiny: `p = 4 / 3600`.

You now have a binomial, Binomial(3600, 4/3600), built from the same inbox.

Compare the binomial probabilities to the Poisson(4) you already built, count by count.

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

In the k = 4 row, the fine-grained binomial gives 0.19548 and the Poisson gives 0.19537, a gap of only about 0.0001. Every row from 0 to 8 lines up the same way, with each pair agreeing to within roughly 0.0002, and the two curves on the chart sit almost on top of each other.

That match is not a coincidence, and it is not specific to 3600 seconds. Let n grow and p shrink together while their product `n * p` stays pinned at lambda. The binomial's variance, `n * p * (1 - p)`, then keeps getting closer to its mean, `n * p`. Once p is small enough, (1 - p) sits so close to 1 that `n * p * (1 - p)` is practically the same number as `n * p`. A variance equal to the mean is equidispersion, the property you checked for the Poisson.

So the Poisson is not a separate idea bolted onto the binomial. A binomial turns into a Poisson once n grows large enough and p shrinks small enough that counting individual trials stops being the point, and only the average rate is left.

=== step === widget
## When variance stops matching the mean: overdispersion

Equidispersion, variance equal to mean, sounded like a clean rule two steps back. Real data is not always so polite.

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

The mean, 4.875 emails an hour, is close enough to the lambda = 4 you have used for Lindero's inbox. But the variance, 6.98, is nowhere close to the mean. If these counts truly were Poisson, their variance would have to equal 4.875, the same number as their mean, just as you checked for the Poisson.

Divide the variance by the mean to see how large that gap is.

```r
# Express the variance as a multiple of the mean
dispersion_ratio <- round(sample_var / sample_mean, 2)
dispersion_ratio
#> [1] 1.43
```

The variance is 1.43 times the mean. This extra spread, more than a Poisson allows, is called overdispersion. Lindero's actual hourly counts are noisier than the clean lambda = 4 picture suggested. Emails probably do not trickle in at one steady rate every hour: some hours are quiet mornings, and others catch a burst of complaints all at once.

Treat equidispersion as a claim to check, not a formula to assume. Test it against your data before you trust a Poisson model at all.

The widget below runs the same check on a different, simulated support inbox.

::widget count-dist {}

On the Poisson tab, the orange line is what a Poisson model expects at each count, and the grey bars are what that inbox actually produced. The bars run taller at zero and longer in the tail than the orange line predicts. That is the same overdispersion pattern you saw in Lindero's real 24 hours, here in a different inbox.

=== step === quiz
## Practice: pick the distribution, then its variance

Test everything so far on one more scenario.

Lindero opens a 30-minute daily live-chat window. Each day, roughly 40 chats come through that window, and each chat escalates to a manager independently with probability 0.05. Lindero logs how many chats get escalated. Which distribution does that daily escalation count follow, and does its variance have to equal its mean?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- This is a binomial: 40 is fixed before the window opens, and each of those 40 chats escalates independently with the same 0.05 probability. Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9, and those two do not have to match. ::ok Right. n = 40 is fixed, p = 0.05 is constant, and each chat's escalation is independent of the others, so this is Binomial(40, 0.05). Its mean is `40 * 0.05` = 2 and its variance is `40 * 0.05 * 0.95` = 1.9. The two do not match, and for a binomial they are not supposed to.
- This is a Poisson, because an escalation is rare: with only a 0.05 chance per chat, most days will see very few, which is exactly the shape a Poisson produces. ::no
- Whichever distribution this is, its variance has to equal its mean of 2, the way the Poisson's equidispersion worked out earlier. ::no This count is still a binomial with a fixed n = 40 and a constant p = 0.05, and its variance, `40 * 0.05 * 0.95` = 1.9, does not equal its mean, `40 * 0.05` = 2. A low probability per trial does not by itself make a count Poisson. The Poisson limit needs n to grow large and p to shrink toward 0 together, with n times p held fixed, and 40 trials is nowhere near that limit. Equidispersion, variance equal to mean, is a property of the Poisson, not a rule every count obeys.

=== step === tryit
## Your turn: the chance of at least one email

Lindero's inbox still runs at lambda = 4 emails an hour. What is the chance that at least one email arrives in a given hour? You already computed the piece you need: `dpois(0, lambda)`, the chance of a quiet hour with zero emails.

"At least one" is everything except a quiet hour, so subtract that quiet-hour chance from 1.

```r
# lambda is still 4, Lindero's inbox average emails per hour.
# Write the chance of at least one email: 1 minus the chance of
# zero emails, using dpois(0, lambda).
# One line. Press Check when you have it.
```
::check {"regex": "1\\s*-\\s*dpois[(]\\s*0\\s*,\\s*(lambda|4)\\s*[)]", "gate": true, "difficulty": "beginner", "ok": "Right: about 0.9817. At an average of 4 emails an hour, an hour with zero emails is rare, so at least one email is close to a sure thing.", "no": "Subtract the quiet-hour probability from 1: `1 - dpois(0, lambda)`."}
::solution
```r
# At least one email arrives whenever "zero emails" does not happen
p_at_least_one <- round(1 - dpois(0, lambda), 4)
p_at_least_one
#> [1] 0.9817
```

So about 98.2% of hours see at least one email. Hours with zero emails are the rare exception, matching the `dpois(0, lambda)` = 0.0183 chance you found earlier.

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

Checkout gave you a binomial, with a fixed n and a constant p. It has two separate formulas, `n * p` for the mean and `n * p * (1 - p)` for the variance, and the two never have to agree with each other.

The support inbox gave you a Poisson, with no fixed ceiling and one number, lambda, covering both the mean and the variance. That property is called equidispersion.

You also split that same inbox into 3600 one-second slots, which showed that the Poisson is not a separate idea. A binomial becomes a Poisson once n grows large and p shrinks small enough that `n * p` settles on a steady rate.

Use two tests from now on. First, ask whether the count has a fixed n and a constant p, which points to a binomial, or is open-ended at one steady rate, which points to a Poisson. Second, when you suspect a Poisson, check its equidispersion against real data instead of assuming it. Lindero's real 24 hours came back overdispersed, with a variance of 6.98 against a mean of 4.875.

Both `dbinom()` and `dpois()` give you the exact probability of one count in one line, with no table in the back of a book. Keep one habit: before you reach for either formula, ask what kind of count you are looking at.
