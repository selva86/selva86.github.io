---
title: "Regression Modeling Strategies Lesson 5: Internal Validation and Bootstrap Optimism"
description: "Measure how much apparent R-squared flatters a small-sample model, see why a single split and frozen selection fail, and compute Harrell's bootstrap optimism correction in base R."
post_type: "LESSON"
curriculum_id: "4.70.5"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "5"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "Paying-a-Penalty-to-Get-a-Better-Model.html"
course_next: "How-Many-Events-per-Variable-You-Can-Afford.html"
lesson_access: "pro"
catalog_blurb: "Correct optimistic model scores using honest bootstrap resampling and cross-validation."
target_minutes: "14"
webr: true
mathjax: true
---

=== step === cover
## Internal Validation and Bootstrap Optimism

<img src="www/lesson-scenes/Measuring-How-Optimistic-Your-Model-Is.webp" alt="A concrete arch bridge deck with a straight emerald inspection bar resting flush on the left side and leaving an amber gap above a worn dip on the right" class="lesson-scene-img">

A small county bridge unit inspects 75 concrete bridges and records 12 measurements per bridge to predict deck wear in millimeters. After automated variable selection trims 12 predictors down to 6, the model scores an encouraging R-squared of 0.60 on those 75 bridges.

When engineers test that exact fitted model on new bridges it has never seen, R-squared drops to 0.41. Setting aside a small holdout batch inside the 75 bridges does not help much either: depending on which bridges land in the holdout, the score swings wildly.

When you only have 75 bridges, how do you measure how well your model will actually predict the next bridge?

=== step === concept
## Scoring Predictions on the Same Bridges

To compare models fairly, we need one formula for prediction quality. Picture three toy bridges with observed deck wear of `10`, `14`, and `18` mm. Their average is `14` mm, so always guessing `14` produces squared errors of \(16 + 0 + 16 = 32\).

Now suppose a model predicts `11`, `14`, and `15` mm. Its squared errors add up to \(1 + 0 + 9 = 10\), which is much smaller than `32`.

\[ R^2 = 1 - \frac{\sum (y - \hat{y})^2}{\sum (y - \bar{y})^2} \]

For these three bridges, \(R^2 = 1 - 10 / 32 = 0.688\). A score of `1.0` means perfect predictions, `0.0` matches guessing the average every time, and a negative score means the predictions did worse than guessing the average.

In R, we write a one-line helper for this formula:

```r
# Define our R-squared helper and check it on 3 toy bridges
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)

y3 <- c(10, 14, 18)
p3 <- c(11, 14, 15)
round(r2(y3, p3), 3)
#> [1] 0.688
```

R reproduces the exact hand calculation (`0.688`).

We will also track **RMSE** (root mean squared error), the typical prediction miss in millimeters: `sqrt(mean((y - p)^2))`.

=== step === concept
## Why Apparent R-Squared Flatters the Model

Let us build the 75-bridge dataset. Three traits truly drive wear (`salt`, `trucks`, `age`); the other nine (`span`, `slope`, `curb`, `drains`, `lights`, `rail`, `width`, `dist`, `elev`) are pure random noise.

Here `set.seed(7)` locks randomness, `matrix(rnorm(n * 12), n, 12)` makes a 75-by-12 table centered at `0`, and `colnames()` labels the columns. The wear formula adds a `12` mm baseline, three drivers, and `rnorm(n, 0, 2.8)` noise (mean `0`, SD `2.8` mm).

In `lm(wear ~ ., data = df)`, `~ .` means all other columns. Next, `step(full, direction = "backward", trace = 0)` trims predictors by AIC (balancing fit against count; `trace = 0` stays quiet), and `[-1]` drops the intercept name.

```r
# Fit and trim a 12-predictor bridge model, then check apparent performance
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
rmse <- function(y, p) sqrt(mean((y - p)^2))
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

full <- lm(wear ~ ., data = df)
sel <- step(full, direction = "backward", trace = 0)
names(coef(sel))[-1]
#> [1] "salt"   "trucks" "age"    "span"   "slope"  "curb"
round(c(app_r2 = r2(df$wear, predict(sel, df)), app_rmse = rmse(df$wear, predict(sel, df))), 3)
#>   app_r2 app_rmse
#>    0.604    2.305
```

Scoring a model on its own training data gives **apparent performance**: `R^2 = 0.604` and `RMSE = 2.305` mm. Backward selection kept the three true drivers plus three noise impostors (`span`, `slope`, `curb`) that matched chance noise in these 75 bridges.

=== step === concept
## Testing on 5,000 Unseen Bridges

In a real county project you never see future bridges ahead of time. Because we simulated the data, we can peek at `5,000` brand-new bridges from the exact same process to see how well `sel` truly generalizes.

```r
# Refit sel, then score it on 5,000 brand-new bridges from the same process
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
rmse <- function(y, p) sqrt(mean((y - p)^2))
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)
sel <- step(lm(wear ~ ., data = df), direction = "backward", trace = 0)

set.seed(999)
Xnew <- matrix(rnorm(5000 * 12), 5000, 12); colnames(Xnew) <- colnames(X)
ynew <- 12 + 1.8*Xnew[,1] + 1.6*Xnew[,2] + 1.4*Xnew[,3] + rnorm(5000, 0, 2.8)
new_df <- data.frame(wear = ynew, Xnew)
round(c(future_r2 = r2(ynew, predict(sel, new_df)), future_rmse = rmse(ynew, predict(sel, new_df))), 3)
#>   future_r2 future_rmse
#>       0.406       2.983
```

On 5,000 fresh bridges, those memorized coincidences vanish. True future `R^2` falls from `0.604` to `0.406`, and typical error rises from `2.305` to `2.983` mm.

=== step === quiz
## Feel the Optimism Gap

For a metric where higher is better like \(R^2\), **optimism** is the gap between apparent performance and true future performance: `apparent R^2 - future R^2`.

Our selected bridge model scored `0.604` on the 75 training bridges and `0.406` on 5,000 unseen bridges. Slide to estimate its optimism gap.

::slider-guess {"gate":true, "min":0, "max":0.5, "step":0.01, "start":0.05, "answer":0.20, "tol":0.03, "label":"Optimism gap in R-squared", "unit":"", "ok":"Right! Subtracting 0.406 from 0.604 gives 0.198, about 0.20 of overstated R-squared.", "no":"Subtract the future score (0.406) from the apparent score (0.604) to find how far the model overshot."}
::hint Compare the training score (0.604) against the future score (0.406).
::hint Compute 0.604 minus 0.406.

=== step === concept
## The Single-Split Lottery

In real life, you do not have 5,000 extra bridges waiting in a warehouse. A common reflex is to split the 75 bridges once: train on 70% (`53` bridges) and test on the remaining 30% (`22` bridges).

On a small dataset, that single split pays a double penalty. Training drops from 75 bridges to 53, making the fitted slopes noisier, and just 22 holdout bridges produce a wildly unstable test score.

<img src="www/lesson-diagrams/Measuring-How-Optimistic-Your-Model-Is/split-lottery.svg" alt="Histogram of holdout R-squared across 200 random 70/30 splits of the 75 bridges, spanning from -0.323 to 0.711 with five sample split dots between 0.025 and 0.458" class="lesson-diagram">

Across 200 random 70/30 splits of our exact same 75 bridges, holdout `R^2` spans `-0.323` to `0.711` (standard deviation `0.174`). One random draw looks promising, while another looks worse than guessing the average.

=== step === concept
## Seeing Five Splits in Base R

Run five consecutive random 70/30 splits on the 75 bridges, replaying `step()` on each 53-bridge training subset and scoring the leftover 22 bridges. Here `numeric(5)` creates a 5-slot vector of zeros to fill inside the loop, `sample(n, 53)` picks 53 row numbers without replacement, and `df[-tr, ]` selects the remaining 22 rows.

```r
# Compare five random 70/30 holdout splits on the same 75 bridges
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

set.seed(55); split_r2 <- numeric(5)
for (i in 1:5) {
  tr <- sample(n, 53)
  fit_s <- step(lm(wear ~ ., data = df[tr, ]), direction = "backward", trace = 0)
  split_r2[i] <- r2(df$wear[-tr], predict(fit_s, df[-tr, ]))
}
round(split_r2, 3)
#> [1] 0.458 0.269 0.410 0.025 0.195
```

Nothing in the county changed between iterations, only which 22 bridges landed in the holdout. Yet the reported `R^2` bounced from `0.025` to `0.458`.

=== step === quiz
## Predict What Shrinking the Test Set Does

::predict {"correct":2, "gate":true, "code":"tr <- sample(n, 60)  # 60 train, only 15 holdout bridges instead of 22", "ok":"Exactly right! A 15-bridge holdout is even noisier, so split-to-split R-squared swings wider (standard deviation jumps from 0.174 to 0.305 on these 75 bridges).", "no":"Fewer holdout bridges means one or two unusual bridges swing the holdout R-squared even harder, widening the spread across random splits."}
- The spread of random split scores shrinks sharply
- The spread of random split scores grows even wider
- Every random split produces the exact same score
::hint Think about how much one outlier bridge changes the average error when n_test drops from 22 to 15.

=== step === concept
## Reusing All 75 Bridges via Resampling

We want a score that uses all 75 bridges without playing the single-split lottery. The key move is to treat our 75 bridges as a stand-in for the whole county fleet and draw a **bootstrap resample** of size `75` with replacement.

In base R, `sample(n, n, replace = TRUE)` draws `n` row numbers between `1` and `n`, putting each picked number back into the hat before the next draw. Because rows are put back, some bridges appear two or three times while others are skipped entirely.

On any single draw, one specific bridge has chance \(1 - 1/n\) of being missed. Across \(n\) draws, its chance of being missed every time is \((1 - 1/n)^n\).

With 12 bridges, \((11/12)^{12} \approx 0.35\), so roughly 4 bridges sit out a typical draw (often called **out-of-bag**, or OOB, bridges). As \(n\) grows larger, that missed share settles near \(1/e \approx 0.368\), roughly **37%** of the dataset on any single draw.

=== step === widget
## Draw a Bootstrap Resample

Picture a miniature batch of 12 bridges. Press **Draw again** three or four times and watch which bridge IDs repeat in blue, which appear once in green, and which sit out in gray.

::widget bootstrap-sample {"n":12,"seed":14,"tail":"Skipped bridges sit out this draw. Highlighted blue bridges appear more than once."}

Notice that each draw still holds 12 total entries, even though about a third of the original bridges are skipped on average. When we scale up to `n = 75`, one 75-bridge draw we will run shortly (`set.seed(101)`) picks `48` unique bridges and skips `27` (`36%`).

=== step === quiz
## Check What a Bootstrap Resample Contains

Which statements are true when you draw a bootstrap resample of `n = 75` bridges with `sample(75, 75, replace = TRUE)`? Select all that apply.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Correct! A bootstrap resample keeps size 75, repeats some bridges, and skips roughly 37% on average.", "no":"Remember replace = TRUE puts each chosen bridge back before the next draw, so duplicates happen and not every bridge appears once."}
- It has exactly 75 rows in total
- Some bridges appear more than once
- Roughly 37% of the original bridges are skipped on average
- Every original bridge is guaranteed to appear exactly once
::hint Check what happens in the 12-bridge widget when you click Draw again.
::hint With replacement allows duplicates, which means other rows must be left out to keep total size 75.

=== step === concept
## Why Resampling Mirrors Future Error

::prose-only conceptual bridge from one toy resample to future error

How can testing a model back on our original 75 bridges (`df`) estimate future error when a bootstrap resample (`bd`) shares about 63% of those original bridges?

Treat our 75 bridges as a stand-in for the county fleet: drawing `bd` from `df` mirrors nature drawing `df` from the fleet, so re-running the modeling steps on `bd` and checking on `df` reproduces the same sampling-and-selection overfitting step.

Walk through one toy draw with concrete numbers. Suppose we fit our modeling steps on one bootstrap resample `bd`. That model scores `0.68` on the exact resample `bd` that trained it, and `0.54` when evaluated back on the original 75 bridges `df`.

The *same* model dropped by `0.68 - 0.54 = 0.14` when tested on data it did not entirely memorize. That drop is one estimate of **optimism**.

=== step === concept
## Averaging Optimism for R-Squared and RMSE

Now repeat that draw `B` times. Suppose three draws give optimism values of `0.14`, `0.11`, and `0.17`, whose average is `0.14`. Subtracting that average optimism from our apparent score (`0.604 - 0.14`) gives `0.464`. That is **Harrell's bootstrap optimism correction**:

\[ R^2_{\text{corrected}} = R^2_{\text{apparent}} - \frac{1}{B} \sum_{b=1}^{B} \left( R^2_{\text{boot}, b} - R^2_{\text{orig}, b} \right) \]

For an error metric where *lower* is better (like RMSE), the model gets worse on original data. If a draw scores `2.1` mm on `bd` and `2.5` mm on `df`, error jumped `+0.4` mm, so adding `0.4` to an apparent `2.3` mm gives `2.7` mm: `RMSE_corrected = RMSE_apparent + mean(RMSE_orig - RMSE_boot)`.

=== step === concept
## Replay Every Modeling Step Inside the Loop

One rule makes bootstrap optimism honest: **every step that peeked at the wear outcome must be replayed inside every bootstrap resample.** That includes variable selection (`step()`), not just refitting the final `lm()` slopes.

<img src="www/lesson-diagrams/Measuring-How-Optimistic-Your-Model-Is/bootstrap-optimism-loop.svg" alt="Flow diagram of one honest bootstrap iteration: resample 75 bridges with replacement, replay step and lm inside an amber dashed pipeline box to fit fb, score fb on both the resample and original data, subtract to get opt_b, and average across B draws" class="lesson-diagram">

Why does the dashed amber box wrap `step()`? Because `step()` searches all 12 predictors for chance correlations with `wear`. If you skip `step()` inside the loop, your validation never sees how hard selection worked to flatter the score.

=== step === quiz
## Put the Honest Bootstrap Steps in Order

Arrange the five steps of Harrell's bootstrap optimism correction from first to last.

::reorder {"gate":true, "prompt":"Drag or move the steps into the order executed in honest bootstrap validation:", "ok":"Spot on! Fit the full pipeline on the original data first, then replay selection and fitting inside each resample, measure boot minus orig, average, and subtract from apparent R-squared.", "no":"Start with the full original dataset, draw a resample before fitting inside it, subtract orig from boot, and apply the average correction at the very end."}
- Run the full pipeline on all 75 original bridges to get apparent R-squared
- Draw a bootstrap resample of 75 bridges with replacement
- Replay variable selection and lm() inside that resample to fit a bootstrap model
- Score that bootstrap model on the resample and on the original data, then compute boot minus orig
- Average optimism across all B draws and subtract from apparent R-squared
::hint You need apparent R-squared from the full original sample before correcting it.
::hint A model cannot be scored on both datasets until selection and lm() have finished on the resample.

=== step === concept
## The Trap: Freezing the Selected Formula

Watch what happens when an analyst takes a shortcut. They run `step()` once on the 75 bridges, freeze the winning 6-predictor formula `f_sel <- formula(sel)`, and only refit `lm(f_sel, data = bd)` inside the bootstrap loop (using `B = 50` resamples for speed).

```r
# Naive (leaky) bootstrap: freezes the selected formula instead of replaying step()
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
rmse <- function(y, p) sqrt(mean((y - p)^2))
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)
sel <- step(lm(wear ~ ., data = df), direction = "backward", trace = 0); f_sel <- formula(sel)
app_r2 <- r2(df$wear, predict(sel, df)); app_rmse <- rmse(df$wear, predict(sel, df))
B <- 50
set.seed(101)
opt_r2 <- numeric(B)
opt_rmse <- numeric(B)
for (b in 1:B) {
  bd <- df[sample(n, n, replace = TRUE), ]
  fb <- lm(f_sel, data = bd)
  opt_r2[b] <- r2(bd$wear, predict(fb, bd)) - r2(df$wear, predict(fb, df))
  opt_rmse[b] <- rmse(df$wear, predict(fb, df)) - rmse(bd$wear, predict(fb, bd))
}
round(c(naive_opt = mean(opt_r2), corr_r2 = app_r2 - mean(opt_r2),
        naive_rmse_opt = mean(opt_rmse), corr_rmse = app_rmse + mean(opt_rmse)), 3)
#>      naive_opt        corr_r2 naive_rmse_opt      corr_rmse
#>          0.072          0.532          0.231          2.537
```

Starting from `app_r2 = 0.604`, the naive bootstrap finds optimism of only `0.072`, giving `corr_r2 = 0.604 - 0.072 = 0.532` (still `0.126` above the true future `0.406`).

On the error scale, it finds only `naive_rmse_opt = 0.231` mm and reports `corr_rmse = 2.537` mm, still far below the true future `2.983` mm, because `f_sel` had already cherry-picked `span`, `slope`, and `curb` from all 75 bridges before resampling even started.

=== step === quiz
## Why Naive Validation Leaks Optimism

Suppose an analyst screens all 12 predictors on all 75 bridges, locks in the 6 winners (`salt`, `trucks`, `age`, `span`, `slope`, `curb`), and runs bootstrap validation on only that 6-predictor `lm()` formula. Why does that validation still overstate future accuracy?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! The frozen formula already benefited from peeking at wear across all 75 bridges to pick those noise predictors, so refitting only lm() misses selection optimism.", "no":"Look closely at what happened before the bootstrap loop began: variable selection already looked at the outcome across all 75 bridges."}
- Drawing with replacement drops too many bridges from the model
- Variable selection already peeked at wear in all 75 bridges before resampling started
- Ordinary R-squared cannot handle six predictors at the same time
- Freezing the formula removes the regression intercept inside each resample
::hint Compare what changes inside the loop when you freeze formula(sel) versus replaying step().

=== step === tryit
## Your Turn: One Bootstrap Optimism Draw

Fill in the two `____` blanks below so one honest bootstrap iteration resamples `n` rows with replacement and scores the fitted model `fb` back on the original dataset `df`.

```r
# Complete one honest bootstrap optimism draw on the 75 bridges
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

set.seed(101)
idx <- sample(n, n, replace = ____)
bd <- df[idx, ]
fb <- step(lm(wear ~ ., data = bd), direction = "backward", trace = 0)
r2_boot <- r2(bd$wear, predict(fb, bd))
r2_orig <- r2(df$wear, predict(fb, ____))
opt_b <- r2_boot - r2_orig
round(opt_b, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(idx|bd|fb|r2_boot|r2_orig|opt_b)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:bd[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bidx\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*idx[ \\t]*(?:<-|=)(?![=])|fb[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bbd\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bd[ \\t]*(?:<-|=)(?![=])|r2_boot[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fb[ \\t]*(?:<-|=)(?![=])|r2_orig[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fb[ \\t]*(?:<-|=)(?![=])|opt_b[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\br2_boot\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r2_boot[ \\t]*(?:<-|=)(?![=])|opt_b[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\br2_orig\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r2_orig[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*idx[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)]))[ \\t]*[)])\\s*[)]|(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)|replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)])[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:n|nrow[ \\t]*[(][ \\t]*df[ \\t]*[)]))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r2_boot[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:r2[ \\t]*[(][ \\t]*(?:y[ \\t]*=[ \\t]*)?bd\\$wear[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:stats::)?predict[ \\t]*[(][ \\t]*fb[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?bd[ \\t]*[)][ \\t]*[)])\\s*[)]|(?:r2[ \\t]*[(][ \\t]*(?:y[ \\t]*=[ \\t]*)?bd\\$wear[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:stats::)?predict[ \\t]*[(][ \\t]*fb[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?bd[ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r2_orig[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:r2[ \\t]*[(][ \\t]*(?:y[ \\t]*=[ \\t]*)?df\\$wear[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:stats::)?predict[ \\t]*[(][ \\t]*fb[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?df[ \\t]*[)][ \\t]*[)])\\s*[)]|(?:r2[ \\t]*[(][ \\t]*(?:y[ \\t]*=[ \\t]*)?df\\$wear[ \\t]*,[ \\t]*(?:p[ \\t]*=[ \\t]*)?(?:stats::)?predict[ \\t]*[(][ \\t]*fb[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?df[ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*opt_b[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:r2_boot[ \\t]*-[ \\t]*r2_orig)\\s*[)]|(?:r2_boot[ \\t]*-[ \\t]*r2_orig))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Resampling with replacement and evaluating fb on df gives an optimism of 0.021 on this first draw (single draws bounce around, which is why we average 50 next).", "no":"Check both blanks: bootstrap resampling needs replace = TRUE, and r2_orig evaluates fb on the original data frame df."}
::hint A bootstrap resample must put each chosen row back into the pool (`replace = TRUE`).
::hint Look at the first argument of `r2(df$wear, ...)` to see which data frame `predict()` should score.
::solution
```r
# Complete one honest bootstrap optimism draw on the 75 bridges
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

set.seed(101)
idx <- sample(n, n, replace = TRUE)
bd <- df[idx, ]
fb <- step(lm(wear ~ ., data = bd), direction = "backward", trace = 0)
r2_boot <- r2(bd$wear, predict(fb, bd))
r2_orig <- r2(df$wear, predict(fb, df))
opt_b <- r2_boot - r2_orig
round(opt_b, 3)
```

=== step === concept
## Running Harrell's Full Bootstrap in Base R

Now place that exact honest draw inside a loop of `B = 50` resamples. Only one line changes from the leaky loop: `step(lm(wear ~ ., data = bd), ...)` runs fresh inside every resample.

In real projects, practitioners typically run `200` to `1,000` resamples. Here `B = 50` finishes in about two seconds in interactive R and already matches `B = 200`'s optimism (`0.133`) closely.

```r
# Honest bootstrap optimism correction: replay step() inside every resample
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
rmse <- function(y, p) sqrt(mean((y - p)^2))
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)
sel <- step(lm(wear ~ ., data = df), direction = "backward", trace = 0)
app_r2 <- r2(df$wear, predict(sel, df))
app_rmse <- rmse(df$wear, predict(sel, df))
B <- 50
set.seed(101)
opt_r2 <- numeric(B)
opt_rmse <- numeric(B)
for (b in 1:B) {
  bd <- df[sample(n, n, replace = TRUE), ]
  fb <- step(lm(wear ~ ., data = bd), direction = "backward", trace = 0)
  opt_r2[b] <- r2(bd$wear, predict(fb, bd)) - r2(df$wear, predict(fb, df))
  opt_rmse[b] <- rmse(df$wear, predict(fb, df)) - rmse(bd$wear, predict(fb, bd))
}
round(c(honest_opt = mean(opt_r2), corr_r2 = app_r2 - mean(opt_r2),
        honest_rmse_opt = mean(opt_rmse), corr_rmse = app_rmse + mean(opt_rmse)), 3)
#>      honest_opt         corr_r2 honest_rmse_opt       corr_rmse
#>           0.131           0.473           0.402           2.707
```

Replaying `step()` nearly doubled detected optimism from `0.072` to `0.131`, cutting corrected `R^2` down to `0.473` (and raising corrected RMSE by `honest_rmse_opt = 0.402` mm to `2.707` mm). Across 100 fresh 75-bridge datasets from this same process, simulated average optimism is `0.123`, so our single-sample bootstrap nailed the expected gap.

Why is `0.473` still a bit above our 5,000-bridge true future `R^2` (`0.406`) on this one dataset? Because bootstrap optimism estimates the *average* optimism across samples like ours (our estimate: `0.131`), while our one lucky 75-bridge sample also started with an above-average apparent score (`0.604` versus the typical `0.550` across those 100 fresh datasets).

=== step === quiz
## Check the Optimism Formula

::fill-blank {"gate":true, "prompt":"Harrell's method subtracts ___ optimism from the ___ score, and every resample must repeat ___.", "blanks":["average","apparent","selection"], "bank":["average","apparent","selection","maximum","holdout","scaling"], "ok":"Exactly right! Subtract the average optimism across resamples from the apparent score, making sure selection runs fresh inside every resample.", "no":"Think of the three key pieces: we average across B resamples, start from the in-sample apparent score, and replay variable selection."}
::hint We take mean(opt_r2), not the single largest draw.
::hint The correction adjusts the score computed on the original training bridges.

=== step === concept
## One 5-Fold Cross-Validation Pass

Bootstrap draws 75 rows with replacement in each resample (and uses all 75 bridges in the final fit); another classic **internal validation** method is **K-fold cross-validation** (here `K = 5`). Split the 75 bridges into `5` equal folds of `15`, hold out 1 fold, replay `step(lm(...))` on the other `60` bridges, and save predictions for the held-out `15`.

Here `sample(rep(1:5, length.out = n))` repeats `1` through `5` until length `75` and shuffles the labels randomly. Inside the loop, `fold != f` selects the 60 training bridges while `fold == f` selects the 15 held-out bridges. Once every bridge has an out-of-fold prediction, we compute one pooled `R^2` across all 75 predictions (steadier than averaging five tiny 15-bridge scores).

```r
# Single 5-fold CV, replaying step() inside every training fold
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

set.seed(303)
fold <- sample(rep(1:5, length.out = n))
cv_pred <- numeric(n)
fold_r2 <- numeric(5)
for (f in 1:5) {
  fb <- step(lm(wear ~ ., data = df[fold != f, ]), direction = "backward", trace = 0)
  p <- predict(fb, df[fold == f, ])
  cv_pred[fold == f] <- p
  fold_r2[f] <- r2(df$wear[fold == f], p)
}
names(fold_r2) <- c("f1", "f2", "f3", "f4", "f5")
round(c(fold_r2, pooled = r2(df$wear, cv_pred)), 3)
#>     f1     f2     f3     f4     f5 pooled
#> -0.116  0.391  0.410  0.387  0.549  0.365
```

Individual 15-bridge folds ranged from `f1 = -0.116` to `f5 = 0.549`, echoing why tiny holdouts jump around. Combining all 75 out-of-fold predictions gave **pooled = 0.365**, close to our 5,000-bridge true future `0.406`.

=== step === concept
## Repeating 5-Fold CV 10 Times

Because one random fold assignment can get lucky or unlucky, practitioners average across many shuffles (**repeated 5-fold CV**). Here we run `10` fresh random 5-fold passes and summarize the pooled `R^2` and RMSE across all 10 repeats.

```r
# 10x repeated 5-fold CV (replaying step() inside every fold)
r2 <- function(y, p) 1 - sum((y - p)^2) / sum((y - mean(y))^2)
rmse <- function(y, p) sqrt(mean((y - p)^2))
set.seed(7); n <- 75
X <- matrix(rnorm(n * 12), n, 12)
colnames(X) <- c("salt","trucks","age","span","slope","curb","drains","lights","rail","width","dist","elev")
df <- data.frame(wear = round(12 + 1.8*X[,1] + 1.6*X[,2] + 1.4*X[,3] + rnorm(n, 0, 2.8), 2), X)

set.seed(303)
rep_r2 <- numeric(10)
rep_rmse <- numeric(10)
for (r in 1:10) {
  fold <- sample(rep(1:5, length.out = n))
  cv_p <- numeric(n)
  for (f in 1:5) {
    fb <- step(lm(wear ~ ., data = df[fold != f, ]), direction = "backward", trace = 0)
    cv_p[fold == f] <- predict(fb, df[fold == f, ])
  }
  rep_r2[r] <- r2(df$wear, cv_p)
  rep_rmse[r] <- rmse(df$wear, cv_p)
}
round(c(mean_r2 = mean(rep_r2), min_r2 = min(rep_r2), max_r2 = max(rep_r2), mean_rmse = mean(rep_rmse)), 3)
#>   mean_r2    min_r2    max_r2 mean_rmse
#>     0.411     0.362     0.454     2.810
```

Averaging across 10 repeats gave a steady pooled `R^2` of `0.411` (`0.362` to `0.454`) and RMSE of `2.810` mm.

=== step === concept
## Side-by-Side: Every Validation Method

Here is every score from our 75-bridge county dataset lined up against the 5,000 unseen bridges:

| Method | R-squared | RMSE (mm) | Gap vs True `0.406` | Data used per fit |
| --- | ---: | ---: | ---: | --- |
| Apparent (in-sample) | `0.604` | `2.305` | `+0.198` | 75 bridges (100%), overfits (in-sample) |
| Single 70/30 split (5 draws) | `0.025` to `0.458` | varies | unstable | 53 bridges (70%) |
| Naive bootstrap (frozen formula) | `0.532` | `2.537` | `+0.126` | 75 bridges (100%), leaks |
| Honest bootstrap (`B = 50`) | `0.473` | `2.707` | `+0.067` | 75 rows (~47 unique/draw); 100% final fit |
| Repeated 5-fold CV (`10x`) | `0.411` | `2.810` | `+0.005` | 60 bridges (80%) |
| True future (5,000 unseen) | `0.406` | `2.983` | `0.000` | benchmark |

Both honest bootstrap (`0.473`) and repeated 5-fold CV (`0.411`) beat apparent, single-split, and naive validation because they replay selection honestly across many resamples.

Repeated 5-fold CV landed closer to `0.406` on this one lucky sample, though remember the tradeoff: each CV fold trains on 80% of the data (`60` bridges), whereas bootstrap evaluates a full 75-bridge pipeline.

=== step === quiz
## Match Each Method to Its Failure or Strength

Match each validation approach on the left to the description that fits it best.

::match {"gate":true, "prompt":"Match each approach with its core behavior:", "pairs":[["Apparent R-squared","Scores the model on the exact bridges that trained it"],["Single 70/30 split","Wastes 30% of data and swings wildly on small samples"],["Naive bootstrap","Refits slopes while hiding variable-selection optimism"],["Honest bootstrap","Uses 100% of data and replays every modeling step"]], "ok":"All four matched! Knowing what each method keeps, wastes, or hides prevents overpromising accuracy.", "no":"Look at whether each method splits the data, freezes selection, or replays the full pipeline on all 75 bridges."}
::hint Which approach ignores selection when it moves into the loop?
::hint Only one approach trains on all 75 bridges and repeats step() inside each resample.

=== step === concept
## Internal vs. External Validation in Practice

::prose-only concise wrap-up contrasting internal and external validation

In everyday R work, Frank Harrell's `rms::validate()` automates this optimism-corrected bootstrap for regression objects, including `bw = TRUE` to repeat backward selection inside each resample.

Both honest bootstrap and repeated cross-validation perform **internal validation**: they estimate accuracy on fresh bridges drawn like yours. **External validation** goes one step further by testing the frozen model on a truly separate county, climate, or decade.

=== step === tryit
## Your Turn: Compute Optimism-Corrected R-Squared

Using the first five real draws from our honest bootstrap loop (`r2_boot` and `r2_orig`) and apparent score `r2_app = 0.604`, compute the vector of per-draw optimism values (`opt_vec`) and the optimism-corrected score (`r2_corr`).

```r
# Compute average optimism and optimism-corrected R-squared
r2_app <- 0.604
r2_boot <- c(0.556, 0.632, 0.604, 0.740, 0.721)
r2_orig <- c(0.535, 0.509, 0.554, 0.549, 0.585)

opt_vec <- ____
r2_corr <- ____
round(c(mean_opt = mean(opt_vec), r2_corr = r2_corr), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r2_app|r2_boot|r2_orig|opt_vec|r2_corr)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:r2_corr[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bopt_vec\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*opt_vec[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*opt_vec[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:r2_boot[ \\t]*-[ \\t]*r2_orig)\\s*[)]|(?:r2_boot[ \\t]*-[ \\t]*r2_orig))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r2_corr[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:r2_app[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*opt_vec(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|r2_app[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:r2_boot[ \\t]*-[ \\t]*r2_orig)\\s*[)]|(?:r2_boot[ \\t]*-[ \\t]*r2_orig))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:r2_app[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*opt_vec(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|r2_app[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:r2_boot[ \\t]*-[ \\t]*r2_orig)\\s*[)]|(?:r2_boot[ \\t]*-[ \\t]*r2_orig))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct! Across these five draws mean optimism is 0.104, adjusting the apparent score from 0.604 down to 0.500.", "no":"Subtract r2_orig from r2_boot for opt_vec, then subtract mean(opt_vec) from r2_app."}
::hint Higher R-squared on the resample than on the original data means positive optimism (`r2_boot - r2_orig`).
::hint Take `mean(opt_vec)` and subtract it from `r2_app`.
::solution
```r
# Compute average optimism and optimism-corrected R-squared
r2_app <- 0.604
r2_boot <- c(0.556, 0.632, 0.604, 0.740, 0.721)
r2_orig <- c(0.535, 0.509, 0.554, 0.549, 0.585)

opt_vec <- r2_boot - r2_orig
r2_corr <- r2_app - mean(opt_vec)
round(c(mean_opt = mean(opt_vec), r2_corr = r2_corr), 3)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Harrell, F. E. Jr., Regression Modeling Strategies](https://hbiostat.org/rms/) (internal validation, optimism-corrected bootstrap, and `rms::validate`).
- [R Documentation: step()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/step.html) (AIC-based stepwise model selection in `stats`).
- [R Documentation: sample()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html) (random resampling with and without replacement).
- [Kuhn & Silge, Tidy Modeling with R: Resampling](https://www.tmwr.org/resampling) (repeated K-fold cross-validation and bootstrap comparisons).

=== step === complete
## Validation Complete

You can now explain why apparent `R^2` flatters small-sample models, why freezing selected variables hides selection optimism, and why a single holdout split behaves like a lottery on 75 bridges. You also built Harrell's honest bootstrap optimism correction by hand in base R and compared it directly with repeated 5-fold cross-validation.
