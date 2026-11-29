---
title: "Experiment Design and Power Lesson 4: Type I Error, Type II Error and Power"
catalog_blurb: "The two ways a test can go wrong, and how power trades against them."
description: "Simulate a redesign test's false-positive rate and its real power directly in R, and see exactly why power rises as the sample size grows, with real numbers."
keywords: "Type I error, Type II error, statistical power, significance level, alpha, beta, effect size, Cohen's d, power.t.test, sample size, hypothesis testing, A/B test"
post_type: "LESSON"
curriculum_id: "3.30.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "4"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Power-Analysis-by-Simulation.html"
course_prev: "Choosing-the-Test-for-an-Experiment-Metric.html"
---

=== step === cover
## Type I Error, Type II Error and Power

Today let's understand the two ways a hypothesis test can go wrong, and the one number that tells you how good your test is at avoiding the worse of the two.

Northbay Goods is an online home goods retailer. It just redesigned its product page and wants to know if the redesign raises average order value, AOV for short: the average amount a customer spends per order. Right now the current page runs at an AOV of $42, with a standard deviation of $18, how much a typical order swings above or below that average.

Northbay Goods will send half its customers to the current page and half to the redesign, then compare the two groups' average order value with a hypothesis test. But whatever the test decides, real or not real, there are two separate ways it could be wrong.

::widget styled-table {"cols": ["Truth about the redesign", "Test calls it real", "Test calls it nothing"], "rows": [["No real effect", "Type I error", "Correct: no effect found"], ["Real effect", "Correct: effect found (power)", "Type II error"]], "title": "The four outcomes of a hypothesis test", "note": "Rows are the truth about the redesign. Columns are what the test concludes."}

Two of those four boxes are mistakes, and they sit on opposite corners of the table: a false alarm in one corner, a missed real effect in the other.

=== step === concept
## A false alarm: what Type I error is

Start with the box in the top left of that table: the redesign truly changes nothing, but the test says it did anyway.

That mistake has a name: a **Type I error**. A Type I error is rejecting the null hypothesis, the assumption that there is no real difference, when the null hypothesis is actually true. In Northbay Goods's case, that means concluding the redesign raised AOV when, in truth, both pages convert customers at exactly the same average order value.

How often does this happen? Not by accident, but by design. Before Northbay Goods runs a single test, it picks a significance level, written **α (alpha)**, and that number is the Type I error rate it agrees to accept. The usual choice is α = 0.05, a 5% chance of calling a redesign a win when it changed nothing at all.

Let's check that this promise actually holds, by simulating a world where the redesign truly does nothing. Both the control page and the treatment page draw their orders from the exact same population, average $42, standard deviation $18.

Run a **Welch two-sample t-test**, the test that compares two group means without assuming they share one spread, 2000 times on fresh simulated samples, and count how often it comes back significant at the 5% level, purely by chance.

```r
# Simulate 2000 tests where the redesign truly changes nothing
set.seed(1)
mean0 <- 42
sd0 <- 18
n <- 50
reps <- 2000

p_values_null <- replicate(reps, {
  control <- rnorm(n, mean0, sd0)
  treatment <- rnorm(n, mean0, sd0)
  t.test(control, treatment)$p.value
})

mean(p_values_null < 0.05)
#> [1] 0.0435
```

2000 separate tests, every one of them run on two groups that are, underneath, identical. 50 simulated customers a page, matching the group size Northbay Goods plans to use. 4.35% of those 2000 tests came back with p < 0.05, close to the 5% that α = 0.05 sets as the target, with the small gap from exactly 5% only the noise of running 2000 trials rather than every possible trial.

That is the whole idea behind a Type I error. It is not a bug in the test, and it is not something you discover after the fact. It is a rate chosen up front, and the 5% cutoff fixes how often Northbay Goods will accept a false alarm in exchange for being able to detect a real redesign at all.

=== step === widget
## The cutoff sets alpha

Northbay Goods's test above rejected the null hypothesis whenever the **t-value**, the test statistic that measures how many standard errors apart the two group means are, landed far enough from zero, in either direction, to put the p-value under 0.05. The widget below shows exactly which t-values that cutoff rules out.

The curve is the distribution the t-value would follow if the redesign truly changed nothing, the same null distribution behind the simulation above. The shaded areas at both tails are the t-values extreme enough, on either side, to reject the null hypothesis. Drag the slider to move the cutoff and watch the shaded area, and the p-value it represents, change with it.

::widget null-distribution {"tails": 2, "max": 4, "start": 1.96, "label": "t-value for the AOV gap"}

At a cutoff of 1.96, the shaded area reads p = 0.050, the same 5% significance level Northbay Goods already used in the simulation. That shading is the Type I error rate: the share of the null distribution, the world where nothing changed, that a given cutoff still flags as significant. Push the cutoff further from zero and the shaded area shrinks, because fewer purely random results now clear the stricter bar. Pull it back toward zero and the shaded area grows, because more of the null distribution's own ordinary noise now counts as a reject.

=== step === quiz
## Quick check: alpha and the cutoff

Northbay Goods moves its cutoff further from zero, so fewer results clear the bar. What happens to the Type I error rate?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- It rises, because a stricter cutoff makes the test flag more results as suspicious. ::no
- It falls, because moving the cutoff further from zero shrinks the shaded tail area under the null distribution, the same area the widget just showed as the Type I error rate. ::ok Exactly. The cutoff and the Type I error rate are the same thing stated two ways: move one and the other moves with it.
- It stays the same, because alpha was already fixed at 0.05 before Northbay Goods ran a single test. ::no
- It turns into power, because a stricter cutoff makes the test better at catching a real effect. ::no A stricter cutoff shrinks the shaded tail under the null distribution, so it lowers the Type I error rate. It does not raise it, it does not hold it fixed, and it does not turn it into power, which is a separate quantity tied to what happens when a real effect is actually there.

=== step === concept
## A miss: what Type II error is

Now flip to the opposite corner of the table: the redesign truly works, but the test misses it anyway.

Suppose Northbay Goods's redesign really does lift AOV by $6, from $42 to $48. That gap, measured in standard deviations of the data instead of dollars, is called **Cohen's d**: an effect size, how large a gap is relative to how much orders naturally vary.

```r
# The size of the real lift, in standard-deviation units (Cohen's d)
mean1 <- 48
delta <- mean1 - mean0
cohend <- round(delta / sd0, 2)
cohend
#> [1] 0.33
```

$6 divided by the $18 standard deviation gives d = 0.33: the lift is about a third of a standard deviation. Run that exact same test again, 50 customers a page, 2000 repeats, but this time the treatment group really is drawn from the higher mean, $48 instead of $42.

```r
# Simulate the same test, but now the redesign truly lifts AOV by $6
set.seed(2)
p_values_50 <- replicate(reps, {
  control <- rnorm(n, mean0, sd0)
  treatment <- rnorm(n, mean1, sd0)
  t.test(control, treatment)$p.value
})

caught_50 <- mean(p_values_50 < 0.05)
missed_50 <- mean(p_values_50 >= 0.05)
caught_50
missed_50
#> [1] 0.375
#> [1] 0.625
```

Out of 2000 tests, every one of them run on a redesign that really does add $6 to AOV, only 37.5% came back significant. The other 62.5% came back with p >= 0.05 and told Northbay Goods, wrongly, that the redesign made no difference.

That missed 62.5% is a **Type II error**: failing to reject the null hypothesis when the null hypothesis is actually false, in other words missing a real effect. Its rate is called **β (beta)**. Here, at 50 customers a page and a $6 real lift, β = 0.625, nearly two out of every three times a real improvement would be missed.

=== step === concept
## Power is one minus beta
::prose-only reuses the caught_50 and missed_50 numbers from the previous step's simulation, no new computation to visualize

The flip side of β is the share of real effects a test actually catches, and that has its own name: **power**. Power is 1 minus β, the probability that a test correctly rejects the null hypothesis when the null hypothesis is actually false.

At 50 customers a page, Northbay Goods's test caught 37.5% of real $6 lifts. That 37.5% is the power of this particular design, for this particular effect size: power = 1 - 0.625 = 0.375.

This matters for a question Northbay Goods will eventually ask: if a test comes back non-significant, does that mean the redesign made no difference? Not necessarily. A non-significant result only rules out an effect the test actually had the power to catch, and at 37.5% power a non-significant result says little about whether a real $6 lift exists, since a test this weak would miss most real lifts of that size.

=== step === concept
## Why power rises with sample size

That 37.5% power was not inherent to a $6 lift. It was inherent to a $6 lift measured with only 50 customers a page, and adding more customers to each arm makes the exact same $6 lift easier to catch.

Why? Because more customers shrink the **standard error**, how much the estimated gap between the two group means could wobble just from which customers happened to land in which group. A $6 lift measured over 50 customers a page is obscured by that wobble more often than the same $6 lift measured over 150 or 250.

Re-run the identical simulation, same $6 lift, same $18 standard deviation, same 5% cutoff, but with 150 customers a page and then 250.

```r
# The same real $6 lift, caught more often as the sample grows to 150 a page
set.seed(3)
p_values_150 <- replicate(reps, {
  control <- rnorm(150, mean0, sd0)
  treatment <- rnorm(150, mean1, sd0)
  t.test(control, treatment)$p.value
})
caught_150 <- mean(p_values_150 < 0.05)
caught_150
#> [1] 0.8255

# And again at 250 a page
set.seed(4)
p_values_250 <- replicate(reps, {
  control <- rnorm(250, mean0, sd0)
  treatment <- rnorm(250, mean1, sd0)
  t.test(control, treatment)$p.value
})
caught_250 <- mean(p_values_250 < 0.05)
caught_250
#> [1] 0.96
```

Power climbed from 37.5% at 50 a page, to 82.55% at 150 a page, to 96% at 250 a page. The real effect never changed, it was $6 in every single one of those 6000 simulated tests. Only the sample size changed, and with it, how clearly that $6 stood out against the noise.

=== step === concept
## The sample size for 80% power

Running three separate simulations to find the sample size that reaches a target power is slow. Base R has a closed-form shortcut: **power.t.test()**, which solves the same relationship analytically instead of by simulation.

A power.t.test() call takes four of five quantities, delta, the group size, the standard deviation and the significance level, plus the power itself, and solves for whichever one you leave out. Leave out n, the sample size, and ask for 80% power, the conventional target most teams design toward, and it returns exactly how many customers a page a $6 lift needs.

```r
# Solve for the sample size that reaches 80% power, for a real $6 lift
power.t.test(delta = 6, sd = 18, sig.level = 0.05, power = 0.80)
#> 
#>      Two-sample t test power calculation 
#> 
#>               n = 142.2466
#>           delta = 6
#>              sd = 18
#>       sig.level = 0.05
#>           power = 0.8
#>     alternative = two.sided
#> 
#> NOTE: n is number in *each* group
```

Read the n line: 142.2466 customers a page. power.t.test() returns the exact value the formula solves for, so round that up to 143, since a fraction of a customer does not exist. That 143 sits just under the 150-a-page simulation you just ran, where simulated power had already cleared 82.55%, comfortably past the 80% target.

=== step === concept
## The three-way trade between alpha, effect size and sample size

power.t.test() takes five quantities, delta, sd, n, sig.level and power, and always solves for whichever one is missing. That means none of them are free: fix any two of alpha, effect size and sample size, and the third is no longer a choice, it falls out of the other two.

Watch what happens if Northbay Goods decides α = 0.05 is too loose and tightens it to 0.01, a stricter bar, without adding any customers.

```r
# Keep n at 150 a page, but tighten alpha from 0.05 to 0.01
power.t.test(n = 150, delta = 6, sd = 18, sig.level = 0.01)
#> 
#>      Two-sample t test power calculation 
#> 
#>               n = 150
#>           delta = 6
#>              sd = 18
#>       sig.level = 0.01
#>           power = 0.6159452
#>     alternative = two.sided
#> 
#> NOTE: n is number in *each* group
```

Power at n = 150 drops from the 82.55% you saw a moment ago at α = 0.05, down to 61.59% at α = 0.01. A stricter cutoff means fewer false alarms, but it also means the test now misses more real $6 lifts, since the same gap now has to clear a higher bar to count as significant.

To recover 80% power at that stricter α = 0.01, Northbay Goods needs more customers, not the 143 a page that was enough at α = 0.05.

```r
# Solve for the sample size that reaches 80% power at the stricter alpha
power.t.test(delta = 6, sd = 18, sig.level = 0.01, power = 0.80)
#> 
#>      Two-sample t test power calculation 
#> 
#>               n = 211.886
#>           delta = 6
#>              sd = 18
#>       sig.level = 0.01
#>           power = 0.8
#>     alternative = two.sided
#> 
#> NOTE: n is number in *each* group
```

212 a page instead of 143. A stricter test without more customers simply misses more real lifts, and a stricter test that still wants 80% power has to pay for it with a bigger sample.

=== step === widget
## Reading power off a curve, for any effect size

Every power.t.test() call in this lesson solved for one specific effect size, Northbay Goods's own $6 lift, d = 0.33. The widget below plots the same relationship power.t.test() uses, but across a whole range of sample sizes at once, so you can read off power for any effect size without typing a single call.

The three buttons are Cohen's convention for a small, medium and large effect: d = 0.2, 0.5 and 0.8. Each one is in the same standard-deviation units as Northbay Goods's own d = 0.33, just at preset sizes. Switch between them and watch both the curve and the sample size marked for 80% power move.

::widget power-curve {}

Northbay Goods's own d = 0.33 sits between the small (0.2) and medium (0.5) curves, closer to small. That matches the exact answer computed earlier, 143 customers a page for 80% power, from the very same formula this widget plots: a small effect like this one needs a sample size in the hundreds, while the large effect curve reaches 80% power with only a few dozen a page.

=== step === quiz
## Quick check: reading a non-significant result

A redesign test running at 37.5% power comes back with p >= 0.05, non-significant. What does that result actually tell you?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- It proves the redesign has no real effect on AOV. ::no
- The test is broken, since a real improvement should always come back significant. ::no
- The test likely lacked the power to catch the effect, even if a real lift is sitting there. ::ok Right. At 37.5% power, a non-significant result rules out almost nothing: nearly two of every three real $6 lifts would be missed by a test this weak.
- There is a 62.5% chance the null hypothesis is true, since beta was 0.625. ::no None of the other readings hold up. A non-significant result does not prove the null hypothesis, and it does not mean the test is broken, since a low-power test is working exactly as designed when it misses a real effect. Beta is not a probability about the null hypothesis either. It is the share of real effects a test of this size would fail to catch, 62.5% of them here, which is exactly why the test likely lacked the power to catch this one.

=== step === tryit
## Your turn: a smaller effect

Northbay Goods's redesign lifted AOV by $6, tested at 150 customers a page. Suppose a smaller future redesign lifts it by only $4 instead.

Call power.t.test() with n = 150, delta = 4, sd = 18 and sig.level = 0.05, and read off its power.

```r
# Northbay Goods's redesign lifted AOV by $6, tested at 150 customers a page.
# Suppose a smaller future redesign lifts it by only $4 instead.
# Call power.t.test() with n = 150, delta = 4, sd = 18, sig.level = 0.05,
# and read off its $power.
# One line. Press Check when you have it.
```
::check {"regex": "power[.]t[.]test[(][^)]*delta\\s*=\\s*4[^)]*[)]\\s*\\$power", "gate": true, "difficulty": "intermediate", "ok": "Right: 48.34%, barely better than a coin flip, against the 82.55% power the same n = 150 test had for the $6 lift. A smaller effect is harder to catch, even with the same sample size.", "no": "Call power.t.test() with n = 150, delta = 4, sd = 18, sig.level = 0.05, the same shape of call used a few steps back, and read its $power."}
::solution
```r
# The power of the n = 150 test against a smaller $4 lift instead of $6
power.t.test(n = 150, delta = 4, sd = 18, sig.level = 0.05)$power
#> [1] 0.4833822

# And the sample size this smaller lift would need for 80% power
power.t.test(delta = 4, sd = 18, sig.level = 0.05, power = 0.80)$n
#> [1] 318.8428
```

A $4 lift at n = 150 reaches only 48.34% power, against the $6 lift's 82.55% at the exact same sample size. To reach 80% power for this smaller lift, Northbay Goods would need 319 customers a page instead of 143: a smaller effect costs more than double the sample.

=== step === complete
## What to carry into your next design

Every hypothesis test Northbay Goods runs can go wrong in exactly two ways, and now you can name both.

A Type I error is a false alarm: calling a redesign real when it changed nothing. Its rate is α, fixed by the analyst before the test runs, not measured afterward. 0.05 is the usual choice, and it is a choice, not a law.

A Type II error is a miss: failing to catch a redesign that really did work. Its rate is β, and it depends on two things nobody can choose freely, the real effect size and the sample size. Power, 1 - β, is the probability of catching a real effect, and it rises as the sample grows for any fixed effect, exactly as it climbed from 37.5% to 82.55% to 96% as the sample grew from 50 to 150 to 250 a page.

The usual target is 80% power, and you can get there two ways: run power.t.test() for a closed-form answer, or simulate the exact test you plan to run, the way this lesson did throughout. Both land on the same answer, because they solve the same relationship between alpha, effect size, sample size and power.

Next, you will see how to simulate a design directly, using the real metric and its real variance, instead of the closed-form shortcut this lesson leaned on.

=== step === concept
## References

- Neyman, J. and Pearson, E.S. (1933). On the Problem of the Most Efficient Tests of Statistical Hypotheses. Philosophical Transactions of the Royal Society A, 231, 289-337. The original statement of the two error types this lesson names.
- Cohen, J. (1988). Statistical Power Analysis for the Behavioral Sciences (2nd ed.). Lawrence Erlbaum Associates. The source of the small, medium and large effect-size convention the power-curve widget uses.
- [Power calculations for two-sample t-tests](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.t.test.html) - R Core Team. The base R documentation for power.t.test(), the function behind this lesson's closed-form sample-size numbers.
- [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108) - Wasserstein and Lazar (2016), The American Statistician 70(2), 129-133. The correct reading of a non-significant result this lesson's closing quiz rests on.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. On power as a property chosen at design time, not discovered after a test runs.
