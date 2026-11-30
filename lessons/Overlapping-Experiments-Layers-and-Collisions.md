---
title: "Experiment Design and Power Lesson 9: Overlapping Experiments, Layers and Collisions"
catalog_blurb: "How independent salts keep concurrent experiments from colliding, and what a collision looks like."
description: "How Haldor runs 150 experiments at once across six hashed layers without them colliding, and why a single holdback catches what no layer alone can see."
keywords: "overlapping experiments, experiment layers, hash-based bucketing, salt collision, mechanical collision, behavioural collision, treatment interaction, chi-squared test, holdback group, portfolio holdout, power analysis, A/B testing at scale"
post_type: "LESSON"
curriculum_id: "3.30.9"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "9"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Pre-Registration-and-the-Analysis-Plan.html"
course_prev: "Ramping-and-Staged-Rollout.html"
---

=== step === cover
## Overlapping Experiments, Layers and Collisions

Today let's understand how a company runs hundreds of experiments at once without any of them getting in each other's way.

Take Haldor, an online marketplace. Haldor runs about 150 experiments a quarter, spread across six layers: checkout, search, pricing, recommendations, notifications and onboarding. Today we will follow two of them that go live on the same day: Checkout's test of a one-click payment button, and Search's test of a new reranking model. Both run on the same 60,000 shoppers who visit Haldor every day.

Before any of that traffic reaches a single test, Haldor does two things. It hashes every shopper into a bucket for each layer, so Checkout and Search can each run their own experiment on the same shoppers without the two tests leaking into each other. And it carves out a slice of shoppers from every experiment in the quarter, held back on its own.

::widget process-flow {"steps":[{"title":"Hash every shopper","sub":"a bucket from 0 to 99 for each layer, each layer with its own salt"},{"title":"Checkout layer","sub":"its own salt assigns each shopper a bucket, split into treatment and control"},{"title":"Search layer","sub":"a different salt, so its buckets are unrelated to Checkout"},{"title":"Global holdback","sub":"carved out first, held out of every layer for the whole quarter"}]}

That is the shape of the whole system: every shopper hashed into each layer on its own terms, and one holdback sitting outside all of them.

=== step === concept
## Why Haldor cannot test one experiment at a time

The obvious way to run 150 experiments a quarter is to run them one after another: finish Checkout's test, then start Search's, then Pricing's, and so on. Let's see what that actually costs in time.

A typical experiment at Haldor needs about two weeks to collect enough shoppers. Running them one after another means the quarter's 150 experiments queue up behind each other.

```r
# Work out how many weeks it would take to run Haldor's 150 experiments one after another
experiments_per_quarter <- 150
weeks_per_experiment <- 2
weeks_needed <- experiments_per_quarter * weeks_per_experiment
weeks_needed

# Compare that against how many weeks are actually in a quarter
weeks_in_quarter <- 13
weeks_needed / weeks_in_quarter
#> [1] 300
#> [1] 23.07692
```

300 weeks is close to six years, just to get through a single quarter's worth of ideas. The quarter itself is only 13 weeks long, so testing one experiment at a time would need about 23 quarters squeezed into one.

So Haldor has to run many experiments on the same shoppers, at the same time. That is only safe if the experiments do not interfere with each other, which is exactly the problem hashing shoppers into layers is built to solve.

=== step === concept
## Hashing a shopper into a layer's bucket

To run many experiments on the same shoppers safely, each experiment needs its own, independent way of deciding who gets which arm. Haldor does this by hashing.

A hash here just means a rule that turns a shopper's id into a number, in a way that always gives the same number back for the same id. Each layer, Checkout, Search, Pricing and the rest, mixes in its own extra number, called a **salt**. The salt is what makes one layer's buckets land differently from another layer's, even though both start from the very same shopper id.

The function below stands in for a real hash like MurmurHash. It seeds a random draw from the shopper's id and the layer's salt combined, then draws one bucket from 0 to 99. Buckets under 50 are the treatment arm, and buckets 50 and over are control.

```r
# A stand-in for a real hash like MurmurHash: the same shopper always lands in the same bucket, a different salt gives an unrelated one
hash_bucket <- function(id, salt) {
  set.seed(id * 30011 + salt)
  floor(runif(1) * 100)
}

# Hash the first 6 shoppers into Checkout's layer (salt 17) and Search's layer (salt 911)
shopper_id <- 1:6
checkout_bucket <- sapply(shopper_id, hash_bucket, salt = 17)
search_bucket <- sapply(shopper_id, hash_bucket, salt = 911)

# Buckets under 50 are treatment, 50 and over are control, in both layers
checkout_arm <- ifelse(checkout_bucket < 50, "treatment", "control")
search_arm <- ifelse(search_bucket < 50, "treatment", "control")

data.frame(shopper_id, checkout_bucket, checkout_arm, search_bucket, search_arm)
#>   shopper_id checkout_bucket checkout_arm search_bucket search_arm
#> 1          1              38    treatment            75    control
#> 2          2              53      control            23  treatment
#> 3          3               1    treatment             8  treatment
#> 4          4              36    treatment            60    control
#> 5          5              49    treatment            76    control
#> 6          6              90      control            35  treatment
```

Look at shopper 1. Checkout's salt (17) puts them at bucket 38, so they land in Checkout's treatment arm. Search's salt (911) puts the very same shopper at bucket 75, which is Search's control arm. Nothing ties those two numbers together. Shopper 2 lands in Checkout's control and Search's treatment, the opposite pairing, and the rest of the table mixes the same way.

That is the property Haldor is actually after. The same shopper always lands in the same bucket for a given layer, so the experiment is reproducible, but swap the salt and the bucket is unrelated to the last one. Each layer gets to run its own treatment and control split without worrying about what any other layer decided for that shopper.

=== step === widget
## Two layers, one shopper population, no correlation between them

That demo covered 6 shoppers. Haldor's two live experiments, Checkout and Search, actually run on all 60,000 shoppers who visit in a day. If the two layers' salts are doing their job, then which arm a shopper lands in under Checkout should tell you nothing about which arm they land in under Search.

The widget below cross-tabs Checkout's arm against Search's arm, counted across all 60,000 shoppers.

::widget styled-table {"cols":["checkout arm","search: control","search: treatment"],"rows":[["Control",14892,15138],["Treatment",15087,14883]],"formats":{"search: control":"comma","search: treatment":"comma"},"title":"Checkout arm by Search arm","note":"chi-squared = 3.37 on 1 df, p = 0.066"}

Toggle it to the report table and read the four cells: 14,892 shoppers in Checkout control and Search control, 15,138 in Checkout control and Search treatment, 15,087 in Checkout treatment and Search control, and 14,883 in both treatments. All four cells sit close to a quarter of 60,000, with no cell noticeably bigger or smaller than the rest.

A chi-squared test on that table gives 3.37 on 1 degree of freedom, with p = 0.066. That is comfortably above the usual 0.05 cutoff, so there is no evidence here that Checkout's arm and Search's arm move together. The two salts have done exactly what they were supposed to: kept the two layers independent.

=== step === quiz
## Quick check: what independent layering buys you

Before moving on, here is a check on what that cross-tab actually proves.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Once Checkout and Search are split into separate layers, a shopper can only ever be inside one of the two experiments at a time, site-wide. ::no
- Different salts keep Checkout's arm and Search's arm statistically independent of each other, but every shopper still sits inside both experiments at once. ::ok Right. Checkout and Search run on the very same 60,000 shoppers every day. Layering never pulls a shopper out of one test to put them into the other; it only makes sure which arm they land in under one test does not leak into which arm they land in under the other.
- Independent salts guarantee the cross-tab between any two layers will always come back non-significant, no matter how many layers Haldor runs at once. ::no
- Splitting shoppers into six layers means each individual experiment now needs a sixth as many shoppers to reach the same power. ::no Not quite. Layering assigns each shopper an arm separately in every layer, using a different salt per layer, so one layer's arm draw does not leak into another's. It does not remove anyone from an experiment, it does not guarantee any particular cross-tab will come back non-significant, and it does not change how many shoppers a single experiment needs.

=== step === concept
## A collision from a shared salt: the mechanical kind

Now watch what happens when a layer does not get its own salt. Say Haldor is about to launch a Pricing experiment, and whoever wired it up copies Checkout's salt (17) by mistake instead of giving Pricing a new one of its own. Pricing was also meant to cut its bucket at 30 rather than 50, since its test only needed 30% of shoppers in treatment.

```r
# Hash all 60,000 shoppers into Checkout's layer, then into a Pricing layer that reuses Checkout's own salt by mistake
shopper_id <- 1:60000
checkout_bucket <- sapply(shopper_id, hash_bucket, salt = 17)
pricing_bucket <- sapply(shopper_id, hash_bucket, salt = 17)

# Checkout cuts its bucket at 50 for treatment vs control; Pricing was wired to cut at 30 instead
checkout_arm <- ifelse(checkout_bucket < 50, "treatment", "control")
pricing_arm <- ifelse(pricing_bucket < 30, "treatment", "control")

table(checkout_arm, pricing_arm)
chisq.test(table(checkout_arm, pricing_arm), correct = FALSE)
#>             pricing_arm
#> checkout_arm control treatment
#>    control     30030         0
#>    treatment   11937     18033
#>
#> 	Pearson's Chi-squared test
#>
#> data:  table(checkout_arm, pricing_arm)
#> X-squared = 25833, df = 1, p-value < 2.2e-16
```

Look at the control row, treatment column: it reads 0. No shopper in Checkout's control arm ever lands in Pricing's treatment arm. That is not a coincidence. Since Pricing reused Checkout's exact salt, every shopper gets the identical bucket number in both layers. A bucket under 30 is always under 50 too, so Pricing's treatment is entirely nested inside Checkout's treatment, and Checkout's control shoppers can never reach it.

The chi-squared test confirms it with a statistic of 25,833 on 1 degree of freedom, with a p-value far below 0.001. That is not what ordinary sampling noise looks like. A real zero cell like this, where one whole combination of arms simply cannot occur, is the signature of a shared salt. Two layers hashed on genuinely different salts never produce one. This is a **mechanical collision**: one layer's bucket assignment determining another's, instead of staying independent of it.

=== step === concept
## A collision in the data: the behavioural kind, even with clean hashing

Haldor fixes that bug and gives Pricing its own salt. But fixing the hashing does not mean every pair of experiments is safe. Checkout and Search, hashed on two genuinely distinct salts (17 and 911), show no mechanical collision at all, as the last widget already confirmed. The open question is whether the two treatments can still affect each other through the metric itself, on daily revenue per shopper.

To see that, simulate a day of revenue for all 60,000 shoppers, built with a real interaction wired into the formula on purpose.

```r
# Hash all 60,000 shoppers into Checkout's layer and Search's layer, each with its own distinct salt
shopper_id <- 1:60000
checkout_bucket <- sapply(shopper_id, hash_bucket, salt = 17)
search_bucket <- sapply(shopper_id, hash_bucket, salt = 911)
checkout_treat <- ifelse(checkout_bucket < 50, 1, 0)
search_treat <- ifelse(search_bucket < 50, 1, 0)

# Simulate each shopper's daily revenue: a baseline, each experiment's own lift, and a built-in interaction between the two
set.seed(42)
revenue <- 40 + 2 * checkout_treat + 1.5 * search_treat - 3 * checkout_treat * search_treat + rnorm(60000, 0, 15)

# Mean revenue in each of the four Checkout-by-Search cells
revenue_table <- tapply(revenue, list(checkout_treat, search_treat), mean)
round(revenue_table, 2)

# Search's lift, computed separately inside Checkout control and inside Checkout treatment
lift_control <- revenue_table["0", "1"] - revenue_table["0", "0"]
lift_treatment <- revenue_table["1", "1"] - revenue_table["1", "0"]
round(c(lift_control = lift_control, lift_treatment = lift_treatment), 2)
#>       0     1
#> 0 39.96 41.45
#> 1 41.97 40.45
#>   lift_control lift_treatment
#>           1.49          -1.52
```

Read the lift, not the raw means. Inside Checkout's control arm, Search's treatment beats its control by $1.49: 41.45 against 39.96. Inside Checkout's treatment arm, that same comparison flips to -$1.52: 40.45 against 41.97. Search looks like a solid win on its own, but only among shoppers who never saw Checkout's new button. Put them on the new button too, and Search's lift turns into a loss.

That gap, about $3.01 between the two lifts, is a **behavioural collision**: two treatments that never touched each other's assignment still interact on the outcome itself. Checkout's one-click button appears to be absorbing some of the same gain Search's reranking was chasing, so giving a shopper both at once does not add the two lifts together.

=== step === widget
## Is that gap a real collision, or just noise

A $3.01 gap sounds big, but a gap that size could still turn up between any two unrelated numbers just from sampling noise. The way to tell is to fit a regression with an interaction term and look at how far its coefficient sits from zero.

```r
# Fit the interaction model: does Search's lift depend on which Checkout arm a shopper is in?
fit <- lm(revenue ~ checkout_treat * search_treat)
round(summary(fit)$coefficients, 2)
#>                              Estimate Std. Error t value Pr(>|t|)
#> (Intercept)                     39.96       0.12  323.98        0
#> checkout_treat                   2.02       0.17   11.59        0
#> search_treat                     1.49       0.17    8.58        0
#> checkout_treat:search_treat     -3.01       0.25  -12.26        0
```

The bottom row, `checkout_treat:search_treat`, is the interaction term. Its estimate is -3.01, matching the gap computed by hand, with a standard error of 0.25. Divide one by the other and the t-statistic comes out at -12.26.

The widget below draws the distribution that statistic would follow if there really were no interaction between Checkout and Search, the null hypothesis for this test, and shades the two-tailed area beyond however far the statistic sits from zero.

::widget null-distribution {"tails": 2, "max": 14, "start": 12.26, "label": "interaction t"}

Drag the slider down toward zero and watch the shaded area grow: that is what an ordinary, no-interaction result would look like. Haldor's actual statistic, 12.26 in size, sits so far out that almost none of the curve's area lies beyond it. A result that far from the shaded middle is not what sampling noise produces. The interaction is real: Checkout and Search's effects on revenue genuinely depend on each other, even though their hashing never did.

=== step === concept
## The global holdback: measuring the whole portfolio at once

Checkout and Search are just two of Haldor's roughly 150 experiments running this quarter. If two clean, independently hashed experiments can still interact like that, then with 150 of them running together, there are far too many possible pairs, triples and larger combinations to test for collisions one at a time.

What Haldor needs instead is one measurement that sees the combined effect of everything shipped this quarter, whatever shape the interactions take. That is what the holdback is for: a slice of shoppers held out of every single experiment, for the whole quarter, then compared against an equal-sized slice of everyone else.

```r
# Haldor holds back 6 percent of its roughly 2,000,000 quarterly shoppers from every one of the 150 experiments
quarterly_shoppers <- 2000000
holdback_share <- 0.06
holdback_size <- round(quarterly_shoppers * holdback_share)
holdback_size

# The holdback is compared against an equal-sized random slice of everyone else
comparison_size <- holdback_size
c(holdback_size = holdback_size, comparison_size = comparison_size)

# The quarterly baseline the holdback is measured against
c(baseline_mean = 180, baseline_sd = 150)
#> [1] 120000
#>   holdback_size comparison_size
#>           120000          120000
#> baseline_mean    baseline_sd
#>            180            150
```

Six percent of Haldor's roughly 2,000,000 quarterly shoppers is about 120,000 people. None of them are ever assigned to Checkout's new button, Search's reranking, or any of the other 148 experiments the quarter runs. The comparison group is another 120,000 shoppers, drawn the same way but left exposed to every change that ships. Compare the two groups' quarterly revenue per shopper, which averages $180 with a standard deviation of $150, and whatever gap shows up is the combined effect of every experiment Haldor shipped this quarter, mechanical collisions, behavioural collisions and all.

=== step === widget
## Sizing the holdback: the smallest combined effect it can catch

A holdback this size is only useful if it is actually big enough to detect a real shift. Like any two-sample comparison, that depends on the size of the groups and how big a shift you are trying to catch.

The widget below shows that trade-off in the units statisticians normally use for it: a standardized effect size, where the spread of the data is fixed at one. Switch between a small, medium and large effect and watch how many shoppers per arm it takes to reach 80% power.

::widget power-curve {}

A small, standardized effect needs hundreds of shoppers per arm. A large one needs only a couple of dozen. Haldor's question is not phrased in those standardized units though. It is phrased in real dollars, against revenue's real $150 standard deviation, so the next step asks the same question in Haldor's own numbers.

```r
# How many shoppers per arm does Haldor's holdback need to catch a 1 percent shift in quarterly revenue, and a 2 percent shift?
baseline_mean <- 180
baseline_sd <- 150

delta_1pct <- 0.01 * baseline_mean
delta_2pct <- 0.02 * baseline_mean

n_1pct <- power.t.test(delta = delta_1pct, sd = baseline_sd, power = 0.8, sig.level = 0.05)$n
n_2pct <- power.t.test(delta = delta_2pct, sd = baseline_sd, power = 0.8, sig.level = 0.05)$n

ceiling(c(n_1pct = n_1pct, n_2pct = n_2pct))
#> n_1pct n_2pct
#> 109014  27255
```

A 1% shift in quarterly revenue per shopper, $1.80 off the $180 baseline, needs 109,014 shoppers per arm to catch at 80% power. A 2% shift, $3.60, needs only 27,255. Haldor's holdback holds 120,000 shoppers in each arm, so it clears the first number and comfortably clears the second. A combined effect any smaller than about 1% of quarterly revenue, though, is still too quiet for this holdback to reliably hear.

=== step === quiz
## Quick check: layers, collisions and the holdback together

Here is a check that pulls the last several steps together, before trying to size a holdback yourself.

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- A non-significant cross-tab between two layers, like Checkout and Search's p = 0.066 a few steps back, rules out any collision between those two experiments. ::no
- It only rules out a mechanical collision, the kind a shared or miswired salt produces. It says nothing about a behavioural collision, and Checkout and Search's own revenue numbers show their effects do interact. ::ok Exactly. The cross-tab only checks whether one layer's arm assignment leaks into another's. Whether the two treatments interact on the metric itself is a separate question, answered by fitting a model like the interaction regression, not by reading a cross-tab.
- It means Haldor's 120,000-shopper holdback is unnecessary for Checkout and Search specifically, since their cross-tab already came back clean. ::no
- It means Checkout and Search's revenue effects are independent too, since assignment and outcome always move together. ::no A clean cross-tab, like Checkout and Search's p = 0.066, only rules out a mechanical collision in how shoppers were assigned. It says nothing about whether the two treatments interact on the outcome, which is exactly what the interaction regression caught with a t of -12.26. The holdback answers a third, different question again: the combined effect of all 150 experiments together, not any one pair.

=== step === tryit
## Your turn: size a holdback for a smaller shift

Haldor's leadership asks one more question: can the same 120,000-shopper holdback also catch a smaller, 0.5% shift in quarterly revenue per shopper? Half a percent of the $180 baseline is $0.90.

```r
# Your turn: size a holdback for a 0.5 percent shift in quarterly revenue per shopper, $0.90 off the $180 baseline
# Call power.t.test() the same way the last two calls did: sd = 150, power = 0.8, sig.level = 0.05
# Then read off n, the shoppers needed per arm

```
::check {"regex": "(?=[\\s\\S]*power\\.t\\.test[(])(?=[\\s\\S]*delta\\s*=\\s*0\\.9)(?=[\\s\\S]*sd\\s*=\\s*150)(?=[\\s\\S]*power\\s*=\\s*0\\.8)(?=[\\s\\S]*sig\\.level\\s*=\\s*0\\.05)", "gate": true, "difficulty": "intermediate", "ok": "Right: n comes out to 436,050 per arm. That is well over three times the size of Haldor's 120,000-shopper holdback, so a shift this small would slip straight past it.", "no": "Call power.t.test() with delta = 0.90, sd = 150, power = 0.8 and sig.level = 0.05, the same four arguments as the last two calls, just with delta changed to 0.90."}
::solution
```r
# Size a holdback for a smaller, 0.5 percent shift in quarterly revenue per shopper: $0.90 off the $180 baseline
n_0_5pct <- power.t.test(delta = 0.90, sd = 150, power = 0.8, sig.level = 0.05)$n
ceiling(n_0_5pct)
#> [1] 436050
```

436,050 shoppers per arm, more than three and a half times what the 120,000-shopper holdback holds. So no, this holdback cannot reliably catch a combined effect that small. Catching it would need a holdback several times the size, which is itself a real cost: that many shoppers would see none of the quarter's improvements at all.

=== step === concept
## References

- [Overlapping Experiment Infrastructure: More, Better, Faster Experimentation](https://doi.org/10.1145/1835804.1835810) - Tang, Agarwal, O'Brien and Meyer (2010), KDD. The layer and domain model this lesson's hashing and holdback both come from.
- [Trustworthy Online Controlled Experiments](https://experimentguide.com/) - Kohavi, Tang and Xu (2020), Cambridge University Press. Covers layered experimentation, interaction effects and long-term holdouts directly.
- [Focusing on the Long-term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583) - Hohnhold, O'Brien and Tang (2015), KDD. The long-term holdout that measures a portfolio's cumulative effect, the source behind this lesson's holdback.
- [Online Controlled Experiments at Large Scale](https://doi.org/10.1145/2487575.2488217) - Kohavi, Deng, Frasca, Walker, Xu and Pohlmann (2013), KDD. Scaling experimentation across many concurrent tests.

=== step === complete
## Recap: layers, collisions, and the holdback

You now have the full shape of how Haldor runs 150 experiments a quarter without them tripping over each other.

- Hashing each shopper into a layer-specific bucket, with its own salt per layer, keeps one experiment's arm assignment from leaking into another's. Checkout and Search's cross-tab came back at chi-squared 3.37, p = 0.066, exactly what independence looks like.
- Reusing a salt breaks that guarantee mechanically. Pricing copying Checkout's salt produced a zero cell and a chi-squared of 25,833, a signature no two genuinely different salts ever produce.
- Clean hashing is not the end of the story. Search's lift flipped from $1.49 under Checkout control to -$1.52 under Checkout treatment, a real interaction with t = -12.26, not noise.
- No single experiment's control group sees the combined effect of everything Haldor ships. A 120,000-shopper holdback, measured against an equal-sized comparison group, is sized to catch a 1% shift and comfortably catches a 2% one, though not something as small as 0.5%.

Next, there's the discipline of writing the analysis plan down before any data arrives.
