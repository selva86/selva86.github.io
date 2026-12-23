---
title: "Linear Regression, Properly Lesson 6: Leverage, Outliers, and Cook's Distance"
description: "Separate high-leverage points, vertical outliers, and truly influential observations in R using hatvalues(), rstandard(), cooks.distance(), and leave-one-out refits."
catalog_blurb: "Separate leverage from outliers and verify each point's real influence."
post_type: "LESSON"
curriculum_id: "4.60.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "6"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "Weighting-Observations-That-Deserve-Less-Say.html"
course_next: "Transformations-That-Earn-Their-Keep.html"
target_minutes: "14"
---

=== step === cover
## Leverage, Outliers, and Cook's Distance

<img src="www/lesson-scenes/The-One-Point-Carrying-Your-Regression.svg" alt="Tilted desk balance holding a small stack of brochures on the left and one heavy rush catalog on the right, beside a print ink roller" class="lesson-scene-img">

You manage job quotes at a commercial print shop. Every brochure quote depends on estimating total press hours from print-run size: quote too low and overtime eats your margin, quote too high and customers take their bids elsewhere.

You pull the last 18 print orders (print-run size in thousands of copies alongside total press hours) and fit a straight line. The summary prints a reassuring R-squared of 0.919, which makes the quoting formula look rock solid.

Every operator on the press floor knows plate setup takes about 2 hours and each extra thousand brochures adds roughly 15 minutes (0.25 hours). Yet your fitted line claims setup takes just 8.5 minutes (0.14 hours) and each extra thousand takes nearly 24 minutes (0.40 hours).

One huge rush catalog order sits far past the brochure runs. How do you tell which points sit far out on the predictor, which jump vertically off the trend, and which one is actually dragging your quoting line off course?

=== step === concept
## Meet the 18 Print Orders

Before calculating any diagnostic score, plot all 18 orders. Sixteen ordinary brochure runs cluster between 4,000 and 26,000 copies, with two orders standing apart for completely different reasons:

- **Order 9:** a 14,000-copy brochure where a folder roller jammed and stretched press time to 9.6 hours.
- **Order 18:** a 62,000-copy rush catalog with custom gloss plates that ran 27.0 hours.

In the plot below, compare the solid line fitted to all 18 orders against the dashed green line fitted to the 17 brochures alone.

<img src="www/lesson-diagrams/The-One-Point-Carrying-Your-Regression/print-shop-scatter.svg" alt="Scatter plot of 18 print orders showing 16 ordinary brochure runs from 4k to 26k copies, vertical outlier Order 9 at 14k and 9.6 hours, and rush catalog Order 18 at 62k and 27.0 hours pulling the solid all-18 line steeper than the dashed 17-brochure line" class="lesson-diagram">

Notice the vertical guide at `mean x = 17.7k`. Order 9 sits right near the middle of the horizontal axis, while Order 18 sits more than twice as far out as the biggest brochure run (26,000 copies). Run the code below to fit the line on all 18 orders and confirm the odd intercept and slope.

```r
# Build the 18 print-shop orders and fit the straight line
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
round(coef(fit_all), 3)
round(summary(fit_all)$r.squared, 3)
#> (Intercept)    copies_k
#>       0.142       0.396
#> [1] 0.919
```

That `0.142`-hour intercept (8.5 minutes) and `0.396`-hour slope (23.7 minutes per thousand) disagree sharply with the press crew's experience, even though R-squared sits at `0.919`.

=== step === quiz
## Predict What Happens Without Order 18

On all 18 orders, the fitted line has slope `0.396` and `R-squared = 0.919`. Removing **Order 18** (`62k, 27.0 hr`) leaves 17 brochure orders between 4,000 and 26,000 copies, including **Order 9** at `14k, 9.6 hr`. That drops the horizontal range of `copies_k` by more than half, from 58k down to 22k. Predict what happens to the **slope** and **R-squared** when you refit without Order 18.

::predict {"correct":3, "gate":true, "code":"fit_no18 <- lm(hours ~ copies_k, data = orders[-18, ])", "ok":"Spot on. The slope falls back to 0.246 hours per thousand (about 15 minutes), and R-squared drops from 0.919 to 0.728 because the wide horizontal range anchored by Order 18 is gone.", "no":"Watch both quantities separately: the slope flattens back toward the brochure cloud, and shrinking the horizontal span of copies_k makes R-squared fall, not rise."}
- Both the slope and R-squared rise sharply.
- The slope stays near 0.396 while R-squared drops.
- The slope drops toward 0.25 while R-squared also drops.
- Both stay almost unchanged because 17 orders remain.
::hint Press operators see about 0.25 hours per extra thousand brochures, well below the all-18 slope of 0.396 pulled up by Order 18 (62k, 27.0 hr).
::hint R-squared rewards a wide x-range; removing a far-right point that sits far from the brochure average in both x and y shrinks explained variation relative to the remaining spread (which still includes Order 9 at 14k, 9.6 hr).

=== step === concept
## Leverage: Sitting Far Out on X

Order 18 clearly dragged the line when removed. To separate distance along `x` from vertical surprise, start with just 4 print orders: three ordinary brochures (`8k`, `10k`, `12k` copies) and one larger job (`30k` copies). The average run size is `15k`, so `30k` sits far out on the horizontal axis while the first three cluster tightly near the center.

Run `hatvalues()` on that tiny 4-order fit. It returns a number called **leverage** (often written `h`) that measures how far each row's predictor value sits from the average predictor value.

```r
# Compute leverage on a 4-order example to see how distance from mean(x) behaves
tiny <- data.frame(
  copies_k = c(8, 10, 12, 30),
  hours = c(4.0, 4.5, 5.0, 9.5)
)
fit_tiny <- lm(hours ~ copies_k, data = tiny)
round(hatvalues(fit_tiny), 3)
sum(hatvalues(fit_tiny))
#>     1     2     3     4
#> 0.409 0.331 0.279 0.981
#> [1] 2
```

Read all four scores against the `15k` mean:

- **0.981 (30k copies):** Close to `1` (the maximum possible leverage) because `30k` sits `15k` above the mean, far away from the brochure cluster.
- **0.409 (8k copies) vs. 0.279 (12k copies):** `8k` carries more leverage than `12k` because `8k` sits `7k` from the `15k` mean while `12k` sits only `3k` away (and `10k`, `5k` away, lands in between at `0.331`).
- **Sum equals 2:** Adding all four scores (`0.409 + 0.331 + 0.279 + 0.981`) gives `2`, matching the number of fitted coefficients (2: the intercept and the slope).

=== step === concept
## How Leverage Behaves

::prose-only formula and three exact properties for the 4-order leverage output

Behind that 4-order output sits one formula. For simple regression with one predictor, row `i` has leverage `h_i = 1/n + (x_i - mean(x))^2 / sum((x - mean(x))^2)`, where `n` is the number of rows (here `n = 4`).

Why can `h_i` never exceed `1`? Picture the most extreme 4-order layout: three rows tied at `10` and one lonely row at `30` (`mean = 15`):

- Lonely row's squared gap: `(30 - 15)^2 = 225`
- Three tied rows together: `3 * (10 - 15)^2 = 3 * 25 = 75`
- Total squared distance is `75 + 225 = 300`, giving `h = 1/4 + 225/300 = 1/4 + 3/4 = 1`

Three exact properties follow directly from every `hatvalues()` call:

- **Range:** For models with an intercept, `h_i` sits between `1/n` (at `mean(x)`) and `1` (when one row stands alone and all other `n - 1` rows tie, giving `1/n + (n - 1)/n = 1`; for `n = 4`, that is the `1/4 + 3/4 = 1` above).
- **Total and average:** All leverage values sum to `p`, the number of fitted coefficients (here `p = 2` for intercept and slope), so the average leverage is `p / n`.
- **Predictor only:** The outcome `y` never appears in the formula. Leverage depends **only on** `x`.

=== step === concept
## Flagging High Leverage in the 18 Print Orders

A common screening rule flags rows with **h > 2 * p / n**, meaning more than twice the average leverage. For simple regression (`p = 2`), that cutoff is `4 / n`, which triggers once `n > 4` (with 4 or fewer rows, `4 / n` is at least `1`, which no row can beat). Remember that a flag means **inspect the row**, never delete it automatically.

For our 18 print orders (`n = 18`, `p = 2`), average leverage is `2 / 18 = 0.111`, so the screening cutoff is `2 * 2 / 18 = 0.222` (`which()` returns matching row numbers and `unname()` strips the row label so R prints the flagged row cleanly).

```r
# Check leverage across all 18 orders and compare against the 2 * p / n cutoff
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
hat <- hatvalues(fit_all)
round(2 * 2 / nrow(orders), 3)
round(hat[c(1, 9, 18)], 3)
unname(which(hat > 2 * 2 / nrow(orders)))
#> [1] 0.222
#>     1     9    18
#> 0.122 0.060 0.755
#> [1] 18
```

Against the 18-order mean of `17.7k` copies, three orders tell the story:

- **Order 18 (row 18, 62k copies):** scores `0.755` (more than 3 times the `0.222` cutoff) and is the only flagged row.
- **Order 1 (4k copies):** scores `0.122`, well below `0.222`.
- **Order 9 (14k copies):** scores `0.060`, right near the floor `1/18 = 0.056`, even though its roller jam pushed press time to 9.6 hours.

=== step === quiz
## Test What Moves Leverage

Suppose you open the press log for Order 18 and discover it still printed 62,000 copies, but it actually took `17.6` hours instead of `27.0` hours. After refitting, what will Order 18's leverage score `hatvalues()` be (currently `0.755`)?

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.30, "answer":0.76, "tol":0.04, "label":"Order 18 leverage when hours drops from 27.0 to 17.6", "unit":"", "ok":"Exactly right. Leverage stays identical at 0.755 because hatvalues() reads only the predictor copies_k, never the outcome hours.", "no":"Remember the formula for leverage: press hours (y) never enters it. Only the distance of 62k copies from mean(x) matters."}
::hint Check whether changing `hours` changes `copies_k` or `mean(copies_k)`.
::hint Recall Order 18's leverage from the previous R output: `0.755` (round to `0.75` or `0.76`).

=== step === concept
## Vertical Outliers and Self-Masking Residuals

Now look at the vertical axis: how far each order sits above or below the fitted line. In least squares, leverage `h` also equals the weight a row puts on its own predicted value, often written `y-hat` (that is why R calls it `hatvalues()`).

Bumping Order 18 by `1` hour (from `27.0` to `28.0`) pulls its fitted line up by `+0.755` hours. Its residual grows by only `1 - 0.755 = +0.245` hours, so high leverage hides part of its own vertical gap.

Run the block below to compare raw `resid()` (in hours) against **standardized residuals** (`rstandard()`), which rescale residuals into unitless standard-deviation units adjusted for leverage.

```r
# Compare raw residuals against standardized residuals for Orders 9 and 18
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
idx <- c(9, 18)
data.frame(
  order = idx,
  raw_resid = round(resid(fit_all)[idx], 2),
  hat = round(hatvalues(fit_all)[idx], 3),
  rstd = round(rstandard(fit_all)[idx], 2)
)
#>    order raw_resid   hat rstd
#> 9      9      3.92 0.060 2.60
#> 18    18      2.32 0.755 3.02
```

On raw residuals, Order 9 looks worse (`+3.92` hours vs. Order 18's `+2.32` hours). Yet once `rstandard()` adjusts for residual spread and leverage, Order 9 scores `+2.60` (unitless) while Order 18 jumps ahead of it to **+3.02**. Order 18's high leverage (`0.755`) had **pulled the fitted line up toward itself**, hiding part of its own vertical gap.

=== step === concept
## Why Standardized Residuals Divide by sqrt(1 - h)

Why did Order 18 flip above Order 9? A row with leverage `h` pulls its own fitted value by `h`, leaving only `1 - h` of its own vertical shift inside its residual.

Because random noise from the other rows also feeds into that fitted value, the residual's variance shrinks to `1 - h` of the model's overall residual variance (not `(1 - h)^2`, a standard least-squares result).

Taking the square root gives a typical residual spread of `sigma * sqrt(1 - h)`, where `sigma` is the model's overall residual spread printed by `sigma(fit_all)`. To undo that self-masking, `rstandard()` divides each raw residual by `sigma * sqrt(1 - h)`:

```r
# Inspect sigma and the sqrt(1 - h) scaling factor for Orders 9 and 18
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
round(sigma(fit_all), 3)
idx <- c(9, 18)
round(sqrt(1 - hatvalues(fit_all)[idx]), 3)
#> [1] 1.552
#>     9    18 
#> 0.969 0.495
```

- **Order 9 (raw residual +3.92 hr):** `sqrt(1 - 0.0603) = 0.969` (using unrounded `h = 0.0603`) barely changes the denominator (`1.552 * 0.969 = 1.50`), so dividing the unrounded residual by `sigma * sqrt(1 - h)` gives `rstd = +2.60`.
- **Order 18 (raw residual +2.32 hr):** `sqrt(1 - 0.755) = 0.495` cuts the denominator (`1.552 * 0.495 = 0.77`) roughly in half, lifting `rstd` to **+3.02**.

A common rule flags `|rstandard()| > 2` for inspection and `|rstandard()| > 3` as a strong vertical surprise. Here Order 9 clears `2`, and Order 18 clears `3`.

=== step === concept
## Three Archetypes Side by Side

Putting `hatvalues()` and `rstandard()` together separates three cases people often lump under "outlier." Only one of the three dramatically tilts the quoting slope.

<img src="www/lesson-diagrams/The-One-Point-Carrying-Your-Regression/three-diagnostics.svg" alt="Three side-by-side scatter plots of the print-shop data comparing vertical outlier Order 9, an on-trend high-leverage Order 18 at 17.6 hours, and actual influential Order 18 at 27.0 hours" class="lesson-diagram">

- **Vertical outlier (Panel A):** Unusual `y` near the center of `x` (Order 9's folder jam). High `|rstandard|`, tiny `hat`. The lines with and without it nearly overlap.
- **On-trend leverage point (Panel B):** Far out on `x`, yet right where the brochure line expects it (`17.6` hours at `62k` copies). High `hat`, tiny `|rstandard|`. Again, the lines nearly overlap.
- **Influential point (Panel C):** Far out on `x` **and** far off the trend (`27.0` hours at `62k` copies). Both `hat` and `|rstandard|` are large, so the solid line swings sharply away from the dashed brochure trend.

=== step === quiz
## Match Each Profile to Its Diagnosis

Match each diagnostic pattern to the type of observation it describes.

::match {"gate":true, "prompt":"Match each combination of leverage, standardized residual, and slope shift to the right label.", "pairs":[["Low hat, large |rstandard|, small slope shift","Vertical outlier"],["High hat, tiny |rstandard|, tiny slope shift","On-trend leverage point"],["High hat, large |rstandard|, big slope shift","Influential point"],["Low hat, tiny |rstandard|, sits near the trend","Typical brochure order"]], "ok":"Clean sweep. Leverage says where a point sits on x, standardized residual says whether it misses vertically, and influence requires both.", "no":"Focus on the two signals separately: high hat means extreme x, and large |rstandard| means unexpected y. Only both together tilt the slope sharply."}
::hint Compare Panel A (Order 9 near the center) against Panel B (far right, sitting right on the dashed line).
::hint An influential point is the only case where both `hat` and `|rstandard|` stand out at once.

=== step === concept
## Cook's Distance: Combining Both Signals

Checking `hatvalues()` and `rstandard()` separately tells you *why* a row stands out. **Cook's distance** (`cooks.distance()`) combines both signals into one influence score that measures how much all fitted values shift together when row `i` is removed.

```r
# Compare Cook's distance for Order 9, actual Order 18, and on-trend Order 18
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
orders_on <- orders
orders_on$hours[18] <- 17.6
fit_on <- lm(hours ~ copies_k, data = orders_on)
data.frame(
  case = c("Order 9 (jam)", "Order 18 (actual 27.0)", "Order 18 (on-trend 17.6)"),
  hat = round(c(hatvalues(fit_all)[9], hatvalues(fit_all)[18], hatvalues(fit_on)[18]), 3),
  rstd = round(c(rstandard(fit_all)[9], rstandard(fit_all)[18], rstandard(fit_on)[18]), 2),
  cook = round(c(cooks.distance(fit_all)[9], cooks.distance(fit_all)[18], cooks.distance(fit_on)[18]), 3)
)
#>                       case   hat rstd   cook
#> 1            Order 9 (jam) 0.060 2.60  0.218
#> 2   Order 18 (actual 27.0) 0.755 3.02 14.082
#> 3 Order 18 (on-trend 17.6) 0.755 0.04  0.002
```

A standard screening flag for Cook's distance (often written `D`) is **D > 4 / n** (`4 / 18 = 0.222` here, a separate rule from leverage's `2 * p / n` that happens to match when `p = 2`). Read all three scores against `0.222`:

- **Order 18 (actual 27.0 hr):** Cook's distance jumps to **14.082**, over 63 times the `0.222` flag and about 65 times Order 9's `0.218` (`64.7` times unrounded).
- **Order 18 (on-trend 17.6 hr):** Keeping `62k` copies on the brochure line leaves `hat` frozen at `0.755`, drops `rstd` to `0.04`, and crashes Cook's distance to **0.002**.
- **Order 9 (folder jam):** High `rstd` (`2.60`) with tiny `hat` (`0.060`) stops at **0.218**, just under the `0.222` flag.

=== step === concept
## Why the Cook's Distance Formula Works

::prose-only formula unpacks the concrete Cook's distance table on the previous step

Behind `cooks.distance()` sits one compact product: `D_i = (rstd_i^2 / p) * (h_i / (1 - h_i))`. Plugging in Order 18's values (`h = 0.755`, `rstd = 3.02`, `p = 2`) gives `1 - 0.755 = 0.245`, `0.755 / 0.245 = 3.08`, and `(3.02^2 / 2) * 3.08`, which is approximately `14.05` (or `14.082` using unrounded values).

That product automatically suppresses both non-influential cases:

- **Vertical outlier near center (Order 9):** `h = 0.060` makes `h / (1 - h) = 0.064` tiny, keeping `D_i` low even when `rstd^2` is large.
- **On-trend far-right point (Order 18 at 17.6 hr):** `rstd = 0.04` makes `rstd^2` drop near zero, wiping out `D_i` even when `h = 0.755` is huge.

Remember that Cook's `D > 4 / n` cutoff only coincides with leverage's `2 * p / n` when `p = 2`; in multi-predictor models (`p > 2`), `2 * p / n` grows with `p` while `4 / n` stays fixed.

=== step === widget
## Feel the Lever Arm Yourself

Before returning to the print shop's 18 orders, test the lever-arm effect in this separate 8-point sandbox (`x = 1` to `7` plus one far-right point at `x = 13`). The dashed line ignores the far-right point; the solid line includes it.

::widget leverage-point {}

Try dragging the far-right point near `y = 7.5` (right on the dashed trend line): the readout says "Barely budging it." Now drag it down to `y = 2.0` or `1.0` without changing `x = 13`, and watch the solid line pivot hard into "Highly influential."

Press **Run** in the R snippet inside the widget above to see Cook's distance computed in R for a separate fixed example where the far-right point sits at `y = 11`.

=== step === quiz
## Separate Fact From Myth

Select every statement that is **true** about `hatvalues()`, `rstandard()`, and `cooks.distance()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Leverage depends only on x, so an on-trend far point keeps its high hat score with tiny Cook's distance, and a self-masked influential point can have a smaller raw residual than a central outlier.", "no":"Re-check both traps: Order 18 had a smaller raw residual (2.32) than Order 9 (3.92), and a diagnostic flag tells you to inspect the job ticket, never to delete a row automatically."}
- An on-trend high-leverage point keeps a large hatvalues() score even when its Cook's distance is tiny.
- A point with a huge Cook's distance always has a larger raw residual than every other row.
- Moving a high-leverage point's y value onto the existing trend drops its Cook's distance toward zero without changing hatvalues().
- Whenever hatvalues() exceeds 2 * p / n, you should delete that row before fitting the model.
::hint Remember Order 9 (`raw_resid = 3.92`) versus Order 18 (`raw_resid = 2.32`).
::hint Diagnostic flags guide investigation; they are never an automatic delete button.

=== step === tryit
## Compute the Three Diagnostics in R

Complete the two blanks (`____`) to calculate standardized residuals with `rstandard()` and Cook's distance with `cooks.distance()` for `fit_all`, then run the code to verify which order carries the largest Cook's distance.

```r
# Compute standardized residuals and Cook's distance for all 18 orders
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
hat <- hatvalues(fit_all)
rstd <- ____(fit_all)
cook <- ____(fit_all)
idx <- which.max(cook)
c(order = idx, round(c(hat = hat[idx], rstd = rstd[idx], cook = cook[idx]), 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rstd[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?rstandard[ \\t]*[(][ \\t]*(?:model[ \\t]*=[ \\t]*)?fit_all[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:$|\\r?\\n|;))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cook[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?cooks\\.distance[ \\t]*[(][ \\t]*(?:model[ \\t]*=[ \\t]*)?fit_all[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:$|\\r?\\n|;))[\\s\\S]*$", "gate":true, "ok":"Nice work. Order 18 jumps straight to the top with hat = 0.755, rstd = 3.023, and cook = 14.082.", "no":"Replace the first blank with rstandard and the second blank with cooks.distance (both taking fit_all inside parentheses)."}
::hint `rstandard(fit_all)` computes standardized residuals, adjusting for `sqrt(1 - h)`.
::hint `cooks.distance(fit_all)` computes Cook's distance (note the dot and no apostrophe).
::solution
```r
# Compute standardized residuals and Cook's distance for all 18 orders
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
hat <- hatvalues(fit_all)
rstd <- rstandard(fit_all)
cook <- cooks.distance(fit_all)
idx <- which.max(cook)
c(order = idx, round(c(hat = hat[idx], rstd = rstd[idx], cook = cook[idx]), 3))
```

=== step === concept
## Confirm With a Leave-One-Out Refit

A high Cook's distance summarizes overall fitted-value movement in one unitless score, not how much your slope, intercept, or quotes shift in press hours. To measure sensitivity directly, refit the model with negative row indexing (`orders[-18, ]` and `orders[-9, ]`) and stack the three summaries with `rbind()` to compare the coefficients and R-squared.

```r
# Compare all 18 orders against leaving out Order 18 or Order 9
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
fit_no18 <- lm(hours ~ copies_k, data = orders[-18, ])
fit_no9 <- lm(hours ~ copies_k, data = orders[-9, ])
rbind(
  all_18 = round(c(coef(fit_all), r2 = summary(fit_all)$r.squared), 3),
  no_18  = round(c(coef(fit_no18), r2 = summary(fit_no18)$r.squared), 3),
  no_9   = round(c(coef(fit_no9), r2 = summary(fit_no9)$r.squared), 3)
)
#>        (Intercept) copies_k    r2
#> all_18       0.142    0.396 0.919
#> no_18        2.258    0.246 0.728
#> no_9        -0.186    0.401 0.953
```

- Removing **Order 18** puts the intercept back at `2.258` hours (about 2 hours of setup) and the slope at `0.246` hours per thousand (about 15 minutes), matching the press floor crew. Including Order 18 inflated the slope by **61%** (`0.396` vs. `0.246`).
- In that 17-brochure fit (`no_18`), `R-squared` falls to `0.728`, partly because Order 18's wide run-size span is gone and partly because keeping Order 9 leaves real downtime risk from occasional folder jams in the data.
- Removing **Order 9** barely shifts the slope (`0.396` to `0.401`, just `+0.005`) yet lifts R-squared from `0.919` to `0.953`. Chasing R-squared would tempt someone to drop Order 9 and ignore Order 18, exactly backwards.

=== step === concept
## Translate Slope Shifts Into Quote Gaps

Now see what that slope shift costs on real customer bids. `predict(model, newdata)` takes a fitted model and a tiny data frame of future job sizes (`jobs`), returning each model's estimated press hours.

```r
# Compare predicted press hours on four brochure sizes with and without Order 18
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
fit_no18 <- lm(hours ~ copies_k, data = orders[-18, ])
jobs <- data.frame(copies_k = c(5, 10, 20, 25))
data.frame(
  copies_k = jobs$copies_k,
  all_18 = round(predict(fit_all, jobs), 2),
  no_18  = round(predict(fit_no18, jobs), 2),
  gap_hr = round(predict(fit_all, jobs) - predict(fit_no18, jobs), 2)
)
#>   copies_k all_18 no_18 gap_hr
#> 1        5   2.12  3.49  -1.37
#> 2       10   4.10  4.72  -0.62
#> 3       20   8.06  7.18   0.88
#> 4       25  10.04  8.41   1.62
```

- Keeping Order 18 underquotes a `5k` brochure by **1.37 hours** (`2.12` vs. `3.49`), letting overtime eat your margin.
- Keeping Order 18 overquotes a `25k` brochure by **1.62 hours** (rounded from unrounded predictions near `10.04` and `8.41`), risking lost bids.
- Because the fitted line pivoted, small runs suffer negative gaps while larger brochure runs suffer positive gaps.

=== step === tryit
## Refit Without Order 18

Complete the two blanks (`____`) to drop row 18 with negative row indexing and compare the fitted coefficients side by side using `coef()`.

```r
# Refit the print-shop model without Order 18 and compare coefficients
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
fit_no18 <- lm(hours ~ copies_k, data = orders[____, ])
rbind(all_18 = round(coef(fit_all), 3), no_18 = round(____(fit_no18), 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_no18[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][^)#\\n]*(?:\\r?\\n[ \\t]*[^)#\\n]*){0,4}orders[ \\t]*[[][ \\t]*(?:-[ \\t]*(?:18|nrow[ \\t]*[(][ \\t]*orders[ \\t]*[)]|c[ \\t]*[(][ \\t]*18[ \\t]*[)])|c[ \\t]*[(][ \\t]*-[ \\t]*18[ \\t]*[)])[ \\t]*,[ \\t]*\\]\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?fit_no18[ \\t]*[)])[\\s\\S]*$", "gate":true, "ok":"Confirmed. Without Order 18, setup jumps from 0.142 to 2.258 hours and the run rate drops from 0.396 to 0.246 hours per thousand.", "no":"Use -18 inside orders[-18, ] to exclude row 18, and use coef(fit_no18) to extract the intercept and slope."}
::hint Negative row indexing `df[-i, ]` drops row `i` while keeping every column (keep the comma after `-18`).
::hint Look at the first entry in `rbind(...)` for the exact function that extracts intercept and slope.
::solution
```r
# Refit the print-shop model without Order 18 and compare coefficients
orders <- data.frame(
  order = 1:18,
  copies_k = c(4, 6, 7, 9, 10, 11, 13, 14, 14, 16, 17, 19, 20, 22, 23, 25, 26, 62),
  hours = c(2.9, 3.6, 3.5, 4.4, 4.2, 4.9, 5.1, 5.4, 9.6, 6.0, 6.1, 6.9, 6.8, 7.7, 7.6, 8.3, 8.4, 27.0)
)
fit_all <- lm(hours ~ copies_k, data = orders)
fit_no18 <- lm(hours ~ copies_k, data = orders[-18, ])
rbind(all_18 = round(coef(fit_all), 3), no_18 = round(coef(fit_no18), 3))
```

=== step === concept
## What to Do After You Flag a Row

Finding `cook = 14.082` never authorizes quietly deleting Order 18. Follow the same four steps in order every time:

1. **Flag** unusual rows with `hatvalues()`, `rstandard()`, and `cooks.distance()`.
2. **Refit** with and without each flagged row to measure how much slopes and quotes change. Checking sensitivity right after flagging tells you which flagged rows actually shift your quotes before you spend time digging through paper job tickets.
3. **Check** the original job ticket or source record to learn whether it is a typo or a real edge case.
4. **Act honestly:** correct verified recording errors, or report both fits side by side when the point is real.

| What the press log shows | Action to take | What to report |
|---|---|---|
| Recording error (for example, `2.7` hr mistyped as `27.0` hr) | Fix the number from the primary ticket and refit | Document the original value, corrected value, and updated fit |
| Legitimate different job type (Order 18: rush catalog with gloss plates and overtime) | Keep it in the raw dataset; do not delete silently | Report **both fits** side by side (all 18 orders vs. 17 brochures) and restrict brochure quotes to brochure runs |
| Legitimate rare snag in the same job type (Order 9: real folder-roller jam) | Keep it in the brochure dataset | Note the snag and keep the wider spread so quotes account for real downtime risk |

The one rule never to break: **never silently drop a legitimate observation just to raise R-squared** (such as hiding Order 9 to polish `0.919` into `0.953`).

=== step === quiz
## Put the Inspection Workflow in Order

A new print-shop dataset lands on your desk with one suspicious rush order. Drag these four workflow steps into the right order from first to last.

::reorder {"gate":true, "prompt":"Arrange the inspection workflow from first diagnostic check to final reporting step.", "ok":"Solid judgment. Flag unusual rows first, measure sensitivity with a leave-one-out refit so you know which rows move your quotes, inspect the original job ticket, and then correct verified typos or report both fits honestly.", "no":"Start with diagnostics, measure whether the flagged row actually moves slopes and quotes before pulling source records, then check the job ticket and decide how to report."}
- Flag unusual rows with hatvalues(), rstandard(), and cooks.distance().
- Refit with and without the flagged row to measure how much slopes and quotes change.
- Check the original job ticket or source record to learn whether it is a typo or a real edge case.
- Correct verified recording errors, or report both fits honestly when the point is real.
::hint Always screen the dataset with the three diagnostic functions before refitting or pulling records.
::hint Measure which flagged rows actually shift your quotes before digging through paper job tickets.

=== step === quiz
## Three Numbers, One Decision

Lock in how the three diagnostics work together by filling in the blanks.

::fill-blank {"gate":true, "prompt":"An extreme x value creates high ___, an unusual y value creates a large standardized ___, and only their combination creates high ___ measured by Cook's distance.", "blanks":["leverage","residual","influence"], "bank":["leverage","residual","influence","variance","correlation","intercept"], "ok":"Exactly right. Separate leverage (x distance), standardized residual (y surprise), and influence (both pulling the line), then verify impact with a refit and inspect the source record.", "no":"Match each slot to its role: x-axis extremity is leverage, vertical gap is residual, and moving the fitted line is influence."}
::hint `hatvalues()` measures the first slot, and `rstandard()` measures the second.
::hint `cooks.distance()` combines the first two into the third slot.

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team, [influence.measures: Regression Deletion Diagnostics (hatvalues, rstandard, cooks.distance)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/influence.measures.html)
- R Core Team, [lm: Fitting Linear Models](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- Penn State Department of Statistics, [STAT 462: Distinction Between Outliers and High Leverage Observations](https://online.stat.psu.edu/stat462/node/170/)
- R. Dennis Cook (1977), [Detection of Influential Observation in Linear Regression](https://doi.org/10.2307/1268249), Technometrics, 19(1), 15-18

=== step === complete
## You Can Audit Every Influential Point

You can now separate high-leverage rows (`hatvalues()`), vertical outliers (`rstandard()`), and genuinely influential observations (`cooks.distance()`) without getting fooled by high R-squared or self-masked raw residuals.

You also practiced verifying a flagged row's real impact with a leave-one-out refit (`orders[-18, ]`) and choosing an honest reporting action after checking the original source record, reporting both fits when an extreme case is legitimate. Next in the track, you will inspect curved relationships and see which transformations earn their keep.
