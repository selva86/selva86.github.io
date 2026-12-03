---
title: "Interference and Network Effects Lesson 3: Switchback Experiments"
catalog_blurb: "How to test a system you can only turn on and off, never split."
description: "Hitch cannot split riders into test and control, so it switches its city's matching algorithm on and off in random blocks, and prices what that costs."
keywords: "switchback experiment, carryover effect, washout period, intraclass correlation, cluster-robust standard error, marketplace experiment, block randomization, A/B testing, experiment design"
post_type: "LESSON"
curriculum_id: "3.60.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "3"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_next: "Geo-Experiments.html"
course_prev: "Cluster-Randomisation.html"
---

=== step === cover
## Switchback Experiments

Today let's understand switchback experiments: what you run when there is only one system to test on, and you cannot split it into a group that gets the treatment and a group that does not.

Hitch runs ride-hailing for one city, with one shared pool of drivers and riders. When it wants to test a new matching algorithm, it cannot hand the new version to half its riders and leave the old version running for the other half, because every driver in the city is available to every rider no matter which version assigned them. So Hitch does something different: it turns the new algorithm on for the whole city for one hour, then off for an hour, switching back and forth in random order across 336 one-hour blocks over 14 days.

Here is what that looks like across the first three days, 72 of those blocks, each one colored by which algorithm was running.

::widget chart-plotter {"data":[{"x":1,"y":6.63,"fill":"current"},{"x":2,"y":5.5,"fill":"new"},{"x":3,"y":6.66,"fill":"current"},{"x":4,"y":5.43,"fill":"new"},{"x":5,"y":5.7,"fill":"new"},{"x":6,"y":5.98,"fill":"new"},{"x":7,"y":5.44,"fill":"new"},{"x":8,"y":6.25,"fill":"current"},{"x":9,"y":6.64,"fill":"current"},{"x":10,"y":4.99,"fill":"new"},{"x":11,"y":6.17,"fill":"current"},{"x":12,"y":6.2,"fill":"new"},{"x":13,"y":5.67,"fill":"new"},{"x":14,"y":6.79,"fill":"current"},{"x":15,"y":5.26,"fill":"new"},{"x":16,"y":5.52,"fill":"new"},{"x":17,"y":6.25,"fill":"current"},{"x":18,"y":5.61,"fill":"new"},{"x":19,"y":6.1,"fill":"current"},{"x":20,"y":5.31,"fill":"new"},{"x":21,"y":5.47,"fill":"new"},{"x":22,"y":6.77,"fill":"current"},{"x":23,"y":6.54,"fill":"current"},{"x":24,"y":5.28,"fill":"new"},{"x":25,"y":6.29,"fill":"current"},{"x":26,"y":6.22,"fill":"current"},{"x":27,"y":5.06,"fill":"new"},{"x":28,"y":6.48,"fill":"current"},{"x":29,"y":6.56,"fill":"current"},{"x":30,"y":6.14,"fill":"current"},{"x":31,"y":6.42,"fill":"current"},{"x":32,"y":6.29,"fill":"current"},{"x":33,"y":6.67,"fill":"current"},{"x":34,"y":6.39,"fill":"current"},{"x":35,"y":6.07,"fill":"current"},{"x":36,"y":5.38,"fill":"new"},{"x":37,"y":5.62,"fill":"new"},{"x":38,"y":5.16,"fill":"new"},{"x":39,"y":5.91,"fill":"new"},{"x":40,"y":5.17,"fill":"new"},{"x":41,"y":6.63,"fill":"current"},{"x":42,"y":6.52,"fill":"current"},{"x":43,"y":6.08,"fill":"new"},{"x":44,"y":6.55,"fill":"current"},{"x":45,"y":7.06,"fill":"current"},{"x":46,"y":5.8,"fill":"new"},{"x":47,"y":5.49,"fill":"new"},{"x":48,"y":6.81,"fill":"current"},{"x":49,"y":5.68,"fill":"new"},{"x":50,"y":6.38,"fill":"current"},{"x":51,"y":6.91,"fill":"current"},{"x":52,"y":5.66,"fill":"new"},{"x":53,"y":6.8,"fill":"current"},{"x":54,"y":5.68,"fill":"new"},{"x":55,"y":6.73,"fill":"current"},{"x":56,"y":5.51,"fill":"new"},{"x":57,"y":5.63,"fill":"new"},{"x":58,"y":5.01,"fill":"new"},{"x":59,"y":6.09,"fill":"current"},{"x":60,"y":6.58,"fill":"current"},{"x":61,"y":6.62,"fill":"current"},{"x":62,"y":6.57,"fill":"current"},{"x":63,"y":5.88,"fill":"current"},{"x":64,"y":5.64,"fill":"new"},{"x":65,"y":5.79,"fill":"new"},{"x":66,"y":6.18,"fill":"current"},{"x":67,"y":6.78,"fill":"current"},{"x":68,"y":5.99,"fill":"new"},{"x":69,"y":5.41,"fill":"new"},{"x":70,"y":7.05,"fill":"current"},{"x":71,"y":6.19,"fill":"current"},{"x":72,"y":6.57,"fill":"current"}],"x":"block_number","y":"pickup_wait","geoms":["line","point"]}

Look at how often the color flips from one block to the next. That back-and-forth, not a split between two groups of riders, is the whole experiment Hitch has to make sense of.

=== step === concept
## Why Hitch cannot test the new algorithm on part of the city
::prose-only the premise is established before any data is shown

In an ordinary test, you split your users into two groups and each group only ever sees one version. A visitor who sees a new checkout page never also sees the old one, and nothing one visitor does changes what another visitor sees. That separation is what lets you compare the two groups and trust that the difference between them is about the treatment and nothing else.

Hitch cannot get that separation. Every driver in the city is available to every rider, no matter which version of the matching algorithm assigned them. If Hitch turned the new algorithm on for half its riders and left the old one running for the other half, drivers would still be shared between both groups: a driver who just finished a ride under the new algorithm is available a minute later for a rider under the old one, and picking up one rider means not picking up another. The two groups would be pulling on the very same pool of drivers at the very same time, so whatever happens to one group spills onto the other within minutes.

That is why Hitch cannot carve out a treatment group and a control group among its riders or its neighborhoods. The only thing it can still control is which version of the algorithm is running citywide, at any one point in time.

=== step === concept
## The switchback design: randomizing time instead of space

So instead of randomizing WHICH riders see the new algorithm, Hitch randomizes WHEN the whole city sees it. This is called a switchback design: the day is divided into one-hour blocks, and each block is randomly assigned one of the two versions, current or new. Over 14 days, that is 24 blocks a day, 336 blocks in total.

The key word is random. Hitch does not alternate current, new, current, new in a fixed pattern, because a fixed pattern would line up with anything else that follows its own daily rhythm, like rush hour or a lunchtime surge in demand. Instead, out of the 336 blocks, exactly half, 168, are randomly assigned to the new algorithm and the other 168 to the current one, in no particular order.

Here is that random assignment, built the same way Hitch would build it.

```r
# Randomly assign each of 336 one-hour blocks to "new" or "current"
set.seed(11)
switch_seq <- sample(rep(c("new", "current"), each = 168))
switch_seq[1:10]
#>  [1] "current" "new"     "current" "new"     "new"     "new"     "new"    
#>  [8] "current" "current" "new"    
```

`rep(c("new", "current"), each = 168)` builds a list with exactly 168 copies of each label. `sample()` then shuffles that list into a random order, so the count of each version stays fixed at 168 while the order itself is left entirely to chance. The first 10 blocks printed above show no pattern at all: current, new, current, new, new, new, new, current, current, new. That is exactly what a random switchback schedule should look like.

=== step === concept
## Why rides inside the same block are not independent information
::prose-only sets up the widget in the next step

In an ordinary experiment, every rider's outcome is its own separate piece of evidence, because nothing links one rider's experience to another's. That is not true inside one of Hitch's one-hour blocks.

Every ride that starts inside the same block shares that block's conditions: the same version of the matching algorithm, the same drivers currently on the road, the same traffic, the same level of demand. If driver availability happens to thin out for ten minutes in the middle of a block, every rider who requests a ride in that window feels it, not just one of them. So the roughly 50 rides inside one block resemble each other more than they resemble rides from a different block.

Statisticians call this resemblance an intraclass correlation: a correlation between observations that sit inside the same cluster, here a one-hour block. It means a block's 50 rides do not carry 50 independent pieces of information about the treatment effect. They carry something closer to one piece of information, repeated 50 times with a bit of noise on top. Treating all 1,200 rides a day as 1,200 independent data points overstates how much Hitch actually knows, and it makes the standard error on the estimate too small.

=== step === widget
## Reading four standard errors on the same block-level comparison

So how much does that lost independence actually cost Hitch? The simulation below runs the same kind of comparison for one representative day: 24 blocks of 50 rides each, with Hitch's own numbers built in, a true effect of 0.9 minutes, 6.4 down to 5.5, against a ride-level spread of 2.1 minutes, which works out to 0.43 of that spread. The slider sets the intraclass correlation, how strongly rides inside the same block resemble each other, and the chart and table below it compute four standard errors for the exact same estimate.

::widget cluster-icc-sim {"k":24,"m":50,"tau":0.43,"iccMax":0.4,"levels":9,"start":4,"sims":3000,"seed":11}

At an intraclass correlation of 0.20, look at the top two bars against the bottom two. Ordinary OLS and the robust HC1 standard error both assume every one of the 1,200 rides a day is independent information, and both come out too small: the table's "Covers truth in" column shows their interval falling well short of 95%. The cluster-robust standard error and the cluster-means standard error are both built around the block, not the ride, as the unit of information, and they catch up to the bar labeled "how much the estimate really varies," the simulated spread Hitch would actually see if it ran this same day over and over.

HC1 is often the first fix people reach for when a standard error looks wrong, because it corrects a different problem, unequal variance between groups. It does nothing for rides that are correlated with each other inside the same block. Only a standard error built around the block fixes that.

=== step === quiz
## Quick check: why the naive standard error understates Hitch's uncertainty

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Pickup wait times are not normally distributed, so the ordinary standard error formula does not apply to them. ::no
- Rides inside the same block share that block's conditions, so they resemble each other instead of acting as independent pieces of information, and treating all 1,200 rides a day as independent overstates how much Hitch actually knows. ::ok Exactly right. That resemblance is the intraclass correlation: rides in the same block pull toward each other, so a cluster-robust or block-level standard error is the one that catches up to the estimate's true spread.
- There are only 24 blocks a day, too few for a reliable test. ::no Non-normal wait times and a short daily block count are not what the naive standard error gets wrong here. The problem is that rides inside one block share that block's conditions and are correlated with each other, so they do not carry as much independent information as their raw count suggests.

=== step === concept
## Carryover: the problem only a switch over time creates
::prose-only the complication is defined in words before the next widget shows it settling

A cluster-robust standard error fixes the correlation between rides in the same block, but it does not fix everything about a switchback design. A new complication shows up the moment the city switches from one algorithm to the other, and it has nothing to do with clustering.

When Hitch flips the matching algorithm at the start of a block, drivers do not instantly reorganize themselves around the new incentives. It takes them about 15 minutes to reposition: finishing a ride that was already in progress, moving toward a different part of the city, adjusting to how the new algorithm is now routing requests. During those 15 minutes, the rides that start are still shaped partly by the block that just ended, not purely by the block that is officially running now.

This leftover effect is called carryover. It means the wait times measured in a block's opening minutes are a mix of the current block's effect and the previous block's effect, and no amount of cluster-robust correction removes that mix, because a cluster-robust standard error only fixes how the uncertainty around an average is calculated. It does nothing about a bias baked into the average itself.

=== step === widget
## Watching carryover settle after a switch

Here is that leftover effect up close: a 180-minute window spanning three consecutive one-hour blocks, with a switch from the current algorithm to the new one right in the middle, at minute 61. Each point is pickup wait, averaged across many repeats of this same transition so the pattern is visible instead of buried in ride-to-ride noise, and its color marks which algorithm was officially running at that minute.

::widget chart-plotter {"data":[{"x":1,"y":6.67,"fill":"current"},{"x":2,"y":6.26,"fill":"current"},{"x":3,"y":6.32,"fill":"current"},{"x":4,"y":6.35,"fill":"current"},{"x":5,"y":6.28,"fill":"current"},{"x":6,"y":6.29,"fill":"current"},{"x":7,"y":6.49,"fill":"current"},{"x":8,"y":6.39,"fill":"current"},{"x":9,"y":6.42,"fill":"current"},{"x":10,"y":6.66,"fill":"current"},{"x":11,"y":6.44,"fill":"current"},{"x":12,"y":6.73,"fill":"current"},{"x":13,"y":6.67,"fill":"current"},{"x":14,"y":6.44,"fill":"current"},{"x":15,"y":6.63,"fill":"current"},{"x":16,"y":6.46,"fill":"current"},{"x":17,"y":6.29,"fill":"current"},{"x":18,"y":6.36,"fill":"current"},{"x":19,"y":6.4,"fill":"current"},{"x":20,"y":6.52,"fill":"current"},{"x":21,"y":6.5,"fill":"current"},{"x":22,"y":6.48,"fill":"current"},{"x":23,"y":6.56,"fill":"current"},{"x":24,"y":6.23,"fill":"current"},{"x":25,"y":6.55,"fill":"current"},{"x":26,"y":6.42,"fill":"current"},{"x":27,"y":6.49,"fill":"current"},{"x":28,"y":6.47,"fill":"current"},{"x":29,"y":6.28,"fill":"current"},{"x":30,"y":6.37,"fill":"current"},{"x":31,"y":6.3,"fill":"current"},{"x":32,"y":6.49,"fill":"current"},{"x":33,"y":6.41,"fill":"current"},{"x":34,"y":6.39,"fill":"current"},{"x":35,"y":6.35,"fill":"current"},{"x":36,"y":6.33,"fill":"current"},{"x":37,"y":6.52,"fill":"current"},{"x":38,"y":6.27,"fill":"current"},{"x":39,"y":6.38,"fill":"current"},{"x":40,"y":6.44,"fill":"current"},{"x":41,"y":6.55,"fill":"current"},{"x":42,"y":6.32,"fill":"current"},{"x":43,"y":6.37,"fill":"current"},{"x":44,"y":6.24,"fill":"current"},{"x":45,"y":6.35,"fill":"current"},{"x":46,"y":6.35,"fill":"current"},{"x":47,"y":6.56,"fill":"current"},{"x":48,"y":6.47,"fill":"current"},{"x":49,"y":6.41,"fill":"current"},{"x":50,"y":6.51,"fill":"current"},{"x":51,"y":6.37,"fill":"current"},{"x":52,"y":6.4,"fill":"current"},{"x":53,"y":6.44,"fill":"current"},{"x":54,"y":6.6,"fill":"current"},{"x":55,"y":6.49,"fill":"current"},{"x":56,"y":6.46,"fill":"current"},{"x":57,"y":6.21,"fill":"current"},{"x":58,"y":6.44,"fill":"current"},{"x":59,"y":6.42,"fill":"current"},{"x":60,"y":6.29,"fill":"current"},{"x":61,"y":6.35,"fill":"new"},{"x":62,"y":6.3,"fill":"new"},{"x":63,"y":6.29,"fill":"new"},{"x":64,"y":6.24,"fill":"new"},{"x":65,"y":6.14,"fill":"new"},{"x":66,"y":6.17,"fill":"new"},{"x":67,"y":6.07,"fill":"new"},{"x":68,"y":6.06,"fill":"new"},{"x":69,"y":6.01,"fill":"new"},{"x":70,"y":5.88,"fill":"new"},{"x":71,"y":5.79,"fill":"new"},{"x":72,"y":5.57,"fill":"new"},{"x":73,"y":5.55,"fill":"new"},{"x":74,"y":5.46,"fill":"new"},{"x":75,"y":5.3,"fill":"new"},{"x":76,"y":5.34,"fill":"new"},{"x":77,"y":5.39,"fill":"new"},{"x":78,"y":5.43,"fill":"new"},{"x":79,"y":5.49,"fill":"new"},{"x":80,"y":5.79,"fill":"new"},{"x":81,"y":5.54,"fill":"new"},{"x":82,"y":5.5,"fill":"new"},{"x":83,"y":5.5,"fill":"new"},{"x":84,"y":5.45,"fill":"new"},{"x":85,"y":5.4,"fill":"new"},{"x":86,"y":5.46,"fill":"new"},{"x":87,"y":5.46,"fill":"new"},{"x":88,"y":5.46,"fill":"new"},{"x":89,"y":5.29,"fill":"new"},{"x":90,"y":5.57,"fill":"new"},{"x":91,"y":5.7,"fill":"new"},{"x":92,"y":5.42,"fill":"new"},{"x":93,"y":5.57,"fill":"new"},{"x":94,"y":5.53,"fill":"new"},{"x":95,"y":5.6,"fill":"new"},{"x":96,"y":5.43,"fill":"new"},{"x":97,"y":5.63,"fill":"new"},{"x":98,"y":5.32,"fill":"new"},{"x":99,"y":5.45,"fill":"new"},{"x":100,"y":5.48,"fill":"new"},{"x":101,"y":5.56,"fill":"new"},{"x":102,"y":5.57,"fill":"new"},{"x":103,"y":5.49,"fill":"new"},{"x":104,"y":5.36,"fill":"new"},{"x":105,"y":5.54,"fill":"new"},{"x":106,"y":5.31,"fill":"new"},{"x":107,"y":5.62,"fill":"new"},{"x":108,"y":5.62,"fill":"new"},{"x":109,"y":5.6,"fill":"new"},{"x":110,"y":5.51,"fill":"new"},{"x":111,"y":5.45,"fill":"new"},{"x":112,"y":5.56,"fill":"new"},{"x":113,"y":5.58,"fill":"new"},{"x":114,"y":5.57,"fill":"new"},{"x":115,"y":5.39,"fill":"new"},{"x":116,"y":5.69,"fill":"new"},{"x":117,"y":5.35,"fill":"new"},{"x":118,"y":5.63,"fill":"new"},{"x":119,"y":5.62,"fill":"new"},{"x":120,"y":5.54,"fill":"new"},{"x":121,"y":5.31,"fill":"new"},{"x":122,"y":5.69,"fill":"new"},{"x":123,"y":5.58,"fill":"new"},{"x":124,"y":5.48,"fill":"new"},{"x":125,"y":5.59,"fill":"new"},{"x":126,"y":5.68,"fill":"new"},{"x":127,"y":5.56,"fill":"new"},{"x":128,"y":5.5,"fill":"new"},{"x":129,"y":5.32,"fill":"new"},{"x":130,"y":5.62,"fill":"new"},{"x":131,"y":5.43,"fill":"new"},{"x":132,"y":5.6,"fill":"new"},{"x":133,"y":5.6,"fill":"new"},{"x":134,"y":5.54,"fill":"new"},{"x":135,"y":5.64,"fill":"new"},{"x":136,"y":5.41,"fill":"new"},{"x":137,"y":5.55,"fill":"new"},{"x":138,"y":5.61,"fill":"new"},{"x":139,"y":5.53,"fill":"new"},{"x":140,"y":5.62,"fill":"new"},{"x":141,"y":5.32,"fill":"new"},{"x":142,"y":5.4,"fill":"new"},{"x":143,"y":5.52,"fill":"new"},{"x":144,"y":5.52,"fill":"new"},{"x":145,"y":5.56,"fill":"new"},{"x":146,"y":5.49,"fill":"new"},{"x":147,"y":5.39,"fill":"new"},{"x":148,"y":5.56,"fill":"new"},{"x":149,"y":5.54,"fill":"new"},{"x":150,"y":5.37,"fill":"new"},{"x":151,"y":5.46,"fill":"new"},{"x":152,"y":5.63,"fill":"new"},{"x":153,"y":5.39,"fill":"new"},{"x":154,"y":5.48,"fill":"new"},{"x":155,"y":5.58,"fill":"new"},{"x":156,"y":5.4,"fill":"new"},{"x":157,"y":5.31,"fill":"new"},{"x":158,"y":5.64,"fill":"new"},{"x":159,"y":5.65,"fill":"new"},{"x":160,"y":5.5,"fill":"new"},{"x":161,"y":5.54,"fill":"new"},{"x":162,"y":5.51,"fill":"new"},{"x":163,"y":5.5,"fill":"new"},{"x":164,"y":5.59,"fill":"new"},{"x":165,"y":5.63,"fill":"new"},{"x":166,"y":5.46,"fill":"new"},{"x":167,"y":5.54,"fill":"new"},{"x":168,"y":5.58,"fill":"new"},{"x":169,"y":5.54,"fill":"new"},{"x":170,"y":5.27,"fill":"new"},{"x":171,"y":5.22,"fill":"new"},{"x":172,"y":5.56,"fill":"new"},{"x":173,"y":5.64,"fill":"new"},{"x":174,"y":5.34,"fill":"new"},{"x":175,"y":5.57,"fill":"new"},{"x":176,"y":5.53,"fill":"new"},{"x":177,"y":5.59,"fill":"new"},{"x":178,"y":5.66,"fill":"new"},{"x":179,"y":5.52,"fill":"new"},{"x":180,"y":5.43,"fill":"new"}],"x":"minute","y":"pickup_wait","geoms":["line","point"]}

For the first 60 minutes, pickup wait sits around 6.4 minutes, the current algorithm's usual level. The moment the switch happens at minute 61, wait does not jump straight to the new algorithm's 5.5-minute level. It drifts down instead, taking about 15 minutes to get there, and only after that does it settle in and stay close to 5.5 for the rest of the window.

Those first 15 minutes after every switch are carryover, visible now instead of only described. Any average that includes them is still partly describing the block that just ended.

=== step === concept
## The washout: discarding the minutes carryover has contaminated

So Hitch's fix is simple: throw away the contaminated minutes before averaging. Call the number of minutes discarded at the start of every block the washout. For a 60-minute block, Hitch sets the washout to 15 minutes, the same amount of time carryover takes to settle.

Here are 12 example one-minute readings from one block right after a switch, standing in for its full 60 minutes at the same one-in-four washout share.

```r
# Twelve example one-minute readings from one block right after a switch,
# standing in for its full 60 minutes at the same 1-in-4 washout share
block_minutes <- c(6.6, 6.5, 6.3, 5.6, 5.5, 5.6, 5.4, 5.5, 5.6, 5.4, 5.5, 5.5)
washout <- 15                  # minutes to discard, out of a 60-minute block
block_len <- 60

wasted_fraction <- washout / block_len
wasted_fraction
#> [1] 0.25

naive_mean <- mean(block_minutes)
clean_mean <- mean(block_minutes[4:12])     # drop the first 3, the same quarter as 15 of 60

c(naive_mean = naive_mean, clean_mean = clean_mean)
#> naive_mean clean_mean 
#>   5.750000   5.511111 
```

`wasted_fraction` says Hitch throws away one quarter of every block's data just to remove the carryover bias: 15 minutes discarded out of every 60. The twelve readings above carry that same one-in-four split, the first three still mixed with the previous block's effect, the remaining nine already settled near 5.5. Averaging over all twelve, `naive_mean`, comes out at 5.75, pulled up by that contaminated opening. Dropping the first three and averaging only the rest, `clean_mean`, lands at 5.51, much closer to the new algorithm's true 5.5-minute level.

That is the trade a washout makes: a cleaner average, bought by throwing away a quarter of the block's data.

=== step === concept
## The block-length trade-off: precision against carryover waste

The washout fraction is not fixed. It depends on how long a block is, and that turns block length into a real design decision.

Here is the same washout, compared at a 60-minute block length and a 120-minute one, alongside how many independent blocks each gives Hitch over the same 14 days.

```r
# Compare the washout fraction and block count at two block lengths
washout <- 15                          # minutes of carryover, fixed either way
block_len <- c(60, 120)                # minutes per block, two options

wasted_fraction <- washout / block_len
blocks_per_day <- 24 * 60 / block_len
total_blocks <- blocks_per_day * 14

data.frame(block_len, wasted_fraction, blocks_per_day, total_blocks)
#>   block_len wasted_fraction blocks_per_day total_blocks
#> 1        60           0.250             24          336
#> 2       120           0.125             12          168
```

Doubling the block length from 60 minutes to 120 does not change how long carryover takes to settle. It is still 15 minutes, so the wasted fraction drops from 0.25 to 0.125: the same 15-minute cost, spread over twice as much block.

But a 14-day test only has so many hours in it. At 60 minutes a block, that is 336 independent blocks to randomize the two algorithms across. At 120 minutes a block, it is only 168, because each block now takes twice as long to run. Every one of those blocks is one independent piece of evidence for the comparison between the two algorithms, so halving their count is not free: it widens the standard error on the estimate, even as the washout gets cheaper.

Longer blocks waste less to carryover and give up more independent blocks to compare. Shorter blocks do the opposite. Hitch has to price both sides before picking a block length, not just take whichever one looks cheaper on its own.

=== step === quiz
## Closing check: doubling Hitch's block length

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- Doubling the block length from 60 to 120 minutes cuts the wasted fraction from 25% to 12.5%, and it also cuts the number of independent blocks over 14 days from 336 to 168. ::ok Both move together. The 15-minute washout gets cheaper because it is now a smaller share of a longer block, but the test also gets fewer independent blocks to compare, because each one now takes twice as long to run.
- Doubling the block length cuts the wasted fraction from 25% to 12.5%, but the number of independent blocks stays at 336, since the 14-day test length has not changed. ::no
- Doubling the block length cuts the number of independent blocks from 336 to 168, but the wasted fraction stays at 25%, since the washout is still 15 minutes either way. ::no The washout is still 15 minutes, but 15 minutes is a smaller share of a 120-minute block than of a 60-minute one, so the wasted fraction falls too. Doubling the block length moves both numbers at once: a cheaper washout and fewer independent blocks.

=== step === tryit
## Your turn: compute the treatment effect from six example blocks

Every standard error in this lesson has been attached to one quantity: the treatment effect, the difference in average pickup wait between the new algorithm's blocks and the current algorithm's blocks. Here are six example blocks, three that ran the new algorithm and three that ran the current one, each with its own average pickup wait.

```r
# Six example blocks: three ran the new algorithm, three ran the current one
set.seed(42)
block_arm <- rep(c("new", "current"), each = 3)
block_wait <- round(rnorm(6, mean = ifelse(block_arm == "new", 5.5, 6.4), sd = 0.3), 2)

data.frame(block_arm, block_wait)
#>   block_arm block_wait
#> 1       new       5.91
#> 2       new       5.33
#> 3       new       5.61
#> 4   current       6.59
#> 5   current       6.52
#> 6   current       6.37

# Compute the mean wait under the new algorithm minus the mean wait
# under the current algorithm.
```
::check {"regex": "mean[(]block_wait\\x5Bblock_arm\\s*==\\s*\"new\"\\x5D[)]\\s*-\\s*mean[(]block_wait\\x5Bblock_arm\\s*==\\s*\"current\"\\x5D[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: about -0.88 minutes. The new algorithm's blocks average almost a minute less pickup wait than the current algorithm's blocks, close to Hitch's real 0.9-minute effect.", "no": "Average the new-algorithm blocks and the current-algorithm blocks separately, then subtract: mean(block_wait[block_arm == \"new\"]) - mean(block_wait[block_arm == \"current\"])."}
::solution
```r
# Mean wait under the new algorithm minus the mean wait under the current one
mean(block_wait[block_arm == "new"]) - mean(block_wait[block_arm == "current"])
#> [1] -0.8766667
```

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers interference and switchback designs in product experiments, the general problem Hitch's citywide pool is one instance of.
- Bojinov, I., Simchi-Levi, D., and Zhao, J. (2023). [Design and Analysis of Switchback Experiments](https://arxiv.org/abs/2009.00148). Management Science, 69(7), 3759 to 3777. Formalizes the switchback design and its carryover-aware estimators.
- Holtz, D., Lobel, F., Lobel, R., Liskovich, I., and Aral, S. (2025). [Reducing Interference Bias in Online Marketplace Experiments Using Cluster Randomization](https://doi.org/10.1287/mnsc.2020.01157). Management Science, 71(1), 390 to 406. A real marketplace meta-experiment measuring the interference bias a shared resource like Hitch's driver pool creates.
- Jones, B., and Kenward, M. G. (2014). [Design and Analysis of Cross-Over Trials](https://www.routledge.com/The-Design-and-Analysis-of-Cross-Over-Trials/Jones-Kenward/p/book/9781439861424). 3rd edition, CRC Press. The classical reference on crossover and carryover designs, the clinical-trial ancestor of the switchback.
- Chamandy, N. (2016). [Experimentation in a Ridesharing Marketplace](https://eng.lyft.com/experimentation-in-a-ridesharing-marketplace-b39db027a66e). Lyft Engineering Blog. A practitioner account of switchback experiments used at Lyft when a marketplace cannot be split into independent groups.

=== step === complete
## What a switchback design buys, and what it costs

A switchback design is what you reach for when there is only one system to test, and carving out a separate treatment group would just mean two groups bleeding into each other. Hitch could not split its riders or its neighborhoods, because every driver in the city is shared by everyone, so it randomized which algorithm ran at each point in time instead.

That choice buys Hitch a valid experiment, but it is not free. Two costs come with it, and this lesson worked through both with real numbers.

- Rides inside the same block resemble each other, because they share that block's drivers, demand and traffic. A standard error has to be built around the block, not the ride, or it understates how uncertain the estimate really is.
- Switching the whole city creates carryover: the first minutes after every switch still carry the previous block's effect. Discarding that washout window removes the bias, but it uses up part of every block, and the block length itself trades that cost against how many independent blocks the test gets to compare.

Price both of those before running a switchback test, and the comparison it hands back is one Hitch can actually trust.
