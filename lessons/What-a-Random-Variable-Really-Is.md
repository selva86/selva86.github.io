---
title: "Probability and Estimation Lesson 1: Random Variables, Expectation, and Variance"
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
## Random Variables, Expectation, and Variance

Kavya runs a small sourdough stall. Every morning she bakes 20 loaves, and by closing time some number of them have sold. Across the last 20 mornings in her logbook, the count moves around: 16 one morning, 12 another, 18 on a busy day.

Here are all 20 of those mornings, one bar per day.

::widget chart-plotter {"data":[{"x":1,"y":16},{"x":2,"y":16},{"x":3,"y":15},{"x":4,"y":12},{"x":5,"y":17},{"x":6,"y":12},{"x":7,"y":12},{"x":8,"y":14},{"x":9,"y":14},{"x":10,"y":18},{"x":11,"y":17},{"x":12,"y":17},{"x":13,"y":14},{"x":14,"y":16},{"x":15,"y":14},{"x":16,"y":15},{"x":17,"y":14},{"x":18,"y":10},{"x":19,"y":16},{"x":20,"y":14}],"geoms":["bar"],"x":"day","y":"sold","code":{"bar":"ggplot(kavya_days, aes(factor(day), sold)) +\n  geom_col()"}}

Twenty mornings, and the tally keeps landing in a different place. Before doing any math with counts like these, you need a clean answer to one question: what kind of thing is "loaves sold"?

=== step === concept
::prose-only grounded in the cover's bar chart of Kavya's 20 logged days
## A random variable is a rule, not a number

Each bar in that chart is a single day's count: 16, 12, or 18. What you actually want to study is the process that produces a count like that, morning after morning.

Call it X, the number of loaves Kavya sells on a given day. X is not 16, and it is not 12. X is the rule itself: take the 20 loaves baked that morning and count how many find a buyer by closing time. The rule stays fixed from day to day. What changes is the outcome of the day, so applying the same rule on different mornings hands you different numbers.

[KEY INSIGHT]
A random variable is a rule that turns an uncertain outcome into a number, not a number that wiggles on its own. The randomness lives in what happens on a given morning, not in the counting rule. Because the rule stays fixed, you can study how X behaves before tomorrow's stall even opens.

=== step === concept
::prose-only the possible-values list 0 through 20
## Discrete random variables: counting the loaves sold

However busy or quiet the morning, X can only land on one of 21 possible values: 0, 1, 2, 3, and so on, up to 20. It cannot be 14.5, because Kavya sells whole loaves, not halves, and it cannot be 23, because she only baked 20.

Write down every value X could take and you get a countable list: 0, 1, 2, 3, up to 20. Nothing sits between 14 and 15; the count jumps straight from 14 to 15.

When a random variable's possible values can be listed one by one, even if the list is long, it is a discrete random variable. Loaves sold is discrete, which means every possible outcome on that list has its own distinct step rather than blending into its neighbours.

=== step === concept
::prose-only the three weighings beside step 3's discrete list
## Continuous random variables: the weight of a loaf

Now look at a different measurement from the same stall: the weight of one loaf. Kavya's loaves weigh close to 900 grams each, and three weighings from her kitchen scale came back 897.4 grams, 900.1 grams and 902.6 grams.

Unlike loaves sold, loaf weight does not live on a countable list. Between 900.1 grams and 902.6 grams sits 901 grams. Slice closer and 900.5 sits between 900.1 and 901, then 900.3 sits between 900.1 and 900.5, and you can keep subdividing without end. No matter how close two weights are, another valid weight always fits between them.

A random variable like this, whose possible values fill an unbroken range instead of a countable list, is a continuous random variable. Loaf weight is continuous; loaves sold is discrete. In practice, that changes how you ask probability questions: for loaves sold you can ask about an exact count, while for loaf weight you ask about a range.

[NOTE]
Two things do not decide whether a variable is discrete or continuous: how many decimal places a scale prints, and whether the variable has a minimum or maximum. Loaves sold stops at 20 and is discrete; loaf weight also has an upper limit set by the size of the oven, yet it is still continuous, because between any two possible weights another weight always fits.

=== step === quiz
## Quick check: discrete or continuous

Kavya starts logging one more thing: how many minutes her oven stays on each morning. Three mornings read 42.0, 42.3 and 42.31.

Is "minutes the oven stays on" discrete or continuous?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Discrete, because the oven's timer only displays a couple of decimal places ::no
- Continuous, because between any two readings, like 42.3 and 42.31, infinitely many more readings could in principle sit in between ::ok Right. What the timer happens to display is a limit of the timer, not of the minutes themselves. Between any two real readings there is always a finer one, which is exactly the test for continuous.
- Discrete, because the oven cannot stay on forever, so there has to be some maximum number of minutes it runs ::no Neither of those is the real test. A display that rounds, or a value that has to stop somewhere, does not make a number discrete. Loaves sold is discrete because its values form a countable list with nothing in between; oven minutes fail that test, because between any two readings there is always another one squeezed in.

=== step === concept
::prose-only 14.65 set directly against 15
## A population figure versus a sample statistic

Kavya has run this stall for about three years, around 900 mornings, and over the long run 75% of the loaves she bakes sell by closing time. Treat that 75% as the stall's underlying sell-through rate: a fixed property of the process itself, not a quirk of last Tuesday or any single week. Numbers that describe the underlying process are called population figures. Here, a 75% sell-through rate on a batch of 20 loaves fixes the population average at 20 times 0.75, which is 15 loaves a morning.

Her logbook of 20 real mornings is a sample, a small slice drawn from that process. The sample average across those 20 days comes out to 14.65 loaves, close to 15 without matching it. Nothing is broken: a sample of 20 mornings drawn from a 75% process naturally wanders around 15. The population average is fixed at 15, while the sample average, 14.65, is simply what those particular 20 mornings produced.

Keeping the fixed properties of the process separate from the noisy numbers of one sample is the whole reason statistics defines expectation and variance.

=== step === widget
## Expectation as a long-run average

Given a fixed 75% sell-through rate, what should you expect for X, the count of loaves sold on a typical morning?

You can check by simulating. `rbinom()` draws from a binomial distribution: give it a count of independent chances (here 20 loaves, each either selling or not) and a probability for each one (here 0.75), and it returns how many sold. One call to `rbinom(1, 20, 0.75)` simulates a single morning. Repeat that 2,000 times with `replicate()`, and you get 2,000 simulated mornings of loaves sold.

```r
# Simulate 2,000 bakery mornings at a 75% sell-through rate and average them
set.seed(42)
sim_days <- replicate(2000, rbinom(1, 20, 0.75))
mean(sim_days)
#> [1] 15.058
```

Across those 2,000 simulated mornings, the average comes out to 15.058, much closer to 15 than the 14.65 from Kavya's 20 real mornings. Simulate even more mornings and that average settles closer still to one fixed limit.

That limit is the expectation of X, written E[X]: the average X would converge to if the rule ran forever, rather than the average of any single batch of days. When a count comes from n independent chances each succeeding with probability p, like 20 loaves each selling with probability 0.75, you do not need a simulation to find E[X].

```r
# The shortcut for a count built from n independent chances at probability p
20 * 0.75
#> [1] 15
```

Multiplying n by p, 20 times 0.75, gives 15 exactly. The formula computes the long-run target directly; the 2,000-morning simulation approximates that same number by averaging many draws.

Press the buttons below to watch simulated mornings pile up at Kavya's usual 75% rate.

::widget luck-simulator {"trials": 20, "p": 0.75, "observed": 18, "unit": "loaves sold out of 20"}

Each bar shows how many simulated mornings landed on that count of loaves sold out of 20. Click "Run 100" or "Run 1,000" a few times and watch the centre of the bars settle around 15, matching the formula. The orange bars mark mornings with 18 or more loaves sold, a strong day for Kavya's stall. Keep running more mornings and you will see how much less often those days appear compared with the main cluster around 15.

[KEY INSIGHT]
E[X] = 15 belongs to the rule itself: 20 loaves and a 75% sell-through rate. It does not depend on which 20 mornings sit in Kavya's logbook or how many mornings you simulate. Her 20 real days averaged 14.65, and the 2,000 simulated days averaged 15.058, but neither sample average is E[X]. E[X] stays 15 every time because it is a property of the rule, not of any sample drawn from it.

=== step === widget
## Seeing the spread: variance in the simulated days

E[X] = 15 tells you where loaves sold is centred, not how far a typical morning strays from that centre. Variance measures that spread.

`sim_days` still holds the 2,000 mornings you just simulated. Tabulate them to see where all 2,000 days landed.

```r
# Tabulate how many of the 2,000 simulated mornings landed on each count
table(sim_days)
#> sim_days
#>   8   9  10  11  12  13  14  15  16  17  18  19  20 
#>   4   6  16  43 147 211 325 385 376 286 143  47  11 
```

Here is that same tally, bar by bar.

::widget chart-plotter {"data":[{"x":8,"y":4},{"x":9,"y":6},{"x":10,"y":16},{"x":11,"y":43},{"x":12,"y":147},{"x":13,"y":211},{"x":14,"y":325},{"x":15,"y":385},{"x":16,"y":376},{"x":17,"y":286},{"x":18,"y":143},{"x":19,"y":47},{"x":20,"y":11}],"geoms":["bar"],"x":"sold","y":"count","code":{"bar":"ggplot(sim_tally, aes(factor(sold), count)) +\n  geom_col()"}}

Most of the 2,000 mornings cluster around 14, 15 and 16, with far fewer out at 9 or 20. Tall in the middle and thin at the edges, that is what 2,000 mornings at a 75% rate look like. Kavya's 20 real mornings, averaging 14.65, are a small, noisier slice from the same distribution.

Variance measures the spread of that pile as the average squared distance of every value from the centre, 15. Squaring keeps misses on both sides from cancelling out: a morning 3 loaves below 15 and a morning 3 loaves above 15 both turn into the same positive number, so they count equally as spread.

```r
# Measure how far each simulated morning landed from 15, squared, then average
sq_dist_from_15 <- (sim_days - 15)^2
mean(sq_dist_from_15)
#> [1] 3.913
```

Across the 2,000 simulated mornings, that average squared distance from 15 comes out to 3.913. Just as with expectation, a formula gives the exact variance with no simulation needed: for a count built from n independent chances at probability p each, multiply n by p by (1 minus p).

```r
# The shortcut for variance: n times p times (1 minus p)
20 * 0.75 * (1 - 0.75)
#> [1] 3.75
```

The exact value is 3.75, close to the simulated 3.913. The small gap comes from stopping at 2,000 mornings instead of running forever. Because variance is in squared loaves, taking the square root of 3.75 puts the spread back into ordinary loaves: a typical swing of about 1.94 loaves around 15, which is much easier to picture.

```r
# The typical swing, in loaves, instead of loaves squared
sqrt(20 * 0.75 * (1 - 0.75))
#> [1] 1.936492
```

A morning anywhere from 13 to 17 loaves is therefore ordinary, sitting right around one typical swing from 15. Written Var(X), this spread is the second fixed number the rule carries: Var(X) = 3.75 alongside E[X] = 15.

=== step === quiz
## Closing quiz: the rule's number versus one sample's number

Three numbers have shown up for how many loaves Kavya sells: 14.65, the average of her own 20 real mornings; 15.058, the average of the 2,000 simulated mornings; and 15, which is 20 times 0.75. Which one is E[X], fixed by the rule itself, no matter which days or how many mornings get sampled?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 14.65, because it came from Kavya's own real logbook, not a simulation ::no
- 15, because it comes from the rule itself, 20 loaves at a 75% sell-through rate, and does not depend on which days or how many mornings get sampled ::ok Right. 15 comes straight from n times p, 20 times 0.75, and that never changes no matter which 20 real days Kavya happens to log or how many mornings get simulated.
- 15.058, because running more simulated mornings makes it the more accurate answer ::no Both of the other numbers are real, but neither is E[X]. 14.65 is just what Kavya's own 20 real mornings happened to show, and 15.058 is just what one particular run of 2,000 simulated mornings happened to show. Rerun the simulation with a different seed and you would get a slightly different average, maybe 14.97 or 15.11. E[X] itself never moves, because it belongs to the rule, n = 20 and p = 0.75, not to any sample drawn from it.

=== step === tryit
## Your turn: expectation and variance for a new rate

Kavya is testing a slower weekend recipe. On weekends, only 60% of the 20 loaves she bakes sell by closing time, down from her usual 75%.

Check this weekend rate the same way: simulate 2,000 weekend mornings, then compute their mean and their average squared distance from the centre the rule predicts.

```r
# sim_days above was simulated at Kavya's usual 75% sell-through rate.
# Do the same for the weekend: 2,000 mornings where only 60% of the 20
# loaves sell. Store the simulated counts, print their mean, then print
# the average squared distance of each count from the centre the rule
# predicts, 20 times 0.6.
# Four lines. Press Check when you have them.
```
::check {"regex": "^(?=[\\s\\S]*(replicate\\s*[(][^)]*2000|rbinom\\s*[(][^)]*2000))(?=[\\s\\S]*0?\\.6)(?=[\\s\\S]*mean\\s*[(][\\s\\S]*mean\\s*[(])(?=[\\s\\S]*(\\^|\\*\\*)\\s*2)", "gate": true, "difficulty": "intermediate", "ok": "Right: a mean near 12 (20 times 0.6) and an average squared distance near 4.8 (20 times 0.6 times 0.4). Same rule, same two moves, just a different rate.", "no": "Three moves. Simulate 2,000 weekend mornings at the 60% rate the same way the 75% ones were simulated, take mean() of the counts, then take mean() of the squared distance of each count from 20 times 0.6. Reveal the solution if you want to compare."}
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

The simulated mean, 11.9845, lands close to 12 (20 times 0.6), and the average squared distance, 4.7125, lands close to 4.8 (20 times 0.6 times 0.4). Change the rate and the simulation still lines up with both shortcuts.

=== step === concept
::prose-only the sources are text, not a visual
## References

Where to read further:

- [Wasserman, L., *All of Statistics* (Springer), Chapter 2, Random Variables](https://doi.org/10.1007/978-0-387-21736-9) - a compact, rigorous first pass at these definitions.
- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 2, Transformations and Expectations](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - the fuller treatment of expectation and variance, including why the shortcuts work.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6.1, What is a Probability Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda361.htm) - a free reference page on discrete and continuous probability functions.
- Khan Academy, Random Variables (Statistics and Probability library) - short videos and practice problems on the same discrete versus continuous split.

=== step === complete
## Why E[X] describes the rule, not the dataset

For Kavya's weekday stall, two numbers stayed fixed: the batch size of 20 loaves, and the 75% sell-through rate. Because neither moved, E[X] = 15 and Var(X) = 3.75 never moved either. What changed every time was the sample in front of you: 14.65 across Kavya's 20 real mornings, 15.058 across the 2,000 simulated mornings, and another close number if you rerun the simulation with a new seed.

Neither 14.65 nor 15.058 is wrong. Both are samples drawn from a rule whose true centre and spread stay put, which is why E[X] and Var(X) belong to the rule itself rather than to any single dataset, including Kavya's logbook.

Next, you will meet four distributions, the normal, the t, the chi-squared and the F, each built on a rule with a fixed centre and spread, and see what quantity each one models.
