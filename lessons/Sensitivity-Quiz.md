---
title: "Experiment Sensitivity Lesson 9: Quiz"
catalog_blurb: "Eight sensitivity techniques checked on one checkout redesign, from triggering to interleaving."
description: "Meridian's checkout redesign reaches a fifth of its visitors. Nine questions and two R exercises cover triggering, CUPED, CUPAC, peeking and interleaving."
keywords: "sensitivity analysis, triggering, dilution, capping, trimming, CUPED, CUPAC, always-valid inference, sequential testing, Bonferroni correction, Holm correction, interleaving, A/B testing, experimentation"
post_type: "LESSON"
curriculum_id: "3.50.9"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "9"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Interleaving.html"
---

=== step === cover
## Quiz

Today let's put eight sensitivity techniques from this section to work on one running case.

Meridian is an online retailer redesigning its checkout flow. The redesign only renders on the checkout page, so only a fifth of its visitors, 2,000 out of every 10,000 per arm, ever see it. Among those 2,000, 1,500 are returning customers with last month's spend on file, and the other 500 are brand new signups with no history at all.

This quiz carries that one test through nine questions, one technique at a time:

- The three levers behind a standard error: traffic, spread, and how a fixed total splits across the two arms.
- Triggering, which restricts analysis to the visitors a change could reach, and what averaging in everyone else costs.
- Capping and trimming, which trade some bias for a smaller standard deviation.
- CUPED, which regresses a pre-period number out of the outcome at zero bias.
- CUPAC, which uses a model's prediction instead, and the leak that breaks it.
- The always-valid band that survives being checked every day, and its width cost.
- The Bonferroni and Holm corrections a family of variants needs.
- Interleaving, which compares two rankers inside one user's impression instead of splitting users.

The last two steps are live R, where you recompute Meridian's own standard error and its A/B/n test's corrected p-values yourself.

=== step === quiz
## Variance and the three levers, under an uneven split

Every A/B test's standard error depends on three things: the traffic each arm gets, how much the metric's own values spread out, and how that traffic is split between the two arms. This step tests the third of those, the split.

Meridian's baseline checkout test puts 10,000 visitors in each of Control and Treatment. Each visitor's revenue varies around its average with a standard deviation, sigma, of about $64, and the redesign's real lift is $3.00. Plugging those into the standard error formula, sigma squared over each arm's visitor count, summed and then square rooted, gives a standard error of about $0.91. The lift divided by that standard error, the z-statistic, comes out to about 3.31, past the usual 1.96 cutoff.

One day a staffing bug in the randomizer routes 9,000 of that same 10,000 total to Control and only 1,000 to Treatment. The total traffic is unchanged, the $3.00 lift is unchanged, and sigma is still $64.

What happens to z?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- z stays near 3.31, since the same 10,000 total visitors took part either way. ::no
- z falls to about 1.41, below the 1.96 bar, because the uneven 9,000-to-1,000 split raises the standard error even though the total traffic, the lift and sigma all stayed the same. ::ok Right. se rises from about $0.91 to about $2.13 because Treatment's small arm, 1,000 visitors, dominates the sigma-squared-over-n term far more than Control's large arm helps it, and z falls from 3.31 to about 1.41, below the 1.96 bar.
- z falls because the test lost total traffic once visitors moved to Control. ::no The total traffic never changed: it is still 10,000 visitors split across the two arms, only unevenly now. z falls because of how that same total is divided, not because any traffic was lost.
- z falls because the uneven split raised Meridian's sigma above $64. ::no Sigma, the spread in each visitor's own revenue, never moved: it is still $64 in both arms. What moved is how the same 10,000 total visitors are divided between Control and Treatment, a separate lever from sigma.

=== step === quiz
## Triggering: recovering the true lift from the diluted one

The redesign only renders on the checkout page, so only 2,000 of each arm's 10,000 visitors, a 20% trigger rate, ever see it at all. The $3.00 lift used in the last step was measured over all 10,000, including the 8,000 who never saw the redesign and so could not possibly have responded to it.

Averaging a real effect over visitors it never touched always shrinks the measured lift by the trigger rate. Restricting the analysis to just the triggered visitors, the only ones the change could have reached, recovers the lift those visitors actually experienced: the true lift.

What is the true lift among the 2,000 triggered visitors per arm?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- $0.60, since $3.00 times the 20% trigger rate is $0.60. ::no That multiplies the diluted lift by the trigger rate, which only shrinks it further. Recovering the true lift from a diluted one means dividing by the trigger rate, not multiplying by it.
- $15.00, since the true lift equals the diluted lift divided by the trigger rate: $3.00 / 0.20 = $15.00. ::ok Right. The diluted lift always equals the trigger rate times the true lift, so working backward from the diluted $3.00 at a 20% trigger rate gives a true lift of $15.00 among the visitors who actually saw the redesign.
- $3.00, since triggering does not change what the test already measured. ::no Triggering does not change what happened to the 2,000 visitors who were triggered. It changes which visitors the $3.00 figure was averaged over, all 10,000 including 8,000 who never saw the redesign, and restricting to the 2,000 who did see it recovers a bigger number, $15.00, not the same one.
- $3.20, since adding the 20% trigger rate directly to the $3.00 diluted lift gives $3.20. ::no The trigger rate is a share, not a dollar amount, so it cannot be added to a dollar lift. The diluted lift equals the trigger rate times the true lift, so recovering the true lift means dividing $3.00 by 0.20, not adding 0.20 to it.

=== step === quiz
## Pricing a cap against a trim on Meridian's own whales

Revenue per visitor across Meridian's full 10,000-visitor-per-arm baseline test is far from a tidy bell curve.

- 87% of visitors buy nothing, $0.
- 10% spend $8.
- 2.5% spend $60.
- 0.5%, a handful of whales, spend $900 each.

That mix gives a mean of $6.80 and a standard deviation near $64.03.

Capping every visitor's revenue at $200 leaves all 10,000 visitors in the data, but pulls each whale's $900 down to $200. That costs a bias of about -$3.50, -51% of the $6.80 mean, in exchange for roughly 14 times less sample needed for the same precision as the raw sigma.

Trimming removes the top 0.5% of visitors, the whales, entirely instead of pulling their values down. That costs a bigger bias, about -$4.49, -66% of the mean, but buys roughly 45 times less sample needed.

Which is the honest way to weigh the two?

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- Capping always beats trimming, since it never throws away whole visitors. ::no Capping does buy a smaller bias here, -51% against trimming's -66%, but "always" overstates it. Which technique costs less bias, and which buys back more sample size, depends on the data's own tail, not a fixed rule.
- Trimming is free of bias, since it only removes the most extreme values rather than changing any of the ones that remain. ::no Trimming still changes the mean of what is left: dropping the whales entirely drags Meridian's own mean down by about $4.49, a bigger bias than capping's -$3.50. Removing rows is not the same thing as removing bias.
- Neither technique is worth using, since a handful of whales out of 10,000 visitors cannot move a mean by much. ::no Those whales are only 0.5% of visitors, but each one spends $900 against an average of $6.80, more than 130 times the mean. A handful of values that extreme moves both the mean and, far more, the standard deviation the test's precision depends on.
- Both techniques trade some bias for a smaller standard deviation, and which one to use depends on how much bias Meridian can tolerate for the precision it buys back. ::ok Right. Capping's smaller bias, -51% against trimming's -66%, buys back less precision, about 14 times less sample needed against trimming's 45 times. Neither number is free, and the honest call weighs the bias actually tolerable against the precision actually needed.

=== step === widget

## CUPED: reading the shrink factor on Meridian's returning customers

1,500 of each arm's 2,000 triggered visitors, 3,000 in total, are returning customers with last month's spend already on file. That spend correlates with this week's spend at 0.65, strong enough to be worth subtracting out as a CUPED covariate, since it was fixed before anyone was assigned to an arm.

CUPED does not subtract the pre-period number itself. It subtracts a scaled version of how far each customer's pre-period spend sits from the average, which shrinks the standard error by a fixed factor, the square root of 1 minus the correlation squared, at zero added bias.

Here is that shrink factor shown for three strengths of pre-period correlation, with Meridian's own 0.65 sitting closest to Moderate.

::widget cuped-variance {}

The widget starts on Moderate, 0.6, almost exactly Meridian's own 0.65. At that setting the CUPED interval already sits visibly shorter than the raw one. Switch to Weak, 0.3, and the shrink becomes barely noticeable. Switch to Strong, 0.85, and the CUPED interval narrows to about half the raw one's width.

=== step === quiz

## The shrink factor at a correlation of 0.65

What is the shrink factor at Meridian's own correlation of 0.65?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 0.65, the correlation itself. ::no 0.65 is the correlation, not the shrink factor. The shrink factor is what you multiply the raw standard error by to get the CUPED-adjusted one, and that is the square root of 1 minus 0.65 squared, not 0.65 itself.
- 0.76, the square root of 1 minus 0.65 squared. ::ok Right. The square root of 1 minus 0.4225 is about 0.76, so CUPED's standard error comes out to about 76% of the raw one, the same precision as running the test on about 5,195 users instead of 3,000.
- 0.4225, 1 minus 0.65 squared, the fraction of variance CUPED removes. ::no 0.4225 is the fraction of variance CUPED removes, not the shrink factor. The shrink factor is what is left over after that cut, its square root: the square root of 1 minus 0.4225, about 0.76.

=== step === quiz
## CUPAC: the same-sample leak in Meridian's new-signup model

The remaining 500 triggered visitors per arm, 1,000 in total, are brand new signups with no pre-period spend on file, so there is nothing to subtract the way CUPED does. Meridian instead predicts their spend from signup channel and starter cart value, using a model trained on a separate cohort that had already finished before this test began. That model's prediction, not a pre-period number, becomes the covariate: this technique is called CUPAC.

A teammate wants to skip that separate cohort and instead fit the model directly on these same 1,000 live rows, then use each row's own in-sample fitted value as its CUPAC covariate. Every feature going into that model, channel and starter cart value, is still fixed before assignment, exactly the timing CUPED itself requires of its own covariate.

Is the teammate's plan safe?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Unsafe, because the model's features were measured too late, after assignment. ::no Channel and starter cart value were both fixed before assignment, the same timing CUPED itself requires. The plan's problem is not when the features were measured.
- Safe, because every one of the features going into the model was fixed before assignment. ::no Timing alone is not enough here. The model is fit on the very same 1,000 rows it is then used to predict for, so its fitted values partly memorize each row's own outcome rather than genuinely predicting it, a different kind of leak than timing.
- Unsafe, because the model is fit on the very same rows it then predicts for, so its fitted values partly memorize each row's own outcome instead of genuinely predicting it. ::ok Right. CUPED's leak is about timing: a covariate measured during or after the test can absorb some of the treatment effect. CUPAC's leak is about estimation: a model trained on the same rows it predicts for inflates its own apparent strength through memorization, even when every feature predates assignment.

=== step === quiz
## What daily peeking costs, and what the fix buys back

Meridian's team cannot resist checking this same checkout test's dashboard every day instead of waiting for the one planned look at the end. A naive 95% interval is built to be checked exactly once: checked every day instead, the same kind of continuous peeking has been shown to push its true false-positive rate from the advertised 5% toward the mid-40s, because each new day is another chance for the interval to wander past the line purely by noise.

The fix is a confidence sequence, a band built from the start to stay honest no matter how many times it is checked or when the team decides to stop. It holds its false-positive rate near 5% under exactly that kind of daily checking.

That honesty is not free. At any single look, the confidence sequence runs meaningfully wider than the naive interval would at that same n, and it still catches a real effect early rather than only at the planned end.

What is the honest way to describe the tradeoff?

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- The always-valid band is strictly better in every way, narrower than the naive band at every check, so nothing is traded away to get it. ::no The always-valid band runs wider than the naive one at any single check, not narrower. That extra width is exactly the price it pays for staying honest under daily checking.
- The always-valid band is exactly as wide as the naive one at any given check; only the false-positive rate changes. ::no The always-valid band is meaningfully wider than the naive one at any single check, not the same width. That width is what buys back the honesty daily checking would otherwise cost.
- The always-valid band does nothing for the false-positive rate under daily checking; it only changes the width of the interval. ::no The always-valid band is built specifically to hold its false-positive rate near 5% under daily checking, where the naive interval's true rate climbs toward the mid-40s. That is the whole reason to reach for it.
- The always-valid band holds the false-positive rate near its 5% target under daily checking, in exchange for running meaningfully wider at any single check than the naive interval would. ::ok Right. A wider band at any one check buys honesty at every check, and it still catches a real effect early rather than waiting for one planned look at the end.

=== step === widget

## A/B/n: reading a corrected p-value right

Before settling on this one redesign, Meridian trial-ran three candidate checkout layouts, B, C and D, against its current layout, A, 15,000 visits to each over the same stretch. Completion rates came back at 8.00% for A, 8.40% for B, 8.73% for C and 7.95% for D.

Testing C against A alone gives a raw p-value of about 0.02, comfortably under the usual 0.05 bar. But Meridian ran three comparisons against the same control, B, C and D, not one, and running several tests on a true null inflates the chance that at least one of them clears 0.05 by pure luck.

Here is that inflation simulated directly, starting at k = 3 to match Meridian's three variants against one control.

::widget multiplicity-sim {"kMax": 10, "kStart": 3, "alpha": 0.05, "corrections": ["none", "bonferroni", "holm"], "nStudies": 4000, "seed": 29, "study": 1}

With no correction switched on, the chance of at least one false positive among a family of k tests climbs well past 5% as k grows. Switching the toggle to Bonferroni or Holm, dividing the bar each test must clear by k before judging it, brings that rate back down to 5% at every value of k.

Applying the Bonferroni correction to C's own raw p-value, about 0.02, with k = 3 gives an adjusted p-value of about 0.065, still above 0.05.

=== step === quiz

## The honest call on layout C

What is the honest call on C?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Ship C, since its own raw p-value already clears 0.05. ::no C's raw p-value does clear 0.05 on its own, but it is one of three comparisons Meridian ran against the same control, not the only one. Judged as a family, its Bonferroni-adjusted p-value, about 0.065, does not clear 0.05.
- Not yet. With k = 3, C's Bonferroni-adjusted p-value comes out to about 0.065, still above 0.05, so the family-wise correction turns the apparent win back into not yet. ::ok Right. Running three comparisons against one control means judging each of them against a stricter bar than 0.05, and C's own adjusted figure, about 0.065, does not clear it yet.
- Switch to the Holm correction instead, since Holm is less strict and might let C pass. ::no Holm's first step multiplies the smallest raw p-value by k, the same comparison Bonferroni makes, so whenever the smallest p-value is the one in question, as it is here, the two corrections land on the same adjusted figure. Switching methods does not change the verdict on C.
- The correction only matters once a raw p-value is barely under 0.05; C's raw p-value, about 0.02, clears it with enough room that the correction will not change anything here. ::no C's raw p-value sits comfortably under 0.05 on its own, and the correction still flips the verdict: its Bonferroni-adjusted figure, about 0.065, lands back above 0.05. How far under 0.05 a raw p-value sits does not protect it from a family-wise correction.

=== step === quiz
## Interleaving: why fewer queries still means a real result

Meridian's search team separately compares two ranking algorithms, not by splitting users into two groups, but by team-draft interleaving: merging both rankers' results into one list a single user sees, crediting each click to whichever ranker's turn placed that result.

Of 600 merged-list queries, 120 end in a tie and 480 are decisive. The candidate ranker wins 288 of those 480, 60%, which works out to a sign test z of about 4.38, far past the usual bar for a real result.

A split test for the same underlying lift would need far more queries than that to reach a comparably real result, because comparing both rankers inside one user's own impression removes the between-user noise a split test has to average away.

What is the right reading of that result?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Interleaving must have found a bigger improvement than a split test would have, since it reached a clear answer on so much less data. ::no The underlying improvement is whatever it is, independent of which method measured it. Interleaving did not find a bigger lift; it reached a real result on less data because it removes the between-user noise a split test must average away.
- Interleaving skipped running a real statistical test, so it needed less data. ::no A real sign test ran here, on the 480 decisive impressions, the exact z of about 4.38. Interleaving needed less data not by skipping a test but by comparing both rankers inside each user's own impression instead of splitting users.
- Interleaving reached a real result on far less data because comparing both rankers inside one user's own impression removes the between-user noise a split test has to average away, not because the underlying improvement was bigger. ::ok Right. The within-user comparison removes a whole source of noise a split test cannot avoid, which is why 480 decisive impressions were enough here where a split test would need far more.

=== step === concept
## Recomputing the standard error before and after capping, in R

Build Meridian's 10,000-visitor-per-arm revenue vector from its four tiers, 87% at $0, 10% at $8, 2.5% at $60 and 0.5% at $900, then compare its standard deviation raw against capped at $200, and see what each one does to the baseline test's z.

```r
# Build the skewed revenue vector, compare raw and capped standard deviations, and their z-statistics
meridian_revenue <- c(rep(0, 8700), rep(8, 1000), rep(60, 250), rep(900, 50))

sd_raw <- sd(meridian_revenue)
capped_revenue <- pmin(meridian_revenue, 200)
sd_capped <- sd(capped_revenue)

n_arm <- 10000
lift <- 3.00
se_uncapped <- sqrt(sd_raw^2 / n_arm + sd_raw^2 / n_arm)
z_uncapped <- lift / se_uncapped
se_capped <- sqrt(sd_capped^2 / n_arm + sd_capped^2 / n_arm)
z_capped <- lift / se_capped

round(c(sd_raw = sd_raw, sd_capped = sd_capped, z_uncapped = z_uncapped, z_capped = z_capped), 2)
#>     sd_raw  sd_capped z_uncapped   z_capped 
#>      64.04      16.90       3.31      12.55 
```

`pmin(meridian_revenue, 200)` keeps all 10,000 visitors but pulls every value above $200 down to $200, the same capping rule priced earlier in this quiz. `sd_raw` comes out to $64.04, matching the tiered distribution's own spread, and capping pulls that down to $16.90, roughly a quarter of it.

Plugging each standard deviation into the same standard error formula the first quiz step used, with the lift and visitor count held at the baseline's $3.00 and 10,000 per arm, turns that smaller sigma straight into a bigger z: 3.31 uncapped against 12.55 capped, almost four times as large on the exact same test.

Capping did not change what happened to any one visitor's own recorded revenue category; it only pulled the most extreme values in. That alone is why the baseline test's z moves from barely clearing 1.96 to clearing it by a wide margin.

=== step === concept
## Recomputing the Bonferroni and Holm corrections in R

Build Meridian's A/B/n counts as a data frame, run a two-proportion test for each of B, C and D against the shared control A, then apply both p.adjust() corrections to see C's near miss in the actual numbers.

```r
# Run each variant against the shared control, then apply both multiple-comparison corrections
meridian_abn <- data.frame(
  arm = c("A", "B", "C", "D"),
  add_to_cart = c(1200, 1260, 1310, 1193),
  visits = c(15000, 15000, 15000, 15000)
)

raw_p <- c(
  B = prop.test(meridian_abn$add_to_cart[c(2, 1)], meridian_abn$visits[c(2, 1)], correct = FALSE)$p.value,
  C = prop.test(meridian_abn$add_to_cart[c(3, 1)], meridian_abn$visits[c(3, 1)], correct = FALSE)$p.value,
  D = prop.test(meridian_abn$add_to_cart[c(4, 1)], meridian_abn$visits[c(4, 1)], correct = FALSE)$p.value
)

bonferroni_p <- p.adjust(raw_p, method = "bonferroni")
holm_p <- p.adjust(raw_p, method = "holm")

round(raw_p, 4)
#>      B      C      D 
#> 0.2067 0.0218 0.8814 
round(bonferroni_p, 4)
#>      B      C      D 
#> 0.6202 0.0654 1.0000 
round(holm_p, 4)
#>      B      C      D 
#> 0.4135 0.0654 0.8814 
```

C's raw p-value, 0.0218, is the only one of the three that clears 0.05 on its own. Its Bonferroni-adjusted figure, 0.0654, does not: dividing alpha by k = 3 raises the bar each test has to clear, and C's own raw figure no longer clears the stricter one.

Holm's adjusted figure for C, also 0.0654, lands on exactly the same number as Bonferroni's. Holm's first step multiplies the smallest raw p-value by k, the same move Bonferroni makes, so whenever the smallest p-value is the one in question, as C's is here, the two corrections agree.

=== step === complete
## Section complete

This quiz carried eight sensitivity techniques through one running case: the three levers behind a standard error, triggering, capping and trimming, CUPED, CUPAC and its estimation leak, the always-valid band's cost under daily checking, the Bonferroni and Holm corrections an A/B/n test needs, and interleaving's within-user comparison, on Meridian's checkout redesign and its search team's ranker test.

One assumption has stood quietly behind every technique in this quiz: that one visitor's assignment never changes what another visitor does. That assumption gets a name and a first crack next.
