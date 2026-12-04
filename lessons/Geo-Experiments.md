---
title: "Interference and Network Effects Lesson 4: Geo Experiments"
catalog_blurb: "How a synthetic control picks comparable cities, and what a placebo test shows."
description: "Loopline tests a city-wide delivery fee waiver in Denver by building a synthetic control from five other cities, then a placebo test shows if the gap is real."
keywords: "geo experiment, synthetic control, placebo test, donor weights, pre-period fit, matched market test, causal inference, experiment design, A/B testing, city-level experiment"
post_type: "LESSON"
curriculum_id: "3.60.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "4"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_next: "Interference-Detection.html"
course_prev: "Switchback-Experiments.html"
---

=== step === cover
## Geo Experiments

Today let's understand geo experiments: how to test a policy that only works when a whole city gets it at once, never one customer at a time.

Loopline is a grocery delivery app running in twelve US metro markets. In Denver, one of the twelve, it waives the delivery fee on every order under $20. Rolling a policy like that out means picking one city and watching what happens there, because there is no way to give half of Denver the waiver and the other half nothing.

So here is the real question: compared to what? Here is Denver's real weekly order count, next to a blend of five other Loopline cities built to move just like Denver did before the policy started.

::widget synth-control {}

Watch the two lines for the first 20 weeks, then watch what happens once the policy begins. Switch to the Gap view above and you will see that same split as a single number: close to zero before the policy, then about 3.0 after it.

=== step === concept
## Why Denver's policy cannot be tested city by customer, or hour by hour
::prose-only pure motivation for the whole-city design; no data yet

Start with the shape of the policy itself, because that is what decides how you can test it.

The delivery fee waiver is not a banner or a button. It has to run for months at a stretch, and every customer and every merchant in Denver has to see the same price for it to work as a pricing policy at all. A shopper who pays $20.01 and gets charged the fee, while a neighbour pays $19.99 and gets it waived, is not a pricing policy. It is a glitch.

That rules out splitting the test inside Denver itself. You cannot hand half of Denver's customers the waiver and leave the other half paying the fee, the way you would split visitors between two versions of a checkout page. Both halves live in the same city, see the same advertising for the policy, and talk to each other.

It also rules out switching the policy on and off by the hour. A delivery fee waiver only works if customers can trust it will still be there tomorrow. Flip it on this morning and off this afternoon, and nobody plans an order around it, so you would be testing confusion, not the policy.

So Loopline does the only thing left: it turns the waiver on for one whole city, Denver, and leaves every other city as it was. That choice is what makes this a geo experiment: the unit that gets the policy is a city, not a customer and not an hour. It is also what makes the test harder than an ordinary A/B test. Instead of comparing thousands of customers inside one city, Loopline is left comparing a handful of cities against each other.

=== step === concept
## What the raw geo data looks like, and why a similar-sized city is not a comparable one

Loopline already runs delivery in eleven other cities besides Denver. Five of them are reasonable candidates to compare Denver against: Boise, Tulsa, Spokane, Fresno and Reno. For each of those five, and for Denver itself, Loopline has 20 weeks of data from before the policy started. Call that stretch the pre-period: the weeks you use to judge whether a city is a good comparison for Denver, before the policy changes anything.

Build that data and look at the first few weeks. Orders are counted in thousands, so 14.5 means 14,500 completed orders that week.

```r
# Build 20 weeks of pre-period completed orders for Denver and five candidate cities
set.seed(27)
denver <- round(rnorm(20, mean = 14.5, sd = 1.1), 2)
z_denver <- as.numeric(scale(denver))              # Denver's trend, standardized

set.seed(10007)
signal <- 0.93 * z_denver + sqrt(1 - 0.93^2) * rnorm(20)
boise <- round(9.0 + as.numeric(scale(signal)), 2)

set.seed(10007)
signal <- 0.81 * z_denver + sqrt(1 - 0.81^2) * rnorm(20)
tulsa <- round(11.5 + as.numeric(scale(signal)), 2)

set.seed(10062)
signal <- 0.58 * z_denver + sqrt(1 - 0.58^2) * rnorm(20)
spokane <- round(7.0 + as.numeric(scale(signal)), 2)

set.seed(10059)
signal <- 0.35 * z_denver + sqrt(1 - 0.35^2) * rnorm(20)
fresno <- round(14.0 + as.numeric(scale(signal)), 2)

set.seed(10206)
signal <- 0.20 * z_denver + sqrt(1 - 0.20^2) * rnorm(20)
reno <- round(6.0 + as.numeric(scale(signal)), 2)

geo_weekly <- data.frame(week = 1:20, denver, boise, tulsa, spokane, fresno, reno)
head(geo_weekly)
#>   week denver boise tulsa spokane fresno reno
#> 1    1  16.60 10.19 12.29    8.76  14.05 5.82
#> 2    2  15.76  9.51 11.64    8.34  14.46 6.94
#> 3    3  13.66  8.46 11.07    8.02  14.27 5.37
#> 4    4  12.90  7.37  9.77    5.08  12.22 7.31
#> 5    5  13.30  8.68 11.61    6.54  13.12 6.46
#> 6    6  14.82  9.79 12.58    6.84  13.20 6.43
```

Six columns of raw numbers are hard to compare by eye. What you actually want, for each candidate city, is its average weekly order count and how closely its week-to-week trend correlates with Denver's over those same 20 weeks.

Here is the average weekly order count and the correlation with Denver's trend for each candidate city.

::widget styled-table {"cols":["city","avg weekly orders (thousand)","correlation with Denver"],"rows":[["Denver","14.5","-"],["Fresno","14.0","0.35"],["Tulsa","11.5","0.81"],["Boise","9.0","0.93"],["Spokane","7.0","0.58"],["Reno","6.0","0.20"]],"title":"Average weekly orders and pre-period correlation with Denver","note":"Fresno is closest to Denver in size. Boise is smaller, but its trend tracks Denver most closely."}

Look at the averages first. Denver's orders average 14.5 thousand a week. Fresno is the closest match in size, at 14.0. Boise is the smallest of the five, at 9.0, well below Denver.

Size is not what you want to match on, though. What matters is whether a city's trend moves with Denver's: when Denver's orders climb, does the candidate's climb too, and when Denver's orders fall, does the candidate's fall too. That is exactly what correlation measures here.

Look at the table again, this time at the correlation column. Fresno's trend, the closest size match, correlates with Denver's at only 0.35: its order count bounces up and down on its own schedule, almost independent of Denver's. Boise's trend correlates with Denver's at 0.93, the highest of the five, even though Boise itself is less than two thirds of Denver's size. Whatever moves Boise's orders up and down week to week moves Denver's too, almost in lockstep.

So a city that looks like Denver in size is not the same as a city that behaves like Denver in trend. Boise, Tulsa and Spokane, all correlated above 0.55 with Denver, turn out to be better raw material for a comparison than Fresno's size match ever was.

=== step === concept
## Building a synthetic Denver out of five other cities
::prose-only the weights are this step's own stated fact; the widget that reads them back follows right after

None of the five candidate cities alone tracks Denver as closely as you would like, not even Boise at 0.93. So instead of picking one donor city, you build a blend of all five, a weighted average tuned to move like Denver did during the pre-period. This blend is called a synthetic control, and the real city it is built to match, Denver, is called the treated unit.

Here is how the weights are chosen. Each of the five cities, now called donor cities since they contribute to the blend, gets a weight: how much of that city's own order trend goes into the blend. Two rules apply.

Every weight has to be zero or positive, so no city counts against the blend. And the five weights have to add up to 1, so the blend stays on the same scale as a real city's order count.

Within those two rules, the weights are chosen to make the blend match Denver's trend as closely as possible: specifically, to minimize the summed squared gap between the blend and Denver, week by week, over the 20 pre-period weeks. Only those pre-period weeks are used to fit the weights. The 10 weeks after the policy started, the post-period, never enter the calculation, because those are the weeks the fitted blend is later compared against, and a fit that had already seen them would not be a fair comparison.

Fitting those weights on Loopline's data gives this blend for Denver:

| City | Weight |
|---|---|
| Boise | 0.50 |
| Tulsa | 0.33 |
| Spokane | 0.17 |
| Fresno | 0.00 |
| Reno | 0.00 |

Notice who is missing. Fresno, the city closest to Denver in size, gets a weight of zero. So does Reno.

The synthetic Denver is built almost entirely out of Boise and Tulsa, the two cities whose trends correlated most closely with Denver's, plus a smaller share of Spokane. Size never entered the calculation at all. Trend did.

=== step === widget
## Reading the synthetic control against the real city

The widget below runs exactly the fit you just read about: a blend of five donor cities, weighted to track one treated city as closely as possible during the pre-period. Its treated line is Denver. Its five donor lines, blended at the weights from the last step, are Boise, Tulsa, Spokane, Fresno and Reno, in that order.

Start on the Trajectories view and watch the dashed synthetic line sit almost on top of the solid treated line through the whole pre-period, then pull apart once the policy begins.

::widget synth-control {}

Switch to the Gap view and that same split turns into a single number over time. For the whole pre-period, the gap between Denver and its synthetic twin sits at about 0.01, close enough to zero that the blend and the real city are, for practical purposes, the same series. Once the policy starts, the gap jumps to about 3.0 and stays there.

That near-zero pre-period gap is what gives you the right to read the post-period gap as a real effect. If the blend had drifted away from Denver's real orders even before the policy started, a gap like 3.0 afterward could just be the blend getting worse over time, nothing to do with the delivery fee waiver at all. Because the fit holds almost exactly for 20 straight weeks beforehand, the 3.0 that shows up afterward has only one obvious explanation left: the policy itself.

=== step === quiz
## Quick check: what actually licenses reading the post-period gap

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The pre-period gap between Denver and its synthetic control sits close to zero. ::ok Right. A synthetic control that already matches the real city almost exactly before the policy gives you a baseline you can trust. Once that baseline holds, a gap that opens up afterward has nowhere else to come from except the policy.
- The donor pool includes five cities instead of just one. ::no
- The post-period ran for 10 weeks instead of a shorter window. ::no
- Denver and one of its donor cities have close to the same population. ::no A larger donor pool, a longer post-period and a size match between cities are all beside the point here. Fresno was the closest match to Denver in size and one of the weakest matches in trend, which is exactly why it got a weight of zero. What actually licenses the 3.0 gap as a real effect is that the synthetic control already tracked Denver almost exactly before the policy, so there is nothing else left to explain the split except the policy itself.

=== step === concept
## Why one treated city breaks the usual standard error
::prose-only the point is why no formula applies; the placebo test that answers it comes right after

An ordinary A/B test standard error comes from a simple fact: the test was repeated many times. Even inside one experiment, there are hundreds or thousands of independent customers, each one a tiny repeat of the same coin flip, and the standard error describes how much the average outcome would wobble if you ran that whole batch of coin flips again.

Loopline's geo experiment has no such repetition. There are not a thousand treated Denvers to average over. There is exactly one: the real Denver, which got the policy exactly once. You cannot ask how much Denver's gap would vary if you reran the experiment on Denver a thousand times, because Denver only ran it once, and it is the only city that did.

Without many independent repeats of the treatment, the usual formula for a standard error, the one built into `prop.test()` or an ordinary t-test, simply does not apply here. There is nothing to plug into it. So the question Loopline actually needs answered, whether a gap of 3.0 is bigger than ordinary week-to-week noise, needs a different kind of answer than a textbook confidence interval can give.

=== step === widget
## Would an untreated city have shown a gap this big anyway

Here is the trick that stands in for a standard error when only one city is treated. Pick one of the five donor cities, say Boise, and pretend for a moment that Boise got the policy instead of Denver. Boise did not, and nothing changed there at all.

But you can still run the exact same fitting procedure on Boise: build a synthetic Boise out of the remaining cities, fit the weights on the pre-period, and measure the post-period gap between the real Boise and its synthetic twin. This is called a placebo test, because Boise gets a fake treatment that never actually happened.

Do that once for each of the five donor cities and you get five placebo gaps: Boise -0.2, Tulsa 0.6, Spokane -0.5, Fresno -0.4 and Reno 0.9.

Every one of those five numbers is small, and they scatter on both sides of zero. That is exactly what you would expect from five cities that genuinely got nothing: whatever gap shows up between a city and its own synthetic twin, in a world with no policy anywhere, is just ordinary week-to-week noise, so it stays close to zero.

Now put Denver's real gap, 3.0, next to those five placebo gaps.

::widget chart-plotter {"data":[{"x":"Boise","y":-0.2,"fill":"placebo"},{"x":"Tulsa","y":0.6,"fill":"placebo"},{"x":"Spokane","y":-0.5,"fill":"placebo"},{"x":"Fresno","y":-0.4,"fill":"placebo"},{"x":"Reno","y":0.9,"fill":"placebo"},{"x":"Denver","y":3.0,"fill":"real"}],"geoms":["bar"],"x":"city","y":"gap","code":{"bar":"ggplot(df, aes(x = city, y = gap, fill = type)) +\n  geom_col()"}}

Denver's bar is nowhere near the other five. It is more than three times the size of the largest placebo gap, Reno's 0.9, and it sits well outside the scatter the five untreated cities produced from noise alone. A gap this far outside the placebo spread is what you want from a geo experiment: evidence that Denver's split is a real effect of the delivery fee waiver, not the kind of wobble an untreated city can produce on its own.

=== step === quiz
## Closing quiz: judging a new geo-experiment

Loopline is thinking about rolling the same waiver out to a different city next, and wants a check that genuinely tests whether the gap it measures there is bigger than ordinary noise, given that only one city gets the policy.

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Compute a standard 95% confidence interval the way you would for a test with many independent customers, and check whether zero falls inside it. ::no
- Run the exact same fit on the same treated city a second time and see whether the gap comes back the same. ::no
- Rerun the fitting procedure on each untreated city as if it alone had gotten the policy, and compare those placebo gaps with the real one. ::ok Right. That is the only one of the four that actually produces something to compare the real gap against: a spread of gaps you know come from noise alone, because none of those cities got the policy. A textbook interval assumes many independent units, which a geo experiment does not have, and refitting the same city again just rebuilds its exact numbers.
- Treat a bigger gap as automatically a more real effect, since the size of the lift speaks for itself. ::no A textbook 95% interval assumes the many independent units an ordinary A/B test has, which a single treated city does not. Refitting the same city a second time on the same data only returns the same gap, telling you nothing new. And a bigger gap is not automatically a realer one: what matters is whether it is bigger than the spread of gaps an untreated city can produce from noise alone, which is exactly what the placebo test checks.

=== step === tryit
## Your turn: rank Denver's gap against the placebo cities

There is no standard formula for a standard error when only one city gets a policy. What you do have is a handful of placebo gaps, the numbers five untreated cities produced from nothing but their own week-to-week noise, plus Denver's real gap of 3.0. Turning that comparison into one number does not need any new fitting at all.

Order the six gaps by their absolute size, from largest to smallest. Find where Denver's real gap lands in that order. Then divide its position by 6, the number of cities in the comparison. That fraction is a rank-based p-value: the share of the six cities, Denver included, that would have to show a gap at least as large as Denver's purely from the luck of which six cities happen to be in this comparison.

```r
# Six post-period gaps: five placebo cities plus Denver's real gap
gaps <- c(Boise = -0.2, Tulsa = 0.6, Spokane = -0.5, Fresno = -0.4, Reno = 0.9,
          Denver = 3.0)

# Order the six gaps by absolute size, largest first, then find where
# Denver's gap lands in that order and divide its position by 6.
```
::check {"regex": "order[(]abs[(]gaps[)]\\s*,\\s*decreasing\\s*=\\s*TRUE[)][\\s\\S]*which[(][\\s\\S]*==\\s*6[)][\\s\\S]*/\\s*6", "gate": true, "difficulty": "intermediate", "ok": "Right: a rank-based p of about 0.167. Denver's gap is the single largest of the six, so its rank is 1, and 1 divided by 6 cities is about 0.167, the smallest p-value this six-city comparison can ever report.", "no": "Order the gaps with order(abs(gaps), decreasing = TRUE), then find Denver's position with which(... == 6), since Denver is the 6th city listed in gaps, and divide that position by 6."}
::solution
```r
# Order the six gaps by absolute size, then find Denver's rank and divide by 6
ranked <- order(abs(gaps), decreasing = TRUE)   # positions, biggest absolute gap first
rank_denver <- which(ranked == 6)               # Denver is the 6th entry in gaps
p <- rank_denver / 6
p
#> [1] 0.1666667
```

A rank of 1 out of 6 is the best Denver's gap could possibly do, and it is still only a p of about 0.167. That is not a flaw in how the test was run. It is the honest cost of comparing six cities instead of six thousand customers: with only six units in total, 1/6 is the smallest p-value any gap, however large, can ever report here.

=== step === concept
## References
::prose-only a list of sources; no diagram needed

- Vaver, J. and Koehler, J. (2011). Measuring Ad Effectiveness Using Geo Experiments. Google. The geo-experiment design itself: cities and regions as the randomised unit.
- [Abadie, Diamond and Hainmueller (2010), Synthetic Control Methods for Comparative Case Studies (JASA)](https://doi.org/10.1198/jasa.2009.ap08746) - the method and its placebo-based inference, the fit and the rank-based test used throughout this lesson.
- [Abadie and Gardeazabal (2003), The Economic Costs of Conflict: A Case Study of the Basque Country (AER)](https://doi.org/10.1257/000282803321455188) - the paper that introduced the synthetic control method.
- Wang, P. and Vaver, J. (2017). Estimating Ad Effectiveness Using Geo Experiments in a Time-Based Regression Framework. Google. Matched-market tests built for a small number of geographic units, Loopline's six-city situation among them.
- [Kohavi, R., Tang, D. and Xu, Y. (2020), Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Geo and interference-aware experiment design in industry practice.

=== step === complete
## What a geo-experiment buys you, and what it costs

A geo experiment treats a whole city as the unit because Loopline's delivery fee waiver can only be rolled out, and trusted, at the level of a whole city at a time. That constraint leaves Denver with a handful of other cities to compare against, not thousands of customers.

Comparing cities by size alone would have pointed you at Fresno. Comparing them by how closely their trend moved with Denver's pointed you at Boise, Tulsa and Spokane instead, and fitting nonnegative weights that sum to 1 on the pre-period alone turned those three into a synthetic Denver that matched the real city within 0.01 for 20 straight weeks, then diverged from it by about 3.0 once the policy began.

That near-zero pre-period gap is what let you read the 3.0 as an effect. And because there was only one treated city, judging whether 3.0 was bigger than ordinary noise took a placebo test, not a textbook standard error: refitting the same procedure on each untreated city and comparing the real gap against the spread of gaps that showed up with no policy anywhere. Denver's gap ranked first of six, for a p of about 0.167, the smallest value six cities can ever report, no matter how large the real effect underneath it.

So a geo experiment buys you a way to test a policy that can only be switched on for a whole city at a time. What it costs you is units. Where an ordinary test can run on thousands of customers and report a p-value in the thousandths, a geo experiment with six cities in total can never report anything smaller than 1/6.
