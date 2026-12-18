---
title: "Confidence Intervals and P-Values Lesson 1: Interpreting Confidence Intervals"
post_type: "LESSON"
curriculum_id: "4.30.1"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "1"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_next: "What-a-P-Value-Is-and-Is-Not.html"
course_prev: ""
catalog_blurb: "Read 95% intervals accurately, build one in R, and verify long-run coverage."
description: "Learn what a 95% confidence interval actually promises about repeated samples, avoid the two classic misreadings, build a t interval in R, and verify its coverage rate by simulation."
keywords: "interpreting confidence intervals, 95% confidence interval, coverage rate, t interval in R, simulation coverage"
---

=== step === cover
## Interpreting Confidence Intervals

<img src="www/lesson-scenes/What-a-Confidence-Interval-Promises.webp" alt="Minimalist flat illustration of an emerald green coffee bag with a folded kraft top seal sitting on a slate charcoal kitchen scale beside two smaller kraft sample bags and a wooden scoop with four roasted coffee beans" class="lesson-scene-img">

Every morning, a specialty coffee roastery checks its 250-gram bag filler. Instead of shutting down the line to weigh all 5,000 bags, the shift lead weighs just 10 bags and writes down one range stamped "95% confidence interval."

What does that 95% actually promise? By the end of this lesson, you will know what it guarantees (and what it does not), build a 95% `t` interval in R, and test its promise across thousands of simulated mornings.

=== step === concept
## One Morning, Ten Bags

On Monday morning, the roastery weighs 10 bags of espresso beans. The machine fills bags around one fixed true average weight, though the shift lead never sees that number directly.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/one-sample-vs-bags.svg" alt="Number line plotting Monday's 10 individual coffee bag weights from 244.9 to 254.6 grams alongside the narrow 95 percent interval for the mean from 247.09 to 251.71 grams, showing only 5 of the 10 bags inside" class="lesson-diagram">

Notice the visual gap right away. Monday's 95% interval runs from **247.09 g to 251.71 g**, just 4.62 g wide, while the 10 individual bags spread nearly 10 g from lightest to heaviest. Only **5 of the 10 bags** even sit inside it.

Let's inspect Monday's weights in R and compare their spread against that range.

```r
# Inspect Monday's 10 coffee bag weights (grams)
monday <- c(247.4, 253.8, 244.9, 250.2, 248.1,
            254.6, 246.3, 251.9, 249.6, 247.2)
mean(monday)
#> [1] 249.4
range(monday)
#> [1] 244.9 254.6
```

=== step === quiz
## Trust Your Gut: What Does 95% Mean?

Before stating the formal rule, go with your instincts. Monday's clipboard now shows two printed numbers: **247.09 g to 251.71 g**, stamped "95% confidence interval for the true mean fill weight."

What does that 95% actually tell the roastery?

::quiz {"correct":2, "gate":true, "retry":true}
- About 95% of Monday's individual coffee bags weigh between 247.09 g and 251.71 g. ::no Look back at the 10 dots from Monday: half of them fell outside 247.09 g to 251.71 g.
- Across many repeated mornings using this same method, about 95% of the intervals built will contain the machine's true mean. ::ok That is the promise: the 95% belongs to the repeated-sample method, not to one printed range or to individual bags.
- There is a 95% chance the machine's true mean jumped into this specific printed range. ::no Once the range is printed, neither the endpoints nor the machine's true mean moves.
::hint Remember how many of Monday's own 10 bags landed inside 247.09 g to 251.71 g.
::hint Ask yourself what is random once a sample has already been weighed and printed.

=== step === concept
## The Fixed Truth and the Moving Net

A **confidence interval** works like a ring toss in the dark. Before you throw, a 95% player lands around the fixed peg on 95 out of 100 throws. Once a single ring stops on the floor, it either encircles the peg or it does not.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/ring-toss-vs-single-interval.svg" alt="Two-panel comparison: on the left, 10 repeated sample intervals vary around a fixed true mean line with 9 hits and 1 miss; on the right, Monday's single printed interval from 247.09 to 251.71 grams is fixed while the true mean is hidden, so it is either inside or outside" class="lesson-diagram">

Statisticians call that long-run hit percentage the **coverage rate**. Two things follow right away from Monday's coffee bags:

- **Not about one fixed range:** Monday's printed interval (247.09 to 251.71 g) is done moving, and the machine's true mean is fixed. The true mean is either inside (1) or outside (0); we simply do not know which.
- **Not about individual bags:** The standard error divides bag spread by `sqrt(n)`, so the interval shrinks around the *average*, not the individual bags. For a bell-shaped filler centered at 250.0 g with SD 3.2 g, only about 52% of individual bags fall inside Monday's interval.

=== step === quiz
## Spot the True Promises

Suppose the roastery keeps weighing 10 bags every morning and builds a fresh 95% interval each shift. Which **two** statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right. The 95% belongs to the long-run coverage rate of the procedure, and one unlucky morning can still miss the true mean completely.", "no":"Check both common traps: a single printed interval has no moving parts left, and individual bags vary far more than the sample mean."}
- If the procedure runs over many mornings, about 95% of the resulting intervals will trap the machine's true mean.
- There is a 95% probability that the true mean sits inside Monday's printed range of 247.09 g to 251.71 g.
- A single morning's interval can miss the true mean purely by chance, even when every calculation is correct.
- About 95% of all individual 250-gram bags produced on Monday will weigh between 247.09 g and 251.71 g.
::hint Look for statements about the procedure across repeated mornings, not a single finished interval.
::hint Compare the spread of individual bags (nearly 10 g on Monday) to the width of the interval (4.62 g).

=== step === concept
## Build One 95% t Interval in R

::prose-only translates the already-drawn interval bracket into six lines of R code

To check the roastery's 95% promise directly, first build one interval in R. Every piece is already in your toolkit: the sample size `n`, the standard error `sd / sqrt(n)`, and the two-sided Student's `t` cutoff `qt(0.975, df = n - 1)`.

Using `0.975` leaves 2.5% in each tail and 95% in the middle. Using `t` instead of `1.96` pays for estimating the machine's spread from just 10 bags (`df = 9`, giving `2.2622`).

```r
# Build a 95% t interval for Monday's 10 bag weights
monday <- c(247.4, 253.8, 244.9, 250.2, 248.1,
            254.6, 246.3, 251.9, 249.6, 247.2)
n     <- length(monday)
se    <- sd(monday) / sqrt(n)
t_cut <- qt(0.975, df = n - 1)
ci    <- mean(monday) + c(-1, 1) * t_cut * se
round(ci, 2)
#> [1] 247.09 251.71
```

Those two numbers match the emerald bracket from Monday's diagram to the hundredth of a gram.

=== step === tryit
## Your Turn: Build Tuesday's Interval

On Tuesday morning, the shift lead weighs **12** fresh bags (`tuesday`). Compute Tuesday's 95% `t` interval using `mean()`, `sd()`, `sqrt()`, and `qt()` with the right degrees of freedom, and display both endpoints.

```r
# Starter data: Tuesday's 12 coffee bag weights (grams)
tuesday <- c(248.6, 251.2, 246.4, 253.5, 249.8, 250.9,
             247.1, 254.0, 248.3, 252.4, 249.1, 251.9)

```

::check {"regex":"(?=[\\s\\S]*mean\\s*[(]\\s*tuesday\\s*[)])(?=[\\s\\S]*sd\\s*[(]\\s*tuesday\\s*[)])(?=[\\s\\S]*sqrt\\s*[(])(?=[\\s\\S]*qt\\s*[(]\\s*0?[.]975\\s*,\\s*(?:df\\s*=\\s*)?(?:11(?![0-9])|12\\s*-\\s*1(?![0-9])|[A-Za-z._][A-Za-z0-9._]*(?:\\s*[(][^)]*[)])?\\s*-\\s*1(?![0-9])))(?=[\\s\\S]*[*])", "gate":true, "ok":"Nice work! The 95% t interval for Tuesday lands around 248.71 to 251.82 g, slightly narrower than the Monday range because of the extra bags and smaller spread.", "no":"Build the interval from tuesday using mean(tuesday), sd(tuesday), sqrt(), and qt(0.975, df = ...) with n - 1 degrees of freedom (11 for 12 bags)."}
::hint Store n <- length(tuesday), then compute the standard error as sd(tuesday) / sqrt(n).
::hint Multiply your standard error by qt(0.975, df = n - 1), then subtract and add that margin from mean(tuesday).
::solution
```r
# Compute Tuesday's 95% t confidence interval for 12 coffee bags
tuesday <- c(248.6, 251.2, 246.4, 253.5, 249.8, 250.9,
             247.1, 254.0, 248.3, 252.4, 249.1, 251.9)
n <- length(tuesday)
se <- sd(tuesday) / sqrt(n)
ci <- mean(tuesday) + c(-1, 1) * qt(0.975, df = n - 1) * se
round(ci, 2)
#> [1] 248.71 251.82
```

=== step === concept
## Simulating One Fresh Morning

::prose-only introduces rnorm and logical counting in R before the 60-morning interactive view

On the real roastery floor, you never know the machine's true mean. Inside a simulation, you *play the machine*: pick a true mean (`250` g) and spread (`3.2` g), then draw 10 bell-shaped bags with `rnorm()`. Calling `set.seed()` locks the random draw so everyone gets the same numbers.

In R, `TRUE` counts as `1` and `FALSE` counts as `0`. That lets `sum()` count hits and `mean()` compute the fraction of hits directly.

```r
# Simulate one morning of 10 bags and check if the CI catches 250
set.seed(7)
bags <- rnorm(10, mean = 250, sd = 3.2)
ci   <- mean(bags) + c(-1, 1) * qt(0.975, df = 9) * sd(bags) / sqrt(10)
round(ci, 2)
#> [1] 247.43 253.23
ci[1] <= 250 & 250 <= ci[2]
#> [1] TRUE
sum(c(TRUE, FALSE, TRUE, TRUE))
#> [1] 3
```

With `set.seed(7)`, the interval `[247.43, 253.23]` caught `250` (`TRUE`). Try `set.seed(13)` in your head or later in the console: that single draw happens to produce `[250.32, 253.52]`, missing `250` (`FALSE`) by pure luck.

=== step === quiz
## Predict the Hit Counter

Here are four simulated shift intervals stored as lower bounds (`lo`) and upper bounds (`hi`). How many of them contain the true mean of `250`?

::predict {"correct":3, "gate":true, "code":"lo <- c(247.2, 248.0, 244.1, 246.8)\nhi <- c(251.4, 252.5, 249.3, 250.6)\nsum(lo <= 250 & 250 <= hi)", "ok":"Right: 3. Shift 1, Shift 2, and Shift 4 all bracket 250, while Shift 3 stops at 249.3 and misses.", "no":"Check each pair (lo, hi) one by one to see whether 250 sits between the lower and upper endpoint, then add up the TRUE values."}
- 1
- 2
- 3
- 4
::hint Pair up the numbers by position: Shift 1 is 247.2 to 251.4, Shift 2 is 248.0 to 252.5, and so on.
::hint Shift 3 ends at 249.3, which sits below 250.

=== step === widget
## Sixty Mornings at Once

Four mornings are too few to judge a 95% promise. Below are **60 repeated samples of 10 observations** drawn from a bell-shaped population, with the true mean pinned at the vertical black line. Every green bar catches the truth; an orange bar with a dot misses it.

Starting on **t interval**, **Bell-shaped**, and **Sample size 10**, notice that **58 of 60 intervals (97%)** catch the true value and just 2 miss. Slide **Sample size** from 5 up to 80 and toggle between **t interval** and **z interval** (keeping **Bell-shaped** selected) to watch the intervals tighten while their hit rate hovers around 95%.

::widget ci-coverage {"method":"t","parent":"norm","n":10}

=== step === concept
## Verify Long-Run Coverage in R

::prose-only scales the repeated-sample count from 60 visual bars to 2,000 simulated mornings in R

Sixty mornings bounce around the target by a few percentage points (58 of 60 is 97%; another batch of 60 might hit 55 of 60, or 92%). To verify the true long-run rate of the coffee-roastery recipe, repeat the morning draw **2,000 times** with `replicate()` and take `mean(hits)`.

```r
# Verify long-run coverage of the 95% t interval across 2,000 mornings
set.seed(42)
hits <- replicate(2000, {
  x  <- rnorm(10, mean = 250, sd = 3.2)
  ci <- mean(x) + c(-1, 1) * qt(0.975, df = 9) * sd(x) / sqrt(10)
  ci[1] <= 250 & 250 <= ci[2]
})
sum(hits)
#> [1] 1898
mean(hits)
#> [1] 0.949
```

Out of 2,000 independent mornings from the exact same bell-shaped machine, **1,898 intervals** trapped `250.0 g` (**94.9%**), and **102 missed** it completely. The 95% promise holds across the procedure.

=== step === quiz
## How Many Mornings Will Miss?

Now turn that 95% coverage rate around. Suppose the roastery runs this exact 95% `t` interval procedure on **400** new mornings of 10 bell-shaped bags. Roughly how many of those 400 intervals should you expect to **miss** the true 250.0 g mean?

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":35, "answer":20, "tol":5, "label":"Expected misses out of 400 mornings", "unit":" mornings", "ok":"Spot on! A 95% coverage rate leaves a 5% miss rate, and 5% of 400 is 20 intervals.", "no":"If 95% of intervals catch the true mean, the remaining 5% miss it. Take 5% of 400."}
::hint A 95% coverage rate means 5% of repeated intervals miss the true mean.
::hint Multiply 0.05 by 400 (or divide 400 by 20).

=== step === quiz
## Lock In the Promise

Complete this one-sentence summary of what a 95% confidence interval for a mean actually guarantees.

::fill-blank {"gate":true, "prompt":"The 95% describes the long-run ___ of the procedure across repeated ___, not the chance that one fixed interval traps the true ___.", "blanks":["coverage","samples","mean"], "bank":["coverage","samples","mean","observations","range"], "ok":"Clean summary. Long-run coverage across repeated samples, targeting the true mean, not individual observations and not one frozen interval.", "no":"Think about the three ideas from the coffee bags: the hit rate of the procedure, what you repeat each morning, and the single fixed population number you estimate."}
::hint The first blank names the hit-rate property of the procedure over many repetitions.
::hint The third blank is the population average, not the individual bag observations.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST Engineering Statistics Handbook: Confidence Limits for the Mean](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm) - concise definition and `t` interval formula.
- [Greenland et al. (2016), A Guide to Misinterpretations](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4877414/) - classic reference explaining why a single fixed 95% interval does not carry a 95% probability for the parameter.
- [Penn State STAT 500: Applied Statistics](https://online.stat.psu.edu/stat500/) - clear frequentist wording and common confidence-interval mistakes.
- [OpenIntro: Introduction to Modern Statistics](https://www.openintro.org/book/ims/) - accessible free textbook covering estimation and repeated-sample intervals.

=== step === complete
## You Can Read a Confidence Interval Honestly

You now know what the "95%" on the roastery's clipboard actually guarantees: across repeated samples from a bell-shaped machine, the `t` interval procedure captures the true mean about 95% of the time (and misses about 5%). It does **not** put a 95% probability on one already-printed range, and it does **not** enclose 95% of individual bag weights.

You also built a 95% `t` interval directly in R and verified its long-run coverage with a 2,000-morning simulation (`0.949`). Next in this course, you will apply the same careful lens to what a p-value is and is not.
