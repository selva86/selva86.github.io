---
title: "Experiment Design and Power Lesson 8: Ramping and Staged Rollout"
catalog_blurb: "Why a rollout ramps in stages, and what each stage can actually tell you."
description: "How a checkout redesign ramps from a canary to full rollout, why each stage's volume limits what it can test, and the cost of checking a guardrail four times."
keywords: "staged rollout, ramp-up schedule, canary release, guardrail metric, one-proportion test, repeated significance testing, A/B test exposure ramp, online controlled experiments, sample size for a lift, experiment monitoring"
post_type: "LESSON"
curriculum_id: "3.30.8"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "8"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Overlapping-Experiments-Layers-and-Collisions.html"
course_prev: "Sample-Size-and-Test-Duration.html"
---

=== step === cover
## Ramping and Staged Rollout

Today let's understand why a redesign gets rolled out in stages instead of switching every visitor onto it in one step.

Take Riverside Mart, an online grocery delivery company. Checkout gets 100,000 sessions a day, and the current page converts 30% of them into a completed order. The team has redesigned checkout and wants to know whether it lifts that rate to 31%. The page also has a guardrail to protect while testing: its checkout error rate, a failed payment or a crash, sits at 0.5% today and must never cross a 1% ceiling.

Instead of sending every one of those 100,000 sessions to the new page on day one, Riverside Mart raises its exposure in four stages: a small canary, then an early ramp, then a main ramp, then full rollout. Each stage splits its own sessions evenly between the new page and a held-back control running the old one.

::widget process-flow {"steps":[{"title":"Canary","sub":"1 percent of traffic, 1,000 sessions a day, 1 day"},{"title":"Early ramp","sub":"10 percent of traffic, 10,000 sessions a day, 2 days"},{"title":"Main ramp","sub":"50 percent of traffic, 50,000 sessions a day, at least 3 days"},{"title":"Full rollout","sub":"100 percent of traffic, 100,000 sessions a day"}]}

That is the whole schedule. Each stage above hands a little more traffic to the new page than the last, and what each one actually lets the team decide is what this lesson works out next.

=== step === concept
## Why raise exposure in stages instead of switching everyone over at once

Riverside Mart could send every one of its 100,000 daily sessions to the new checkout page the moment it is ready. Nothing in the code stops that. So why does the schedule hold most of that traffic back?

Think about what happens if the new page has a bug nobody caught, something that crashes on a certain browser or silently fails a payment. At 100% exposure from day one, every single session that day runs into it before anyone notices and runs the next check. At 1% exposure, only a sliver of sessions do.

That is the whole trade a ramp schedule makes. Raising exposure slowly costs time: it takes longer to reach a decision on the redesign. But it buys a much smaller window for a real problem to do damage in, since only a fraction of sessions can hit a broken version before the next stage boundary gives the team a chance to stop.

Riverside Mart's four stages, 1%, 10%, 50% and 100% of its 100,000 daily sessions, turn into very different session counts per day. Here is each one computed directly from the percentages.

```r
# How many sessions each ramp stage actually exposes per day
total_daily_sessions <- 100000
exposure_pct <- c(canary = 0.01, early_ramp = 0.10, main_ramp = 0.50, full_rollout = 1.00)
sessions_per_day <- as.integer(total_daily_sessions * exposure_pct)
names(sessions_per_day) <- names(exposure_pct)
sessions_per_day
#>       canary   early_ramp    main_ramp full_rollout 
#>         1000        10000        50000       100000 
```

The canary exposes 1,000 sessions a day to the comparison, split evenly, so 500 sessions land on the new page and 500 stay on the old one. By the time the schedule reaches full rollout, that same split would be 50,000 against 50,000, a hundred times as many sessions seeing the new page on a single bad day. Staging the rollout is what keeps that number small for as long as the new page is still unproven.

=== step === widget
## The canary stage: a cheap gate for a catastrophic break

The canary runs for one day, splitting its 1,000 sessions into 500 on the new page and 500 on the old one. That is barely any traffic at all next to Riverside Mart's usual 100,000 sessions a day. So what can 500 sessions on a side actually tell the team?

Here is what the canary's own day looked like, simulated at checkout's true 0.5% error rate.

```r
# The canary's own 500 sessions on the new page, at the true 0.5 percent error rate
set.seed(103)
canary_x <- rbinom(1, 500, 0.005)
canary_x
#> [1] 1
round(100 * canary_x / 500, 1)
#> [1] 0.2
```

One error out of 500 sessions, a rate of 0.2%. That number bounces around a lot just because 500 is such a small sample, and it says almost nothing about whether the true rate is really 0.5% or has drifted somewhere else nearby. What it can rule out is something far bigger: if the new page's checkout flow were badly broken, crashing on half the sessions instead of 1 in 500 failing, that would be obvious even at this tiny scale.

To see where that boundary actually sits, suppose, just as a hypothetical, that the new page's arm had drifted all the way up to the 1% ceiling while the control stayed at the 0.5% baseline. How far apart would those two numbers sit, measured in standard errors, the typical amount a sample proportion bounces around just from which sessions happened to land in each arm? That depends entirely on how many sessions each arm has.

```r
# How far a drift to the 1 percent ceiling sits from the 0.5 percent baseline, in
# standard errors, using the average of the two rates to estimate the noise
z_gap <- function(n, p_baseline = 0.005, p_ceiling = 0.01) {
  p_pool <- (n * p_baseline + n * p_ceiling) / (2 * n)
  se_pool <- sqrt(p_pool * (1 - p_pool) * (1 / n + 1 / n))
  (p_ceiling - p_baseline) / se_pool
}
round(z_gap(500), 2)
#> [1] 0.92
round(z_gap(10000), 2)
#> [1] 4.1
```

At the canary's 500 sessions per arm, a full drift to the ceiling sits under 1 standard error away from the baseline, well inside the normal bounce of noise. The canary simply cannot tell that drift apart from an ordinary fluctuation. At 10,000 sessions per arm, the same drift sits over 4 standard errors away, comfortably outside normal noise. More sessions do not change the size of the drift. They shrink the noise around it, which is what makes the drift detectable.

This widget runs a different comparison, a two-sample test measured in standard deviations rather than error-rate percentages, but the force behind it is the same one just computed. Toggle to the small effect and watch how many subjects per group it takes to reach 80% power: that climbing requirement, as the thing you are trying to detect gets smaller, is exactly the shortage of volume the canary runs into.

::widget power-curve {}

A small sample can only resolve a large, obvious difference. The canary's 500 sessions a side are sized for exactly that: catching a break so bad it could not be missed, nothing subtler.

=== step === quiz
## Quick check: what the canary stage can tell you

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The redesign is probably lifting conversion, since the canary found nothing wrong. ::no
- Only that nothing is catastrophically broken. At 500 sessions a side, even a full drift to the 1 percent ceiling would sit under 1 standard error from the baseline, far too small to tell apart from ordinary noise. ::ok Correct. Five hundred sessions a side can only catch a break large enough to clear far past 1 standard error. That is exactly why the schedule holds a much bigger stage in reserve before it checks the guardrail properly.
- The guardrail error rate has already cleared its statistical check for this rollout. ::no
- Nothing at all. A stage this small cannot even catch an obvious operational break. ::no The sample size a stage carries sets what it can actually tell you. At 500 sessions a side the canary can still catch a break large and obvious enough, a crash or a broken payment flow, but it cannot tell a modest move in the guardrail apart from ordinary noise. That takes thousands more sessions, which is exactly what the next stage buys.

=== step === concept
## The early ramp stage: the guardrail's first real statistical read

The early ramp runs for 2 days at 10% exposure, 5,000 sessions a day split evenly, so 5,000 sessions land on the new page's arm each day and 10,000 by the time the stage ends. At 10,000 sessions per arm, a drift to the 1% ceiling sits over 4 standard errors from the 0.5% baseline, comfortably outside the normal bounce of noise. At this size, a proper one-proportion test, checking the new page's own observed error count against the fixed 1% ceiling, finally has real power to tell a true breach apart from noise.

Here is that test run on the early ramp's own simulated error count.

```r
# The early ramp's simulated error count, tested against the 1 percent ceiling
set.seed(519)
early_x <- rbinom(1, 10000, 0.005)
early_x
#> [1] 50
binom.test(early_x, 10000, p = 0.01, alternative = "less")
#> 
#> 	Exact binomial test
#> 
#> data:  early_x and 10000
#> number of successes = 50, number of trials = 10000, p-value = 2.112e-08
#> alternative hypothesis: true probability of success is less than 0.01
#> 95 percent confidence interval:
#>  0.0000000 0.0063245
#> sample estimates:
#> probability of success 
#>                  0.005 
```

Fifty errors out of 10,000 sessions, a rate of 0.5%, exactly the baseline. The test's p-value is tiny, 2.112e-08, which is strong evidence that the true error rate sits below the 1% ceiling rather than sitting right at it. That is what "real power" means here: at this sample size, the test can confidently tell a safe rate apart from a ceiling-level one, something the canary never could.

Even with both stages combined, 500 sessions from the canary plus 10,000 from the early ramp, the new page's arm has logged only 10,500 sessions since the ramp began. The conversion lift Riverside Mart actually cares about, one point from 30% to 31%, needs far more than that before it can be trusted. Sizing that number properly is exactly what the next stage is for.

=== step === concept
## The main ramp stage: where the conversion lift finally gets measured

The main ramp runs at 50% exposure, 25,000 sessions a day on each arm, for a minimum of 3 days. Before anything else, Riverside Mart needs to know how many sessions per arm a one-point conversion lift, 30% to 31%, actually needs before the test can trust it.

```r
# Sample size needed per arm to trust a one-point conversion lift, 30% to 31%
design <- power.prop.test(p1 = 0.30, p2 = 0.31, power = 0.80)
design
#> 
#>      Two-sample comparison of proportions power calculation 
#> 
#>               n = 33274.15
#>              p1 = 0.3
#>              p2 = 0.31
#>       sig.level = 0.05
#>           power = 0.8
#>     alternative = two.sided
#> 
#> NOTE: n is number in *each* group
#> 
ceiling(design$n)
#> [1] 33275
```

At the usual 5% significance level and 80% power, catching a lift that small takes about 33,300 sessions in each arm. The canary and early ramp together only reached 10,500 per arm, nowhere close. So how long does the main ramp take to make up the gap?

```r
# Running total of per-arm sessions by day, against the 33,275 target
day <- 1:6
stage <- c("Canary", "Early ramp", "Early ramp", "Main ramp", "Main ramp", "Main ramp")
per_arm_today <- c(500, 5000, 5000, 25000, 25000, 25000)
cumulative_per_arm <- cumsum(per_arm_today)
data.frame(day, stage, per_arm_today, cumulative_per_arm)
#>   day      stage per_arm_today cumulative_per_arm
#> 1   1     Canary           500                500
#> 2   2 Early ramp          5000               5500
#> 3   3 Early ramp          5000              10500
#> 4   4  Main ramp         25000              35500
#> 5   5  Main ramp         25000              60500
#> 6   6  Main ramp         25000              85500
```

By day 4, the main ramp's very first day, the cumulative count per arm already passes 33,275. So the volume the conversion lift needs arrives within about a day of the main ramp starting. Yet Riverside Mart holds the stage for a minimum of 3 days anyway, regardless of how quickly that number is reached. A problem that only shows up on a particular day of the week, or one that takes a day or two to build up, like a slow memory leak or a payment processor that only misbehaves during a specific traffic pattern, still needs a chance to appear before the redesign ships to everyone. Hitting a sample size target early is not the same thing as having given a problem enough time to surface.

=== step === concept
## Checking the same guardrail four times: why repeated looks need a stricter bar

Riverside Mart checks its guardrail at the end of every stage: after the canary, after the early ramp, after the main ramp, and once more at full rollout before the comparison ends. That is four separate checks on the same guardrail metric over the course of one rollout. Each one, taken alone, uses the usual 5% false-alarm rate. But running four of them back to back is not the same as running one.

Here is why. Suppose the guardrail is truly fine at every single stage, nothing has actually broken. Each check still has a 5% chance of flagging a false alarm purely by chance, since that is what a 5% significance level means. Simulate many rollouts under that true null and count how often at least one of the four checks falsely flags.

```r
# Simulate 4 independent guardrail checks under a true null, many times over
set.seed(707)
reps <- 100000
z <- matrix(rnorm(reps * 4), nrow = reps, ncol = 4)
flagged_any <- rowSums(abs(z) > 1.96) > 0
round(mean(flagged_any), 4)
#> [1] 0.1878
round(1 - 0.95^4, 4)
#> [1] 0.1855
```

Out of 100,000 simulated rollouts where the guardrail never actually broke, 18.78% still saw at least one of the four checks flag a false alarm. That matches the closed-form answer almost exactly: 1 minus 0.95 raised to the 4th power is 18.55%. Checking a 5% test four times does not keep the overall false-alarm rate at 5%. It pushes it close to 1 in 5.

That is exactly why the canary and early ramp act only on a large, obvious breach rather than the ordinary 5% bar. Spending the full 5% false-alarm rate at every one of the four checkpoints would let a false alarm through nearly a fifth of the time across the whole rollout. Saving the ordinary threshold for the stage with enough volume to trust it, the main ramp, keeps that inflation from stacking up at the stages that cannot support it anyway.

=== step === widget
## Reading the guardrail's trend as exposure climbs

Two stages have reported their error rate so far: the canary at 0.2% and the early ramp at 0.5%. Here they are plotted side by side.

::widget chart-plotter {"data":[{"x":"Canary","y":0.2},{"x":"Early ramp","y":0.5}],"x":"stage","y":"error_rate_pct","geoms":["bar","point"]}

Both bars sit well under the 1% ceiling, with the early ramp's reading landing right on the 0.5% baseline. This is the record a stricter early bar exists to protect. A guardrail checked four times over the course of one rollout needs every one of those readings to stay trustworthy, and so far, at a stage with real power behind its test, this one does.

=== step === widget
## The whole schedule, stage by stage

Four stages, four different jobs. Here is the full schedule in one table: how much exposure each stage carries, how many sessions a day that works out to, how long it runs, and what it is actually able to gate.

::widget styled-table {"cols":["stage","exposure","sessions per day","duration","what it gates"],"rows":[["Canary",0.01,1000,"1 day","an obvious operational break"],["Early ramp",0.10,10000,"2 days","the guardrail metric"],["Main ramp",0.50,50000,"at least 3 days","the conversion lift"],["Full rollout",1.00,100000,"ongoing","nothing, it ships"]],"formats":{"exposure":"pct","sessions per day":"comma"},"title":"The ramp schedule for Riverside Mart","note":"Each stage splits its sessions evenly between the new checkout page and the held back control."}

Switch it to the report table and read down the last column. Each stage gates something different, and each one only gates what its own volume can actually support: a catastrophic break at the canary, the guardrail at the early ramp, the conversion lift itself at the main ramp. By full rollout there is nothing left to gate. The comparison is over, and the new page simply ships.

=== step === quiz
## Quick check: the ramp schedule and its trade-off

Suppose Riverside Mart skipped straight from the canary to 100% exposure, instead of running the early ramp and main ramp in between. What would that change?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- It would only make the rollout riskier. There is no corresponding benefit to doing it this way. ::no
- It would only make the rollout safer, since the redesign already passed its canary check. ::no
- It would reach a decision faster, but it would expose all 100,000 daily sessions to any remaining problem before the guardrail or the conversion lift has enough volume to be checked properly. The ramp trades decision speed against the size of that risk window. ::ok Exactly. Every stage in the schedule buys statistical readiness, first the guardrail, then the conversion lift, at the cost of time. Skipping stages buys the time back by enlarging the window a real problem can do damage in.
- It would change nothing about the statistics, since a one-proportion test does not care how many stages the traffic passed through on the way. ::no A ramp schedule is a trade, not a one way improvement. Fewer stages reach a decision sooner but let any remaining problem reach more of the 100,000 daily sessions before the guardrail or the conversion lift has the volume to catch it. More stages buy safety and statistical readiness at the cost of time.

=== step === tryit
## Your turn: test the main ramp stage's guardrail

The main ramp has been running for a day. So far it has logged 147 checkout errors out of 25,000 sessions in the arm running the new page. The block below still has the early ramp's old count and sample size sitting inside it. Edit it to the main ramp's own numbers, 147 and 25,000, then press Check to see whether this stage passes its guardrail.

```r
# Test the main ramp stage's guardrail: edit x and n below, then press Check
binom.test(x = 50, n = 10000, p = 0.01, alternative = "less")
```
::check {"regex": "binom\\.test[(][^)]*147[^)]*25000[^)]*[)]", "gate": true, "difficulty": "intermediate", "ok": "Correct. At x equal to 147 and n equal to 25000, binom.test against the 1 percent ceiling returns a p value far below 0.05. The stage passes its guardrail check cleanly.", "no": "Not yet. Edit x to 147 and n to 25000, which are the main ramp numbers so far, then run binom.test again."}
::solution
```r
# Test the main ramp stage's own numbers against the 1 percent ceiling
binom.test(x = 147, n = 25000, p = 0.01, alternative = "less")
#> 
#> 	Exact binomial test
#> 
#> data:  147 and 25000
#> number of successes = 147, number of trials = 25000, p-value = 9.363e-13
#> alternative hypothesis: true probability of success is less than 0.01
#> 95 percent confidence interval:
#>  0.000000000 0.006739597
#> sample estimates:
#> probability of success 
#>                0.00588 
```

A p-value of 9.363e-13 is overwhelming evidence that the true error rate sits below the 1% ceiling, not at it. The main ramp's own volume, large enough for this exact test to resolve the difference with no doubt left in it, is what lets this stage's guardrail check actually mean something.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments](https://experimentguide.com/) - Kohavi, Tang and Xu (2020), Cambridge University Press. Covers ramp-up schedules and guardrail metrics directly.
- [Online Controlled Experiments at Large Scale](https://doi.org/10.1145/2487575.2488217) - Kohavi, Deng, Frasca, Walker, Xu and Pohlmann (2013), KDD. Ramp-up guidelines and alerting on guardrail metrics at scale.
- [Seven Rules of Thumb for Web Site Experimenters](https://doi.org/10.1145/2623330.2623341) - Kohavi, Deng, Longbotham and Xu (2014), KDD. Includes a rule of thumb on ramping a new feature's exposure gradually.
- [Analytics Toolkit](https://www.analytics-toolkit.com/) - Practitioner material on sequential monitoring and the cost of repeated checks.

=== step === complete
## Recap: four stages, four jobs, and the cost of checking more than once

Riverside Mart's redesign moved through its checkout traffic in four stages, and each one was sized for a different job.

- The canary, 500 sessions a side for 1 day, is cheap and catches only a break so large it could not be missed.
- The early ramp, 10,500 sessions a side cumulative, is where the guardrail's one-proportion test first has real power, resolving the 0.5% baseline from the 1% ceiling by over 4 standard errors.
- The main ramp needs about 33,300 sessions a side to trust the one-point conversion lift the redesign is chasing, a number the stage reaches within about a day, though it is held for a minimum of 3 days regardless, giving a slow-building problem time to surface.
- Checking the same guardrail at all four stage boundaries is a repeated look, and left unchecked it pushes the true false-alarm rate from 5% up toward 18.55%. That is exactly why the early stages act only on a large, obvious breach rather than the ordinary bar.

Full rollout, on day 6, ends the comparison. There is no control left to compare against, and the guardrail becomes ordinary monitoring from there on.

Once a redesign reaches everyone, the next question most teams run into is how to test many changes like this one at the same time without their traffic colliding.
