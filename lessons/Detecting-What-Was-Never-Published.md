---
title: "Meta-Analysis and Defensible Reporting Lesson 5: Publication Bias and Trim-and-Fill"
description: "Simulate a p < 0.05 file drawer in base R, test funnel asymmetry with Egger's regression, and implement Duval and Tweedie's R0 trim-and-fill sensitivity check."
post_type: "LESSON"
curriculum_id: "4.160.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "5"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Reading-a-Forest-Plot-and-a-Funnel-Plot.html"
course_next: "The-Garden-of-Forking-Paths.html"
target_minutes: "12"
catalog_blurb: "Spot missing null studies with Egger regression and trim-and-fill."
---

=== step === cover
## Publication Bias and Trim-and-Fill

<img src="www/lesson-scenes/Detecting-What-Was-Never-Published.webp" alt="A wooden cabinet with its bottom drawer pulled open showing rows of dark mesh coffee-drying trays tucked inside, while one prized green-framed tray filled with golden coffee beans sits tilted proudly on top" class="lesson-scene-img">

A coffee-roasting cooperative wants to know whether a commercial solar-drying tray really improves bean quality enough to outfit 40 partner farms.

A search of agronomy journals turns up 20 published field trials, and nearly all of them praise the tray with impressive gains in cupping score.

Yet a regional farm-extension grant ledger reveals 45 more funded tray trials that ended quietly with inconclusive results and never reached print.

When dozens of quiet trials stay locked in a drawer, how can you spot the missing evidence from the published stack alone, and how much could it shrink the headline gain?

=== step === concept
## Why the Missing Trials Are Not Random

Suppose two small farms run the same tray trial with noisy drying batches. Farm A gets lucky and sees a dramatic jump in cupping score, so a journal accepts the paper. Farm B sees almost no difference, so its report stays inside a cabinet.

Notice what decides who gets published: the study's own result. That makes this a textbook case of Missing Not At Random (MNAR), known in meta-analysis as **publication bias** or the **file-drawer effect**.

| Trial size | Observed gain | Significant? | What happens |
|---|---|---|---|
| Small (Farm A) | Large and lucky | Yes | Published in journal |
| Small (Farm B) | Near zero | No | Stays in file drawer |
| Large (Farm C) | Modest and steady | Yes | Published in journal |
| Small (Farm D) | Slightly negative | No | Stays in file drawer |

Because large trials have small noise, even a modest gain clears the significance bar. Small trials only escape the drawer when luck throws them far to the right.

=== step === quiz
## Quick Check: Who Reaches Print?

When journals strongly prefer positive, statistically significant results, why do small trials with modest gains disappear more often than large trials with the same true gain?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Noisy small trials need an unusually lucky jump to clear the significance bar, so their ordinary or flat results stay hidden.", "no":"Think about noise. A large trial can detect a modest true gain reliably, while a small noisy trial needs luck to look dramatic."}
- Large trials have zero sampling noise in the field.
- Small trials need an unusually large lucky jump to reach statistical significance, so flat results stay unpublished.
- Journals routinely edit negative findings into positive ones before printing.
::hint Compare small lucky Farm A (published) against small near-zero Farm B (left in the file drawer).

=== step === concept
## Simulating All 65 Coffee-Tray Trials

To measure how badly a file drawer distorts a pooled estimate, let us simulate a world where we know the truth. All 65 funded trials share one modest true effect of `d = 0.20` standardized cupping-score units (roughly 0.8 points on a 100-point scale with a 4-point SD).

Here `runif(65, 0.08, 0.36)` draws each trial's standard error (`se`) from precise farms (`0.08`) to noisy farms (`0.36`), and `rnorm(...)` draws observed effects `d` around `0.20`. Doubling `pnorm(-abs(d / se))` gives the two-sided normal p-value; `pub` keeps only trials with `p < 0.05` and positive `d`.

```r
# Simulate 65 trials sharing true d = 0.20, then apply a p < 0.05 file drawer
set.seed(20)
k_total <- 65
true_d <- 0.20
se <- round(runif(k_total, 0.08, 0.36), 3)
d <- round(rnorm(k_total, mean = true_d, sd = se), 3)
p_val <- 2 * pnorm(-abs(d / se))
pub <- (p_val < 0.05) & (d > 0)

c(total = k_total, published = sum(pub), hidden = sum(!pub))
#>     total published    hidden 
#>        65        20        45 
c(hidden_neg_or_zero = sum(!pub & d <= 0), hidden_pos_nonsig = sum(!pub & d > 0))
#> hidden_neg_or_zero  hidden_pos_nonsig 
#>                 12                 33 
```

Only `20` of the `65` trials make it into print; `45` disappear. Of those hidden trials, `12` came out flat or negative, and `33` actually pointed right (`d > 0`) yet were too noisy to clear `p < 0.05`.

Here `sum()` counts `TRUE` as `1` and `FALSE` as `0`, so `sum(pub)` counts published trials and `sum(!pub & d <= 0)` counts hidden trials at or below zero.

=== step === concept
## How Much the File Drawer Inflates the Pooled Gain

Now pool all `65` trials and compare against pooling only the `20` published survivors. We compute fixed-effect inverse-variance pooling (`fe()`, weighting each trial by `1 / se^2`) and DerSimonian-Laird random-effects pooling (adding between-study variance `tau2` estimated from Cochran's `Q`).

```r
# Compare fixed-effect and random-effects pooling before and after filtering
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
fe <- function(x, s) sum(x / s^2) / sum(1 / s^2)
w_all <- 1 / se^2
mu_all <- fe(d, se)
Q_all <- sum(w_all * (d - mu_all)^2)
df_all <- length(d) - 1
wp <- 1 / se[pub]^2
mu_p <- fe(d[pub], se[pub])
Q <- sum(wp * (d[pub] - mu_p)^2)
df <- sum(pub) - 1
tau2 <- max(0, (Q - df) / (sum(wp) - sum(wp^2) / sum(wp)))
w_re <- 1 / (se[pub]^2 + tau2)
re_p <- sum(w_re * d[pub]) / sum(w_re)
round(c(fe_all = mu_all, I2_all = max(0, (Q_all - df_all) / Q_all) * 100,
        fe_pub = mu_p, re_pub = re_p, I2_pub = max(0, (Q - df) / Q) * 100), 3)
#> fe_all I2_all fe_pub re_pub I2_pub 
#>  0.214 38.449  0.363  0.400 36.548 
```

With all `65` trials present, fixed-effect pooling lands at `0.214`, right beside the true `0.20`. Even though true between-trial spread is zero (`tau = 0`), sampling fluctuation alone already produces `I2_all = 38.4%` (`Q = 103.98, df = 64`), and the `20` published survivors still show `I2_pub = 36.5%`.

The real distortion is the massive 70% upward jump in the pooled effect: hiding `45` trials inflates fixed-effect pooling from `0.214` to `0.363`, and lifts random-effects pooling to `0.400`.

=== step === concept
## Seeing the Missing Corner in the Funnel Plot

Putting all `65` trials beside the `20` published trials makes the damage unmistakable. The dashed diagonal line marks the `p = 0.05` significance cutoff (`d = 1.96 * se`); every trial left of that line vanishes into the drawer.

<img src="www/lesson-diagrams/Detecting-What-Was-Never-Published/funnel-file-drawer.svg" alt="Side-by-side funnel plots comparing all 65 coffee-tray trials centered at 0.214 with only the 20 published trials centered at 0.363, showing 45 hidden trials missing from the lower-left region left of the p = 0.05 cutoff" class="lesson-diagram">

On the left, the full funnel forms a balanced inverted triangle around `0.214`. On the right, the lower-left corner is completely hollowed out, pulling the solid amber published line sharply right to `0.363`, well past the dashed green all-65 reference line at `0.214`.

=== step === quiz
## Predict the Random-Effects Shift

Why did the random-effects estimate (`0.400`) climb even higher than the fixed-effect estimate (`0.363`) on the exact same `20` published trials?

::predict {"correct":2, "gate":true, "code":"se_pair <- c(large = 0.10, small = 0.30)\nround(1 / se_pair^2, 1)\n#> large small \n#> 100.0  11.1 \nround(1 / (se_pair^2 + 0.03), 1)\n#> large small \n#>  25.0   8.3", "ok":"Spot on! Adding tau2 = 0.03 collapses the weight ratio from 9-to-1 down to 3-to-1, giving the wildly inflated small trials much more pull.", "no":"Look at the ratio between the large and small weights before and after adding 0.03 to the denominator."}
- Random-effects pooling drops the large precise trials completely.
- Adding between-study variance narrows the weight gap between large and small trials, giving inflated small trials more pull.
- Random-effects pooling averages the standard errors instead of the effect sizes.
::hint Divide the large weight by the small weight in each row: 100 / 11.1 versus 25 / 8.3.

=== step === concept
## Two Quantities Behind a Formal Test: `z` and Precision

In real practice you never see the `45` hidden trials; you only hold the `20` published trials. Eyeballing a sparse funnel can fool you, so we need a formal regression test.

Start with two published trials from our simulation: Trial 57 (large and precise) and Trial 20 (small and noisy). For each trial, compute its standardized effect `z = d / se` and its **precision** `prec = 1 / se` (larger means more precise).

```r
# Compute z = d / se and precision = 1 / se for one large and one small trial
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pair <- c(57, 20)
data.frame(trial = pair, d = d[pair], se = se[pair],
           z = round(d[pair] / se[pair], 2),
           prec = round(1 / se[pair], 2))
#>   trial     d    se    z  prec
#> 1    57 0.183 0.082 2.23 12.20
#> 2    20 1.042 0.309 3.37  3.24
```

Trial 57 has high precision (`12.20`) with `z = 2.23`. Trial 20 has far lower precision (`3.24`), yet luck lifted its `z` all the way to `3.37`.

=== step === concept
## Why Egger's Line Aims Through Zero

::prose-only a short algebraic bridge explaining the zero-intercept baseline before fitting lm()

With no publication bias, every trial sits near `d = true_d + noise * se`, where `noise` is a random error with mean `0` and SD `1`. Divide both sides by `se` to get:

`z = 0 + true_d * prec + noise`

In **Egger's regression**, you fit the straight line `lm(z ~ prec)`. With a symmetric funnel, that line aims straight through the origin `(0, 0)`: the expected **intercept** is `0`, and the slope equals `true_d`.

When small noisy trials (low `prec`) only escape the drawer with huge lucky `z` scores, the left end of the line gets pulled upward, lifting the intercept well above `0`.

=== step === concept
## Running Egger's Regression in Base R

Fit `lm(z ~ prec)` first on all `65` trials (our unbiased control), then on only the `20` published trials. Writing `lm(I(d / se) ~ I(1 / se))` fits the exact same line, where `I()` tells R to treat `/` as ordinary division inside a formula.

```r
# Fit Egger's regression on all 65 trials versus the 20 published trials
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)

z_all <- d / se
prec_all <- 1 / se
round(summary(lm(z_all ~ prec_all))$coefficients, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   0.1589     0.3726  0.4266   0.6711
#> prec_all      0.1913     0.0575  3.3262   0.0015

z_pub <- d[pub] / se[pub]
prec_pub <- 1 / se[pub]
round(summary(lm(z_pub ~ prec_pub))$coefficients, 5)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  2.74978    0.47442 5.79610  0.00002
#> prec_pub     0.01979    0.06351 0.31155  0.75896
```

On all `65` trials, the intercept is `0.16` (`p = 0.671`), right beside zero, and the slope `0.19` matches the true `0.20`.

On the `20` published trials, the intercept jumps to `2.75` (`p = 0.00002`), flagging severe asymmetry. Because sharp filtering twists the line, the slope collapses to `0.02`, so do not read Egger's slope as a bias-free estimate of `true_d`.

=== step === quiz
## Check the Egger Setup

Complete the statement summarizing what Egger's regression fits and tests.

::fill-blank {"gate":true, "prompt":"In Egger's regression, you regress ___ on ___. When there is no funnel asymmetry, the expected ___ is zero.", "blanks":["z (d / se)","precision (1 / se)","intercept"], "bank":["z (d / se)","precision (1 / se)","intercept","slope","standard error (se)","p-value"], "ok":"Exactly right! Because d / se equals true_d times (1 / se) plus noise, any systematic departure of the intercept from zero signals asymmetry.", "no":"Divide d = true_d + noise times se by se. Which term plays the role of y, which plays x, and which equals 0 under symmetry?"}
::hint Divide both sides of d = true_d + noise times se by se to read off y, x, and the constant term.

=== step === tryit
## Hands-On: Fit Egger's Regression on the Published Trials

Compute `z` and `prec` from `d_pub` and `se_pub` for the `20` published coffee-tray trials. Then fit an `lm()` model regressing `z` on `prec`, save it as `egger_fit`, and inspect its coefficient table with `summary(egger_fit)$coefficients`.

```r
# Compute z and precision, then fit Egger's regression
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
d_pub <- d[pub]
se_pub <- se[pub]

z <- ____
prec <- ____
egger_fit <- lm(____)
round(summary(egger_fit)$coefficients, 5)
```

::check {"regex":"^(?=[\\s\\S]*\\begger_fit\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|[;\\n])[ \\t]*(?:(d_pub|se_pub|egger_fit)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])|(?:z|prec|egger_fit|d_pub|se_pub)[ \\t]*\\x5B[^\\n\\x5D]*\\x5D[ \\t]*(?:<-|=)(?![=])|d_pub[ \\t]*(?:<-|=)(?![=])(?![ \\t]*d[ \\t]*\\x5B[ \\t]*pub[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|se_pub[ \\t]*(?:<-|=)(?![=])(?![ \\t]*se[ \\t]*\\x5B[ \\t]*pub[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))(?:(?![\\s\\S]*(?:^|[;\\n])[ \\t]*(?:(z|prec)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\2[ \\t]*(?:<-|=)(?![=])|egger_fit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(?:z|prec)\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*(?:z|prec)[ \\t]*(?:<-|=)(?![=])|z[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bprec\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*prec[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*z[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:(?:(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*\\*\\s*(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])|(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])\\s*\\*\\s*(?:d_pub|[(]\\s*d_pub\\s*[)]))|(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*\\*\\s*prec|prec\\s*\\*\\s*(?:d_pub|[(]\\s*d_pub\\s*[)]))|[(]\\s*(?:(?:(?:(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*\\*\\s*(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])|(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])\\s*\\*\\s*(?:d_pub|[(]\\s*d_pub\\s*[)]))|(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*\\*\\s*prec|prec\\s*\\*\\s*(?:d_pub|[(]\\s*d_pub\\s*[)]))|[(]\\s*(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*prec[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*egger_fit[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:stats::)?lm\\s*[(]\\s*(?:formula\\s*=\\s*)?(?:z\\s*~\\s*(?:(?:1\\s*\\+\\s*)?prec|prec\\s*\\+\\s*1))(?:\\s*,\\s*data\\s*=\\s*(?:data\\.frame|tibble::tibble|tibble|list)\\s*[(]\\s*(?:(?:z\\s*=\\s*)?z\\s*,\\s*(?:prec\\s*=\\s*)?prec|(?:prec\\s*=\\s*)?prec\\s*,\\s*(?:z\\s*=\\s*)?z)\\s*[)])?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,2}[ \\t]*egger_fit[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:stats::)?lm\\s*[(]\\s*(?:formula\\s*=\\s*)?I\\s*[(]\\s*(?:(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:d_pub|[(]\\s*d_pub\\s*[)])\\s*\\*\\s*(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])|(?:(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))|[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)])\\s*\\*\\s*(?:d_pub|[(]\\s*d_pub\\s*[)]))\\s*[)]\\s*~\\s*(?:(?:1\\s*\\+\\s*)?I\\s*[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)]|I\\s*[(]\\s*(?:1\\s*/\\s*(?:se_pub|[(]\\s*se_pub\\s*[)])|(?:se_pub|[(]\\s*se_pub\\s*[)])\\s*\\^\\s*(?:[(]\\s*-1\\s*[)]|-1))\\s*[)]\\s*\\+\\s*1)(?:\\s*,\\s*data\\s*=\\s*(?:data\\.frame|tibble::tibble|tibble|list)\\s*[(]\\s*(?:(?:d_pub\\s*=\\s*)?d_pub\\s*,\\s*(?:se_pub\\s*=\\s*)?se_pub|(?:se_pub\\s*=\\s*)?se_pub\\s*,\\s*(?:d_pub\\s*=\\s*)?d_pub)\\s*[)])?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work! Your intercept matches 2.74978 with p = 0.00002, confirming strong small-study asymmetry in the published stack.", "no":"Check all three pieces: z is d_pub / se_pub, prec is 1 / se_pub, and lm() regresses z on prec (or wraps both inside I())."}
::hint Use `z <- d_pub / se_pub` and `prec <- 1 / se_pub`, then pass `z ~ prec` into `lm()`.
::solution
```r
# Compute z and precision, then fit Egger's regression
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
d_pub <- d[pub]
se_pub <- se[pub]

z <- d_pub / se_pub
prec <- 1 / se_pub
egger_fit <- lm(z ~ prec)
round(summary(egger_fit)$coefficients, 5)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  2.74978    0.47442 5.79610  0.00002
#> prec         0.01979    0.06351 0.31155  0.75896
```
You should see an intercept of `2.74978` (`p = 0.00002`), far above zero.

=== step === concept
## Caution: What Egger's Test Cannot Prove

::prose-only a brief caution contrasting statistical power and alternative causes before moving to trim-and-fill

A non-significant Egger test does not prove the file drawer is empty. With only 8 to 10 published studies, the regression test has low statistical power and can easily miss real publication bias, returning a reassuring-looking `p = 0.25`.

The flip side matters just as much. A significant intercept flags **small-study effects** (small trials look better than large ones), not proof of a hidden drawer: weaker blinding, looser protocols, or genuinely different farm conditions in small trials tilt the exact same line.

Once asymmetry shows up, the cooperative wants a practical follow-up: if the missing studies were put back in, how far would the pooled gain fall?

=== step === quiz
## Reading an Egger Test Honestly

A review of only 8 published trials reports an Egger intercept of `1.4` (`p = 0.24`). Which **two** conclusions are defensible?

::multi-select {"correct":[1,3], "gate":true, "ok":"Well judged! Low study counts limit power, so you pair the test with the funnel plot and trial quality rather than declaring the drawer empty.", "no":"Think about both limits: low power with only 8 studies, and the fact that the intercept measures asymmetry rather than the true effect size."}
- With only 8 trials, Egger's test has low power and cannot rule out missing studies.
- The file drawer is proven empty because p is greater than 0.05.
- Inspect the funnel plot alongside sample sizes and study design differences.
- The true pooled effect size must be 1.4.
::hint Failing to reject zero with 8 data points is not proof that zero holds, and the intercept is not an effect size.

=== step === concept
## The Core Idea Behind Trim-and-Fill: Mirroring

Suppose you stare at the lopsided funnel of `20` published coffee trials and ask a concrete what-if question: how much would the pooled estimate shift if the missing mirror-image trials were back on the left?

**Duval and Tweedie's trim-and-fill** answers that question in three steps:

1. **Trim** the most extreme right-tail studies temporarily so they stop pulling the pooled center rightward.
2. **Mirror** each trimmed study straight across that trimmed center onto the opposite side, keeping its original standard error (`se`).
3. **Fill** those ghost mirrors back in beside all `20` real published trials, then re-pool the combined set.

Try one mirror by hand. Suppose trimming pulls the center down to `0.274` (we will compute that exact number in a few slides). Trial 20 (`d = 1.042`, `se = 0.309`) sits `0.768` to the right (`1.042 - 0.274`).

Its mirror lands `0.768` to the left, at `0.274 - 0.768 = -0.494`, keeping `se = 0.309`. Because `center - (d - center)` simplifies, we get:

**Mirror formula:** `d_mirror = 2 * center - d` (check: `2 * 0.274 - 1.042 = -0.494`).

=== step === quiz
## Mirror One Extreme Trial

Use `d_mirror = 2 * center - d` to place the missing partner of Trial 59.

::slider-guess {"gate":true, "min":-0.60, "max":0.40, "step":0.01, "start":0.00, "answer":-0.25, "tol":0.04, "label":"Suppose the trimmed center is 0.274 and Trial 59 sits at d = 0.798. Where does its mirror land?", "unit":"d", "ok":"Nailed it! 2 times 0.274 - 0.798 = -0.250, the exact same distance (0.524) on the left of 0.274.", "no":"Measure how far 0.798 sits above 0.274 (that is 0.524), then subtract that exact distance below 0.274."}
::hint Compute 2 times 0.274 = 0.548, then subtract 0.798.

=== step === concept
## Counting How Many Studies to Trim with `R0`

Before mirroring, the algorithm needs to know *how many* extreme right-tail studies (`k0`, estimated below by `R0`) look unmatched. Trace a tiny 6-study example first. Subtract the current center from each study (`diff = d - center`), then rank `abs(diff)` from `1` (closest to center) to `6` (farthest out):

| Study `diff` | Distance `abs(diff)` | Rank | Beyond farthest negative? |
|---|---|---|---|
| `-0.10` | `0.10` | `4` | Farthest negative (`max_neg_rk = 4`) |
| `-0.05` | `0.05` | `2` | No |
| `+0.02` | `0.02` | `1` | No |
| `+0.08` | `0.08` | `3` | No |
| `+0.18` | `0.18` | `5` | Yes (1) |
| `+0.25` | `0.25` | `6` | Yes (2) |

Count how many positive studies sit farther out than rank `4`: `gamma = 6 - 4 = 2`. Under symmetry, `gamma` equals `0` half the time, `1` a quarter of the time, `2` an eighth of the time, and averages `1` by chance, so Duval and Tweedie's **R0 estimator** subtracts `1`: `R0 = max(0, gamma - 1)`.

```r
# Verify the 6-study R0 calculation in base R
diff_mini <- c(-0.10, -0.05, 0.02, 0.08, 0.18, 0.25)
rk_mini <- rank(abs(diff_mini))
max_neg_rk <- max(rk_mini[diff_mini < 0])
gamma <- length(diff_mini) - max_neg_rk
R0 <- max(0, gamma - 1)
c(max_neg_rk = max_neg_rk, gamma = gamma, R0 = R0)
#> max_neg_rk      gamma         R0 
#>          4          2          1 
```

Here `R0 = 1`, telling us to trim the single rightmost study (`+0.25`). More generally, for `n` total studies, `R0 = max(0, n - max_neg_rank - 1)`. Because temporarily dropping the `R0` rightmost studies shifts the pooled center leftward, a second pass can reveal even more right-tail overhang, so the algorithm repeats until `R0` stops changing.

=== step === quiz
## Order the Trim-and-Fill Loop

Put the four steps of Duval and Tweedie's `R0` trim-and-fill algorithm in the correct order.

::reorder {"gate":true, "prompt":"Drag the four steps from first to last:", "ok":"Exactly right! Updating the center after trimming can uncover even more right-tail overhang, so the loop repeats until R0 settles.", "no":"Start by measuring distances from the current pooled center, then rank to get R0, trim to update the center, and only mirror after R0 stops changing."}
- Compute each study's signed difference d - center from the current pooled estimate.
- Rank abs(d - center) and calculate R0 = max(0, n - max_neg_rank - 1).
- Temporarily drop the R0 largest positive differences and re-pool the remaining studies to update center.
- Repeat until R0 stops changing, then mirror those R0 studies across center and pool all real plus mirrored studies.
::hint You cannot count right-tail overhang until you measure each study's distance from the current center.

=== step === concept
## Tracing Pass 1 of `R0` on the Coffee-Tray Trials

Now apply those exact rank lines once to our `20` published coffee-tray trials. We start with the ordinary fixed-effect pooled mean `theta` as our first center estimate.

```r
# Run one single pass of R0 on the 20 published coffee-tray trials
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
d_pub <- d[pub]
se_pub <- se[pub]

w <- 1 / se_pub^2
theta <- sum(w * d_pub) / sum(w)
diff <- d_pub - theta
rk <- rank(abs(diff))
max_neg_rk <- max(rk[diff < 0])
gamma <- length(d_pub) - max_neg_rk
k0 <- max(0, gamma - 1)
c(theta = round(theta, 3), max_neg_rk = max_neg_rk, gamma = gamma, k0 = k0)
#>      theta max_neg_rk      gamma         k0 
#>      0.363     16.000      4.000      3.000 
```

On Pass 1, centered at `0.363`, the farthest negative trial lands at rank `16`, leaving `gamma = 4` extreme right-tail trials farther out, so `R0` starts at `k0 = 3`. Temporarily dropping those `3` trials pulls the center leftward, exposing even more overhang on Pass 2.

=== step === concept
## Iterating Until `R0` Settles

Wrap Pass 1 in a `for` loop running up to `50` iterations with `seq_len(50)` and stop once `k0` repeats. Here `any(diff < 0)` guards against zero negative differences, `&& it > 1` ensures the loop runs at least one trim update even if `k0` starts at `0`, `seq_len(k0)` builds `1:k0` safely, and `seq_along(x)` keeps all indices if `k0` is `0`.

```r
# Run the R0 trim-and-fill loop on the 20 published trials
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
x <- d[pub]
s <- se[pub]
fe <- function(v, e) sum(v / e^2) / sum(1 / e^2)
theta <- fe(x, s)
k0 <- 0
for (it in seq_len(50)) {
  diff <- x - theta
  rk <- rank(abs(diff))
  k1 <- if (any(diff < 0)) max(0, length(x) - max(rk[diff < 0]) - 1) else length(x) - 1
  cat(sprintf("it=%d  theta=%.3f  R0=%d\n", it, theta, k1))
  if (k1 == k0 && it > 1) break
  k0 <- k1
  keep <- if (k0 > 0) order(diff, decreasing = TRUE)[-seq_len(k0)] else seq_along(x)
  theta <- fe(x[keep], s[keep])
}
#> it=1  theta=0.363  R0=3
#> it=2  theta=0.331  R0=7
#> it=3  theta=0.307  R0=11
#> it=4  theta=0.279  R0=12
#> it=5  theta=0.274  R0=12
```

In 5 passes, `R0` climbs from `3` to `7` to `11` to `12` and settles at `theta = 0.274`. Notice that `cat(sprintf(...))` prints each pass as `theta` walks steadily leftward, where `%d` formats an integer and `%.3f` formats 3 decimal places.

=== step === quiz
## Quick Check: Why Did `R0` Keep Climbing?

On Pass 1, `R0` found only `3` unmatched right-tail trials, yet by Pass 4 it had grown to `12`. Why did `R0` increase across passes?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! Each trim pulls theta leftward, making the remaining positive trials stick out farther past the farthest negative trial.", "no":"Look at theta on each pass: as it drops from 0.363 toward 0.274, distances on the right side grow while distances on the left shrink."}
- Each iteration added random noise to the trial standard errors.
- Trimming the rightmost trials pulled the center leftward, exposing more right-tail overhang on the next pass.
- The loop doubled k0 automatically after every iteration.
::hint Watch theta fall from 0.363 to 0.331 to 0.307 as R0 climbs from 3 to 7 to 11.

=== step === concept
## Pooling the 20 Real and 12 Mirrored Studies

Once the loop converges at `k0 = 12` and `theta = 0.274`, identify those `12` rightmost published studies and pair them with their left-side mirrors. Here `integer(0)` returns an empty index vector when `k0 == 0`.

```r
# Compute the combined fixed-effect SE and 95% CI for 20 real + 12 mirrored trials
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
x <- d[pub]
s <- se[pub]
theta <- 0.274
k0 <- 12
idx <- if (k0 > 0) order(x - theta, decreasing = TRUE)[seq_len(k0)] else integer(0)
se_tf <- sqrt(1 / sum(1 / c(s, s[idx])^2))
round(c(R0 = k0, fe = theta, lo = theta - 1.96 * se_tf, hi = theta + 1.96 * se_tf), 3)
#>     R0     fe     lo     hi 
#> 12.000  0.274  0.223  0.325 
```

Here `se_tf` is the combined fixed-effect standard error of the `20` real plus `12` mirrored studies, giving a 95% CI of `0.223` to `0.325` (treating ghost mirrors as real data narrows this interval slightly).

The pooled fixed-effect mean stays `0.274` because each mirrored pair carries equal inverse-variance weight on opposite sides of `0.274`, so every pair averages straight back to `0.274`.

=== step === concept
## Visualizing the Mirrored Funnel

Here are all `20` published coffee-tray trials together with the `12` mirrored ghost trials that `R0` placed on the left around `0.274`.

<img src="www/lesson-diagrams/Detecting-What-Was-Never-Published/funnel-trim-and-fill.svg" alt="Trim-and-fill R0 funnel plot showing 20 solid green published trials, 12 hollow amber mirrored ghost trials on the left around 0.274 (4 below zero and 8 between 0.017 and 0.114), a dashed mirror connector from 1.042 to -0.494, and vertical lines comparing true effect 0.20, trim-and-fill 0.274, and published only 0.363" class="lesson-diagram">

Among the `12` hollow amber mirrors, `4` sit below zero (reaching down to `-0.494`) and `8` sit between `0.017` and `0.114` inside the funnel. Meanwhile, in our simulation (not plotted here), `45` trials stayed hidden: `12` at or below zero and `33` positive but non-significant, with `24` of those `33` between `0.00` and `0.25`.

Why does trim-and-fill stop at `0.274` instead of reaching `0.20`? Because each mirrored pair balances out symmetrically around the trimmed center `0.274`, leaving the `8` untrimmed published studies untouched. Imputing only `12` studies when `45` are missing pulls `0.363` partway down to `0.274`, not all the way to `0.20`.

=== step === tryit
## Hands-On: Mirror and Re-Pool the 12 Extreme Trials

Given the converged center `theta <- 0.274` and indices `idx` of the `12` rightmost published trials, fill in the mirror formula for `d_fill` and the inverse-variance fixed-effect pooled mean `fe_tf`.

```r
# Mirror the 12 extreme right-tail trials and re-pool
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
d_pub <- d[pub]
se_pub <- se[pub]
theta <- 0.274
idx <- order(d_pub - theta, decreasing = TRUE)[1:12]

d_fill <- ____
se_fill <- se_pub[idx]
d_all <- c(d_pub, d_fill)
w_all <- 1 / c(se_pub, se_fill)^2
fe_tf <- ____
round(c(min_mirror = min(d_fill), max_mirror = max(d_fill), fe_tf = fe_tf), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|[;\\n])[ \\t]*(?:(d_fill|fe_tf|d_all|w_all|se_fill|theta|idx|d_pub|se_pub)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[;\\n])[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])|fe_tf[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(?:d_fill|d_all|w_all)\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*(?:d_fill|d_all|w_all)[ \\t]*(?:<-|=)(?![=])|d_all[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_fill\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*d_fill[ \\t]*(?:<-|=)(?![=])|w_all[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bse_fill\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*se_fill[ \\t]*(?:<-|=)(?![=])|d_fill[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(?:theta|idx)\\b[\\s\\S]*?(?:^|[;\\n])[ \\t]*(?:theta|idx)[ \\t]*(?:<-|=)(?![=])|(?:d_fill|fe_tf|d_all|w_all|se_fill|theta|idx|d_pub|se_pub)[ \\t]*\\x5B[^\\n\\x5D]*\\x5D[ \\t]*(?:<-|=)(?![=])|theta[ \\t]*(?:<-|=)(?![=])(?![ \\t]*0\\.274[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|d_pub[ \\t]*(?:<-|=)(?![=])(?![ \\t]*d[ \\t]*\\x5B[ \\t]*pub[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|se_pub[ \\t]*(?:<-|=)(?![=])(?![ \\t]*se[ \\t]*\\x5B[ \\t]*pub[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|se_fill[ \\t]*(?:<-|=)(?![=])(?![ \\t]*se_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|d_all[ \\t]*(?:<-|=)(?![=])(?![ \\t]*c[ \\t]*[(][ \\t]*d_pub[ \\t]*,[ \\t]*d_fill[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|w_all[ \\t]*(?:<-|=)(?![=])(?![ \\t]*1[ \\t]*/[ \\t]*(?:[(][ \\t]*c[ \\t]*[(][ \\t]*se_pub[ \\t]*,[ \\t]*se_fill[ \\t]*[)][ \\t]*\\^[ \\t]*2[ \\t]*[)]|c[ \\t]*[(][ \\t]*se_pub[ \\t]*,[ \\t]*se_fill[ \\t]*[)][ \\t]*\\^[ \\t]*2)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|idx[ \\t]*(?:<-|=)(?![=])(?![ \\t]*order[ \\t]*[(][ \\t]*d_pub[ \\t]*-[ \\t]*theta[ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*12[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,5}[ \\t]*d_fill[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta)\\s*[)]|(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta))\\s*-\\s*d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D|-[ \\t]*(?:[(]\\s*(?:d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D)\\s*[)]|(?:d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D))\\s*\\+\\s*(?:[(]\\s*(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta)\\s*[)]|(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta))|theta\\s*-\\s*[(]\\s*d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D\\s*-\\s*theta\\s*[)])\\s*[)]|(?:(?:[(]\\s*(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta)\\s*[)]|(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta))\\s*-\\s*d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D|-[ \\t]*(?:[(]\\s*(?:d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D)\\s*[)]|(?:d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D))\\s*\\+\\s*(?:[(]\\s*(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta)\\s*[)]|(?:2\\s*\\*\\s*theta|theta\\s*\\*\\s*2|theta\\s*\\+\\s*theta))|theta\\s*-\\s*[(]\\s*d_pub[ \\t]*\\x5B[ \\t]*idx[ \\t]*\\x5D\\s*-\\s*theta\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;){0,5}[ \\t]*fe_tf[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*(?:[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)]|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all))\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*(?:[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)]|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all))\\s*[)]))\\s*/\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*w_all\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*w_all\\s*[)]))|sum[ \\t]*[(]\\s*(?:d_all\\s*\\*\\s*[(]\\s*w_all\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)]\\s*[)]|[(]\\s*w_all\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)]\\s*[)]\\s*\\*\\s*d_all|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all|[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)])\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)])\\s*[)]|(?:stats::)?weighted\\.mean\\s*[(]\\s*(?:(?:x\\s*=\\s*)?d_all\\s*,\\s*(?:w\\s*=\\s*)?w_all|w\\s*=\\s*w_all\\s*,\\s*x\\s*=\\s*d_all)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*(?:[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)]|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all))\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*(?:[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)]|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all))\\s*[)]))\\s*/\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*w_all\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*w_all\\s*[)]))|sum[ \\t]*[(]\\s*(?:d_all\\s*\\*\\s*[(]\\s*w_all\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)]\\s*[)]|[(]\\s*w_all\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)]\\s*[)]\\s*\\*\\s*d_all|(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all|[(]\\s*(?:w_all\\s*\\*\\s*d_all|d_all\\s*\\*\\s*w_all)\\s*[)])\\s*/\\s*sum[ \\t]*[(]\\s*w_all\\s*[)])\\s*[)]|(?:stats::)?weighted\\.mean\\s*[(]\\s*(?:(?:x\\s*=\\s*)?d_all\\s*,\\s*(?:w\\s*=\\s*)?w_all|w\\s*=\\s*w_all\\s*,\\s*x\\s*=\\s*d_all)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on! Your 12 mirrors run from -0.494 to 0.114 and pull the pooled fixed-effect gain right back to 0.274.", "no":"Check both blanks: reflect d_pub[idx] across theta with twice theta minus d_pub[idx], then compute the inverse-variance weighted mean of d_all using w_all."}
::hint Use `2 * theta - d_pub[idx]` for `d_fill`, and `sum(w_all * d_all) / sum(w_all)` (or `weighted.mean(d_all, w_all)`) for `fe_tf`.
::solution
```r
# Mirror the 12 extreme right-tail trials and re-pool
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
d_pub <- d[pub]
se_pub <- se[pub]
theta <- 0.274
idx <- order(d_pub - theta, decreasing = TRUE)[1:12]

d_fill <- 2 * theta - d_pub[idx]
se_fill <- se_pub[idx]
d_all <- c(d_pub, d_fill)
w_all <- 1 / c(se_pub, se_fill)^2
fe_tf <- sum(w_all * d_all) / sum(w_all)
round(c(min_mirror = min(d_fill), max_mirror = max(d_fill), fe_tf = fe_tf), 3)
#> min_mirror max_mirror      fe_tf 
#>     -0.494      0.114      0.274 
```
The mirrored ghost studies run from `-0.494` to `0.114`, and their inverse-variance pooled gain is `0.274`.

=== step === widget
## Compare All Four Estimates Side by Side

Switch between bars and points (or press Run to draw the ggplot2 chart) to compare the true effect, the full 65-trial pool, the biased published pool, and the `R0` trim-and-fill estimate.

::widget chart-plotter {"data":[{"x":"True effect","y":0.2},{"x":"All 65 trials","y":0.214},{"x":"Published (20)","y":0.363},{"x":"Trim-and-fill","y":0.274}], "geoms":["bar","point"], "x":"source", "y":"pooled_d", "code":{"bar":"ggplot(df, aes(factor(source, levels = source), pooled_d)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Estimate source\", y = \"Pooled effect (d)\")", "point":"ggplot(df, aes(factor(source, levels = source), pooled_d)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  labs(x = \"Estimate source\", y = \"Pooled effect (d)\")"}}

Notice the gap between `Trim-and-fill` (`0.274`) and `All 65 trials` (`0.214`): mirroring moved the estimate partway toward the truth, not all the way home.

=== step === concept
## Sanity Check 1: Open the Drawer

First check whether `R0` raises a false alarm when nothing is hidden. Run the same rank formula on all `65` complete coffee-tray trials.

```r
# Check R0 on all 65 complete trials (no file drawer)
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
fe <- function(v, e) sum(v / e^2) / sum(1 / e^2)
diff65 <- d - fe(d, se)
rk65 <- rank(abs(diff65))
r0_all65 <- max(0, length(d) - max(rk65[diff65 < 0]) - 1)
round(c(all65_R0 = r0_all65, all65_fe = fe(d, se)), 3)
#> all65_R0 all65_fe 
#>    0.000    0.214 
```

When the drawer is open, `R0` returns `0` missing studies and leaves the complete fixed-effect estimate untouched at `0.214`.

=== step === concept
## Sanity Check 2: Random-Effects Pool on the 32 Filled Trials

Next apply DerSimonian-Laird random-effects pooling to the `20` published trials plus the `12` mirrored ghost trials (`32` total).

```r
# Compute random-effects pooling and I2 on the 32 filled trials
set.seed(20)
se <- round(runif(65, 0.08, 0.36), 3)
d <- round(rnorm(65, mean = 0.20, sd = se), 3)
pub <- (2 * pnorm(-abs(d / se)) < 0.05) & (d > 0)
fe <- function(v, e) sum(v / e^2) / sum(1 / e^2)
idx <- order(d[pub] - 0.274, decreasing = TRUE)[1:12]
xf <- c(d[pub], 2 * 0.274 - d[pub][idx])
sf <- c(se[pub], se[pub][idx])
wf <- 1 / sf^2
Q <- sum(wf * (xf - fe(xf, sf))^2)
df <- length(xf) - 1
t2 <- max(0, (Q - df) / (sum(wf) - sum(wf^2) / sum(wf)))
wre <- 1 / (sf^2 + t2)
re_tf <- sum(wre * xf) / sum(wre)
round(c(re_tf = re_tf, lo = re_tf - 1.96 * sqrt(1 / sum(wre)),
        hi = re_tf + 1.96 * sqrt(1 / sum(wre)), I2 = max(0, (Q - df) / Q) * 100), 3)
#>  re_tf     lo     hi     I2 
#>  0.278  0.192  0.364 58.830 
```

On the `32` filled trials, DerSimonian-Laird random-effects pooling drops from the published-only `0.400` down to `0.278` (95% CI `0.192` to `0.364`). However, adding extreme left mirrors pushes `I2` up from `36.5%` to `58.8%`.

=== step === quiz
## Quick Check: What Else Makes a Funnel Lopsided?

Suppose zero studies are hidden in a file drawer, yet a funnel plot still looks lopsided with a few extreme positive trials. What real-world feature can cause that?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Spot on! When true effects vary widely across farms, a handful of genuinely extreme positive trials can overhang the left tail by chance alone.", "no":"Look for a real difference among the underlying farm trials rather than a coding detail."}
- Real farm-to-farm heterogeneity, where true effects vary widely across trials.
- Setting set.seed() before simulating data in R.
- Rounding standard errors to three decimal places instead of two.
::hint Think about what happens when trials do not share one single constant true effect.

=== step === concept
## The Heterogeneity Trap: Zero Hidden Studies

Even with zero real heterogeneity in our coffee simulation, `R0` filled only `12` missing trials when `45` were hidden, stopping at `0.274` instead of `0.200`.

Real heterogeneity makes the risk sharper. Simulate `24` trials with **zero publication bias** (all published), true mean `0.20`, and wide between-farm spread `tau = 0.25`. In the nested `rnorm()` call below, each farm first draws its own true effect around `0.20` with SD `0.25`, then draws its observed `x` with SD `s`.

```r
# Simulate 24 heterogeneous trials with ZERO hidden studies (tau = 0.25)
set.seed(26)
s <- round(runif(24, 0.09, 0.35), 3)
x <- round(rnorm(24, mean = rnorm(24, 0.20, 0.25), sd = s), 3)
fe <- function(v, e) sum(v / e^2) / sum(1 / e^2)
w <- 1 / s^2
fe_het <- fe(x, s)
Q <- sum(w * (x - fe_het)^2)
I2 <- max(0, (Q - 23) / Q) * 100
eg <- summary(lm(I(x / s) ~ I(1 / s)))$coefficients[1, ]
round(c(fe_het = fe_het, I2 = I2, egger_p = unname(eg[4])), 3)
#>  fe_het      I2 egger_p 
#>   0.134  65.185   0.198 
```

Here `summary(lm(...))$coefficients[1, ]` extracts row `1` (the intercept), and `unname(eg[4])` pulls its p-value. Not a single trial was hidden, and Egger's test is not significant (`p = 0.198`), yet real farm-to-farm spread drives `I2` to `65.2%` while unadjusted fixed-effect pooling lands at `0.134`.

=== step === concept
## How Heterogeneity Fools `R0`

Now run the exact same `R0` trim-and-fill loop on those `24` completely published, heterogeneous trials.

```r
# Run R0 trim-and-fill on the 24 heterogeneous trials
set.seed(26)
s <- round(runif(24, 0.09, 0.35), 3)
x <- round(rnorm(24, mean = rnorm(24, 0.20, 0.25), sd = s), 3)
fe <- function(v, e) sum(v / e^2) / sum(1 / e^2)
th <- fe(x, s)
k0 <- 0
for (it in seq_len(50)) {
  diff_h <- x - th
  rk <- rank(abs(diff_h))
  k1 <- if (any(diff_h < 0)) max(0, length(x) - max(rk[diff_h < 0]) - 1) else length(x) - 1
  if (k1 == k0 && it > 1) break
  k0 <- k1
  keep <- if (k0 > 0) order(diff_h, decreasing = TRUE)[-seq_len(k0)] else seq_along(x)
  th <- fe(x[keep], s[keep])
}
idx <- if (k0 > 0) order(x - th, decreasing = TRUE)[seq_len(k0)] else integer(0)
se_tf <- sqrt(1 / sum(1 / c(s, s[idx])^2))
round(c(R0 = k0, TF_FE = th, lo = th - 1.96 * se_tf, hi = th + 1.96 * se_tf), 3)
#>     R0  TF_FE     lo     hi 
#>  6.000  0.021 -0.049  0.090 
```

With only `24` trials and wide real spread (`tau = 0.25`), a few extreme positive farms easily pull past the farthest negative farm by chance alone, creating overhang `R0` mistakes for a missing corner. That drags the unadjusted fixed-effect estimate from `0.134` down to `0.021` (95% CI `-0.049` to `0.090`), well below the true `0.20`.

Always report trim-and-fill beside the unadjusted pooled estimate as a sensitivity check, never as a replacement.

=== step === quiz
## Match Each Tool to Its Honest Job

Pair each method with what it actually does (and does not claim to do).

::match {"gate":true, "prompt":"Match each tool on the left with its honest role on the right:", "pairs":[["Funnel plot","Visual check for an empty lower corner"],["Egger regression","Formal test for whether the intercept differs from zero"],["Trim-and-fill (R0)","Sensitivity check mirroring extreme right-tail studies"],["File-drawer simulation","Demonstrates how p below 0.05 filtering inflates pooled effects"]], "ok":"All four matched cleanly! None of these tools magically recovers every missing study, so using them together keeps reporting honest.", "no":"Look at the distinction between visualizing, formally testing an intercept, running a mirroring what-if, and simulating the mechanism."}
::hint Remember which tool fits a regression line, which adds ghost points, and which simply plots effect against standard error.

=== step === concept
## What to Tell the Coffee Cooperative

Put every piece back into the decision from the opening grant-ledger discovery:

| Check | Result | What it means for the cooperative |
|---|---|---|
| Published FE / RE (`20` trials) | `0.363` / `0.400` | Headline looks strong, yet `45` funded trials never appeared in print |
| Egger's intercept | `2.75` (`p = 0.00002`) | Strong small-study asymmetry; the funnel is sharply lopsided |
| Trim-and-fill `R0` (`+12` mirrored) | `0.274` FE (`0.278` RE) | Sensitivity check pulls the gain down steeply, and `45` mostly weaker or null hidden trials likely lower it further |
| Recommendation | Hold bulk purchase | Run one large, pre-registered multi-farm trial before equipping `40` farms |

Reporting the unadjusted pooled estimate, the funnel asymmetry test, and the trim-and-fill sensitivity check side by side gives decision-makers an honest picture instead of a cherry-picked headline.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Egger, M., Davey Smith, G., Schneider, M., & Minder, C. (1997). [Bias in meta-analysis detected by a simple, graphical test](https://doi.org/10.1136/bmj.315.7109.629). *BMJ*, 315, 629-634.
- Duval, S., & Tweedie, R. (2000). [Trim and fill: A simple funnel-plot-based method of testing and adjusting for publication bias in meta-analysis](https://doi.org/10.1111/j.0006-341X.2000.00455.x). *Biometrics*, 56(2), 455-463.
- Sterne, J. A. C., et al. (2011). [Recommendations for examining and interpreting funnel plot asymmetry in meta-analyses of randomised controlled trials](https://doi.org/10.1136/bmj.d4002). *BMJ*, 343, d4002.
- Terrin, N., Schmid, C. H., Lau, J., & Olkin, I. (2003). [Adjusting for publication bias in the presence of heterogeneity](https://doi.org/10.1002/sim.1461). *Statistics in Medicine*, 22(13), 2113-2126.

=== step === complete
## You Completed the Lesson

You simulated a `p < 0.05` file drawer in base R to see how `45` missing trials inflated the pooled cupping gain from `0.214` to `0.363`, then tested that asymmetry formally with Egger's regression (`lm(z ~ prec)`).

You also coded Duval and Tweedie's `R0` trim-and-fill loop by hand to pull the estimate back to `0.274`, and saw why heterogeneity (`I2 = 65.2%`) can trick it into inventing `6` fake studies.
