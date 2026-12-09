---
title: "Heterogeneous Treatment Effects Lesson 3: Uplift Modelling"
catalog_blurb: "Why ranking customers by predicted uplift beats ranking by predicted purchase probability."
description: "BrightCart's discount email lifts conversion 19.8 points on average, but ranking by predicted uplift turns a $2,714 loss into a $1,200 profit on one budget."
keywords: "uplift modeling, T-learner, heterogeneous treatment effects, Qini curve, treatment effect, incremental conversions, persuadables, lost cause, sure thing, causal inference, targeting, A/B testing"
post_type: "LESSON"
curriculum_id: "3.70.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "3"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Causal-Forests-and-Honest-Estimation.html"
course_prev: "Subgroup-Analysis-and-Pre-Specification.html"
---

=== step === cover
## Uplift Modelling

Today let's understand uplift modelling: finding out how much a treatment changes a person, rather than how likely that person already was to act.

BrightCart, an online grocery delivery service, wanted to know whether a 15% discount code was worth sending out. So they ran a one time email test on 6,000 customers. BrightCart picked 3,000 of them at random and emailed them the discount code, the treatment group. The other 3,000 received nothing, the control group. BrightCart tracked both groups for seven days to see who placed an order.

The control group converted at 28.4%. The treatment group converted at 48.2%, a lift of 19.8 percentage points. That looks like a clean win for the email.

But that is only the average effect across all 6,000 customers, and an average can hide as much as it reveals. Some customers barely reacted to the discount, while others reacted a great deal. Telling those two kinds of customer apart, one at a time, is worth far more than the one shared number above.

The widget below is a first look at that idea: a chart that ranks customers by how much you predict a treatment will change them, and shows what that ranking is worth.

::widget uplift-curve {}

That is the Qini curve. It ranks customers by predicted uplift, treats them from the top of that ranking down, and shows how many extra conversions that ranking wins compared with treating people at random.

=== step === concept
## What uplift means: the gap between treated and untreated

BrightCart recorded more than who got the email and who bought. For each of the 6,000 customers, they also tracked one number: order_rate, each customer's average number of orders per week over the trailing eight weeks. Most customers order between 0 and 8 times a week, and order_rate is the one feature you use to tell them apart here.

Pick two customers by their order_rate, and compare their true chance of buying under each arm of the test: the discount email (treated) and no email (untreated). A customer at order_rate 0 buys 10.91% of the time with no email, and 15.65% of the time with the email. A customer at order_rate 2 buys 26.89% of the time with no email, and 61.89% of the time with the email.

Here are those same two customers' numbers, computed directly.

```r
# Simulate BrightCart's 6,000-customer test: order_rate for each customer, a
# random 3,000/3,000 split into treatment and control, and each customer's
# TRUE purchase probability under both arms (used here only to check the model)
set.seed(614)
n <- 6000
order_rate <- rpois(n, lambda = 2)        # average weekly orders, mostly 0 to 8
treat <- sample(rep(0:1, each = n / 2))   # 3,000 treatment, 3,000 control, randomly assigned

true_p0 <- plogis(-2.1 + 0.55 * order_rate)               # TRUE probability of buying, untreated
true_tau <- 0.35 * exp(-((order_rate - 2)^2) / 2)         # TRUE uplift, peaks at order_rate 2
true_p1 <- true_p0 + true_tau                             # TRUE probability of buying, treated

y <- rbinom(n, 1, ifelse(treat == 1, true_p1, true_p0))   # the outcome BrightCart actually observes
df <- data.frame(order_rate, treat, true_p0, true_p1, true_tau, y)

# The two customers above, order_rate 0 and order_rate 2
cust0 <- df[df$order_rate == 0, c("true_p0", "true_p1", "true_tau")][1, ]
cust2 <- df[df$order_rate == 2, c("true_p0", "true_p1", "true_tau")][1, ]
two_customers <- round(rbind(cust0, cust2), 4)
rownames(two_customers) <- c("order_rate = 0", "order_rate = 2")
two_customers
#>                true_p0 true_p1 true_tau
#> order_rate = 0  0.1091  0.1565   0.0474
#> order_rate = 2  0.2689  0.6189   0.3500
```

Subtract treated minus untreated for each customer: 0.1565 minus 0.1091 is 0.0474, about 4.7 percentage points, for the order_rate 0 customer. 0.6189 minus 0.2689 is 0.35, 35.0 percentage points, for the order_rate 2 customer.

That gap has a name: a customer's uplift, written tau(x), where x stands for everything you know about that customer, here just their order_rate. tau(x) is the probability that customer buys if treated, minus the probability that same customer buys if not treated: tau(x) = P(buy, treated, x) minus P(buy, untreated, x).

The gap shows what neither treated number can show alone. 15.65% and 61.89% are both ordinary conversion rates, and neither looks alarming by itself. But the SIZE of the gap differs wildly between the two customers: 4.7 points against 35.0 points. The email moved the order_rate 2 customer far more than the order_rate 0 customer, and you can see that only in the gap, not in either treated number.

=== step === concept
## The three kinds of customer BrightCart's test produced

One customer was just one data point. Group all 6,000 customers by order_rate into four bands, and the same pattern that showed up for two customers shows up across the whole population.

Compute each group's true baseline rate, treated rate and uplift the same way.

```r
# Group BrightCart's 6,000 customers by order_rate and show each group's TRUE
# baseline rate, treated rate and uplift (tau), straight from the simulation
grp <- cut(df$order_rate, breaks = c(-1, 0, 2, 4, Inf), labels = c("0", "1-2", "3-4", "5+"))
baseline <- tapply(df$true_p0, grp, mean)
treated  <- tapply(df$true_p1, grp, mean)
tau      <- tapply(df$true_tau, grp, mean)
n_grp    <- as.integer(table(grp))

summary_tab <- data.frame(order_rate = levels(grp), baseline = round(baseline, 3),
                           treated = round(treated, 3), tau = round(tau, 3), n = n_grp)
print(summary_tab, row.names = FALSE)
#>  order_rate baseline treated   tau    n
#>           0    0.109   0.156 0.047  833
#>         1-2    0.222   0.503 0.281 3237
#>         3-4    0.437   0.591 0.154 1614
#>          5+    0.707   0.709 0.003  316
```

Four groups, four different stories.

The 833 customers with order_rate 0 barely order from BrightCart. Their baseline rate is already low at 10.9%, and the email lifts it only to 15.6%, a tau of 4.7 points. Sending them the discount costs money and wins almost nothing back. This customer type is a lost cause: someone the treatment will not change much either way.

The 3,237 customers with order_rate 1 or 2 tell the opposite story. Their baseline is a modest 22.2%, but the email more than doubles it, to 50.3%, a tau of 28.1 points. This is the customer type a discount is for: a persuadable, someone on the fence who the treatment pushes over.

The 1,614 customers with order_rate 3 or 4 are persuadable too, but they move less sharply than the order_rate 1-2 group. Their baseline is already higher, 43.7%, and the email adds 15.4 points on top of it, taking them to 59.1%.

The 316 customers with order_rate 5 or more barely need persuading. Their baseline is already 70.7%, and the email adds almost nothing, a tau of 0.3 points, taking them to 70.9%. This customer type is a sure thing: they were always going to order from BrightCart this week, discount or not.

Uplift modelling always has to watch for a fourth type, even though BrightCart's test did not turn one up. A sleeping dog is a customer whose tau is NEGATIVE: someone the treatment pushes away from buying. None of the four order_rate groups above shows a negative tau, so this test has no sleeping dogs in it. But the possibility is as real as the other three, and it is exactly why computing tau matters: a customer's treated number alone would never tell you a treatment was hurting them.

=== step === quiz
## Quick check: spotting a customer's uplift type

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- A lost cause: their baseline conversion rate is too low for a discount to matter. ::no
- A persuadable: 71% with the email is a strong conversion rate. ::no
- A sure thing: a baseline that is already 70%, with a tau of only 1 point on top. ::ok Right. This customer converts at 70% with no email, and the email adds only 1 point on top. A big baseline with a tiny tau is exactly what a sure thing looks like: they were always going to buy.
- A sleeping dog: the email seems to be making things worse. ::no Only one type fits a customer who converts at 70% without the email and 71% with it. A lost cause needs a LOW baseline, which rules it out here. A sleeping dog needs a NEGATIVE tau, which rules that out too, since tau is a small but positive 1 point. Calling this customer a persuadable means reading the 71% treated number alone as a win, when almost all of that 71% would have happened without the email anyway. A high baseline with a tiny positive tau is a sure thing.

Suppose a different BrightCart customer converts at 70% without the email, and 71% with it. Which type are they?

=== step === concept
## Estimating uplift with two models: the T-learner

Every number so far has come from the TRUE uplift, the tau(x) function used to simulate BrightCart's test. In a real business, nobody has access to that function. BrightCart has only what it observed: which customers got the email (treat), each customer's order_rate, and whether they bought (y). BrightCart never sees the true tau that generated y.

So can you recover something close to tau(x), using only y, treat and order_rate, the three things BrightCart has? You can, and the simplest way is a T-learner.

A T-learner fits two separate models, one for each arm of the test. Fit a logistic regression of y on order_rate using only the 3,000 treated customers, and that gives p1_hat(x), an estimate of the probability a customer with order_rate x buys IF treated. Fit the same kind of model using only the 3,000 control customers, giving p0_hat(x), an estimate of the probability that same customer buys if NOT treated.

Subtract the two, tau_hat(x) = p1_hat(x) minus p0_hat(x), and that subtraction is the T-learner's estimate of uplift. The T stands for "two", one model per arm.

Fit the two models, one per arm, and read off tau_hat at a few values of order_rate.

```r
# A T-learner: one logistic regression fit on the treated rows, one on the
# control rows, then subtract their predictions to estimate tau_hat(x)
m1 <- glm(y ~ order_rate, data = df[df$treat == 1, ], family = binomial)
m0 <- glm(y ~ order_rate, data = df[df$treat == 0, ], family = binomial)
round(coef(m1), 3)
#> (Intercept)  order_rate 
#>      -1.056       0.501 
round(coef(m0), 3)
#> (Intercept)  order_rate 
#>      -2.207       0.574 

newx <- data.frame(order_rate = c(0, 2, 4, 6, 8))
tau_hat_new <- predict(m1, newx, type = "response") - predict(m0, newx, type = "response")
print(data.frame(order_rate = newx$order_rate, tau_hat = round(tau_hat_new, 3)), row.names = FALSE)
#>  order_rate tau_hat
#>           0   0.159
#>           2   0.229
#>           4   0.199
#>           6   0.100
#>           8   0.035
```

The treated model, m1, has an intercept of -1.056 and an order_rate coefficient of 0.501. The control model, m0, has an intercept of -2.207 and an order_rate coefficient of 0.574. Neither model's coefficients mean much by themselves, because they sit on the logistic scale. Subtract the two models' predictions to see what they produce.

Read down the tau_hat column: 0.159 at order_rate 0, climbing to a peak of 0.229 at order_rate 2, then falling back to 0.199, 0.100, and 0.035 by order_rate 8. The estimate rises, then falls, and peaks in the order_rate 1 to 2 region, the same region where the persuadables sit. The T-learner found that shape from y, treat and order_rate alone.

The T-learner never saw the Gaussian-shaped tau(x) that generated BrightCart's outcomes, so its numbers do not match that curve point for point. But it gets the shape that matters for a targeting decision right: which customers sit near the peak, and which sit near either tail.

=== step === concept
## Two rankings, two different top tens

Put the T-learner to use the way BrightCart would: picking who to target. You can rank BrightCart's 6,000 customers in two different ways.

Most teams reach for the first way by default: rank every customer by their predicted purchase probability, p1_hat(x), the T-learner's estimate of how likely they are to buy IF they get the email. Send the discount to whoever is most likely to buy. That sounds reasonable. It is also the wrong question.

The second way is to rank every customer by tau_hat(x), the T-learner's estimate of how much the email changes them. Send the discount to whoever the T-learner predicts the email will help most, regardless of how likely they already were to buy on their own.

Take the top 600 customers, 10% of the 6,000, by each ranking, and compare the two groups: how many customers do the rankings agree on, and how different are the groups on average?

```r
# Score EVERY customer with both models: predicted purchase probability if
# treated (p1_hat), if untreated (p0_hat), and the T-learner's own tau_hat
df$p1_hat <- predict(m1, newdata = df, type = "response")
df$p0_hat <- predict(m0, newdata = df, type = "response")
df$tau_hat <- df$p1_hat - df$p0_hat

# Top 600 (10%) by predicted purchase probability, and top 600 by predicted uplift
top_outcome <- order(df$p1_hat, decreasing = TRUE)[1:600]
top_uplift  <- order(df$tau_hat, decreasing = TRUE)[1:600]

length(intersect(top_outcome, top_uplift))   # customers the two rankings agree on
#> [1] 0
round(c(order_rate = mean(df$order_rate[top_outcome]), true_tau = mean(df$true_tau[top_outcome])), 3)
#> order_rate   true_tau 
#>      4.785      0.024 
round(c(order_rate = mean(df$order_rate[top_uplift]), true_tau = mean(df$true_tau[top_uplift])), 3)
#> order_rate   true_tau 
#>       2.00       0.35 
```

Zero. The two rankings share zero customers, so the top 600 by predicted purchase probability and the top 600 by predicted uplift are entirely different groups of people.

Look at who is in each group. The group ranked by predicted purchase probability averages order_rate 4.78, and a TRUE tau of 0.024, 2.4 points. These are mostly the order_rate 5-and-up sure things: customers who were always going to buy, discount or not. Targeting them wins almost nothing extra, because the email barely changes what they do.

The group ranked by predicted uplift averages order_rate 2.0, and a TRUE tau of 0.35, 35 points. That is the order_rate 1-2 persuadables, almost exactly. These are the customers the discount moves.

Ranking by predicted purchase probability and ranking by predicted uplift are not two slightly different ways of finding the same good customers. They are two different answers, pointing at two different groups of people. One finds customers who were going to buy anyway. The other finds customers the discount can change.

=== step === widget
## What the wrong ranking costs BrightCart

To turn this into a business decision, you need two more numbers: what it costs to target a customer, and what an incremental sale is worth. Suppose it costs BrightCart $5 to send the discount code to one customer, and each INCREMENTAL sale, a sale that would not have happened without the email, is worth $20 in margin. BrightCart budgets for 600 customers either way: the top 600 by predicted purchase probability, and the top 600 by predicted uplift.

Compute each policy's incremental sales, using the TRUE tau of the people it selected, and the dollar result that follows.

```r
# $5 to target a customer, $20 margin per incremental sale, 600 customers
# targeted either way: only WHICH 600 customers changes
incr_outcome <- round(sum(df$true_tau[top_outcome]), 1)   # TRUE incremental sales, outcome-ranked
incr_uplift  <- round(sum(df$true_tau[top_uplift]), 1)    # TRUE incremental sales, uplift-ranked
cost <- 600 * 5
rev_outcome <- incr_outcome * 20
rev_uplift  <- incr_uplift * 20
result <- data.frame(
  policy = c("Ranked by predicted purchase probability", "Ranked by predicted uplift"),
  incremental_sales = c(incr_outcome, incr_uplift),
  cost = c(cost, cost),
  revenue = c(rev_outcome, rev_uplift),
  net = c(rev_outcome - cost, rev_uplift - cost)
)
print(result, row.names = FALSE)
#>                                    policy incremental_sales cost revenue   net
#>  Ranked by predicted purchase probability              14.3 3000     286 -2714
#>                Ranked by predicted uplift             210.0 3000    4200  1200
```

Targeting the outcome-ranked group, the top 600 by predicted purchase probability, wins 14.3 incremental sales. At $20 margin each, that is $286 of extra revenue, against $3,000 spent sending the emails. Net result: a $2,714 LOSS.

Targeting the uplift-ranked group instead, the top 600 by predicted uplift, wins 210 incremental sales. At $20 margin each, that is $4,200 of extra revenue, against the same $3,000 cost. Net result: a $1,200 PROFIT.

Same budget, same number of customers targeted, same discount. The only thing that changed is which 600 customers got picked. The widget below lays out that comparison the way BrightCart's targeting report would show it.

::widget styled-table {"cols":["Policy","Incremental sales","Cost","Net result"],"rows":[["Ranked by predicted purchase probability",14.3,3000,"-$2,714"],["Ranked by predicted uplift",210,3000,"$1,200"]],"formats":{"Cost":"dollar","Incremental sales":"1dp"},"title":"Targeting 600 customers, two different ways","note":"$5 to target each customer, $20 margin per incremental sale."}

Toggle to the report view above to see the two net results the way a targeting memo would present them: one policy a loss, the other a profit, from the same budget.

=== step === widget
## Reading BrightCart's Qini curve

Targeting the top 10% is not the only choice BrightCart could make. Target the top 5%, the top 50%, or everyone, and the number of extra sales won changes every time. A chart that shows that whole relationship at once, extra sales won against the fraction of customers targeted, has a name: the Qini curve.

To build it, rank all 6,000 customers by tau_hat, highest to lowest, the same ranking you used for the uplift-ranked group. Then, moving down that ranked list, keep a running total of the TRUE incremental sales among everyone targeted so far, and read that running total off at a few fractions targeted.

```r
# Rank everyone by tau_hat, then track the running total of TRUE incremental
# sales as more and more of the ranked list gets targeted
ord <- order(df$tau_hat, decreasing = TRUE)
cum_incr <- cumsum(df$true_tau[ord])
total_incr <- round(sum(df$true_tau), 1)
frac <- seq_len(n) / n

targets <- c(0.10, 0.25, 0.50, 0.75, 1.00)
idx <- sapply(targets, function(f) which.min(abs(frac - f)))
qini_tab <- data.frame(fraction_targeted = targets,
                        cumulative_incremental = round(cum_incr[idx], 1),
                        pct_of_total = round(100 * cum_incr[idx] / total_incr, 1))
print(qini_tab, row.names = FALSE)
#>  fraction_targeted cumulative_incremental pct_of_total
#>               0.10                  210.0         17.5
#>               0.25                  525.0         43.8
#>               0.50                  859.4         71.7
#>               0.75                 1141.9         95.3
#>               1.00                 1198.8        100.0
total_incr
#> [1] 1198.8
```

Read the table. At 10% targeted, 600 customers, the running total is 210.0 incremental sales, 17.5% of the 1,198.8 total incremental sales available across all 6,000 customers. At 50% targeted, the running total has climbed to 859.4, 71.7% of the total. By the time every customer is targeted, 100%, the running total reaches the full 1,198.8, which makes sense: targeting everyone wins every incremental sale there is to win.

Now compare that against random targeting. Target a random 10% of customers instead of ranking them, and on average you win only 10% of the total incremental sales, not 17.5%. Target a random 50%, and you win only 50%, not 71.7%.

Random targeting traces a straight diagonal line: the fraction of incremental sales won always equals the fraction of customers targeted. Ranking by tau_hat beats that diagonal at every fraction, because it puts the persuadables at the front of the line and the sure things and lost causes toward the back.

The widget below draws that comparison, model versus random targeting, on a separate illustration, not on BrightCart's 6,000 customers.

::widget uplift-curve {}

Toggle between "Uplift model" and "Random targeting" above. The model's curve bulges above the random diagonal at every fraction, the same kind of gap you just measured directly in BrightCart's numbers: 17.5% instead of 10% at the 10% mark, and 71.7% instead of 50% at the 50% mark.

=== step === quiz
## Quick check: targeting by uplift versus by conversion rate

BrightCart is deciding between targeting the top 20% of customers by predicted uplift, or the top 20% by predicted purchase probability. The uplift-ranked group's average purchase probability is LOWER than the outcome-ranked group's. What happens to incremental conversions?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The two groups win about the same number of incremental conversions. ::no
- The uplift-ranked group wins fewer incremental conversions, since its customers are less likely to buy overall. ::no
- The uplift-ranked group wins more incremental conversions, even though its average purchase probability is lower. ::ok Right. The Qini curve ranks by tau_hat, not by purchase probability. It sits above the random diagonal because it puts the persuadables at the front, and the email moves them far more, even when their raw probability of buying is lower than that of the sure things.
- There is no way to tell without knowing the cost of targeting and the margin per sale. ::no Cost and margin decide whether a policy turns a PROFIT. This question is about incremental conversions, not dollars, and the Qini curve answers it without either number. Answering equal or fewer conversions makes the same mistake: judging the uplift-ranked group by how likely its customers are to buy overall, rather than by how much the email changes them. A lower average purchase probability can still come with a HIGHER average uplift, which is exactly what the persuadables at BrightCart show.

=== step === tryit
## Your turn: scoring a new customer

m1 and m0 still hold the two models fit on BrightCart's data. BrightCart is about to sign up a new customer who was not part of the test: they order, on average, 1 time a week, order_rate = 1. BrightCart's rule is to target anyone whose tau_hat comes out above 0.15.

Compute tau_hat for this new customer, and decide whether BrightCart should target them.

```r
# m1 and m0 still hold the fitted T-learner models from this page
# A new customer with order_rate = 1, not part of BrightCart's original test

# Build a one-row data frame for the new customer, with order_rate set to 1.
# Predict their probability of buying if treated with predict(m1, ..., type = "response").
# Predict their probability of buying if untreated with predict(m0, ..., type = "response").
# Subtract the two into tau_hat_new, and compare it against 0.15.
# Press Check when you have all four.
```
::check {"regex": "(?=[\\s\\S]*predict[(]\\s*m1)(?=[\\s\\S]*predict[(]\\s*m0)(?=[\\s\\S]*-)", "gate": true, "difficulty": "intermediate", "ok": "Right: tau_hat comes out to about 0.201, above the 0.15 bar, so BrightCart should target them.", "no": "Build the new customer with newcust <- data.frame(order_rate = 1), then predict(m1, newcust, type = \"response\") minus predict(m0, newcust, type = \"response\")."}
::solution
```r
# Fill in: a new customer at order_rate = 1, and the T-learner's tau_hat for them
newcust <- data.frame(order_rate = 1)
p1_new <- predict(m1, newcust, type = "response")
p0_new <- predict(m0, newcust, type = "response")
tau_hat_new <- unname(p1_new - p0_new)
round(tau_hat_new, 3)
#> [1] 0.201
```

tau_hat for this new customer comes out to 0.201, comfortably above BrightCart's 0.15 bar. So yes, this customer gets the discount code. They are not especially likely to buy, since order_rate 1 is a modest number on its own. The T-learner estimates that the email will change their behaviour by about 20 percentage points, squarely in persuadable territory, and that is why they qualify.

=== step === concept
## References

- [Real-World Uplift Modelling with Significance-Based Uplift Trees](https://www.stochasticsolutions.com/pdf/sig-based-up-trees.pdf) - Radcliffe, N.J. and Surry, P.D. (2011), Stochastic Solutions. Uplift trees and the Qini measure, from the practitioner who popularised ranking customers by predicted lift instead of predicted response.
- [Metalearners for Estimating Heterogeneous Treatment Effects using Machine Learning](https://doi.org/10.1073/pnas.1804597116) - Kunzel, S.R., Sekhon, J.S., Bickel, P.J. and Yu, B. (2019), PNAS. The T-learner used in this lesson, alongside the S-learner and X-learner it is usually compared against.
- [Decision Trees for Uplift Modeling with Single and Multiple Treatments](https://doi.org/10.1007/s10115-011-0434-0) - Rzepakowski, P. and Jaroszewicz, S. (2012), Knowledge and Information Systems. Uplift trees that split directly on the treatment effect, rather than fitting two separate models and subtracting.
- [Causal Inference and Uplift Modelling: A Review of the Literature](https://proceedings.mlr.press/v67/gutierrez17a.html) - Gutierrez, P. and Gerardy, J-Y. (2017), JMLR Workshop and Conference Proceedings. A survey connecting uplift modelling to the wider causal inference literature.
- [uplift: Uplift Modeling](https://www.rdocumentation.org/packages/uplift) - Guelman, L. CRAN package documentation. T-learner style uplift random forests and the Qini coefficient, implemented directly in R.

=== step === complete
## Modelling the effect, not the outcome

You now know what uplift modelling adds that modelling the outcome alone never can: it tells you how much a treatment changes a person, not just how likely that person was to act anyway.

BrightCart's test made that difference worth real money. Ranking 600 customers by predicted purchase probability won 14.3 incremental sales and lost $2,714. Ranking 600 customers by predicted uplift instead won 210 incremental sales and made $1,200, on the same budget.

Nothing about the discount changed. The only thing that changed was which customers got it: persuadables instead of sure things.

A T-learner got you there with two ordinary logistic regressions, one per arm, subtracted. The next question is how far to trust that subtraction. A single model can estimate a customer's uplift while also knowing when its estimate is shaky.
