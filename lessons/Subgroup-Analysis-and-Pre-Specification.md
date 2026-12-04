---
title: "Heterogeneous Treatment Effects Lesson 2: Subgroup Analysis and Pre-Specification"
catalog_blurb: "Why a subgroup found by searching deserves less trust than one named first."
description: "A 20-state A/B test built with the same 15% conversion rate in every arm still turns up one state below p = 0.05, purely by chance, and correction restores it."
keywords: "subgroup analysis, pre-specification, multiple comparisons, multiplicity, false positive rate, family-wise error rate, Bonferroni correction, Holm correction, p-value, A/B testing"
post_type: "LESSON"
curriculum_id: "3.70.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "2"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Uplift-Modelling.html"
course_prev: "Average-and-Conditional-Treatment-Effects.html"
---

=== step === cover
## Subgroup Analysis and Pre-Specification

Today let's understand the difference between a comparison you plan before you see any data and one you only think to run after looking at it, and why the same p-value can mean two very different things depending on which one produced it.

A product team runs an A/B test on a new feature. 8,000 users take part, 4,000 in the control group and 4,000 in the treatment group. The one comparison the team planned before the test began, control against treatment pooled across all 8,000 users, is shown below.

::widget chart-plotter {"data":[{"x":"Control","y":15.28},{"x":"Treatment","y":15.72}],"geoms":["bar"],"x":"Arm","y":"Conversion rate (%)"}

Control converts at 15.28% and treatment converts at 15.72%, a gap of 0.44 percentage points. That is about as flat a result as an A/B test can hand back, and the two bars above sit almost on top of each other.

=== step === concept
## A pre-specified comparison, and a search

The pooled result above is an example of pre-specification: deciding what you will test, and how, before you ever look at the outcome. The team decided, before the test started, to compare control against treatment across everyone, and that decision did not change once the data came in.

A search is the opposite habit. It means trying many possible ways of splitting the same data once the outcome is already known, and keeping whichever split looks interesting. Nobody decided in advance to check any one particular split. A split only gets checked because, after the fact, somebody thought to look.

The code below builds the data behind the chart you just saw: 20 states, 200 control users and 200 treatment users in each one, every single arm of every single state given the same 15% chance of converting. Nothing really differs between the states, by construction. It also sets `alpha`, the usual 0.05 threshold a p-value gets compared against, so it is ready to reuse later on this page.

```r
# Simulate 20 states, 200 control + 200 treatment users each, with the
# same 15% conversion probability in every arm, and set the usual
# significance threshold
set.seed(8)
alpha <- 0.05
n_states <- 20
n_per_arm <- 200

ctrl_mat <- matrix(0, n_states, n_per_arm)   # one row per state, control arm
trt_mat <- matrix(0, n_states, n_per_arm)    # one row per state, treatment arm
for (state in 1:n_states) {
  ctrl_mat[state, ] <- rbinom(n_per_arm, 1, 0.15)
  trt_mat[state, ] <- rbinom(n_per_arm, 1, 0.15)
}

# Pool every state's users into one control vector and one treatment vector
overall_ctrl <- as.vector(ctrl_mat)
overall_trt <- as.vector(trt_mat)

pooled_test <- prop.test(c(sum(overall_ctrl), sum(overall_trt)),
                          c(length(overall_ctrl), length(overall_trt)))

round(c(ctrl_pct = 100 * mean(overall_ctrl), trt_pct = 100 * mean(overall_trt)), 2)
#> ctrl_pct  trt_pct 
#>    15.28    15.72 
round(pooled_test$p.value, 4)
#> [1] 0.5995
```

That matches the chart exactly: 15.28% against 15.72%, and a p-value of 0.5995. At the usual 0.05 threshold, this is nowhere close to significant. The one comparison the team planned, run on the data it was meant to be run on, found nothing.

=== step === concept
## The search: breaking the same test down by state

Suppose, instead, the team had not stopped at the pooled result. Suppose somebody broke the same 8,000 users down by state and ran the same comparison 20 times, once per state, just to see if any one of them looked different.

```r
# Break the same pooled comparison down by state, one prop.test per state
state_results <- data.frame(
  state = 1:n_states,
  ctrl_n = n_per_arm,
  trt_n = n_per_arm,
  ctrl_pct = round(100 * rowMeans(ctrl_mat), 1),
  trt_pct = round(100 * rowMeans(trt_mat), 1)
)
state_results$diff_pp <- state_results$ctrl_pct - state_results$trt_pct
state_results$p <- round(sapply(1:n_states, function(s) {
  prop.test(c(sum(ctrl_mat[s, ]), sum(trt_mat[s, ])), c(n_per_arm, n_per_arm))$p.value
}), 4)
state_results
#>    state ctrl_n trt_n ctrl_pct trt_pct diff_pp      p
#> 1      1    200   200     17.0    15.0     2.0 0.6824
#> 2      2    200   200     12.5    17.5    -5.0 0.2076
#> 3      3    200   200     13.0    15.0    -2.0 0.6655
#> 4      4    200   200     18.0    15.0     3.0 0.5006
#> 5      5    200   200     10.5    17.0    -6.5 0.0815
#> 6      6    200   200     18.5    11.0     7.5 0.0484
#> 7      7    200   200     18.0    20.0    -2.0 0.7022
#> 8      8    200   200     14.0    16.5    -2.5 0.5780
#> 9      9    200   200     14.0    16.0    -2.0 0.6744
#> 10    10    200   200     12.0    17.0    -5.0 0.2012
#> 11    11    200   200     18.5    17.0     1.5 0.7935
#> 12    12    200   200     16.0    12.5     3.5 0.3908
#> 13    13    200   200     16.5    16.0     0.5 1.0000
#> 14    14    200   200     17.0    14.0     3.0 0.4897
#> 15    15    200   200     12.5    16.0    -3.5 0.3908
#> 16    16    200   200     17.5    15.5     2.0 0.6861
#> 17    17    200   200     12.0    12.5    -0.5 1.0000
#> 18    18    200   200     17.0    18.5    -1.5 0.7935
#> 19    19    200   200     14.0    16.0    -2.0 0.6744
#> 20    20    200   200     17.0    16.5     0.5 1.0000
```

Look down the `p` column. Nineteen of the 20 states land above 0.05. State 5 comes closest among them, at 0.0815, but it still does not cross the line. State 6 does: control converts at 18.5% there, 37 of its 200 users, treatment at 11.0%, 22 of its 200, a 7.5-point gap, and p = 0.0484, just under 0.05.

That is the search. Nobody decided in advance to check state 6. It only turned up because the team tried all 20 states and looked for whichever one happened to fall below the line.

=== step === concept
## Why State 6 is not special
::prose-only restates the running example's own numbers; no new computation, the realization is what matters here

Here is the uncomfortable part. Every one of those 20 states, state 6 included, was built with exactly the same 15% conversion probability in both arms. The loop that built `ctrl_mat` and `trt_mat` two steps back called `rbinom(n_per_arm, 1, 0.15)` for every single state, with no exceptions anywhere.

So what made state 6 cross the line when the other 19 did not? Nothing about state 6 itself. It comes down to which 200 users happened to be drawn into its control group and which 200 happened to be drawn into its treatment group. A different seed would have handed that 7.5-point gap to a different state, or to no state at all.

This is the ordinary risk every significance test carries. A test run on a true null does not always come back with p above 0.05. Sometimes, just by the luck of which users landed where, it comes back below it. State 6's result is not evidence about state 6. It is that ordinary risk, landing on one particular state instead of another.

=== step === widget
## The false-positive rate of one pre-specified test

So how often does that ordinary risk actually show up? Exactly as often as the threshold says it should. Pick 0.05 as your line, and a single test run on a true null crosses that line exactly 5% of the time, no more and no less.

The curve below is the sampling distribution a test statistic follows when nothing real is going on, the same situation every one of the 20 states was built under. Drag the slider and watch the shaded area, the p-value, shrink as the statistic moves further from zero.

::widget null-distribution {"tails": 2, "max": 4, "start": 1.97, "label": "how far the gap observed in state 6 sits from zero"}

The slider starts at 1.97, the test statistic for state 6 from two steps back. At that point the shaded area already reads close to 0.05. Drag it further right and the shaded area keeps shrinking, because a result that far out is rarer still. Drag it back toward zero and the shaded area swells, because results that close to the middle of the curve are common even when nothing real is happening.

That one number, 5%, is the price everybody already agreed to pay for using 0.05 as a threshold. One pre-specified test on a true null crosses it 1 time in 20. The next two steps ask what happens once you run 20 of them.

=== step === widget
## Running that same 5% risk twenty times at once

A single test carries a 5% risk, the number the slider just showed you. Running the same test 20 times, once per state, the way the search behind state 6 did, does not leave that family of 20 tests carrying the same 5% risk.

Here is why. If each of the 20 tests has an independent 5% chance of crossing 0.05 on its own, the chance that none of them cross it is 0.95 multiplied by itself 20 times, 0.95^20. Subtract that from 1, and you get the chance that at least one of the 20 crosses 0.05 by luck alone, even though nothing real is happening anywhere.

```r
# The chance that at least one of k true-null tests crosses alpha by luck alone
k <- 20
1 - (1 - alpha)^k
#> [1] 0.6415141
```

That comes out to about 64%. Running 20 pre-specified-looking tests on data where nothing is real anywhere gives roughly a 64% chance that at least one of them crosses 0.05, which is exactly the odds the state search was up against.

The widget below runs its own simulation of that same idea: many studies, each one running `k` independent tests on a true null, with `k` set to the same 20 states and `alpha` set to the same 0.05 as the running example. Drag `k` and watch the share of studies with at least one false positive climb from 5% toward 64% as `k` approaches 20. Switch the correction to Bonferroni or Holm and watch that same share collapse back down to 5%, because both judge each test against a stricter threshold, `alpha` divided by `k`, instead of `alpha` itself.

::widget multiplicity-sim {"kMax": 20, "kStart": 1, "alpha": 0.05, "nStudies": 4000, "corrections": ["none", "bonferroni", "holm"], "seed": 8, "study": 6}

The study number is set to 6, so the one family of tests shown test by test in the bottom panel lines up by number with the state that got flagged above. Its p-values scatter the same way the real 20 states did: most sit far from the line, and one of them slips under it, with no correction switched on.

=== step === quiz
## Quick check: one test's risk against a family's risk

A team runs 10 independent tests on data with no real effect anywhere, the same kind of setup as the 20-state search above but with 10 subgroups instead of 20. What is the chance that at least one of the 10 tests comes back under 0.05, purely by chance?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- About 1 - 0.95^10 = 40%, the chance that at least one of the 10 crosses 0.05 by chance alone. ::ok Right. Each test still carries its own 5% risk, but the chance that at least one of 10 independent tests crosses the line climbs well past 5% once you put them together.
- 5%, the same risk as any single test. ::no
- 50%, since running twice as many tests as the earlier example should roughly double the risk. ::no The 5% figure is the risk for one test alone, not for a family of 10 run together, and 50% is a round number with no computation behind it. The real answer comes from 1 - (1 - alpha)^k: multiply (1 - 0.05) by itself 10 times, then subtract that product from 1.

=== step === concept
## The same number, two different amounts of trust
::prose-only draws the contrast from the running example and the widgets already on the page; no new computation

Picture a different version of the same story. Suppose the product team had picked state 6 in advance, maybe because it is the company's biggest market, and decided before the test even started that this was the one state worth checking on its own. Running that single pre-specified test and getting p = 0.0484 would carry the ordinary 5% false-positive risk from two steps ago. Nothing more.

That is not what happened. State 6 was found by trying all 20 states and keeping the one that crossed the line. That same 0.0484 is now one draw from a family of 20 tests that, together, had roughly 64% odds of producing at least one result under 0.05, whether or not anything real was going on anywhere.

The number on the page, 0.0484, is identical in both stories. What differs is what that number is evidence of. A pre-specified 0.0484 is a genuinely rare event under the null. A searched-for 0.0484 is closer to an ordinary outcome of trying hard enough, because trying 20 times makes an event like it likely to turn up somewhere even when nothing is real.

=== step === concept
## What to do when you really do need to check many subgroups
::prose-only two short procedural rules; the correction option is already shown live in the widget two steps back, and a plain data split has no feel-it parameter worth a widget

Sometimes checking several subgroups really is the right call, maybe the product has good reason to think state 6 behaves differently. There are two ways to run that search without inflating the false-positive rate the way the uncorrected widget did.

The first is to write down the full list of subgroups before the data ever arrives, and correct for all of them together with Bonferroni or Holm, the same two corrections the widget two steps back let you switch between. Either one judges each test against `alpha` divided by the number of subgroups on the list, instead of `alpha` alone, which is exactly what pulled the false-positive rate back down to 5% in that widget.

The second is to split the data in two before looking at either half. Search freely through every subgroup on one half, and once a subgroup looks interesting, test only that one subgroup on the other, untouched half. The search itself never gets to inflate the result, because the half that ran the test never saw which subgroup the search picked.

Both remove the same problem: a subgroup chosen after looking at the data that produced it, then tested again on that very data.

=== step === tryit
## Your turn: pricing a search, then correcting one

`alpha` still holds 0.05 from the setup block near the top of this page. Suppose a different team checks 8 subgroups instead of 20. Work out the family-wise risk that search carries uncorrected, then the threshold that restores it to the ordinary 5% once the same 8 subgroups are named in advance and corrected for.

```r
# alpha already holds 0.05 from the setup block earlier on this page.
# Set k to 8, the number of subgroups this team checks.
# Compute fwer as 1 - (1 - alpha)^k, the uncorrected family-wise risk, and print it.
# Compute corrected_alpha as alpha divided by k.
# Compute fwer_corrected as 1 - (1 - corrected_alpha)^k, and print it.
# Press Check when you have all four.
```
::check {"regex": "k\\s*<-\\s*8[\\s\\S]*fwer\\s*<-\\s*1\\s*-\\s*[(]1\\s*-\\s*alpha[)]\\s*\\^\\s*k[\\s\\S]*corrected_alpha\\s*<-\\s*alpha\\s*/\\s*k[\\s\\S]*fwer_corrected\\s*<-\\s*1\\s*-\\s*[(]1\\s*-\\s*corrected_alpha[)]\\s*\\^\\s*k", "gate": true, "difficulty": "intermediate", "ok": "Right: fwer comes out to about 0.3366, well above the 5% a single test carries. Naming the same 8 subgroups in advance and correcting for all of them with corrected_alpha pulls fwer_corrected back down to about 0.0489, almost exactly the ordinary 5% line.", "no": "Set k <- 8, then fwer <- 1 - (1 - alpha)^k and print it. Then corrected_alpha <- alpha / k, then fwer_corrected <- 1 - (1 - corrected_alpha)^k and print that too."}
::solution
```r
# Price an 8-subgroup search, uncorrected, then correct it back to alpha
k <- 8
fwer <- 1 - (1 - alpha)^k
round(fwer, 4)
#> [1] 0.3366
corrected_alpha <- alpha / k
corrected_alpha
#> [1] 0.00625
fwer_corrected <- 1 - (1 - corrected_alpha)^k
round(fwer_corrected, 4)
#> [1] 0.0489
```

Eight subgroups checked without correction carry roughly a 34% chance that at least one crosses 0.05 by pure luck. Naming the same 8 in advance and testing each against 0.00625 instead of 0.05 brings that risk back down to about 4.9%, close enough to the ordinary 5% line that the correction has done its job.

=== step === quiz
## Quiz: how much to trust a borderline p-value

A pre-specified test on one subgroup, named before the data arrived, returns p = 0.04. A separate search through 20 untested subgroups on the same null-effect data also turns up one subgroup at p = 0.04. How should the two results be read?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The pre-specified result carries the ordinary 5% false-positive risk, while the one found by searching is far less trustworthy, since trying 20 subgroups gives roughly 64% odds that at least one would cross 0.05 by chance alone. ::ok Right. The number 0.04 is identical in both cases, but one came from a single planned test and the other came from a family of 20 where a crossing like this one was close to a coin flip to find somewhere.
- Both mean exactly the same thing, since a p-value does not know how many subgroups were tried. ::no
- The one found by searching is more trustworthy, because it beat out 19 other subgroups to get there. ::no A p-value genuinely does not carry any memory of how it was produced, which is exactly the problem: it reads the same whether it came from one planned test or from the best of 20 tried after the fact. Beating out 19 other subgroups is not a mark of quality. It is closer to a guarantee that something would cross the line, since trying 20 tests on a true null gives roughly 64% odds that one of them does.

=== step === concept
## References

- [False-Positive Psychology: Undisclosed Flexibility in Data Collection and Analysis Allows Presenting Anything as Significant](https://doi.org/10.1177/0956797611417632) - Simmons, J.P., Nelson, L.D. & Simonsohn, U. (2011), Psychological Science, 22(11), 1359 to 1366. The researcher-degrees-of-freedom demonstration the state search in this lesson is modeled on.
- [The Statistical Crisis in Science](https://doi.org/10.1511/2014.111.460) - Gelman, A. & Loken, E. (2014), American Scientist, 102(6), 460. Why a search through many defensible analysis choices inflates the false-positive rate even without literally repeating a test.
- [Subgroup Analysis and Other (Mis)uses of Baseline Data in Clinical Trials](https://doi.org/10.1016/S0140-6736(00)02039-0) - Assmann, S.F., Pocock, S.J., Enos, L.E. & Kasten, L.E. (2000), The Lancet, 355(9209), 1064 to 1069. The clinical-trials case for naming a subgroup before the data arrives.
- [A Simple Sequentially Rejective Multiple Test Procedure](https://www.jstor.org/stable/4615733) - Holm, S. (1979), Scandinavian Journal of Statistics, 6(2), 65 to 70. The step-down correction the widget above computes exactly.
- [Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) - Benjamini, Y. & Hochberg, Y. (1995), Journal of the Royal Statistical Society, Series B, 57(1), 289 to 300. A foundational reference for correcting many simultaneous tests.

=== step === complete
## What you can do now with a subgroup result

The product team's test, pooled across all 8,000 users, came back flat: 15.28% against 15.72%, p = 0.5995. Breaking the same users down by state turned up state 6 at p = 0.0484, a result that looked like a finding until you remembered that every one of the 20 states was built from the exact same 15% conversion probability in both arms. Trying 20 tests on data where nothing is real gives roughly 64% odds that at least one of them crosses 0.05 by pure luck, and state 6 is that luck landing somewhere.

Carry one habit out of this lesson. Whenever a subgroup result crosses your desk, ask whether it was named before the data arrived or found by searching through it afterward. A pre-specified result at 0.0484 earns the ordinary 5% worth of trust. The same number, found by search, earns much less, unless the search itself was named in advance and corrected for, or tested again on data the search never got to see.
