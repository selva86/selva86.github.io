---
title: "Experiment Design and Power Lesson 11: Quiz"
catalog_blurb: "Eight questions on one case: every skill from this section, checked in order."
description: "Thistle A/B tests a one-tap reorder button. Review randomisation units, significance tests, power by simulation, sample size, ramping and experiment collisions."
keywords: "A/B testing, randomisation unit, significance test selection, Type I error, Type II error, statistical power, power analysis by simulation, minimum detectable effect, sample size, staged rollout, overlapping experiments, pre-registration, multiple comparisons problem, family-wise error rate"
post_type: "LESSON"
curriculum_id: "3.30.11"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "11"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Pre-Registration-and-the-Analysis-Plan.html"
---

=== step === cover
## Quiz

Today let's put every skill from section 3 to work on one single case.

Thistle is a grocery delivery app. It is A/B testing a one-tap reorder button against its existing three-step reorder flow, with 20,000 reorder attempts in each arm, 40,000 in total.

The primary metric is reorder completion rate, 32% at baseline in the control arm. A secondary metric, time to complete a reorder in seconds among those who finish, is continuous and right-skewed.

This quiz carries that one test through ten skills, one at a time.

- Seeing an A/B test's whole decision loop before any one part of it is examined closely.
- Matching the analysis to the unit that was actually randomised.
- Letting the metric itself dictate which significance test to use.
- Building Type I error, Type II error and power from simulation instead of asserting them.
- Simulating power for a real, skewed metric that a closed-form formula gets wrong.
- Fixing the minimum detectable effect as a product decision before any sample-size math.
- Converting that into a sample size, and the calendar reasons that can still override it.
- Ramping exposure in phases that each test something different.
- Keeping concurrent experiments from colliding with each other.
- Writing the analysis plan down before the data arrive.

Partway through, two steps are live R, where you run the completion-rate simulation and the skewed time-to-reorder simulation yourself.

One question also detours into Thistle's own delivery-fee pricing test, running at the same time on its own independent hashing salt, to see what a collision between two live experiments actually looks like.

=== step === quiz
## The order an A/B test's loop actually runs in

Thistle's one-tap button comes back with a 2-point rise in completion rate, 32% to 34%, and the result is significant. Only then does the team write its decision rule down: ship if completion rate rises and the result is significant.

That rule was written after the result was already in hand, which is exactly the problem. A decision rule set before the test starts commits the team to a verdict no matter which way the data land. A decision rule set after the result is already known can always be shaped to fit whatever happened, since the team can simply pick the rule that validates the outcome it already likes.

When did this decision rule actually need to be fixed, before Thistle randomises a single reorder attempt, or once the result is in?

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- Once the completion-rate numbers are in, so the rule reflects what the data actually showed. ::no
- Any time before the launch decision meeting, as long as it ends up written down somewhere. ::no
- Before Thistle randomises a single reorder attempt. A rule written after seeing the result cannot serve as that result's own test, since it was chosen because it already matched what happened. ::ok Right. The whole point of fixing the rule in advance is that it has to hold up no matter which way the result lands, not only the way the team was hoping for. Writing it after the fact removes exactly that protection.
- Only the sample size needs to be fixed in advance; the decision rule itself can follow once the lift is known. ::no Three of these four either wait for the numbers, wait for the decision meeting, or treat only the sample size as needing to be fixed ahead of time. None of that protects the test. A rule fixed only once a result already favours the variant can always be written to match that result, which is exactly what makes it worthless as a test of anything. Both the sample size and the decision rule have to be fixed before a single user is randomised.

=== step === quiz
## Matching the analysis to the randomisation unit

Thistle randomises by user_id: each user_id is assigned to the one-tap button or the three-step flow, and stays there for the whole test. But about 8% of Thistle's households share one tablet across two separate accounts, a parent's and a teenager's, say, both placed from the same device.

Both accounts are still randomised independently by user_id, so the two accounts on a shared tablet can land in different arms, or the same arm, purely by chance. Analysing every reorder attempt as if it came from its own independent user treats these two correlated accounts exactly like two unrelated strangers. That correlation is exactly what the standard two-proportion test's independence assumption rules out, and ignoring it makes the test's reported standard error smaller than the truth, which makes the result look more significant than it actually is.

What is the actual problem with analysing every reorder attempt as independent here?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- It is not a problem, since Thistle's randomisation itself was still done at the user_id level. ::no
- Reorder attempts from the same shared-tablet household correlate with each other, so treating every attempt as independent understates the standard error and makes the result look more significant than it really is. ::ok Right. The randomisation unit was user_id, but the analysis quietly assumed every attempt was its own independent trial, and the shared tablet is exactly where that assumption breaks.
- The fix is simply running the test on a bigger sample of reorder attempts. ::no
- Since only 8% of households share a tablet this way, the correlation is too small for the analysis to ever need adjusting for it. ::no Three of these four either dismiss the correlation because randomisation happened at the user_id level, reach for a bigger sample as the fix, or assume an 8% share is too small to matter. None of that is right. Randomising by user_id does not stop two accounts on the same shared tablet from behaving alike, and a bigger sample only repeats the same understated standard error on more data. What the analysis needs is to account for that clustering directly, not just collect more of it.

=== step === quiz
## Picking the test the metric itself dictates

Thistle's two metrics need two different tests, because the test has to match the metric's own shape, not habit.

Reorder completion rate is a proportion: each reorder attempt either completes or it does not. That calls for a two-proportion test, the same kind behind the last two questions.

Time to complete a reorder, the secondary metric, is continuous, right-skewed, and has a visibly different spread between the two arms: control's completion times bunched closer together, the one-tap flow's spread out much further because of occasional silent retries. With unequal variance between arms, Welch's t-test is the default, not Student's t-test, which assumes the two arms share one common variance. If a later segment's sample turns out too small or too skewed even for Welch's, a permutation test is the fallback, since it makes no assumption about the data's shape at all.

Which test fits the skewed, unequal-variance time-to-reorder metric?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Student's t-test, since it is still a comparison of two means. ::no
- Welch's t-test, since the two arms' completion times do not share one common variance, with a permutation test as the fallback if a segment's sample is too small or skewed even for that. ::ok Right. Welch's t-test does not assume equal variance between the two arms, which is exactly what this metric's unequal spread calls for. The permutation test stays in reserve for when even that assumption is in doubt.
- The same two-proportion test used for completion rate, since both metrics come from the same experiment. ::no
- A permutation test from the start, skipping Welch's altogether, since a permutation test makes no assumptions at all. ::no Three of these four either reach for Student's t-test out of habit, reuse the proportion test on a metric that is not a proportion, or treat the permutation test as the default rather than the fallback. None of that matches the metric. Student's t-test assumes one shared variance, which this metric does not have. The proportion test is for completion rate, not time to reorder. And Welch's is the right default here; the permutation test is only what you reach for if a segment's sample still will not cooperate with Welch's.

=== step === concept
## Simulating Type I error and power for the completion-rate metric in R

Type I error, Type II error and power all come from simulation here, not from asserting them, and this is where you run that simulation yourself, on Thistle's own completion-rate metric.

Type I error is the chance of calling a result significant when nothing really changed. Simulate it directly: put both arms at Thistle's true 32% baseline, run the two-proportion test thousands of times, and count how often it comes back significant purely by chance.

Power is the opposite question: with a real 2-point lift in place, 32% in control against 34% in the variant, how often does the same test actually catch it? Simulate that at three sample sizes per arm, 2,000, 8,700 and 20,000, to see power rise as the sample grows.

```r
# Simulate the completion-rate test's false-positive rate, then its power as the sample per arm grows
set.seed(42)

simulate_two_prop_test <- function(n_per_arm, p_control, p_variant, n_sims) {
  p_values <- numeric(n_sims)
  for (i in seq_len(n_sims)) {
    control_successes <- rbinom(1, n_per_arm, p_control)
    variant_successes <- rbinom(1, n_per_arm, p_variant)
    test_result <- prop.test(
      c(control_successes, variant_successes),
      c(n_per_arm, n_per_arm)
    )
    p_values[i] <- test_result$p.value
  }
  mean(p_values < 0.05)
}

false_positive_rate <- simulate_two_prop_test(
  n_per_arm = 2000, p_control = 0.32, p_variant = 0.32, n_sims = 2000
)

power_at_2000  <- simulate_two_prop_test(2000,  0.32, 0.34, 2000)
power_at_8700  <- simulate_two_prop_test(8700,  0.32, 0.34, 2000)
power_at_20000 <- simulate_two_prop_test(20000, 0.32, 0.34, 2000)

round(c(
  false_positive_rate = false_positive_rate,
  power_at_2000 = power_at_2000,
  power_at_8700 = power_at_8700,
  power_at_20000 = power_at_20000
), 4)
#> false_positive_rate       power_at_2000       power_at_8700      power_at_20000 
#>              0.0460              0.2605              0.7975              0.9900 
```

At n = 2,000 per arm with no real difference, the test comes back significant 4.6% of the time, close to the 5% false-alarm rate the 0.05 threshold is built to allow.

Now read the three power numbers. At 2,000 per arm, the test catches the real 2-point lift only 26% of the time, worse than a coin flip at noticing something that is actually there. At 8,700 per arm, power rises to about 80%. At 20,000 per arm, the test's full planned size, power reaches 99%. That is why Thistle plans for 20,000 reorder attempts per arm: anything close to 2,000 would miss the lift it is looking for most of the time.

=== step === concept
## Simulating power for a skewed metric in R

A closed-form power formula assumes the data it is testing are close to normally distributed. Time to complete a reorder is not: it is right-skewed, and the one-tap flow's completion times spread out far more than the three-step flow's, since the one-tap flow is fast when it works but occasionally needs a silent retry that stretches a few reorders out much longer.

Simulate this directly instead of trusting the formula. Draw completion times from each arm's real, skewed distribution, control averaging 48 seconds, the variant averaging 33 seconds, a genuine 15-second improvement, and run a real Welch test on each simulated pair of samples, 150 completions per arm, far fewer than the roughly 6,400 completions per arm the full 14-day test will collect, but enough to make a formula's blind spot visible. Then compare the share of simulated tests that come back significant against the power a formula assuming normal data would report for that same 150-per-arm sample size.

```r
# Simulate power for the skewed time-to-reorder metric, then compare it with a formula that assumes normal data
set.seed(7)

n_per_arm <- 150
n_sims <- 2000
sigma_control <- 0.3
sigma_variant <- 1.2
mu_control <- log(48) - sigma_control^2 / 2
mu_variant <- log(33) - sigma_variant^2 / 2

p_values <- numeric(n_sims)
for (i in seq_len(n_sims)) {
  control <- rlnorm(n_per_arm, mu_control, sigma_control)
  variant <- rlnorm(n_per_arm, mu_variant, sigma_variant)
  p_values[i] <- t.test(variant, control, var.equal = FALSE)$p.value
}
simulated_power <- mean(p_values < 0.05)

sd_control <- 48 * sqrt(exp(sigma_control^2) - 1)
sd_variant <- 33 * sqrt(exp(sigma_variant^2) - 1)
pooled_sd <- sqrt((sd_control^2 + sd_variant^2) / 2)

formula_power <- power.t.test(
  n = n_per_arm, delta = 15, sd = pooled_sd, sig.level = 0.05, type = "two.sample"
)$power

round(c(simulated_power = simulated_power, formula_power = formula_power), 4)
#> simulated_power   formula_power 
#>          0.8225          0.8510 
```

The formula, fed the same 15-second improvement and the same pooled standard deviation it computes internally, reports 85% power at 150 completions per arm. Run an actual Welch test on data drawn from the metric's real, skewed shape at that same sample size, and the simulation comes back at about 82% power instead, a real three-point gap the formula's normal-data assumption cannot see.

Three points will not sink a launch decision by itself. But the direction is what matters: a formula built on a normality assumption, read against a metric that is not normal, tends to overstate how much a given sample size can actually detect, not understate it. The fix is the one you just ran: simulate power from the metric's own real distribution, not from a formula's assumption about it.

=== step === quiz
## Fixing the minimum detectable effect before the sample-size math

Thistle's team set 2 percentage points, 32% to 34%, as the minimum detectable effect for the completion-rate metric, the smallest lift worth the one-tap button's engineering cost. That number was fixed before any sample-size formula ran, the same 2-point lift the last two simulations were built around.

Where did 2 points actually come from? Not from a pilot's observed standard deviation, and not from picking the smallest number the test could possibly detect. It came from weighing the lift against what building and maintaining the button actually costs: if the true lift turns out smaller than 2 points, it is not worth shipping, however real it is.

Where should the minimum detectable effect actually come from?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Weighing the lift against the cost of shipping it: the smallest lift that is still worth the engineering cost, fixed before the sample-size math runs. ::ok Right. The minimum detectable effect is a business decision about what is worth shipping, made before any sample-size formula runs, not a number read off the data.
- The standard deviation observed in a pilot test of the button. ::no
- As small as possible, so the test stays maximally sensitive to any lift at all. ::no
- Whatever lift the completion-rate metric's own year-over-year natural volatility already shows, since that sets a realistic floor. ::no Three of these four pull the number from a pilot's standard deviation, chase maximum sensitivity by setting it as small as possible, or borrow it from the metric's natural volatility. None of those are business decisions, and the minimum detectable effect has to be one. Set it too small chasing sensitivity and the sample size needed explodes past what is practical. The right number is the smallest lift worth the button's engineering cost, decided before the sample-size formula ever runs, which for Thistle came to 2 points.

=== step === quiz
## Why hitting the sample-size count on day 9 isn't permission to stop

The completion-rate simulation already showed that 8,700 reorder attempts per arm gets the test to about 80% power for that 2-point lift. At roughly 1,000 reorder attempts per arm per day, Thistle's raw count reaches 8,700 around day 9.

But Thistle still runs the test for a fixed 14 days regardless, the minimum needed to cover two full weekly cycles. Weekend reorder behaviour differs sharply from weekday behaviour; a test stopped on day 9 would have seen barely one full week, missing a second weekend's worth of the exact behaviour the completion-rate metric is supposed to capture.

What should Thistle do once the raw count reaches 8,700 on day 9?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Stop the test the moment the count is reached, since the sample-size math has already been satisfied. ::no
- Keep running only to collect a larger, more convincing effect size than the one already measured. ::no
- Keep running to day 14 regardless, since two full weekly cycles are needed to average out the gap between weekday and weekend reorder behaviour. ::ok Right. The sample-size count tells you how many reorder attempts the test needs to have a fair shot at the lift. It says nothing about whether those attempts have covered a representative slice of the week, which is a separate, calendar-driven requirement.
- Keep running past day 9 only because the sample-size formula itself must have been wrong. ::no Three of these four either stop the moment the count arrives, keep going only to chase a bigger effect size, or assume the extra days are fixing some error in the sample-size math. None of that is the real reason. The sample-size formula was not wrong, and the extra days are not about a bigger effect. They are there because weekday and weekend reorder behaviour genuinely differ, and a test that stops after only one full week has not actually seen a representative slice of Thistle's business yet.

=== step === quiz
## What a 1% ramp phase can and cannot tell you

Before the full 50/50 test, Thistle exposes the one-tap button to 1%, then 10%, then 50% of eligible users over successive days, each phase checked against guardrails like crash rate and checkout-error rate.

The 1% phase has nowhere near the roughly 8,700 reorder attempts per arm needed for 80% power on the completion-rate lift. At 1% exposure, there simply are not enough reorder attempts in that phase to detect a 2-point completion-rate lift at all.

What can Thistle's 1% ramp phase actually tell the team?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- An early read on whether the completion-rate lift is really there. ::no
- Whether the button is badly broken: a crash rate or checkout-error rate spike would show up even at 1% exposure, well before enough reorder attempts exist to say anything about the completion-rate lift. ::ok Right. A 1% phase trades statistical power for an early, cheap look at whether the button breaks something obvious. It is a safety check, not a shrunk version of the real test.
- Nothing useful at all, since 1% of users is too small a phase to learn anything from. ::no
- That the sample size will accumulate faster across the following days, speeding up the full test. ::no Three of these four either expect an early read on the completion-rate lift itself, write the whole phase off as useless, or treat it as a way to accumulate the full test's sample faster. None of that is what a 1% ramp is for. It exposes far too few reorder attempts to say anything about a 2-point lift, but it is more than enough to catch a badly broken button through its guardrails, crash rate and checkout-error rate, before that exposure grows any further.

=== step === quiz
## Telling a real interaction apart from a layer collision

While the reorder-button test runs, Thistle's pricing team is also testing a change to its delivery fee, on its own, completely independent hashing salt. Because the two tests use independent salts, the same user can land in the reorder-button test's variant and, independently, in either arm of the pricing test.

A collision is what independent salts are specifically built to prevent: one test's effect bleeding into the other's measurement because the same users keep ending up paired the same way across both tests. The way to tell a genuine interaction apart from a collision is to split the reorder-button test's own result by the pricing test's two arms. If the one-tap button's lift comes out the same within each pricing arm, the two tests ran cleanly side by side. If that lift differs by pricing arm, for instance a much bigger lift among users who saw a lower delivery fee, that difference is the signature of the two tests interacting, or of a collision between them.

The reorder-button test's lift turns out the same whether a user was in the pricing test's control or its variant. What does that show?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The two tests ran cleanly side by side. A real collision or interaction would have shown up as the reorder-button lift differing between the two pricing arms, and it did not. ::ok Right. Independent hashing salts are built so that each test's treatment effect does not depend on which arm of the other test a user happened to land in. A steady lift across both pricing arms is exactly that independence holding up.
- This is automatically a collision, since the same users appeared in both tests at once. ::no
- Using the same hashing salt for both tests would have prevented this from needing to be checked at all. ::no
- A collision can only happen when the two tests share the same primary metric, and these two tests do not. ::no Three of these four either call any shared user across two tests a collision by default, claim a shared salt would have helped, or tie collisions to sharing a primary metric. None of that is right. A user can appear in several independent tests at once without any problem; what independent salts guard against is each test's own randomisation staying unrelated to the other's. Sharing a salt would remove that independence, not protect it. And a collision is about the two treatments interacting in the data, not about which metrics the two tests happen to track. The real signature, as this test showed, is whether one test's effect holds steady across the other test's arms.

=== step === quiz
## Six comparisons nobody pre-registered

Thistle's analysis plan fixes exactly one comparison: completion rate, control versus the one-tap variant, checked once after 14 days, at the usual alpha = 0.05.

After the result comes in, someone also checks completion rate split by platform, iOS, Android and web, and by new versus returning user. That is six comparisons in total, one planned and five more improvised afterward, each tested at alpha = 0.05, none of them named in the analysis plan.

Each individual comparison still carries only a 5% chance of coming back significant purely by chance, if nothing about it actually changed. But run six of them, and the chance that at least one flags by chance alone is 1 minus the chance all six stay quiet, 1 minus 0.95 raised to the 6th power, which comes to about 26.5%.

What is the actual chance at least one of these six comparisons flags significant purely by chance, assuming none of them reflects a real difference?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- 5%, the plan's own single-comparison rate. ::no
- 30%, six times the 5% rate of any one comparison on its own. ::no
- About 26.5%, from 1 minus 0.95 raised to the 6th power: the chance all six stay quiet is about 73.5%, so the chance at least one flags is the rest. ::ok Right. The 5% rate only ever applied to the one comparison the plan actually named. Run six, and the chance at least one flags by pure luck climbs well past that, to about 26.5%.
- About 26.5%, but only because the six comparisons were checked one after another rather than all at once. ::no Three of these four either stop at the single-comparison rate, simply multiply 5% by six, or get the right number for the wrong reason, crediting the order the comparisons were checked in. None of that is how this works. Checking six comparisons in sequence or all at once changes nothing about the chance that at least one flags by pure luck; what matters is only how many independent comparisons were run. With six run at alpha = 0.05 each, the chance all six stay quiet is 0.95 to the 6th power, about 73.5%, leaving about 26.5% that at least one flags, well above the 5% the plan's single comparison was actually built around.

=== step === complete
## Section complete

This quiz carried ten skills through one running case, Thistle's one-tap reorder-button test and its own detour into Thistle's concurrent delivery-fee pricing test. You placed the decision rule before the test's own start, matched the analysis to the user_id randomisation unit instead of treating every shared-tablet attempt as independent, and picked Welch's test for a metric the proportion test does not fit. You simulated the completion-rate test's false-positive rate and its power as the sample grew, then simulated power again for a real skewed metric and watched a formula built on normal data overstate it. You fixed a minimum detectable effect as a business decision, defended a 14-day run against a sample-size count that arrived early, read a 1% ramp phase for what it can and cannot show, told a real interaction apart from a layer collision, and computed how far six unplanned comparisons pushed one test's real false-positive rate above its planned 5%.

Section 4 picks up from here, on whether a finished test's result can actually be trusted.
