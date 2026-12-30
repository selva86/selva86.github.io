---
title: "Meta-Analysis and Defensible Reporting Lesson 4: Forest Plots and Funnel Plots"
description: "Read and verify every number on a forest plot and a funnel plot in pure base R, and separate small-study effects from proof of publication bias."
catalog_blurb: "Read forest weights, pooled diamonds, and funnel asymmetry in R."
post_type: "LESSON"
curriculum_id: "4.160.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "4"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Heterogeneity-and-What-Explains-It.html"
course_next: "Detecting-What-Was-Never-Published.html"
target_minutes: "11"
---

=== step === cover
## Forest Plots and Funnel Plots
<img src="www/lesson-scenes/Reading-a-Forest-Plot-and-a-Funnel-Plot.svg" alt="Tilted balance beam comparing a large cafeteria rollout tray with modest food leftovers against a tiny single-school pilot tray that sits nearly empty" class="lesson-scene-img">

A school-nutrition coordinator pulls together 12 local cafeteria trials that tested simple nudges to cut tray food waste.

The 5 smallest single-school pilots look like breakthroughs, reporting sharp drops in leftovers. Yet the 4 largest multi-school district rollouts show only modest dips.

When all 12 trials are averaged together, the summary still sits noticeably above the big rollouts on their own.

Are those small pilots genuinely cutting more waste, or are missing quiet trials tilting the picture?

=== step === concept
## Meet the 12 Cafeteria Trials

Each trial reports a standardized mean difference `g` and its standard error `se`. Positive `g` means fewer standard deviations of food waste per tray compared to usual service, and `0` means no change.

The column `students` records total students across both arms of the trial, from 62 in a single small school up to 1,600 across a district rollout. Here are three trials across that range:

| trial | students | g | se |
| --- | --- | --- | --- |
| Alder | 1600 | 0.11 | 0.050 |
| Fern | 360 | 0.18 | 0.106 |
| Linden | 62 | 0.63 | 0.260 |

Notice the spread already: `Linden` reports an effect nearly six times larger than `Alder`, but its standard error is over five times wider.

=== step === concept
## Pool the 12 Trials in Base R

Before drawing any plot, pool all 12 trials directly in base R. Here `nrow(d)` counts the 12 rows, and `round()` trims printed decimals so the summary reads cleanly.

```r
# Pool the 12 cafeteria trials with fixed-effect weights and compute tau2
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
w_fe  <- 1 / d$se^2
mu_fe <- sum(w_fe * d$g) / sum(w_fe)
Q     <- sum(w_fe * (d$g - mu_fe)^2)
C     <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)
tau2  <- max(0, (Q - (nrow(d) - 1)) / C)
I2    <- max(0, (Q - (nrow(d) - 1)) / Q) * 100
c(mu_fe = round(mu_fe, 4), Q = round(Q, 2), tau2 = round(tau2, 5), I2 = round(I2, 1))
#>    mu_fe        Q     tau2       I2
#>  0.17940 19.46000  0.00611 43.50000
```

The fixed-effect average `mu_fe` lands at `0.1794` (about `0.18`). With `Q = 19.46` across `11` degrees of freedom, roughly `43.5%` of the visible variation exceeds pure sampling noise, giving a between-trial variance of `tau2 = 0.00611`.

=== step === concept
## Compare Fixed-Effect and Random-Effects Weights

Now plug `tau2 = 0.00611` into the random-effects weight `w_re <- 1 / (d$se^2 + tau2)` and turn both weight vectors into percentages summing to 100.

Index `1:4` grabs the 4 largest trials (`Alder` through `Dover`), and `8:12` grabs the 5 smallest (`Harbor` through `Linden`).

```r
# Compare fixed-effect and random-effects weight shares across trial sizes
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
tau2  <- 0.00611
w_fe  <- 1 / d$se^2
w_re  <- 1 / (d$se^2 + tau2)
wt_fe <- 100 * w_fe / sum(w_fe)
wt_re <- 100 * w_re / sum(w_re)
c(large_fe = round(sum(wt_fe[1:4]), 1), large_re = round(sum(wt_re[1:4]), 1),
  small_fe = round(sum(wt_fe[8:12]), 1), small_re = round(sum(wt_re[8:12]), 1))
#> large_fe large_re small_fe small_re
#>     75.5     59.9      8.0     15.7
```

Under fixed-effect weights, the 4 large rollouts hold `75.5%` of the total weight and the 5 small pilots hold just `8.0%`. Adding `tau2` trims the large share to `59.9%` and nearly doubles the small pilots' share from `8.0%` to `15.7%`.

=== step === quiz
## Check: Where Does the Random-Effects Pool Go?

Remember the fixed-effect average is `mu_fe = 0.18`. The 4 largest trials cluster around `0.14`, and the 5 smallest pilots cluster around `0.50`. Adding `tau2 = 0.00611` lifts the 5 smallest pilots' share of weight from `8.0%` to `15.7%`.

::predict {"correct":1, "gate":true, "code":"sum(w_re * d$g) / sum(w_re)", "ok":"Yes. Giving the high-effect small pilots nearly twice as much weight pulls the random-effects average up from 0.18 to about 0.22.", "no":"Track which group gained weight share: the 5 small pilots average 0.50 and moved from 8.0% to 15.7%."}
- It moves higher than 0.18 (closer to 0.22) because small pilots gain weight.
- It stays equal to 0.18 because every trial is still included.
- It drops below 0.18 (closer to 0.14) because large rollouts still hold 59.9%.
::hint Compare the 5 small pilots (mean g = 0.50) against the 4 large rollouts (mean g = 0.14).
::hint Adding tau2 flattens the weight gap between small and large trials.

=== step === concept
## Why Square Area Matters More Than Side Length

To inspect how `mu_re` combines all 12 trials, a **forest plot** draws one horizontal line per trial showing its point estimate, its 95% CI whisker, and a square sized by weight. That visual shortcut breaks if the square's side length grows straight with weight.

<img src="www/lesson-diagrams/Reading-a-Forest-Plot-and-a-Funnel-Plot/square-area-scaling.webp" alt="Three bottom-left-aligned square trays: a small amber cell inside a 3x3 emerald grid, inside a vast dashed kraft tan square" data-caption="Emerald matches weight scaling (3x side, about 9x amber area); dashed tan shows an 8.6x side inflating area to 74x." class="lesson-intuition-img">

Preview the biggest trial (`Alder`, `wt_re = 16.4%`) against the smallest (`Linden`, `wt_re = 1.9%`), both computed in full on the next slide:

- True weight ratio: `16.4 / 1.9 = 8.6`, so `Alder` carries about `8.6` times as much weight.
- If you drew `Alder`'s side `8.6` times wider, its area (`side * side`) would explode to `8.6 * 8.6 = 74` times larger.
- If you draw each side proportional to `sqrt(wt_re)`, then `sqrt(16.4) = 4.05` vs `sqrt(1.9) = 1.38`, a side ratio of `2.93`, so the area ratio is `2.93 * 2.93 = 8.6`.

**In a forest plot, square area is proportional to weight**, which means side length scales with `sqrt(weight)`.

=== step === concept
## Compute Every Forest-Plot Coordinate

Next, compute the four numbers needed for every row of a random-effects forest plot: point estimate `g`, lower and upper 95% confidence ends (`lo`, `hi`), and weight share `wt_pct`, plus the relative square side `side_rel = sqrt(wt_pct)`.

Here `qnorm(0.975)` returns `1.96`, the standard normal cutoff for a two-sided 95% interval, and `row.names = FALSE` hides row index numbers when printing.

```r
# Compute every row coordinate and the pooled random-effects estimate
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern", "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
z <- qnorm(0.975); tau2 <- 0.00611
w_re <- 1 / (d$se^2 + tau2); wt_re <- 100 * w_re / sum(w_re)
mu_re <- sum(w_re * d$g) / sum(w_re); se_re <- sqrt(1 / sum(w_re))
out <- data.frame(trial = d$trial, g = d$g, lo = round(d$g - z * d$se, 2),
                  hi = round(d$g + z * d$se, 2), wt_pct = round(wt_re, 1), side_rel = round(sqrt(wt_re), 2))
print(out, row.names = FALSE)
round(c(mu_re = mu_re, lo = mu_re - z * se_re, hi = mu_re + z * se_re), 2)
#>    trial    g    lo   hi wt_pct side_rel
#>    Alder 0.11  0.01 0.21   16.4     4.05
#>    Birch 0.16  0.05 0.27   15.6     3.96
#>    Cedar 0.08 -0.04 0.20   14.5     3.81
#>    Dover 0.21  0.08 0.34   13.3     3.65
#>  Elmwood 0.24  0.06 0.42    9.7     3.11
#>     Fern 0.18 -0.03 0.39    8.1     2.85
#>    Grove 0.36  0.12 0.60    6.5     2.55
#>   Harbor 0.31  0.02 0.60    5.2     2.27
#>     Iris 0.52  0.16 0.88    3.5     1.86
#>  Juniper 0.46  0.05 0.87    2.9     1.70
#>  Kestrel 0.58  0.12 1.04    2.3     1.52
#>   Linden 0.63  0.12 1.14    1.9     1.38
#> mu_re    lo    hi
#>  0.22  0.14  0.29
```

Two trials cross zero: `Cedar` spans `[-0.04, 0.20]` and `Fern` spans `[-0.03, 0.39]`. All 5 smallest trials (`Harbor` to `Linden`) sit completely above `0`, pulling the pooled random-effects summary up to `0.22` with 95% CI `[0.14, 0.29]`.

=== step === concept
## Read the Annotated Forest Plot

Every number from the table now maps to one mark on the forest plot below, ordered from largest trial at the top to smallest pilot at the bottom.

<img src="www/lesson-diagrams/Reading-a-Forest-Plot-and-a-Funnel-Plot/forest-plot-annotated.svg" alt="Annotated random-effects forest plot of 12 cafeteria food-waste trials showing area-proportional squares, 95 percent confidence whiskers, vertical line of no effect at 0, pooled diamond at 0.22 from 0.14 to 0.29, and dashed 95 percent prediction interval from 0.02 to 0.41" class="lesson-diagram">

Read all six quantitative elements from top to bottom:

- **Square center:** the trial's point estimate `g`.
- **Horizontal whiskers:** the 95% confidence interval `[lo, hi]` spanning `g - 1.96 * se` to `g + 1.96 * se`.
- **Square area:** the random-effects weight share `wt_pct` (so `Alder` covers `8.6` times more area than `Linden`).
- **Dashed vertical line at zero:** the line of no effect; `Cedar` and `Fern` cross it.
- **Pooled diamond:** centered at `mu_re = 0.22`, with left and right tips at the 95% CI `[0.14, 0.29]`.
- **Dashed green horizontal bar (95% prediction interval):** spans `[0.02, 0.41]` beyond the pooled diamond, showing where a new cafeteria's true effect could land (verified shortly).

Notice the diagonal drift right away: as the squares shrink toward the bottom, they march steadily to the right.

=== step === quiz
## Check: Match Square Width to Weight

Suppose `Linden` (`wt_re = 1.9%`) is drawn as a square `10` pixels wide, and `Alder` holds `wt_re = 16.4%` (roughly `8.6` times as much weight).

::slider-guess {"gate":true, "min":10, "max":90, "step":1, "start":50, "answer":29, "tol":3, "label":"How wide (in pixels) should Alder's square be so its area is 8.6x Linden's area?", "unit":" px", "ok":"Spot on. Side length scales with sqrt(8.6), which is about 2.93, giving roughly 29 pixels wide.", "no":"If you used 86 px, the area would be 74x larger instead of 8.6x. Multiply 10 by sqrt(16.4 / 1.9)."}
::hint Square area equals width times width, so take the square root of the weight ratio.
::hint sqrt(8.6) is just under 3, so Alder should be just under 30 pixels wide.

=== step === concept
## Pooled Diamond vs Study Spread

Back on the forest plot, the green pooled diamond (`[0.14, 0.29]`) looks strikingly tight compared with the single-trial whiskers above it. Check those three widths side by side in R across all `k = 12` trials.

Here `qt(0.975, df = 10)` returns the wider t cutoff (`2.23`) for a 95% prediction interval with `k - 2 = 10` degrees of freedom, and `c(-1, 1)` multiplies the margin once negatively and once positively to give both endpoints in one line.

```r
# Compare pooled 95% diamond width, single-study width, and 95% prediction interval
d_se <- c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
d_g  <- c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63)
tau2  <- 0.00611
w_re  <- 1 / (d_se^2 + tau2)
mu_re <- sum(w_re * d_g) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))
ci    <- mu_re + c(-1, 1) * qnorm(0.975) * se_re
pi    <- mu_re + c(-1, 1) * qt(0.975, df = 10) * sqrt(tau2 + se_re^2)
round(c(diamond_w = ci[2] - ci[1], linden_w = 2 * qnorm(0.975) * 0.260,
        pi_lo = pi[1], pi_hi = pi[2], pi_w = pi[2] - pi[1]), 2)
#> diamond_w  linden_w     pi_lo     pi_hi      pi_w
#>      0.15      1.02      0.02      0.41      0.39
```

| Interval | Range | Width | What it describes |
| --- | --- | --- | --- |
| Pooled diamond (95% CI) | `[0.14, 0.29]` | `0.15` | Uncertainty about the average effect |
| 95% prediction interval | `[0.02, 0.41]` | `0.39` | True effect expected in a new cafeteria |
| Linden single trial (95% CI) | `[0.12, 1.14]` | `1.02` | Noisy estimate from just 62 students |

The pooled diamond is nearly seven times narrower than `Linden`'s whisker, because combining 12 trials sharply reduces average uncertainty. Never confuse a tight diamond with tight consistency across future schools: the 95% prediction interval (`0.39` wide) is over twice as wide as the diamond.

=== step === quiz
## Check: Match Each Forest-Plot Element

Pair each visual mark on a random-effects forest plot with the exact quantity it encodes.

::match {"gate":true, "prompt":"Match each visual part to what it shows.", "pairs":[["Square center","Single trial effect estimate g"],["Whisker endpoints","Single trial 95% confidence interval"],["Square area","Random-effects weight share"],["Pooled diamond width","95% CI for the mean effect"],["Dashed line at 0","No waste difference vs usual service"]], "ok":"All five matched. Every mark on a forest plot maps cleanly to one exact number in R.", "no":"Check whether a mark describes one trial, the combined mean, or the zero reference."}
::hint Whiskers span one trial's uncertainty; the diamond spans the pooled mean's uncertainty.
::hint Area reflects weight w_re, while the center mark records g itself.

=== step === tryit
## Try It: Compute Random-Effects Weight Shares

Complete the two blanks to compute each trial's random-effects weight `w_re` (using `d$se`, `tau2`, and parentheses so the entire variance sits in the denominator) and its percentage weight share `wt_re` summing to 100.

Your code should print `16.4  1.9` for `Alder` and `Linden`.

```r
# Compute random-effects weights and percentage shares for Alder and Linden
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
tau2  <- 0.00611
w_re  <- ____
wt_re <- ____
round(wt_re[c(1, 12)], 1)
```

::check {"regex":"^(?=[\\s\\S]*\\bw_re\\b)(?=[\\s\\S]*\\bwt_re\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:w_re|wt_re|tau2|d|sum|round|c|data\\.frame)[ \\t]*\\x5B+[^\\n\\x5D]*\\x5D+[ \\t]*(?:<-|=)(?![=])|d[ \\t]*\\$[A-Za-z0-9_.]+(?:[ \\t]*\\x5B+[^\\n\\x5D]*\\x5D+)?[ \\t]*(?:<-|=)(?![=])|(?:sum|round|data\\.frame)[ \\t]*(?:<-|=)(?![=])|d[ \\t]*(?:<-|=)(?![=])(?![ \\t]*data\\.frame[ \\t]*[(]\\s*trial\\b)|tau2[ \\t]*(?:<-|=)(?![=])(?![ \\t]*0\\.006110*\\b)))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(d|tau2|w_re|wt_re)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:wt_re[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw_re\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w_re[ \\t]*(?:<-|=)(?![=])|w_re[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btau2\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tau2[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_re[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:1[ \\t]*/[ \\t]*[(][ \\t]*(?:(?:[(][ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))[ \\t]*[)]|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)))[ \\t]*\\+[ \\t]*tau2|tau2[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))[ \\t]*[)]|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))))[ \\t]*[)]|[(][ \\t]*(?:(?:[(][ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))[ \\t]*[)]|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)))[ \\t]*\\+[ \\t]*tau2|tau2[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))[ \\t]*[)]|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se))))[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:[(][ \\t]*-1[ \\t]*[)]|-1))(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*wt_re[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:100(?:\\.0+)?\\b[ \\t]*\\*[ \\t]*(?:[(][ \\t]*w_re[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)][ \\t]*[)]|w_re[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)])|(?:[(][ \\t]*w_re[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)][ \\t]*[)]|w_re[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)])[ \\t]*\\*[ \\t]*100(?:\\.0+)?\\b|(?:[(][ \\t]*100(?:\\.0+)?\\b[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)][ \\t]*[)]|100(?:\\.0+)?\\b[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)])[ \\t]*\\*[ \\t]*w_re|w_re[ \\t]*\\*[ \\t]*(?:[(][ \\t]*100(?:\\.0+)?\\b[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)][ \\t]*[)]|100(?:\\.0+)?\\b[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)])|(?:[(][ \\t]*(?:100(?:\\.0+)?\\b[ \\t]*\\*[ \\t]*w_re|w_re[ \\t]*\\*[ \\t]*100(?:\\.0+)?\\b)[ \\t]*[)]|100(?:\\.0+)?\\b[ \\t]*\\*[ \\t]*w_re|w_re[ \\t]*\\*[ \\t]*100(?:\\.0+)?\\b)[ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*w_re[ \\t]*[)])(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[^()#]*(?:(?:#[^\\n]*|[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*[)][^()#]*)*[)][^()#]*)*[)][^()#]*)*[)])[^()#]*)*$","gate":true,"ok":"Exact match. Parentheses around d$se^2 + tau2 keep the whole variance inside the denominator, and multiplying by 100 turns shares into percentages.","no":"Wrap d$se^2 + tau2 in parentheses after 1 /, then multiply w_re / sum(w_re) by 100 so wt_re sums to 100 percent."}
::hint Random-effects weight is 1 divided by the sum of d$se^2 and tau2, wrapped in parentheses.
::hint Percentage share multiplies w_re / sum(w_re) by 100.
::solution
```r
# Compute random-effects weights and percentage shares for Alder and Linden
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
tau2  <- 0.00611
w_re  <- 1 / (d$se^2 + tau2)
wt_re <- 100 * w_re / sum(w_re)
round(wt_re[c(1, 12)], 1)
#> [1] 16.4  1.9
```

=== step === concept
## Flip the View: Effect Against Standard Error

The forest plot showed small squares drifting right. To see whether trial precision and effect size move together, build a **funnel plot**: put `g` on the horizontal axis and standard error `se` on the vertical axis, inverted so `se = 0` sits at the top.

First check how wide the expected 95% spread `mu_fe +/- 1.96 * se` grows as `se` increases. The lines center on `mu_fe = 0.1794`, assuming zero between-trial variance, meaning one shared true effect across all 12 trials:

```r
# Check 95% funnel boundaries around mu_fe at three standard errors
mu_fe  <- 0.1794
se_ex  <- c(0.05, 0.15, 0.26)
lo_ex  <- mu_fe - 1.96 * se_ex
hi_ex  <- mu_fe + 1.96 * se_ex
data.frame(se = se_ex, lo = round(lo_ex, 2), hi = round(hi_ex, 2),
           width = round(hi_ex - lo_ex, 2))
#>     se    lo   hi width
#> 1 0.05  0.08 0.28  0.20
#> 2 0.15 -0.11 0.47  0.59
#> 3 0.26 -0.33 0.69  1.02
```

At `se = 0.05` (near `Alder`), 95% of sampling scatter fits inside `[0.08, 0.28]`, only `0.20` wide. At `se = 0.26` (like `Linden`), it fans out to `[-0.33, 0.69]`, `1.02` wide.

Plotting `se = 0` at the top turns those two straight lines into a triangle narrow at the top and wide at the bottom, like a tent or inverted funnel.

=== step === concept
## Read the Funnel Plot and Spot the Gap

Now plot all 12 cafeteria trials inside those exact boundary lines. Notice the vertical center line uses `mu_fe = 0.18`, because the dashed **95% pseudo-CI triangle** (`mu_fe +/- 1.96 * se`) shows where 95% of trials should fall if pure sampling error were the only spread (zero between-trial variance).

<img src="www/lesson-diagrams/Reading-a-Forest-Plot-and-a-Funnel-Plot/funnel-plot-asymmetry.svg" alt="Funnel plot of 12 cafeteria trials showing effect g on the horizontal axis, inverted standard error on the vertical axis, dashed 95 percent pseudo-confidence triangle around mu_fe equal to 0.18, and a shaded empty bottom-left corner with zero small trials" class="lesson-diagram">

All 12 dots sit inside the dashed triangle, yet the scatter is starkly lopsided:

- **Top peak** (`se < 0.07`): all 4 large rollouts cluster tightly between `0.08` and `0.21`.
- **Bottom right** (`se > 0.14`, `g > 0.30`): all 5 small pilots crowd the right side.
- **Bottom left (shaded amber):** zero small trials appear on this side. The amber edge ends at `g = 0.22`, matching the random-effects pooled center `mu_re = 0.22`, while the funnel center line uses `mu_fe = 0.18`. At `Linden`'s `se = 0.26` the left edge is `-0.33`, and the vertical axis continues down to `se = 0.30` (`-0.41`).

That lopsided gap is **funnel asymmetry**, the visual signature of **small-study effects**: smaller trials systematically report different effects than larger trials.

=== step === quiz
## Check: Funnel Anatomy

Fill in each blank to describe how a standard funnel plot is arranged and what a missing corner flags.

::fill-blank {"gate":true, "prompt":"In a standard funnel plot, the largest trials sit near the ___ because the vertical axis plots ___ with 0 at the top. An empty bottom-left corner flags ___.", "blanks":["peak","standard error","small-study effects"], "bank":["peak","base","standard error","sample size","small-study effects","zero heterogeneity"], "ok":"Exactly right. Inverted standard error puts precise trials at the top peak, and an empty corner flags small-study effects without naming one cause.", "no":"Think about where se = 0 sits vertically, and recall the broader name for small trials disagreeing with large ones."}
::hint Large trials have tiny standard errors, and 0 sits at the top of the inverted vertical axis.
::hint The empty corner signals small-study effects rather than proving a single cause.

=== step === concept
## Explore Effect vs Precision Interactively

Flipping standard error upside down to **precision** (`1 / se`) keeps large trials at the top and small pilots at the bottom while making the vertical axis increase upward from 0: `Alder` sits at the top (`1 / 0.050 = 20.0`) and `Linden` sits at the bottom (`1 / 0.260 = 3.85`).

Switching from `se` to nonlinear `1 / se` bends the funnel edges, so focus on the downward slant rather than straight sides.

Look at the 12 dots colored by trial size (large in green, medium in blue, small in amber). The upper-right correlation `r = -0.88` summarizes how `g` falls as precision rises (a visual clue, not a formal test).

Click **Run this chart**, then compare where the green large trials cluster horizontally against the amber small pilots.

::widget chart-plotter {"data":[{"x":0.11,"y":20,"fill":"large"},{"x":0.16,"y":18.52,"fill":"large"},{"x":0.08,"y":16.67,"fill":"large"},{"x":0.21,"y":14.93,"fill":"large"},{"x":0.24,"y":10.87,"fill":"medium"},{"x":0.18,"y":9.43,"fill":"medium"},{"x":0.36,"y":8,"fill":"medium"},{"x":0.31,"y":6.85,"fill":"small"},{"x":0.52,"y":5.38,"fill":"small"},{"x":0.46,"y":4.83,"fill":"small"},{"x":0.58,"y":4.27,"fill":"small"},{"x":0.63,"y":3.85,"fill":"small"}],"geoms":["point"],"x":"g","y":"precision","code":{"point":"ggplot(trials, aes(x = g, y = precision, color = tier)) +\n  geom_point(size = 3) +\n  labs(x = \"Effect size g\", y = \"Precision (1 / se)\", color = \"Trial size\")"}}

As precision climbs from `3.85` (`Linden`) to `20.0` (`Alder`), the reported effect drops sharply from `0.63` toward `0.11`.

=== step === concept
## Check Small, Medium, and Large Trials in Base R

Next, quantify the pattern directly by grouping the 12 trials by `students` and comparing each tier's mean effect, mean standard error, and how many trials have a 95% confidence interval completely above `0`.

Here `ifelse()` assigns each trial to a tier: `900+` students as `large`, `250` to `899` as `medium`, and below `250` as `small`. Next, `sum(sub$clears)` counts how many trials clear zero (in R, `TRUE` counts as `1` and `FALSE` as `0`).

Finally, a `for` loop visits each tier in order, and `cat()` prints the text line that `sprintf()` formats.

```r
# Compare average effect, mean SE, and CI clearance across trial size tiers
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern", "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  students = c(1600, 1400, 1100, 900, 480, 360, 260, 190, 120, 96, 76, 62),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
d$tier   <- ifelse(d$students >= 900, "large", ifelse(d$students >= 250, "medium", "small"))
d$clears <- (d$g - qnorm(0.975) * d$se) > 0
for (tr in c("large", "medium", "small")) {
  sub <- d[d$tier == tr, ]
  cat(sprintf("%-6s k=%d  mean_g=%.2f  mean_se=%.2f  clears_0=%d/%d\n", tr, nrow(sub), mean(sub$g), mean(sub$se), sum(sub$clears), nrow(sub)))
}
#> large  k=4  mean_g=0.14  mean_se=0.06  clears_0=3/4
#> medium k=3  mean_g=0.26  mean_se=0.11  clears_0=2/3
#> small  k=5  mean_g=0.50  mean_se=0.21  clears_0=5/5
```

The 5 small pilots average `g = 0.50`, which is `0.36` standard deviations higher than the 4 large rollouts (`0.14`). Even more telling: every single small pilot (`5/5`) clears zero, despite having about three and a half times as much noise (`mean_se = 0.21` vs `0.06`).

=== step === quiz
## Check: Where Does the Funnel Edge Sit?

With `mu_fe = 0.18`, imagine a small single-school pilot with `se = 0.20`.

::slider-guess {"gate":true, "min":0.2, "max":1.0, "step":0.01, "start":0.35, "answer":0.57, "tol":0.04, "label":"What is the upper 95% funnel boundary (mu_fe + 1.96 times se) at se = 0.20?", "unit":"", "ok":"Nice work. 1.96 times 0.20 is 0.39, and adding mu_fe = 0.18 places the upper edge at 0.57.", "no":"Multiply 1.96 by 0.20 first (0.39), then add mu_fe = 0.18."}
::hint Compute the half-width: 1.96 * 0.20 is just under 0.40.
::hint Add that half-width to the center line mu_fe = 0.18.

=== step === tryit
## Try It: Compute the 95% Funnel Boundaries

Complete `lo_fun` and `hi_fun` using `mu_fe`, `1.96` (or `qnorm(0.975)`), and `d$se` to check whether all 12 observed trials lie inside the dashed 95% pseudo-CI triangle.

Your code should print `TRUE`.

```r
# Compute 95% pseudo-CI funnel limits for all 12 cafeteria trials
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
w_fe   <- 1 / d$se^2
mu_fe  <- sum(w_fe * d$g) / sum(w_fe)
lo_fun <- ____
hi_fun <- ____
all(d$g >= lo_fun & d$g <= hi_fun)
```

::check {"regex":"^(?=[\\s\\S]*\\blo_fun\\b)(?=[\\s\\S]*\\bhi_fun\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:lo_fun|hi_fun|mu_fe|w_fe|z|d|qnorm|all|data\\.frame)[ \\t]*\\x5B+[^\\n\\x5D]*\\x5D+[ \\t]*(?:<-|=)(?![=])|d[ \\t]*\\$[A-Za-z0-9_.]+(?:[ \\t]*\\x5B+[^\\n\\x5D]*\\x5D+)?[ \\t]*(?:<-|=)(?![=])|(?:qnorm|all|sum|data\\.frame)[ \\t]*(?:<-|=)(?![=])|d[ \\t]*(?:<-|=)(?![=])(?![ \\t]*data\\.frame[ \\t]*[(]\\s*trial\\b)|z[ \\t]*(?:<-|=)(?![=])(?![ \\t]*(?:[(][ \\t]*)?(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(d|w_fe|mu_fe|z|lo_fun|hi_fun)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:mu_fe[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw_fe\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w_fe[ \\t]*(?:<-|=)(?![=])|lo_fun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmu_fe\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mu_fe[ \\t]*(?:<-|=)(?![=])|hi_fun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmu_fe\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mu_fe[ \\t]*(?:<-|=)(?![=])|lo_fun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bz\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z[ \\t]*(?:<-|=)(?![=])|hi_fun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bz\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z[ \\t]*(?:<-|=)(?![=])))(?:(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:lo_fun|hi_fun)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bz\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lo_fun[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:mu_fe[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b))[ \\t]*[)]|(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)))|-[ \\t]*(?:[(][ \\t]*(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b))[ \\t]*[)]|(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)))[ \\t]*\\+[ \\t]*mu_fe|mu_fe[ \\t]*\\+[ \\t]*[(][ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b))[ \\t]*[)]|(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)))[ \\t]*[)])(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hi_fun[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:mu_fe[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b))[ \\t]*[)]|(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)))|(?:[(][ \\t]*(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b))[ \\t]*[)]|(?:(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)|(?:[(][ \\t]*d\\$se[ \\t]*[)]|d\\$se)[ \\t]*\\*[ \\t]*(?:(?:1\\.960*\\b|(?:stats::)?qnorm[ \\t]*[(][ \\t]*0?\\.975[ \\t]*[)])|z\\b)))[ \\t]*\\+[ \\t]*mu_fe)(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[^()#]*(?:(?:#[^\\n]*|[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*[)][^()#]*)*[)][^()#]*)*[)][^()#]*)*[)])[^()#]*)*$","gate":true,"ok":"Right on. Both boundaries fan out by 1.96 times d$se on each side of mu_fe, and all 12 observed trials lie inside them.","no":"Center both boundaries at mu_fe, subtract 1.96 times d$se for lo_fun, and add 1.96 times d$se for hi_fun."}
::hint Subtract 1.96 * d$se from mu_fe for the lower boundary.
::hint Add 1.96 * d$se to mu_fe for the upper boundary.
::solution
```r
# Compute 95% pseudo-CI funnel limits for all 12 cafeteria trials
d <- data.frame(
  trial = c("Alder", "Birch", "Cedar", "Dover", "Elmwood", "Fern",
            "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Linden"),
  g  = c(0.11, 0.16, 0.08, 0.21, 0.24, 0.18, 0.36, 0.31, 0.52, 0.46, 0.58, 0.63),
  se = c(0.050, 0.054, 0.060, 0.067, 0.092, 0.106, 0.125, 0.146, 0.186, 0.207, 0.234, 0.260)
)
w_fe   <- 1 / d$se^2
mu_fe  <- sum(w_fe * d$g) / sum(w_fe)
lo_fun <- mu_fe - 1.96 * d$se
hi_fun <- mu_fe + 1.96 * d$se
all(d$g >= lo_fun & d$g <= hi_fun)
#> [1] TRUE
```

=== step === concept
## Why an Empty Corner Does Not Prove Publication Bias

All 12 trials sit inside `mu_fe +/- 1.96 * se`, yet the bottom-left corner is completely blank and `5/5` small pilots clear zero. It is tempting to declare "publication bias proved," but three very different causes produce the exact same empty corner:

| Possible cause | How it empties the bottom-left corner |
| --- | --- |
| Publication bias (file-drawer) | Small pilots with near-zero or negative waste cuts never get written up, erasing those dots from view. |
| True heterogeneity (dose or fidelity) | Single-school pilots get daily in-person lunch-line coaching; big district rollouts rely on loose posters. Real effects shrink at scale even if every trial is published. |
| Plain chance | With only 12 trials (and just 5 small ones), uneven clustering can appear purely by luck. |

**An asymmetric funnel plot flags small-study effects; it cannot prove which cause created the gap.**

=== step === concept
## How to Report This Pair Honestly

Put both plots together so the coordinator can plan realistically instead of promising the `0.50` pilot average district-wide:

- **Lead with size-specific numbers alongside the pool:** report `mu_re = 0.22` (`95% CI [0.14, 0.29]`), while noting the 4 large rollouts average `0.14` and the 5 small pilots average `0.50`.
- **Describe the funnel shape carefully:** write "asymmetry consistent with small-study effects," not "proven publication bias," and note that both missing null pilots and higher coaching intensity in small schools remain plausible.
- **Pair the forest plot with its model and prediction interval:** show `tau2 = 0.00611`, random-effects weights `w_re`, and the 95% prediction interval `[0.02, 0.41]` before recommending a district-wide rollout.

=== step === quiz
## Check: What Can Create an Empty Bottom-Left Corner?

Select every factor that can leave the bottom-left corner of a funnel plot empty.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Correct. Publication bias, real dose differences between small and large trials, and chance in small collections can all create the exact same gap.", "no":"Look for factors that shift or drop small trials. Proper square scaling only affects a forest plot, not funnel dots."}
- Unpublished small pilots that found weak or negative waste cuts
- Stronger hands-on coaching in small single-school pilots than in big district rollouts
- Random chance across a modest set of only 12 trials
- Plotting square area proportional to weight in the forest plot
::hint Ask which causes can happen even when every single trial is published.
::hint A forest plot choice (square area scaling) never moves dots inside a funnel plot.

=== step === quiz
## Check: Sequence a Defensible Visual Audit

Put these four steps in the order you just executed to verify the cafeteria evidence.

::reorder {"gate":true, "prompt":"Drag the steps into order from first calculation to final interpretation.", "ok":"Clean sequence. Verify the pooled math first, read both plots on their true scales, then compare subgroups and competing explanations.", "no":"Start with the base R weights and intervals, move through forest then funnel, and end with subgroup checks and competing causes."}
- Compute fixed-effect and random-effects weights, pooled averages, and 95% intervals
- Inspect the forest plot for whiskers crossing 0, area-scaled squares, and diamond vs trial spread
- Plot effect against inverted standard error with 95% funnel boundaries at mu_fe +/- 1.96 * se
- Compare small vs large trial averages and list competing causes for any funnel gap
::hint You need the weights and pooled estimates before drawing either plot.
::hint Interpret the gap only after verifying both plots and checking the tier averages.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Cochrane Handbook Chapter 13: Assessing risk of bias due to missing evidence in a meta-analysis](https://training.cochrane.org/handbook/current/chapter-13)
- [Sterne et al. (2011), BMJ: Recommendations for examining and interpreting funnel plot asymmetry in meta-analyses of randomised controlled trials](https://www.bmj.com/content/343/bmj.d4002)
- [Harrer et al., Doing Meta-Analysis with R, Chapter 6: Forest Plots](https://bookdown.org/MathiasHarrer/Doing_Meta_Analysis_in_R/forest.html)
- [Harrer et al., Doing Meta-Analysis with R, Chapter 9: Publication Bias](https://bookdown.org/MathiasHarrer/Doing_Meta_Analysis_in_R/pub-bias.html)

=== step === complete
## Forest Plots and Funnel Plots Complete

You computed and verified every element of a base R random-effects forest plot: point estimates, 95% confidence whiskers, area-proportional weight squares (side proportional to `sqrt(w_re)`), the line of no effect, and the pooled diamond against both individual trial spread and the 95% prediction interval.

You also built and checked the funnel plot boundaries `mu_fe +/- 1.96 * se`, spotted the empty bottom-left corner, and separated small-study effects from proof of publication bias by testing size tiers and weighing competing explanations like coaching intensity. Formal asymmetry tests and missing-study adjustment methods build directly on the funnel plot you just verified.
