---
title: "Bayesian Data Analysis Lesson 4: Bayesian Hierarchical Models and Partial Pooling"
description: "Contrast no pooling, complete pooling, and partial pooling. Compute precision-weighted shrinkage in base R and verify lower prediction error across groups."
catalog_blurb: "Estimate noisy group averages reliably by shrinking small groups toward the mean."
post_type: "LESSON"
curriculum_id: "4.110.4"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "4"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Your-First-Bayesian-Regression.html"
course_next: "Checking-a-Bayesian-Model-Before-and-After.html"
lesson_access: "pro"
target_minutes: "13"
webr: true
mathjax: false
---

=== step === cover
## Bayesian Hierarchical Models and Partial Pooling

<img src="www/lesson-scenes/Partial-Pooling-and-the-Shrinkage-It-Buys.svg" alt="Flat textbook illustration of a bicycle wheel, stopwatch, repair clipboard with dots pulled toward a dashed center line, and an open-ended wrench" class="lesson-scene-img">

You manage a city bike-repair co-op with 8 neighborhood shops. Before the busy summer rush, you must decide whether to rewrite the standard tune-up checklist across the whole network based on whichever shop looks fastest.

During a spring week, each shop records turnaround times in minutes for standard tune-ups. Alder is a tiny Saturday pop-up that handled just 3 bikes, while Pine is a flagship workshop that tuned 63 bikes. Across all 189 bikes combined, the co-op average is 60 minutes.

You would expect most shops to cluster near 60 minutes, differing by a few minutes from bench layout or tool setup. Instead, Alder posts a jaw-dropping 40-minute average, 20 minutes faster than the co-op, while Birch averages 75 minutes across only 6 bikes. Should you trust Alder's 40-minute streak, or how should you estimate each shop's true speed without chasing luck or erasing real differences?

=== step === concept
## Eight Shops, Very Different Sample Sizes

Start with the raw numbers from all 8 shops. Individual tune-ups vary inside the same shop because one bike needs a quick brake adjustment while another arrives with a rusted cable.

Suppose long-run co-op logs show that bike-to-bike turnaround time has a standard deviation of `sigma = 18` minutes inside a shop. A shop's sample mean has standard error `SE = sigma / sqrt(n)`, so smaller shops carry much noisier averages.

```r
# Build the 8-shop bike tune-up dataset and compute sampling SEs
shops <- data.frame(
  shop = c("Alder", "Birch", "Cedar", "Elm", "Fern", "Maple", "Oak", "Pine"),
  n    = c(3, 6, 9, 15, 21, 27, 45, 63),
  raw  = c(40, 75, 52, 66, 56, 64, 57, 61)
)
sigma <- 18
shops$se <- round(sigma / sqrt(shops$n), 1)
print(shops, row.names = FALSE)
#>   shop  n raw   se
#>  Alder  3  40 10.4
#>  Birch  6  75  7.3
#>  Cedar  9  52  6.0
#>    Elm 15  66  4.6
#>   Fern 21  56  3.9
#>  Maple 27  64  3.5
#>    Oak 45  57  2.7
#>   Pine 63  61  2.3
```

Look at the top and bottom rows. Alder (`n = 3`) has a standard error of `10.4` minutes, over four times noisier than Pine (`n = 63`, `SE = 2.3` minutes).

=== step === concept
## Two Extremes: No Pooling vs. Complete Pooling

When you compare groups of very different sizes, two simple habits pull you to opposite extremes.

- **No pooling:** trust each shop's own raw mean (`Alder = 40`, `Birch = 75`, `Pine = 61`). Tiny shops swing wildly on a handful of easy or unlucky bikes.
- **Complete pooling:** ignore shop labels and assign every shop the bike-weighted co-op average across all 189 bikes (`sum(n * raw) / sum(n) = 60.0` minutes). This erases potential differences between well-measured shops like Oak (`n = 45, raw 57`) and Maple (`n = 27, raw 64`).

<img src="www/lesson-diagrams/Partial-Pooling-and-the-Shrinkage-It-Buys/three-pooling-approaches.svg" alt="Three side-by-side panels comparing no pooling, partial pooling, and complete pooling for all eight bike repair shops around the 60-minute bike-weighted co-op average" class="lesson-diagram">

Notice how the middle panel previews partial pooling, which we build next: it keeps steady large shops almost right where they sit while pulling shaky tiny shops back toward 60 minutes.

=== step === quiz
## Spot the Risk of Each Extreme

Match each description to the pooling choice or shop it describes.

::match {"gate":true, "prompt":"Match each statement on the left to the best label on the right.", "pairs":[["Treats every shop alone using only its own bikes","No pooling"],["Assigns all 8 shops the 60.0-minute co-op average","Complete pooling"],["Low SE (2.3 min) makes its raw mean steady","Pine (63 bikes)"],["High SE (10.4 min) makes its raw mean noisy","Alder (3 bikes)"]], "ok":"Spot on. No pooling trusts every noisy shop alone, while complete pooling flattens every shop to 60.0 minutes.", "no":"Look back at the SE values: Pine has 63 bikes (SE 2.3) and Alder has 3 bikes (SE 10.4)."}
::hint Compare the two pooling strategies by whether they keep shop differences or collapse everyone to 60.0 minutes.

=== step === concept
## The Middle Ground: Borrowing Strength Across Shops

Instead of treating the 8 shops as unrelated islands or identical clones, treat them as members of one co-op whose true speeds share a common distribution centered on the grand mean of `60` minutes.

In a **Bayesian hierarchical model** (two levels: bikes inside shops, shops inside the co-op), that shared distribution acts as a prior for every shop's true average. Updating that prior with a shop's own bikes produces **partial pooling**, pulling extreme estimates toward 60 minutes, an effect called **shrinkage**.

Because small shops supply weak evidence, they **borrow strength** from the rest of the co-op and shrink much harder than busy shops:

| Shop | Bikes `n` | Evidence from own bikes | How much shrinkage? |
| :--- | ---: | :--- | :--- |
| Alder | 3 | Very thin (`SE = 10.4`) | Heavy pull toward 60 |
| Cedar | 9 | Moderate (`SE = 6.0`) | Balanced pull toward 60 |
| Pine | 63 | Strong (`SE = 2.3`) | Barely moves |

=== step === concept
## Measuring Signal Against Noise

To turn that intuition into exact numbers, compare two variances measured in squared minutes. Inside each shop, bike-to-bike noise has `sigma = 18` (`sigma^2 = 324`), so a shop mean's **sampling variance** is `SE^2 = sigma^2 / n`.

Suppose past co-op logs show true shop speeds vary around 60 minutes with a between-shop standard deviation of `tau = 6` minutes (variance `tau^2 = 36`).

Compare sampling variance to total spread (sampling variance plus true shop spread) for three shops:

| Shop | Bikes `n` | Sampling variance `sigma^2 / n` | True spread `tau^2` | Noise share of total |
| :--- | ---: | ---: | ---: | ---: |
| Alder | 3 | `324 / 3 = 108` | 36 | `108 / (108 + 36) = 0.750` |
| Cedar | 9 | `324 / 9 = 36` | 36 | `36 / (36 + 36) = 0.500` |
| Pine | 63 | `324 / 63 = 5.14` | 36 | `5.14 / (5.14 + 36) = 0.125` |

When sampling variance is 3 times larger than true shop spread (like Alder's `108` vs. `36`), `3` of `4` parts of the weight (`75%`) go to the grand mean. Next, we confirm why this exact ratio is the optimal weight using precision.

=== step === concept
## The Shrinkage Weight B

Call that noise share the **shrinkage weight** `B`, the fraction of weight placed on the grand mean:

```text
B = (sigma^2 / n) / (sigma^2 / n + tau^2)
```

Recall **precision** = `1 / variance` from Lesson 3, so `B` equals Lesson 3's prior share of total precision:

```text
prior_precision = 1 / tau^2
data_precision  = 1 / (sigma^2 / n) = n / sigma^2

B = prior_precision / (data_precision + prior_precision)
  = (1 / tau^2) / (n / sigma^2 + 1 / tau^2)
  multiply top and bottom by (tau^2 * sigma^2 / n):
  top    -> sigma^2 / n
  bottom -> tau^2 + sigma^2 / n
B = (sigma^2 / n) / (sigma^2 / n + tau^2)
```

That single ratio covers both pooling extremes (`B` approaches `1` when `n` or `tau` is tiny, and `B` approaches `0` when `n` is huge):

| Extreme case | Shrinkage weight `B` | What it does |
| :--- | :--- | :--- |
| Tiny `n` or tiny `tau` | `B` near `1` | Pull hard toward grand mean |
| Huge `n` | `B` near `0` | Trust shop's own mean |

=== step === quiz
## Check Where B Moves for a Busy Shop

Suppose a busy co-op shop logs `n = 180` bikes in a week, so its sampling variance `sigma^2 / n = 1.8` is tiny compared to `tau^2 = 36`. Where does its shrinkage weight `B` land?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. When sampling variance (1.8) is tiny next to true shop spread (36), B = 1.8 / (1.8 + 36) is about 0.05, close to 0, so the shop trusts its own mean.", "no":"Put 1.8 in the numerator of B = (sigma^2 / n) / (sigma^2 / n + tau^2) and compare it to 1.8 + 36."}
- Close to 1 (pulls hard toward the grand mean)
- Close to 0.5 (splits weight evenly)
- Close to 0 (trusts the shop's own mean)
::hint Compare the numerator (1.8) to the denominator (1.8 + 36 = 37.8).

=== step === concept
## Simplifying With the Variance Ratio kappa

Start from `B = (sigma^2 / n) / (sigma^2 / n + tau^2)` with `sigma^2 = 324` and `tau^2 = 36`. You can collapse that two-variance ratio into a single number by defining the **variance ratio** `kappa = sigma^2 / tau^2 = 324 / 36 = 9`.

Dividing top and bottom of `B` by `tau^2` gives `(kappa / n) / (kappa / n + 1)`. Then multiplying top and bottom by `n` clears the fractions:

```text
B = (kappa / n) / (kappa / n + 1)
  = kappa / (n + kappa)
  = 9 / (n + 9)
```

Plainly, `kappa = 9` means the co-op grand mean carries 9 bikes' worth of evidence. Check Cedar (`n = 9`): `B = 9 / (9 + 9) = 0.50`, an exact 50/50 split between Cedar's bikes and the co-op mean.

=== step === quiz
## Estimate the Shrinkage Weight

Maple tuned `n = 27` bikes, and the variance ratio is `kappa = 9`. Set the slider to Maple's shrinkage weight `B = kappa / (n + kappa)`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.5, "answer":0.25, "tol":0.05, "label":"Shrinkage weight B for Maple (n = 27)", "unit":"", "ok":"Exact match. With kappa = 9 and n = 27, B = 9 / (27 + 9) = 9 / 36 = 0.25, so 25% of the weight goes to the grand mean.", "no":"Plug n = 27 and kappa = 9 into kappa / (n + kappa) and simplify the fraction."}
::hint Notice that 27 is three times 9, so the denominator 27 + 9 equals 36.

=== step === widget
## Watch Shrinkage Decay as Sample Size Grows

As sample size `n` climbs from 3 bikes at Alder to 63 bikes at Pine, the shrinkage weight `B = 9 / (n + 9)` drops steeply at first, then flattens out.

Switch between the continuous `line` view (true numeric gaps between 27, 45, and 63 bikes) and the `bar` view (evenly spaced shop bars), then run the code to redraw the exact 8-shop curve.

::widget chart-plotter {"data":[{"x":3,"y":0.75},{"x":6,"y":0.6},{"x":9,"y":0.5},{"x":15,"y":0.375},{"x":21,"y":0.3},{"x":27,"y":0.25},{"x":45,"y":0.167},{"x":63,"y":0.125}],"geoms":["line","bar"],"x":"bikes","y":"shrinkage_B","code":{"line":"ggplot(df, aes(bikes, shrinkage_B)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  ylim(0, 1)","bar":"ggplot(df, aes(factor(bikes), shrinkage_B)) +\n  geom_col(fill = \"#1f7a55\") +\n  ylim(0, 1)"}}

Notice that jumping from 3 bikes to 15 bikes cuts `B` in half (from `0.75` to `0.375`). Adding 18 more bikes from 45 (`0.167`) to 63 (`0.125`) lowers `B` by only `0.042`.

=== step === concept
## Computing the Blended Estimate

Once you know `B`, each shop's **partial-pooling estimate** is a weighted average between its raw mean and the grand mean:

```text
pooled = (1 - B) * raw + B * grand_mean
```

You can also read that as a step toward the grand mean: `pooled = raw + B * (grand_mean - raw)`.

That moves extreme shops in **both directions**: Alder (`n = 3`, `raw = 40`, `B = 0.75`) shifts up `+15.0` minutes (`40 + 0.75 * (60 - 40) = 55.0`), while slow Birch (`n = 6`, `raw = 75`, `B = 9 / 15 = 0.60`) shifts down `-9.0` minutes to `66.0`.

Compare the pull distance on the left with the matching own-data versus grand-mean bar split on the right for three representative shops:

<img src="www/lesson-diagrams/Partial-Pooling-and-the-Shrinkage-It-Buys/shrinkage-tug-of-war.svg" alt="Diagram showing exact shrinkage weight B pulling Alder from 40 to 55.0, Cedar from 52 to 56.0, and Pine from 61 to 60.9 alongside weight-mix bars" class="lesson-diagram">

=== step === concept
## Pooled Estimates for All Eight Shops in Base R

Run the same blend formula across all 8 shops at once in base R to inspect every shrinkage weight, pooled estimate, and shift side by side:

```r
# Compute shrinkage weights, pooled estimates, and shifts for all 8 shops
shops <- data.frame(
  shop = c("Alder", "Birch", "Cedar", "Elm", "Fern", "Maple", "Oak", "Pine"),
  n    = c(3, 6, 9, 15, 21, 27, 45, 63),
  raw  = c(40, 75, 52, 66, 56, 64, 57, 61)
)
sigma <- 18; tau <- 6; kappa <- sigma^2 / tau^2
grand_mean <- sum(shops$n * shops$raw) / sum(shops$n)
B <- kappa / (shops$n + kappa)
pooled <- (1 - B) * shops$raw + B * grand_mean

out <- data.frame(shop = shops$shop, n = shops$n, raw = shops$raw,
                  B = round(B, 3), pooled = round(pooled, 2),
                  shift = round(pooled - shops$raw, 2))
cat("Grand mean:", grand_mean, "minutes | kappa:", kappa, "\n")
print(out, row.names = FALSE)
#> Grand mean: 60 minutes | kappa: 9 
#>   shop  n raw     B pooled shift
#>  Alder  3  40 0.750  55.00 15.00
#>  Birch  6  75 0.600  66.00 -9.00
#>  Cedar  9  52 0.500  56.00  4.00
#>    Elm 15  66 0.375  63.75 -2.25
#>   Fern 21  56 0.300  57.20  1.20
#>  Maple 27  64 0.250  63.00 -1.00
#>    Oak 45  57 0.167  57.50  0.50
#>   Pine 63  61 0.125  60.88 -0.12
```

Noisy Alder jumps `+15.00` to `55.00` and Birch drops `-9.00` to `66.00`, while steady Pine nudges only `-0.12` to `60.88` and the gap between Oak (`57.50`) and Maple (`63.00`) stays clearly visible. Notice we keep `B` and `pooled` unrounded during the math and only call `round()` when printing.

=== step === quiz
## Predict Pine's Pooled Estimate

Pine tuned `n = 63` bikes with raw mean `61` minutes. With `grand_mean = 60` and `kappa = 9`, what does this R snippet print?

::predict {"correct":3, "gate":true, "code":"B <- 9 / (63 + 9)\nround((1 - B) * 61 + B * 60, 2)", "ok":"Correct. B = 9 / 72 = 0.125, so Pine moves only 0.125 minutes toward 60 (60.875 rounds to 60.88 in R).", "no":"Compute B = 9 / 72 = 0.125 first, then take 12.5% of the 1-minute gap from 61 down to 60."}
- 60.00
- 60.50
- 60.88
- 61.00
::hint Remember that 9 / 72 simplifies to 1 / 8 = 0.125, and R rounds .875 to the nearest even hundredth.

=== step === tryit
## Compute Partial Pooling in Base R

Fill in the two `____` blanks to store each shop's shrinkage weight in `shops$B` and its partial-pooling estimate in `shops$pooled`, using `kappa`, `shops$n`, `shops$raw`, and `grand_mean`.

```r
# Compute partial-pooling estimates for all 8 bike shops
shops <- data.frame(
  shop = c("Alder", "Birch", "Cedar", "Elm", "Fern", "Maple", "Oak", "Pine"),
  n    = c(3, 6, 9, 15, 21, 27, 45, 63),
  raw  = c(40, 75, 52, 66, 56, 64, 57, 61)
)
sigma <- 18
tau   <- 6
kappa <- sigma^2 / tau^2
grand_mean <- sum(shops$n * shops$raw) / sum(shops$n)

shops$B <- ____
shops$pooled <- ____
shops[, c("shop", "n", "raw", "B", "pooled")]
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shops\\$B[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shops\\$B[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shops\\$pooled[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shops\\$pooled[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shops\\$pooled[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bshops\\$B\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shops\\$B[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shops\\$B[ \\t]*(?:<-|=)[ \\t]*(?:kappa[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:shops\\$n)[ \\t]*\\+[ \\t]*(?:kappa)|(?:kappa)[ \\t]*\\+[ \\t]*(?:shops\\$n))[ \\t]*[)]|1[ \\t]*-[ \\t]*shops\\$n[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:shops\\$n)[ \\t]*\\+[ \\t]*(?:kappa)|(?:kappa)[ \\t]*\\+[ \\t]*(?:shops\\$n))[ \\t]*[)]|1[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1)[ \\t]*\\+[ \\t]*(?:(?:shops\\$n[ \\t]*/[ \\t]*kappa|[(][ \\t]*(?:shops\\$n[ \\t]*/[ \\t]*kappa)[ \\t]*[)]))|(?:(?:shops\\$n[ \\t]*/[ \\t]*kappa|[(][ \\t]*(?:shops\\$n[ \\t]*/[ \\t]*kappa)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:1))[ \\t]*[)]|(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)])[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*(?:tau(?:\\^|\\*\\*)2)[ \\t]*[)]))|(?:(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*(?:tau(?:\\^|\\*\\*)2)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)])))[ \\t]*[)]|[(][ \\t]*(?:kappa[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:shops\\$n)[ \\t]*\\+[ \\t]*(?:kappa)|(?:kappa)[ \\t]*\\+[ \\t]*(?:shops\\$n))[ \\t]*[)]|1[ \\t]*-[ \\t]*shops\\$n[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:shops\\$n)[ \\t]*\\+[ \\t]*(?:kappa)|(?:kappa)[ \\t]*\\+[ \\t]*(?:shops\\$n))[ \\t]*[)]|1[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1)[ \\t]*\\+[ \\t]*(?:(?:shops\\$n[ \\t]*/[ \\t]*kappa|[(][ \\t]*(?:shops\\$n[ \\t]*/[ \\t]*kappa)[ \\t]*[)]))|(?:(?:shops\\$n[ \\t]*/[ \\t]*kappa|[(][ \\t]*(?:shops\\$n[ \\t]*/[ \\t]*kappa)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:1))[ \\t]*[)]|(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)])[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*(?:tau(?:\\^|\\*\\*)2)[ \\t]*[)]))|(?:(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*(?:tau(?:\\^|\\*\\*)2)[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n|[(][ \\t]*(?:sigma(?:\\^|\\*\\*)2[ \\t]*/[ \\t]*shops\\$n)[ \\t]*[)])))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shops\\$pooled[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))|(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)])))|(?:(?:shops\\$raw)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))|(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:shops\\$raw))|(?:(?:grand_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))|(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:grand_mean))|shops\\$raw[ \\t]*-[ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)])|[(][ \\t]*(?:(?:(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))|(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$raw)|(?:shops\\$raw)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)])))|(?:(?:shops\\$raw)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))|(?:(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*shops\\$raw[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:shops\\$raw))|(?:(?:grand_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))|(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*shops\\$B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:grand_mean))|shops\\$raw[ \\t]*-[ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B))|[(][ \\t]*(?:(?:(?:shops\\$B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*shops\\$raw[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:shops\\$B)))[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work. You computed exact shrinkage weights and precision-weighted estimates across all 8 shops in pure base R.", "no": "Check both formulas: shops$B puts kappa over (shops$n + kappa), and shops$pooled puts weight (1 - shops$B) on shops$raw and weight shops$B on grand_mean."}
::hint Remember to put kappa in the numerator of shops$B, not shops$n.
::hint For shops$pooled, multiply (1 - shops$B) by shops$raw and add shops$B times grand_mean.
::solution
```r
# Compute partial-pooling estimates for all 8 bike shops
shops <- data.frame(
  shop = c("Alder", "Birch", "Cedar", "Elm", "Fern", "Maple", "Oak", "Pine"),
  n    = c(3, 6, 9, 15, 21, 27, 45, 63),
  raw  = c(40, 75, 52, 66, 56, 64, 57, 61)
)
sigma <- 18
tau   <- 6
kappa <- sigma^2 / tau^2
grand_mean <- sum(shops$n * shops$raw) / sum(shops$n)

shops$B <- kappa / (shops$n + kappa)
shops$pooled <- (1 - shops$B) * shops$raw + shops$B * grand_mean
shops[, c("shop", "n", "raw", "B", "pooled")]
#>    shop  n raw         B pooled
#> 1 Alder  3  40 0.7500000 55.000
#> 2 Birch  6  75 0.6000000 66.000
#> 3 Cedar  9  52 0.5000000 56.000
#> 4   Elm 15  66 0.3750000 63.750
#> 5  Fern 21  56 0.3000000 57.200
#> 6 Maple 27  64 0.2500000 63.000
#> 7   Oak 45  57 0.1666667 57.500
#> 8  Pine 63  61 0.1250000 60.875
```

=== step === concept
## What Changes When Shops Truly Differ More (or Less)

So far we held `tau = 6` minutes fixed. What happens if real shop speeds are nearly identical (`tau = 2`), or wildly different (`tau = 15`)?

Because `kappa = sigma^2 / tau^2`, changing `tau` moves the dial automatically between complete pooling and no pooling.

```r
# Compare shrinkage weight B for Alder (n=3) and Pine (n=63) as tau changes
sigma <- 18
tau_vals <- c(2, 6, 15)
kappa_vals <- sigma^2 / tau_vals^2
result <- data.frame(
  tau     = tau_vals,
  kappa   = kappa_vals,
  B_alder = round(kappa_vals / (3 + kappa_vals), 3),
  B_pine  = round(kappa_vals / (63 + kappa_vals), 3)
)
print(result, row.names = FALSE)
#>  tau kappa B_alder B_pine
#>    2 81.00   0.964  0.562
#>    6  9.00   0.750  0.125
#>   15  1.44   0.324  0.022
```

When `tau = 2`, shops barely differ, so even Pine gets pulled more than halfway toward the grand mean (`B = 0.562`). When `tau = 15`, shops really are different, so Pine barely moves (`B = 0.022`) and even Alder keeps about two-thirds of its own data (`1 - 0.324 = 0.676`).

=== step === quiz
## Check the Rules of Shrinkage

Select every statement that is true about partial pooling.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Well done. Raising n or tau reduces shrinkage, and shrinkage pulls extreme small shops toward 60 from both below and above.", "no":"Re-check how n, sigma, and tau enter B = (sigma^2 / tau^2) / (n + sigma^2 / tau^2)."}
- Increasing a shop's sample size n lowers its shrinkage weight B.
- As between-shop SD tau shrinks toward 0, partial pooling approaches complete pooling.
- Small shops shrink upward if below the grand mean and downward if above it.
- Doubling within-shop noise sigma leaves every shop's shrinkage weight B unchanged.
- Partial pooling forces all 8 shops to share the exact same final estimate.
::hint Three of the five statements are true. Think about what happens to kappa = sigma^2 / tau^2 when sigma doubles or tau approaches 0.

=== step === concept
## Shrinking the Uncertainty, Too

Returning to our baseline `tau = 6` minutes (treating `grand_mean = 60` and `tau = 6` as known here), borrowing strength also shrinks how uncertain you are about each shop. Recall that **precision** is `1 / variance`, so higher precision means tighter certainty. Total posterior precision adds data precision (`n / sigma^2`) and prior precision (`1 / tau^2`) together.

Because variance is `1 / precision`, posterior variance is `1 / total precision`, and posterior SD is its square root:

```text
post_sd = sqrt(1 / (n / sigma^2 + 1 / tau^2))
```

With `sigma = 18` (`sigma^2 = 324`) and `tau = 6` (`tau^2 = 36`), Alder's (`n = 3`) total precision is `3 / 324 + 1 / 36 = 0.0370`, giving `post_sd = sqrt(1 / 0.0370) = 5.2` minutes, half its raw `10.4`-minute SE.

| Shop | Bikes `n` | Raw SE (min) | Posterior SD (min) |
| :--- | ---: | ---: | ---: |
| Alder | 3 | 10.4 | 5.2 |
| Pine | 63 | 2.3 | 2.1 |

=== step === concept
## Computing 95% Credible Intervals in Base R

Now compute each shop's standalone `SE`, hierarchical `post_sd`, and 95% credible interval (the range holding 95% of our posterior probability for each shop's true mean, `pooled +/- 1.96 * post_sd`) in base R:

```r
# Compare raw SE against hierarchical posterior SD and 95% credible intervals
shops <- data.frame(
  shop = c("Alder", "Cedar", "Pine"),
  n    = c(3, 9, 63),
  raw  = c(40, 52, 61)
)
sigma <- 18; tau <- 6
grand_mean <- 60  # full 8-shop bike-weighted average
B <- (sigma^2 / tau^2) / (shops$n + sigma^2 / tau^2)
pooled <- (1 - B) * shops$raw + B * grand_mean
post_sd <- sqrt(1 / (shops$n / sigma^2 + 1 / tau^2))
out <- data.frame(shop = shops$shop, n = shops$n,
                  se = round(sigma / sqrt(shops$n), 1),
                  post_sd = round(post_sd, 1),
                  lo95 = round(pooled - 1.96 * post_sd, 1),
                  hi95 = round(pooled + 1.96 * post_sd, 1))
print(out, row.names = FALSE)
#>   shop  n   se post_sd lo95 hi95
#>  Alder  3 10.4     5.2 44.8 65.2
#>  Cedar  9  6.0     4.2 47.7 64.3
#>   Pine 63  2.3     2.1 56.7 65.0
```

Alder's posterior SD drops in half, from `10.4` to `5.2` minutes, and its 95% interval `[44.8, 65.2]` spans right across 60 minutes. That answers our opening decision: do not rewrite the co-op's checklist around 3 bikes yet.

=== step === quiz
## Complete the Shrinkage Intuition

Before testing partial pooling in a simulation, lock in the core shrinkage rules. Fill in the three blanks to summarize how sample size and between-shop variation shape shrinkage.

::fill-blank {"gate":true, "prompt":"Small shops have high sampling noise, so partial pooling gives them a ___ weight on the grand mean and moves their estimate ___ toward 60. Raising the between-shop SD tau ___ shrinkage.", "blanks":["larger","farther","reduces"], "bank":["larger","smaller","farther","less","reduces","increases"], "ok":"Exactly right. Noisy small shops get a larger B and travel farther toward 60, while wider true differences across shops reduce shrinkage.", "no":"Think of Alder (n = 3, B = 0.75) vs. Pine (n = 63, B = 0.125), and remember tau = 15 lowered B for every shop."}
::hint Compare Alder's +15.0 min shift and Pine's -0.12 min shift, and recall what happened when tau grew from 2 to 15.

=== step === concept
## Does Partial Pooling Actually Beat Both Extremes?

Do not take shrinkage on faith: test it. Call each shop's hidden true mean turnaround time `true_mu`. We grade each method with **mean squared error (MSE)**, the average `(estimate - true_mu)^2` across the 8 shops (smaller is better).

To score methods when truth is known, let `n_bikes` hold the 8 shop sizes `c(3, 6, 9, 15, 21, 27, 45, 63)` and simulate each week in two stages (with known `sigma = 18` and `tau = 6`). Each `rnorm()` call draws all 8 shops at once, pairing each shop's own mean with its own SD element by element:

| Stage | Base R call | What it draws |
| :--- | :--- | :--- |
| 1 | `true_mu <- rnorm(length(n_bikes), mean = 60, sd = tau)` | Each shop's hidden true speed around `60` with SD `tau = 6` |
| 2 | `obs_mean <- rnorm(length(n_bikes), mean = true_mu, sd = sigma / sqrt(n_bikes))` | Each shop's noisy weekly sample mean around its own `true_mu` with SE `sigma / sqrt(n)` |

=== step === concept
## One Simulated Week in Base R

Run both stages once in base R, where `set.seed(42)` locks both random draws so you can inspect every shop's squared error:

```r
# Simulate one week of 8 shops and compare squared errors
set.seed(42)
n_bikes <- c(3, 6, 9, 15, 21, 27, 45, 63)
sigma <- 18; tau <- 6
B <- (sigma^2 / tau^2) / (n_bikes + sigma^2 / tau^2)
true_mu <- rnorm(length(n_bikes), mean = 60, sd = tau)
obs_mean <- rnorm(length(n_bikes), mean = true_mu, sd = sigma / sqrt(n_bikes))
grand_mean <- sum(n_bikes * obs_mean) / sum(n_bikes)
part_est <- (1 - B) * obs_mean + B * grand_mean
week <- data.frame(n = n_bikes, true_mu = round(true_mu, 1),
                   obs_mean = round(obs_mean, 1), part_est = round(part_est, 1),
                   sq_no = round((obs_mean - true_mu)^2, 1),
                   sq_part = round((part_est - true_mu)^2, 1))
cat("Grand mean:", round(grand_mean, 2), "\n")
print(week, row.names = FALSE)
round(c(no_pool = mean((obs_mean - true_mu)^2), complete = mean((grand_mean - true_mu)^2),
        partial = mean((part_est - true_mu)^2)), 2)
#> Grand mean: 63.76 
#>   n true_mu obs_mean part_est sq_no sq_part
#>   3    68.2     89.2     70.1 440.0     3.6
#>   6    56.6     56.2     60.7   0.2    16.9
#>   9    62.2     70.0     66.9  61.3    22.2
#>  15    63.8     74.4     70.4 112.9    43.9
#>  21    62.4     57.0     59.0  29.8    11.7
#>  27    59.4     58.4     59.7   0.9     0.1
#>  45    69.1     68.7     67.9   0.1     1.4
#>  63    59.4     60.9     61.2   2.1     3.3
#>  no_pool complete  partial 
#>    80.92    17.70    12.88 
```

In this single week, the grand mean lands at `63.76`: the bike-weighted mean of this simulated week's random draws, pulled up slightly because the 45-bike shop drew `68.7`. Meanwhile, the 3-bike shop draws a wild `89.2` against a true `68.2` (squared error `440.0`), and shrinkage pulls it back to `70.1` (squared error `3.6`).

Shrinkage does not beat no pooling on every single shop (here the `n = 6` shop happened to draw a lucky week, worsening from `0.2` to `16.9`), because it wins **on average** across all 8 shops (`12.88` vs. `80.92`, and ahead of complete pooling at `17.70`).

=== step === concept
## Repeating the Test Across 1,000 Weeks

One simulated week could be a lucky break, so repeat the experiment 1,000 times. Below, `numeric(n_sim)` creates three zero-filled placeholder vectors of length `1000` to store each week's MSE, and `seq_len(n_sim)` counts `1` through `1000` inside the `for` loop:

```r
# Compare prediction MSE across 1,000 simulated weeks (tau = 6, sigma = 18)
set.seed(42)
n_sim <- 1000
n_bikes <- c(3, 6, 9, 15, 21, 27, 45, 63)
sigma <- 18
tau <- 6
B <- (sigma^2 / tau^2) / (n_bikes + sigma^2 / tau^2)
mse_no <- mse_comp <- mse_part <- numeric(n_sim)

for (s in seq_len(n_sim)) {
  true_mu <- rnorm(length(n_bikes), mean = 60, sd = tau)
  obs_mean <- rnorm(length(n_bikes), mean = true_mu, sd = sigma / sqrt(n_bikes))
  grand_mean <- sum(n_bikes * obs_mean) / sum(n_bikes)
  part_est <- (1 - B) * obs_mean + B * grand_mean
  mse_no[s] <- mean((obs_mean - true_mu)^2)
  mse_comp[s] <- mean((grand_mean - true_mu)^2)
  mse_part[s] <- mean((part_est - true_mu)^2)
}
round(c(no_pool = mean(mse_no), complete = mean(mse_comp), partial = mean(mse_part)), 2)
#>  no_pool complete  partial 
#>    33.81    37.07    15.84 
```

No pooling scores `33.81` and complete pooling scores `37.07`, while partial pooling cuts squared error more than in half to `15.84`. It trades a small pull toward 60 for a huge drop in small-sample variance.

In larger analyses, hierarchical modeling packages estimate `tau` automatically and generalize this exact shrinkage idea.

=== step === tryit
## Verify MSE When Shops Barely Differ

Now test an extreme regime where true shop speeds vary with SD `tau = 2` minutes around 60. Fill in the two `____` blanks to compute `kappa` (from `sigma` and `tau`) and `part_est` (from `B`, `obs_mean`, and `grand_mean`).

```r
# Verify partial pooling MSE when shops are nearly identical (tau = 2)
set.seed(42)
n_sim <- 1000
n_bikes <- c(3, 6, 9, 15, 21, 27, 45, 63)
sigma <- 18
tau <- 2
kappa <- ____
B <- kappa / (n_bikes + kappa)
mse_no <- mse_comp <- mse_part <- numeric(n_sim)

for (s in seq_len(n_sim)) {
  true_mu <- rnorm(length(n_bikes), mean = 60, sd = tau)
  obs_mean <- rnorm(length(n_bikes), mean = true_mu, sd = sigma / sqrt(n_bikes))
  grand_mean <- sum(n_bikes * obs_mean) / sum(n_bikes)
  part_est <- ____
  mse_no[s] <- mean((obs_mean - true_mu)^2)
  mse_comp[s] <- mean((grand_mean - true_mu)^2)
  mse_part[s] <- mean((part_est - true_mu)^2)
}
round(c(no_pool = mean(mse_no), complete = mean(mse_comp), partial = mean(mse_part)), 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*kappa[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*kappa[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*part_est[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*part_est[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bkappa\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*kappa[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*kappa[ \\t]*(?:<-|=)[ \\t]*(?:(?:sigma(?:\\^|\\*\\*)2|[(][ \\t]*sigma(?:\\^|\\*\\*)2[ \\t]*[)]|[(][ \\t]*sigma[ \\t]*\\*[ \\t]*sigma[ \\t]*[)]|sigma[ \\t]*\\*[ \\t]*sigma)[ \\t]*/[ \\t]*(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*tau(?:\\^|\\*\\*)2[ \\t]*[)]|[(][ \\t]*tau[ \\t]*\\*[ \\t]*tau[ \\t]*[)])|[(][ \\t]*sigma[ \\t]*/[ \\t]*tau[ \\t]*[)](?:\\^|\\*\\*)2|[(][ \\t]*(?:(?:sigma(?:\\^|\\*\\*)2|[(][ \\t]*sigma(?:\\^|\\*\\*)2[ \\t]*[)]|[(][ \\t]*sigma[ \\t]*\\*[ \\t]*sigma[ \\t]*[)]|sigma[ \\t]*\\*[ \\t]*sigma)[ \\t]*/[ \\t]*(?:tau(?:\\^|\\*\\*)2|[(][ \\t]*tau(?:\\^|\\*\\*)2[ \\t]*[)]|[(][ \\t]*tau[ \\t]*\\*[ \\t]*tau[ \\t]*[)])|[(][ \\t]*sigma[ \\t]*/[ \\t]*tau[ \\t]*[)](?:\\^|\\*\\*)2)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*part_est[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))|(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)])))|(?:(?:obs_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))|(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:obs_mean))|(?:(?:grand_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))|(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:grand_mean))|obs_mean[ \\t]*-[ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)])|[(][ \\t]*(?:(?:(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))|(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:grand_mean)|(?:grand_mean)[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:obs_mean)|(?:obs_mean)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)])))|(?:(?:obs_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))|(?:(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])|(?:[(][ \\t]*grand_mean[ \\t]*-[ \\t]*obs_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:obs_mean))|(?:(?:grand_mean)[ \\t]*\\+[ \\t]*(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))|(?:(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*B[ \\t]*[)])))[ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:grand_mean))|obs_mean[ \\t]*-[ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B))|[(][ \\t]*(?:(?:(?:B)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])|(?:[(][ \\t]*obs_mean[ \\t]*-[ \\t]*grand_mean[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:B)))[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Confirmed. Even when shops are almost identical (tau = 2), partial pooling (4.90) beats both complete pooling (5.63) and no pooling (33.81).", "no": "Set kappa to the ratio of squared within-shop noise to squared between-shop SD, and blend (1 - B) times obs_mean with B times grand_mean."}
::hint Remember to square both sigma and tau when forming kappa.
::hint Multiply (1 - B) by obs_mean and add B times grand_mean for part_est.
::solution
```r
# Verify partial pooling MSE when shops are nearly identical (tau = 2)
set.seed(42)
n_sim <- 1000
n_bikes <- c(3, 6, 9, 15, 21, 27, 45, 63)
sigma <- 18
tau <- 2
kappa <- sigma^2 / tau^2
B <- kappa / (n_bikes + kappa)
mse_no <- mse_comp <- mse_part <- numeric(n_sim)

for (s in seq_len(n_sim)) {
  true_mu <- rnorm(length(n_bikes), mean = 60, sd = tau)
  obs_mean <- rnorm(length(n_bikes), mean = true_mu, sd = sigma / sqrt(n_bikes))
  grand_mean <- sum(n_bikes * obs_mean) / sum(n_bikes)
  part_est <- (1 - B) * obs_mean + B * grand_mean
  mse_no[s] <- mean((obs_mean - true_mu)^2)
  mse_comp[s] <- mean((grand_mean - true_mu)^2)
  mse_part[s] <- mean((part_est - true_mu)^2)
}
round(c(no_pool = mean(mse_no), complete = mean(mse_comp), partial = mean(mse_part)), 2)
#>  no_pool complete  partial 
#>    33.81     5.63     4.90 
```

=== step === quiz
## Put the Partial-Pooling Workflow in Order

Arrange the five workflow cards from first to last.

::reorder {"gate":true, "prompt":"Order the steps for computing and checking partial-pooling estimates across groups.", "ok":"Great sequence. You anchor on the grand mean, form kappa, compute B, blend each shop estimate, and verify lower MSE.", "no":"Start with the shared grand mean and variance ratio before computing each group's shrinkage weight B."}
- Summarize each group's sample size n, raw mean, and the overall grand mean.
- Find the variance ratio kappa = sigma^2 / tau^2.
- Calculate each group's shrinkage weight B = kappa / (n + kappa).
- Blend each raw group mean with the grand mean using B.
- Compare MSE against no pooling and complete pooling to verify the gain.
::hint You need both the variance ratio kappa and each group's sample size n before you can compute B.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., and Rubin, D. B. [Bayesian Data Analysis, 3rd Edition](https://stat.columbia.edu/~gelman/book/) (Chapter 5: Hierarchical Models).
- McElreath, R. [Statistical Rethinking, 2nd Edition](https://xcelab.net/rm/statistical-rethinking/) (Chapter 13: Models with Memory).
- Stan Development Team. [Stan User's Guide: Hierarchical Models](https://mc-stan.org/docs/stan-users-guide/regression-models.html).
- Efron, B., and Morris, C. (1977). [Stein's Paradox in Statistics](https://doi.org/10.1038/scientificamerican0577-119). Scientific American, 236(5), 119-127.

=== step === complete
## Partial Pooling Locked In

You contrasted no pooling, complete pooling, and partial pooling across 8 bike shops, saw why small shops shrink much harder toward the grand mean than large shops, and computed exact shrinkage weights, blended estimates, and posterior SDs in pure base R.

In the 1,000-week simulations, partial pooling beat both extremes on mean squared error (`15.84` vs. `33.81` and `37.07` at `tau = 6`, and `4.90` vs. `33.81` and `5.63` at `tau = 2`), giving you a principled reason not to chase Alder's 3-bike streak.
