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

Kavya runs a small sourdough stall. Every morning she bakes 20 loaves, and by closing time some of them have sold. Her logbook covers the last 20 mornings, and the count shifts from day to day: 16 one day, 12 on another, 18 on a good one.

Here are all 20 of those mornings, one bar per day.

::widget chart-plotter {"data":[{"x":1,"y":16},{"x":2,"y":16},{"x":3,"y":15},{"x":4,"y":12},{"x":5,"y":17},{"x":6,"y":12},{"x":7,"y":12},{"x":8,"y":14},{"x":9,"y":14},{"x":10,"y":18},{"x":11,"y":17},{"x":12,"y":17},{"x":13,"y":14},{"x":14,"y":16},{"x":15,"y":14},{"x":16,"y":15},{"x":17,"y":14},{"x":18,"y":10},{"x":19,"y":16},{"x":20,"y":14}],"geoms":["bar"],"x":"day","y":"sold","code":{"bar":"ggplot(kavya_days, aes(factor(day), sold)) +\n  geom_col()"}}

Across those twenty mornings, the count keeps landing somewhere different. We start with a basic question: what kind of thing is "loaves sold"?

=== step === concept
::prose-only grounded in the cover's bar chart of Kavya's 20 logged days
## A random variable is a rule, not a number

Each bar is a single number: 16, 12, or 18. What matters is the process that produces that number, morning after morning.

Call it X, the number of loaves Kavya sells today. X is not 16 or 12. X is the rule: count how many of the 20 baked loaves find a buyer by closing time. The rule stays the same every day. Only the outcome changes from one morning to the next.

[KEY INSIGHT]
A random variable is a rule that assigns a number to an uncertain outcome, rather than a number changing on its own. The randomness lies in which outcome a morning delivers, while the rule that turns that outcome into a number stays fixed.

=== step === concept
::prose-only the possible-values list 0 through 20
## Discrete random variables: counting the loaves sold

Look closely at X, the number of loaves Kavya sells today. However busy or quiet the morning, X can only take one of 21 possible values: 0, 1, 2, 3, and so on, up to 20. It cannot be 14.5, because she does not sell half a loaf, and it cannot be 23, because she only baked 20.

If you write out every value X could take, you get a countable list: 0, 1, 2, 3, all the way to 20. Nothing fits between 14 and 15; after 14, the next possible value is 15.

When a random variable's possible values form a list you can count off one at a time, even a long list, we call it a discrete random variable. Loaves sold is discrete.

=== step === concept
::prose-only the three weighings beside step 3's discrete list
## Continuous random variables: the weight of a loaf

Now consider a different measurement from the same stall: the weight of one loaf. Kavya's loaves weigh close to 900 grams each. Three weighings on her kitchen scale came back 897.4 grams, 900.1 grams and 902.6 grams.

Unlike loaves sold, weight does not sit on a countable list. Between 900.1 grams and 902.6 grams sits 901 grams. Between 900.1 and 901 sits 900.5. Between 900.1 and 900.5 sits 900.3, and you can keep subdividing like that forever. However finely you narrow the gap between two weights, another weight still fits inside it.

When a random variable's possible values cannot be listed one at a time because another value always fits between any two, it is a continuous random variable. A loaf's weight is continuous.

[NOTE]
The test is whether another value always fits between any two readings. It does not depend on how many decimal places you wrote down, or on whether the variable has a lower or upper bound. Loaves sold caps out at 20 and is still discrete; a loaf's weight is bounded by the size of the oven and is still continuous.

=== step === quiz
## Quick check: discrete or continuous

Kavya starts logging one more thing: how many minutes her oven stays on each morning. Three mornings read 42.0, 42.3 and 42.31.

Is "minutes the oven stays on" discrete or continuous?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Discrete, because the oven's timer only displays a couple of decimal places ::no
- Continuous, because between any two readings, like 42.3 and 42.31, infinitely many more readings could in principle sit in between ::ok Right. What the timer displays is a limit of the display, not of the time itself. Between any two readings there is always a finer one, which makes the variable continuous.
- Discrete, because the oven cannot stay on forever, so there has to be some maximum number of minutes it runs ::no Rounding on a display and having an upper bound do not make a variable discrete. Loaves sold is discrete because its values form a countable list with nothing in between; oven minutes are continuous because another reading always fits between any two.

=== step === concept
::prose-only 14.65 set directly against 15
## A population figure versus a sample statistic

Kavya has run this stall for about three years, around 900 mornings. Across all of them, 75% of what she bakes sells by closing time. That 75% describes the stall's long-run behaviour, staying the same whether you ask about this year or last year. A number like that is a population figure: a property of the process itself, here the 75% sell-through rate, rather than of one small batch of days.

Her logbook of 20 mornings is a sample drawn from that long run. In this sample, the average is 14.65 loaves sold, rather than 20 times 0.75, which is 15. A gap like that is normal when you only look at 20 mornings from a 75% long-run rate. The population figure is fixed at 15, while 14.65 is simply the sample average from these 20 mornings.

Expectation and variance formalize that split between the fixed behaviour of the process and the numbers any single sample gives you.

=== step === widget
## Expectation as a long-run average

To see what a fixed 75% sell-through rate implies for X, we can simulate it. `rbinom()` draws from a binomial distribution: give it a number of independent chances, here 20 loaves that each either sell or do not, and a probability for each one, here 0.75, and it returns how many sold. One call to `rbinom(1, 20, 0.75)` gives one simulated morning. Repeat that 2,000 times with `replicate()` to generate 2,000 simulated mornings.

```r
# Simulate 2,000 bakery mornings at a 75% sell-through rate and average them
set.seed(42)
sim_days <- replicate(2000, rbinom(1, 20, 0.75))
mean(sim_days)
#> [1] 15.058
```

Across those 2,000 simulated mornings, the average is 15.058 instead of 14.65. With 2,000 mornings instead of Kavya's 20, the sample average tracks the long-run behaviour much more closely. Simulate even more mornings and the average settles toward one fixed number.

That fixed number is the expectation of X, written E[X]: the long-run average X would approach if the rule ran forever. For a count of n independent chances at probability p each, such as 20 loaves each selling independently with probability 0.75, a direct formula gives E[X] without simulating.

```r
# The shortcut for a count built from n independent chances at probability p
20 * 0.75
#> [1] 15
```

Multiplying n by p, 20 times 0.75, gives 15. That sits right next to the 2,000-morning average because the formula and the simulation target the same fixed number from two sides.

Press the buttons below to simulate mornings at Kavya's 75% rate and watch the counts accumulate.

::widget luck-simulator {"trials": 20, "p": 0.75, "observed": 18, "unit": "loaves sold out of 20"}

Each bar shows how many simulated mornings ended with that count of loaves sold out of 20. Press "Run 100" or "Run 1,000" a few times and watch the pile form around 15, matching the formula. The orange bars mark mornings with 18 or more loaves sold, a good morning by Kavya's usual standard. Keep adding runs and you will see how sparse those orange bars stay beside the peak around 15.

[KEY INSIGHT]
E[X] = 15 belongs to the rule itself: 20 loaves and a 75% rate. It does not change with which 20 days appear in Kavya's logbook or how many mornings you simulate. Her 20 logged days averaged 14.65 and the 2,000 simulated days averaged 15.058, whereas E[X] stays fixed at 15 because it describes the rule rather than any sample drawn from it.

=== step === widget
## Seeing the spread: variance in the simulated days

E[X] = 15 tells you where loaves sold is centred, but not how far a typical morning strays from that centre. Variance measures that spread.

`sim_days` still holds the 2,000 simulated mornings. Tabulating them shows the whole shape of where they landed.

```r
# Tabulate how many of the 2,000 simulated mornings landed on each count
table(sim_days)
#> sim_days
#>   8   9  10  11  12  13  14  15  16  17  18  19  20 
#>   4   6  16  43 147 211 325 385 376 286 143  47  11 
```

Here is that tally as a bar chart.

::widget chart-plotter {"data":[{"x":8,"y":4},{"x":9,"y":6},{"x":10,"y":16},{"x":11,"y":43},{"x":12,"y":147},{"x":13,"y":211},{"x":14,"y":325},{"x":15,"y":385},{"x":16,"y":376},{"x":17,"y":286},{"x":18,"y":143},{"x":19,"y":47},{"x":20,"y":11}],"geoms":["bar"],"x":"sold","y":"count","code":{"bar":"ggplot(sim_tally, aes(factor(sold), count)) +\n  geom_col()"}}

Most of the 2,000 mornings cluster around 14, 15 and 16, with far fewer out at 9 or 20. That shape, tall in the middle and thin at the edges, is what 2,000 mornings at a 75% rate look like. Kavya's 20 logged mornings, averaging 14.65, are a small, noisier slice of the same pile.

Variance measures the spread of that pile as the average squared distance of every value from the centre, 15. We square each distance so that a morning 3 loaves below 15 and a morning 3 loaves above 15 both register as positive misses of the same size, instead of cancelling each other out.

```r
# Measure how far each simulated morning landed from 15, squared, then average
sq_dist_from_15 <- (sim_days - 15)^2
mean(sq_dist_from_15)
#> [1] 3.913
```

That gives the variance of the 2,000 simulated mornings by hand: 3.913. Just as with expectation, a shortcut gives the theoretical value without simulating. For a count of n independent chances at probability p each, the variance is n times p times (1 minus p).

```r
# The shortcut for variance: n times p times (1 minus p)
20 * 0.75 * (1 - 0.75)
#> [1] 3.75
```

That comes out to 3.75, close to the by-hand 3.913. The small gap remains because 2,000 mornings is a large sample rather than an infinite run. Take the square root of either number and you get a typical swing of about 1.94 loaves around 15, back in loaves rather than squared loaves, which is easier to picture.

```r
# The typical swing, in loaves, instead of loaves squared
sqrt(20 * 0.75 * (1 - 0.75))
#> [1] 1.936492
```

So a count around 13 to 17 loaves on any given morning is unremarkable: it sits well within one typical swing of 15. Written Var(X), this variance is the second fixed number the rule carries: Var(X) = 3.75, alongside E[X] = 15.

=== step === quiz
## Closing quiz: the rule's number versus one sample's number

Three numbers have come up for how many loaves Kavya sells: 14.65, the average of her 20 logged mornings; 15.058, the average of the 2,000 simulated mornings; and 15, which is 20 times 0.75. Which one is E[X], fixed by the rule regardless of which days or how many mornings you sample?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 14.65, because it came from Kavya's own real logbook, not a simulation ::no
- 15, because it comes from the rule itself, 20 loaves at a 75% sell-through rate, and does not depend on which days or how many mornings get sampled ::ok Right. 15 comes straight from n times p, 20 times 0.75, and stays the same no matter which 20 days Kavya logs or how many mornings you simulate.
- 15.058, because running more simulated mornings makes it the more accurate answer ::no Both of the other numbers are valid averages, yet neither is E[X]. 14.65 comes from Kavya's 20 logged mornings, and 15.058 comes from one run of 2,000 simulated mornings. Run the simulation with a different seed and you would get another average, maybe 14.97 or 15.11. E[X] never moves because it belongs to the rule, n = 20 and p = 0.75, rather than to any sample.

=== step === tryit
## Your turn: expectation and variance for a new rate

Kavya is testing a slower weekend recipe. On weekends, historically only 60% of the 20 loaves she bakes sell by closing time, instead of the usual 75%.

Simulate 2,000 weekend mornings at this new rate, then compute the mean and the average squared distance from the centre the rule predicts.

```r
# sim_days above was simulated at Kavya's usual 75% sell-through rate.
# Simulate 2,000 weekend mornings instead, where only 60% of the 20
# loaves sell: replicate(2000, rbinom(1, 20, 0.6)). Store the result,
# then print its mean, and the average squared distance of each value
# from 20 times 0.6.
# Four lines. Press Check when you have them.
```
::check {"regex": "rbinom[(]1,\\s*20,\\s*0.6[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: the mean sits near 12 (20 times 0.6) and the average squared distance sits near 4.8 (20 times 0.6 times 0.4).", "no": "Change the probability inside the rbinom() call you used for the usual rate: replicate(2000, rbinom(1, 20, 0.6)) in place of 0.75. Then run mean() on the result, and mean() again on the squared distance of each value from 20 times 0.6."}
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

The simulated mean, 11.9845, lands close to 12 (20 times 0.6), and 4.7125 lands close to 4.8 (20 times 0.6 times 0.4). At this new rate, the simulation matches the closed-form shortcuts just as closely.

=== step === concept
::prose-only the sources are text, not a visual
## References

If you want to go further:

- [Wasserman, L., *All of Statistics* (Springer), Chapter 2, Random Variables](https://doi.org/10.1007/978-0-387-21736-9) - a compact, rigorous introduction to these definitions.
- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 2, Transformations and Expectations](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - a fuller treatment of expectation and variance, including why the shortcuts work.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6.1, What is a Probability Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda361.htm) - a free reference page on discrete and continuous probability functions.
- Khan Academy, Random Variables (Statistics and Probability library) - short videos and practice problems on the discrete versus continuous split.

=== step === complete
## Why E[X] describes the rule, not the dataset

Two things never changed: the batch size of 20 loaves and the 75% sell-through rate. Because those stayed put, E[X] = 15 and Var(X) = 3.75 stayed put too. What changed each time was the sample in front of you: 14.65 across Kavya's 20 logged mornings, 15.058 on the first run of 2,000 simulated mornings, and something slightly different if you reran the simulation with a different seed.

Neither 14.65 nor 15.058 is wrong. Both are samples drawn from a rule whose true centre and spread stay fixed. In that sense, E[X] and Var(X) describe the rule itself rather than any single dataset, including Kavya's logbook.

Next, you will meet four distributions, the normal, the t, the chi-squared and the F, built on this same idea of a rule with a fixed centre and spread, and see what each one is the distribution of.
