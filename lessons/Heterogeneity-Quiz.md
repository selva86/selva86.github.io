---
title: "Heterogeneous Treatment Effects Lesson 7: Quiz"
catalog_blurb: "Six heterogeneity ideas checked on one win-back push, across two cohorts and a bandit."
description: "Meridian's win-back discount push, run across two subscriber cohorts and a three-arm bandit, carries six heterogeneity ideas from this section into one quiz."
keywords: "ATE, CATE, average treatment effect, conditional average treatment effect, subgroup analysis, pre-specification, multiple comparisons, uplift modeling, honest estimation, causal forests, multi-armed bandits, regret minimization, contextual bandits, Thompson sampling, A/B testing"
post_type: "LESSON"
curriculum_id: "3.70.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "7"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Thompson-Sampling-and-Contextual-Bandits.html"
---

=== step === cover
## Quiz

Today let's put six heterogeneity ideas from this section to work on one running case.

Meridian is a meal-kit subscription service. It is testing a win-back push, 20% off the next box, against a plain renewal reminder, sent to subscribers flagged at renewal risk. The push runs through two separate 4,000-subscriber cohorts, one split by tenure and one split by predicted renewal propensity. It also runs through one behavioural subgroup, subscribers who paused delivery at least once, checked on its own discovery sample and a separate honest sample.

The quiz closes with three discount sizes, 10%, 20% and 30% off, run as a bandit instead of a fixed split.

This quiz carries all of that through nine questions, one idea at a time:

- The average treatment effect and the conditional treatment effect, and how a flat number can hide two real effects of opposite sign.
- Pre-specification against a search, and why a subgroup found by scanning many attributes deserves far less trust than one chosen in advance.
- Uplift modelling, and why ranking subscribers by predicted uplift differs from ranking them by predicted renewal.
- Honest estimation, and why a subgroup's own apparent effect should be distrusted until it is re-measured on fresh data.
- The regret and the inference cost that a fixed, equal split pays against an adaptive one.
- The contextual bandit, and the extra reach it gets from knowing who it is deciding for.

Two steps along the way are live R, where you compute the chance a search turns up a false subgroup, and compare a subgroup's apparent and honest uplift yourself.

=== step === quiz
## Average and conditional treatment effects: reading Meridian's flat 2-point gain

Meridian tests its win-back push, 20% off the next box, against a plain renewal reminder, on 4,000 subscribers flagged at renewal risk, 2,000 per arm. Overall, the push renews 42% of its arm (840 of 2,000) against the reminder's 40% (800 of 2,000), a flat average treatment effect of 2 percentage points.

Split the same 4,000 subscribers by tenure, 1,000 per arm in each segment, and the flat number comes apart. Among long-tenure subscribers, the push renews 54% against the reminder's 40%, a conditional treatment effect of 14 points. Among new subscribers, the push renews only 30% against the reminder's 40%, a conditional treatment effect of -10 points.

So the same 4,000-subscriber test holds two real effects pointing in opposite directions, a 14-point gain for long-tenure subscribers and a 10-point loss for new subscribers. The flat 2-point average sits on top of both and shows neither.

What does the flat 2-point average treatment effect actually tell Meridian about these two segments?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Nothing about either segment on its own. It only reports what is left once a 14-point gain for long-tenure subscribers and a 10-point loss for new subscribers combine, weighted by how many subscribers sit in each segment. ::ok Right. A flat average treatment effect can sit on top of two conditional effects of opposite sign without showing either one. Split by tenure and the 2-point average opens up into a 14-point gain and a 10-point loss.
- It already reflects both segments fairly, since it is computed from the same 4,000 subscribers both segments belong to. ::no
- It is 2 points because the push arm is larger than the reminder arm. ::no
- The 14-point and the -10-point conditional effects must really be noise, since they cancel out so neatly into the flat 2-point average. ::no Both arms hold exactly 2,000 subscribers each, so an uneven split is not the explanation, and the two conditional effects are not noise either: each one is measured on 1,000 subscribers per arm, a sample large enough to trust on its own. What the flat 2-point average actually does is combine a real 14-point gain for long-tenure subscribers with a real 10-point loss for new subscribers, weighted by how many subscribers sit in each segment, and report only what is left over.

=== step === quiz
## Subgroup search versus pre-specification: scanning across twenty attributes

Meridian's flat 2-point average treatment effect came from the comparison planned before the test began. After seeing that flat number, an analyst goes looking for something more interesting. They scan 20 subscriber attributes that have no real bearing on how the discount works, things like signup device, state, and the day of the week a subscriber signed up, testing each one at the usual 0.05 significance level, looking for any single attribute that comes back significant.

Nobody decided in advance to check any one of these 20 attributes. Each one only gets tested because, after the fact, somebody thought to look.

Why does testing all 20 of these unrelated attributes, instead of checking just one decided on in advance, change how much the analyst should trust whatever attribute comes back significant?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Each of the 20 tests still carries its own 5% false-positive risk, but the chance that at least one of them crosses 0.05 by pure luck, with nothing real behind any attribute, climbs well past 5% once 20 independent tries are on the table. ::ok Right. A single pre-specified test carries the plain 5% risk a 0.05 threshold sets. Testing 20 unrelated attributes opens 20 separate chances for a false hit, and the next step works out exactly how often that happens.
- Testing more attributes only helps find the true effect faster, since more attempts means more chances to land on the real one. ::no
- A 0.05 significance level caps the overall risk of a false hit at 5%, no matter how many attributes get tested. ::no
- The search is fine as long as whichever attribute comes back significant makes a plausible story about why the discount would work differently for it. ::no None of these 20 attributes has any real bearing on how the discount works, by construction, so there is no true effect for more attempts to find faster, and a plausible-sounding story after the fact does not change that. The 0.05 threshold caps the risk of a single pre-specified test at 5%, but it says nothing about a family of 20 tests run together: the next step computes exactly how much higher that family's risk climbs.

=== step === concept
## Computing the chance a search turns up a false subgroup in R

Here is exactly how much higher that risk climbs. Each of the 20 attributes carries its own 5% chance of crossing the 0.05 line purely by chance, since none of them has any real bearing on renewal. The chance that none of the 20 crosses the line is 0.95 multiplied by itself 20 times, written 0.95 to the power of 20. Subtract that from 1, and you get the chance that at least one of the 20 crosses the line by luck alone.

```r
# Compute the chance that at least one of 20 unrelated attributes crosses 0.05 by chance alone
alpha <- 0.05
k <- 20

at_least_one_false_hit <- 1 - (1 - alpha)^k
round(at_least_one_false_hit, 2)
#> [1] 0.64
```

Scanning 20 attributes that have no real bearing on renewal still turns up at least one falsely significant one about 64% of the time, roughly thirteen times more often than the 5% risk a single pre-specified test carries.

=== step === quiz
## One pre-specified test against a twenty-attribute search

Scanning 20 unrelated attributes turns up at least one falsely significant split about 64% of the time, purely by luck. Testing exactly one attribute, decided in advance, such as tenure, is a different story. That single test carries only the plain 5% risk a 0.05 threshold sets, because there is no second, third or twentieth attempt for luck to get lucky on.

How does the false-positive risk of that one pre-specified test compare with the risk of accepting any hit that turns up from the 20-attribute search?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The pre-specified test carries the plain 5% risk a 0.05 threshold sets. The 20-attribute search carries roughly 64% odds that at least one attribute crosses the line by chance alone, since any one of the 20 tries can produce the false hit. ::ok Right. The 0.05 threshold always means a 5% risk for one test decided in advance. It does not mean a 5% risk for the best of 20 tries, which is why the search's real risk comes out so much higher.
- The two risks are the same, since both the pre-specified test and the search use the same 0.05 threshold. ::no
- The pre-specified test actually carries the higher risk, because it was chosen with a specific hypothesis already in mind. ::no
- The 64% figure applies to the pre-specified test too, once you compare it against the same 20 attributes. ::no Using the same 0.05 threshold does not make the two risks equal, and testing a hypothesis chosen in advance lowers risk rather than raising it; the risk comes from how many independent attempts are on the table, not from how the hypothesis was chosen. One pre-specified test, decided before looking at the data, carries the plain 5% risk a 0.05 threshold sets. The 20-attribute search carries about 64% odds that at least one attribute crosses the line by chance alone, and that 64% figure only applies to a family of 20 tries, never to a single test decided on its own.

=== step === quiz
## Uplift modelling: ranking Meridian's subscribers by predicted uplift, not predicted renewal

A second 4,000-subscriber cohort gets the same win-back push, but this time Meridian ranks subscribers by their predicted probability of renewing anyway, with no discount at all, and splits them into quartiles by that prediction.

The top quartile, the subscribers most likely to renew without any discount, renews 88% without the discount and 89% with it, a 1-point uplift. The bottom quartile, the subscribers least likely to renew without any discount, renews 5% without the discount and 6% with it, also a 1-point uplift. The two middle quartiles renew 25% without the discount and 52% with it, a 27-point uplift.

Ranking subscribers by predicted renewal probability alone would put the top quartile first, the subscribers who already looked most likely to renew. But their uplift, the actual gain the discount buys, is only 1 point. Almost all of the real gain sits in the middle two quartiles instead.

Why does ranking by predicted renewal probability point Meridian at the wrong subscribers to target with the discount?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Predicted renewal probability measures how likely a subscriber was to renew regardless of the discount, not how much the discount itself changes that chance. The top quartile renews at 88% either way, so its 1-point uplift is nearly all subscribers the discount never needed to move. ::ok Right. A high predicted renewal probability describes subscribers who were already going to renew, not subscribers the discount actually moves. Uplift measures the second thing, and here the two rank subscribers very differently.
- The top quartile deserves the discount first anyway, since it has the highest renewal rate of the four. ::no
- Uplift and predicted renewal probability must rank subscribers the same way, since both come from the same win-back push. ::no
- The bottom quartile deserves the discount first, since it has the most room to improve. ::no A high renewal rate does not earn the top quartile the discount first, because almost none of that rate is something the discount produced: its uplift is only 1 point. Uplift and predicted renewal probability come from the same push, but they answer different questions, how much a subscriber already would have renewed against how much the discount actually changes that, and here they rank subscribers very differently. The bottom quartile has the lowest renewal rate of all four, not the most room for the discount to work: its uplift is also only 1 point. The real gain, 27 points, sits in the two middle quartiles, the ones neither the renewal-rate ranking nor a room-to-improve argument would have picked first.

=== step === quiz
## Honest estimation: why a subgroup's own search sample inflates its effect

Meridian's analysts search across many possible ways to split Meridian's subscriber data, looking for the one subgroup with the largest apparent uplift from the win-back push. They settle on subscribers who have paused delivery at least once. That subgroup's uplift is then read straight off the exact same data the search used to find it.

Why should that subgroup's own apparent uplift, measured this way, be distrusted?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The search tried many possible splits and kept whichever one happened to show the largest uplift on this particular data. Measuring that subgroup's effect on the very same data the search used to find it lets any luck that favoured the split inflate the number along with it. ::ok Right. A subgroup chosen because it looked best on one sample, then measured again on that same sample, has no way to separate a real effect from whatever luck helped it get chosen in the first place.
- The subgroup's effect is trustworthy once the search has settled on one clear winner. ::no
- The concern only matters for small subgroups, and the paused-subscriber subgroup is large enough to ignore it. ::no
- Re-measuring the subgroup on the same data it was found on is fine, as long as the search itself used a principled method. ::no Settling on one winning split does not remove the concern, since the search still picked that split because it looked best on this particular data, and a large subgroup is not exempt either: size tells you how precisely a number was measured, not whether the number was inflated by the search that found it. A principled search method chooses which split looks best; it does nothing to stop that same data from also reporting the split's size, which is exactly the setup that lets a lucky-looking split inflate its own apparent effect.

=== step === concept
## Comparing a discovered subgroup's apparent and honest uplift in R

Meridian has two separate samples for the paused-subscriber subgroup. The discovery sample is the 250-per-arm sample the search used to find the subgroup in the first place. The honest sample is a separate 250-per-arm sample that the search never looked at.

```r
# Compare the paused-subscriber subgroup's discovery-sample uplift against its honest-sample uplift
paused_subgroup <- data.frame(
  sample = c("Discovery (250 per arm)", "Discovery (250 per arm)", "Honest (250 per arm)", "Honest (250 per arm)"),
  arm = c("Treated", "Control", "Treated", "Control"),
  renewed = c(145, 90, 125, 105),
  total = c(250, 250, 250, 250)
)
paused_subgroup$rate <- round(100 * paused_subgroup$renewed / paused_subgroup$total, 0)
paused_subgroup
#>                    sample     arm renewed total rate
#> 1 Discovery (250 per arm) Treated     145   250   58
#> 2 Discovery (250 per arm) Control      90   250   36
#> 3    Honest (250 per arm) Treated     125   250   50
#> 4    Honest (250 per arm) Control     105   250   42

uplift <- data.frame(
  sample = c("Discovery", "Honest"),
  uplift_points = c(
    paused_subgroup$rate[1] - paused_subgroup$rate[2],
    paused_subgroup$rate[3] - paused_subgroup$rate[4]
  )
)
uplift
#>      sample uplift_points
#> 1 Discovery            22
#> 2    Honest             8
```

On the discovery sample, 145 of 250 treated subscribers renew, 58%, against 90 of 250 control subscribers, 36%, a 22-point uplift. On the honest sample, the same subgroup's treated rate drops to 125 of 250, 50%, against a control rate of 105 of 250, 42%, an 8-point uplift.

The same subgroup, the same win-back push, two very different numbers. The discovery sample is the one the search used to pick this subgroup out of many candidates. The honest sample never took part in that search, so its 8-point uplift is the number worth trusting.

=== step === quiz
## Spending the discount on the paused-subscriber subgroup

The paused-subscriber subgroup showed a 22-point uplift on its discovery sample, the data the search used to find it, but only an 8-point uplift on a separate honest sample the search never looked at.

Suppose Meridian decides whether the win-back discount pays for itself on this subgroup using the 22-point discovery-sample figure instead of the 8-point honest figure. What mistake does that decision make?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- It overstates the subgroup's real uplift by close to three times, 22 points against the honest 8 points, which means the campaign's real return on this subgroup looks far better than it actually is. ::ok Right. 22 points is close to three times the honest 8-point figure, so deciding on the 22-point number alone would overstate how well this subgroup actually responds to the discount.
- The 22-point and the 8-point figures should simply be averaged into one number. ::no
- The gap between the two figures means the honest sample must be the one with the error. ::no
- The discovery-sample figure is the safer one to use, since it is the one the search for the subgroup actually relied on. ::no Averaging the two figures has no basis: the two samples are not equally trustworthy, since the discovery sample's number was inflated by the very search that picked this subgroup out of many. The gap does not point to an error in the honest sample either; the honest sample is the one that never took part in the search, which is exactly what makes its 8-point figure the trustworthy one. And relying on the search's own sample is the mistake itself, not a safety net: a figure is not made safer by coming from the same data that picked the subgroup in the first place.

=== step === quiz
## Multi-armed bandits: the regret a fixed three-way split pays

Meridian also tests three discount sizes for the win-back push, 10%, 20% and 30% off. Their true renewal rates turn out to be 33%, 42% and 45%.

Running 3,000 decisions as a fixed, equal three-way split, 1,000 per arm, earns an expected 1,200 renewals, 330 from the 10% arm, 420 from the 20% arm and 450 from the 30% arm. Had every one of those 3,000 decisions gone to the best arm, 30% off at a 45% renewal rate, from the very first decision, Meridian would have earned 1,350 renewals instead.

What does the gap between those two numbers, 1,350 and 1,200, actually represent?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A regret of 150 renewals, the cost of spending 2,000 of the 3,000 decisions on the two weaker arms instead of already knowing the 30% arm was best. ::ok Right. Regret is exactly this gap: what the best arm would have earned across every decision, minus what the split actually earned by spreading decisions across all three arms.
- Nothing extra, since every arm still gets a fair, equal-sized test. ::no
- The cost of the worst arm alone, the 10% arm, rather than of the whole three-way split. ::no
- A fixed split's regret shrinks to zero once the test runs long enough. ::no An equal-sized test for every arm is exactly what produces this cost: spending 1,000 decisions each on two weaker arms is what leaves 150 renewals on the table. That 150-renewal gap is not the 10% arm's cost alone either; it comes from spreading decisions across all three arms, including the 420 renewals the 20% arm earned. And a fixed, equal split keeps sending a third of all decisions to the two weaker arms for as long as it runs, so this regret keeps growing with every additional decision rather than shrinking to zero.

=== step === quiz
## Multi-armed bandits: the inference cost of adaptive allocation

Instead of a fixed split, Meridian runs the three discount sizes as a bandit that shifts more of each new decision toward whichever arm looks best so far. By the end of the test, the 30% arm has received far more decisions than the 10% arm, because it kept looking better as the test went on.

Comparing the 30% arm against the 10% arm afterward, using the ordinary two-proportion confidence interval formula, understates how uncertain that comparison really is. Why?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The ordinary formula assumes each arm's sample size was fixed in advance and independent of the outcomes. Here, how many decisions each arm received depended on the very renewals being compared, which the formula never accounts for. ::ok Right. The bandit's allocation to each arm moved with the outcomes themselves, and a formula built for samples fixed before any outcome arrives has no way to account for that.
- The formula still works fine as long as the total number of decisions across all three arms is large enough. ::no
- The real problem is that the three arms are not mutually exclusive. ::no
- The formula only breaks down if the bandit specifically used Thompson sampling, rather than any adaptive rule. ::no A larger total does not fix this: the formula's assumption is about how each arm's sample size was decided, not about how big the total sample is, and a bigger adaptively collected total still breaks that assumption. The three discount arms are mutually exclusive, each decision goes to exactly one of them, so that is not the source of the problem either. And the breakdown has nothing to do with which adaptive rule is used: any rule that shifts allocation based on outcomes so far, Thompson sampling or otherwise, ties sample size to the outcomes being compared, which is exactly what the ordinary formula assumes never happens.

=== step === quiz
## Thompson sampling and context: why one best arm is not enough

The 20%-off push gains 14 points among long-tenure subscribers and loses 10 points among new subscribers. A context-blind bandit, Thompson sampling included, has no way to use that split. It can only settle on one single best arm for every subscriber, the same way a context-blind policy settles on one pooled belief no matter who it is deciding for.

What does a contextual bandit do differently, and why does it fit Meridian's tenure split better?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A contextual bandit uses each subscriber's tenure as context, learning a separate best arm for long-tenure subscribers and for new subscribers, instead of converging on one arm for everyone the way a context-blind bandit does. ::ok Right. Tenure is exactly the kind of information a contextual bandit can use: it lets the bandit learn that the 20%-off push is the better arm for long-tenure subscribers and a worse one for new subscribers, rather than averaging the two into one answer.
- Thompson sampling already handles this, since it tries every arm on every subscriber often enough to cover both segments. ::no
- A contextual bandit needs a separate experiment run per segment, rather than one combined bandit. ::no
- The tenure split stops mattering once a context-blind bandit has run long enough to settle on the single best overall arm. ::no Trying every arm often enough does not solve this, because a context-blind bandit still pools every subscriber's outcomes into the same posterior per arm, no matter how long it runs, so it never learns that long-tenure and new subscribers want different answers. A contextual bandit does not need a separate experiment per segment either: it runs as one bandit that conditions its choice on each subscriber's own context. And running longer only sharpens a context-blind bandit's one pooled answer; it never splits that answer by tenure, which is exactly the gap a contextual bandit closes.

=== step === complete
## Section complete

This quiz carried six heterogeneity ideas through Meridian's win-back discount push. The average treatment effect and the conditional treatment effect showed how a flat 2-point gain can hide a 14-point gain and a 10-point loss. Pre-specification against a search showed why one attribute decided in advance carries a 5% risk while scanning 20 unrelated attributes carries about 64%.

Uplift modelling showed why the top quartile's high renewal rate and its 1-point uplift are different questions with different answers. Honest estimation showed why the paused-subscriber subgroup's 22-point discovery-sample uplift shrinks to 8 points once measured honestly. And the multi-armed bandit closed it out: the 150-renewal regret a fixed split pays, the inference cost an adaptive one quietly charges, and the extra reach a contextual bandit gets from Meridian's own tenure split.

The next section turns to effects estimated without any randomised assignment at all.
