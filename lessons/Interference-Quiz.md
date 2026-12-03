---
title: "Interference and Network Effects Lesson 6: Quiz"
catalog_blurb: "Five interference designs checked on one marketplace's priority feature, from clusters to spillover detection."
description: "GreenCart's FastLane rollout and a Modesto price-lock promise carry seven questions and two R exercises through clusters, switchbacks and geo-experiments."
keywords: "interference, SUTVA, cluster randomization, intraclass correlation, design effect, switchback experiment, geo-experiment, synthetic control, spillover detection, A/B testing"
post_type: "LESSON"
curriculum_id: "3.60.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "6"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Interference-Detection.html"
---

=== step === cover
## Quiz

Today let's put five interference designs from this section to work on two running cases.

GreenCart is a grocery delivery marketplace. It tests FastLane, a paid option that lets an order jump the driver queue, three different ways across this quiz: first on individual customers who share Rochester's pool of 300 drivers, then on whole delivery zones instead of individual customers, then as a switchback test of a citywide pricing algorithm that cannot be split by customer at all.

A second case runs alongside GreenCart's own tests. Modesto rolled out a citywide price-lock promise on its own, with no other city joining it, and that case carries the geo-experiment question against four comparison cities.

This quiz carries all of that through seven questions, one design at a time:

- The no-interference assumption itself, and why sharing one limited resource breaks a naive comparison.
- Cluster randomisation, and the intraclass correlation that sets its variance price.
- The switchback design, and the carryover its block length has to absorb.
- The geo-experiment, and why a synthetic control's weights follow trend correlation rather than size.
- A post-hoc detection test for the spillover a design never ruled out.

Two steps along the way are live R, where you compute GreenCart's own design effect and Modesto's own rank-based p-value yourself.

=== step === quiz
## The no-interference assumption: reading GreenCart's own queue-jump result

GreenCart is testing FastLane, a paid option that lets one order jump ahead of others in the queue for a driver. The test runs on 1,000 orders placed in Rochester, 500 assigned to FastLane and 500 assigned to the standard queue, and every one of those 1,000 orders draws from the same shared pool of 300 available drivers.

Of the 300 drivers actually dispatched during the test, 240 go to FastLane orders and only 60 go to standard orders. That works out to 48% of FastLane orders arriving within 30 minutes against 12% of standard orders, a 36-point lift for FastLane.

Now suppose GreenCart rolled FastLane out to every customer instead of half of them. There would be nobody left in the standard queue for a FastLane order to jump ahead of. The same 300 drivers would spread back across all 1,000 orders, giving every customer the same 30% within-30-minute rate GreenCart started with: a true full-rollout lift of zero.

What does the 36-point gap measured in the test actually show?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The measured 36-point lift only shows how much faster FastLane orders moved past standard orders competing for the same 300 drivers. Roll FastLane out to everyone and there is no standard queue left to jump, so the real full-rollout lift falls to about zero. ::ok Right. The 36 points come entirely from FastLane orders cutting ahead of standard orders inside one shared pool of drivers, and a full rollout removes the very thing FastLane competed for.
- The 36-point lift would hold at a full rollout too, since every customer would then get the faster service FastLane provides. ::no
- The gap came from an uneven split between the two arms, rather than from the shared pool of drivers. ::no The two arms were split perfectly evenly, 500 FastLane orders and 500 standard orders. An even split cannot be the source of a 36-point gap.
- 300 available drivers is too small a sample to trust the measured 48% and 12% arrival rates. ::no 300 drivers dispatched across 1,000 orders is plenty to measure a real difference reliably, so sample size is not the problem. FastLane's measured 48% against standard's 12% reflects how the two arms split one shared pool of drivers, not how trustworthy either rate is on its own. Roll FastLane out to everyone and that same shared pool spreads across all 1,000 orders again, at 30% each, so the 36-point gap would not survive a full rollout.

=== step === quiz
## Cluster randomisation: what an intraclass correlation of 0.20 says about GreenCart's zones

GreenCart fixes the queue-jump problem by handing FastLane to whole delivery zones instead of individual customers. Every order inside a FastLane zone gets FastLane, and every order inside a standard zone stays on the standard queue, so no order in one arm ever competes with an order in the other arm for the same driver.

A 16-zone pilot tests this: 8 zones get FastLane, 8 stay standard, and GreenCart surveys 25 orders in each zone, 400 orders in total. Whether an order arrives on time turns out to have an intraclass correlation of 0.20 across these zones.

What does an intraclass correlation of 0.20 actually say here?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 20% of the orders inside the same zone end up with the identical on-time outcome. ::no
- 20% of the total variance in whether an order arrives on time sits between zones, rather than between orders inside the same zone. ::ok Right. An intraclass correlation is a share of variance, not a share of orders or a share of effect size, and here it says a fifth of the spread in on-time arrival comes from differences between zones.
- 0.20 is the share of FastLane's treatment effect that the zone-level design manages to detect. ::no
- A robust standard error already accounts for this, so the clustering can be ignored. ::no A robust standard error corrects for unequal variance across observations, not for the correlation among orders inside the same zone. An intraclass correlation of 0.20 says that 20% of the variance in whether an order arrives on time sits between zones rather than between orders within a zone, and that correlation is exactly what makes the 400 orders behave like fewer independent observations than they look.

=== step === concept
## Computing the design effect for three versions of GreenCart's zone pilot in R

Two numbers turn an intraclass correlation into something you can act on: the design effect, how many times bigger the variance is than it would be with the same total orders spread evenly across independent zones, and the effective sample size, what that same total behaves like once the design effect is divided back out. Both come from two simple formulas: design effect equals 1 plus (orders per zone minus 1) times the intraclass correlation, and effective sample size equals the number of zones times orders per zone, divided by the design effect.

The code below applies both formulas to GreenCart's own 16-zone, 25-orders-per-zone pilot, and to two alternatives that spend the same extra 400 orders differently: 32 zones of 25 orders each, and the original 16 zones with 50 orders each.

```r
# Compare the design effect and effective sample size for three ways to spend 400 more orders
rho <- 0.20

zone_pilot <- data.frame(
  design = c("16 zones x 25 orders (the pilot)", "32 zones x 25 orders", "16 zones x 50 orders"),
  zones = c(16, 32, 16),
  orders_per_zone = c(25, 25, 50)
)

zone_pilot$deff <- round(1 + (zone_pilot$orders_per_zone - 1) * rho, 1)
zone_pilot$neff <- round((zone_pilot$zones * zone_pilot$orders_per_zone) / zone_pilot$deff, 1)

zone_pilot
#>                             design zones orders_per_zone deff  neff
#> 1 16 zones x 25 orders (the pilot)    16              25  5.8  69.0
#> 2             32 zones x 25 orders    32              25  5.8 137.9
#> 3             16 zones x 50 orders    16              50 10.8  74.1
```

The pilot's own design effect comes out to 5.8: at a 0.20 intraclass correlation, 25 orders packed into one zone behave like only a few independent orders once you account for how alike they are. That shrinks the pilot's 400 real orders down to an effective sample size of about 69.

Spending the same 400 extra orders on 32 zones of 25 instead keeps the design effect at 5.8, since orders per zone never changed, but it very nearly doubles the effective sample size to about 138, because effective sample size scales with the number of zones. Keeping the original 16 zones and doubling orders per zone to 50 instead raises the design effect to 10.8, since packing more orders into the same zone adds more correlated information rather than new independent information, and the effective sample size only crawls up to about 74.

=== step === quiz
## Spending 400 more orders: new zones, or more orders per zone

Doubling the zone count to 32, while keeping 25 orders surveyed per zone, raised the pilot's effective sample size from about 69 to about 138. Keeping the original 16 zones and doubling orders per zone to 50 instead only raised it to about 74.

If GreenCart has 400 more orders to spend on this pilot, which option actually buys the smaller standard error?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Add 16 more zones at 25 orders each. More zones each contribute a fresh piece of independent information, which is why effective sample size nearly doubled to about 138 against the other option's rise to about 74. ::ok Right. A new zone adds a genuinely new piece of information, while an extra order in an existing zone mostly repeats what that zone already told you.
- Either option is equally good, since both spend the same 400 extra orders in total. ::no The total order count is the same in both options, 400, but the standard error does not respond to total order count. It responds to how many independent pieces of information those 400 orders form, and that differs sharply between the two options, as the pilot's own effective sample sizes show: about 138 for 32 zones of 25 against about 74 for 16 zones of 50.
- Doubling orders per zone instead, since the smaller gain there just means the original 25-order-per-zone sample was too thin to show much improvement. ::no Doubling orders per zone does not fail because the original 25 was too thin. It fails because each extra order added to a zone that already has an intraclass correlation of 0.20 mostly repeats information the zone already contributes, so it adds far less independent information than an order placed in a brand new zone. That is exactly why 32 zones of 25 orders reached an effective sample size of about 138, nearly double the pilot's 69, while 16 zones of 50 orders only reached about 74: new zones buy new independent information, more orders per zone mostly does not.

=== step === quiz
## Switchback: why the naive standard error understates GreenCart's uncertainty

GreenCart also wants to test a new citywide pricing algorithm. This one cannot be split the way the zone pilot was, because drivers reposition themselves toward surge pricing everywhere in the city at once, not just inside whichever zone happens to be testing it. So instead of splitting customers or zones, GreenCart switches the new algorithm on and off citywide, in 2-hour blocks, in random order: a switchback design.

Every ride that falls inside the same 2-hour block shares that block's citywide demand and that block's driver positions. A ride at 2:14pm in a block running from 2:00 to 4:00pm looks more like another ride at 3:50pm in the same block than like a ride in a completely different block.

If GreenCart analyses this test with the standard error formula built for independent rides, what goes wrong?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The standard error comes out too small, because rides inside the same block share that block's citywide demand and driver positions, so they are not independent of one another the way the formula assumes. ::ok Right. Rides sharing a block are correlated with each other, and treating correlated rides as if they were independent always understates the true uncertainty.
- The standard error comes out too small because wait times are not normally distributed. ::no
- The standard error comes out too small because there are too few blocks to run a t-test at all. ::no A t-test tolerates a non-normal distribution reasonably well once there is a decent number of observations, and it does not require a minimum block count either, so neither of those is the problem here. Rides inside the same 2-hour block share that block's citywide demand and driver positions, so they resemble each other far more than rides in different blocks do. A standard error formula built for independent rides never accounts for that shared condition, which is exactly why it understates GreenCart's real uncertainty.

=== step === quiz
## Switchback: halving the block length

Every time GreenCart's pricing algorithm switches on or off, its drivers take about 10 minutes to reposition themselves under the new price before the ride data settles down. GreenCart discards those 10 minutes from each block as a washout period, never averaging them into the result.

At the switchback test's current 120-minute block length, over a 7-day test, that washout wastes 10 out of every 120 minutes, about 8.3% of each block, and the test runs 84 such blocks across the week (7 days of 1,440 minutes each, divided into 120-minute blocks).

Suppose GreenCart halves the block length to 60 minutes instead, keeping the test running for the same 7 days. What happens?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- Both change: the washout grows to about 16.7% of each block (10 out of 60 minutes), and the number of independent blocks doubles to 168. ::ok Right. A shorter block means the same fixed 10-minute washout eats a bigger share of it, and the same 7-day test now divides into twice as many blocks.
- Only the washout fraction rises to about 16.7%; the block count stays at 84, since the test still runs for the same 7 days. ::no
- Only the block count doubles to 168; the washout fraction stays at 8.3%, since the 10-minute repositioning time itself never changed. ::no The 10-minute repositioning time is indeed fixed, but the washout is reported as a fraction of the block, not as a fixed number of minutes. Shrinking the block from 120 to 60 minutes means that same fixed 10 minutes now eats a bigger share of a shorter block, 16.7% instead of 8.3%. At the same time, the same 7-day test now divides into twice as many 60-minute blocks, 168 instead of 84. Halving the block length changes both numbers at once, not just one of them.

=== step === quiz
## Geo-experiment: why Shreveport's weight is zero and Peoria's is 0.65

GreenCart also rolls out a citywide price-lock promise, but only in one city, Modesto, which averages 10.0 thousand weekly orders. To judge what the promise did, GreenCart builds a synthetic control: a weighted combination of other cities that tracked Modesto's own order volume before the rollout, built from four candidates.

| City | Average weekly orders (thousands) | Pre-period trend correlation with Modesto |
|---|---|---|
| Peoria | 9.5 | 0.90 |
| Richmond | 6.0 | 0.75 |
| Shreveport | 12.0 | 0.40 |
| Tacoma | 5.0 | 0.15 |

Fitting nonnegative weights on the pre-period trend alone gives Peoria 0.65, Richmond 0.35, and zero to both Shreveport and Tacoma. That is a little surprising on first look: Shreveport's own average, 12.0 thousand, sits closer to Modesto's 10.0 thousand than Richmond's 6.0 thousand does.

So why does Shreveport end up with zero weight while Richmond, further off in size, gets 0.35?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The fit optimizes on pre-period trend correlation, not on how close a city's size is to Modesto's. Shreveport's correlation, 0.40, is the weakest of the four, so even though its average order volume looks close to Modesto's, its weekly ups and downs did not move with Modesto's the way Richmond's did. ::ok Right. A synthetic control fits weights to reproduce Modesto's own pre-period movement, and Peoria's 0.90 and Richmond's 0.75 do that far better than Shreveport's 0.40, regardless of which city's average is numerically closer.
- Shreveport's zero weight is a data error in the pre-period numbers. ::no
- A synthetic control always drops the largest donor on purpose, to avoid one city dominating the fit. ::no
- Shreveport gets zero weight because it is the biggest of the four candidate cities. ::no Nothing here is a data error, and a synthetic control has no rule against including the largest candidate; Richmond, Peoria and Tacoma are not excluded for their size either. What the fit actually optimizes is how closely each candidate's pre-period trend tracked Modesto's own, and Shreveport's correlation, 0.40, is the weakest of the four. Peoria's 0.90 and Richmond's 0.75 earn them the real weight, 0.65 and 0.35, while Shreveport's size, 12.0 thousand orders against Modesto's 10.0, buys it nothing because size was never what the fit was matching.

=== step === concept
## Ranking Modesto's gap against four placebo cities in R

A single synthetic-control gap on its own does not say whether Modesto's result is unusual. The placebo test answers that: run the exact same synthetic-control fit on each of the four comparison cities too, as if each of them had rolled out the price-lock promise instead of Modesto, and see where Modesto's real gap ranks among all five.

The code below holds the five post-period gaps GreenCart's synthetic-control fits produced, one for Modesto and one placebo gap for each comparison city, and ranks them by absolute size to see how extreme Modesto's own gap really is.

```r
# Rank Modesto's post-period gap against the four comparison cities' placebo gaps
modesto_gaps <- c(Modesto = 1.5, Peoria = 0.3, Richmond = -0.4, Shreveport = 0.6, Tacoma = -0.2)

ordered_gaps <- modesto_gaps[order(-abs(modesto_gaps))]   # largest absolute gap first
ordered_gaps
#>    Modesto Shreveport   Richmond     Peoria     Tacoma 
#>        1.5        0.6       -0.4        0.3       -0.2 

modesto_rank <- which(names(ordered_gaps) == "Modesto")
p_value <- modesto_rank / length(modesto_gaps)

cat("modesto_rank:", modesto_rank, "\n")
cat("p_value:", p_value, "\n")
#> modesto_rank: 1 
#> p_value: 0.2 
```

Ordered by absolute size, Modesto's real gap of 1.5 comes out largest among all five, ahead of Shreveport's placebo gap of 0.6, Richmond's -0.4, Peoria's 0.3 and Tacoma's -0.2. Modesto sits in rank 1 of 5, which by this same logic as a permutation test gives a rank-based p-value of 1 divided by 5, 0.20.

A p-value of 0.20 is not small. With only five units to rank, Modesto's gap would need to land first among a much bigger field, or be far more extreme than any placebo gap, before this test could call it unusual with any confidence. That is the honest cost of a geo-experiment: comparable cities are scarce, and a handful of comparison units can only ever support a coarse p-value.

=== step === quiz
## Detection: why compare only the standard zones to each other

FastLane's zone-level rollout is now running across GreenCart's full set of zones, and GreenCart wants to check whether it leaked into zones that never got FastLane at all. It takes its 8 standard zones, zones that were never assigned FastLane, and splits them by how much of their immediate neighboring zones' orders were FastLane, which ranges from about 30% to 70% purely by chance depending on which zones happen to sit next to which.

The standard zones with the higher neighboring FastLane share average a 38% on-time rate. The standard zones with the lower neighboring share average 44%, a 6-point gap. To see how unusual that gap is, GreenCart reshuffles which of the 16 zones got FastLane many times over, recomputing this same gap on the same real standard-zone outcomes each time. That reshuffled, no-spillover world produces a gap with a standard deviation near 2 points, which places the real 6-point gap about 3 standard deviations out, further than reshuffling alone is likely to produce.

Why does this test compare only the 8 standard zones to each other, instead of comparing standard zones directly to FastLane zones?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- A standard zone's own FastLane status never changes, it was always 0. So any real difference in on-time rate found by splitting standard zones on their neighboring FastLane share can only come from spillover crossing the zone boundary, not from FastLane itself. ::ok Right. Holding each standard zone's own treatment status fixed at zero is what makes any real split by neighboring share a clean signal of spillover and nothing else.
- Comparing standard zones to FastLane zones directly would hand the test a bigger sample to work with. ::no
- The standard zones are simply the ones with cleaner data to analyse. ::no Nothing about the standard zones' data is cleaner than the FastLane zones' data, and a bigger sample is not the reason either, comparing standard to FastLane zones directly would actually hand back a bigger sample, not a smaller one. The real reason this test restricts itself to the 8 standard zones is that every one of them has the same FastLane status, zero, by design. So splitting them by their neighboring FastLane share and finding a real 38% against 44% gap cannot be explained by FastLane itself; it can only be explained by FastLane's effect leaking across a zone boundary, which is exactly what this detection test is built to catch.

=== step === complete
## Section complete

This quiz carried five interference designs through two running cases: the no-interference assumption itself on GreenCart's individually assigned FastLane test, cluster randomisation and its intraclass correlation on GreenCart's zone pilot, the switchback design and its carryover on GreenCart's citywide pricing test, the geo-experiment and its synthetic control on Modesto's price-lock promise, and a post-hoc detection test for the spillover a design never ruled out on GreenCart's running zone rollout.

Every one of those designs exists because a shared or whole-unit resource can break the comparison. The next section turns to a different kind of complication: a treatment effect that genuinely differs from one subgroup of units to another, rather than from any resource the units share.
