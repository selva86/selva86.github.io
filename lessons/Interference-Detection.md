---
title: "Interference and Network Effects Lesson 5: Interference Detection"
catalog_blurb: "Spot spillover your A/B test never ruled out, using data you already collected."
description: "RideNow's RideCredit waiver shows a clean 2.04-minute win, until a reshuffle test exposes the shared driver pool leaking into the control riders' result."
keywords: "interference detection, permutation test, exposure gap, SUTVA violation, randomization inference, null distribution, p-value, zone-level exposure, A/B testing, experiment design"
post_type: "LESSON"
curriculum_id: "3.60.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "5"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_next: "Interference-Quiz.html"
course_prev: "Geo-Experiments.html"
---

=== step === cover
## Interference Detection

Today let's understand interference detection: how to look at an experiment that has already finished, with no further data to collect, and test it for spillover nobody could see while it was live.

RideNow is a ride-hailing app. It tests RideCredit, a waiver on the wait-time fee, on 6,000 riders. Each rider is assigned individually, 50/50, to get RideCredit or not, across 30 local zones of 200 riders each, and every zone draws its rides from one shared pool of drivers.

Here is the headline result once the test ends.

```r
# Compare RideCredit's treated and control riders' mean wait time
set.seed(42)
n <- 6000
n_zones <- 30
zone_size <- 200

treat <- rbinom(n, 1, 0.5)                                    # 1 = got RideCredit, 0 = did not
zone  <- sample(rep(1:n_zones, each = zone_size))              # 200 riders in each of the 30 zones

zone_treat_count <- tapply(treat, zone, sum)                   # RideCredit riders per zone
exposure <- (zone_treat_count[zone] - treat) / (zone_size - 1) # share of OTHER zone mates who got RideCredit

wait <- 8 - 2 * treat + 4 * exposure + rnorm(n, 0, 1.5)         # minutes waited

treated_mean <- mean(wait[treat == 1])
control_mean <- mean(wait[treat == 0])

cat("treated riders waited:", round(treated_mean, 2), "minutes\n")
cat("control riders waited:", round(control_mean, 2), "minutes\n")
cat("gap                  :", round(treated_mean - control_mean, 2), "minutes\n")
cat("p-value              :", format.pval(t.test(wait[treat == 1], wait[treat == 0])$p.value, digits = 2), "\n")
#> treated riders waited: 7.99 minutes
#> control riders waited: 10.03 minutes
#> gap                  : -2.04 minutes
#> p-value              : <2e-16 
```

Riders who got RideCredit waited 7.99 minutes on average. Riders who did not waited 10.03 minutes, a gap of 2.04 minutes, and the p-value is below .001. On these numbers alone, RideCredit looks like a clear win.

The bar chart puts those two numbers side by side.

::widget chart-plotter {"data":[{"x":"Treated (RideCredit)","y":7.99},{"x":"Control","y":10.03}],"x":"arm","y":"wait_minutes","geoms":["bar"]}

Treated riders sit near 7.99 minutes, control riders near 10.03, and the gap between the two bars is RideCredit's apparent 2.04-minute edge.

But all 30 of these zones pull their rides from the SAME shared pool of drivers. A control rider's wait might depend on more than just their own RideCredit status. It might also depend on how many of their 199 zone mates got it. That possibility is what RideNow needs to check before trusting the 2.04-minute number.

=== step === concept
## What interference would mean for RideCredit's result

Every test like this one leans on a quiet assumption called SUTVA, short for the Stable Unit Treatment Value Assumption. Stripped of the acronym, it says one simple thing: a rider's own wait time should depend only on whether THAT rider got RideCredit, and on nothing about anyone else's assignment.

RideCredit riders book rides more often, since a shorter wait makes the app more worth opening right then. Every one of those extra bookings draws on the SAME pool of drivers that a zone's control riders are also waiting on. So a control rider's own wait time could end up depending on how many of their 199 zone mates got RideCredit, not just on their own, always-off, status. If that is happening, SUTVA has failed, and statisticians call this kind of failure **interference**.

When interference is present, a plain treated-versus-control comparison no longer measures what it looks like it measures. RideNow's 7.99-against-10.03 result was measured while every control rider still had a mostly full local driver pool to draw on. Roll RideCredit out to every rider, and there is no low-exposure control left anywhere to make that comparison against. So before trusting the 2.04-minute gain, RideNow needs to check whether its own zones already show signs of exactly this kind of interference.

=== step === concept
## Each zone's RideCredit share, and why it isn't exactly 50%

RideNow assigned RideCredit to each of the 6,000 riders individually, by an independent coin flip, 50/50. It never set out to control how many RideCredit riders land in any one zone. So the SHARE of RideCredit riders inside each 200-rider zone is itself a draw from chance, and 200 independent coin flips do not always split exactly 100 against 100.

Press Run to compute each zone's realized RideCredit share, and see how far from 50% chance alone pushes it.

```r
# Each zone's realized RideCredit share, from pure chance in a 50/50 assignment
zone_share <- round(100 * zone_treat_count / zone_size, 1)
cat("lowest zone share :", min(zone_share), "%\n")
cat("highest zone share:", max(zone_share), "%\n")
#> lowest zone share : 44.5 %
#> highest zone share: 57.5 %
```

Across the 30 zones, the RideCredit share ranges from about 44% to 58%, even though every rider's own chance of getting it was exactly 50%. Some zones ended up with a few more RideCredit riders than others purely by chance. That chance variation is exactly what the next step uses to test for interference.

=== step === concept
## The test: compare control riders by their zone's exposure

Here is the test. Look ONLY at the 2,970 riders who did not get RideCredit. Every one of them has the exact same own status: no RideCredit, for all 2,970 of them. So if SUTVA holds, and a rider's wait only depends on their OWN status, none of these 2,970 riders' wait times should depend even a little on how many of their zone mates got RideCredit. Their own status never changes, so there is nothing for it to depend on.

Split the 30 zones into the 15 with the highest RideCredit share and the 15 with the lowest, and compare the control riders' wait times in each half.

```r
# Split the 30 zones by RideCredit share, then compare control riders only
ord <- order(zone_treat_count / zone_size)
lo_zones <- ord[1:15]
hi_zones <- ord[16:30]
ctrl <- treat == 0

hi_ctrl_mean <- mean(wait[ctrl & zone %in% hi_zones])
lo_ctrl_mean <- mean(wait[ctrl & zone %in% lo_zones])

cat("control riders, higher-share zones:", round(hi_ctrl_mean, 2), "minutes\n")
cat("control riders, lower-share zones :", round(lo_ctrl_mean, 2), "minutes\n")
cat("gap                               :", round(hi_ctrl_mean - lo_ctrl_mean, 2), "minutes\n")
#> control riders, higher-share zones: 10.16 minutes
#> control riders, lower-share zones : 9.92 minutes
#> gap                               : 0.24 minutes
```

Control riders in the higher-share zones waited 10.16 minutes on average. Control riders in the lower-share zones waited 9.92 minutes, a gap of 0.24 minutes. Under SUTVA, this gap should be zero, since none of these riders' own status ever changed. A gap this size is exactly the kind of signal that says a control rider's wait does depend on their zone mates' RideCredit status after all.

=== step === quiz
## Quick check: why only control riders?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Control riders are easier to re-contact after the test ends, so their wait times are more reliable to work with. ::no
- Every control rider shares the exact same own status, so any real difference tied to zone exposure can only be coming from other riders' RideCredit, which directly tests whether SUTVA holds. ::ok Right. Control riders' own status never varies, so the only thing left that could move their wait time is their zone mates' RideCredit, which is precisely what SUTVA says should not matter.
- There happen to be more control riders than treated riders, so the test needs the larger sample to work at all. ::no

=== step === widget
## Why the naive standard error on that gap can't be trusted

Before trusting that 0.24-minute gap at all, there is a problem to deal with first: is 0.24 even a big enough gap to take seriously, given the noise in a comparison like this? Answering that needs a standard error. But riders inside the same zone share the SAME local driver pool and the SAME local noise: a quiet night in one zone slows down everyone in it a little, treated or control alike. That makes riders inside one zone move together, correlated, rather than behaving like 2,970 independent pieces of information. A standard error that assumes independence will understate how uncertain this comparison really is.

The widget below runs the same kind of problem on its own generic clusters, not RideNow's data. Call each of its "clusters" a RideNow "zone," and each "observation" inside one a rider in it.

::widget cluster-icc-sim {}

Drag the slider up from zero, the point where riders inside a zone move completely independently of each other. The ordinary standard error barely moves, while the cluster-aware ones climb to match the estimate's real spread, computed directly from the simulation.

RideNow's 30 zones work the same way. Before trusting 0.24 minutes as real, or dismissing it as noise, the gap needs a standard error that accounts for this zone-level correlation, not a naive one that treats every rider as a fresh, independent piece of information.

=== step === concept
## Building a null distribution from the launch's own randomization

Instead of trying to compute the right standard error from a formula, RideNow can get an honest one directly from its own randomization. Here is the idea. RideCredit was handed out by a coin flip, 50/50, to each of the 6,000 riders. Reshuffle those exact same labels, 3,030 RideCredit and 2,970 not, onto the same 6,000 riders, completely at random. Under this reshuffle, whatever gap turns up between the higher-share and lower-share control groups has nothing to do with any real spillover. It is pure luck, since the labels were just randomly reassigned.

Do this 2,000 times. Each time: reshuffle the labels, recompute which zones now count as higher-share and which count as lower-share UNDER THAT reshuffle, then recompute the gap using the REAL wait times already measured, which never change.

```r
# Reshuffle the real treatment labels 2,000 times to build an honest null distribution
observed_gap <- hi_ctrl_mean - lo_ctrl_mean
set.seed(42)
n_perm <- 2000
perm_gap <- numeric(n_perm)
for (i in 1:n_perm) {
  treat_p <- sample(treat)                                     # same 3,030 / 2,970 split, new riders
  ztc_p <- tapply(treat_p, zone, sum)
  ord_p <- order(ztc_p / zone_size)
  lo_p <- ord_p[1:15]
  hi_p <- ord_p[16:30]
  ctrl_p <- treat_p == 0
  perm_gap[i] <- mean(wait[ctrl_p & zone %in% hi_p]) - mean(wait[ctrl_p & zone %in% lo_p])
}

cat("null distribution sd        :", round(sd(perm_gap), 3), "minutes\n")
cat("reshuffles reaching 0.24+   :", sum(abs(perm_gap) >= observed_gap), "out of", n_perm, "\n")
#> null distribution sd        : 0.064 minutes
#> reshuffles reaching 0.24+   : 1 out of 2000 
```

Across these 2,000 reshuffles, the gap's standard deviation is 0.064 minutes, and only 1 of the 2,000 reaches a gap as large as the real 0.24 minutes. That 0.064 is the honest, assumption-free standard error this comparison needed, built directly from the experiment's own randomization rather than from a formula that assumes independence.

=== step === widget
## Reading the standardized gap off the null distribution

Divide the real 0.24-minute gap by that 0.064-minute standard deviation, and it sits about 3.7 standard deviations out from zero. On a standard normal curve, a value that far out is rare enough to read directly as a p-value.

::widget null-distribution {"tails": 2, "max": 4, "start": 3.74, "label": "standardized exposure gap"}

Reading the marker at 3.74 off this curve gives a two-sided p-value of about 0.0002, close to the direct reshuffle result: only 1 reshuffle out of 2,000 reached a gap this large. Both routes agree. A gap this size is far too rare to blame on chance alone.

=== step === concept
## What a positive detection result tells you, and what it doesn't

So the detection test says RideNow's zones DO show interference: a control rider's wait depends measurably on how much RideCredit their zone mates got, not only on their own status. What does that mean for the 2.04-minute headline result?

That 7.99-against-10.03 comparison was measured while every control rider still had a mostly full local driver pool, since at most 58% of any one zone got RideCredit. Roll RideCredit out to every rider, and there is no low-exposure control left anywhere. Every rider in every zone would be drawing on a pool where everyone else also has RideCredit. The 2.04-minute number describes a world that a full rollout would not recreate.

The detection test itself does not say how big the real, full-rollout effect would be. It only says the headline number needs caution before anyone acts on it as it stands. Sizing the true effect under a full rollout is a separate piece of work, for a separate day.

=== step === quiz
## Quick check: putting the detection test together

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Split the control riders by their zone's RideCredit exposure, build an honest null distribution by reshuffling the real randomization, and check whether the observed gap sits far out in that distribution. ::ok Right. That is the whole chain: an exposure-based split among riders whose own status never varies, an assumption-free null distribution from the experiment's own randomization, and a gap far enough into that distribution's tail to call it real.
- Since the naive two-sample test on the headline comparison already returned p below .001, no further check for interference is needed. ::no
- Because the headline comparison came back statistically significant, SUTVA must already be holding, since a broken assumption would have kept the result from being significant. ::no

=== step === tryit
## Your turn: run the exposure-gap test yourself

RideNow runs the same setup again on a fresh pull of riders: 6,000 riders, 30 zones of 200, the same formula. `treat_m`, `zone_m` and `wait_m` are already built for you below, along with `hi_zones_m` and `lo_zones_m`, the 15 highest-share and 15 lowest-share zones, and `ctrl_m`, which marks the control riders.

Compute the mean wait for control riders in the higher-share zones, then the mean wait for control riders in the lower-share zones.

```r
# ride_mini: a second, freshly seeded 6,000-rider, 30-zone pull, same formula as RideNow's real launch
set.seed(103)
n <- 6000
n_zones <- 30
zone_size <- 200

treat_m <- rbinom(n, 1, 0.5)
zone_m  <- sample(rep(1:n_zones, each = zone_size))
ztc_m   <- tapply(treat_m, zone_m, sum)
exposure_m <- (ztc_m[zone_m] - treat_m) / (zone_size - 1)
wait_m  <- 8 - 2 * treat_m + 4 * exposure_m + rnorm(n, 0, 1.5)

ord_m <- order(ztc_m / zone_size)
lo_zones_m <- ord_m[1:15]
hi_zones_m <- ord_m[16:30]
ctrl_m <- treat_m == 0

# Compute the mean wait for control riders in the higher-share zones: hi_mean_m.
# Then the mean wait for control riders in the lower-share zones: lo_mean_m.
# Two lines. Press Check when you have them.
```
::check {"regex": "hi_mean_m\\s*<-\\s*mean[(]wait_m[^)]*hi_zones_m[^)]*[)][\\s\\S]*lo_mean_m\\s*<-\\s*mean[(]wait_m[^)]*lo_zones_m[^)]*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: 10.18 minutes against 9.97, a gap of 0.22 minutes. Same test, same formula, a new seed, and the same kind of gap shows up again.", "no": "Write hi_mean_m as mean(wait_m[ctrl_m & zone_m %in% hi_zones_m]), then lo_mean_m the same way with lo_zones_m in place of hi_zones_m."}
::solution
```r
# Compute both control-group means, then the gap between them
hi_mean_m <- mean(wait_m[ctrl_m & zone_m %in% hi_zones_m])
lo_mean_m <- mean(wait_m[ctrl_m & zone_m %in% lo_zones_m])

round(c(higher_share_zones = hi_mean_m, lower_share_zones = lo_mean_m, gap = hi_mean_m - lo_mean_m), 2)
#> higher_share_zones  lower_share_zones                gap 
#>              10.18               9.97               0.22 
```

=== step === concept
## References

- [Comment on "Randomization Analysis of Experimental Data: The Fisher Randomization Test"](https://doi.org/10.2307/2287653) - Rubin, D.B. (1980), Journal of the American Statistical Association, 75(371), 591-593. The source of SUTVA, the no-interference assumption a positive detection result shows has failed.
- [Exact P-values for Network Interference](https://doi.org/10.1080/01621459.2016.1241178) - Athey, S., Eckles, D., and Imbens, G.W. (2018), Journal of the American Statistical Association, 113(521), 230-240. The randomization-test logic behind the exposure-gap test above.
- [Estimating Average Causal Effects Under General Interference, with Application to a Social Network Experiment](https://doi.org/10.1214/16-AOAS1005) - Aronow, P.M., and Samii, C. (2017), Annals of Applied Statistics, 11(4), 1912-1947.
- [Design and Analysis of Experiments in Networks: Reducing Bias from Interference](https://doi.org/10.1515/jci-2015-0021) - Eckles, D., Karrer, B., and Ugander, J. (2017), Journal of Causal Inference, 5(1).
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., and Xu, Y. (2020), Cambridge University Press. Covers interference and randomization-based detection tests in the broader context of controlled experiments.

=== step === complete
## Testing a finished experiment for interference

RideNow never had to run a second experiment to catch this. Exposure built from each zone's own RideCredit share, a comparison restricted to control riders whose own status never varied, and an honest null distribution built from the real randomization it already ran: that was enough to show the 2.04-minute headline result was measured in a world a full rollout would not recreate.

Next comes a short quiz covering this section.
