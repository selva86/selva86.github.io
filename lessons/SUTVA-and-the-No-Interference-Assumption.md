---
title: "Interference and Network Effects Lesson 1: SUTVA and the No Interference Assumption"
catalog_blurb: "Why a fair A/B test can still mislead when visitors share a limited resource."
description: "FreshNow's flash sale gives two different answers for one banner, a 4.4-point lift measured and a 6.5-point lift true, from 1,000 visitors sharing 40 sofas."
keywords: "SUTVA, no interference assumption, potential outcomes, A/B testing, interference bias, cluster randomisation, intraclass correlation, design effect, effective sample size, experiment design"
post_type: "LESSON"
curriculum_id: "3.60.1"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "1"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_next: "Cluster-Randomisation.html"
course_prev: ""
---

=== step === cover
## SUTVA and the No Interference Assumption

Today let's understand SUTVA, the assumption nearly every A/B test relies on without ever stating it out loud, and what happens to your results when it quietly breaks.

FreshNow is an online furniture retailer running a one-day flash sale on one sofa model, 40 units in stock. On the day of the sale, 1,000 visitors land on the page. FreshNow randomly shows 473 of them a free-assembly banner, the treatment it wants to test, and leaves the other 527 without it.

Here is what FreshNow finds when it simply compares the two groups' purchase rate. The banner looks like it lifted purchases by only 4.4 percentage points. But run the SAME 1,000 visitors through a version of the sale where every sofa anyone wanted was actually in stock, and the banner's real lift comes out at 6.5 percentage points.

The bar chart below puts those two numbers side by side.

::widget chart-plotter {"data":[{"x":"Measured, 40 sofas in stock","y":4.4},{"x":"True, stock unlimited","y":6.5}],"x":"scenario","y":"lift_in_points","geoms":["bar"]}

Same 1,000 visitors, same banner, two different answers: 4.4 points measured, 6.5 points true.

=== step === concept
## A visitor's two potential outcomes, and the one the test actually shows you

FreshNow is an online furniture retailer running a one-day flash sale on one sofa model, with 40 units in stock. Of the 1,000 visitors who land on the sale page that day, 473 are randomly shown a free-assembly banner and the remaining 527 are not. The banner is the treatment FreshNow wants to test: does promising free assembly make a visitor more likely to buy the sofa?

Take one visitor in this data, visitor 29. Visitor 29 lands in the control group, so they never see the banner. FreshNow's data shows that visitor 29 does buy the sofa.

Statisticians write this kind of outcome as a **potential outcome**: the result a visitor would produce UNDER one specific assignment. Visitor 29's outcome under no banner is written Y_29(no banner) = 1, where 1 means bought and 0 means did not buy.

But there is a second number for visitor 29 that FreshNow's test can never show you: what would visitor 29 have done if they HAD seen the banner? Call that Y_29(banner). Visitor 29 was never shown it, so Y_29(banner) is never observed. Not zero, not unknown in the sense of being looked up somewhere, just never produced.

This is true of every visitor, not only visitor 29. Each one has two potential outcomes, one for seeing the banner and one for not, and FreshNow's test reveals exactly one of the two for every visitor, never both. This is the **fundamental problem of causal inference**, and it exists before any assumption about OTHER visitors even enters the picture.

Press Run to build FreshNow's 1,000-visitor data and look at visitor 29's own row.

```r
# Build FreshNow's 1,000-visitor flash sale day: who saw the banner, and who would have bought
set.seed(42)
n <- 1000
arm <- rbinom(n, 1, 0.5)                                   # 1 = shown the banner (treated), 0 = not (control)
would_buy <- rbinom(n, 1, ifelse(arm == 1, 0.10, 0.04))     # would this visitor buy, if stock were unlimited
sale <- data.frame(visitor = 1:n, arm = arm, would_buy = would_buy)

sale[29, ]
#>    visitor arm would_buy
#> 29      29   0         1
```

Visitor 29's row shows arm = 0 (control) and would_buy = 1. That single row is Y_29(no banner), the only potential outcome FreshNow's test will ever reveal for this visitor.

=== step === concept
## The no-interference assumption, stated precisely

**SUTVA** stands for the Stable Unit Treatment Value Assumption, and nearly every statistical test you run, a t-test, a chi-square test, an A/B test, relies on it quietly in the background. SUTVA has two parts. The first says there is only one version of each treatment level, so the banner means the same banner for every visitor who sees it. The second part, the one this lesson is about, is called **no interference**.

No interference says a visitor's own potential outcome should depend only on their OWN assignment, and nothing about anyone else's. Written in potential-outcome notation, for visitor i, with z_1 through z_n standing for the assignment given to every one of the 1,000 visitors:

\[ Y_i(z_1, \ldots, z_n) = Y_i(z_i) \]

In plain words: the left side starts out letting visitor i's outcome depend on everyone's assignment, z_1 through z_n, including all 999 other visitors. No interference says all of that extra dependence drops out, leaving only z_i, visitor i's own assignment.

Why does this matter? Without it, "the effect of the banner on visitor i" stops being one well-defined number. It could come out differently depending on how the other 999 visitors happened to be assigned. No interference is what collapses that back down to a single, answerable question: would this one visitor have behaved differently had they personally seen the banner?

=== step === concept
## Where FreshNow's own test breaks it

FreshNow's own sale breaks exactly this. Sell the 40 sofas off in the order visitors arrive, and watch what happens right around the moment the stock runs out.

Press Run to add the sale, in order, and look at the two visitors sitting at the edge of the stockout.

```r
# Sell the 40 sofas in visitor order; add actual_buy and the running stock count
stock <- 40
actual_buy <- integer(n)
stock_left <- integer(n)
for (i in 1:n) {
  if (would_buy[i] == 1 && stock > 0) {
    actual_buy[i] <- 1
    stock <- stock - 1
  }
  stock_left[i] <- stock
}
sale$actual_buy <- actual_buy
sale$stock_left <- stock_left

sale[c(654, 660), ]
#>     visitor arm would_buy actual_buy stock_left
#> 654     654   1         1          1          0
#> 660     660   0         1          0          0
```

Visitor 654 is treated, saw the banner, and wanted to buy. There is still one sofa left when they arrive, so actual_buy is 1: they get it, and stock_left drops to 0. Visitor 660 is control, never saw the banner, and also wanted to buy. By the time visitor 660 arrives, though, there is nothing left. They would have bought a sofa if one had been there, but FreshNow's data records them as a non-buyer.

Visitor 660 wanted the sofa for reasons that have nothing to do with the banner, since they were never shown it. The only reason they walk away empty-handed is that visitor 654, and everyone else ahead of them in line, bought first. So visitor 660's own outcome now depends on visitor 654's assignment and purchase, not just on visitor 660's own. Written as Y_660(z_660), that outcome is no longer fixed by z_660 alone: it also depends on z_654 and on every other visitor's chance to buy before the stock ran out. No interference has failed.

=== step === concept
## Simulating the sale twice: unlimited sofas, and 40

The data already holds both versions of the sale. would_buy is what each visitor would do if every sofa anyone wanted was in stock: it only depends on a visitor's own arm, so it respects no interference by construction. actual_buy is what the 40-unit cap actually allowed, the version where visitor 660 loses out because of visitor 654. Compare the purchase rate by arm under each.

Press Run to compute both rates, by arm, and the lift each one gives.

```r
# Compare would_buy (unlimited) against actual_buy (40-unit cap), by arm
rates <- data.frame(
  arm = c("control", "treated"),
  would_buy_rate  = c(mean(sale$would_buy[sale$arm == 0]),  mean(sale$would_buy[sale$arm == 1])),
  actual_buy_rate = c(mean(sale$actual_buy[sale$arm == 0]), mean(sale$actual_buy[sale$arm == 1]))
)
rates$would_buy_rate  <- round(100 * rates$would_buy_rate, 1)
rates$actual_buy_rate <- round(100 * rates$actual_buy_rate, 1)
rates
#>       arm would_buy_rate actual_buy_rate
#> 1 control            3.4             1.9
#> 2 treated            9.9             6.3

true_lift  <- rates$would_buy_rate[rates$arm == "treated"]  - rates$would_buy_rate[rates$arm == "control"]
naive_lift <- rates$actual_buy_rate[rates$arm == "treated"] - rates$actual_buy_rate[rates$arm == "control"]
c(true_lift = true_lift, naive_lift = naive_lift)
#>  true_lift naive_lift 
#>        6.5        4.4 
```

Under the idealised, unlimited-stock version, treated visitors buy at 9.9% and control visitors at 3.4%, a true lift of 6.5 percentage points. That is the number FreshNow actually wants: how much the banner, on its own, changes a visitor's chance of buying.

Under the real, 40-unit-capped version, the same 1,000 visitors buy at 6.3% treated and 1.9% control, for a naive lift of only 4.4 points. That is the number a simple treated-versus-control comparison hands back once the stock runs out, and it is 2.1 points short of the truth.

=== step === widget
## Watching the sofas run out, treated against control

The chart below tracks how many sofas each arm has actually bought, every 100 visitors, across the whole day.

::widget chart-plotter {"data":[{"x":100,"y":5,"fill":"treated"},{"x":100,"y":2,"fill":"control"},{"x":200,"y":11,"fill":"treated"},{"x":200,"y":2,"fill":"control"},{"x":300,"y":15,"fill":"treated"},{"x":300,"y":3,"fill":"control"},{"x":400,"y":17,"fill":"treated"},{"x":400,"y":4,"fill":"control"},{"x":500,"y":21,"fill":"treated"},{"x":500,"y":5,"fill":"control"},{"x":600,"y":26,"fill":"treated"},{"x":600,"y":8,"fill":"control"},{"x":700,"y":30,"fill":"treated"},{"x":700,"y":10,"fill":"control"},{"x":800,"y":30,"fill":"treated"},{"x":800,"y":10,"fill":"control"},{"x":900,"y":30,"fill":"treated"},{"x":900,"y":10,"fill":"control"},{"x":1000,"y":30,"fill":"treated"},{"x":1000,"y":10,"fill":"control"}],"x":"visitor_number","y":"sofas_sold_so_far","geoms":["line","point"]}

By visitor 600, the treated arm has already sold 26 sofas and control has sold 8. By visitor 700, both lines go flat at 30 and 10: the last sofa sold at visitor 654, and from there on neither arm can add another sale, no matter how many more visitors who wanted one still arrive. The treated line climbs faster the whole way through, and it is also the one that hits its ceiling.

=== step === concept
## Reading the bias: its size, and why the sign runs backwards

The natural guess is that the busier, more eager arm should eat into the shared stock harder and INFLATE the measured gap. Here it runs the opposite way. The naive 4.4-point lift is a third smaller than the true 6.5-point lift, because the visitors turned away once the 40 sofas run out are not a random slice of the 1,000. They are disproportionately the ones who wanted to buy in the first place.

Of the 25 visitors in this data who wanted a sofa but could not get one, 17 are treated and 8 are control, 68% of the turned-away group. That makes sense: the banner raises a visitor's own chance of wanting to buy, so more of the people stranded by the stockout come from the treated arm. The shared cap suppresses the treated arm's measured rate harder than it suppresses control's, and that is what pulls the naive comparison DOWN below the truth.

=== step === quiz
## Quick check: why the measured lift is smaller than the truth

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- 40 sofas is too small a sample for a test like this to reliably detect the real effect. ::no
- Control visitors end up buying more often because the banner changes their behaviour too, even though they never see it. ::no
- The shared 40-unit cap runs out faster for the arm with more visitors wanting to buy, so it suppresses the treated rate harder than the control rate. ::ok Right. 17 of the 25 visitors turned away in this data are treated, so the stockout erases more of the treated arm's own purchases than the control arm's, pulling the naive comparison below the true 6.5-point lift.
- The banner's true effect on purchase intent is smaller than 6.5 points, and the naive comparison is simply reporting it correctly. ::no The true lift here is 6.5 points, computed directly from would_buy, the version of the sale where every visitor who wanted a sofa got one. The naive 4.4-point lift undershoots it because the 40-unit cap turns away 17 treated visitors against only 8 control visitors, not because of sample size or any effect of the banner on control visitors.

=== step === concept
## Containing the interference: randomising by store instead of by visitor
::prose-only the design change carries the point before the next step's widget shows its cost

FreshNow's fix is to change what gets randomised. Instead of flipping a coin for each of 1,000 visitors on one shared page, it tries the same banner on 20 stores of 25 shoppers each, 500 shoppers in total, handing a WHOLE store either the banner or nothing, each with its own separate stock.

Now a treated store's shoppers never compete with a control shopper for the same sofa, since each store only competes against itself. The interference BETWEEN arms, the thing that broke FreshNow's visitor-level test, is gone. But every shopper inside one store still shares that one store's own stock with every other shopper in the SAME store: a smaller problem than before, shrunk down from 1,000 competing visitors to 25 competing shoppers at a time.

=== step === widget
## What one shared store stock does to the standard error

The widget below simulates FreshNow's 20-store version directly. The intraclass correlation is one number between 0 and 1 for how much shoppers inside the SAME store resemble each other, versus two shoppers picked from two different stores: 0 means no resemblance beyond chance, 1 means a store's own shoppers behave identically. Drag it up from zero and watch four different standard errors, all computed on the exact same estimate, pull apart.

::widget cluster-icc-sim {"k":20,"m":25,"tau":0.3,"iccMax":0.5,"levels":11,"start":0,"sims":3000,"seed":17}

At an intraclass correlation of zero, all four standard errors agree, because shoppers inside a store move completely independently of each other, exactly like FreshNow's original visitor-level test. Raise it, and the ordinary and robust standard errors stay flat, while the cluster-robust and cluster-level ones grow to match the estimate's true spread.

That gap is the real cost of fixing the interference problem. FreshNow's 20 stores no longer compete with each other for stock, but the shoppers inside any one store now move together, because of that store's own foot traffic, its own staff, its own local stock. Treat all 500 shoppers as independent rows and the analysis understates how uncertain the estimate really is, in exactly the way the widget just showed.

=== step === quiz
## Closing quiz: naming the assumption in a new marketplace

A ride-hailing app waives the cancellation fee for a random half of its riders in one city, for one evening. Drivers in that city are shared and limited: every ride request, waived fee or not, pulls from the same pool of available cars. Which assumption does this design break, and why?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Randomising who gets the waiver already rules this out, since randomisation guarantees every rider an independent, fair shot at a car. ::no
- A rider's chance of actually getting a car now depends on how many OTHER riders, in either arm, are requesting one at the same moment, not just on whether that rider's own fee was waived. ::ok Right. Exactly FreshNow's pattern: a shared, limited resource, drivers here instead of sofas, makes one rider's outcome depend on everyone else's assignment and timing, not only their own, so no interference fails again.
- This is really a sample-size problem: with more riders in the test, the car shortage would stop mattering. ::no
- Only riders in the SAME arm, both waived or both not, can affect each other's chance of getting a car. ::no Randomising WHO gets the waiver only fixes which riders land in which arm; it says nothing about whether drivers are shared. The shortage will not wash out with more riders either, since every additional rider competes for the same fixed pool of cars. And the interference is not limited to riders in the same arm: a waived rider and a non-waived rider pull from the exact same pool of drivers, so either one's request can cost the other their car.

=== step === tryit
## Your turn: the design effect for a new store-level test

FreshNow tries a store-level test elsewhere: 15 stores, 40 shoppers surveyed in each, 600 shoppers in total, and shoppers within the same store share an intraclass correlation of about 0.2.

Compute the design effect for this test, then the effective sample size: the number of independent shoppers that 600 raw responses actually carry.

```r
# m, rho and n describe the 15-store test above.
m <- 40                      # shoppers surveyed per store
rho <- 0.2                   # intraclass correlation within a store
n <- 15 * m                  # total shoppers across all 15 stores

# Compute the design effect: 1 + (m - 1) times rho.
# Then compute the effective sample size: n divided by the design effect.
# Two lines. Press Check when you have them.
```
::check {"regex": "deff\\s*<-\\s*1\\s*\\+\\s*[(]m\\s*-\\s*1[)]\\s*\\*\\s*rho[\\s\\S]*neff\\s*<-\\s*n\\s*/\\s*deff", "gate": true, "difficulty": "intermediate", "ok": "Right: a design effect of 8.8 and an effective sample size of about 68.18. The 600 raw shoppers are worth about 68 independent ones once you account for the store-level repetition.", "no": "Write the design effect as 1 + (m - 1) * rho, then the effective sample size as n / deff."}
::solution
```r
# Fill in the design effect and the effective sample size
deff <- 1 + (m - 1) * rho
neff <- n / deff

round(c(design_effect = deff, effective_n = neff), 2)
#> design_effect   effective_n 
#>          8.80         68.18 
```

=== step === concept
## References

- [Randomization Analysis of Experimental Data: The Fisher Randomization Test Comment](https://doi.org/10.2307/2287653) - Rubin, D. B. (1980), Journal of the American Statistical Association, 75(371), 591-593. The paper that named and formalised SUTVA.
- [Causal Inference for Statistics, Social, and Biomedical Sciences: An Introduction](https://www.cambridge.org/core/books/causal-inference-for-statistics-social-and-biomedical-sciences/71126BE90C58F1A431FE9B2DD07938AB) - Imbens, G. W., and Rubin, D. B. (2015), Cambridge University Press. The textbook statement of SUTVA's two parts, one version of each treatment and no interference.
- [Planning of Experiments](https://www.jameslindlibrary.org/cox-dr-1958/) - Cox, D. R. (1958), John Wiley and Sons. The unit-treatment additivity assumption that SUTVA generalises to potential outcomes.
- [Why Marketplace Experimentation is Harder than It Seems: The Role of Test-Control Interference](https://dominiccoey.github.io/assets/papers/marketplace_experiments.pdf) - Blake, T., and Coey, D. (2014), Proceedings of the Fifteenth ACM Conference on Economics and Computation (EC '14), 567-582. The eBay auction case for interference bias through shared supply.
- [Reducing Interference Bias in Online Marketplace Experiments Using Cluster Randomization: Evidence from a Pricing Meta-experiment on Airbnb](https://doi.org/10.1287/mnsc.2020.01157) - Holtz, D., Lobel, F., Lobel, R., Liskovich, I., and Aral, S. (2025), Management Science, 71(1), 390-406. Cluster randomisation tested as the fix this lesson's closing section points toward.

=== step === complete
## What to check before you trust a simple A/B comparison

FreshNow's flash sale never had two different truths. It had one true effect, 6.5 points, and one measurement that undershot it at 4.4 points, because 40 sofas were never enough to go around for 1,000 visitors.

Before you trust a plain treated-versus-control comparison, ask one question: do the units in this test share anything finite, stock, drivers, support agents, with each other? If they do, no interference is already in question, and the comparison you are about to trust may be biased, in a direction that is not always the one you would guess.

FreshNow's fix, randomising by store instead of by visitor, traded that bias away. But it did not trade it away for free. The next question is exactly what a cluster-randomised design costs in the standard error it has to pay, for the interference it no longer has to worry about.
