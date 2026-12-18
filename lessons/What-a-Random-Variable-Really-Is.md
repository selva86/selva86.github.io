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

Kavya runs a small sourdough stall. Every morning she bakes 20 loaves, and by closing time some number of them have sold. Across the last 20 mornings in her logbook, that count varies from day to day: 16 one morning, 12 another, 18 on a busy day.

Here are all 20 mornings, one bar per day.

::widget chart-plotter {"data":[{"x":1,"y":16},{"x":2,"y":16},{"x":3,"y":15},{"x":4,"y":12},{"x":5,"y":17},{"x":6,"y":12},{"x":7,"y":12},{"x":8,"y":14},{"x":9,"y":14},{"x":10,"y":18},{"x":11,"y":17},{"x":12,"y":17},{"x":13,"y":14},{"x":14,"y":16},{"x":15,"y":14},{"x":16,"y":15},{"x":17,"y":14},{"x":18,"y":10},{"x":19,"y":16},{"x":20,"y":14}],"geoms":["bar"],"x":"day","y":"sold","code":{"bar":"ggplot(kavya_days, aes(factor(day), sold)) +\n  geom_col()"}}

Each morning ends with a different tally. Before you start calculating with numbers like these, you need a clear answer to a basic question: what kind of thing is "loaves sold"?

=== step === concept
::prose-only grounded in the cover's bar chart of Kavya's 20 logged days
## A random variable is a rule, not a number

Each bar in that chart shows one morning's count: 16, 12, or 18. Instead of focusing on a single finished day, suppose you want to study what happens morning after morning before the stall opens.

To do that, give a name to the counting rule itself: let X be the number of loaves Kavya sells on a given day out of the 20 she baked. Yesterday that rule produced 16; another morning it produced 12. The rule never changes, while how many buyers show up changes from day to day, so applying the same rule to different mornings gives different numbers.

[KEY INSIGHT]
In probability, a rule that turns an uncertain outcome into a number is called a random variable. The randomness comes from what happens during the morning, while the counting rule stays fixed, which is why you can analyze how X behaves before tomorrow's loaves are sold.

=== step === concept
::prose-only the possible-values list 0 through 20
## Discrete random variables: counting the loaves sold

However busy or quiet the morning, X can only take one of 21 possible values: 0, 1, 2, 3, and so on up to 20. It cannot be 14.5, because Kavya sells whole loaves, and it cannot be 23, because she only baked 20.

Notice that there are gaps between adjacent values: nothing sits between 14 and 15, because the count jumps straight from one whole loaf to the next. That means you can write down every possible value X could take in a countable list.

When a random variable's possible values can be listed one by one, even if the list is long, it is called a discrete random variable. Because loaves sold is discrete, each count on that list stands as its own separate outcome.

=== step === concept
::prose-only the three weighings beside step 3's discrete list
## Continuous random variables: the weight of a loaf

Now look at a different measurement from the same stall: the weight of a single loaf. Kavya's loaves weigh around 900 grams each, and three weighings on her kitchen scale read 897.4 grams, 900.1 grams, and 902.6 grams.

Unlike loaves sold, loaf weight cannot be written as a countable list. Between 900.1 grams and 902.6 grams sits 901 grams. Look closer and 900.5 sits between 900.1 and 901, and 900.3 sits between 900.1 and 900.5. No matter how close two weights are, another valid weight can always fit between them.

A random variable whose possible values fill an unbroken range rather than a list of separate values is called a continuous random variable. That distinction changes how you ask probability questions: for a discrete count like loaves sold you can ask for the chance of an exact number, while for a continuous measurement like loaf weight you ask for the chance of landing inside a range.

[NOTE]
Two details do not decide whether a variable is discrete or continuous: how many decimal places a scale prints, and whether the variable has a minimum or maximum. Loaves sold stops at 20 and is discrete; loaf weight also has an upper limit set by the size of the oven, yet it remains continuous because another weight always fits between any two weights.

=== step === quiz
## Quick check: discrete or continuous

Kavya starts logging one more measurement: how many minutes her oven stays on each morning. Three mornings read 42.0, 42.3 and 42.31.

Is "minutes the oven stays on" discrete or continuous?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Discrete, because the oven's timer only displays a couple of decimal places ::no
- Continuous, because between any two readings, like 42.3 and 42.31, infinitely many more readings could in principle sit in between ::ok Right. What the timer displays is a limit of the display, not of the minutes themselves. Because a finer reading always fits between any two times, oven duration is continuous.
- Discrete, because the oven cannot stay on forever, so there has to be some maximum number of minutes it runs ::no Having a maximum does not make a variable discrete. Loaves sold is discrete because its values sit on a countable list with gaps between them, whereas oven minutes can always be subdivided further between any two readings.

=== step === concept
::prose-only 14.65 set directly against 15
## A population figure versus a sample statistic

Kavya has run this stall for about three years, around 900 mornings, and over the long run 75% of the loaves she bakes sell by closing time. Treat that 75% as the stall's underlying sell-through rate: a fixed property of the stall itself rather than a quirk of any single week. Numbers that describe the underlying process are called population figures. With 20 loaves baked each morning and a 75% sell-through rate, the population average is 20 times 0.75, which is 15 loaves a morning.

Her logbook of 20 real mornings is a sample, one small slice drawn from that process. Across those 20 days, the sample average is 14.65 loaves, close to 15 without matching it. Even when the true rate is fixed at 75%, any 20-day stretch naturally wanders a little above or below 15. So 15 is the fixed population average, while 14.65 is just the sample average those 20 mornings happened to give.

Keeping the fixed properties of the underlying rule separate from the noisy average of one sample is the starting point for measuring both the centre and the spread of X.

=== step === widget
## Expectation as a long-run average

Given a fixed 75% sell-through rate, what average count should you expect for X over the long run?

One way to see is to simulate thousands of mornings in R. The function `rbinom()` simulates a count of independent yes-or-no trials, known as a binomial distribution: tell it 20 loaves with a 0.75 chance of selling each, and `rbinom(1, 20, 0.75)` returns one simulated morning's count. The code below repeats that 2,000 times with `replicate()` and takes the average. Do not worry about the R setup lines yet; just look at the average printed at the bottom.

```r
# Simulate 2,000 bakery mornings at a 75% sell-through rate and average them
set.seed(42)
sim_days <- replicate(2000, rbinom(1, 20, 0.75))
mean(sim_days)
#> [1] 15.058
```

Across those 2,000 simulated mornings, the average is 15.058, much closer to 15 than the 14.65 from Kavya's 20 real days. As you simulate more mornings, that sample average closes in on one fixed limit.

That long-run limit is the expectation of X, written E[X]: the average X would settle on if you repeated the morning forever. When X counts n independent trials that each succeed with probability p, each loaf contributes p to the long-run count, so the total expectation is simply n times p.

```r
# The shortcut for a count built from n independent chances at probability p
20 * 0.75
#> [1] 15
```

Multiplying 20 by 0.75 gives 15 directly, without running a simulation. To see that convergence happen live, use the simulator below to pile up simulated mornings at Kavya's 75% rate.

::widget luck-simulator {"trials": 20, "p": 0.75, "observed": 18, "unit": "loaves sold out of 20"}

Each bar shows how many simulated mornings landed on that count out of 20, and the orange bars mark strong days of 18 or more loaves sold. Click "Run 100" or "Run 1,000" a few times to watch the centre of the pile settle around 15 while days at 18 or above stay rare by comparison.

[KEY INSIGHT]
E[X] = 15 belongs to the rule itself: 20 loaves and a 75% sell-through rate. Her 20 real days averaged 14.65 and the 2,000 simulated days averaged 15.058, because every finite sample has some luck in it, while E[X] stays 15 regardless of which or how many days you observe.

=== step === widget
## Seeing the spread: variance in the simulated days

Knowing that E[X] = 15 tells you where the count centres, not how far individual mornings scatter around that centre. To put a number on that spread, you measure variance.

`sim_days` still holds the 2,000 mornings you just simulated. The table below counts how many mornings landed on each total.

```r
# Tabulate how many of the 2,000 simulated mornings landed on each count
table(sim_days)
#> sim_days
#>   8   9  10  11  12  13  14  15  16  17  18  19  20 
#>   4   6  16  43 147 211 325 385 376 286 143  47  11 
```

Plotted bar by bar, you can see the shape of that spread.

::widget chart-plotter {"data":[{"x":8,"y":4},{"x":9,"y":6},{"x":10,"y":16},{"x":11,"y":43},{"x":12,"y":147},{"x":13,"y":211},{"x":14,"y":325},{"x":15,"y":385},{"x":16,"y":376},{"x":17,"y":286},{"x":18,"y":143},{"x":19,"y":47},{"x":20,"y":11}],"geoms":["bar"],"x":"sold","y":"count","code":{"bar":"ggplot(sim_tally, aes(factor(sold), count)) +\n  geom_col()"}}

Most of the 2,000 mornings cluster around 14, 15, and 16, tapering off toward 9 and 20. Kavya's 20 real mornings, averaging 14.65, are a small, noisier sample drawn from this same pattern.

Variance measures that spread as the average squared distance of every outcome from the centre, 15. You square the distances so misses below and above 15 do not cancel out: a morning 3 loaves below 15 and a morning 3 loaves above 15 both contribute the same positive amount.

```r
# Measure how far each simulated morning landed from 15, squared, then average
sq_dist_from_15 <- (sim_days - 15)^2
mean(sq_dist_from_15)
#> [1] 3.913
```

Across the 2,000 simulated mornings, that average squared distance from 15 is 3.913. Just as with expectation, a formula gives the exact variance directly: for n independent trials each succeeding with probability p, multiply n by p by (1 minus p). Notice why both p and (1 minus p) appear: spread depends on both sales and unsold loaves, so if a loaf either almost always sold or almost never sold, one of those factors would shrink and the count would barely vary.

```r
# The shortcut for variance: n times p times (1 minus p)
20 * 0.75 * (1 - 0.75)
#> [1] 3.75
```

The exact variance, written Var(X), is 3.75, close to the simulated 3.913, with the small gap coming from stopping at 2,000 mornings. Because squaring puts variance in squared loaves, taking the square root of 3.75 brings the spread back into ordinary loaves: a typical swing of about 1.94 loaves around 15.

```r
# The typical swing, in loaves, instead of loaves squared
sqrt(20 * 0.75 * (1 - 0.75))
#> [1] 1.936492
```

That puts an ordinary morning roughly between 13 and 17 loaves, within one typical swing of 15. Together, E[X] = 15 and Var(X) = 3.75 are the two fixed summary numbers carried by the rule itself.

=== step === quiz
## Closing quiz: the rule's number versus one sample's number

Three numbers have appeared for Kavya's daily sales: 14.65 from her 20 real mornings, 15.058 from the 2,000 simulated mornings, and 15 from multiplying 20 by 0.75. Which one is E[X], fixed by the rule itself no matter which or how many mornings you sample?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 14.65, because it came from Kavya's own real logbook, not a simulation ::no
- 15, because it comes from the rule itself, 20 loaves at a 75% sell-through rate, and does not depend on which days or how many mornings get sampled ::ok Right. 15 comes straight from n times p, 20 times 0.75, so it never changes regardless of which 20 real days Kavya logs or how many mornings you simulate.
- 15.058, because running more simulated mornings makes it the more accurate answer ::no Both 14.65 and 15.058 are real sample averages, not E[X]. 14.65 is just what Kavya's 20 real mornings happened to yield, and 15.058 is what one batch of 2,000 simulated mornings yielded. Rerun the simulation with a different seed and that average would shift slightly, say to 14.97 or 15.11, whereas E[X] stays fixed at 15 because it belongs to the rule, n = 20 and p = 0.75.

=== step === tryit
## Your turn: expectation and variance for a new rate

Kavya is testing a slower weekend recipe where only 60% of her 20 loaves sell by closing time, down from her usual 75%.

Use the same simulation steps for this weekend rate: simulate 2,000 weekend mornings, compute their mean, and compute their average squared distance from the centre the rule predicts.

```r
# sim_days above was simulated at Kavya's usual 75% sell-through rate.
# Do the same for the weekend: 2,000 mornings where only 60% of the 20
# loaves sell. Store the simulated counts, print their mean, then print
# the average squared distance of each count from the centre the rule
# predicts, 20 times 0.6.
# Four lines. Press Check when you have them.
```
::check {"regex": "^(?=[\\s\\S]*(replicate\\s*[(][^)]*2000|rbinom\\s*[(][^)]*2000))(?=[\\s\\S]*0?\\.6)(?=[\\s\\S]*mean\\s*[(][\\s\\S]*mean\\s*[(])(?=[\\s\\S]*(\\^|\\*\\*)\\s*2)", "gate": true, "difficulty": "intermediate", "ok": "Right: a mean near 12 (20 times 0.6) and an average squared distance near 4.8 (20 times 0.6 times 0.4). Both shortcuts hold at the new rate.", "no": "Simulate 2,000 weekend mornings at the 60% rate, take mean() of the counts, and then take mean() of their squared distances from 20 times 0.6. Reveal the solution if you want to compare."}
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

The simulated mean, 11.9845, lands close to 12 (20 times 0.6), and the average squared distance, 4.7125, lands close to 4.8 (20 times 0.6 times 0.4). Changing the rate moves both simulated numbers right alongside the formulas.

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

For Kavya's weekday stall, the batch size of 20 loaves and the 75% sell-through rate stayed fixed, so E[X] = 15 and Var(X) = 3.75 stayed fixed too. What changed from batch to batch were the sample averages: 14.65 across Kavya's 20 real mornings, and 15.058 across the 2,000 simulated mornings.

Both 14.65 and 15.058 are valid sample averages from that process, each reflecting the luck of its particular draw. E[X] and Var(X) belong to the underlying rule itself rather than to any single logbook or simulation run.

Next, you will meet four distributions, the normal, the t, the chi-squared and the F, each built on a rule with a fixed centre and spread, and see what quantity each one models.
