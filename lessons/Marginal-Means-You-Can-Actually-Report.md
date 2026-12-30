---
title: "ANOVA and Multiple Comparisons Lesson 8: Estimated Marginal Means"
description: "Diagnose unbalanced-design reversals and compute estimated marginal means, standard errors, and simple effects in base R."
catalog_blurb: "Compute adjusted group means and fair comparisons under unbalanced designs"
post_type: "LESSON"
curriculum_id: "4.50.8"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "8"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "When-False-Discovery-Rate-Beats-Bonferroni.html"
course_next: ""
lesson_access: "pro"
target_minutes: "14"
webr: true
mathjax: true
---

=== step === cover
## Estimated Marginal Means

<img src="www/lesson-scenes/Marginal-Means-You-Can-Actually-Report.webp" alt="A balance scale tipped steeply left where a small emerald parcel sits atop jagged kraft hill blocks, while a slightly larger amber parcel rests high on a thin flat city tile" class="lesson-scene-img">

Your logistics team logged 60 parcel deliveries across three couriers (Swift, Metro, and Harbor), with 20 deliveries per courier.

On the weekly summary, Harbor averages **33.2 minutes** per delivery, Metro averages **40.0 minutes**, and Swift averages **42.7 minutes**, putting Swift last by 9.5 minutes.

Then you open the route log: 16 of Swift's 20 deliveries went to slow Rural stops, while 16 of Harbor's 20 stayed on fast City streets.

How do you compare couriers on the same route mix instead of punishing the one given harder trips?

=== step === concept
## Inside Each Zone, the Winner Flips

Before trusting a single summary table, split these **Week 1** deliveries by both `courier` and `zone`. We build the Week 1 courier dataset inline here so you can inspect the counts, raw averages, and within-zone cell averages side by side.

```r
# Build Week 1 unbalanced courier deliveries and compare raw vs cell means
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
table(couriers$courier, couriers$zone)
#>         
#>          City Rural
#>   Swift     4    16
#>   Metro    10    10
#>   Harbor   16     4
round(tapply(couriers$minutes, couriers$courier, mean), 2)
#>  Swift  Metro Harbor 
#>  42.74  39.99  33.20 
round(tapply(couriers$minutes, list(couriers$courier, couriers$zone), mean), 2)
#>         City Rural
#> Swift  19.58 48.52
#> Metro  25.82 54.16
#> Harbor 27.62 55.52
```

The counts table exposes the skew: `Swift` ran **4 City / 16 Rural**, `Metro` ran **10 City / 10 Rural**, and `Harbor` ran **16 City / 4 Rural**.

Inside `City`, `Swift` is fastest at **19.58 minutes**, beating `Metro` (25.82) and `Harbor` (27.62). Inside `Rural`, `Swift` is fastest again at **48.52 minutes**, beating `Metro` (54.16) and `Harbor` (55.52).

Yet the raw averages (**42.74** for `Swift`, **39.99** for `Metro`, and **33.20** for `Harbor`) rank `Swift` dead last.

=== step === concept
## Why Equal Totals Still Mislead

Every courier ran exactly 20 deliveries, so the summary looked balanced. The imbalance lives inside `zone`, which creates **confounding by unbalanced cell counts**: route difficulty is tangled up with courier identity.

Harbor's raw average of `33.20` blends 80% fast `City` runs with 20% slow `Rural` runs (`0.80 * 27.62 + 0.20 * 55.52 = 33.20`). Giving each zone an equal 50/50 weight computes a **marginal mean** across `zone`:

- `Swift`: `(19.58 + 48.52) / 2 = 34.05` minutes
- `Metro`: `(25.82 + 54.16) / 2 = 39.99` minutes
- `Harbor`: `(27.62 + 55.52) / 2 = 41.57` minutes

<img src="www/lesson-diagrams/Marginal-Means-You-Can-Actually-Report/raw-vs-emm-reversal.svg" alt="Two-panel Cleveland dot plot comparing raw delivery averages against equal-weight 50-50 averages for Swift, Metro, and Harbor" class="lesson-diagram">

That simple swap flips the winner from `Harbor` (by 9.5 minutes) to `Swift` (by 7.5 minutes).

=== step === quiz
## Quick Check: Predict a Raw Average

Suppose a fourth courier, `Atlas`, averages `22` minutes in `City` and `52` minutes in `Rural`. It completed `18` `City` deliveries and `2` `Rural` deliveries.

::predict {"correct":1, "gate":true, "code":"mean(c(rep(22, 18), rep(52, 2)))", "ok":"Yes. Ninety percent of the runs are City (22 min) and ten percent are Rural (52 min), so 0.9(22) + 0.1(52) = 25 minutes, far faster than the equal-weight mean of 37 minutes.", "no":"Look at the mix: 18 of 20 trips (90%) are City at 22 minutes, and only 2 of 20 (10%) are Rural at 52 minutes. The raw average sits much closer to 22 than to 52."}
- 25 minutes
- 37 minutes
- 49 minutes
::hint Multiply each cell mean by its share of the 20 runs: 18/20 = 0.9 and 2/20 = 0.1.
::hint An equal-weight average would be (22 + 52) / 2 = 37 minutes, not the raw average.

=== step === concept
## Fit the Model Before Averaging

Averaging raw cell means directly works on this clean example, yet it has two weak spots in real projects. Small cells like Swift's 4 `City` runs vary noisily (and an empty cell breaks raw averaging completely).

When the gap between couriers stays steady across both zones, an additive linear model gains precision by estimating one shared zone penalty across all 60 rows. First check whether an interaction term actually helps.

```r
# Test whether courier gaps change between City and Rural routes
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
fit_int <- lm(minutes ~ courier * zone, data = couriers)
anova(fit_add, fit_int)
#> Analysis of Variance Table
#> 
#> Model 1: minutes ~ courier + zone
#> Model 2: minutes ~ courier * zone
#>   Res.Df    RSS Df Sum of Sq      F Pr(>F)
#> 1     56 452.77                           
#> 2     54 451.01  2    1.7649 0.1057 0.8999
```

Adding the interaction lowers residual sum of squares by only `1.76` (`F = 0.11`, `p = 0.90`). With no sign that zone changes the gaps between couriers, `fit_add` is a solid model to average over.

=== step === concept
## Build an Equal-Weight Reference Grid

Instead of predicting back onto the 60 unbalanced rows, ask the fitted model to predict onto one row per factor combination. `expand.grid()` builds every unique pairing of factor levels: here 3 couriers times 2 zones gives 6 balanced rows.

<img src="www/lesson-diagrams/Marginal-Means-You-Can-Actually-Report/reference-grid.webp" alt="A slate sorting tray divided into three columns and two rows, holding one emerald green, one pale-slate taped, and one ochre amber parcel on flat city pavement tiles in the top row and on jagged kraft hill blocks in the bottom row" data-caption="An equal-weight reference grid gives each courier one flat City slot and one rugged Rural slot, regardless of raw trip counts." class="lesson-intuition-img">

```r
# Build a 6-row reference grid and average model predictions per courier
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
grid <- expand.grid(courier = levels(couriers$courier), zone = levels(couriers$zone))
grid$pred <- predict(fit_add, newdata = grid)
data.frame(grid[, c("courier", "zone")], pred = round(grid$pred, 2))
#>   courier  zone  pred
#> 1   Swift  City 20.02
#> 2   Metro  City 25.80
#> 3  Harbor  City 27.52
#> 4   Swift Rural 48.41
#> 5   Metro Rural 54.18
#> 6  Harbor Rural 55.91
round(tapply(grid$pred, grid$courier, mean), 2)
#>  Swift  Metro Harbor 
#>  34.22  39.99  41.72
```

Notice we keep `grid$pred` unrounded before calling `tapply()`, rounding only for display. Those three averages (**34.22**, **39.99**, **41.72**) are **Estimated Marginal Means (EMMs)**, also called least-squares means.

They sit close to the equal-weight averages of the raw cell means (`34.05`, `39.99`, `41.57`) because the interaction is tiny, while borrowing strength across all 60 deliveries.

=== step === quiz
## Check the Vocabulary

Fill in the two terms behind this adjustment workflow.

::fill-blank {"gate":true, "prompt":"An equal-weight ___ has one row per courier and zone combination, regardless of how many observed trips landed in each cell. Averaging the fitted model predictions for each courier across those rows gives ___.", "blanks":["reference grid","estimated marginal means"], "bank":["reference grid","estimated marginal means","raw group totals","sum of squared residuals"], "ok":"Spot on. The reference grid holds every cell equally (6 rows here), and averaging model predictions over it produces the estimated marginal means.", "no":"Think about the two pieces: first we build the balanced 6-row table of factor combinations, and then we average the model predictions per courier."}
::hint The first blank is the 6-row table created by expand.grid().
::hint The second blank is the formal name for the model-adjusted averages (EMMs).

=== step === tryit
## Try It: Build the Reference Grid and EMMs

The Week 1 `couriers` frame and additive model `fit_add` are ready in the editor. Fill in the three blanks to build the 6-row `grid` with `expand.grid()`, store unrounded predictions in `grid$pred` with `predict()`, and average them per courier with `tapply()`.

```r
# Build Week 1 unbalanced courier deliveries and fit the additive model
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)

# Complete the three lines below to compute the equal-weight EMMs
grid <- expand.grid(____)
grid$pred <- predict(____)
emms <- tapply(____)
round(emms, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(grid|grid\\$pred|emms)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:grid\\$pred[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bgrid\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*grid[ \\t]*(?:<-|=)(?![=])|emms[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bgrid\\$pred\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*grid\\$pred[ \\t]*(?:<-|=)(?![=])|emms[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bgrid\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*grid[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grid(?:\\$(?:courier|zone)|(?:\\$(?:pred|courier|zone))?\\x5B[^\\]\\n]*\\x5D)[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grid[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:base::)?expand\\.grid[ \\t]*[(][ \\t]*(?:(?:stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*)?courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])[ \\t]*,[ \\t]*zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])(?:[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T))?|(?:stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*)?zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])[ \\t]*,[ \\t]*courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])(?:[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T))?|courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])|zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)]))[ \\t]*[)][ \\t]*[)]|(?:base::)?expand\\.grid[ \\t]*[(][ \\t]*(?:(?:stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*)?courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])[ \\t]*,[ \\t]*zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])(?:[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T))?|(?:stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*)?zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])[ \\t]*,[ \\t]*courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])(?:[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T))?|courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)])[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])|zone[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?zone[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"City\"|'City')[ \\t]*,[ \\t]*(?:\"Rural\"|'Rural')[ \\t]*[)])[ \\t]*,[ \\t]*stringsAsFactors[ \\t]*=[ \\t]*(?:FALSE|F|TRUE|T)[ \\t]*,[ \\t]*courier[ \\t]*=[ \\t]*(?:levels[ \\t]*[(][ \\t]*(?:couriers\\$)?courier[ \\t]*[)]|c[ \\t]*[(][ \\t]*(?:\"Swift\"|'Swift')[ \\t]*,[ \\t]*(?:\"Metro\"|'Metro')[ \\t]*,[ \\t]*(?:\"Harbor\"|'Harbor')[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grid\\$pred[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?fit_add[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?grid|newdata[ \\t]*=[ \\t]*grid[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*fit_add)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?fit_add[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?grid|newdata[ \\t]*=[ \\t]*grid[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*fit_add)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*emms[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:base::)?tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?grid\\$pred[ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?(?:list[ \\t]*[(][ \\t]*(?:courier[ \\t]*=[ \\t]*)?grid\\$courier[ \\t]*[)]|grid\\$courier)[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:mean|\"mean\"|'mean'|base::mean)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*[)]|(?:base::)?tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?grid\\$pred[ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?(?:list[ \\t]*[(][ \\t]*(?:courier[ \\t]*=[ \\t]*)?grid\\$courier[ \\t]*[)]|grid\\$courier)[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:mean|\"mean\"|'mean'|base::mean)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You built the balanced 6-row grid, predicted onto it with fit_add, and averaged those predictions per courier to recover 34.22, 39.99, and 41.72 minutes.", "no":"Check all three calls: pass named courier = and zone = arguments to expand.grid(), predict fit_add onto newdata = grid, and average grid$pred grouped by grid$courier with mean, without overwriting grid$pred in between."}
::hint For expand.grid(), name the columns courier = levels(couriers$courier) and zone = levels(couriers$zone).
::hint Pass newdata = grid to predict(), and group grid$pred by grid$courier inside tapply(..., ..., mean).
::solution
```r
# Build Week 1 unbalanced courier deliveries and fit the additive model
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)

# Complete the three lines below to compute the equal-weight EMMs
grid <- expand.grid(courier = levels(couriers$courier), zone = levels(couriers$zone))
grid$pred <- predict(fit_add, newdata = grid)
emms <- tapply(grid$pred, grid$courier, mean)
round(emms, 2)
```

=== step === concept
## Trace the Weights Behind One EMM

To prepare for exact standard errors, look under the hood first: each EMM is a weighted sum of the four regression coefficients from `fit_add`. With default treatment coding in R, the first factor levels (`Swift` and `City`) serve as the baseline/reference levels folded into `(Intercept)`. Print `coef(fit_add)` so you can trace `Swift` by hand with four real numbers.

```r
# Inspect fitted coefficients and trace Swift's equal-weight EMM by hand
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
round(coef(fit_add), 2)
#>   (Intercept)  courierMetro courierHarbor     zoneRural 
#>         20.02          5.77          7.50         28.39 
round(1 * coef(fit_add)[1] + 0.5 * coef(fit_add)[4], 2)
#> (Intercept) 
#>       34.22
```

For `Swift`, the `City` row uses `(1, 0, 0, 0)` to give `20.02`, and the `Rural` row uses `(1, 0, 0, 1)` to give `48.41`. Averaging those two weight vectors puts `0.5` on `zoneRural`: `(1, 0, 0, 0.5)`, yielding `1 * 20.02 + 0.5 * 28.39 = 34.22` (using unrounded coefficients).

In general, courier \(c\)'s EMM, written \(\hat{\mu}_c\), is one dot product between two column vectors (the weights \(\mathbf{l}_c\) and the fitted coefficients \(\hat{\boldsymbol{\beta}}\)), with transpose \(^{\top}\) flipping \(\mathbf{l}_c\) into a row so matching entries multiply and sum:

\[\hat{\mu}_c = \mathbf{l}_c^{\top} \hat{\boldsymbol{\beta}}\]

Here `Metro` uses `(1, 1, 0, 0.5)` and `Harbor` uses `(1, 0, 1, 0.5)`. Before computing standard errors from those weights, test how changing the route-mix weight shifts Swift's target mean.

=== step === quiz
## Try Changing the Reference Weights

From `fit_add`, `Swift` predicts **20.02 minutes** in `City` and **48.41 minutes** in `Rural`. Equal 50/50 weights gave **34.22 minutes**.

Now suppose an urban client sends **75% City and 25% Rural** parcels. Slide to Swift's weighted marginal mean for that target mix.

::slider-guess {"gate":true, "min":20, "max":49, "step":0.2, "start":34.2, "answer":27.1, "tol":1.0, "label":"Swift weighted mean (75% City, 25% Rural)", "unit":" min", "ok":"Right on target. 0.75(20.02) + 0.25(48.41) = 27.12 minutes. Equal-weight EMMs use 50/50 by default, so always state which weighting your report assumes.", "no":"Weight City three times as heavily as Rural: compute 0.75(20.02) + 0.25(48.41). The answer sits one quarter of the way up from 20.02 toward 48.41."}
::hint The gap from City (20.02) to Rural (48.41) is about 28.4 minutes.
::hint One quarter of 28.4 is about 7.1 minutes, so add 7.1 to 20.02.

=== step === concept
## Build the Design and Weight Matrices in Base R

Let's turn those four-number weight rows we traced for `Swift`, `Metro`, and `Harbor` into one matrix `L` in base R.

`model.matrix(~ courier + zone, data = grid)` expands each row of `grid` into the exact 0/1 coding columns matching `coef(fit_add)`. Selecting a courier's two rows with `X[grid$courier == "Swift", ]` and calling `colMeans()` averages its `City` and `Rural` rows into one equal-weight row of `L`.

```r
# Build the 6-row design matrix X and 3-row EMM weight matrix L
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
grid <- expand.grid(courier = levels(couriers$courier), zone = levels(couriers$zone))
X <- model.matrix(~ courier + zone, data = grid)
cbind(grid, X)
#>   courier  zone (Intercept) courierMetro courierHarbor zoneRural
#> 1   Swift  City           1            0             0         0
#> 2   Metro  City           1            1             0         0
#> 3  Harbor  City           1            0             1         0
#> 4   Swift Rural           1            0             0         1
#> 5   Metro Rural           1            1             0         1
#> 6  Harbor Rural           1            0             1         1
L <- rbind(
  Swift = colMeans(X[grid$courier == "Swift", ]),
  Metro = colMeans(X[grid$courier == "Metro", ]),
  Harbor = colMeans(X[grid$courier == "Harbor", ])
)
L
#>        (Intercept) courierMetro courierHarbor zoneRural
#> Swift            1            0             0       0.5
#> Metro            1            1             0       0.5
#> Harbor           1            0             1       0.5
```

Rows 1 and 4 are Swift's `City` and `Rural` rows; averaging them column by column puts `0.5` on `zoneRural`, reproducing `(1, 0, 0, 0.5)`, `(1, 1, 0, 0.5)`, and `(1, 0, 1, 0.5)` exactly.

=== step === concept
## Exact Standard Errors From vcov()

Because Swift's `City` and `Rural` predictions come from the same fitted model, they share the estimated intercept and `zoneRural` slope. You cannot combine two separate SEs while ignoring how those shared coefficients move together.

`vcov(fit_add)` returns the 4-by-4 variance-covariance matrix \(V\) of the coefficients. In base R, `%*%` performs matrix multiplication, `t()` performs the transpose \(^{\top}\) (flipping rows and columns so dimensions align), and `as.numeric()` turns a 1-column matrix into a plain vector.

With all three courier weight rows stacked in `L`, `L %*% coef(fit_add)` returns the three EMMs and `L %*% V %*% t(L)` returns their 3-by-3 variance-covariance matrix, so `diag()` pulls each courier's EMM variance off its diagonal.

```r
# Inspect vcov(fit_add) and compute exact EMM standard errors and 95% CIs
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
grid <- expand.grid(courier = levels(couriers$courier), zone = levels(couriers$zone))
X <- model.matrix(~ courier + zone, data = grid)
L <- rbind(
  Swift = colMeans(X[grid$courier == "Swift", ]),
  Metro = colMeans(X[grid$courier == "Metro", ]),
  Harbor = colMeans(X[grid$courier == "Harbor", ])
)
V <- vcov(fit_add)
round(V, 3)
#>               (Intercept) courierMetro courierHarbor zoneRural
#> (Intercept)         0.858       -0.574        -0.745    -0.567
#> courierMetro       -0.574        0.872         0.532     0.213
#> courierHarbor      -0.745        0.532         1.064     0.426
#> zoneRural          -0.567        0.213         0.426     0.709
est <- as.numeric(L %*% coef(fit_add))
se  <- sqrt(diag(L %*% V %*% t(L)))
tc  <- qt(0.975, df = fit_add$df.residual)
data.frame(
  courier = rownames(L),
  emm = round(est, 2),
  se = round(se, 2),
  lo = round(est - tc * se, 2),
  hi = round(est + tc * se, 2),
  row.names = NULL
)
#>   courier   emm   se    lo    hi
#> 1   Swift 34.22 0.68 32.85 35.59
#> 2   Metro 39.99 0.64 38.72 41.26
#> 3  Harbor 41.72 0.68 40.35 43.09
```

In `round(V, 3)`, the diagonal entry for `courierHarbor` (**1.064**) is the variance of that slope estimate, while the off-diagonal entry between `(Intercept)` and `zoneRural` (**-0.567**) is their covariance.

Taking `sqrt(diag(L %*% V %*% t(L)))` gives exact SEs of **0.68** for `Swift`, **0.64** for `Metro`, and **0.68** for `Harbor`. With `56` residual degrees of freedom, `qt(0.975, 56) = 2.003` builds each 95% confidence interval: `[32.85, 35.59]` for `Swift`, `[38.72, 41.26]` for `Metro`, and `[40.35, 43.09]` for `Harbor`. Notice balanced `Metro` (10/10) earns the tightest SE (`0.64`).

=== step === quiz
## Quick Check: Why Is Metro Most Precise?

All three couriers logged exactly 20 deliveries in Week 1, yet `Metro` has a smaller EMM standard error (`0.64`) than `Swift` (`0.68`) and `Harbor` (`0.68`). Why?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Metro ran 10 City and 10 Rural deliveries, matching the 50/50 reference grid directly. Swift (4/16) and Harbor (16/4) have to lean harder on the estimated zoneRural slope to project onto a 50/50 mix, adding a bit of uncertainty.", "no":"Compare the route counts across the three couriers: all three have n = 20, so the only difference is how closely each courier matches the 50/50 reference weights."}
- Its raw average matches its EMM, so lm() sets its residual variance to zero.
- Its 10/10 City and Rural split matches the 50/50 target mix, minimizing uncertainty along the zone slope.
- It sits in the middle row of L, so diag() automatically scales its variance down.
::hint Remember Swift ran 4/16, Metro ran 10/10, and Harbor ran 16/4.
::hint Adjusting a skewed mix to 50/50 relies on the estimated zoneRural slope, which carries uncertainty.

=== step === concept
## Compare Pairs Using Difference Contrasts

To compare couriers fairly, subtract two rows of `L` to form a difference contrast matrix `C_pair`, then run the exact same `C_pair %*% V %*% t(C_pair)` formula. Here `2 * pt(-abs(diff / se), df = fit_add$df.residual)` converts each t-statistic into a two-sided p-value, and `p.adjust(..., method = "holm")` adjusts those three p-values for multiple testing.

```r
# Compute pairwise EMM differences, exact SEs, 95% CIs, and Holm p-values
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
grid <- expand.grid(courier = levels(couriers$courier), zone = levels(couriers$zone))
X <- model.matrix(~ courier + zone, data = grid)
L <- rbind(
  Swift = colMeans(X[grid$courier == "Swift", ]),
  Metro = colMeans(X[grid$courier == "Metro", ]),
  Harbor = colMeans(X[grid$courier == "Harbor", ])
)
C_pair <- rbind(
  S_vs_M = L["Swift", ] - L["Metro", ],
  S_vs_H = L["Swift", ] - L["Harbor", ],
  M_vs_H = L["Metro", ] - L["Harbor", ]
)
V <- vcov(fit_add)
diff  <- as.numeric(C_pair %*% coef(fit_add))
se    <- sqrt(diag(C_pair %*% V %*% t(C_pair)))
tc    <- qt(0.975, df = fit_add$df.residual)
p_raw <- 2 * pt(-abs(diff / se), df = fit_add$df.residual)
data.frame(
  pair = rownames(C_pair),
  diff = round(diff, 2),
  se = round(se, 2),
  lo = round(diff - tc * se, 2),
  hi = round(diff + tc * se, 2),
  p_holm = signif(p.adjust(p_raw, "holm"), 3),
  row.names = NULL
)
#>     pair  diff   se    lo    hi   p_holm
#> 1 S_vs_M -5.77 0.93 -7.64 -3.90 1.55e-07
#> 2 S_vs_H -7.50 1.03 -9.56 -5.43 3.71e-09
#> 3 M_vs_H -1.73 0.93 -3.60  0.14 6.98e-02
```

Notice the 95% CIs use the unadjusted critical value `tc`, while `p_holm` adjusts for running all three pairwise tests. `Swift` clearly beats both `Metro` (`-5.77` min) and `Harbor` (`-7.50` min), both `p < 0.001`, while `Metro` versus `Harbor` (`-1.73` min, 95% CI `[-3.60, 0.14]`, Holm `p = 0.070`) stays too uncertain to call a winner.

=== step === concept
## Check Why the Pairwise SE Is Wider

On Slide 12, Swift and Harbor each had SE 0.68 (`0.6842` unrounded), yet `Swift - Harbor` just printed SE `1.03` instead of `0.97`.

The variance of a difference obeys `Var(A - B) = Var(A) + Var(B) - 2 Cov(A, B)`. Dropping that covariance term gives the naive `sqrt(0.6842^2 + 0.6842^2) = 0.9676`. Check the variances, covariance, naive SE, and exact SE directly using `t(v) %*% V %*% v`.

```r
# Verify the covariance between Swift and Harbor EMMs directly
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
V <- vcov(fit_add)
l_s <- c(1, 0, 0, 0.5)
l_h <- c(1, 0, 1, 0.5)
cov_sh <- as.numeric(t(l_s) %*% V %*% l_h)
var_s <- as.numeric(t(l_s) %*% V %*% l_s)
var_h <- as.numeric(t(l_h) %*% V %*% l_h)
round(c(
  se_s = sqrt(var_s),
  se_h = sqrt(var_h),
  cov = cov_sh,
  naive = sqrt(var_s + var_h),
  exact = sqrt(var_s + var_h - 2 * cov_sh)
), 4)
#>    se_s    se_h     cov   naive   exact 
#>  0.6842  0.6842 -0.0638  0.9676  1.0314 
round(summary(fit_add)$coefficients["courierHarbor", "Std. Error"], 4)
#> [1] 1.0314
```

Both `se_s` and `se_h` are **0.6842** (displayed rounded as `0.68` on the EMM table), giving a naive SE of `sqrt(0.6842^2 + 0.6842^2) = 0.9676` (`0.968`). The covariance between the two EMMs is **-0.0638**, so subtracting them pushes the exact SE up to **1.0314** (displayed as `1.03` on the pairwise table).

Because `l_s - l_h = (0, 0, -1, 0)`, the intercept and `0.5 * zoneRural` cancel out, matching the slope SE for `courierHarbor` inside `summary(fit_add)` (`sqrt(1.0638) = 1.0314`) exactly.

=== step === quiz
## Why Did the Difference SE Grow?

Swift's unrounded EMM SE is `0.6842` and Harbor's is `0.6842`, yet the exact SE of `Swift - Harbor` is `1.031` instead of `sqrt(0.6842^2 + 0.6842^2) = 0.968`. What caused that gap?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. Because both EMMs are built from the same fitted regression coefficients, they have a negative covariance (-0.0638). Subtracting two negatively correlated estimates adds twice the magnitude of that covariance to the variance, pushing SE from 0.968 up to 1.031.", "no":"Look at the variance of a difference: Var(A - B) = Var(A) + Var(B) - 2 Cov(A, B). With a shared regression fit, Cov(A, B) is not zero."}
- The Holm correction widens standard errors whenever three pairs are tested.
- The reference grid has 6 rows instead of 60, inflating the variance by a factor of 10.
- Both EMMs share regression coefficients, creating a negative covariance term that Var(A - B) must include.
::hint Remember the rule for the variance of a difference: Var(A - B) = Var(A) + Var(B) - 2 Cov(A, B).
::hint Look at the sign of the covariance printed above: -0.0638.

=== step === tryit
## Try It: Exact SEs via the Covariance Matrix

The weight vectors `l_swift`, `l_harbor`, their difference `d_sh`, and covariance matrix `V <- vcov(fit_add)` are pre-loaded. Compute `se_swift` and `se_diff` using the matrix variance formula `sqrt(as.numeric(t(v) %*% V %*% v))`.

```r
# Setup: additive model, covariance matrix, and EMM weight vectors
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
V <- vcov(fit_add)
l_swift  <- c(1, 0, 0, 0.5)
l_harbor <- c(1, 0, 1, 0.5)
d_sh <- l_swift - l_harbor

# Compute exact SEs using matrix multiplication (%*%) and V
se_swift <- ____
se_diff  <- ____
c(se_swift = round(se_swift, 3), se_diff = round(se_diff, 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(se_swift|se_diff|V|l_swift|l_harbor|d_sh)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_swift[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bV\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*V[ \\t]*(?:<-|=)(?![=])|se_swift[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bl_swift\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*l_swift[ \\t]*(?:<-|=)(?![=])|se_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bV\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*V[ \\t]*(?:<-|=)(?![=])|se_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_sh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_sh[ \\t]*(?:<-|=)(?![=])|se_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bl_swift\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*l_swift[ \\t]*(?:<-|=)(?![=])|se_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bl_harbor\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*l_harbor[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:V|l_swift|l_harbor|d_sh)\\x5B[^\\]\\n]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_swift[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)]\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D|(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift)[ \\t]*[)]|(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)][ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)])\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D)[ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)]\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D|(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift)[ \\t]*[)]|(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)][ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:t[ \\t]*[(][ \\t]*l_swift[ \\t]*[)]|l_swift)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*l_swift[ \\t]*[)])\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_diff[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)]\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D|(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]))[ \\t]*[)]|(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)])\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D)[ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)]\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D|(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]))[ \\t]*[)]|(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*[)]|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*d_sh[ \\t]*[)]|d_sh)[ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*d_sh|t[ \\t]*[(][ \\t]*(?:l_swift[ \\t]*-[ \\t]*l_harbor|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_swift[ \\t]*-[ \\t]*l_harbor[ \\t]*[)]|t[ \\t]*[(][ \\t]*(?:l_harbor[ \\t]*-[ \\t]*l_swift|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)]|[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)][ \\t]*%\\*%[ \\t]*V[ \\t]*%\\*%[ \\t]*[(][ \\t]*l_harbor[ \\t]*-[ \\t]*l_swift[ \\t]*[)])[ \\t]*[)])\\x5B1(?:[ \\t]*,[ \\t]*1)?\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match. Your matrix variance formula returns se_swift = 0.684 and se_diff = 1.031, accounting for the full covariance structure of fit_add.", "no":"Write sqrt(as.numeric(...)) using t(v), V, and v with matrix multiplication, plugging in l_swift for se_swift and matching vectors on both sides (d_sh, l_swift - l_harbor, or l_harbor - l_swift) for se_diff."}
::hint For one vector v, the variance of v' beta is `as.numeric(t(v) %*% V %*% v)`, and the SE is its `sqrt()`.
::hint Replace v with l_swift on the first line and d_sh on the second line.
::solution
```r
# Setup: additive model, covariance matrix, and EMM weight vectors
set.seed(2026)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(c(rep(c("City", "Rural"), c(4, 16)), rep(c("City", "Rural"), c(10, 10)), rep(c("City", "Rural"), c(16, 4))), levels = c("City", "Rural"))
# True means: Swift 20, Metro 24, Harbor 28 in City; +30 min in Rural
mu <- c(Swift = 20, Metro = 24, Harbor = 28)[as.character(courier)] + 30 * (zone == "Rural")
couriers <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
fit_add <- lm(minutes ~ courier + zone, data = couriers)
V <- vcov(fit_add)
l_swift  <- c(1, 0, 0, 0.5)
l_harbor <- c(1, 0, 1, 0.5)
d_sh <- l_swift - l_harbor

# Compute exact SEs using matrix multiplication (%*%) and V
se_swift <- sqrt(as.numeric(t(l_swift) %*% V %*% l_swift))
se_diff  <- sqrt(as.numeric(t(d_sh) %*% V %*% d_sh))
c(se_swift = round(se_swift, 3), se_diff = round(se_diff, 3))
```

=== step === concept
## When an Interaction Breaks Collapsed Means

Now suppose winter weather arrives in Week 2 (`couriers_int`), and this time the dispatcher assigns a **perfectly balanced 10 deliveries to every cell** (60 total). Even with zero imbalance, collapsing across `zone` can mislead you badly.

In Week 2, the true cell means reverse completely between zones: `Swift` is fastest in City (`18` min) and slowest in Rural (`60` min), `Metro` sits in the middle (`28` City / `50` Rural), and `Harbor` flips to slowest in City (`38` min) and fastest in Rural (`40` min).

```r
# Build Week 2 balanced data with a strong crossing interaction
set.seed(108)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(rep(rep(c("City", "Rural"), each = 10), times = 3), levels = c("City", "Rural"))
# True means: Swift 18 City / 60 Rural, Metro 28 / 50, Harbor 38 / 40
mu <- c(Swift.City = 18, Swift.Rural = 60, Metro.City = 28, Metro.Rural = 50, Harbor.City = 38, Harbor.Rural = 40)[paste(courier, zone, sep = ".")]
couriers_int <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
f_add <- lm(minutes ~ courier + zone, data = couriers_int)
f_int <- lm(minutes ~ courier * zone, data = couriers_int)
anova(f_add, f_int)
#> Analysis of Variance Table
#> 
#> Model 1: minutes ~ courier + zone
#> Model 2: minutes ~ courier * zone
#>   Res.Df    RSS Df Sum of Sq     F    Pr(>F)    
#> 1     56 4269.9                                 
#> 2     54  446.2  2    3823.7 231.4 < 2.2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
g2 <- expand.grid(courier = levels(courier), zone = levels(zone))
g2$pred <- predict(f_int, newdata = g2)
round(tapply(g2$pred, g2$courier, mean), 2)
#>  Swift  Metro Harbor 
#>  39.32  38.71  38.42
```

The interaction test explodes (`F = 231.4`, `p < 0.001`), yet the three collapsed EMMs all land right around **38.4 to 39.3 minutes**. Someone reading only that summary concludes all three couriers perform about the same.

=== step === concept
## Plot Both Weeks Side by Side

Drawing the cell predictions across `City` and `Rural` shows in one second why Week 1 collapses cleanly while Week 2 breaks.

<img src="www/lesson-diagrams/Marginal-Means-You-Can-Actually-Report/additive-vs-interaction.svg" alt="Side-by-side interaction plot showing Week 1 parallel lines with cleanly separated 50-50 EMM diamonds versus Week 2 crossing lines where all three EMM diamonds collide near 39 minutes" class="lesson-diagram">

In Week 1, the three lines climb in parallel, so the midpoint diamonds keep the exact same ranking as both zones. In Week 2, the lines cross into an X: `Swift` wins in `City` (`18.8`), `Harbor` wins in `Rural` (`39.4`), and the midpoint diamonds pile on top of each other.

**Rule:** When an interaction is large enough to reverse or meaningfully shift the gap across levels, report **simple marginal means** within each level of the interacting factor rather than collapsing across it.

=== step === widget
## Compare Week 2 Cell Means: Point vs Bar

All six Week 2 predictions sit on **one shared y-axis** in order: `C-Swift`, `C-Metro`, `C-Harbor` (`City`, left) and `R-Swift`, `R-Metro`, `R-Harbor` (`Rural`, right). Toggle between **point** (focused on the 18.82 to 59.83 range so the reversal slope jumps out) and **bar** (anchored at zero so bar heights keep exact proportions).

::widget chart-plotter {"data":[{"x":"C-Swift","y":18.82,"fill":"City"},{"x":"C-Metro","y":28.5,"fill":"City"},{"x":"C-Harbor","y":37.46,"fill":"City"},{"x":"R-Swift","y":59.83,"fill":"Rural"},{"x":"R-Metro","y":48.92,"fill":"Rural"},{"x":"R-Harbor","y":39.38,"fill":"Rural"}],"geoms":["point","bar"],"x":"cell","y":"minutes","code":{"point":"ggplot(df, aes(cell, minutes, color = zone)) +\n  geom_point(size = 4) +\n  scale_x_discrete(limits = c(\"C-Swift\", \"C-Metro\", \"C-Harbor\", \"R-Swift\", \"R-Metro\", \"R-Harbor\"))","bar":"ggplot(df, aes(cell, minutes, fill = zone)) +\n  geom_col() +\n  scale_x_discrete(limits = c(\"C-Swift\", \"C-Metro\", \"C-Harbor\", \"R-Swift\", \"R-Metro\", \"R-Harbor\"))"}}

In **point** mode, `City` climbs steeply from `18.82` to `37.46` while `Rural` drops steeply from `59.83` to `39.38`. In **bar** mode, you can also see that `R-Swift` (`59.83`) takes over three times longer than `C-Swift` (`18.82`). The instant preview uses distinct bar tints without a legend; press Run to render the exact `ggplot2` zone colors and legend.

=== step === quiz
## Diagnose the Strong Interaction

In Week 2 (`couriers_int`), each cell has exactly 10 deliveries and the interaction F-test gives `F = 231.4` (`p < 0.001`). Which statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right. Balance alone does not save collapsed EMMs from a crossing interaction; you must condition on zone and report simple marginal means inside City and inside Rural.", "no":"Look back at the crossing X in Week 2. Balanced counts only fix confounding from unequal cell sizes, not a real reversal across zones."}
- Reporting only the collapsed EMMs (around 38.4 to 39.3 minutes) hides a roughly 19-to-20-minute reversal between zones.
- Because the design is balanced with 10 runs per cell, collapsing across zone is still safe.
- You should report simple marginal means and pairwise differences separately inside City and inside Rural.
- You should drop zone from the model so the F-test matches the tied collapsed means.
::hint Ask yourself: if you tell dispatch that all couriers tie at 39 minutes, what happens to City deliveries?
::hint Only two of the four options match what the crossing interaction plot shows.

=== step === concept
## Simple Marginal Means Inside Each Zone

With a strong interaction, the six cell predictions from `f_int <- lm(minutes ~ courier * zone, data = couriers_int)` **are** the simple marginal means. Passing `se.fit = TRUE` to `predict()` returns each cell mean alongside its exact standard error.

```r
# Compute the six simple marginal means and 95% CIs for Week 2
set.seed(108)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(rep(rep(c("City", "Rural"), each = 10), times = 3), levels = c("City", "Rural"))
# True means: Swift 18 City / 60 Rural, Metro 28 / 50, Harbor 38 / 40
mu <- c(Swift.City = 18, Swift.Rural = 60, Metro.City = 28, Metro.Rural = 50, Harbor.City = 38, Harbor.Rural = 40)[paste(courier, zone, sep = ".")]
couriers_int <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
f_int <- lm(minutes ~ courier * zone, data = couriers_int)
g2 <- expand.grid(courier = levels(courier), zone = levels(zone))
pr <- predict(f_int, newdata = g2, se.fit = TRUE)
tc <- qt(0.975, df = f_int$df.residual)
data.frame(g2, emm = round(pr$fit, 2), se = round(pr$se.fit, 2), lo = round(pr$fit - tc * pr$se.fit, 2), hi = round(pr$fit + tc * pr$se.fit, 2))
#>   courier  zone   emm   se    lo    hi
#> 1   Swift  City 18.82 0.91 17.00 20.64
#> 2   Metro  City 28.50 0.91 26.68 30.32
#> 3  Harbor  City 37.46 0.91 35.64 39.28
#> 4   Swift Rural 59.83 0.91 58.01 61.65
#> 5   Metro Rural 48.92 0.91 47.10 50.74
#> 6  Harbor Rural 39.38 0.91 37.56 41.20
```

Because each cell has 10 deliveries and `f_int` pools the residual variance across all 60 runs (`54` residual degrees of freedom), all six simple means share the same SE of `0.91` minutes.

=== step === concept
## Pairwise Contrasts Within Each Zone

Now compare couriers **within** `City` (rows 1 to 3 of `g2`) and **within** `Rural` (rows 4 to 6) separately, applying Holm adjustment across the six comparisons. Because each simple mean is a single row of `X2`, you subtract rows directly with no `/ 2` averaging.

```r
# Compute within-zone pairwise contrasts and Holm-adjusted p-values
set.seed(108)
courier <- factor(rep(c("Swift", "Metro", "Harbor"), each = 20), levels = c("Swift", "Metro", "Harbor"))
zone <- factor(rep(rep(c("City", "Rural"), each = 10), times = 3), levels = c("City", "Rural"))
# True means: Swift 18 City / 60 Rural, Metro 28 / 50, Harbor 38 / 40
mu <- c(Swift.City = 18, Swift.Rural = 60, Metro.City = 28, Metro.Rural = 50, Harbor.City = 38, Harbor.Rural = 40)[paste(courier, zone, sep = ".")]
couriers_int <- data.frame(courier, zone, minutes = round(mu + rnorm(60, 0, 3.2), 1))
f_int <- lm(minutes ~ courier * zone, data = couriers_int)
g2 <- expand.grid(courier = levels(courier), zone = levels(zone))
X2 <- model.matrix(~ courier * zone, data = g2)
C2 <- rbind(
  City_S_vs_M = X2[1, ] - X2[2, ],
  City_S_vs_H = X2[1, ] - X2[3, ],
  City_M_vs_H = X2[2, ] - X2[3, ],
  Rural_S_vs_M = X2[4, ] - X2[5, ],
  Rural_S_vs_H = X2[4, ] - X2[6, ],
  Rural_M_vs_H = X2[5, ] - X2[6, ]
)
diff  <- as.numeric(C2 %*% coef(f_int))
se    <- sqrt(diag(C2 %*% vcov(f_int) %*% t(C2)))
tc    <- qt(0.975, df = f_int$df.residual)
p_raw <- 2 * pt(-abs(diff / se), df = f_int$df.residual)
data.frame(
  contrast = rownames(C2),
  diff = round(diff, 2),
  se = round(se, 2),
  lo = round(diff - tc * se, 2),
  hi = round(diff + tc * se, 2),
  p_holm = signif(p.adjust(p_raw, "holm"), 3),
  row.names = NULL
)
#>       contrast   diff   se     lo     hi   p_holm
#> 1  City_S_vs_M  -9.68 1.29 -12.26  -7.10 1.70e-09
#> 2  City_S_vs_H -18.64 1.29 -21.22 -16.06 1.44e-19
#> 3  City_M_vs_H  -8.96 1.29 -11.54  -6.38 4.60e-09
#> 4 Rural_S_vs_M  10.91 1.29   8.33  13.49 6.50e-11
#> 5 Rural_S_vs_H  20.45 1.29  17.87  23.03 2.96e-21
#> 6 Rural_M_vs_H   9.54 1.29   6.96  12.12 1.70e-09
```

In `City`, `Swift` saves **18.64 minutes** over `Harbor` (`95% CI [-21.22, -16.06]`). In `Rural`, `Harbor` saves **20.45 minutes** over `Swift` (`Swift - Harbor = +20.45`, `95% CI [17.87, 23.03]`). The other four contrasts also separate cleanly (`|diff| >= 8.96` min, all Holm `p < 0.001`). Dispatching `Swift` downtown and `Harbor` in rural areas beats every single-courier contract.

=== step === quiz
## Match Each Base R Tool to Its Job

Connect each function you ran to the exact role it played in computing EMMs and pairwise tests.

::match {"gate":true, "prompt":"Match each base R function to what it produces.", "pairs":[["expand.grid()","Builds one row per factor combination"],["predict()","Computes fitted cell means on the reference grid"],["model.matrix()","Turns grid rows into 0/1 coding weights matching coef()"],["vcov()","Supplies variances and covariances between coefficients"],["p.adjust()","Adjusts pairwise p-values for multiple comparisons"]], "ok":"All five matched cleanly. Together, those five base R calls replicate the full EMM workflow from raw table to adjusted pairwise report.", "no":"Recheck which object each call returns: expand.grid() returns the 6-row grid, model.matrix() returns X, vcov() returns V, predict() returns cell means, and p.adjust() corrects the p-values."}
::hint Start with the two matrix pieces: X comes from model.matrix(), and V comes from vcov().
::hint The final step before writing your memo corrects the family of p-values.

=== step === concept
## A Reporting Template Readers Can Trust

A good EMM summary lets any reader verify what you averaged over and why. Include five pieces whenever you report adjusted means:

- **Raw cell counts:** reveal any route-mix imbalance right up front (`Swift: 4 City / 16 Rural`, `Metro: 10/10`, `Harbor: 16/4`).
- **Model and weighting rule:** name the model and weights (additive `lm(minutes ~ courier + zone)`, equal 50/50 weights across `City` and `Rural`, or your custom target mix).
- **Interaction check:** cite `F` and `p` (here Week 1 gives `F(2, 54) = 0.11, p = 0.90`, justifying collapsing, while Week 2 gives `F(2, 54) = 231.4, p < 0.001`, requiring simple means).
- **Means with uncertainty:** print each EMM with its SE and 95% CI (for Week 1: `Swift` 34.22 min, SE 0.68, 95% CI `[32.85, 35.59]`; `Metro` 39.99 min, SE 0.64, 95% CI `[38.72, 41.26]`; `Harbor` 41.72 min, SE 0.68, 95% CI `[40.35, 43.09]`).
- **Pairwise contrasts:** report estimated differences, 95% CIs, and adjusted `p`-values (`Swift - Harbor = -7.50 min, 95% CI [-9.56, -5.43], Holm p < 0.001`; `Metro - Harbor = -1.73 min, 95% CI [-3.60, 0.14], Holm p = 0.070`).

In daily R work, the CRAN `emmeans` package automates this exact reference-grid and covariance algebra once you know what you are averaging over.

=== step === quiz
## Order the EMM Workflow

Arrange these five steps in the order you should run them when comparing groups across a second factor.

::reorder {"gate":true, "prompt":"Drag the workflow steps from first to last.", "ok":"That sequence protects you from both traps: you spot unbalanced counts up front, test for interactions before collapsing, average over an equal-weight grid with full covariance SEs, and adjust pairwise p-values.", "no":"Start by inspecting the raw cell counts and cell means, check the interaction test before choosing whether to collapse, then build the reference grid, compute SEs via vcov(), and finish with adjusted pairwise reporting."}
- Inspect raw cell counts and cell means to spot imbalance
- Test the interaction term to decide whether collapsing across the second factor is safe
- Build an equal-weight reference grid covering every factor combination
- Compute marginal (or simple) means and exact SEs using the covariance matrix
- Report pairwise differences with 95% confidence intervals and adjusted p-values
::hint Always check the interaction before deciding whether collapsed marginal means make sense.
::hint Reporting adjusted pairwise comparisons comes last, after the EMMs and SEs are computed.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Searle, S. R., Speed, F. M., & Milliken, G. A. (1980). Population marginal means in the linear model: An alternative to least squares means. *The American Statistician*, 34(4), 216-221. [doi.org/10.1080/00031305.1980.10483031](https://doi.org/10.1080/00031305.1980.10483031)
- Lenth, R. V. (2016). Least-squares means: The R package lsmeans. *Journal of Statistical Software*, 69(1), 1-33. [jstatsoft.org/v69/i01](https://www.jstatsoft.org/v69/i01)
- Lenth, R. V. Basics of estimated marginal means (`emmeans` CRAN vignette). [cran.r-project.org/web/packages/emmeans/vignettes/basics.html](https://cran.r-project.org/web/packages/emmeans/vignettes/basics.html)
- Lenth, R. V. Interaction analysis in `emmeans`. [rvlenth.github.io/emmeans/articles/interactions.html](https://rvlenth.github.io/emmeans/articles/interactions.html)
- R Core Team. `predict.lm` manual page (base `stats` package). [stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html)

=== step === complete
## You Can Report Adjusted Means Honestly

You can now spot when unbalanced cell counts reverse a raw group ranking, test for interactions before collapsing across a second factor, and switch to simple marginal means whenever an interaction reverses or strongly shifts the gaps.

In base R, you can compute equal-weight EMMs, exact covariance-matrix standard errors, and Holm-adjusted pairwise contrasts from a full-rank fitted `lm()` using `expand.grid()`, `predict()`, `model.matrix()`, `vcov()`, and `p.adjust()`.
