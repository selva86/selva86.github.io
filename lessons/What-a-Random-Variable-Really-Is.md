---
title: "Probability and Estimation Lesson 1: What a random variable really is"
catalog_blurb: "What a random variable is, and why its expectation never depends on your sample."
description: "A random variable is a rule, not a wiggling number. Learn to tell discrete from continuous, and why its expectation never depends on your sample size."
keywords: "random variable, discrete random variable, continuous random variable, expectation, variance, binomial distribution, sampling distribution, R"
post_type: "LESSON"
curriculum_id: "4.10.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "1"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "The-Four-Distributions-Inference-Runs-On.html"
course_prev: ""
---

=== step === cover
## What a random variable really is

Kavya runs a small sourdough stall. Every morning she bakes 20 loaves, and by closing time some of them have sold. Over the last 20 mornings in her logbook, the daily count jumps around: 16 on one day, 12 on another, 18 on a strong morning.

Here is that 20-day logbook, one bar per morning.

::widget chart-plotter {"data":[{"x":1,"y":16},{"x":2,"y":16},{"x":3,"y":15},{"x":4,"y":12},{"x":5,"y":17},{"x":6,"y":12},{"x":7,"y":12},{"x":8,"y":14},{"x":9,"y":14},{"x":10,"y":18},{"x":11,"y":17},{"x":12,"y":17},{"x":13,"y":14},{"x":14,"y":16},{"x":15,"y":14},{"x":16,"y":15},{"x":17,"y":14},{"x":18,"y":10},{"x":19,"y":16},{"x":20,"y":14}],"geoms":["bar"],"x":"day","y":"sold","code":{"bar":"ggplot(kavya_days, aes(factor(day), sold)) +\n  geom_col()"}}

Across 20 mornings, the daily count changes from bar to bar. Before computing averages or probabilities, we need to be clear about what kind of object "loaves sold" is.

=== step === concept
::prose-only grounded in the cover's bar chart of Kavya's 20 logged days
## A random variable is a rule, not a number

Each bar in the chart is a single observed number: 16, 12, or 18. Our real interest is the mechanism that produces a fresh number every morning.

Write X for the number of loaves Kavya sells today. X is not 16 or 12. It is the rule: count how many of the 20 baked loaves have sold by closing time. That rule stays fixed from day to day; what changes is the morning you observe.

[KEY INSIGHT]
A random variable is a fixed rule that turns an unknown outcome into a number, rather than a number wiggling on its own. The randomness lies in which morning unfolds, not in the counting rule.

=== step === concept
::prose-only the possible-values list 0 through 20
## Discrete random variables: counting the loaves sold

However busy or quiet the morning is, Kavya's sales count X can take only one of 21 possible values: 0, 1, 2, 3, and so on up to 20. She does not sell half a loaf, so 14.5 is impossible, and she only baked 20, so 23 is out as well.

If you write down every value X could take, you get a countable list with clean gaps between neighbours. Nothing falls between 14 and 15; the next possible count after 14 is 15.

When a random variable's possible values can be counted off one at a time, even if the list is long, we call it a discrete random variable. Loaves sold is a discrete random variable.

=== step === concept
::prose-only the three weighings beside step 3's discrete list
## Continuous random variables: the weight of a loaf

Now consider a different measurement from the same stall: the weight of a single loaf. Kavya's loaves come out close to 900 grams each, and three weighings on her kitchen scale read 897.4 grams, 900.1 grams and 902.6 grams.

Unlike loaves sold, weight cannot be pinned to a countable list. Between 900.1 and 902.6 grams you can have 901 grams; between 900.1 and 901 there is 900.5; between 900.1 and 900.5 there is 900.3, and you can keep subdividing without end. No matter how close two weights are, another weight can always fall between them.

A random variable with this property, where values fill an unbroken range so they cannot be counted off one by one, is a continuous random variable. Loaf weight is continuous, while loaves sold is discrete.

[NOTE]
Neither the number of decimal places you record nor the presence of a minimum or maximum decides the type. What decides it is whether another value can always fit between any two readings. Loaves sold caps out at 20 and is discrete; loaf weight is bounded by the size of the oven and is still continuous.

=== step === quiz
## Quick check: discrete or continuous

Kavya starts logging one more thing: how many minutes her oven stays on each morning. Three mornings read 42.0, 42.3 and 42.31.

Is "minutes the oven stays on" discrete or continuous?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Discrete, because the oven's timer only displays a couple of decimal places ::no
- Continuous, because between any two readings, like 42.3 and 42.31, infinitely many more readings could in principle sit in between ::ok Right. Rounding on the screen is a limit of the timer, not of elapsed time. Any two durations still leave room for a finer duration between them, which makes this variable continuous.
- Discrete, because the oven cannot stay on forever, so there has to be some maximum number of minutes it runs ::no Neither rounding on a display nor having an upper bound makes a variable discrete. Loaves sold is discrete because its values form a countable list with gaps between them, whereas oven time always allows another value between any two readings.

=== step === concept
::prose-only 14.65 set directly against 15
## A population figure versus a sample statistic

Kavya has run this stall for about three years, roughly 900 mornings. Over that entire run, 75% of the loaves she bakes have sold by closing time. That 75% does not come from one busy Tuesday or a single week; it captures the stall's long-run behaviour and stays the same whether you ask about last year or this one. A fixed number like that is a population figure, a property of the underlying process rather than of any single batch of days.

Her logbook of 20 mornings is a sample, a short slice drawn from that long run. Across those 20 days, she averaged 14.65 loaves sold, slightly below 20 times 0.75, which is 15. A gap that small is normal when you look at only 20 mornings from a 75% long-run rate: the population average is 15, while 14.65 is simply what this 20-day sample produced.

Expectation and variance give us precise ways to describe that fixed underlying process separately from whatever a single sample shows.

=== step === widget
## Expectation as a long-run average

Given a fixed 75% sell-through rate, what should we expect for X, the number of loaves sold on a typical morning?

We can simulate the stall in R using `rbinom()`, which draws from a binomial distribution. Pass it the number of independent chances (20 loaves, each either selling or not) and the sale probability for each loaf (0.75), and it returns how many sold. One call to `rbinom(1, 20, 0.75)` simulates a single morning; wrapping it in `replicate()` repeats the draw 2,000 times.

```r
# Simulate 2,000 bakery mornings at a 75% sell-through rate and average them
set.seed(42)
sim_days <- replicate(2000, rbinom(1, 20, 0.75))
mean(sim_days)
#> [1] 15.058
```

Over those 2,000 simulated mornings, the mean comes out to 15.058 instead of 14.65. With 2,000 mornings, random day-to-day noise averages out much more than it can in Kavya's 20-day logbook, and adding even more simulated mornings pulls the average closer to one fixed value.

That value is the expectation of X, written E[X]: the long-run average X approaches if the process repeats indefinitely. For a count of n independent trials that each succeed with probability p (here 20 loaves, each selling with probability 0.75), a formula gives E[X] directly without simulating.

```r
# The shortcut for a count built from n independent chances at probability p
20 * 0.75
#> [1] 15
```

Multiplying n by p gives 20 times 0.75 = 15, right beside the 15.058 from the 2,000-morning simulation. The formula gives the true mean directly, and the simulation converges toward that same number.

Try the simulator below to watch simulated mornings accumulate at Kavya's 75% rate.

::widget luck-simulator {"trials": 20, "p": 0.75, "observed": 18, "unit": "loaves sold out of 20"}

Each bar shows how many simulated mornings ended with that count of loaves sold out of 20. Click "Run 100" or "Run 1,000" a few times and watch the main peak build around 15, matching the formula. The orange bars highlight mornings with 18 or more loaves sold, an unusually strong day for Kavya's stall. As you add more simulated mornings, you can see how uncommon those orange bars are compared with the cluster around 15.

[KEY INSIGHT]
E[X] = 15 is a property of the rule: 20 loaves at a 75% sell-through rate. It does not depend on which 20 days appear in Kavya's logbook or how many mornings you simulate. Kavya's 20 real days averaged 14.65 and the 2,000 simulated days averaged 15.058, yet neither average is E[X]. The expectation is always 15 because it belongs to the process, not to any sample drawn from it.

=== step === widget
## Seeing the spread: variance in the simulated days

E[X] = 15 tells you where daily sales are centred, but not how far a typical morning strays from that centre. Variance measures that spread.

`sim_days` still holds the 2,000 mornings you just simulated. A quick frequency table shows the full distribution of counts.

```r
# Tabulate how many of the 2,000 simulated mornings landed on each count
table(sim_days)
#> sim_days
#>   8   9  10  11  12  13  14  15  16  17  18  19  20 
#>   4   6  16  43 147 211 325 385 376 286 143  47  11 
```

Here is that tally as a bar chart.

::widget chart-plotter {"data":[{"x":8,"y":4},{"x":9,"y":6},{"x":10,"y":16},{"x":11,"y":43},{"x":12,"y":147},{"x":13,"y":211},{"x":14,"y":325},{"x":15,"y":385},{"x":16,"y":376},{"x":17,"y":286},{"x":18,"y":143},{"x":19,"y":47},{"x":20,"y":11}],"geoms":["bar"],"x":"sold","y":"count","code":{"bar":"ggplot(sim_tally, aes(factor(sold), count)) +\n  geom_col()"}}

Most of the 2,000 mornings cluster around 14, 15 and 16, with far fewer out near 9 or 20. Tall in the middle and thin in the tails is the familiar shape of 2,000 draws at a 75% rate, and Kavya's 20 real mornings (averaging 14.65) are a small, noisier slice of the same distribution.

Variance measures the spread of that distribution by taking the average squared distance of every value from the centre, 15. Squaring keeps misses on opposite sides from cancelling out: a morning 3 loaves below 15 and a morning 3 loaves above 15 both contribute the same positive squared error.

```r
# Measure how far each simulated morning landed from 15, squared, then average
sq_dist_from_15 <- (sim_days - 15)^2
mean(sq_dist_from_15)
#> [1] 3.913
```

Computed directly, the variance of the 2,000 simulated mornings is 3.913. Just as with expectation, a closed-form formula gives the theoretical value without simulating: for a count of n independent trials with success probability p, the variance is n times p times (1 minus p).

```r
# The shortcut for variance: n times p times (1 minus p)
20 * 0.75 * (1 - 0.75)
#> [1] 3.75
```

The formula gives 3.75, close to the simulated 3.913, with the small gap coming from having 2,000 mornings rather than infinitely many. Take the square root of either number and you get a typical swing of about 1.94 loaves around 15, back in the original units of loaves, which is easier to picture than squared loaves.

```r
# The typical swing, in loaves, instead of loaves squared
sqrt(20 * 0.75 * (1 - 0.75))
#> [1] 1.936492
```

A morning anywhere from 13 to 17 loaves is therefore unremarkable, falling comfortably within one typical swing of 15. Written Var(X), this variance is the second fixed number attached to the rule: Var(X) = 3.75 alongside E[X] = 15.

=== step === quiz
## Closing quiz: the rule's number versus one sample's number

We have seen three averages for Kavya's daily sales: 14.65 from her 20 real mornings, 15.058 from the 2,000 simulated mornings, and 15 from 20 times 0.75. Which one is E[X], fixed by the rule regardless of which days or how many mornings you sample?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 14.65, because it came from Kavya's own real logbook, not a simulation ::no
- 15, because it comes from the rule itself, 20 loaves at a 75% sell-through rate, and does not depend on which days or how many mornings get sampled ::ok Right. 15 comes straight from n times p (20 times 0.75), so it stays put regardless of which 20 real days Kavya logs or how many mornings you simulate.
- 15.058, because running more simulated mornings makes it the more accurate answer ::no Both of the other averages are real sample results, not E[X]. 14.65 reflects Kavya's 20 recorded mornings, and 15.058 reflects one 2,000-morning simulation run. Change the random seed and that simulated average shifts slightly, to something like 14.97 or 15.11. E[X] never moves because it is set by n = 20 and p = 0.75, not by any sample.

=== step === tryit
## Your turn: expectation and variance for a new rate

Kavya is testing a slower weekend recipe. Historically, only 60% of the 20 loaves she bakes on weekends sell by closing time, down from the usual 75%.

Simulate 2,000 of these weekend mornings at the 60% rate, then compute their mean and their average squared distance from the theoretical centre.

```r
# sim_days above was simulated at Kavya's usual 75% sell-through rate.
# Simulate 2,000 weekend mornings instead, where only 60% of the 20
# loaves sell: replicate(2000, rbinom(1, 20, 0.6)). Store the result,
# then print its mean, and the average squared distance of each value
# from 20 times 0.6.
# Four lines. Press Check when you have them.
```
::check {"regex": "rbinom[(]1,\\s*20,\\s*0.6[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: a mean near 12 (20 times 0.6) and an average squared distance near 4.8 (20 times 0.6 times 0.4). Changing the rate moves both centre and spread, while the same formulas still track the simulation.", "no": "Swap 0.75 for 0.6 inside rbinom(): replicate(2000, rbinom(1, 20, 0.6)). Then run mean() on the simulated counts, and run mean() again on the squared distance of each count from 20 times 0.6."}
::solution
```r
# Simulate 2,000 weekend mornings at a 60% sell-through rate
set.seed(7)
weekend_days <- replicate(2000, rbinom(1, 20, 0.6))
mean(weekend_days)
#> [1] 11.9845
mean((weekend_days - 12)^2)
#> [1] 4.7125
```

The simulated mean of 11.9845 comes in right next to 12 (20 times 0.6), and the simulated spread of 4.7125 tracks 4.8 (20 times 0.6 times 0.4). Even at the lower weekend rate, the simulation lines up closely with both closed-form formulas.

=== step === concept
::prose-only the sources are text, not a visual
## References

If you want to go deeper, these references cover the same ground in more formal detail:

- [Wasserman, L., *All of Statistics* (Springer), Chapter 2, Random Variables](https://doi.org/10.1007/978-0-387-21736-9) - a concise introduction to formal random variable definitions.
- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 2, Transformations and Expectations](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - a fuller mathematical treatment of expectation and variance, including why the formulas work.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6.1, What is a Probability Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda361.htm) - a free online reference on discrete and continuous probability functions.
- Khan Academy, Random Variables (Statistics and Probability library) - short videos and practice problems on the discrete versus continuous distinction.

=== step === complete
## Why E[X] describes the rule, not the dataset

From start to finish, two things never changed: the batch size of 20 loaves and the 75% sell-through rate. Because those stayed fixed, E[X] = 15 and Var(X) = 3.75 stayed fixed too. What changed each time was the sample in front of you: 14.65 across Kavya's 20 real mornings, 15.058 across the 2,000 simulated mornings, and a slightly different number if you ran the simulation with another seed.

Neither 14.65 nor 15.058 is wrong. Both are samples drawn from a process whose true centre and spread stay put, which is why E[X] and Var(X) describe the rule rather than any single dataset, including Kavya's logbook.

Next, you will meet four distributions (the normal, the t, the chi-squared and the F) built on this same idea of a rule with a fixed centre and spread, and see what each one actually represents.
