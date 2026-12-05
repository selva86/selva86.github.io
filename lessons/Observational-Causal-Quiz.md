---
title: "Causal Inference Without Randomisation Lesson 12: Quiz"
catalog_blurb: "Ten causal-inference techniques, checked against one SaaS onboarding rollout."
description: "Carraway's Fast Start rollout, by choice, by country and by threshold, carries ten causal-inference techniques from this section into one quiz."
keywords: "potential outcomes, confounders, colliders, DAG, propensity score, inverse probability weighting, matching, difference-in-differences, two-way fixed effects, regression discontinuity, instrumental variables, synthetic control, doubly robust estimation, E-value"
post_type: "LESSON"
curriculum_id: "3.80.12"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "12"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Placebo-Tests-and-Unmeasured-Confounding.html"
---

=== step === cover
## Quiz

Today let's put ten causal-inference techniques from this section to work on one running case.

Carraway is a project-management SaaS. It built a guided-onboarding flow called Fast Start, and of 4,000 new accounts in one signup month, some turn it on themselves and some never do. Carraway also rolled Fast Start out to whole countries at different dates, auto-unlocks a second feature once an account's engagement score crosses a cutoff, and once nudged half its accounts by email to turn Fast Start on. None of that was ever randomised.

So every question in this quiz asks the same underlying thing: what can you actually say about Fast Start's effect, given data like this, and what can't you say yet. This quiz carries all ten techniques through that one case, one idea at a time:

- Potential outcomes, and why comparing adopters with non-adopters answers a different question from the one asked.
- Confounders you must control against colliders you must never condition on.
- A propensity score, checked for overlap, and the gap it leaves once you weight by it.
- Matching, and the accounts it quietly drops from the question being answered.
- Difference-in-differences, and a confound that rides in on the very same date as the treatment.
- Two-way fixed effects on a staggered rollout, and why pooling two markets can land outside both of their true effects.
- Regression discontinuity at a threshold, its bandwidth choice, and the manipulation check that guards it.
- An instrument's three conditions, and what a weak first stage does to the estimate.
- Synthetic control, and the one kind of error its pre-period fit cannot catch.
- Doubly robust estimation, and the E-value a confounder would need to clear to explain the result away.

Two steps near the end are live R, where you compute the propensity-weighted gap and the staggered fixed-effects estimate yourself.

=== step === quiz
## Potential outcomes: what the 21.9-point gap does not answer

Carraway's Fast Start is a guided-onboarding flow that walks a new account through its first setup choices. Of the 4,000 accounts that signed up in one month, 1,769 turned it on themselves and 2,231 never did. At 90 days, the accounts that turned it on retained at 69.1%, against 47.2% for the ones that did not, a 21.9-point gap.

That 21.9-point gap is tempting to read as Fast Start's effect. But look at what it would actually take to know that for certain. For any one account, Fast Start's true effect is the difference between two outcomes: whether that exact account retains if it adopts Fast Start, and whether that exact same account retains if it does not.

Both of those are called potential outcomes.

The trouble is that every account shows you only one of its two potential outcomes. An account that turned Fast Start on shows you its outcome under adoption, never under non-adoption, and an account that never turned it on shows you the reverse. The other half of each account's story, its counterfactual, never happens, so you never observe it directly.

This is called the fundamental problem of causal inference.

So the 21.9-point gap is not a difference between one account's two outcomes. It is a difference between two different groups of accounts, the ones that adopted and the ones that did not. Whether that gap equals Fast Start's actual effect depends entirely on whether those two groups would have retained alike had neither adopted, and nothing said so far establishes that.

What does the 21.9-point gap between Carraway's adopters and non-adopters actually tell you about Fast Start's effect?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- It is Fast Start's causal effect, read straight off the two groups' retention rates. ::no
- It is a comparison between two different groups of accounts, and only equals Fast Start's effect if those two groups would otherwise have retained alike. ::ok Right. The 21.9-point gap compares adopters with non-adopters, not an account's own outcome with and without Fast Start. It only tells you the causal effect if nothing else about the two groups explains the gap, and nothing here has ruled that out yet.
- It would become trustworthy once the two groups have exactly the same number of accounts. ::no
- Nothing at all, because potential outcomes can never be estimated from any dataset. ::no Matching the two groups' sizes does not touch the real question, which is whether they would have retained alike absent Fast Start, not how many accounts sit in each one. And potential outcomes are not hopeless either: later steps build an estimate from exactly this data. The real catch with the 21.9-point gap is narrower: it is a between-group comparison, and it only reads as Fast Start's effect once you have reason to believe the two groups are otherwise alike, which this step has not yet shown.

=== step === widget
## Confounders you must control, colliders you must not

Carraway's 1,769 adopters run a mean team size of 6.2. Its 2,231 non-adopters run a mean team size of 4.0. Larger teams are more likely to turn Fast Start on themselves, probably because someone on a bigger team is more likely to go looking for an onboarding shortcut.

But larger teams also retain better regardless of Fast Start, because a bigger team has more people invested in making the tool work. A variable like team size, one that pushes accounts toward adopting Fast Start and also pushes their retention up on its own, is called a confounder.

Leave it out of the comparison, and part of the 21.9-point gap is really team size's own doing, wrongly credited to Fast Start. A confounder has to be controlled for, or the estimate stays biased.

Carraway also tracks a power-user flag, set for any account with unusually heavy product use in its first week. Power users are more likely to have turned Fast Start on, since engaged accounts try more features. But the flag is also set by something else entirely: prior familiarity with similar project-management tools, which independently pushes retention up on its own.

That makes the power-user flag a collider: a variable caused by both Fast Start adoption and a separate cause of retention. Controlling for a collider does the opposite of what controlling for a confounder does. It opens a spurious path between Fast Start and that separate cause of retention, one that was closed before you conditioned on the flag.

The widget below edits a causal diagram directly. Its confounding scenario plays the same role as team size, a variable feeding both the treatment and the outcome, and its selection scenario plays the same role as the power-user flag, a variable caused by both the treatment and a separate cause of the outcome, where conditioning on it is what opens the spurious path.

::widget dag-editor {"scenarios": ["confounding", "selection"]}

Toggle between the two and edit the arrows. Switch off team size's own arrow into retention in the confounding scenario and the estimate stays biased in the opposite direction; switch on the collider's adjustment in the selection scenario and watch a path open that had no business being there.

Which of these two, left unhandled, actually fits Carraway's data: team size as the confounder, or the power-user flag as the collider?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Team size has to be controlled for, because it drives both who adopts Fast Start and who retains anyway. The power-user flag must not be controlled for, because it is caused by adoption and by a separate cause of retention, and conditioning on it opens a spurious path. ::ok Right. Team size is the confounder here, a common cause of adoption and retention that has to be adjusted for. The power-user flag is the collider, caused by adoption and by prior familiarity with similar tools, and adjusting for it would open a path that should stay closed.
- Team size is safe to leave uncontrolled, since it is just an attribute of the team rather than anything causal. ::no
- Controlling for the power-user flag can only help the estimate, never hurt it, since it is extra information about the account. ::no
- Both variables need to be controlled for, since any third variable connected to adoption should be adjusted for on principle. ::no Team size is not a harmless attribute to skip: it moves both who adopts and who retains, which is exactly what makes a confounder dangerous to leave out. And the power-user flag is not harmless to add either, since it is a collider, not a confounder, so adjusting for it opens a spurious path rather than closing one. The right rule is not "adjust for everything connected to adoption." It depends on the shape: a confounder gets adjusted for, a collider does not.

=== step === quiz
## The propensity score: checking overlap before trusting the weighted gap

The 21.9-point gap mixes together whatever Fast Start actually does with whatever team size and signup channel do on their own. The standard fix is to ask a narrower question first: given an account's team size and how it signed up, organic or sales-assisted, how likely was that account to adopt Fast Start at all?

That predicted probability is called a propensity score.

Fitting a logistic regression of adoption on team size and channel gives every account a propensity score between 0 and 1. Among Carraway's adopters, those scores run from 0.175 to 0.999. Among non-adopters, they run from 0.168 to 0.927.

Over most of that range, an adopter and a non-adopter can sit at nearly the same score, which is exactly the overlap a propensity-score comparison needs.

The next move is inverse probability weighting: give every account a weight equal to the inverse of its own propensity score if it adopted, or the inverse of one minus that score if it did not. An account with a low propensity score that adopted anyway gets a large weight, since it stands in for the many similar accounts, most with that same low score, who did not adopt at all. Weight every account this way, then compare the two groups again.

The 21.9-point naive gap falls to 18.4 points.

That drop, from 21.9 down to 18.4, is team size and channel's own contribution to the naive gap, now removed. The 18.4 points left over is a more trustworthy estimate of what Fast Start itself does, because the two groups being compared now look alike on the very things that were driving who adopted in the first place.

What does it mean that the IPW-weighted gap, 18.4 points, differs from the naive 21.9-point gap?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 18.4-point figure is unreliable precisely because it differs from the raw 21.9-point comparison. ::no
- Part of the naive 21.9-point gap was never Fast Start's own doing. It belonged to team size and channel, and weighting by the propensity score removes that part, leaving 18.4 points as the more trustworthy estimate. ::ok Right. The naive comparison mixes Fast Start's effect with whatever team size and channel contribute on their own. Weighting by the propensity score removes that contribution, which is exactly why the number moves.
- Once the propensity model is fit, overlap no longer matters for trusting the weighted estimate. ::no
- The two numbers should simply be averaged, since neither one is more correct than the other. ::no A number is not made suspect by differing from an estimate that never adjusted for team size and channel in the first place; the difference between 21.9 and 18.4 is exactly what adjusting for them should produce. Overlap does not stop mattering once the model is fit either: it is the condition that makes the weighted comparison meaningful at all, which is why the ranges were checked first. And averaging the two numbers has no basis, since the naive 21.9 is the biased figure and the IPW 18.4 is the adjusted one; one of them is answering the question better than the other, not splitting a difference.

=== step === quiz
## Matching: the accounts it quietly drops

Matching takes a more literal approach than weighting. Instead of reweighting every account, it pairs each adopter with the non-adopter whose propensity score sits closest to its own, then compares retention only within those matched pairs.

That works fine as long as every adopter has a plausible non-adopter nearby. But Carraway's highest non-adopter propensity score tops out at 0.927, while 58 of the 1,769 adopters score higher than that, as high as 0.999. Those 58 accounts have no non-adopter anywhere near them on propensity score.

Their mean team size is 15.9, ranging from 13.4 to 25.2. There is no twin to match them to, so matching drops them from the comparison entirely.

That is not a minor bookkeeping detail. The original question was Fast Start's effect across all 1,769 adopters, including Carraway's very largest teams. Once those 58 accounts are dropped, the matched estimate answers a narrower question: Fast Start's effect up to a mid-size team, not on the largest teams the original question was about.

The same account-level trade happens with inverse probability weighting too. But weighting keeps every account in the computation with an adjusted weight instead of removing any of them outright.

What actually changes once matching drops those 58 high-team-size adopters from the comparison?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The matched estimate now describes Fast Start's effect up to a mid-size team, not on the largest teams the original 1,769-adopter question included. ::ok Right. Dropping the 58 accounts with no comparable non-adopter does not just shrink the sample. It quietly narrows the question, from Fast Start's effect across every adopter to its effect among accounts with a plausible match.
- Nothing changes about what question is being answered, since the remaining 1,711 adopters are still a large sample. ::no
- Matching and inverse probability weighting always estimate the exact same quantity, since both start from the same propensity score. ::no
- The 58 dropped accounts bias the matched estimate upward, since large teams retain better than average. ::no A large remaining sample does not rescue the comparison, because the question itself shifted once the largest teams left it, which has nothing to do with how many accounts remain. Matching and weighting also do not estimate the same quantity by default: weighting keeps every account with an adjusted weight, while matching removes the ones with no twin, so the two methods can answer different versions of the question even when they start from the same propensity score. And the direction of any bias is not the issue here either, since the 58 accounts were not kept and mismeasured, they were dropped, which changes who the estimate describes rather than which way it leans.

=== step === widget
## A difference-in-differences case with a confound riding along

Fast Start's rollout was not only a matter of individual choice. Carraway also defaulted it on for whole countries, starting with Canada in month 3. The UK never got it.

For months 1 and 2, before Canada's switch, both countries ran 90-day retention at an identical pace: 60% in month 1, 61% in month 2. That identical pre-trend is exactly what a difference-in-differences comparison looks for.

The logic is: if Canada and the UK were moving in lockstep before the treatment, assume they would have kept moving in lockstep afterward had Canada never switched Fast Start on. Canada's actual month-3 retention is 74%, against 62% for the UK.

Canada rose 13 points from its own month 2; the UK rose only 1. The difference-in-differences estimate is (74 minus 61) minus (62 minus 61), which is 13 minus 1, 12 points. Here is the catch.

The same month Canada defaulted Fast Start on, it also launched a pricing change, for reasons that had nothing to do with onboarding. Fast Start's own effect that month is only 8 points. The other 4 points of the 12-point DiD estimate came from the pricing change, arriving at exactly the same time as the treatment and getting credited to it by mistake.

The widget below draws the same shape with its own built-in treated and control lines.

::widget did-parallel {}

Toggle to the difference-in-differences view and watch the dashed counterfactual line, the control group's own trend projected onto the treated group's starting point. The gap between the real treated line and that dashed line is the DiD estimate, the same 12-point gap Canada and the UK show. But the widget's shape does not distinguish a clean 12-point effect from a 12-point estimate carrying a 4-point confound; only knowing what else happened on the treatment date can tell the two apart.

Does Canada and the UK's identical pre-trend, 60% and 61% in months 1 and 2, rule out the pricing change as a source of the 12-point DiD estimate?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Yes. An identical pre-trend is proof the 12-point DiD estimate is clean. ::no
- No. An identical pre-trend only shows the two countries were moving alike before the treatment date. It says nothing about events, like the pricing change, that arrive on the treatment date itself. ::ok Right. Parallel trends is a claim about what would have happened without the treatment, built entirely from data before the treatment starts. It has no way to see a confound that shows up exactly when the treatment does.
- No, but only because the UK's own month-3 retention, 62%, is itself unreliable. ::no
- The 4-point gap between the 12-point estimate and Fast Start's real 8-point effect means the parallel-trends assumption has been violated. ::no The pre-trend test only ever looks backward, at months 1 and 2, so a perfect match there cannot rule out something that starts in month 3. The UK's 62% is not in question either; it is Canada's month-3 number that carries the extra effect, not the UK's. And the 4-point gap is not a parallel-trends violation: parallel trends is about the pre-period alone, and Canada and the UK matched there exactly. The 4 points come from a second event landing on the same date as the treatment, a different problem entirely from trends failing to run parallel.

=== step === quiz
## Staggered adoption: an estimate below both true effects

Carraway rolled Fast Start out to two more countries on different dates. Mexico got it from month 1, with its own effect growing from 8 points in month 1 to 13 points by month 6, averaging 10.5 points across the six months it was treated. Brazil got it later, from month 4, with a flat 8-point effect in each of its three treated months.

The standard way to estimate a treatment effect across several markets and time periods at once is a two-way fixed-effects regression: retention regressed on a country indicator, a month indicator, and a single treated indicator, all together. Run that regression on Mexico and Brazil's combined six months of data, and the treated coefficient comes back at 5 points.

Five is below Mexico's own 10.5 and below Brazil's own 8. A single regression coefficient pooling two real, positive effects has landed outside the range of both of them.

That happens because of how the regression's month fixed effects are built. With Mexico treated in every one of the six months, the regression has no untreated Mexico-in-month-6 observation to anchor that month's fixed effect, so it borrows from Brazil's later, more heavily treated months to fill the gap, and that borrowing drags the whole estimate down.

This is a known failure of two-way fixed effects under a staggered rollout, one where different units switch on at different times.

How can a two-way fixed-effects regression return a treated coefficient, 5, that sits below both Mexico's true 10.5-point effect and Brazil's true 8-point effect?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- It cannot. Pooling two markets with positive effects can never return something below either one. ::no
- The regression's month fixed effects have nothing untreated to anchor on for Mexico's later months, since Mexico is treated throughout, so they borrow information from Brazil's own later, more heavily treated months in a way that drags the pooled coefficient down. ::ok Right. The staggered timing is exactly what breaks the standard two-way fixed-effects estimator here: it implicitly uses already-treated observations from one market as part of the comparison for another, and that is what pulls the coefficient below both markets' own true effects.
- The shortfall comes from Brazil's smaller sample, three treated months against Mexico's six. ::no
- The two true effects, 10.5 and 8, must be wrong, since a correctly specified regression could not land outside their range. ::no Pooling two positive effects does not guarantee a result between them, which is the entire surprise of this estimator under a staggered rollout: it can land outside that range. Brazil's sample size is not the mechanism either, since the regression would still run into the same borrowing problem on a larger sample; the issue is staggered timing, not row count. And the two true effects are not in question: they were built directly into Mexico's and Brazil's own retention numbers, and that same 5-point coefficient is recoverable directly from that data.

=== step === quiz
## Regression discontinuity: the bandwidth and the pileup check

Carraway auto-unlocks a second feature for any account whose week-1 engagement score crosses 70. That threshold creates something close to a randomised comparison right around the cutoff: an account scoring 69 and one scoring 71 are nearly identical in every way except which side of 70 they landed on.

Accounts scoring 70 to 75 retain at 66%. Accounts just below, scoring 65 to 70, retain at 58%, an 8-point jump right at the cutoff.

But that 8-point figure depends on how wide a band you look at around the threshold. Narrow the window to 68 to 72, right against the cutoff, and the estimate drops to about 5. Widen it out to 60 to 80, further from the cutoff, and it rises to about 11.

The bandwidth choice is not a side detail; it changes the answer.

A regression discontinuity design also needs one more check before you trust any of it: whether accounts are piling up on one side of the cutoff, which would suggest account managers are nudging scores upward on purpose. A histogram of the engagement score shows 118 accounts in the 69-to-70 bin and 124 in the 70-to-71 bin. Those two counts are close enough on both sides that there is no sign of manipulation.

What do the bandwidth results and the bin counts, taken together, actually tell you about Carraway's 70-point cutoff?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 8-point jump is fixed regardless of bandwidth, so the narrower and wider estimates are just noise to ignore. ::no
- The estimate genuinely moves with the bandwidth, from about 5 points up close to about 11 points further out, so any single reported number needs its bandwidth stated alongside it. The close bin counts, 118 against 124, separately show no sign that scores were manipulated near the cutoff. ::ok Right. A regression discontinuity estimate is not one fixed number; it depends on how much data around the cutoff you include, which is why reporting a bandwidth alongside the estimate matters. The bin-count check is a separate question entirely, whether the running variable itself was gamed, and close counts on both sides answer that one.
- A roughly even bin count on both sides of 70 means the regression discontinuity design has failed. ::no
- The bandwidth only matters for how precise the estimate is, not for its actual size. ::no The estimate's own size is not fixed at all, which is exactly what the 5-versus-11 spread across bandwidths shows; treating it as fixed ignores that spread. A roughly even bin count is the opposite of a failure signal: it is what a design free of manipulation is supposed to look like, so close counts on both sides support the design rather than undermining it. And the bandwidth does change the estimate's size, not only its precision, which is the 5-to-11 range itself.

=== step === quiz
## An instrument's three conditions, and what a weak one does

Carraway once emailed half its eligible accounts a one-time nudge to turn Fast Start on. Among the accounts that got the email, 34% went on to adopt Fast Start. Among the accounts that did not get it, 22% adopted anyway.

That 12-point gap is called the first stage: how much the email itself moved adoption.

The method built for exactly this setup is two-stage least squares. It uses the email as an instrument, something that moves adoption without being the thing whose effect you actually want, Fast Start's effect on retention.

The idea is to scale the correlation between adoption and retention by how much of that adoption the email itself was responsible for.

For the email to work as a valid instrument, it has to satisfy three conditions. It has to actually move adoption, which the 12-point first stage already shows. It has to affect retention only through adoption, never through some other channel, such as the email itself reminding an account that Carraway exists.

And it has to share no other cause of retention with adoption. The second and third conditions are not something the data can test directly; they rest on knowing how the email was actually sent.

Now suppose the email had been a far weaker nudge, raising adoption from 22% to only 23.5%, a 1.5-point first stage instead of 12. Two-stage least squares would still run on the exact same sample size, but it divides by that first stage. A first stage close to zero inflates the uncertainty around the resulting estimate by a large amount, even though the sample itself never changed.

What does a far weaker first stage, 1.5 points instead of 12, actually do to a two-stage least squares estimate built from the same sample?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- It is fine as long as the email still moves adoption at all, however small the first stage is, since relevance is the only condition that matters. ::no
- It leaves the sample size untouched but inflates the estimate's uncertainty by a large amount, since two-stage least squares scales its answer by dividing by the first stage, and dividing by something close to zero blows up whatever uncertainty was already there. ::ok Right. A weak first stage does not necessarily move the estimate's size in a predictable direction, but it reliably wrecks its precision, because the method's own arithmetic divides by how strong the instrument's push on adoption was.
- A weaker first stage mainly shifts the estimate's size, rather than its uncertainty. ::no
- The email's relevance alone, raising adoption at all, is enough to validate it as an instrument. ::no Relevance is only one of the three conditions an instrument needs; the other two, that the email affects retention only through adoption and shares no other cause of retention with it, still have to hold and cannot be read off the data alone. A weak first stage is also not mainly a size problem: the chief damage is to the estimate's precision, since the procedure divides by the first stage's own size. And the uncertainty is the real casualty here, not the sample, which never changed between the 12-point and the 1.5-point scenario.

=== step === widget
## Synthetic control: a credential that cannot catch everything

Difference-in-differences picked one country, the UK, as Canada's stand-in. Synthetic control builds a better stand-in instead: a weighted blend of several untreated markets, chosen so the blend tracks the treated market's own pre-period trend as closely as possible.

For Canada, a blend of 50% UK, 30% Germany and 20% France tracks Canada's own retention within 0.3 points across months 1 and 2, before Canada's switch. That tight pre-period fit is synthetic control's credential: proof the blend is a believable stand-in for what Canada would have done without the treatment.

After Canada's month-3 switch, the gap between real Canada and this synthetic Canada opens to about 12 points, rising toward 17 points by month 8. That matches the 12-point difference-in-differences estimate already seen for Canada and the UK.

But the same pricing change that hit Canada in month 3 hits this estimate too. Synthetic control chose its donor blend only to match Canada's pre-period trend, months 1 and 2, before the pricing change ever happened. Nothing in that choice can separate an effect that arrives exactly when the treatment does from the treatment itself, no matter how tightly the pre-period fits.

::widget synth-control {}

The widget's own treated city and its five donors play the same role Canada and its three-country blend just played: a synthetic twin fitted on the pre-period alone, then carried forward unchanged into the post-period, with the same gap opening up once the treatment date arrives.

Does synthetic control's tight pre-period fit, Canada tracked within 0.3 points before the switch, guarantee that the post-period gap is Fast Start's effect alone?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Yes. A tight pre-period fit guarantees the post-period gap is the treatment effect alone. ::no
- No. The donor blend is chosen only to match the pre-period trend, so any event that arrives at the same moment as the treatment, like Canada's pricing change, rides along in the post-period gap with no way for the method to separate the two. ::ok Right. A tight pre-period fit is real evidence the synthetic twin is a believable stand-in, but it is evidence about the past alone. It has nothing to say about an event that starts exactly when the treatment does.
- Synthetic control cannot be contaminated by an event that arrives with the treatment, since its donor weights are fixed before the post-period even starts. ::no
- The fit only matters for how convincing the chart looks, not for whether the estimate itself can be trusted. ::no A pre-period fit is not a guarantee about the post-period, because the method only ever had the chance to check the pre-period against the real data; the post-period gap is unchecked by construction. Fixed donor weights do not protect against contamination either, since the problem is not the weights changing, it is that the pricing change and the Fast Start switch share the exact same date, so the fixed, pre-chosen blend carries both forward without telling them apart. And the fit is not just cosmetic: it is the only direct evidence this method offers that the synthetic twin is trustworthy at all, which is exactly why its limits matter.

=== step === quiz
## Doubly robust estimation, and the confounder it would take to erase it

Doubly robust estimation combines two separate models into one estimate: the same kind of propensity score model already fit on team size and channel, plus a second model predicting retention directly from those same two variables. Fit both, cross-fit each one on a separate half of Carraway's accounts so neither model is evaluated on the same data it was trained on, then combine them into one estimate.

That estimate comes out at 67.1% retention for adopters against 48.9% for non-adopters, an 18.2-point gap, within a point or two of the inverse-probability-weighted gap already reported, 18.4. This estimate stays reliable even if only one of the two models, the propensity model or the outcome model, is correctly specified, which is exactly what makes it doubly robust. Both would have to be wrong at once for the combined estimate to fail.

Even an estimate this carefully built still rests on one assumption no observational method can fully prove: that there is no unmeasured confounder left over, something uncounted that pushes both adoption and retention. The E-value gives that assumption a number instead of a feeling. From the doubly robust estimate's own retention figures, 67.1% against 48.9%, the risk ratio, one retention rate divided by the other, comes out to about 1.37, and the E-value comes out near 2.09.

That 2.09 is the strength an unmeasured confounder would need, on both its link to adoption and its link to retention, to erase the 18.2-point effect entirely. Carraway's analysts have already measured and adjusted for the main candidates, team size and channel, but the E-value does not prove no such confounder exists beyond them. It states exactly how strong one would have to be before the result stops holding up, which is the number that belongs in the write-up.

Does a doubly robust estimate need both the propensity model and the outcome model to be correctly specified before it can be trusted at all?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Yes. Trusting a doubly robust estimate requires both models to be correctly specified. ::no
- No. The estimate stays reliable if only one of the two models is correctly specified, which is exactly what the "doubly" in doubly robust refers to; both would have to be wrong at once for it to fail. ::ok Right. That is the whole point of combining a propensity model with an outcome model: either one alone being right is enough to carry the estimate, which is a real advantage over methods that depend on a single model being correct.
- An E-value of 2.09 is itself proof that an unmeasured confounder exists. ::no
- The E-value tells you how likely an unmeasured confounder actually is, not just how strong one would need to be. ::no Needing both models right at once would defeat the entire purpose of combining them; the method is built so that either one being correct is sufficient. An E-value is not evidence that any particular confounder exists either, since Carraway's analysts never identified one; it only states how strong a hypothetical one would need to be to erase the result. And the E-value does not estimate how likely such a confounder is, only how strong it would need to be, which is a statement about a threshold, not a probability.

=== step === concept
## Computing the propensity score and the IPW-weighted gap in R

The naive comparison, the propensity score, and the inverse-probability-weighted gap described so far can all be computed directly. Build Carraway's 4,000 accounts from team size and signup channel, fit a propensity score, and compare the naive and IPW-weighted retention gap.

```r
# Simulate Carraway's 4,000 accounts, fit a propensity score, and compare the naive and IPW-weighted retention gap
set.seed(42)
n <- 4000
team_size <- rgamma(n, shape = 2, scale = 2) + 1
channel <- sample(c("organic", "sales-assisted"), n, replace = TRUE, prob = c(0.7, 0.3))
sales_assisted <- as.numeric(channel == "sales-assisted")

adopted <- rbinom(n, 1, plogis(-1.9 + 0.32 * team_size + 0.2 * sales_assisted))
retained <- rbinom(n, 1, plogis(-0.25 + 0.05 * team_size + 0.1 * sales_assisted + 0.70 * adopted))
carraway <- data.frame(team_size, channel, adopted, retained)

naive_gap <- 100 * (mean(retained[adopted == 1]) - mean(retained[adopted == 0]))
round(naive_gap, 1)
#> [1] 21.9

ps_model <- glm(adopted ~ team_size + channel, data = carraway, family = binomial)
ps <- predict(ps_model, type = "response")
round(range(ps[adopted == 1]), 3)
#> [1] 0.175 0.999
round(range(ps[adopted == 0]), 3)
#> [1] 0.168 0.927

w <- ifelse(adopted == 1, 1 / ps, 1 / (1 - ps))
ipw_gap <- 100 * (weighted.mean(retained[adopted == 1], w[adopted == 1]) -
  weighted.mean(retained[adopted == 0], w[adopted == 0]))
round(ipw_gap, 1)
#> [1] 18.4
```

`adopted` and `retained` are both built from `team_size` and `channel`, with Fast Start's own built-in effect added on top, so team size is a genuine confounder by construction here, exactly as already described. `naive_gap` matches the 21.9-point naive gap already seen. The propensity score ranges match the overlap check already described, adopters reaching higher than any non-adopter ever does. And `ipw_gap` lands at 18.4, the same adjusted figure already reported, now computed directly instead of taken on faith.

=== step === concept
## Recovering the staggered two-way fixed-effects estimate in R

A two-way fixed-effects regression on Mexico and Brazil's staggered rollout lands below both markets' own true effects, as already described. Build that same 12-row panel and run the regression yourself.

```r
# Build the Mexico/Brazil staggered panel and compare the fixed-effects estimate with each market's own true effect
baseline <- c(60, 61, 62, 63, 64, 65)
mexico_effect <- c(8, 9, 10, 11, 12, 13)
brazil_effect <- c(0, 0, 0, 8, 8, 8)

mexico_brazil <- data.frame(
  country = rep(c("Mexico", "Brazil"), each = 6),
  month = rep(1:6, times = 2),
  retention = c(baseline + mexico_effect, baseline + brazil_effect),
  treated = c(rep(1, 6), c(0, 0, 0, 1, 1, 1))
)

twfe_model <- lm(retention ~ factor(country) + factor(month) + treated, data = mexico_brazil)
round(coef(twfe_model)["treated"], 1)
#> treated
#>       5

mean(mexico_effect)
#> [1] 10.5
mean(brazil_effect[brazil_effect > 0])
#> [1] 8
```

`baseline` is the shared 60-to-65 trend both countries would show with no treatment at all. `mexico_effect` and `brazil_effect` add each market's own true effect on top, growing for Mexico across all six months and flat for Brazil across its three treated months. The fixed-effects regression, fit on `country` and `month` indicators plus one `treated` indicator, returns a coefficient of 5, below Mexico's own 10.5-point average and Brazil's own 8-point average, exactly the shortfall already described.

=== step === complete
## Section complete

This quiz carried ten causal-inference techniques through Carraway's Fast Start rollout. Potential outcomes showed why the 21.9-point naive gap compares two groups, not one account's two outcomes. Confounders and colliders showed why team size has to be controlled for and the power-user flag must not be.

The propensity score and inverse probability weighting brought that 21.9-point gap down to 18.4, and matching showed why the same adjustment quietly drops 58 of Carraway's largest-team adopters from the question.

Difference-in-differences showed how an identical pre-trend can still hide a confound that arrives on the same date as the treatment, and the staggered two-way fixed-effects regression showed how pooling two markets can land below both of their true effects. Regression discontinuity showed why a bandwidth has to be reported alongside its estimate, and an instrument's three conditions showed what a weak first stage does to an estimate's uncertainty. Synthetic control showed what a tight pre-period fit can and cannot vouch for, and doubly robust estimation closed the arc with an E-value, 2.09, the strength an unmeasured confounder would need to explain Fast Start's effect away.

The next section turns to what happens after a treatment effect is estimated: whether the number measured in the short run still holds up in the long run.
