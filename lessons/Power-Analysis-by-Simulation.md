---
title: "Experiment Design and Power Lesson 5: Power Analysis by Simulation"
catalog_blurb: "Why a power formula can mislead, and how to simulate the real answer instead."
description: "Larkspur simulates its planned fit-finder test thousands of times to get an honest power number, since a formula with one shared standard deviation misleads it."
keywords: "statistical power, power analysis, Monte Carlo simulation, power.t.test, Welch's t-test, permutation test, sample size, effect size, standard deviation, A/B test"
post_type: "LESSON"
curriculum_id: "3.30.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "5"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Minimum-Detectable-Effect.html"
course_prev: "Type-I-Error-Type-II-Error-and-Power.html"
---

=== step === cover
## Power Analysis by Simulation

Today let's understand how to check, before a test ever runs, whether the sample size you have planned actually gives it a fair shot at catching the effect you expect.

Larkspur Outfitters is an online outdoor gear retailer. It wants to test a new fit-finder quiz against its current product page. Right now the average order comes to $58, with a standard deviation of $22.

Larkspur expects the quiz to lift that average to $64, but it also expects the spread to widen, to a standard deviation of $30, because the quiz pushes some shoppers into bundles while others still buy their usual single item. The plan is to run the test on 300 customers a page.

Before Larkspur commits to that plan, it wants an honest answer to one question: if this effect really is there, how often would a test built exactly this way actually catch it?

That question has a name, statistical power. And when the real design does not match a textbook formula's assumptions, there is only one honest way to answer it: simulate the test you are actually going to run, thousands of times, and count how often it succeeds. There are only four moves in that recipe.

::widget process-flow {"steps":[{"title":"Draw","sub":"a fake control and treatment sample using the numbers already planned"},{"title":"Test","sub":"run the exact test planned for the real data"},{"title":"Repeat","sub":"thousands of times"},{"title":"Count","sub":"the significant share is the power"}]}

Everything from here is that same loop, done once by hand first and then thousands of times at once.

=== step === concept
## What power.t.test() cannot tell you here

R's built in power.t.test() is the usual starting point for a question like this. Give it a sample size, an effect, and a standard deviation, and it hands back the power of a two sample t-test under those numbers.

But look closely at its arguments. It takes exactly one standard deviation, not two. It has no way to take in a different spread for control and treatment, because the formula it is built on assumes both groups share the same one.

Larkspur's design does not share one. The $22 standard deviation belongs to the current page, and the $30 belongs to the fit finder page. So before running the formula at all, Larkspur has to decide which single number to trust, and that choice alone can swing the answer.

Here is what the formula says under each candidate standard deviation, and what sample size it would ask for at 80 percent power.

```r
# What does the formula say under each candidate standard deviation, and what sample size would it ask for at 80 percent power
power_sd22 <- power.t.test(n = 300, delta = 6, sd = 22, sig.level = 0.05)$power
power_sd30 <- power.t.test(n = 300, delta = 6, sd = 30, sig.level = 0.05)$power
n_sd22 <- power.t.test(delta = 6, sd = 22, sig.level = 0.05, power = 0.80)$n

round(c(power_sd22 = power_sd22, power_sd30 = power_sd30), 3)
#> power_sd22 power_sd30 
#>      0.915      0.686 
round(n_sd22)
#> [1] 212
```

Trusting the $22 standard deviation, the formula says the planned 300 customers a page gives 91.5 percent power, comfortably above the usual 80 percent bar. Trusting $30 instead, the same 300 customers only gives 68.6 percent, short of the bar. Same test, same sample size, same $6 effect, and the answer swings by more than 20 percentage points depending on which spread you plugged in.

The third line asks the opposite question: assuming the spread is $22, what sample size would reach 80 percent power? The answer is 212 customers a page, fewer than the 300 Larkspur had planned. If Larkspur trusted that number, it might even talk itself into shrinking the test.

None of these three calls ever uses both $22 and $30 together, because the formula cannot. That gap, one spread standing in for two, is exactly what a simulation does not have to assume away.

=== step === concept
## One simulated trial, by hand

A simulation starts by pretending the hoped for effect is real, and then drawing one fake version of the data such a test would actually produce.

For Larkspur that means drawing 300 fake customers for the current page from a normal distribution centered at $58 with a standard deviation of $22, and 300 fake customers for the fit finder page centered at $64 with a standard deviation of $30. Those are exactly the two normal distributions the running example assumes, nothing more.

Once that fake data exists, run the exact test the real study will use: a two sample t-test comparing the two pages. R's t.test() already defaults to Welch's version, which does not assume the two groups share a variance, so it is the right test here without changing a single argument.

```r
# Draw one fake control and treatment sample under the planned design, and run the exact test the real study will use
set.seed(1)
control <- rnorm(300, mean = 58, sd = 22)
treat <- rnorm(300, mean = 64, sd = 30)
trial <- t.test(treat, control)
round(trial$p.value, 3)
#> [1] 0.024
```

That p value, 0.024, clears the usual 0.05 bar. On its own, it would look like proof the fit finder page works.

But it is not proof of anything. It is one random draw from one random seed. Change the seed and the sample changes with it, which means the p-value changes too. A single trial can land significant by luck even when the true effect barely clears the bar, or it can land short even when a real effect is sitting right there.

=== step === concept
## Repeating the trial to get a real power number

One draw cannot answer the question, but a few thousand draws can. Run the exact same draw and test move over and over, and count how often the result comes back significant. That count, as a share of the total, is the power.

R's replicate() function is built for exactly this. It runs the code inside its braces over and over and collects every result into one vector.

```r
# Repeat that same draw-and-test move 2000 times and count how often it comes back significant
set.seed(1)
sig <- replicate(2000, {
  control <- rnorm(300, mean = 58, sd = 22)
  treat <- rnorm(300, mean = 64, sd = 30)
  t.test(treat, control)$p.value < 0.05
})
round(mean(sig), 3)
#> [1] 0.792
```

Each of the 2000 repeats draws a fresh 300 fake customers for each page, under the same $58/$22 and $64/$30 design as before, and records only one thing: whether that repeat's t-test came back significant. sig is a vector of 2000 TRUE and FALSE values, and mean() of a logical vector is just the share that are TRUE.

That share is 0.792, or 79.2 percent. That is the simulated power of Larkspur's planned test: if the $58 versus $64 effect, with those two standard deviations, is really there, a test built exactly this way would catch it about 79 times out of 100.

That number did not come from a formula. It came from actually running the draw and test move 2000 times and counting. It is honest about both standard deviations at once, something no call to power.t.test() managed to do.

[KEY INSIGHT]
A single draw of the data can land significant or not, almost by luck. Power only becomes a trustworthy number once the exact same draw and test move repeats thousands of times and you count the share that succeeded.

=== step === quiz
## Quick check: what one simulated trial proves

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- A p-value of 0.024 from one draw is already enough proof that the fit-finder page works. ::no
- Running thousands of repeats changes how big the true $6 effect actually is. ::no
- One draw is a single random outcome, and power is the share of outcomes across many repeats, which is why thousands of draws were needed before trusting a number. ::ok Exactly. The true effect never moved. What repeating thousands of times buys you is a reliable estimate of how often that fixed effect gets caught, not a different effect.
- A draw that comes back significant means the test design already has at least 80 percent power. ::no One significant draw says nothing about the test design's power. The true $58 versus $64 effect and its two standard deviations never change between repeats, only the data each repeat happens to draw does. Power is not read off one lucky or unlucky draw, it is the share of draws that come back significant once the exact same draw-and-test move runs thousands of times, which is why trusting 79.2 percent took 2000 repeats, not one.

=== step === concept
## Checking the simulation against the formula

Before trusting a simulation on a case the formula cannot handle, it helps to see the simulation agree with the formula on a case it can.

power.t.test() assumes both pages share one standard deviation. So give the simulation that same assumption: redraw both pages with a standard deviation of $22, instead of $30 for the fit-finder page, and nothing else changed.

```r
# Rerun the same 2000 repeats with one shared standard deviation, matching power.t.test's own assumption
set.seed(1)
sig_eq <- replicate(2000, {
  control <- rnorm(300, mean = 58, sd = 22)
  treat <- rnorm(300, mean = 64, sd = 22)
  t.test(treat, control)$p.value < 0.05
})
round(mean(sig_eq), 3)
#> [1] 0.913
```

That comes out to 91.3 percent. power.t.test() put the same case, a $6 effect, 300 customers a page, a standard deviation of $22 on both sides, at 91.5 percent. Two completely different methods, one built from a closed form equation and one built from 2000 brute force draws, land within two tenths of a point of each other.

That agreement is the whole point. It says the simulation is not doing anything exotic. It finds the same answer the formula finds, whenever the formula's own assumption actually holds. The only thing that changes once the simulation is trusted is that it can go on to answer the question the formula could never ask: what happens when the two standard deviations are not the same.

=== step === widget
## The formula's power curve, one shared standard deviation

Zoom out from this one case and look at the general shape power.t.test() traces, still under its one shared standard deviation assumption.

Effect sizes are usually compared in standardized units called Cohen's d: the raw effect divided by the standard deviation it is measured against. The toggle below redraws the power-versus-sample-size curve for three preset effect sizes, small, medium and large, each measured against a standard deviation of 1, and marks the sample size each one needs for 80 percent power.

::widget power-curve {}

Larkspur's own effect, under the formula's one-sd assumption, works out to a Cohen's d of 6 divided by 22, about 0.27. That sits between the small and medium presets on the widget, a little closer to small. It is also the shape behind the formula's own answer of 212 customers a page: halving the effect size roughly quadruples the sample size a formula like this one needs, which is why a modest-looking $6 effect still demands a few hundred customers a page rather than a few dozen.

=== step === concept
## How many customers the real design needs

The simulation already answered the question that matters most: at the 300 customers a page Larkspur planned, with both standard deviations honestly included, power came out to 79.2 percent, just short of the usual 80 percent bar.

The more useful question is how that number moves as the sample size changes, and how much true power actually sits behind a formula's answer of 212 customers a page.

```r
# How true power moves with sample size, and how much true power the formula's own answer of n=212 actually has
set.seed(1)
sample_sizes <- seq(100, 600, by = 100)
sim_sweep <- sapply(sample_sizes, function(n) {
  mean(replicate(2000, {
    control <- rnorm(n, mean = 58, sd = 22)
    treat <- rnorm(n, mean = 64, sd = 30)
    t.test(treat, control)$p.value < 0.05
  }))
})
data.frame(n = sample_sizes, power = round(sim_sweep, 3))
#>     n power
#> 1 100 0.372
#> 2 200 0.642
#> 3 300 0.783
#> 4 400 0.890
#> 5 500 0.945
#> 6 600 0.981

set.seed(1)
sig_212 <- replicate(2000, {
  control <- rnorm(212, mean = 58, sd = 22)
  treat <- rnorm(212, mean = 64, sd = 30)
  t.test(treat, control)$p.value < 0.05
})
round(mean(sig_212), 3)
#> [1] 0.63
```

Reading down that table, power climbs from 37.2 percent at 100 customers a page to 98.1 percent at 600. Interpolating between the rows for 300 and 400, the climb crosses 80 percent close to 316 customers a page, not far past the 300 Larkspur already planned.

Now look at the second number. At 212 customers a page, a formula using one shared standard deviation of $22 says the test should already have 80 percent power. But the real design does not share one standard deviation, and once that honest $30 spread in the fit-finder arm goes into the calculation, 212 customers a page actually has only 63 percent true power.

So trusting that formula's answer does not just shave a little off the test's power. It ships a test that misses a real effect more than a third of the time, while looking, on paper, like a properly sized experiment.

[WARNING]
A sample size borrowed from a formula is only as honest as the assumption it rests on. Here that assumption, one shared standard deviation, was wrong for the page actually being tested, and the difference between 212 and 316 customers a page is the difference between a test that looks properly sized and one that actually is.

=== step === widget
## The simulation's own power curve

Numbers in a table are easy to skim past. Seeing that same climb as a curve, with a choice of how it is drawn, makes the shape harder to miss.

::widget chart-plotter {"data":[{"x":100,"y":0.372},{"x":200,"y":0.642},{"x":300,"y":0.783},{"x":400,"y":0.89},{"x":500,"y":0.945},{"x":600,"y":0.981}],"geoms":["line","point"],"x":"sample_size","y":"simulated_power"}

Switch between the point and line views and the same shape holds either way: a steep climb from 100 to 300 customers a page, then a slower bend toward the high 90s by 600. Power does not rise in a straight line with sample size. It rises fast while the test is badly underpowered, then flattens out as it gets closer to certainty.

The 300 customers Larkspur planned sit right on the steep part of that climb, at 78.3 percent, close to but still short of 80. A sample size pulled from a formula that does not match the real design, such as 212 customers a page, sits even further back on that same climb, which is exactly where its true power turns out so much lower than its advertised 80 percent.

=== step === concept
## The same recipe, a test with no formula at all

Every test used so far has a textbook formula sitting behind it somewhere, even when that formula cannot handle two different standard deviations. Not every test Larkspur might reach for has one.

A permutation test is one of those. Instead of comparing the two pages with a formula built on normal curves, it works entirely by shuffling. Pool every customer from both pages into one bucket of 600, deal them back out into two groups of 300 at random, and recompute the gap in average order value.

Do that shuffle thousands of times and you build up a null distribution: the spread of gaps you would see if the page a customer landed on made no difference at all. The real gap only counts as significant if it sits out in the thin tails of that pile.

There is no power.t.test() equivalent for this test. But the draw, test, repeat, count recipe does not care what test sits in the middle of it. Wrap the permutation test in that same outer loop, and it answers the exact same power question.

```r
# A permutation test for the same design: shuffle the pooled values and see how often the real gap still stands out
perm_test_p <- function(control, treat, n_perm = 200) {
  observed <- mean(treat) - mean(control)
  pooled <- c(control, treat)
  n1 <- length(control)
  null_diffs <- replicate(n_perm, {
    shuffled <- sample(pooled)
    mean(shuffled[(n1 + 1):length(pooled)]) - mean(shuffled[1:n1])
  })
  mean(abs(null_diffs) >= abs(observed))
}

set.seed(5)
perm_power <- mean(replicate(1000, {
  control <- rnorm(300, mean = 58, sd = 22)
  treat <- rnorm(300, mean = 64, sd = 30)
  perm_test_p(control, treat) < 0.05
}))
round(perm_power, 3)
#> [1] 0.766
```

perm_test_p() is the permutation test itself: it takes one simulated control and treatment sample, shuffles the pooled 600 values 200 times to build the null distribution, and returns the share of shuffles as extreme as the real gap, which is its p-value. The outer replicate() is the same power recipe as before: draw a fresh 300-and-300 sample under Larkspur's design, run perm_test_p() on it, check whether that p-value clears 0.05, and repeat 1000 times.

The result is 76.6 percent. That is close to the 79.2 percent the ordinary t-test reached on the exact same design, not identical, because a permutation test and a t-test are not the same test, but close enough to trust. No formula ever entered this calculation. The same draw, test, repeat, count recipe answered a question that has no closed form answer at all.

=== step === quiz
## Quick check: trusting a sample size

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The formula is always right, so Larkspur should run its test at 212 customers a page. ::no
- It makes no real difference which number Larkspur uses, 212 or 300, since the formula and the simulation are answering the same question the same way. ::no
- The formula's 212 understates what the real design needs, because it assumes one shared standard deviation when the fit-finder page's spread is genuinely different from the current page's. ::ok Right. A formula built on one shared standard deviation can only be as honest as that assumption. Once both of Larkspur's real standard deviations go into the calculation instead of one, 212 customers a page turns out to have only about 63 percent power, not the 80 percent the formula advertised.
- More customers can only help, so running the test at 212 is a safe enough choice even if it is not the exact right number. ::no Running at 212 is not a safe middle ground here. At that sample size, the real design's true power is only about 63 percent, so close to two out of every five times the test would simply fail to catch an effect that is genuinely there, not because the effect was not real, but because the test never had a fair enough shot at finding it.

=== step === tryit
## Your turn: simulate a different design

The permutation test has the exact same recipe as every other test in this lesson: draw, test, repeat, count. Change one input and the recipe should still answer the question, just with a different number coming out.

Larkspur is also considering running the fit-finder test at 400 customers a page instead of 300. Change the sample size in both rnorm() calls below from 300 to 400, keep perm_test_p() and the rest of the outer loop exactly as they are, and see where the permutation test's power lands.

```r
# Rerun the permutation test's power check, now with a bigger sample per page
perm_test_p <- function(control, treat, n_perm = 200) {
  observed <- mean(treat) - mean(control)
  pooled <- c(control, treat)
  n1 <- length(control)
  null_diffs <- replicate(n_perm, {
    shuffled <- sample(pooled)
    mean(shuffled[(n1 + 1):length(pooled)]) - mean(shuffled[1:n1])
  })
  mean(abs(null_diffs) >= abs(observed))
}

set.seed(5)
perm_power <- mean(replicate(1000, {
  control <- rnorm(300, mean = 58, sd = 22)   # <-- change both 300s to 400 and run again
  treat <- rnorm(300, mean = 64, sd = 30)     # <-- change both 300s to 400 and run again
  perm_test_p(control, treat) < 0.05
}))
round(perm_power, 3)
```

Press Check when you have made the edit.

::check {"regex": "(?=[\\s\\S]*rnorm[(]400,\\s*mean\\s*=\\s*58)(?=[\\s\\S]*rnorm[(]400,\\s*mean\\s*=\\s*64)", "gate": true, "difficulty": "intermediate", "ok": "Right: power rose to about 88.8 percent, up from 76.6 percent at 300 customers a page. A bigger sample helps the permutation test exactly the way it helps an ordinary t-test, even though this test never had a formula behind it.", "no": "Change both 300s inside the two rnorm() calls, for control and treat, to 400, and keep perm_test_p() and the rest of the outer replicate() exactly as they are."}
::solution
```r
# Same permutation power check, with 400 customers a page instead of 300
perm_test_p <- function(control, treat, n_perm = 200) {
  observed <- mean(treat) - mean(control)
  pooled <- c(control, treat)
  n1 <- length(control)
  null_diffs <- replicate(n_perm, {
    shuffled <- sample(pooled)
    mean(shuffled[(n1 + 1):length(pooled)]) - mean(shuffled[1:n1])
  })
  mean(abs(null_diffs) >= abs(observed))
}

set.seed(5)
perm_power <- mean(replicate(1000, {
  control <- rnorm(400, mean = 58, sd = 22)
  treat <- rnorm(400, mean = 64, sd = 30)
  perm_test_p(control, treat) < 0.05
}))
round(perm_power, 3)
#> [1] 0.888
```

Power rose to 88.8 percent, well above the 76.6 percent at 300 customers a page. It climbed for the same reason power always climbs with sample size: more customers per page means less noise in the gap between the two pages' average order values, which makes a real $6 effect easier for any test, formula-based or not, to tell apart from chance.

=== step === complete
## What this recipe gives you that a formula cannot

Larkspur's fit-finder test looked simple on paper: a $6 lift, a planned 300 customers a page, one call to power.t.test() to confirm it would work. But that call needed one standard deviation, and Larkspur genuinely had two. Trusting $22 said 91.5 percent power. Trusting $30 said 68.6 percent.

Asking the same formula for a sample size at 80 percent power, using the more flattering $22, handed back 212 customers a page. Once both standard deviations were honestly included, that same 212 turned out to have only about 63 percent true power.

The simulation never had to make that choice between standard deviations. Draw a fake control and treatment sample using both real numbers, run the exact Welch t-test the real study would run, repeat it 2000 times, and count. That gave 79.2 percent power at the planned 300 customers a page, and the climb across sample sizes showed power only clearing 80 percent close to 316 customers a page, not 212.

The same draw, test, repeat, count recipe then ran again with a permutation test standing in for the t-test, a test with no closed-form power formula behind it at all. It still landed at 76.6 percent, close to the t-test's own number on the same design.

That is what this recipe buys: an honest power number for the test you are actually going to run, not the test a formula's assumptions happen to describe. There is a question that comes before any of this: how small an effect is still worth running a test to catch at all.

=== step === concept
## References

- Welch, B.L. (1947). The generalization of 'Student's' problem when several different population variances are involved. Biometrika, 34(1/2), 28-35. The source of the unequal-variance t-test this lesson's simulation uses throughout.
- Edgington, E.S. and Onghena, P. (2007). Randomization Tests (4th ed.). Chapman and Hall/CRC. The source for the permutation test this lesson simulates power for.
- [Power calculations for two-sample t-tests](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.t.test.html) - R Core Team. The base R documentation for power.t.test(), the formula this lesson contrasts against simulation throughout.
- [t.test() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html) - R Core Team. Its unequal-variance default is Welch's correction, the test every simulated trial in this lesson runs.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. On assessing power for the exact test and metric a team will actually run, rather than a textbook stand-in.
