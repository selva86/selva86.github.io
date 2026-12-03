---
title: "Interference and Network Effects Lesson 2: Cluster Randomisation"
catalog_blurb: "What a cluster-randomised design costs in standard error, and how to price it."
description: "Birch and Bean sees its 0.8-point loyalty lift called significant by a naive standard error and not significant once cluster randomisation is priced in."
keywords: "cluster randomisation, intraclass correlation, design effect, effective sample size, ICC, cluster-robust standard error, cluster-randomised trial, experiment design, A/B testing"
post_type: "LESSON"
curriculum_id: "3.60.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "2"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_next: "Switchback-Experiments.html"
course_prev: "SUTVA-and-the-No-Interference-Assumption.html"
---

=== step === cover
## Cluster Randomisation

Today let's understand cluster randomisation: why some experiments force you into it, and what it costs you in the standard error you can actually trust.

Birch and Bean is a 40-cafe chain. It pilots a redesigned loyalty card in 20 of its cafes: 10 cafes keep the old card, 10 switch to the new one. Every customer at a switched cafe gets the new card, because reprinting the card and retraining staff happens once per cafe, not once per customer. Ten customers are surveyed at each of the 20 cafes, 200 in total, and rate their satisfaction on a 0 to 10 scale. The new card lifts the average score by 0.8 points, with a customer-level sd of 2.

Here is what happens when Birch and Bean checks whether that 0.8-point lift is real, two different ways, on the exact same 200 customers.

::widget styled-table {"cols":["analysis","se","interval","verdict"],"rows":[["Naive analysis",0.28,"0.24 to 1.36","Significant"],["Cluster-aware analysis",0.43,"-0.11 to 1.71","Not significant"]],"title":"The same 0.8-point lift, two ways","note":"Same estimate, same 200 customers, two different verdicts."}

Same estimate, same 200 customers: the naive analysis calls the 0.8-point lift significant, and the cluster-aware analysis does not.

=== step === concept
## Why a loyalty card can only be switched on for a whole cafe
::prose-only pure definition and motivation, no data yet to show

Birch and Bean cannot hand some customers at a cafe the new loyalty card and others the old one. The card has to be reprinted at that cafe and the staff retrained on how it works, and both of those happen once for the whole cafe, not once per customer. So when Birch and Bean tests the new card, the only unit it can actually randomise is the cafe itself.

That is why the pilot looks the way it does. Birch and Bean picks 20 of its 40 cafes, and randomly assigns 10 of those 20 the new card while the other 10 keep the old one. Every customer who happens to visit a switched cafe gets the new card, whether they knew they were part of an experiment or not.

A group of units that gets switched to a treatment together, with no way to split it apart, is called a cluster. Here, a cluster is one cafe and every customer who visits it. Assigning the treatment at that group level, instead of flipping a coin for each individual customer, is called cluster randomisation.

=== step === concept
## What that clustering looks like in the raw data

Here is what Birch and Bean's pilot data actually look like, one row per customer.

```r
# Build Birch and Bean's 200-customer pilot: 20 cafes, 10 old-card and 10 new-card, 10 customers each
set.seed(15)
k <- 20                                             # cafes in the pilot
m <- 10                                             # customers surveyed per cafe
n <- k * m                                          # total customers
cafe_id <- rep(1:k, each = m)
arm <- rep(c(0, 1), each = k / 2)[cafe_id]          # 1 = new card (whole cafe switched), 0 = old card
cafe_effect <- rnorm(k, mean = 0, sd = sqrt(0.6))   # how far this cafe's own customers sit from the pilot average
noise <- rnorm(n, mean = 0, sd = sqrt(3.4))         # how far one customer sits from their own cafe's average
score <- 7 + 0.8 * arm + cafe_effect[cafe_id] + noise
score <- round(pmin(10, pmax(0, score)), 1)         # satisfaction is reported on a 0 to 10 scale
pilot <- data.frame(cafe_id = cafe_id, arm = arm, score = score)

pilot[c(11:14, 51:54), ]
#>    cafe_id arm score
#> 11       2   0   7.6
#> 12       2   0   8.4
#> 13       2   0  10.0
#> 14       2   0   9.8
#> 51       6   0   3.2
#> 52       6   0   2.6
#> 53       6   0   3.6
#> 54       6   0   5.1
```

Three columns: cafe_id, which of the 20 cafes served that customer, arm, which card that cafe had, and score, the satisfaction rating. cafe_id is the column that marks a cluster: every row that shares the same cafe_id came from the same cafe, with the same staff, the same layout and the same day-to-day mood of that location.

Look at the two cafes above. Cafe 2 and cafe 6 both kept the old card, arm = 0, so neither one got the new loyalty card. Yet cafe 2's customers score mostly in the 7s to 10s, and cafe 6's customers score mostly in the 3s to 5s. The gap between these two cafes has nothing to do with the card. It is simply what cafe 2 and cafe 6 are normally like.

An ordinary regression such as `lm(score ~ arm)` treats these 200 rows as 200 independent pieces of evidence, each one adding fresh information about how the card changes satisfaction. But the customers of cafe 6 do not each give the kind of fresh information an ordinary row is supposed to carry. If a cafe is having a quiet, slow day, every one of its 10 customers probably scores a bit lower, not for 10 separate reasons, but for one shared reason. That is exactly what breaks the independence an ordinary standard error assumes.

=== step === concept
## The intraclass correlation: how much a cafe explains on its own

Cafe 2 and cafe 6 hint at something, but a hint is not a number. The number statisticians use for how much of the variation in a score comes from which cafe a customer visited, rather than from the customer, is called the intraclass correlation, written rho (the Greek letter r, said "row").

Rho is a share of variance, somewhere between 0 and 1. If rho = 0, which cafe a customer visited tells you nothing about their score. All of the variation sits between customers, and the cafe itself explains none of it. If rho = 1, the opposite is true: every customer at the same cafe gives the exact same score, and all of the variation sits between cafes. A real rho sits somewhere in between. It is literally the share of the total score variance that sits between cafes, with the rest sitting between customers inside the same cafe.

A one-way ANOVA pulls rho straight out of the pilot data. It splits the total variance in score into a between-cafe piece, how much cafe averages differ from each other, and a within-cafe piece, how much customers differ from their own cafe's average.

```r
# Decompose the pilot's total score variance into a between-cafe piece and a within-cafe piece
fit <- aov(score ~ factor(cafe_id), data = pilot)
summary(fit)
#>                  Df Sum Sq Mean Sq F value  Pr(>F)    
#> factor(cafe_id)  19  172.4   9.075   2.791 0.00021 ***
#> Residuals       180  585.3   3.252                      
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

The Mean Sq column holds the two pieces: 9.075 between cafes, and 3.252 within a cafe. Turning those two numbers into rho takes one formula.

```r
# Turn those two mean squares into the intraclass correlation
ms <- summary(fit)[[1]]
ms_between <- ms["factor(cafe_id)", "Mean Sq"]
ms_within  <- ms["Residuals", "Mean Sq"]
icc <- (ms_between - ms_within) / (ms_between + (m - 1) * ms_within)
round(icc, 2)
#> [1] 0.15
```

Birch and Bean's pilot measures rho at about 0.15. Read it in words: 15% of the variance in satisfaction scores sits between cafes, and the other 85% sits between customers who visit the same cafe. That 15% is small enough that most of what separates two scores really is the customer, not the cafe, but it is nowhere near zero, and the next step shows exactly what that costs.

=== step === widget
## Watching the intraclass correlation raise the real standard error

The widget below simulates a fresh version of Birch and Bean's own pilot design, 20 cafes of 10 customers each, rather than reusing the exact 200 rows above. A slider moves rho from 0 up to 0.4, and at every setting it computes the same treatment effect estimate four different ways, each with its own standard error.

One more thing before you drag it. The true effect built into this simulation is tau = 0.4, in standard-deviation units, because Birch and Bean's own 0.8-point lift, on a scale with customer-level sd 2, is 0.8 divided by 2, which is 0.4.

::widget cluster-icc-sim {"k":20,"m":10,"tau":0.4,"iccMax":0.4,"levels":9,"start":3,"sims":3000,"seed":23}

The slider opens already set to rho = 0.15, the pilot's own measured value. At rho = 0, all four standard errors sit on top of each other, because every customer really is a fresh, independent piece of information. Raise the slider and watch the ordinary OLS standard error and the robust HC1 standard error barely move, while the cluster-robust and cluster-means standard errors climb.

That climb has a name: the design effect, 1 + (m - 1) × rho. At rho = 0.15 and m = 10 customers per cafe, the design effect is 1 + 9 × 0.15 = 2.35. It says the 200 raw customers carry only as much independent information as 200 divided by 2.35, about 85, truly independent customers would.

The one thing to not miss here: HC1, the usual reflex standard error whenever someone worries an assumption might be wrong, tracks the ordinary OLS standard error almost exactly, not the true one. HC1 repairs unequal variance across groups, not customers sharing a cafe. The only ways to get a trustworthy standard error here are the cluster-robust version, or, equivalently for this balanced design, running the comparison on the 20 cafe-level means instead of the 200 customer-level rows.

=== step === quiz
## Quick check: what rho = 0.15 actually says

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- 15% of the 0.8-point lift comes from clustering rather than from the new card itself. ::no
- 15% of Birch and Bean's customers give the exact same satisfaction score as another customer at their own cafe. ::no
- 15% of the total variance in satisfaction scores sits between cafes, with the remaining 85% sitting between customers inside the same cafe. ::ok Right. Rho is a share of variance, not a share of the treatment effect, a headcount, or a count of matching scores. 15% of why scores differ is which cafe you visited, and 85% is everything else about you as a customer.
- A robust (HC1) standard error already accounts for this 15%, so the naive comparison in the first step was safe to run as it was. ::no The first option puts rho on the treatment effect, which it never touches, since rho describes variance in the outcome regardless of arm. The second turns a share of variance into a count of identical scores, which rho never claims. And the widget in the step before this one showed HC1 tracking the ordinary, uncorrected standard error almost exactly: it fixes unequal variance across groups, not customers who happen to share a cafe.

=== step === widget
## Why more cafes beat more customers per cafe

Birch and Bean could have run the exact same 200-customer pilot with a different shape: only 4 cafes, 50 customers surveyed at each, instead of 20 cafes of 10. Same 200 customers, same rho = 0.15. The intraclass correlation does not change just because the cafes got bigger.

::widget cluster-icc-sim {"k":4,"m":50,"tau":0.4,"iccMax":0.4,"levels":9,"start":3,"sims":3000,"seed":23}

Move the slider to rho = 0.15 again. The design effect is now 1 + (50 - 1) × 0.15 = 8.35, and the 200 customers carry only about 200 divided by 8.35, 24, truly independent customers' worth of information. That is worse than the 20-cafe design's effective 85, even though the raw headcount, 200 customers, never changed.

The reason sits in the formula itself: the design effect grows with m, customers per cafe, not with k, the number of cafes. Adding customers to a cafe you already have adds rows that are not fully independent of the ones already there, because they still share that one cafe. Adding a whole new cafe adds a genuinely new, mostly independent cluster. For a fixed total headcount, spreading customers across more cafes always protects more real information than packing them into fewer, bigger ones.

=== step === concept
## Pricing a cluster-randomised design before you run it

The design effect formula does not need any new data to run. Plug in a cafe count, a customers-per-cafe count and rho, and it prices a design before Birch and Bean surveys a single customer.

::widget styled-table {"cols":["cafes","customers_per_cafe","design_effect","effective_n"],"rows":[[40,5,1.6,125],[20,10,2.35,85],[4,50,8.35,24]],"title":"Same 200 customers, three ways to group them","note":"Design effect and effective sample size at rho = 0.15."}

All three rows survey the same 200 customers at the same rho = 0.15. Spread them across 40 cafes of 5 each and the design effect is only 1.6, so the effective sample size is 125, close to the raw 200. Shrink that to Birch and Bean's actual 20 cafes of 10 and the design effect rises to 2.35, cutting the effective sample size to 85. Shrink it further to 4 cafes of 50 and the design effect jumps to 8.35, leaving only 24.

The number of cafes is what Birch and Bean is really buying when it runs a bigger pilot. Customers per cafe barely helps, because customers at the same cafe keep repeating information the cafe already gave you.

=== step === quiz
## Closing quiz: spending a bigger sample well

Birch and Bean can afford to survey 200 more customers for its next pilot, still at rho = 0.15. It is choosing between two plans: open 20 new cafes and survey 10 customers at each, or keep the same 20 original cafes and survey 10 more customers at each of them. Both plans add exactly 200 customers.

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- It makes no difference. Both plans add 200 customers, and the total sample size is what sets the standard error. ::no
- Surveying 10 more customers at the existing 20 cafes is the better plan, since those cafes' staff and signage are already set up to run the survey. ::no
- Opening 20 new cafes of 10 customers each is the better plan. It keeps m at 10, so the design effect stays at 2.35, while surveying more at the existing cafes raises m to 20 and pushes the design effect to 3.85. ::ok Right. 40 cafes of 10 give a design effect of 2.35 and an effective sample size of about 170 out of the 400 raw customers. 20 cafes of 20 give a design effect of 3.85 and only about 104. Same 400 raw customers, very different amounts of real information.
- Neither plan helps much, because a 0.8-point lift is too small an effect for Birch and Bean to detect reliably, no matter how the extra 200 customers are spent. ::no The first answer repeats the "total n is all that matters" mistake the last few steps have been arguing against. The second is true operationally, easier logistics, but says nothing about the standard error, which is what the question actually asks. The last blames the effect size for a problem that is entirely about how the sample is shaped: adding cafes keeps the design effect at 2.35, adding customers per cafe pushes it to 3.85, and that difference alone is worth about 66 more effective customers.

=== step === tryit
## Your turn: price Birch and Bean's second pilot region

Birch and Bean runs the same loyalty card pilot in a second region: 15 cafes, 20 customers surveyed at each, 300 customers in total, and the pilot there measures a lower intraclass correlation, rho = 0.08.

Compute the design effect and the effective sample size for this second region, straight from the formula.

```r
# k, m and rho describe the second region's cluster-randomised pilot.
k <- 15                      # cafes
m <- 20                      # customers surveyed per cafe
rho <- 0.08                  # intraclass correlation within a cafe
n <- k * m                   # total customers across all 15 cafes

# Compute the design effect: 1 + (m - 1) times rho.
# Then compute the effective sample size: n divided by the design effect.
# Two lines. Press Check when you have them.
```
::check {"regex": "deff\\s*<-\\s*1\\s*\\+\\s*[(]m\\s*-\\s*1[)]\\s*\\*\\s*rho[\\s\\S]*neff\\s*<-\\s*n\\s*/\\s*deff", "gate": true, "difficulty": "beginner", "ok": "Right: a design effect of 2.52 and an effective sample size of about 119.05. The 300 raw customers in this region are worth about 119 truly independent ones.", "no": "Write the design effect as 1 + (m - 1) * rho, then the effective sample size as n / deff."}
::solution
```r
# Fill in the design effect and the effective sample size
deff <- 1 + (m - 1) * rho
neff <- n / deff

round(c(design_effect = deff, effective_n = neff), 2)
#> design_effect   effective_n 
#>          2.52        119.05 
```

=== step === concept
## References

- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., and Xu, Y. (2020), Cambridge University Press. Covers interference and cluster designs in product experiments, the broader subject Birch and Bean's pilot belongs to.
- [Design and Analysis of Cluster Randomization Trials in Health Research](https://gov.wiley.com/WileyCDA/WileyTitle/productCd-0470711000,descCd-tableOfContents.html) - Donner, A., and Klar, N. (2000), Arnold. The reference text on the intraclass correlation and the design effect used throughout this lesson.
- [Design and Analysis of Group-Randomized Trials](https://libcat.library.tamu.edu/Record/in00004489324/Description) - Murray, D. M. (1998), Oxford University Press. A comprehensive treatment of the research designs available once a treatment has to be assigned to whole groups.
- [Survey Sampling](https://search.worldcat.org/title/survey-sampling/oclc/256017) - Kish, L. (1965), John Wiley and Sons. The book that introduced the design effect this lesson computes by hand.

=== step === complete
## What cluster randomisation costs, and how to price it

Birch and Bean's pilot never had two different truths about its loyalty card. It had one true effect, and two ways of reading the same 200 customers: an ordinary comparison that treats every row as fresh information, and a cluster-aware one that does not.

The gap between them is the intraclass correlation. At rho = 0.15, Birch and Bean's own cafes give a design effect of 2.35, which means its 200 surveyed customers carry about as much real information as 85 independent ones would. Spreading the same headcount across more cafes, rather than surveying more customers at the ones it already has, is what buys that information back.

Whenever a treatment has to be switched on for a whole group at once, rather than for one customer at a time, price the design before running it. Take the intraclass correlation, take the customers per group, and the design effect and effective sample size follow straight from the formula.

Cluster randomisation is one way to force every unit in a group onto the same treatment. The next part looks at a different one: switchback experiments, where a single marketplace with no second group to split at all is turned on and off over time instead.
