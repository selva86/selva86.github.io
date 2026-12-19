---
title: "Confidence Intervals and P-Values Lesson 4: Interval Coverage and Calibration"
description: "Check whether a 95% confidence interval actually traps the true mean 95% of the time on skewed data using z, t, and percentile bootstrap simulations."
catalog_blurb: "Simulate repeated intervals on skewed data to verify actual 95% coverage."
post_type: "LESSON"
curriculum_id: "4.30.4"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "4"
course_total: "7"
lesson_access: "pro"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "Inference-by-Simulation-Instead-of-Formula.html"
course_next: "Standard-Errors-You-Can-Trust.html"
target_minutes: "6"
webr: true
mathjax: false
---

=== step === cover
## Interval Coverage and Calibration

<img src="www/lesson-scenes/Checking-That-Your-Intervals-Actually-Cover.svg" alt="Kraft parcel box, stopwatch, and packing tape roll on a bench" class="lesson-scene-img">

An online bookstore times how long staff take to pack each parcel. Most paperback orders wrap up in a few minutes, while rare multi-box gift orders stretch past 30 minutes.

A manager pulls 10 orders and prints a 95% confidence interval for the true average packing time. Two questions matter before trusting that range:

- Does a 95% recipe actually catch the true average 95 times out of 100?
- When it falls short, what goes wrong inside the data?

=== step === concept
## What 95% Confidence Actually Promises

Take a bookstore where the true average packing time is known to be 8.0 minutes. Suppose we draw four batches of 10 parcels and build a 95% confidence interval for each batch.

| Batch | Sample mean (min) | 95% interval (min) | Covers 8.0? |
| --- | --- | --- | --- |
| A | 6.7 | [2.0, 11.5] | Yes |
| B | 10.7 | [4.0, 17.4] | Yes |
| C | 8.6 | [1.6, 15.5] | Yes |
| D | 5.1 | [2.3, 7.9] | No |

Each finished interval either traps 8.0 or misses it. Three of these four batches catch 8.0, a 75% hit rate on a tiny test.

Across thousands of fresh batches, that hit rate is called **coverage**. **Calibration** means actual coverage matches the 95% label on the printout.

=== step === quiz
## Check Your Intuition on Coverage

A team simulates 1,000 batches from a population whose true mean is 8 minutes. Their 95% interval recipe traps 8 in 870 batches and misses in 130 batches.

What does that result show?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Actual coverage of 87% falls 8 points short of the 95% label, so the recipe is overconfident here.", "no":"Focus on the gap between 870 out of 1,000 (87%) and the promised 95%. A single batch never carries an 87% probability, and the true mean was fixed at 8."}
- Each individual interval carries an 87% chance of being right, and nothing is broken.
- The recipe is undercovering and is poorly calibrated for this batch size and shape.
- The 130 missed intervals prove the true mean is no longer 8 minutes.
::hint Compare 870 out of 1,000 with the 950 hits that a well-calibrated 95% recipe should produce.

=== step === concept
## Meet the Skewed Packing Times

To test interval recipes honestly, start by seeing the shape of the data. Here are 30 realistic parcel packing times in minutes from our bookstore bench (mean 8.06, median 5.85, range 1.2 to 43.9).

Switch between **histogram** and **boxplot** below to compare the pileup of fast orders against the long upper tail.

::widget chart-plotter {"data":[{"x":"parcels","y":4.2},{"x":"parcels","y":8.8},{"x":"parcels","y":3.1},{"x":"parcels","y":3.1},{"x":"parcels","y":6.6},{"x":"parcels","y":20.9},{"x":"parcels","y":5.8},{"x":"parcels","y":4.9},{"x":"parcels","y":25.1},{"x":"parcels","y":5.9},{"x":"parcels","y":1.9},{"x":"parcels","y":3.1},{"x":"parcels","y":14.8},{"x":"parcels","y":7.2},{"x":"parcels","y":11},{"x":"parcels","y":8.3},{"x":"parcels","y":1.5},{"x":"parcels","y":7.8},{"x":"parcels","y":8.6},{"x":"parcels","y":1.2},{"x":"parcels","y":2.3},{"x":"parcels","y":43.9},{"x":"parcels","y":3.6},{"x":"parcels","y":3.9},{"x":"parcels","y":9.4},{"x":"parcels","y":7.7},{"x":"parcels","y":2.7},{"x":"parcels","y":6.5},{"x":"parcels","y":3.9},{"x":"parcels","y":4.1}],"geoms":["histogram","boxplot"],"x":"group","y":"minutes","code":{"histogram":"ggplot(df, aes(minutes)) +\n  geom_histogram(bins = 8)","boxplot":"ggplot(df, aes(group, minutes)) +\n  geom_boxplot()"}}

Click Run to render the full ggplot2 chart, where the boxplot draws the three slowest parcels (20.9, 25.1, and 43.9 minutes) as standalone outlier dots.

That long upper stretch is **right skew**. In a small sample of 5 or 10 parcels, most draws miss those rare orders of 25 to 44 minutes. That pulls the sample mean down and shrinks its spread.

=== step === concept
## Three Interval Recipes on One Scoreboard

Now let us line up three standard recipes that all promise 95% coverage for a population mean. First, `SE` is the standard error, `sd(x) / sqrt(n)`, measuring how much the sample mean bounces.

For sample size `n`, `df = n - 1` is the degrees of freedom. At `n = 5` (`df = 4`), `z` uses `1.96` while `t` uses `2.78`, making the `t` interval 42% wider.

A two-sided 95% interval leaves 2.5% in each tail, so `qt(0.975, df = n - 1)` returns the 97.5th percentile (cumulative probability 0.975) of the `t` curve.

| Recipe | How it builds the 95% range | Key assumption or blind spot |
| --- | --- | --- |
| `z` interval | Mean plus or minus `1.96 * SE` | Assumes bell-shaped means and known spread |
| `t` interval | Mean plus or minus `qt(0.975, df = n - 1) * SE` | Widens for estimated spread, still assumes bell-shaped data |
| Percentile bootstrap | 2.5th to 97.5th percentiles of resampled means | No bell-curve formula, yet relies on the sample containing the tail |

Notice that all three carry the exact same 95% label. Next, we compare their actual coverage on skewed packing times at `n = 10`.

=== step === widget
## Compare All Three Recipes at n = 10

Below is the long-run 95% coverage of all three recipes on right-skewed packing times (mean 8 minutes, batches of `n = 10`), alongside the 95% nominal target.

Inspect the bar heights: all three fall short of 95%, with `t` closest and `Bootstrap` lowest. Click **Run** to see exact ggplot2 axes and the dashed 95% line.

::widget chart-plotter {"data":[{"x":"Nominal 95%","y":95.0},{"x":"t interval","y":90.4},{"x":"z interval","y":87.1},{"x":"Bootstrap","y":85.9}],"geoms":["bar"],"x":"recipe","y":"coverage","code":{"bar":"ggplot(df, aes(factor(recipe, levels = recipe), coverage)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 95, linetype = \"dashed\") +\n  labs(x = \"recipe\", y = \"coverage (%)\")"}}

Those long-run percentages come from 10,000 simulated batches for `z` and `t`, and 4,000 batches (500 resamples each) for percentile bootstrap.

=== step === quiz
## Spot Why Only the Recipe Moved

On those right-skewed packing times at `n = 10`, **t interval** hit **90.4%**, **z interval** hit **87.1%**, and **Bootstrap** hit **85.9%** against the **95%** target.

Which two statements follow directly from that comparison?

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Comparing against the same skewed population proves the shortfall belongs to the recipes, and the t cutoff widens for estimated spread.", "no":"Look again at the bar heights against the 95% target. Bootstrap was lowest at 85.9%, and no single interval reveals whether the recipe is undercovering."}
- All three recipes fall short of 95% on the same skewed population at n = 10, showing the shortfall belongs to the recipes.
- Percentile bootstrap guarantees 95% coverage even on small skewed samples of size 10.
- At n = 10, the t interval beats the z interval because its wider cutoff accounts for estimating spread.
- One printed confidence interval tells you when actual coverage has dropped to 87.1%.
::hint One true choice compares all three bars against 95%; the other compares the z and t cutoffs.

=== step === concept
## Check Coverage at Scale in R

The chart shows the long-run scoreboard, and you can verify `z` and `t` coverage yourself in just a few lines of R across 2,000 batches of `n = 10`.

Three quick R details appear below:

- `rexp(n, rate = 1 / mu)` draws right-skewed times with mean `mu = 8`, because `rexp()` takes the rate (1 divided by the mean).
- `&&` checks that both ends hold, and `mean(hit)` counts `TRUE` as `1` and `FALSE` as `0`.
- `|>` passes the result into `round(3)`.

```r
# Compare actual 95% z and t coverage over 2,000 skewed samples (n = 10)
set.seed(2026)
n <- 10
mu <- 8
sim_cover <- function(cutoff) {
  hit <- replicate(2000, {
    x <- rexp(n, rate = 1 / mu)
    se <- sd(x) / sqrt(n)
    lo <- mean(x) - cutoff * se
    hi <- mean(x) + cutoff * se
    lo <= mu && mu <= hi
  })
  mean(hit)
}
c(z = sim_cover(1.96), t = sim_cover(qt(0.975, df = n - 1))) |> round(3)
#>     z     t
#> 0.868 0.901
```

On 2,000 fresh batches, the `z` interval covers only **86.8%** (about 8 points below 95%). The `t` interval improves to **90.1%**, yet it still falls nearly 5 points short.

=== step === concept
## Why Skewed Intervals Miss on One Side

Total coverage only tells half the story. Next, compare *which side* of 8 minutes the `t` interval misses on when we draw 10,000 batches of `n = 10` from a bell-shaped versus a skewed population.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/asymmetric-misses.svg" alt="Bar chart comparing total coverage and miss direction at n equals 10 for bell-shaped versus skewed data" class="lesson-diagram">

On bell-shaped data, misses split almost evenly: **2.7%** end below 8 and **2.6%** start above 8, giving **94.7%** coverage.

A 10-parcel batch of all quick orders averages 5.1 minutes with small spread, giving [2.3, 7.9] - ending below 8.0 so 8.0 sits above. A batch holding one 30-minute order stretches well past 8.0.

On skewed packing times, **9.2%** end below 8 (8 sits above) while only **0.4%** start above 8, leaving **90.4%** coverage across 10,000 runs (right beside the 90.1% we saw across 2,000 runs).

Because skewed samples often miss those rare long orders, both their mean and spread drop together, leaving the upper end too short.

=== step === quiz
## Predict the Bell-Shaped z Shortcut

Now leave skew aside for one moment. Suppose packing times truly follow a **bell-shaped** normal curve with mean 8 and standard deviation 2, and we draw tiny batches of `n = 5`.

Here `rnorm()` draws bell-shaped times, and single `&` checks each of the 10,000 batches at once. Predict what coverage the `z` interval (`1.96`) achieves over many runs.

::predict {"correct":2, "gate":true, "code":"mean(lo_z <= 8 & 8 <= hi_z)  # rnorm(5, mean = 8, sd = 2)", "ok":"Right! With n = 5, the sample spread bounces wildly, so a fixed 1.96 cutoff leaves z coverage around 88% (87.8% exact) even on perfectly bell-shaped data.", "no":"Think about using 1.96 when the sample spread is estimated from only 5 points. The true t cutoff qt(0.975, df = 4) = 2.78 is much wider than 1.96."}
- About 95%, because the population is perfectly bell-shaped.
- About 88%, because 1.96 ignores the uncertainty in estimating spread from 5 points.
- About 99%, because small samples always make intervals extra wide.
::hint At n = 5 (df = 4), the true t cutoff is 2.78, far wider than the fixed 1.96 that z uses.

=== step === concept
## Test the Percentile Bootstrap Too

With `z` and `t` both falling short on skewed packing times, you might hope resampling fixes the gap. Let us test the percentile bootstrap across 500 batches of `n = 10` parcels with `200` resamples per batch.

In each batch, `sample(x, 10, replace = TRUE)` draws a resample, and `quantile(..., c(0.025, 0.975))` takes the middle 95%.

Because `replicate()` stacks each batch's 3 results as a column, `rowMeans(res)` averages each row across all 500 batches.

```r
# Measure percentile bootstrap coverage and miss directions (n = 10, skewed)
set.seed(2026)
res <- replicate(500, {
  x <- rexp(10, rate = 1 / 8)
  bmeans <- replicate(200, mean(sample(x, 10, replace = TRUE)))
  qs <- quantile(bmeans, c(0.025, 0.975), names = FALSE)
  c(cover = qs[1] <= 8 && 8 <= qs[2], below = qs[2] < 8, above = qs[1] > 8)
})
rowMeans(res) |> round(3)
#> cover below above
#> 0.830 0.138 0.032
```

Here coverage is **83.0%**, with **13.8%** ending below 8 versus just **3.2%** starting above 8. Over 4,000 runs with 500 resamples each (plotted next), coverage settles at **85.9%**.

Resampling can only draw from the 10 parcels you already have. If those 10 missed the rare 30-minute tail, every resample misses it too.

=== step === concept
## Watch Larger Samples Close the Coverage Gap

All three recipes undercover at `n = 5` and `n = 10` on skewed packing times. The chart below tracks actual coverage as sample size doubles from `5` to `80` against the dashed 95% promise.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/coverage-vs-n.svg" alt="Line chart showing actual 95 percent interval coverage climbing from around 80 to 88 percent at n equals 5 up to 93.5 to 94.0 percent at n equals 80" class="lesson-diagram">

At `n = 5`, coverage sits far below target (`79.7%` bootstrap, `81.2%` `z`, `88.0%` `t`). By `n = 10`, every recipe improves yet stays under `91%`.

By `n = 80`, all three converge between **93.5% and 94.0%**, close to the 95% line. Larger batches capture the long tail reliably and pull the distribution of sample means closer to a bell curve.

=== step === quiz
## Match Each Recipe to Its Blind Spot

Match each interval recipe to the exact reason it undercovers at `n = 5` on right-skewed parcel packing times.

::match {"gate":true, "prompt":"Connect each recipe to its main failure mode on tiny skewed samples.", "pairs":[["z interval","Uses 1.96 without widening for estimated spread or skew"],["t interval","Widens for estimated spread, yet assumes bell-shaped data"],["Percentile bootstrap","Resamples only a tiny draw that often lacks the long tail"]], "ok":"Exactly right. Knowing why each recipe falls short tells you when to trust a 95% label and when to test it.", "no":"Check which ingredient each recipe ignores: z ignores both spread estimation and skew, t accounts for spread estimation only, and bootstrap depends on what landed in your sample."}
::hint Remember which recipe uses a fixed 1.96 cutoff, which uses a t cutoff, and which draws repeatedly from the sample in hand.

=== step === tryit
## Measure t-Interval Coverage Yourself

Now test a larger batch size yourself. The starter code below measures 95% **z**-interval coverage on `2,000` right-skewed samples of `n = 20` packing times (true mean `8` minutes); the starter prints `0.904`.

Replace `1.96` in `k` with the matching 95% **t** cutoff using `qt()` and degrees of freedom `n - 1`, then run the code.

```r
# Replace 1.96 with the 95% t cutoff using qt() and df = n - 1
set.seed(2026)
n <- 20
mu <- 8
k <- 1.96
hit <- replicate(2000, {
  x <- rexp(n, rate = 1 / mu)
  se <- sd(x) / sqrt(n)
  mean(x) - k * se <= mu && mu <= mean(x) + k * se
})
round(mean(hit), 3)
```

::check {"regex":"(?:^|[;\\r\\n])[ \\t]*k[ \\t]*(?:<<?-|=)[ \\t]*(?:qt[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F)|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F))[ \\t]*[)]|abs[ \\t]*[(][ \\t]*qt[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F)|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F))[ \\t]*[)][ \\t]*[)]|-[ \\t]*qt[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2|1[ \\t]*-[ \\t]*0?[.]9750*|[(][ \\t]*1[ \\t]*-[ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)(?:[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:TRUE|T))?|(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F)|df[ \\t]*=[ \\t]*(?:n[ \\t]*-[ \\t]*1|20[ \\t]*-[ \\t]*1|19)[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]05[ \\t]*/[ \\t]*2|0?[.]0250*)|0?[.]95[ \\t]*[+][ \\t]*(?:0?[.]0250*|0?[.]05[ \\t]*/[ \\t]*2)|[(][ \\t]*1[ \\t]*[+][ \\t]*0?[.]95[ \\t]*[)][ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*(?:lower[.]tail[ \\t]*=[ \\t]*)?(?:FALSE|F))[ \\t]*[)])(?=[ \\t]*(?:;|#[^\\n]*|\\r?\\n|$))(?![\\s\\S]*(?:;|\\r?\\n)[ \\t]*k[ \\t]*(?:<<?-|=)(?!=))", "gate":true, "ok":"Nice work! Switching to qt(0.975, df = n - 1) lifts coverage at n = 20 from 0.904 to 0.918, still about 3 points below 95% because skew lingers.", "no":"Update k using qt() with cumulative (lower-tail) probability 0.975 (leaving 2.5% in each tail) and degrees of freedom n - 1 (which equals 19 here). Keep the rest of the loop intact."}
::hint For a two-sided 95% interval, leave 2.5% in each tail, so pass 0.975 as the first argument to qt().
::hint Set df = n - 1 inside qt(), which evaluates to 19 when n is 20.
::solution
```r
# Compute 95% t-interval coverage over 2,000 skewed samples (n = 20)
set.seed(2026)
n <- 20
mu <- 8
k <- qt(0.975, df = n - 1)
hit <- replicate(2000, {
  x <- rexp(n, rate = 1 / mu)
  se <- sd(x) / sqrt(n)
  mean(x) - k * se <= mu && mu <= mean(x) + k * se
})
round(mean(hit), 3)
#> [1] 0.918
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Student t Distribution (qt)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html)
- [R Documentation: The Exponential Distribution (rexp)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [Hesterberg (2015), What Teachers Should Know About the Bootstrap, The American Statistician](https://doi.org/10.1080/00031305.2015.1089789)
- [Hesterberg (2014), Open-Access Preprint on arXiv](https://arxiv.org/abs/1411.5279)

=== step === complete
## Ready to Audit Your Intervals

You can now test whether a 95% interval recipe keeps its promise by simulating repeated samples from a known distribution and counting hits against the true mean.

You also saw why right skew pushes `z`, `t`, and percentile bootstrap intervals below 95% at small `n`, mostly by ending below the truth, and how larger samples close that gap.
