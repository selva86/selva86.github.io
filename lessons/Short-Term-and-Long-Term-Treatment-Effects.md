---
title: "Long-Term Effects Lesson 1: Short-Term and Long-Term Treatment Effects"
description: "Learn why a 1-week A/B lift diverges from steady-state results, distinguish fade-out, delayed build-up, and pull-forward, and track fixed cohorts in R."
post_type: LESSON
catalog_blurb: "Spot fade-out, delayed build-up, and pull-forward in cohort lifts."
curriculum_id: "3.90.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "1"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_prev: ""
course_next: "Novelty-and-Primacy-Effects.html"
target_minutes: "10"
---

=== step === cover
## Short-Term and Long-Term Treatment Effects

<img src="www/lesson-scenes/Short-Term-and-Long-Term-Treatment-Effects.webp" alt="A tall emerald Week 1 bar topped with a small folded kraft grocery bag, curving sharply downward across shrinking tan and amber blocks to a flat sliver." class="lesson-scene-img">

Pantrybell is a weekly grocery refill app for staples like coffee, oats, and soap. Last quarter, the team tested a Homepage Flash-Deal Banner on 4,000 households, splitting them evenly into treatment and control.

Week 1 looked like a clear win: 42.0% of treatment households placed an order, compared with 36.0% in control, a lift of **+6.0 percentage points (pp)**. Twelve weeks later, those exact same households ordered at 36.9% in treatment versus 36.1% in control, only **+0.8 pp**.

What happened to the other 5.2 percentage points, and how do you avoid pricing a feature on a Week 1 mirage?

=== step === concept
## Why a Fixed Cohort Matters

First, make sure your dashboard is actually following the same households so new sign-ups cannot hide a drop.

Suppose a dashboard averages every household active on the app each week, including brand-new sign-ups arriving after launch. Every newcomer sees the Flash-Deal Banner for the first time, gets that fresh Week 1 spike, and masks the fact that earlier households already tuned it out.

To see whether an effect actually lasts, you track a **fixed cohort**. Assign households to treatment or control once in Week 0, freeze who is in each group, and measure treatment minus control for those same households every week from Week 1 through Week 12.

| Week | Treatment order rate | Control order rate | Lift (pp) |
| --- | --- | --- | --- |
| Week 1 | 42.0% | 36.0% | +6.0 pp |
| Week 4 | 37.8% | 35.5% | +2.3 pp |
| Week 12 | 36.9% | 36.1% | +0.8 pp |

The control rate barely moves across the quarter (around 36%), so almost the entire slide from +6.0 pp to +0.8 pp happened inside the treatment group itself.

=== step === quiz
## Check: Spot the Fixed Cohort

Which measurement setup exposes whether a feature's effect fades over 12 weeks?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Keeping Week 0's randomized groups frozen and subtracting control from treatment each week removes new-user spikes and seasonal swings.", "no":"Mixing in new arrivals hides fade-out behind fresh Week 1 reactions, dropping the control group mixes up seasonal swings with the feature, and a bigger Week 1 sample still measures only Week 1."}
- Add new sign-ups into treatment and control every week so the sample grows.
- Freeze the Week 0 randomized households and compute treatment minus control each week.
- Compare the treatment group's Week 12 order rate directly to its Week 1 rate.
- Run a larger Week 1 test with 20,000 households instead of 4,000.
::hint Ask which design compares the exact same households across time while still controlling for weekly swings.

=== step === concept
## Compute Weekly Lift in R

Put Pantrybell's 12-week fixed cohort into a data frame named `banner`. Using `$` picks or creates a column, so subtracting `control_rate` from `treat_rate` gives the weekly percentage-point lift.

```r
# Compute weekly percentage-point lift for the Flash-Deal Banner cohort
week <- 1:12
banner <- data.frame(
  week = week,
  treat_rate = c(42.0, 40.2, 39.4, 37.8, 37.8, 37.2, 37.4, 36.7, 36.9, 37.1, 36.6, 36.9),
  control_rate = c(36.0, 35.8, 36.2, 35.5, 36.1, 35.9, 36.3, 35.7, 36.0, 36.2, 35.8, 36.1)
)
banner$lift_pp <- round(banner$treat_rate - banner$control_rate, 1)
print(banner)
#>    week treat_rate control_rate lift_pp
#> 1     1       42.0         36.0     6.0
#> 2     2       40.2         35.8     4.4
#> 3     3       39.4         36.2     3.2
#> 4     4       37.8         35.5     2.3
#> 5     5       37.8         36.1     1.7
#> 6     6       37.2         35.9     1.3
#> 7     7       37.4         36.3     1.1
#> 8     8       36.7         35.7     1.0
#> 9     9       36.9         36.0     0.9
#> 10   10       37.1         36.2     0.9
#> 11   11       36.6         35.8     0.8
#> 12   12       36.9         36.1     0.8
```

`round(..., 1)` trims tiny decimal artifacts from floating-point subtraction (like `0.799999999999997` instead of `0.8`). Week 1 starts at 6.0 pp, falls below half its peak by Week 4 (2.3 pp), and flattens near 0.8 to 0.9 pp in Weeks 9 through 12.

=== step === widget
## See the Banner Curve Flatten

Rows of numbers tell the story, but plotting every week side by side makes the drop immediate. Toggle between **line** (to see the slope flatten) and **bar** (to compare each week directly against Week 1). Click **Run** to redraw the chart in interactive R.

::widget chart-plotter {"data":[{"x":"W01","y":6.0},{"x":"W02","y":4.4},{"x":"W03","y":3.2},{"x":"W04","y":2.3},{"x":"W05","y":1.7},{"x":"W06","y":1.3},{"x":"W07","y":1.1},{"x":"W08","y":1.0},{"x":"W09","y":0.9},{"x":"W10","y":0.9},{"x":"W11","y":0.8},{"x":"W12","y":0.8}],"geoms":["line","bar"],"x":"week","y":"lift_pp","code":{"line":"ggplot(banner_plot, aes(week, lift_pp, group = 1)) +\n  geom_line() +\n  geom_point()","bar":"ggplot(banner_plot, aes(week, lift_pp)) +\n  geom_col()"}}

Notice how the biggest drop happens right after Week 1, while the final four weeks (`W09` to `W12`) form a nearly level shelf.

=== step === quiz
## Predict: Weeks 9 to 12 Average

Using `banner`, Weeks 9 through 12 have lifts of `0.9, 0.9, 0.8, 0.8`. Predict what this R expression returns when we filter to weeks 9 and above.

::predict {"correct":3, "gate":true, "code":"mean(banner$lift_pp[banner$week >= 9])", "ok":"Spot on! (0.9 + 0.9 + 0.8 + 0.8) / 4 = 0.85 pp, far below the 6.0 pp Week 1 headline and even below the 2.0 pp full-quarter average.", "no":"Check the four values inside Weeks 9 to 12: 0.9, 0.9, 0.8, and 0.8. Averaging them lands between 0.8 and 0.9, not at the Week 1 peak or the 12-week mean."}
- 6.0
- 2.0
- 0.85
- 0.8
::hint Only four rows satisfy `banner$week >= 9`: two values of 0.9 and two values of 0.8.

=== step === concept
## Three Ways Short and Long Term Diverge

The Flash-Deal Banner is only one way a 1-week test can mislead you. Over the same quarter, Pantrybell ran two more 12-week fixed-cohort experiments on the exact same weekly order-rate metric.

<img src="www/lesson-diagrams/Short-Term-and-Long-Term-Treatment-Effects/three-patterns.svg" alt="Three side-by-side line charts on a shared -5 to +8 percentage point scale comparing fade-out (+6.0 to +0.85), delayed build-up (+0.5 to +4.40), and pull-forward with sign reversal (+7.0 dipping to -4.0 and settling at -0.20)." class="lesson-diagram">

All three panels share the same vertical axis (`-5` to `+8 pp`), so you can compare their sizes honestly at a glance:

- **Fade-out** (Flash-Deal Banner): early excitement creates a tall Week 1 spike (+6.0 pp), then weekly lift shrinks toward a smaller positive floor (+0.85 pp, Weeks 9 to 12 average).
- **Delayed build-up** (Shared Restock List): Week 1 looks weak (+0.5 pp) because households need time to invite a partner and stock staples, then lift climbs steadily to +4.40 pp (Weeks 9 to 12 average).
- **Pull-forward / sign reversal** (Stock-Up Coupon): a two-for-one offer drives buyers to order early (+7.0 pp in Week 1). With full cupboards, they skip Weeks 3 to 7 (dipping to -4.0 pp). Pure pull-forward settles near 0 pp; here, shoppers also wait for future deals, pushing Weeks 9 to 12 to -0.20 pp.

=== step === quiz
## Check: Match Pattern to Mechanism

Match each 12-week curve to the everyday user behavior driving it.

::match {"gate":true, "prompt":"Pair each Pantrybell feature curve with its matching explanation.", "pairs":[["Banner: +6.0 pp fading to +0.85 pp","Early curiosity drops off, leaving a small real gain"],["Shared list: +0.5 pp climbing to +4.4 pp","Habit and setup take weeks before payoff peaks"],["Stock-up coupon: +7.0 pp dipping to -4.0 pp","Buyers shift future orders into Week 1, then skip"]],"ok":"Clean match! Reading the shape tells you why Week 1 moved, not just how big it looked.", "no":"Look at the direction over time: one shrinks yet stays positive, one climbs as users settle in, and one goes negative right after a big spike."}
::hint Ask which feature literally fills a household's cupboard so they have no reason to reorder next week.

=== step === concept
## Three Metrics to Read One Curve

One number cannot describe a changing curve. Whenever you track a fixed cohort, compute three numbers together:

- **Week 1 lift** (`lift_pp[1]`): the snapshot a 1-week A/B test actually sees.
- **Steady-state lift** (`mean(lift_pp[week >= 9])`): the average weekly lift once the curve flattens. Here we pick Weeks 9 to 12 by inspecting the chart; on a real product, you choose the window where the curve stops moving, not a fixed magic week.
- **Cumulative lift** (`sum(lift_pp)`): the total lift summed across all 12 weeks, measured in **pp-weeks**. Think of 100 households: a +6.0 pp lift for 1 week means 6 extra ordering households, so summing 12 weeks gives total extra orders per 100 households across the quarter.

<img src="www/lesson-diagrams/Short-Term-and-Long-Term-Treatment-Effects/three-metrics.svg" alt="Two 12-week bar charts on the same -5 to +8 pp scale comparing cumulative sums: Shared Restock List adds up to +38.4 pp-weeks above zero, while Stock-Up Coupon gains +9.0 in Weeks 1 to 2 and loses -12.6 in Weeks 3 to 12 for -3.6 pp-weeks net." class="lesson-diagram">

Summing individual weekly bars catches timing shifts immediately. The coupon's early +9.0 pp-weeks gain gets wiped out by -12.6 pp-weeks of skipped orders, leaving a **net loss of -3.6 pp-weeks**.

=== step === quiz
## Estimate the Cumulative Lift

Suppose a short 4-week stock-up coupon produces weekly lifts of `+5, +1, -3, -2` percentage points across Weeks 1 to 4. Slide to the 4-week cumulative lift.

::slider-guess {"gate":true, "min":-4, "max":12, "step":0.5, "start":6, "answer":1, "tol":0.5, "label":"4-week cumulative lift (pp-weeks)", "unit":" pp-weeks", "ok":"Exactly right! +5 + 1 = +6 in the first two weeks, minus 3 and 2 in the last two weeks, leaving only +1 pp-week net.", "no":"Add all four weeks including the negative signs: 5 + 1 + (-3) + (-2). Negative weeks cancel out early gains."}
::hint Combine the positive weeks (+5 and +1) first, then subtract the two negative weeks (-3 and -2).

=== step === concept
## Compare All Three Features in R

Now compute Week 1 lift, steady-state lift, and 12-week cumulative lift for all three Pantrybell features in one small script. `sum()` adds every number inside a vector, including negatives.

```r
# Compare Week 1, steady-state (W9-12), and 12-week cumulative lift
week <- 1:12
banner_lift <- c(6.0, 4.4, 3.2, 2.3, 1.7, 1.3, 1.1, 1.0, 0.9, 0.9, 0.8, 0.8)
list_lift   <- c(0.5, 1.0, 1.7, 2.5, 3.2, 3.7, 4.0, 4.2, 4.3, 4.4, 4.4, 4.5)
coupon_lift <- c(7.0, 2.0, -3.5, -4.0, -2.5, -1.0, -0.5, -0.3, -0.2, -0.2, -0.2, -0.2)

summary_df <- data.frame(
  feature = c("Banner", "Shared List", "Coupon"),
  week1_pp = c(banner_lift[1], list_lift[1], coupon_lift[1]),
  steady_pp = c(
    mean(banner_lift[week >= 9]),
    mean(list_lift[week >= 9]),
    mean(coupon_lift[week >= 9])
  ),
  cum_12w = c(sum(banner_lift), sum(list_lift), sum(coupon_lift))
)
print(summary_df)
#>       feature week1_pp steady_pp cum_12w
#> 1      Banner      6.0      0.85    24.4
#> 2 Shared List      0.5      4.40    38.4
#> 3      Coupon      7.0     -0.20    -3.6
```

Look at the complete ranking flip:

| Window | 1st place | 2nd place | 3rd place |
| --- | --- | --- | --- |
| Week 1 alone | Coupon (+7.0 pp) | Banner (+6.0 pp) | Shared List (+0.5 pp) |
| Weeks 9 to 12 steady state | Shared List (+4.40 pp) | Banner (+0.85 pp) | Coupon (-0.20 pp) |
| 12-week cumulative | Shared List (+38.4 pp-weeks) | Banner (+24.4 pp-weeks) | Coupon (-3.6 pp-weeks) |

A team deciding on Week 1 alone ships the worst feature, overpays for the runner-up, and kills the biggest long-term winner.

=== step === quiz
## Check: Spot the Ranking Reversal

Select every statement that is true based on the 12-week comparison table.

| Feature | Week 1 | steady_pp (W9-12) | cum_12w (pp-weeks) |
| --- | --- | --- | --- |
| Banner | +6.0 | +0.85 | +24.4 |
| Shared List | +0.5 | +4.40 | +38.4 |
| Coupon | +7.0 | -0.20 | -3.6 |

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Week 1 picked the losing coupon, while the quiet Shared Restock List won on both steady-state and cumulative lift.", "no":"Re-check the table: the banner settled positive (+0.85 pp), and the coupon proves a big Week 1 spike can still end negative."}
- Shipping on Week 1 alone picks the worst 12-week feature (the stock-up coupon).
- The banner lost all of its effect by Week 12 and ended negative.
- The shared list had the smallest Week 1 lift but the highest cumulative lift.
- A positive Week 1 lift guarantees a positive 12-week cumulative lift.
::hint Check both `steady_pp` and `cum_12w` for the Banner and the Coupon before finalizing your picks.

=== step === tryit
## Practice: Score the Shared Restock List

Now compute the Shared Restock List's numbers straight from its raw cohort rates in `list_df`. Fill both blanks:

1. Create `list_df$lift_pp` as treatment rate minus control rate.
2. Compute `steady_lift` as the mean lift across weeks 9 and above using `mean()` and logical subsetting.

```r
# Score Pantrybell's Shared Restock List fixed cohort
list_df <- data.frame(
  week = 1:12,
  treat_rate = c(36.6, 36.9, 37.7, 38.3, 39.4, 39.7, 39.9, 40.3, 40.3, 40.2, 40.6, 40.5),
  control_rate = c(36.1, 35.9, 36.0, 35.8, 36.2, 36.0, 35.9, 36.1, 36.0, 35.8, 36.2, 36.0)
)
list_df$lift_pp <- ____
steady_lift <- ____
c(week1 = list_df$lift_pp[1], steady = steady_lift)
```

::check {"regex":"^(?=[\\s\\S]*\\blist_df\\$lift_pp\\b)(?=[\\s\\S]*\\bsteady_lift\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steady_lift[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*steady_lift[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*list_df\\$lift_pp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*list_df\\$lift_pp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steady_lift[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blift_pp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*list_df\\$lift_pp[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*list_df\\$lift_pp[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:list_df\\$treat_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"treat_rate\"|\\x27treat_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*-[ \\t]*(?:list_df\\$control_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"control_rate\"|\\x27control_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*treat_rate[ \\t]*-[ \\t]*control_rate[ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:list_df\\$treat_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"treat_rate\"|\\x27treat_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*-[ \\t]*(?:list_df\\$control_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"control_rate\"|\\x27control_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*treat_rate[ \\t]*-[ \\t]*control_rate[ \\t]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?1[ \\t]*[)])|[(][ \\t]*(?:(?:(?:(?:list_df\\$treat_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"treat_rate\"|\\x27treat_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*-[ \\t]*(?:list_df\\$control_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"control_rate\"|\\x27control_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*treat_rate[ \\t]*-[ \\t]*control_rate[ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:list_df\\$treat_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"treat_rate\"|\\x27treat_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*-[ \\t]*(?:list_df\\$control_rate|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"control_rate\"|\\x27control_rate\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*treat_rate[ \\t]*-[ \\t]*control_rate[ \\t]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?1[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steady_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:list_df\\$lift_pp|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:list_df\\$week[ \\t]*>=[ \\t]*9|list_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:list_df\\$lift_pp|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)]|list_df[ \\t]*\\x5B[ \\t]*(?:list_df\\$week[ \\t]*>=[ \\t]*9|list_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*(?:(?:list_df\\$)?week[ \\t]*>=[ \\t]*9|(?:list_df\\$)?week[ \\t]*>[ \\t]*8)[ \\t]*[)]\\$lift_pp)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:lift_pp[ \\t]*\\x5B[ \\t]*(?:week[ \\t]*>=[ \\t]*9|week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12)[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*lift_pp[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:list_df\\$lift_pp|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:list_df\\$week[ \\t]*>=[ \\t]*9|list_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:list_df\\$lift_pp|list_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)]|list_df[ \\t]*\\x5B[ \\t]*(?:list_df\\$week[ \\t]*>=[ \\t]*9|list_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*(?:(?:list_df\\$)?week[ \\t]*>=[ \\t]*9|(?:list_df\\$)?week[ \\t]*>[ \\t]*8)[ \\t]*[)]\\$lift_pp)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*list_df[ \\t]*,[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:lift_pp[ \\t]*\\x5B[ \\t]*(?:week[ \\t]*>=[ \\t]*9|week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12)[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*lift_pp[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You reproduced the delayed build-up straight from raw order rates: +0.5 pp in Week 1 climbing to +4.4 pp in Weeks 9 to 12.", "no":"Subtract control_rate from treat_rate using list_df$, then pass list_df$lift_pp subsetted to weeks 9 and above into mean(). Keep both variable names exact and compute them from the columns."}
::hint For the first blank, reference both rate columns on `list_df` with `$` and put `treat_rate` first.
::hint For the second blank, subset `list_df$lift_pp` with square brackets keeping rows where `list_df$week >= 9`, and wrap it in `mean()`.
::solution
```r
# Score Pantrybell's Shared Restock List fixed cohort
list_df <- data.frame(
  week = 1:12,
  treat_rate = c(36.6, 36.9, 37.7, 38.3, 39.4, 39.7, 39.9, 40.3, 40.3, 40.2, 40.6, 40.5),
  control_rate = c(36.1, 35.9, 36.0, 35.8, 36.2, 36.0, 35.9, 36.1, 36.0, 35.8, 36.2, 36.0)
)
list_df$lift_pp <- list_df$treat_rate - list_df$control_rate
steady_lift <- mean(list_df$lift_pp[list_df$week >= 9])
c(week1 = list_df$lift_pp[1], steady = steady_lift)
```

=== step === concept
## Turning the Curve Into a Decision

Once you have the curve shape and its three metrics, map them to one of three concrete product actions:

| Decision | What the curve shows | Pantrybell example |
| --- | --- | --- |
| **Ship** | Flattened clearly above your upkeep cost, with positive steady-state and cumulative lift | Shared Restock List once stable near +4.40 pp |
| **Run a longer holdout** (keep the control group unexposed longer before launching) | Still climbing or still dropping; the weekly lift has not settled yet | Shared List at Week 2, or Banner at Week 3 |
| **Kill** | Flattened at zero or below, or negative cumulative lift with zero or negative steady state | Stock-Up Coupon (-0.20 pp steady, -3.6 pp-weeks) |

What about a **modest fade-out** like the Flash-Deal Banner (+0.85 pp steady state, +24.4 pp-weeks)? It is genuinely positive, so it is a cost judgment: keep it only if it is cheap to maintain, and never fund it as if it were a +6.0 pp win.

=== step === quiz
## Check: Order the Investigation Steps

Arrange these four steps in the order you run them before making a ship decision.

::reorder {"gate":true, "prompt":"Put the cohort tracking workflow in order from first step to last.", "ok":"You nailed the sequence: freeze the cohort first, measure weekly lift, read all three metrics, then decide.", "no":"Start by freezing the Week 0 cohort so new users do not distort the curve, and end with the ship, holdout, or kill decision."}
- Freeze the Week 0 randomized cohort so new sign-ups do not mask changes.
- Compute treatment minus control lift for every week.
- Compare Week 1, steady-state, and cumulative lift to classify the shape.
- Decide to ship, run a longer holdout, or kill based on the settled curve.
::hint You cannot summarize a weekly curve until you compute lift, and you cannot compute clean lift until the cohort is fixed.

=== step === concept
## Case Study: The Pre-Paid Staple Box

Pantrybell just ran one more test: a **Pre-Paid Staple Box** offering a small discount if a household orders two weeks of oats, coffee, and soap at once.

The team's 2-week dashboard looks great and they want to ship immediately:

| Week | Weekly lift (pp) |
| --- | --- |
| Week 1 | +5.2 pp |
| Week 2 | +2.8 pp |

Before approving the launch, you pull the full 12-week fixed-cohort data so you can score steady-state and cumulative lift yourself.

=== step === tryit
## Challenge: Score the Pre-Paid Staple Box

All 12 weekly lifts are already stored in `box_df$lift_pp`. Fill both blanks:

1. Compute `steady_lift` as the mean lift for weeks 9 and above.
2. Compute `cum_lift` as the 12-week sum across all rows of `box_df$lift_pp`.

```r
# Evaluate the Pre-Paid Staple Box across 12 weeks
box_df <- data.frame(
  week = 1:12,
  lift_pp = c(5.2, 2.8, -1.8, -3.4, -2.6, -1.4, -0.8, -0.4, -0.3, -0.3, -0.2, -0.2)
)
steady_lift <- ____
cum_lift <- ____
c(week1 = box_df$lift_pp[1], steady = steady_lift, total = cum_lift)
```

::check {"regex":"^(?=[\\s\\S]*\\bsteady_lift\\b)(?=[\\s\\S]*\\bcum_lift\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steady_lift[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*steady_lift[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cum_lift[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cum_lift[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steady_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:box_df\\$week[ \\t]*>=[ \\t]*9|box_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)]|box_df[ \\t]*\\x5B[ \\t]*(?:box_df\\$week[ \\t]*>=[ \\t]*9|box_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:(?:box_df\\$)?week[ \\t]*>=[ \\t]*9|(?:box_df\\$)?week[ \\t]*>[ \\t]*8)[ \\t]*[)]\\$lift_pp)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:lift_pp[ \\t]*\\x5B[ \\t]*(?:week[ \\t]*>=[ \\t]*9|week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12)[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*lift_pp[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*\\x5B[ \\t]*(?:box_df\\$week[ \\t]*>=[ \\t]*9|box_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)]|box_df[ \\t]*\\x5B[ \\t]*(?:box_df\\$week[ \\t]*>=[ \\t]*9|box_df\\$week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12|c[ \\t]*[(][ \\t]*9[ \\t]*,[ \\t]*10[ \\t]*,[ \\t]*11[ \\t]*,[ \\t]*12[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:(?:box_df\\$)?week[ \\t]*>=[ \\t]*9|(?:box_df\\$)?week[ \\t]*>[ \\t]*8)[ \\t]*[)]\\$lift_pp)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:lift_pp[ \\t]*\\x5B[ \\t]*(?:week[ \\t]*>=[ \\t]*9|week[ \\t]*>[ \\t]*8|9[ \\t]*:[ \\t]*12)[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*lift_pp[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?4[ \\t]*[)])[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cum_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)(?:[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*12[ \\t]*\\x5D)?|box_df[ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*12[ \\t]*)?,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*lift_pp(?:[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*12[ \\t]*\\x5D)?[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:box_df\\$lift_pp|box_df\\x5B[ \\t]*\\x5B[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)(?:[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*12[ \\t]*\\x5D)?|box_df[ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*12[ \\t]*)?,[ \\t]*(?:\"lift_pp\"|\\x27lift_pp\\x27)[ \\t]*\\x5D)[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)]|with[ \\t]*[(][ \\t]*box_df[ \\t]*,[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*lift_pp(?:[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*12[ \\t]*\\x5D)?[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*)?[)][ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great catch! Run it and look at those numbers: Week 1 is +5.20 pp, steady state is -0.25 pp, and the 12-week cumulative total is -3.40 pp-weeks.", "no":"Use mean() on box_df$lift_pp subsetted to weeks 9 and above for steady_lift, and sum() on the full box_df$lift_pp vector for cum_lift."}
::hint Subset `box_df$lift_pp` with `box_df$week >= 9` inside `mean()` for the first blank.
::hint Pass the entire `box_df$lift_pp` column to `sum()` without subsetting for the second blank.
::solution
```r
# Evaluate the Pre-Paid Staple Box across 12 weeks
box_df <- data.frame(
  week = 1:12,
  lift_pp = c(5.2, 2.8, -1.8, -3.4, -2.6, -1.4, -0.8, -0.4, -0.3, -0.3, -0.2, -0.2)
)
steady_lift <- mean(box_df$lift_pp[box_df$week >= 9])
cum_lift <- sum(box_df$lift_pp)
c(week1 = box_df$lift_pp[1], steady = steady_lift, total = cum_lift)
```

=== step === quiz
## Check: What Should Pantrybell Do?

Your R output for the Pre-Paid Staple Box showed `week1 = 5.20`, `steady = -0.25`, and `total = -3.40`. What is the right call?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right! The two-week spike just pulled orders forward, then dipped negative and ended at -3.40 pp-weeks net. Kill it and keep your margin.", "no":"Look at both steady state (-0.25 pp) and the 12-week total (-3.40 pp-weeks). The curve already flattened below zero, so shipping loses orders and waiting longer will not rescue a settled negative effect."}
- Ship it immediately because Weeks 1 and 2 were both strongly positive.
- Run a longer holdout because the weekly lift is still climbing steadily.
- Kill it because pull-forward flipped both steady-state and cumulative lift negative.
::hint Check the sign of `steady` and `total`, and notice whether Weeks 9 to 12 (`-0.3, -0.3, -0.2, -0.2`) are climbing or already nearly flat.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://experimentguide.com/). Cambridge University Press.
- Hohnhold, H., O'Brien, D., and Tang, D. (2015). [Focusing on the Long-term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583). Proceedings of KDD 2015.
- Kohavi, R., Deng, A., Longbotham, R., and Xu, Y. (2014). [Seven Rules of Thumb for Web Site Experimenters](https://doi.org/10.1145/2623330.2623341). Proceedings of KDD 2014.
- Dmitriev, P., Gupta, S., Kim, D. W., and Vaz, G. (2017). [A Dirty Dozen: Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments](https://doi.org/10.1145/3097983.3098024). Proceedings of KDD 2017.

=== step === complete
## Lesson Complete

You can now spot the three ways a Week 1 A/B lift diverges from a 12-week steady state: **fade-out**, **delayed build-up**, and **pull-forward / sign reversal**. Using R, you tracked a fixed cohort week by week and combined Week 1, steady-state, and cumulative lift to decide whether to ship, run a longer holdout, or kill a feature.

Next lesson digs into why a cohort's lift moves over time by separating new and returning users.
