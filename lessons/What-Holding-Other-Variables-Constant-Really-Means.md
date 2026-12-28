---
title: "Linear Regression, Properly Lesson 1: Multiple Linear Regression and Partial Effects"
description: "Learn what holding other variables constant actually computes in multiple linear regression, verify partial slopes via residualization in R, and check predictor overlap."
catalog_blurb: "Explain partial effects and verify holding variables constant in R"
post_type: "LESSON"
webr: true
mathjax: false
curriculum_id: "4.60.1"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "1"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: ""
course_next: "The-Five-Assumptions-Ranked-by-What-They-Cost.html"
lesson_access: "free"
target_minutes: "13"
---

=== step === cover
## Multiple Linear Regression and Partial Effects

<img src="www/lesson-scenes/What-Holding-Other-Variables-Constant-Really-Means.webp" alt="A small compact emerald studio townhouse sitting beside a curved charcoal train track in the foreground, contrasted against a tall wide kraft-tan apartment building topped with an amber price tag farther down the winding path" class="lesson-scene-img">

A property analyst fits a single-predictor line across 20 apartment listings near a commuter rail line. The slope says every extra minute of walking to the station adds **$47.08** to monthly rent.

Then she compares two real listings side by side. A 500 sq ft studio 5 minutes from the platform rents for **$1,850**, while a 1,180 sq ft apartment 18 minutes away rents for **$2,920**.

Are renters actually paying extra to walk farther from the train, or is apartment size driving that positive slope?

=== step === concept
## The Naive Slope Says Walking Costs Extra

Start by fitting the simple regression `lm(rent ~ walk_min)` on all 20 apartment listings. Press Run to reproduce the analyst's puzzling slope in interactive R.

```r
# Fit a simple regression of rent on walk time across 20 listings
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
simple_fit <- lm(rent ~ walk_min, data = listings)
round(coef(simple_fit), 3)
#> (Intercept)    walk_min 
#>    1711.615      47.078 
```

The model reports a slope of **+$47.08 per minute** (while `(Intercept)` `1711.615` is just the mathematical anchor at `walk_min = 0`, not a real zero-minute listing). Taken at face value, moving 10 minutes farther from transit raises expected rent by about $471 a month.

That can happen if `simple_fit` lumps tiny studios and spacious family units into one average trend. It never checks whether the farther apartments are simply bigger.

=== step === concept
## Compare Apartments of the Same Size

Before adding another term to `lm()`, check what happens when floor area stays literally identical. These three pairs come straight from `listings`:

| Floor area | Closer listing | Farther listing | Rent change | Change per min |
| --- | --- | --- | --- | --- |
| 500 sq ft | 5 min ($1,850) | 8 min ($1,770) | -$80 | -$26.67 |
| 800 sq ft | 7 min ($2,390) | 15 min ($2,210) | -$180 | -$22.50 |
| 1,080 sq ft | 17 min ($2,730) | 23 min ($2,600) | -$130 | -$21.67 |

Every single same-size pair tells the opposite story. When `sqft` is matched, a longer walk is tied to *lower* rent, around **-$22 to -$27 per minute**.

You can pull those exact six rows yourself with `%in%`, which returns `TRUE` for rows whose `sqft` matches any number in `c(500, 800, 1080)` (the trailing comma after the condition, inside the brackets, keeps all columns):

```r
# Pull the three exact-size apartment pairs from the 20 listings
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
listings[listings$sqft %in% c(500, 800, 1080), ]
#>    walk_min sqft rent
#> 3         5  500 1850
#> 6         8  500 1770
#> 8         7  800 2390
#> 12       15  800 2210
#> 15       17 1080 2730
#> 19       23 1080 2600
```

Rows `3` and `6` are the 500 sq ft pair, rows `8` and `12` are the 800 sq ft pair, and rows `15` and `19` are the 1,080 sq ft pair.

=== step === quiz
## Check Your Intuition on Those Pairs

Now add `sqft` to the regression formula. Keeping in mind the three exact-size pairs (`-$22` to `-$27` per minute), predict where the `walk_min` coefficient lands once floor area enters the model.

::predict {"correct":2, "gate":true, "code":"coef(lm(rent ~ walk_min + sqft, data = listings))", "ok":"Yes! Once floor area is accounted for, the walk-time slope flips negative and lands near -$19 per minute, matching the drop inside every same-size pair.", "no":"Look at the three exact-size pairs just shown: rent dropped by roughly $22 to $27 for every extra minute of walking when floor area stayed the same."}
- Around +$47 per minute (close to the simple slope)
- Around -$19 per minute (negative, matching the same-size pairs)
- Around $0 per minute (size explains 100% of rent differences)
::hint Compare the sign of the rent change in the 500, 800, and 1,080 sq ft pairs.
::hint Rent drops by $80 to $180 across longer walks whenever floor area does not change.

=== step === concept
## Fit the Multiple Regression

Adding `sqft` with `+` tells `lm()` to estimate one slope for `walk_min` and one slope for `sqft` at the same time.

```r
# Fit a multiple regression predicting rent from walk_min and sqft together
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
full_fit <- lm(rent ~ walk_min + sqft, data = listings)
round(coef(full_fit), 3)
#> (Intercept)    walk_min        sqft 
#>     928.256     -18.694       1.967 
```

Each slope in a multiple regression is a **partial effect**: the predicted change in `rent` for a 1-unit increase in one predictor while the other predictor is held fixed.

- `(Intercept)` (`928.256`): the mathematical anchor where `walk_min = 0` and `sqft = 0` (not a real 0-minute, 0-sq-ft apartment).
- `walk_min` (`-18.694`): At the same floor area, 1 extra minute of walking lowers predicted rent by **$18.69**.
- `sqft` (`1.967`): At the same walk time, 1 extra sq ft raises predicted rent by **$1.97** (about $197 per 100 sq ft).

=== step === widget
## Split the Cloud by Size Band

To see why adding `sqft` flipped the slope from **+$47.08** to **-$18.69**, split those same 20 listings by size band.

Switch from `One chart` to `facet_wrap(~size band)` (the split-into-bands option) to see three panels that all tilt downward. The instant preview scales each panel independently without x-axis numbers, so **click Run** in `facet_wrap` mode for shared numeric x- and y-axes.

Small units sit near **3 to 9** minutes (`$1,770 to $2,020`), Mid units sit near **7 to 17** minutes (`$2,140 to $2,390`), and Large units sit near **16 to 24** minutes (`$2,600 to $2,920`). Stacking three downward-tilted bands diagonally from bottom-left to top-right creates an upward overall line!

::widget facet-grid {"geom":"point","x":"walk min","y":"rent","facetVar":"size band","data":[{"x":3,"y":1980,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":4,"y":1900,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":5,"y":1850,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":6,"y":2020,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":7,"y":1840,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":8,"y":1770,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":9,"y":1840,"facet":"1 Small (500 to 600)","fill":"1 Small (500 to 600)"},{"x":7,"y":2390,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":9,"y":2350,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":11,"y":2230,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":13,"y":2310,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":15,"y":2210,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":17,"y":2140,"facet":"2 Mid (760 to 840)","fill":"2 Mid (760 to 840)"},{"x":16,"y":2850,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":17,"y":2730,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":18,"y":2920,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":20,"y":2750,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":22,"y":2820,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":23,"y":2600,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"},{"x":24,"y":2690,"facet":"3 Large (1080 to 1180)","fill":"3 Large (1080 to 1180)"}]}

=== step === quiz
## Check: What the Size Bands Show

Once you split the 20 apartments into Small, Mid, and Large size bands, which direction does rent move as walk time increases inside each band?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Inside every single size band, longer walks go with lower rent. Only stacking the three separate bands together makes the overall cloud slope upward.", "no":"Think back to the three panels on the previous slide (Small, Mid, and Large) and compare the leftmost dots (shorter walks) to the rightmost dots (longer walks) inside each panel."}
- Upward (longer walks raise rent inside every band)
- Downward (longer walks lower rent inside every band)
- Flat (walk time has no pattern inside any band)
::hint Picture the Small (3 to 9 min), Mid (7 to 17 min), and Large (16 to 24 min) panels separately: do dots sit higher on the left or on the right inside each panel?
::hint Compare the leftmost dot and rightmost dot inside Small, then Mid, then Large.

=== step === concept
## Why Band Lines Are Slightly Steeper

Each band in the widget tilts downward, just like the `-$22` to `-$27/min` exact-size pairs earlier. Fitting a single-predictor line `lm(rent ~ walk_min)` inside each band gives slightly steeper drops than `full_fit` (**-$18.69/min**):

| Size band | `lm(rent ~ walk_min)` slope |
| --- | --- |
| Small (500 to 600 sq ft, `n = 7`) | -$24.64/min |
| Mid (760 to 840 sq ft, `n = 6`) | -$22.71/min |
| Large (1,080 to 1,180 sq ft, `n = 7`) | -$21.21/min |

Why are all three band slopes slightly steeper than `-$18.69/min`? Small-sample noise can shift individual bands, though not usually all three the same way. Because each band still spans 80 to 100 sq ft, next check whether `walk_min` and `sqft` still move together inside each band.

=== step === concept
## Measuring Linear Links with cor()

Check how strongly `walk_min` and `sqft` move together inside each band versus across all 20 listings:

| Subset of `listings` | `cor(walk_min, sqft)` |
| --- | --- |
| Small band (`n = 7`) | -0.12 |
| Mid band (`n = 6`) | -0.15 |
| Large band (`n = 7`) | -0.16 |
| All 20 listings combined | +0.89 |

That `-1` to `+1` summary of how closely two columns move along a straight line is **correlation** (`cor()`): `+0.89` is a strong positive link, `0` is no straight-line link, and `-0.12` to `-0.16` is a weak negative link.

Losing a little floor area on longer walks lowers rent slightly inside each band, pulling all three band slopes more negative than `-$18.69/min`.

=== step === concept
## From Separate Lines to One Flat Surface

::prose-only states the flat-surface equation directly from full_fit coefficients

Instead of fitting separate single-predictor lines inside coarse size bands, `full_fit` (`lm(rent ~ walk_min + sqft)`) fits one tilted flat surface (a plane) across `walk_min` and `sqft`.

Using `full_fit`'s rounded coefficients from earlier (intercept `928.26`, `walk_min` `-18.69`, `sqft` `1.97`):

`predicted rent = 928.26 - 18.69 * walk_min + 1.97 * sqft`

Adding 1 minute to `walk_min` at any exact `sqft` drops predicted rent by **$18.69** everywhere on that plane.

=== step === quiz
## Reading Both Slopes

Complete the sentence interpreting the partial slopes from `lm(rent ~ walk_min + sqft, data = listings)` (`walk_min = -18.694`, `sqft = 1.967`).

::fill-blank {"gate":true, "prompt":"Holding ___ fixed, each extra minute of walking is associated with an $18.69 ___ in predicted rent; holding ___ fixed, each extra square foot adds $1.97.", "blanks":["floor area","drop","walk time"], "bank":["floor area","drop","walk time","increase","overall mean"], "ok":"Exactly right. Every partial slope assumes the other predictor stays fixed, and the negative sign on walk_min means a drop in predicted rent.", "no":"Match each predictor with the other one held fixed, and check the sign in front of -18.694."}
::hint For the walk-time slope, the variable held fixed is the other predictor in the model (floor area).
::hint A negative slope (-18.694) means predicted rent goes down when walk time goes up.

=== step === concept
## How Does the Model Hold Size Fixed?

::prose-only concrete Row 3 vs Row 16 comparison explaining why sqft is subtracted from both walk_min and rent

The dataset has only three exact-size pairs, so `lm(rent ~ walk_min + sqft)` cannot simply filter to tied rows. Instead, it strips the linear effect of `sqft` out of **both** `walk_min` and `rent`.

Why remove `sqft` from `walk_min` too? Look back at our two opening apartments: a 500 sq ft studio (`5` min) and a 1,180 sq ft apartment (`18` min). Most of that 13-minute walk gap reflects apartment size, not a same-size walk comparison.

To compare walk time at the same floor area, R asks two parallel questions for every listing: how much farther or closer is it than expected for its `sqft`, and how much pricier or cheaper is it than expected for its `sqft`?

=== step === concept
## Leftover Walk Time: r_walk

Start with walk time. Fit `lm(walk_min ~ sqft, data = listings)` to find each apartment's expected walk time for its size, then keep the leftover: `actual - expected`.

| Listing | Actual walk | Expected for size | Leftover (`r_walk`) |
| --- | --- | --- | --- |
| Row 1 (580 sq ft) | 3 min | 6.99 min | -3.99 min |
| Row 8 (800 sq ft) | 7 min | 12.16 min | -5.16 min |
| Row 12 (800 sq ft) | 15 min | 12.16 min | +2.84 min |
| Row 13 (780 sq ft) | 17 min | 11.69 min | +5.31 min |

Notice Rows 8 and 12 (our 800 sq ft pair from earlier) share the exact same expected walk time (`12.16` min). Positive leftovers mean a unit is farther from transit than expected for its size; negative leftovers mean it is closer.

=== step === concept
## Now Subtract Size From Rent Too

Do the same subtraction for `rent` with `lm(rent ~ sqft, data = listings)`. Both Row 8 and Row 12 are 800 sq ft, so both share the same expected rent for their size:

| Listing | Actual rent | Expected for size | Leftover (`r_rent`) |
| --- | --- | --- | --- |
| Row 8 (800 sq ft) | $2,390 | $2,274.37 | +$115.63 |
| Row 12 (800 sq ft) | $2,210 | $2,274.37 | -$64.37 |

Subtracting the same expected rent leaves their **-$180** rent gap untouched (`-64.37 - 115.63 = -180`). Likewise, `r_walk` keeps their **+8 min** walk gap (`15 min` minus `7 min`, matching Row 12's `+2.84` minus Row 8's `-5.16`).

Doing that subtraction to **both** variables is called **residualization**.

=== step === quiz
## Reading a Walk-Time Residual

Before running residualization in R, pause to confirm you can read one `r_walk` leftover.

In the `r_walk` table, Row 12 (800 sq ft) has actual walk time 15 min, expected walk time 12.16 min, and `r_walk = +2.84`. What does `+2.84` mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Positive r_walk means actual walk time sits above the expected walk time for an 800 sq ft unit: 15 - 12.16 = +2.84 minutes farther from the station.", "no":"Remember the leftover rule: actual minus expected. Check whether 15 minutes is farther or closer than the 12.16 minutes expected for an 800 sq ft apartment."}
- It sits 2.84 minutes closer to the station than expected for an 800 sq ft unit
- It sits 2.84 minutes farther from the station than expected for an 800 sq ft unit
- It costs $2.84 more in rent per month than an average 800 sq ft unit
::hint Residuals subtract expected from actual: `15 - 12.16`.
::hint `r_walk` measures leftover minutes of walking, not dollars of rent.

=== step === concept
## Strip Out Size With Residuals

Now run both subtractions in R with `resid()`, verify that leftover walk time has zero linear link left with apartment size, and regress leftover rent on leftover walk time.

```r
# Remove the linear effect of sqft from both rent and walk_min, then regress
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
r_rent <- resid(lm(rent ~ sqft, data = listings))
r_walk <- resid(lm(walk_min ~ sqft, data = listings))
round(cor(r_walk, listings$sqft), 10)
#> [1] 0
round(coef(lm(r_rent ~ r_walk)), 3)
#> (Intercept)      r_walk 
#>       0.000     -18.694 
```

`cor(r_walk, listings$sqft)` prints `0` (even out to 10 decimal places), meaning leftover walk time has zero linear link left with apartment size.

`(Intercept)` prints `0.000` because residuals from a regression with an intercept always average to zero. Since a simple regression line passes through both means at `(0, 0)`, its predicted `r_rent` at `r_walk = 0` is `0`.

The slope on `r_walk` is **-18.694**, matching `full_fit`'s `-18.694` to the last printed digit. That exact equivalence is the **Frisch-Waugh-Lovell theorem**.

=== step === concept
## Watch Residualization Align the 20 Listings

See what those two `resid()` calls just did to the scatter plot. Both panels show the exact same 20 apartments before and after subtracting the linear trend of `sqft`.

<img src="www/lesson-diagrams/What-Holding-Other-Variables-Constant-Really-Means/residualization-pair.svg" alt="Side by side scatter plots showing raw listings sloping upward at plus 47.08 dollars per minute and residualized rent versus residualized walk time sloping downward at minus 18.69 dollars per minute while the same two 800 square foot apartments slope downward in both panels" class="lesson-diagram">

Watch rows 8 and 12 (the two 800 sq ft green dots). In the raw plot they already sloped down even though the full cloud sloped up; once `sqft` is stripped out, all 20 listings align around the same **-$18.69/min** line.

=== step === quiz
## Put Residualization in Order

Arrange these actions in the order that reproduces the partial slope of `walk_min` while holding `sqft` constant.

::reorder {"gate":true, "prompt":"Drag the four actions into the exact sequence that matches the walk_min slope in lm(rent ~ walk_min + sqft).", "ok":"That sequence produces the exact partial slope (-18.694) with a zero intercept.", "no":"Remember you must remove the linear part explained by sqft from both variables before running the final simple regression."}
- Regress both rent and walk_min on sqft and save the residuals (r_rent and r_walk)
- Confirm cor(r_walk, sqft) is 0 so no linear size trend remains
- Regress r_rent on r_walk with lm(r_rent ~ r_walk)
- Read the slope (-18.694) as the partial effect of walk_min holding sqft fixed
::hint Residuals come from regressing each variable on the variable you want to hold constant (sqft).
::hint The final regression uses the two leftover vectors, not the raw columns.

=== step === tryit
## Verify the Partial Slope Yourself

Now flip the roles to verify the partial slope of `sqft` (`1.967`) holding `walk_min` constant. Fill in the two `____` formulas inside `resid(lm(____, data = listings))` so both `rent` and `sqft` have the linear effect of `walk_min` removed, then run the block.

```r
# Verify the partial slope of sqft holding walk_min constant
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
r_rent <- resid(lm(____, data = listings))
r_sqft <- resid(lm(____, data = listings))
round(coef(lm(r_rent ~ r_sqft)), 3)
```

::check {"regex": "^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:^|\\n)(?:[^#\\n]*;)?[^#;\\n]*(?:<-|[^=!<>;\\n]=)(?![=])[^#;\\n<=]*\\br_(?:rent|sqft)\\b[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r_rent|r_sqft)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_rent[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings|listings\\$rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings)?)|data[ \\t]*=[ \\t]*listings[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min|listings\\$rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min))[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings|listings\\$rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings)?)|data[ \\t]*=[ \\t]*listings[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min|listings\\$rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min))[ \\t]*[)][ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_sqft[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings|listings\\$sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings)?)|data[ \\t]*=[ \\t]*listings[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min|listings\\$sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min))[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings|listings\\$sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min(?:[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?listings)?)|data[ \\t]*=[ \\t]*listings[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?walk_min|listings\\$sqft[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?listings\\$walk_min))[ \\t]*[)][ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(](?:(?:base::)?round[ \\t]*[(](?:(?:base::)?unname[ \\t]*[(](?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?)(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)]|(?:base::)?unname[ \\t]*[(](?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?|(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?round[ \\t]*[(](?:(?:base::)?unname[ \\t]*[(](?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?)(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)]|(?:base::)?unname[ \\t]*[(](?:base::)?round[ \\t]*[(](?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)][ \\t]*[)]|(?:base::)?unname[ \\t]*[(](?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|\"r_sqft\"|\\x27r_sqft\\x27)[ \\t]*\\x5D\\x5D))?|(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?r_rent[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?r_sqft[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate": true,"ok": "Spot on! Removing walk_min from both rent and sqft reproduces the exact multiple regression slope of 1.967 dollars per square foot.","no": "Regress rent on walk_min for r_rent, and regress sqft on walk_min for r_sqft, keeping the final lm(r_rent ~ r_sqft) call."}
::hint To hold walk_min constant, put walk_min on the right side of the tilde (~) in both resid(lm(...)) calls.
::hint The first blank removes walk_min from rent; the second removes walk_min from sqft.
::solution
```r
# Verify the partial slope of sqft holding walk_min constant
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
r_rent <- resid(lm(rent ~ walk_min, data = listings))
r_sqft <- resid(lm(sqft ~ walk_min, data = listings))
round(coef(lm(r_rent ~ r_sqft)), 3)
#> (Intercept)      r_sqft 
#>       0.000       1.967 
```

=== step === concept
## Measuring How Closely Walk Time and Size Move Together

With both partial slopes verified, we can calculate exactly why the simple slope flipped from `-$18.69` to `+$47.08`.

First, measure how tightly `walk_min` and `sqft` move together in `listings`. Check both their correlation (on the `-1` to `+1` scale introduced earlier) and a quick regression `lm(sqft ~ walk_min)` to put that link in sq ft per minute.

Here `coef(...)["walk_min"]` selects the slope by coefficient name, and `unname()` strips that predictor name from the printed label:

```r
# Measure how tightly walk_min and sqft move together across all 20 listings
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
round(cor(listings$walk_min, listings$sqft), 3)
#> [1] 0.886
size_slope <- unname(coef(lm(sqft ~ walk_min, data = listings))["walk_min"])
round(size_slope, 2)
#> [1] 33.44
```

A correlation of **0.886** indicates a strong positive linear link: farther apartments are almost always larger. And `size_slope` puts that link into concrete units: every extra minute of walking comes, on average, with **33.44 extra sq ft**.

=== step === concept
## Why Did the Slope Flip Sign?

Now combine that **33.44** sq ft/min link with the partial slopes from `full_fit`. In the code below, `b_sqft * size_slope` converts the extra floor area tied to one extra walk minute into dollars per minute:

<img src="www/lesson-diagrams/What-Holding-Other-Variables-Constant-Really-Means/slope-flip-tradeoff.webp" alt="A small emerald studio beside a charcoal rail track sits level with a horizontal dashed baseline, while farther along a gently downward-sloping emerald path a tall kraft-tan apartment block lifts a blank amber price tag high above the baseline" data-caption="The downward emerald path pulls rent lower, yet the taller kraft-tan building lifts the amber price tag far above the dashed baseline." class="lesson-intuition-img">

```r
# Decompose the simple walk_min slope into partial effect plus hidden size link
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
b_walk     <- coef(lm(rent ~ walk_min + sqft, data = listings))["walk_min"]
b_sqft     <- coef(lm(rent ~ walk_min + sqft, data = listings))["sqft"]
size_slope <- coef(lm(sqft ~ walk_min, data = listings))["walk_min"]
shift      <- b_sqft * size_slope
simple     <- b_walk + shift
round(c(partial = unname(b_walk), size_link = unname(size_slope),
        shift = unname(shift), simple = unname(simple)), 2)
#>   partial size_link     shift    simple 
#>    -18.69     33.44     65.77     47.08 
```

Multiplying unrounded `33.441` extra sq ft/min by `$1.9668/sq ft` adds **+$65.77/min** of hidden size bonus. Added onto the **-$18.69/min** walk penalty, that bonus flips the simple slope to `-18.69 + 65.77 = +$47.08/min`.

When a correlated predictor that is also linked to the outcome is left out, the resulting shift in the simple slope is **omitted variable bias**. If two predictors were completely uncorrelated (`size_link = 0`), the shift would be zero and both slopes would match.

=== step === quiz
## Estimate the Simple Slope Shift

Suppose a second neighborhood has the same partial effects (`-$18.69` per walk minute and `+$1.97` per sq ft), but floor area rises by only **+10 sq ft** per extra walk minute instead of +33.44. Slide to where the simple slope `lm(rent ~ walk_min)` would land.

::slider-guess {"gate":true, "min":-25, "max":50, "step":1, "start":25, "answer":1, "tol":3, "label":"Estimated simple walk-time slope", "unit":" $/min", "ok":"Nice estimate! Adding 10 times 1.97 (+19.70) to -18.69 pulls the simple slope right near +$1 per minute, shrinking a real -$18.69 penalty almost to zero.", "no":"Multiply the size link (+10 sq ft/min) by the partial size slope ($1.97/sq ft), then add that shift to -18.69."}
::hint Hidden size bonus = 10 extra sq ft multiplied by $1.97 per sq ft.
::hint Simple slope = partial walk effect (-18.69) plus that hidden size bonus (+19.70).

=== step === concept
## Check Whether the Data Actually Overlap

Regression makes "holding `sqft` fixed" sound effortless, but a formula cannot invent apartments that do not exist. Always plot the two predictors against each other first.

<img src="www/lesson-diagrams/What-Holding-Other-Variables-Constant-Really-Means/predictor-overlap.svg" alt="Scatter plot of floor area versus walk time showing thick overlap around 800 square feet from 7 to 17 minutes, vertical green ticks marking leftover walk time residuals, and an empty amber dashed box at 1,050 to 1,210 square feet and 2 to 11 minutes with zero listings" class="lesson-diagram">

That plot checks **overlap**: whether `walk_min` actually varies at a given floor area.

- **Green band, near 800 sq ft (760 to 840 sq ft):** 6 listings span 7 to 17 minutes, giving real comparison data.
- **Green vertical ticks** (`r_walk`): Row 8 (800 sq ft, 7 min vs 12.16 expected, `r_walk = -5.16`) and Row 13 (780 sq ft, 17 min vs 11.69 expected, `r_walk = +5.31`) show the leftover walk differences around the fitted `lm(walk_min ~ sqft)` line.
- **Amber box (1,050 to 1,210 sq ft, 2 to 11 minutes):** zero listings sit here, and in fact zero large listings (1,050+ sq ft) sit anywhere within **12 minutes**.

=== step === concept
## Spot Extrapolation in R

Now count how many listings sit in each region and ask `full_fit` to price a large apartment 4 minutes from the station. Here `&` requires both conditions to be `TRUE`, `sum()` counts `TRUE` rows as `1`, and `predict(..., newdata = ...)` plugs that hypothetical apartment into `full_fit`.

```r
# Check where walk_min actually varies across mid-size vs large apartments
listings <- data.frame(
  walk_min = c(3, 4, 5, 6, 7, 8, 9, 7, 9, 11, 13, 15, 17, 16, 17, 18, 20, 22, 23, 24),
  sqft     = c(580, 520, 500, 600, 540, 500, 560, 800, 820, 760, 840, 800, 780, 1140, 1080, 1180, 1100, 1160, 1080, 1120),
  rent     = c(1980, 1900, 1850, 2020, 1840, 1770, 1840, 2390, 2350, 2230, 2310, 2210, 2140, 2850, 2730, 2920, 2750, 2820, 2600, 2690)
)
full_fit <- lm(rent ~ walk_min + sqft, data = listings)
c(mid_units = sum(listings$sqft >= 760 & listings$sqft <= 840),
  large_near = sum(listings$sqft >= 1050 & listings$walk_min <= 12))
#>  mid_units large_near 
#>          6          0 
round(predict(full_fit, newdata = data.frame(walk_min = 4, sqft = 1150)), 2)
#>       1 
#> 3115.27 
```

The code confirms 6 mid-size listings (spanning 7 to 17 minutes in the plot) while zero large apartments sit within 12 minutes (`large_near = 0`; the closest large unit is 16 minutes away). Even so, the model happily prints **$3,115.27**. Predicting into that empty corner is **extrapolation**: extending the flat-surface formula beyond the observed data.

=== step === quiz
## What Holding Constant Can and Cannot Do

Select every statement that is **true** about `lm(rent ~ walk_min + sqft, data = listings)`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Multiple regression matches the residualized slope, and you always have to plot both predictors to make sure real overlap exists.", "no":"Check which statements describe what the linear residualization math actually guarantees versus what requires checking the data."}
- Its walk_min slope equals the slope from regressing resid(lm(rent ~ sqft, data = listings)) on resid(lm(walk_min ~ sqft, data = listings)).
- Adding sqft creates observed data for 1,150 sq ft apartments right next to the train station.
- A correlated omitted predictor can shrink a simple slope or flip its sign completely.
- The simple slope of walk_min always keeps the same sign as the partial slope.
::hint Remember our residualization check in R and the zero count inside large_near.
::hint Regression can project into empty regions, but it cannot add observations that were never collected.

=== step === quiz
## Match Each Term to Its Job

Match each concept to its plain-language meaning from the apartment example.

::match {"gate":true, "prompt":"Connect each term to what it describes.", "pairs":[["Partial slope","Effect of 1 extra minute of walking after removing the linear effect of floor area"],["Residualization","Subtracting what sqft predicts from both rent and walk_min before regressing"],["Omitted variable bias","Shift from -$18.69 to +$47.08 when correlated sqft is left out"],["Extrapolation","Predicting $3,115 for a big apartment 4 min away despite zero nearby listings"]], "ok":"All four pairs match cleanly.", "no":"Read each right-hand phrase and look for whether it describes the slope itself, the subtraction trick, the sign flip, or the empty corner of the plot."}
::hint Match the two concrete numbers (-$18.69 to +$47.08, and $3,115) first.
::hint Residualization is the two-step subtraction procedure using resid().

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Core Team: lm() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- [Gareth James et al.: An Introduction to Statistical Learning (2nd ed.)](https://www.statlearning.com/)
- [Nick Huntington-Klein: The Effect (Statistical Adjustment and Regression)](https://theeffectbook.net/)
- [Bruce E. Hansen: Econometrics Resources (Frisch-Waugh-Lovell Theorem)](https://www.ssc.wisc.edu/~bhansen/econometrics/)

=== step === complete
## You Verified a Partial Effect

You fitted `lm(rent ~ walk_min + sqft)`, saw why a correlated predictor turned a -$18.69 partial walk-time penalty into a +$47.08 simple slope, and verified by residualization that R's partial slope matches regressing leftover outcome on leftover predictor. You also checked predictor overlap so you know when "holding fixed" rests on real comparisons versus empty-region extrapolation.
