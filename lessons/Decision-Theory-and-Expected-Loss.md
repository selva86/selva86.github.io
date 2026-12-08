---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "3"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Statistical-and-Practical-Significance.html"
course_next: "Bayesian-A-B-Testing.html"
curriculum_id: "3.100.3"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 3: Decision Theory and Expected Loss"
catalog_blurb: "How to turn a test result and its costs into ship or hold."
description: "Driftwood's checkout test shows a real, significant lift, but a p-value cannot say ship or hold. Decision theory adds the costs and turns it into one number."
keywords: "decision theory, expected loss, loss function, cost of being wrong, Bayesian decision rule, posterior probability, ship or hold decision, A/B testing, prior, product analytics"
mathjax: false
webr: true
---

=== step === cover
## Decision Theory and Expected Loss

Today let's understand how to turn a test result into an actual ship or hold decision, using not just the result but what it costs Driftwood to get that decision wrong in each direction.

Driftwood is a subscription coffee delivery service. It just redesigned its checkout page and tested it against the old one: 2,000 shoppers saw the old checkout, another 2,000 saw the new one, and the metric that matters here is average order value, AOV for short, how much a shopper spends in one order.

The old checkout's AOV came out to $42.00. The new one came out to $43.50, $1.50 more per order.

Here's the same comparison as a chart, average order value for each version of the checkout.

::widget chart-plotter {"data":[{"x":"Old checkout","y":42.00},{"x":"New checkout","y":43.50}],"geoms":["bar"],"x":"checkout version","y":"average order value (dollars)"}

Look at those two bars. The new checkout brought in more per order. But that alone doesn't tell Driftwood whether to ship the new checkout to every shopper or hold it back. That is exactly the question this lesson answers.

=== step === concept
## Two actions, two states, and the cost of being wrong

A p-value or a confidence interval only answers one question: is the gap real, and roughly how big is it. For Driftwood's checkout test, that answer is z = 2.64, two-sided p = 0.0084: if the redesign truly changed nothing, a gap this large would show up in fewer than 1 test in 100.

But neither of those numbers tells Driftwood what to do next. That is where decision theory comes in. It adds two things a p-value never had: the actions Driftwood can actually take, and the cost of taking the wrong one.

An **action** is a choice available to Driftwood right now. Here there are exactly two: ship the new checkout to everyone, or hold it back and keep the old one.

A **state** is a fact about the world that Driftwood does not yet know for certain. Here there are also exactly two: either the true lift in AOV is positive, the redesign really does raise average order value, or it is zero or negative, the redesign does nothing, or even hurts.

A **loss function** is the cost of each action, under each state. Driftwood's own teams have already put dollar numbers on this:

| | True lift is positive | True lift is zero or negative |
|---|---|---|
| **Ship the redesign** | $0, the right call | $50,000, the cost of rolling the checkout back and the support load it creates |
| **Hold the redesign** | $20,000, the revenue Driftwood gives up until the next test window | $0, the right call |

Two things are worth noticing about that table. Being right costs nothing either way: the only costs sit on the two wrong call cells. And the two wrong call costs are not the same number, $50,000 against $20,000, and they do not need to be.

They differ because they are different kinds of cost. Shipping a checkout that is actually no better is a bounded, sunk cost: engineering spends real days reverting the change, and support fields the complaints in the meantime. Holding back a checkout that is actually better only delays the gain until the next test window, so that revenue is not lost for good, just pushed back.

Those costs do not need to be exact to be useful. They only need to be honest estimates from the people who would actually carry them: engineering and support for the ship side, finance for the hold side.

=== step === concept
## From the test statistic to a probability of being wrong

To put that loss function to use, Driftwood needs one more number: given the data, how likely is it that the true lift is actually zero or negative, the state where shipping is the wrong call?

Start from what the checkout test measured. Each arm had n = 2,000 shoppers, and the standard deviation of order value was $18.00 in both arms. That gives a standard error, SE, for the gap between the two arms' averages.

Here's that worked out in R, using the test's own counts.

```r
# Compute the standard error, the z-statistic and the one-sided probability that the true lift is zero or negative
n <- 2000
sd_aov <- 18.00
diff <- 43.50 - 42.00

se <- sqrt(2 * sd_aov^2 / n)
z <- diff / se
q <- pnorm(-z)

round(c(SE = se, z = z, q = q), 4)
#>     SE      z      q 
#> 0.5692 2.6352 0.0042 
```

SE comes out to $0.57. Dividing the $1.50 gap by that SE gives z = 2.64, matching the z cited a moment ago.

Now for the new number. `pnorm(-z)` reads off the area under a standard normal curve to the left of -2.64. That area is the probability that the true lift sits at zero or below, call it q. Here q = 0.0042: if Driftwood had to bet, there is less than half a percent chance the true lift is zero or negative.

That calculation treats the true lift itself as if it followed a Normal distribution centered at the observed $1.50 gap, with a standard deviation of $0.57, the same SE from the test. That is only valid under what's called a flat prior: no lean toward zero, or toward any other value, before the data came in. It is a simplification, and how much that costs Driftwood gets checked next.

=== step === widget
## Checking that approximation against an actual prior

That flat prior assumed nothing about the lift before the data came in. But Driftwood's team might reasonably start out skeptical of any checkout redesign, since most redesigns move the needle very little.

Here's a widget that shows what combining a real prior with data does to an estimate.

::widget bayes-update {}

The widget combines a **prior**, what you believed about the value before seeing any data, with a **likelihood**, what the data alone says, to get a **posterior**, what you believe after combining the two. It runs on its own generic example numbers, not Driftwood's, so after you have dragged its sliders, the same idea gets worked below using the checkout test's own numbers.

Drag the prior toward wide and low confidence, and the posterior slides to sit almost exactly where the data alone would put it. Drag it toward narrow and skeptical instead, and the posterior pulls toward the prior's own mean, more so the fewer data points there are.

Apply that same mechanic by hand to the checkout test. A flat, wide prior leaves the posterior sitting right at the data's own mean, $1.50, the same gap used a moment ago, giving the same q = 0.0042. A skeptical prior, centered at $0 with a standard deviation of $1, real doubt that the redesign does anything, pulls the posterior mean down to about $1.13 instead, and raises q to about 0.0110.

Either way, q stays small, well under 1%. Whether that is small enough to ship depends on weighing it against what being wrong actually costs Driftwood.

=== step === concept
## Turning a probability and two costs into one number

Driftwood now has everything its loss function needs: q = 0.0042, the chance the true lift is zero or negative, and the two costs, $50,000 for shipping wrong and $20,000 for holding wrong.

The **expected loss** of an action is its cost if it turns out to be wrong, weighted by how likely that wrong outcome actually is. Shipping is the wrong call only in the state where the true lift is zero or negative, which happens with chance q. Holding is the wrong call only in the state where the true lift is positive, which happens with chance 1 minus q.

Here's that worked out from the earlier q.

```r
# Compute the expected loss of shipping and of holding, and compare them
C_ship <- 50000
C_hold <- 20000

EL_ship <- q * C_ship
EL_hold <- (1 - q) * C_hold

round(c(EL_ship = EL_ship, EL_hold = EL_hold), 2)
#>  EL_ship  EL_hold 
#>   210.20 19915.92 
```

Shipping's expected loss is $210. Holding's is $19,916. The decision rule is simple: take the action with the lower expected loss. Here that is ship, and it is not close, $210 against $19,916.

That answer is not the same as "ship because the test was significant." It is ship because, once Driftwood's own costs are weighted by how likely each one actually is, holding back is the far more expensive mistake to risk.

=== step === quiz
## Quick check: does a skeptical prior change the decision

The skeptical prior dragged into the widget earlier raised q from 0.0042 to about 0.0110. Under that higher q, shipping's expected loss becomes 0.0110 times $50,000, about $550, and holding's becomes 0.9890 times $20,000, about $19,780.

Compare that to the flat prior's $210 and $19,916 from a moment ago. Which action does decision theory call for now, and does the choice of prior change the decision?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Hold the redesign, since the $20,000 cost of holding wrong is smaller than the $50,000 cost of shipping wrong. ::no
- It depends on which prior is right, the flat one or the skeptical one. ::no That compares one raw dollar cost to another, and treats a shift in prior as if it could decide things on its own. Neither a raw cost nor the choice of prior is the decision rule. The rule is the expected loss, each cost weighted by how likely it is, and here shipping's expected loss stays far below holding's under either prior: about $210 against $19,916 with a flat prior, about $550 against $19,780 with a skeptical one.
- Ship either way. Shipping's expected loss stays far below holding's under both priors. ::ok Right. The decision rule is the lower expected loss, not which raw number looks bigger and not which prior you personally find more convincing. The two costs here are lopsided enough that neither prior's q comes anywhere near flipping the comparison.

=== step === concept
## When the same arithmetic flips the decision

Driftwood ran a second test at the same time, on a B2B pricing change for its enterprise accounts, measured on monthly revenue per account. The old price averaged $420 a month per account, the new one $438, with n = 150 accounts per arm and a standard deviation of $140.

The same costs will not do here. Shipping a pricing change that turns out to be wrong risks compliance problems and lost enterprise accounts, which Driftwood's finance team puts at $500,000. Holding it back when it was actually a good change only costs a short delay, $5,000.

Here's the same SE, z, q and expected-loss steps run on these new counts and costs.

```r
# Run the same SE, z, q and expected-loss steps on the pricing test's counts and costs
n_price <- 150
sd_price <- 140
diff_price <- 438 - 420

se_price <- sqrt(2 * sd_price^2 / n_price)
z_price <- diff_price / se_price
q_price <- pnorm(-z_price)

C_ship_price <- 500000
C_hold_price <- 5000

EL_ship_price <- q_price * C_ship_price
EL_hold_price <- (1 - q_price) * C_hold_price

round(c(SE = se_price, z = z_price, q = q_price), 4)
#>      SE       z       q 
#> 16.1658  1.1135  0.1328 
round(c(EL_ship = EL_ship_price, EL_hold = EL_hold_price), 2)
#>  EL_ship  EL_hold 
#> 66377.60  4336.22 
```

The point estimate, $18 a month per account, still favors shipping, and z = 1.11 is in the same direction as the checkout test's. But q is much bigger here, 0.1328 against 0.0042, because 150 accounts per arm is a lot less data than 2,000 shoppers per arm, so the estimate is far less certain.

That bigger q, combined with the $500,000 cost of shipping wrong, pushes shipping's expected loss up to $66,378, well above holding's $4,336. Driftwood holds the pricing change, even though the raw result still points toward shipping.

=== step === widget
## Seeing both decisions side by side

Here are all four expected losses from the two tests, side by side.

::widget chart-plotter {"data":[{"x":"Checkout test","y":210,"fill":"Ship"},{"x":"Checkout test","y":19916,"fill":"Hold"},{"x":"Pricing test","y":66378,"fill":"Ship"},{"x":"Pricing test","y":4336,"fill":"Hold"}],"geoms":["bar"],"x":"test","y":"expected loss (dollars)"}

For the checkout test, the ship bar is the short one and the hold bar towers over it, so ship wins by a wide margin. For the pricing test, it flips: the ship bar is the tall one and the hold bar is short, so hold wins, also by a wide margin.

Same rule, both times, lower expected loss wins. What changed between the two tests was not the rule. It was how far apart the two costs sit, and how much data backed up the point estimate.

=== step === quiz
## Closing quiz: reading both Driftwood tests together

Driftwood has now run the same decision rule on two tests. The checkout test has q = 0.0042 and costs of $50,000 against $20,000. The pricing test has q = 0.1328 and costs of $500,000 against $5,000. The checkout test's p-value, 0.0084, is the smaller of the two tests' p-values.

Which result should Driftwood ship, and which should it hold, and why is the smaller p-value not what decided it?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Ship the checkout result and hold the pricing one, because shipping has the lower expected loss for the checkout test and holding has the lower expected loss for the pricing test. ::ok Right. Decision theory separates the two calls by expected loss, test by test. It never cared which test had the smaller p-value, only which action costs less once the chance of being wrong is weighted in.
- Act on the checkout test only, since its p-value, 0.0084, is the smaller of the two and therefore the more trustworthy result. ::no
- Hold the checkout result and ship the pricing one. ::no A smaller p-value says a result is less likely to be pure chance. It says nothing about what the two actions cost if you are wrong, and reversing the two calls does not fix that either. The checkout test's own numbers give shipping the far lower expected loss, $210 against $19,916, and the pricing test's own numbers give holding the far lower expected loss, $4,336 against $66,378.

=== step === tryit
## Your turn: a third Driftwood result

One more Driftwood test, a loyalty-program change measured on average monthly spend. The old program averaged $61.00 a month per customer, the new one $63.40, with n = 300 customers per arm and a standard deviation of $45.00. Shipping it wrong costs $10,000, engineering's estimate for the rollback. Holding it wrong costs $30,000, finance's estimate of the foregone spend.

Work out the decision the same way as the last two tests: standard error, z, q, and then the expected loss of each action.

```r
# The loyalty-program test: n = 300 per arm, average monthly spend
# $61.00 control vs $63.40 treatment, SD $45.00 both arms.
n_loy <- 300
sd_loy <- 45
diff_loy <- 63.40 - 61.00
C_ship_loy <- 10000
C_hold_loy <- 30000

# Compute se_loy, z_loy and q_loy = pnorm(-z_loy), the probability
# the true lift is zero or negative. Then compute EL_ship_loy and
# EL_hold_loy, and set decision to "ship" or "hold".
# Six lines. Press Check when you have them.
```
::check {"regex": "pnorm[(]-z_loy[)][\\s\\S]*decision\\s*<-\\s*\"(ship|hold)\"", "gate": true, "difficulty": "intermediate", "ok": "Right: q comes out to 0.2568, giving EL_ship_loy about $2,568 and EL_hold_loy about $22,296. Ship wins, even though this result alone, p = 0.51, would not have cleared significance on its own.", "no": "Add the same lines as the last two tests: se_loy <- sqrt(2 * sd_loy^2 / n_loy), then z_loy <- diff_loy / se_loy, then q_loy <- pnorm(-z_loy), then EL_ship_loy <- q_loy * C_ship_loy and EL_hold_loy <- (1 - q_loy) * C_hold_loy, and set decision to \"ship\" or \"hold\"."}
::solution
```r
# Compute se_loy, z_loy, q_loy, then the expected loss of shipping and of holding
se_loy <- sqrt(2 * sd_loy^2 / n_loy)
z_loy <- diff_loy / se_loy
q_loy <- pnorm(-z_loy)

EL_ship_loy <- q_loy * C_ship_loy
EL_hold_loy <- (1 - q_loy) * C_hold_loy
decision <- "ship"

round(c(SE = se_loy, z = z_loy, q = q_loy), 4)
#>     SE      z      q 
#> 3.6742 0.6532 0.2568 
round(c(EL_ship = EL_ship_loy, EL_hold = EL_hold_loy), 2)
#>  EL_ship  EL_hold 
#>  2568.15 22295.56 
decision
#> [1] "ship"
```

Ship wins here too: its expected loss, $2,568, comes in far below holding's, $22,296. That holds even though the loyalty test alone would not have cleared the usual 0.05 bar: its two-sided p-value is 0.51. Decision theory never needed the test to be significant. It only needs a probability of being wrong and the two costs of being wrong, and both of those exist regardless of where the p-value landed.

=== step === concept
## References

- [Sequential Tests of Statistical Hypotheses](https://doi.org/10.1214/aoms/1177731118) - Wald (1945), Annals of Mathematical Statistics 16(2), 117-186. The same decision-theoretic reasoning, two actions with a cost for being wrong in each direction, applied here to a single test instead of a sequence of them.
- The Foundations of Statistics - Savage (1954), John Wiley and Sons. The subjective-probability case for treating how likely you are to be wrong as a real input to a decision, not a side note to a point estimate.
- [The Bayesian Choice](https://link.springer.com/book/10.1007/0-387-71599-1) (2nd ed.) - Robert (2007), Springer. The standard reference for computing an expected loss from a posterior, the basis for the SE-to-expected-loss steps earlier in this lesson.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. On setting the cost of being wrong before a test runs, the practice this lesson carries forward.

=== step === complete
## What you can do now with decision theory and expected loss

A p-value or a confidence interval can tell Driftwood that a result is real. On its own, it cannot tell Driftwood what to do about it. Decision theory adds the two things a p-value never had: the actions actually available, and the cost of taking the wrong one in each direction.

Once those costs are on the table, the rule is one line: compute the expected loss of each action, its cost weighted by how likely it is to be the wrong call, and take whichever action has the lower one.

That one rule ran on two real Driftwood tests and gave two different answers. The checkout test shipped, $210 against $19,916, because the costs were lopsided enough that even a skeptical prior could not flip it. The pricing test held, $66,378 against $4,336, despite a positive point estimate, because 150 accounts per arm left far more uncertainty, and the cost of shipping wrong was a hundred times the cost of holding wrong.

Notice what decided each case. It was never which test had the smaller p-value. It was always the same two inputs: how likely you are to be wrong, and what each kind of wrong costs you.

The probability of being wrong, q, was computed here from a flat prior, a simplification. The next natural step is making that probability itself more rigorous, computed from an explicit prior instead of assumed flat.
