---
title: "ANOVA and Multiple Comparisons Lesson 3: Interaction Effects in ANOVA"
description: "Learn when one factor changes the effect of another, read dummy-coded interaction models in R, and test interactions with an F-test."
catalog_blurb: "Read, visualize, and formally test interaction effects between two factors."
post_type: "LESSON"
curriculum_id: "4.50.3"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "3"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "Two-Factors-and-Their-Combined-Effect.html"
course_next: "Fixed-or-Random-Which-Factor-Is-Which.html"
target_minutes: "12"
---

=== step === cover
## Interaction Effects in ANOVA

<img src="www/lesson-scenes/When-an-Effect-Depends-on-Another.webp" alt="A nearly flat solar panel under a high overhead sun and a steeply tilted solar panel facing a low sun, linked by a curved pivot arrow" class="lesson-scene-img">

A rooftop solar installer tested two mounting tilts, flat and steep, across both summer and winter days. When all test days were pooled into a single yearly summary, both tilts averaged roughly 4.5 kWh per day.

Looking at that tie, a colleague suggested locking every roof bracket flat to cut installation cost. Yet when the installer separated the log by season, flat panels clearly beat steep ones in summer, while steep panels clearly beat flat ones in winter.

How can a mounting choice look completely useless on average when it clearly wins in one season and clearly loses in the other?

=== step === concept
## When One Average Hides Two Opposite Stories

Start with a clean four-cell summary of daily output in kilowatt-hours (kWh), before adding day-to-day weather noise:

| Season | Flat tilt | Steep tilt | Steep minus Flat |
| --- | ---: | ---: | ---: |
| Summer | 6.2 | 4.6 | -1.6 |
| Winter | 2.8 | 4.4 | +1.6 |
| Overall average | 4.5 | 4.5 | 0.0 |

Inside summer, switching from flat to steep costs 1.6 kWh per day. Inside winter, the exact same switch gains 1.6 kWh per day. Averaged together, -1.6 and +1.6 cancel to 0.0.

That cancellation gives names to three core ideas:

- **Main effect:** the average shift for one factor pooled across all levels of the other factor (here, 4.5 minus 4.5 equals 0.0 kWh for tilt).
- **Simple effect:** the shift for one factor inside one specific level of the other (here, -1.6 kWh in summer and +1.6 kWh in winter).
- **Interaction:** a pattern where the effect of one factor depends on the level of the other factor.

=== step === quiz
## Quick Check: Read the Simple Effect

Use the same four-cell summary (daily output in kWh):

| Season | Flat tilt | Steep tilt |
| --- | ---: | ---: |
| Summer | 6.2 | 4.6 |
| Winter | 2.8 | 4.4 |

::slider-guess {"gate":true, "min":-4, "max":4, "step":0.1, "start":0, "answer":1.6, "tol":0.2, "label":"In Winter only, what is the simple effect of switching from Flat to Steep (Steep minus Flat)?", "unit":" kWh", "ok":"Right: 4.4 minus 2.8 is +1.6 kWh. In Winter, Steep beats Flat even though the yearly tilt average is 0.0.", "no":"Focus only on the Winter row and subtract Flat (2.8) from Steep (4.4)."}
::hint Ignore the Summer row completely.
::hint Compute Steep minus Flat: 4.4 minus 2.8.

=== step === concept
## Three Shapes a Two-Factor Pattern Can Take

Interactions do not all cancel to zero. Compare three clean solar summaries side by side, each showing daily output in kWh:

| Pattern | Summer shift | Winter shift | Direction |
| --- | ---: | ---: | --- |
| Base vs Upgraded rack | 6.0 to 6.8 (+0.8) | 3.0 to 3.8 (+0.8) | Same size, same sign |
| Standard vs Anti-glare glass | 6.0 to 7.4 (+1.4) | 3.0 to 3.4 (+0.4) | Different size, same sign |
| Flat vs Steep tilt | 6.2 to 4.6 (-1.6) | 2.8 to 4.4 (+1.6) | Opposite signs |

<img src="www/lesson-diagrams/When-an-Effect-Depends-on-Another/interaction-patterns.svg" alt="Three side-by-side line plots comparing parallel additive lines (+0.8 in both seasons), ordinal fanning lines (+1.4 in summer and +0.4 in winter), and crossover reversing lines (-1.6 in summer and +1.6 in winter)" class="lesson-diagram">

- **Parallel (additive, no interaction):** both lines move by the exact same gap (+0.8 kWh) in both seasons. One pooled main effect summarizes the upgrade honestly.
- **Ordinal (fanning interaction):** the direction matches in both seasons, so anti-glare always helps, yet the size shifts from +1.4 to +0.4 kWh. One pooled average hides how much bigger the gain is in summer.
- **Crossover (reversing interaction):** the effect flips sign from -1.6 to +1.6 kWh, so the lines cross. Here, reporting the pooled main effect alone is actively misleading.

Whenever an interaction is real, report the simple effects inside each season rather than the pooled main effect alone.

=== step === quiz
## Match Each Pattern to Its Meaning

Pair each visual line shape with what it tells you about reporting main effects versus simple effects.

::match {"gate":true, "prompt":"Match each cell-mean line pattern to its correct interpretation.", "pairs":[["Parallel lines","Additive: same effect size in every season"],["Fanning lines (same sign)","Ordinal interaction: direction holds, size changes"],["Crossing lines (opposite signs)","Crossover interaction: pooled average can cancel near zero"]], "ok":"Exact match. Only parallel lines let one pooled main effect represent both seasons without hiding a shift.", "no":"Look at whether the vertical gap stays constant, changes size without flipping sign, or flips sign so the lines cross."}
::hint Ask two questions: do the vertical gaps match, and does the winning group swap between seasons?

=== step === concept
## Measuring an Interaction: Difference of Differences

To turn those line shapes into one number, subtract one season's simple effect from the other's. Analysts call that gap the **difference of differences**.

Using the clean four-cell solar tilt means:

- Summer simple effect (Steep minus Flat): \(4.6 - 6.2 = -1.6\) kWh.
- Winter simple effect (Steep minus Flat): \(4.4 - 2.8 = +1.6\) kWh.

\[
(\bar{y}_{\text{Steep,Winter}} - \bar{y}_{\text{Flat,Winter}}) - (\bar{y}_{\text{Steep,Summer}} - \bar{y}_{\text{Flat,Summer}}) = 1.6 - (-1.6) = +3.2\text{ kWh}
\]

Check the other two shapes with the exact same subtraction:

- Parallel rack upgrade: \(0.8 - 0.8 = 0.0\) kWh (zero interaction).
- Ordinal anti-glare glass: \(0.4 - 1.4 = -1.0\) kWh (a real shift in effect size).

When the difference of differences equals zero, the lines are parallel. The farther it moves from zero, the stronger the interaction.

=== step === concept
## Building the 48-Day Solar Log in R

Now move from the clean planning table to a 48-day solar log (12 days per combination) where daily clouds add realistic variation around those averages.

Six base R helpers build the table:

- `set.seed(104)`: locks the random weather draw so everyone gets the same numbers.
- `expand.grid()`: creates all 48 day-by-tilt-by-season rows.
- `factor()`: stores `tilt` and `season` as category labels.
- `interaction(solar$tilt, solar$season)`: maps each pair into positions `1` to `4` of `mu_s` in order `Flat.Summer = 6.2`, `Steep.Summer = 4.6`, `Flat.Winter = 2.8`, `Steep.Winter = 4.4`, varying the first factor (`tilt`) fastest.
- `rnorm(48, 0, 0.55)`: adds weather noise with mean `0` and SD `0.55` kWh.
- `round(..., 2)`: trims each daily reading to two decimal places.

```r
# Build the 48-day solar tilt log and preview the first four rows
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)
head(solar, 4)
#>   day tilt season  kwh
#> 1   1 Flat Summer 6.01
#> 2   2 Flat Summer 6.55
#> 3   3 Flat Summer 6.55
#> 4   4 Flat Summer 6.03
```

Each row now holds one simulated day's output (`kwh`) for a specific `tilt` and `season`, ready to summarize by cell and across seasons.

=== step === concept
## Summarizing Cell Means vs Pooled Averages

Next, `tapply()` computes the mean `kwh` inside each tilt-by-season cell and then across each tilt pooled over both seasons.

```r
# Summarize cell means and pooled tilt means from the 48-day solar log
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)

cells <- tapply(solar$kwh, list(solar$tilt, solar$season), mean)
round(cells, 2)
#>       Summer Winter
#> Flat    6.39   2.72
#> Steep   4.37   4.40

round(tapply(solar$kwh, solar$tilt, mean), 2)
#>  Flat Steep 
#>  4.55  4.38
```

Read both tables together:

- Inside `cells`, the Summer shift (Steep minus Flat) is \(4.37 - 6.39 = -2.02\) kWh, while the Winter shift is \(4.40 - 2.72 = +1.68\) kWh.
- The pooled tilt means (`Flat` 4.55 vs `Steep` 4.38) differ by only -0.17 kWh, hiding the massive reversal across seasons.

Notice the alphabetical level order inside `tilt` (`"Flat"` then `"Steep"`) and `season` (`"Summer"` then `"Winter"`). R uses the first level of each factor as its reference category by default.

=== step === quiz
## Predict What the Additive Model Forces

Before fitting the model, predict what R's additive formula forces the four predicted cell means to look like.

::predict {"correct":2, "gate":true, "code":"lm(kwh ~ tilt + season, data = solar)", "ok":"Right. Using + gives tilt one single shift across both seasons, so the predicted lines must stay strictly parallel.", "no":"Look at the + operator: it has no term that allows the tilt gap to change between Summer and Winter."}
- It estimates four free cell means that can cross freely.
- It forces the Steep-minus-Flat gap to be identical in Summer and Winter (parallel lines).
- It drops Winter days and fits only Summer.
::hint Remember how additive two-way ANOVA combines a tilt shift and a season shift without letting them modify each other.

=== step === concept
## Additive (+) vs Interaction (*) Formulas

In an R formula, `+` keeps two factors strictly additive, while `*` allows an interaction. Writing `tilt * season` is shorthand for `tilt + season + tilt:season`, where `:` names the **interaction term** that lets the tilt gap differ by season.

Compare both models on `solar` with `lm()` and `coef()`:

```r
# Fit additive and interaction models and compare their coefficients
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)

fit_add <- lm(kwh ~ tilt + season, data = solar)
fit_int <- lm(kwh ~ tilt * season, data = solar)
round(coef(fit_add), 2)
#>  (Intercept)    tiltSteep seasonWinter 
#>         5.46        -0.17        -1.82
round(coef(fit_int), 2)
#>            (Intercept)              tiltSteep           seasonWinter 
#>                   6.39                  -2.02                  -3.67 
#> tiltSteep:seasonWinter 
#>                   3.70
```

Look closely at `fit_add` first:

- `(Intercept)` = `5.46`: predicted Flat in Summer, pulled down from Flat Summer's sample mean of `6.39` to compromise across both seasons.
- `tiltSteep` = `-0.17`: nearly zero, echoing the pooled tie; without an interaction term, `fit_add` predicts Steep is `0.17` kWh worse in **both** seasons.
- `seasonWinter` = `-1.82`: predicted output is `1.82` kWh lower in Winter than in Summer across both tilts.

Now look at `fit_int`: `tiltSteep` jumped from `-0.17` to **-2.02**, `seasonWinter` shifted from `-1.82` to **-3.67**, and a fourth coefficient, `tiltSteep:seasonWinter = 3.70`, appeared. The next step maps all four coefficients onto the cell means.

=== step === concept
## Reading All Four Coefficients of an Interaction Model

R uses **treatment coding** (0/1 indicators from the first alphabetical level): `tiltSteep` is 1 for Steep, and `seasonWinter` is 1 for Winter.

`predicted kWh = 6.39 - 2.02 * tiltSteep - 3.67 * seasonWinter + 3.70 * (tiltSteep * seasonWinter)`

The product `tiltSteep * seasonWinter` equals `1` only for Steep in Winter (`0` elsewhere).

<img src="www/lesson-diagrams/When-an-Effect-Depends-on-Another/dummy-coefficients.svg" alt="Chart mapping all four coefficients of lm(kwh ~ tilt * season) onto the solar cell means: Intercept 6.39 at Flat Summer, tiltSteep -2.02 down to Steep Summer 4.37, seasonWinter -3.67 down to Flat Winter 2.72, dashed parallel prediction 0.70, and tiltSteep:seasonWinter +3.70 lifting Steep Winter up to 4.40" class="lesson-diagram">

Read each term:

1. `(Intercept)` = 6.39: `Flat` `Summer` mean (both dummies 0).
2. `tiltSteep` = -2.02: **Summer simple effect** (Steep 4.37 - Flat 6.39).
3. `seasonWinter` = -3.67: **Flat Winter effect** (Winter 2.72 - Summer 6.39).
4. `tiltSteep:seasonWinter` = +3.70: **difference of differences** (Winter +1.68 [4.40-2.72] - Summer -2.02); lifts 0.70 to 4.40.

Common mistake: with an interaction term present, `tiltSteep` describes `Summer` only, never both seasons averaged.

=== step === quiz
## Check: Name What Each Coefficient Measures

Fill in the three blanks so the sentence reads `coef(fit_int)` accurately under R's default treatment coding.

::fill-blank {"gate":true, "prompt":"With Flat and Summer as reference levels, (Intercept) equals the mean of ___, tiltSteep is the simple effect of Steep in ___ only, and tiltSteep:seasonWinter is the ___.", "blanks":["Flat in Summer","Summer","difference of differences"], "bank":["Flat in Summer","Summer","difference of differences","both seasons averaged","Winter"], "ok":"Spot on. The Intercept is the reference cell, tiltSteep applies only when seasonWinter equals 0 (Summer), and the colon term adjusts the shift in Winter.", "no":"Plug in 0 and 1 for the dummy indicators: when both are 0, you are at Flat in Summer; when only tiltSteep is 1, season is still Summer."}
::hint Setting both dummy variables to zero selects the reference cell.
::hint Setting tiltSteep to 1 while leaving seasonWinter at 0 keeps you in Summer.

=== step === concept
## Rebuilding Every Cell Mean in R

You can verify that those four coefficients reproduce all four cell means exactly. `expand.grid()` builds a tidy four-row lookup table of every combination, and `predict()` plugs each row into `fit_int`.

```r
# Rebuild all four cell means by hand from coef() and check with predict()
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)

fit_int <- lm(kwh ~ tilt * season, data = solar)
b <- coef(fit_int)
grid <- expand.grid(tilt = c("Flat", "Steep"), season = c("Summer", "Winter"))
grid$hand <- round(c(b[1], b[1] + b[2], b[1] + b[3], b[1] + b[2] + b[3] + b[4]), 2)
grid$pred <- round(predict(fit_int, newdata = grid), 2)
grid
#>    tilt season hand pred
#> 1  Flat Summer 6.39 6.39
#> 2 Steep Summer 4.37 4.37
#> 3  Flat Winter 2.72 2.72
#> 4 Steep Winter 4.40 4.40
```

Every row matches `hand` and `pred` to the hundredth:

- Row 1 (`Flat`, `Summer`): only `b[1]` (`(Intercept)`, 6.39).
- Row 2 (`Steep`, `Summer`): `b[1] + b[2]` (`(Intercept)` + `tiltSteep`, 4.37).
- Row 3 (`Flat`, `Winter`): `b[1] + b[3]` (`(Intercept)` + `seasonWinter`, 2.72).
- Row 4 (`Steep`, `Winter`): `b[1] + b[2] + b[3] + b[4]` (`(Intercept)` + `tiltSteep` + `seasonWinter` + `tiltSteep:seasonWinter`, 4.40).

=== step === tryit
## Try It: Rebuild a Cell Mean and a Simple Effect

The interaction model `fit_int` and its coefficient vector `b` are already computed below. Fill in the two blanks using `b` (by name such as `b["tiltSteep"]` or by position such as `b[2]`, rather than typing rounded numbers):

- `steep_winter`: the predicted mean for Steep panels in Winter (sum all four terms of `b`).
- `winter_tilt_effect`: the simple effect of Steep vs Flat inside Winter (tilt shift plus the interaction adjustment).

In the last line, `unname()` strips the old label for clean printing.

```r
# Rebuild the Steep-Winter mean and the Winter tilt effect from b
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)
fit_int <- lm(kwh ~ tilt * season, data = solar)
b <- coef(fit_int)

steep_winter <- ____
winter_tilt_effect <- ____
c(steep_winter = unname(steep_winter), winter_tilt_effect = unname(winter_tilt_effect))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(solar|mu_s|fit_int|b|steep_winter|winter_tilt_effect)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:steep_winter[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b[ \\t]*(?:<-|=)(?![=])|winter_tilt_effect[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b[ \\t]*(?:<-|=)(?![=])|b[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_int\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_int[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_int[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm *[(] *kwh *~ *(?:tilt *\\* *season|season *\\* *tilt) *, *(?:data *= *)?solar *[)])\\s*[)]|(?:(?:stats::)?lm *[(] *kwh *~ *(?:tilt *\\* *season|season *\\* *tilt) *, *(?:data *= *)?solar *[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?coef *[(] *fit_int *[)])\\s*[)]|(?:(?:stats::)?coef *[(] *fit_int *[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*steep_winter[ \\t]*(?:<-|=)(?![=])(?=(?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*(?:;|(?:#[^\\n]*)?(?:$|\\n))) *(?:(?:base::)?(?:unname|as\\.numeric) *[(] *|[(] *){0,2}(?:(?:base::)?sum *[(] *b(?:\\x5B *1 *: *4 *\\x5D)? *[)]|(?=[^\\n#;]*\\bc *[(][^)#;]*\\b1\\b)(?=[^\\n#;]*\\bc *[(][^)#;]*\\b2\\b)(?=[^\\n#;]*\\bc *[(][^)#;]*\\b3\\b)(?=[^\\n#;]*\\bc *[(][^)#;]*\\b4\\b)(?:base::)?sum *[(] *b\\x5B *c *[(] *[1-4](?: *, *[1-4]){3} *[)] *\\x5D *[)]|(?=[^\\n#;]*\\bc *[(](?:[^()#;]|[(]Intercept[)])*[\"'][(]Intercept[)][\"'])(?=[^\\n#;]*\\bc *[(](?:[^()#;]|[(]Intercept[)])*[\"']tiltSteep[\"'])(?=[^\\n#;]*\\bc *[(](?:[^()#;]|[(]Intercept[)])*[\"']seasonWinter[\"'])(?=[^\\n#;]*\\bc *[(](?:[^()#;]|[(]Intercept[)])*[\"']tiltSteep:seasonWinter[\"'])(?:base::)?sum *[(] *b\\x5B *c *[(] *[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"'](?: *, *[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']){3} *[)] *\\x5D *[)]|(?=[^\\n#;]*(?:\\x5B{1,2} *1 *\\x5D{1,2}|[\"'][(]Intercept[)][\"']))(?=[^\\n#;]*(?:\\x5B{1,2} *2 *\\x5D{1,2}|[\"']tiltSteep[\"']))(?=[^\\n#;]*(?:\\x5B{1,2} *3 *\\x5D{1,2}|[\"']seasonWinter[\"']))(?=[^\\n#;]*(?:\\x5B{1,2} *4 *\\x5D{1,2}|[\"']tiltSteep:seasonWinter[\"']))(?:(?:base::)?sum *[(] *c *[(] *b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2}(?: *, *b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2}){3} *[)] *[)]|(?:(?:base::)?unname *[(] *b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *[)]|b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2})(?: *\\+ *(?:(?:base::)?unname *[(] *b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *[)]|b\\x5B{1,2} *(?:[1-4]|[\"'](?:[(]Intercept[)]|tiltSteep|seasonWinter|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2})){3}))(?: *[)]){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*winter_tilt_effect[ \\t]*(?:<-|=)(?![=])(?=(?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*(?:[(](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*[)](?:[^()\"'#;\\n]|\"[^\"#;\\n]*\"|'[^'#;\\n]*')*)*(?:;|(?:#[^\\n]*)?(?:$|\\n))) *(?:(?:base::)?(?:unname|as\\.numeric) *[(] *|[(] *){0,2}(?:(?=[^\\n#;]*(?:\\x5B{1,2} *2 *\\x5D{1,2}|[\"']tiltSteep[\"']))(?=[^\\n#;]*(?:\\x5B{1,2} *4 *\\x5D{1,2}|[\"']tiltSteep:seasonWinter[\"']))(?:(?:base::)?sum *[(] *c *[(] *b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *, *b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *[)] *[)]|(?:(?:base::)?unname *[(] *b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *[)]|b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2}) *\\+ *(?:(?:base::)?unname *[(] *b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2} *[)]|b\\x5B{1,2} *(?:[24]|[\"'](?:tiltSteep|tiltSteep:seasonWinter)[\"']) *\\x5D{1,2}))|(?:base::)?sum *[(] *b\\x5B *c *[(] *(?:2 *, *4|4 *, *2|[\"']tiltSteep[\"'] *, *[\"']tiltSteep:seasonWinter[\"']|[\"']tiltSteep:seasonWinter[\"'] *, *[\"']tiltSteep[\"']) *[)] *\\x5D *[)])(?: *[)]){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! steep_winter equals 4.40 kWh and winter_tilt_effect equals +1.68 kWh, matching the cell-mean table directly.","no":"Add all four entries of b (or sum(b)) for steep_winter, and add the second and fourth entries (tiltSteep plus tiltSteep:seasonWinter) for winter_tilt_effect."}
::hint steep_winter turns both dummy variables on, so all four elements of b enter the sum.
::hint In Winter, the Steep shift starts at b["tiltSteep"] and adds the interaction term b["tiltSteep:seasonWinter"].
::solution
```r
# Rebuild the Steep-Winter mean and the Winter tilt effect from b
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)
fit_int <- lm(kwh ~ tilt * season, data = solar)
b <- coef(fit_int)

steep_winter <- b["(Intercept)"] + b["tiltSteep"] + b["seasonWinter"] + b["tiltSteep:seasonWinter"]
winter_tilt_effect <- b["tiltSteep"] + b["tiltSteep:seasonWinter"]
c(steep_winter = unname(steep_winter), winter_tilt_effect = unname(winter_tilt_effect))
```

=== step === concept
## Flipping the Reference Level to Test Winter Directly

Adding `b[2] + b[4]` gives the Winter simple effect (+1.68 kWh), but it does not automatically print a standard error or p-value for Winter. `relevel()` solves that cleanly by moving `"Winter"` into the reference slot before refitting.

```r
# Set Winter as the reference season to read its simple effect and p-value directly
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)

solar$season_w <- relevel(solar$season, ref = "Winter")
fit_w <- lm(kwh ~ tilt * season_w, data = solar)
summary(fit_w)$coefficients
#>                           Estimate Std. Error    t value     Pr(>|t|)
#> (Intercept)               2.718333  0.1281257  21.216145 9.741638e-25
#> tiltSteep                 1.678333  0.1811971   9.262474 6.719327e-12
#> season_wSummer            3.669167  0.1811971  20.249589 6.289810e-24
#> tiltSteep:season_wSummer -3.695000  0.2562514 -14.419434 2.790169e-18
```

Read each column of `summary(fit_w)$coefficients`:

- `Estimate`: the coefficient value. `(Intercept)` is now `2.72` (Flat in Winter), `tiltSteep` is `+1.68` (the Winter simple effect), and `season_wSummer` is `+3.67` (Flat in Summer minus Flat in Winter).
- `Std. Error`: how noisy that estimate is (`0.18` kWh for the Winter tilt effect).
- `t value` and `Pr(>|t|)`: the test against zero (`t = 9.26`, `p = 6.72e-12`), confirming Steep beats Flat in Winter.

Notice `tiltSteep:season_wSummer` is `-3.695`: the exact same magnitude as `+3.70` before (unrounded `+3.695`), with its sign flipped because the baseline moved from Summer to Winter.

=== step === concept
## Testing Whether the Interaction Is Real

In a noisy sample, even truly parallel lines wobble slightly apart. To check whether the interaction is larger than weather noise alone, compare the nested additive and interaction models with `anova(fit_add, fit_int)`.

That test asks whether reducing the residual sum of squares (RSS) with one extra interaction term is worth it. Below it, `summary(aov(...))` prints the classic ANOVA table for the same model.

```r
# Test the tilt-by-season interaction using anova() and aov()
set.seed(104)
solar <- expand.grid(
  day = 1:12,
  tilt = factor(c("Flat", "Steep")),
  season = factor(c("Summer", "Winter"))
)
mu_s <- c(6.2, 4.6, 2.8, 4.4)
solar$kwh <- round(mu_s[interaction(solar$tilt, solar$season)] + rnorm(48, 0, 0.55), 2)

fit_add <- lm(kwh ~ tilt + season, data = solar)
fit_int <- lm(kwh ~ tilt * season, data = solar)
anova(fit_add, fit_int)
#> Analysis of Variance Table
#> 
#> Model 1: kwh ~ tilt + season
#> Model 2: kwh ~ tilt * season
#>   Res.Df    RSS Df Sum of Sq      F    Pr(>F)    
#> 1     45 49.627                                  
#> 2     44  8.668  1    40.959 207.92 < 2.2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

summary(aov(kwh ~ tilt * season, data = solar))
#>             Df Sum Sq Mean Sq F value Pr(>F)    
#> tilt         1   0.34    0.34   1.743  0.194    
#> season       1  39.82   39.82 202.146 <2e-16 ***
#> tilt:season  1  40.96   40.96 207.920 <2e-16 ***
#> Residuals   44   8.67    0.20                   
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Translate every column of `anova(fit_add, fit_int)`:

- `Res.Df`: remaining degrees of freedom (`45` without the interaction, `44` with it, so `Df = 1` extra parameter).
- `RSS` and `Sum of Sq`: unexplained squared error drops from `49.627` down to `8.668`, cutting residual sum of squares by `40.959`.
- `F` and `Pr(>F)`: `F = 207.92` (`p` below `2.2e-16`), overwhelming evidence that tilt depends on season.

In `summary(aov(...))`, `Mean Sq` is `Sum Sq` divided by `Df`, and `F value` divides each row's `Mean Sq` by the residual `Mean Sq` (unrounded `40.95908 / 0.1969943 = 207.920`, slightly above the rounded `40.96 / 0.20 = 204.8`).

The `tilt` row looks insignificant (`F = 1.743`, `p = 0.194`) because it pools opposite seasons together, while `tilt:season` reproduces `F = 207.920` and `p` below `2e-16` identically.

=== step === quiz
## Check: Read the Interaction Test and Refit

In the output above, `anova(fit_add, fit_int)` gave `F = 207.92` (`p` below `2.2e-16`), `summary(aov(...))` gave `tilt: F = 1.743` (`p = 0.194`), and after `relevel(solar$season, ref = "Winter")`, `tiltSteep` was `+1.68` (`p = 6.72e-12`).

Which conclusion matches those numbers?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. The huge interaction F-test overrides the near-zero pooled tilt row, so Winter should be reported separately (+1.68 kWh for Steep).", "no":"Compare the pooled tilt row (p = 0.194) against the interaction F-test (F = 207.92): when opposite seasons cancel, the pooled row hides a strong effect."}
- Because the tilt main effect has p = 0.194, panel tilt has no effect in either season.
- Panel tilt strongly depends on season (F = 207.92), and Steep outperforms Flat in Winter by about 1.68 kWh/day.
- Releveling to Winter changed the underlying model fit and erased the interaction term.
::hint Releveling only changes which season is the baseline; it never changes the fitted cell means or the interaction magnitude.

=== step === concept
## When an Interaction Is Just Noise

Not every tilted pair of lines proves a real interaction. Test a second 48-day log comparing `Base` versus `Upgraded` rack, where the true benefit is the same (+0.8 kWh) in both seasons plus weather noise. Here `mu_r` follows `Base.Summer = 5.0`, `Upgraded.Summer = 5.8`, `Base.Winter = 3.0`, and `Upgraded.Winter = 3.8`.

```r
# Compare additive and interaction models when the true pattern is parallel
set.seed(208)
rack <- expand.grid(
  day = 1:12,
  rack = factor(c("Base", "Upgraded")),
  season = factor(c("Summer", "Winter"))
)
mu_r <- c(5.0, 5.8, 3.0, 3.8)
rack$kwh <- round(mu_r[interaction(rack$rack, rack$season)] + rnorm(48, 0, 0.65), 2)

round(tapply(rack$kwh, list(rack$rack, rack$season), mean), 2)
#>          Summer Winter
#> Base       5.22   2.96
#> Upgraded   5.74   3.99

rack_add <- lm(kwh ~ rack + season, data = rack)
rack_int <- lm(kwh ~ rack * season, data = rack)
anova(rack_add, rack_int)
#> Analysis of Variance Table
#> 
#> Model 1: kwh ~ rack + season
#> Model 2: kwh ~ rack * season
#>   Res.Df    RSS Df Sum of Sq      F Pr(>F)
#> 1     45 27.257                           
#> 2     44 26.456  1   0.80083 1.3319 0.2547
```

Here, the observed Summer gain is +0.52 kWh (`5.74 - 5.22`) and the Winter gain is +1.03 kWh (`3.99 - 2.96`). The RSS barely moves (`27.257` to `26.456`, `Sum of Sq = 0.80`), giving `F = 1.33` and `p = 0.2547`.

That gap is easily explained by weather noise, so keeping the simpler additive model and reporting one pooled rack effect is reasonable.

=== step === quiz
## Check: What Does a Real Interaction Tell You?

Select every statement that is true when `anova(fit_add, fit_int)` shows strong evidence of a crossover interaction.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. A strong interaction requires reporting simple effects per level, and treatment-coded slope coefficients apply only to the reference level of the other factor.", "no":"Remember two facts: opposite effects cancel in a pooled average, and adding an interaction term does not force a small p-value on parallel data."}
- Report simple effects inside each season instead of reporting the pooled tilt main effect alone.
- A near-zero pooled main effect proves panel tilt has no effect in either season.
- In lm(kwh ~ tilt * season) with Summer as reference, tiltSteep describes only Summer.
- Adding the interaction term always produces a statistically significant p-value.
::hint Check the rack-upgrade example for whether adding an interaction always yields a small p-value.
::hint Remember why Flat and Steep tied near 4.5 kWh when averaged together.

=== step === widget
## The Same Rule With a Numeric Predictor

So far both factors were two-level categories. Looking at the same interaction idea with a continuous predictor (`x`) and two groups (`g`) shows why the pattern matters visually: omitting `*` forces two parallel slopes and averages two opposite trends to nearly zero.

::widget wrong-family-fit {"mode":"interaction"}

Compare the dashed additive lines (a single flat near-zero slope of `0.01`) with the solid crossing lines (`+0.81` and `-0.76`) in the plot above. Then click **Run** inside **Fit both models in R** to fit a fresh simulated dataset (`set.seed(9)`), see the same slope collapse (`-0.126` vs `0.695` and `-0.764`), and check `anova(add, int)` (`F = 313.75`, `p` below `2.2e-16`).

=== step === tryit
## Try It: Test an Interaction With an F-Test

Returning to two-factor solar data, a 40-day test (`shade`) compared two solar cell types (`Mono` and `Poly`) across two sun exposures (`Open` and `Partial`). Fill in the blanks to:

1. Fit an additive model `m_add` using `lm()`.
2. Fit an interaction model `m_int` using `lm()`.
3. Compare them with `anova()`.

```r
# Compare additive and interaction models for panel type by sun exposure
set.seed(315)
shade <- expand.grid(
  day = 1:10,
  panel = factor(c("Mono", "Poly")),
  exposure = factor(c("Open", "Partial"))
)
mu_sh <- c(6.4, 5.9, 3.2, 4.3)
shade$kwh <- round(mu_sh[interaction(shade$panel, shade$exposure)] + rnorm(40, 0, 0.45), 2)

m_add <- ____
m_int <- ____
anova(____, ____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(shade|mu_sh|m_add|m_int)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:m_add[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bshade\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shade[ \\t]*(?:<-|=)(?![=])|m_int[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bshade\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shade[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*|[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:stats::)?anova[ \\t]*[(][ \\t]*(?:m_add[ \\t]*,[ \\t]*m_int|m_int[ \\t]*,[ \\t]*m_add)[ \\t]*[)](?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:m_add|m_int)[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_add[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?shade[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?shade[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_int[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:panel[ \\t]*\\*[ \\t]*exposure|exposure[ \\t]*\\*[ \\t]*panel|[(][ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*[)][ \\t]*\\^[ \\t]*2|(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)|(?:panel[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*panel)|(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel))[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?shade[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:panel[ \\t]*\\*[ \\t]*exposure|exposure[ \\t]*\\*[ \\t]*panel|[(][ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*[)][ \\t]*\\^[ \\t]*2|(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel)[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)|(?:panel[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*panel)|(?:panel[ \\t]*:[ \\t]*exposure|exposure[ \\t]*:[ \\t]*panel)[ \\t]*\\+[ \\t]*(?:panel[ \\t]*\\+[ \\t]*exposure|exposure[ \\t]*\\+[ \\t]*panel))[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?shade[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:stats::)?anova[ \\t]*[(][ \\t]*(?:m_add[ \\t]*,[ \\t]*m_int|m_int[ \\t]*,[ \\t]*m_add)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:stats::)?anova[ \\t]*[(][ \\t]*(?:m_add[ \\t]*,[ \\t]*m_int|m_int[ \\t]*,[ \\t]*m_add)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done! The F-test returns F = 23.61 (p = 2.31e-05), confirming that the best panel type depends on sun exposure.","no":"Use + for the additive model (m_add), the asterisk operator (or + with :) for the interaction model (m_int), and pass both models to anova()."}
::hint Put kwh ~ panel + exposure inside lm() for m_add, with data = shade.
::hint Use panel times exposure (the asterisk operator) inside lm() for m_int, then pass m_add and m_int to anova().
::solution
```r
# Compare additive and interaction models for panel type by sun exposure
set.seed(315)
shade <- expand.grid(
  day = 1:10,
  panel = factor(c("Mono", "Poly")),
  exposure = factor(c("Open", "Partial"))
)
mu_sh <- c(6.4, 5.9, 3.2, 4.3)
shade$kwh <- round(mu_sh[interaction(shade$panel, shade$exposure)] + rnorm(40, 0, 0.45), 2)

m_add <- lm(kwh ~ panel + exposure, data = shade)
m_int <- lm(kwh ~ panel * exposure, data = shade)
anova(m_add, m_int)
```

=== step === quiz
## Put the Interaction Workflow in Order

Arrange the four steps from raw two-factor data to a defensible recommendation.

::reorder {"gate":true, "prompt":"Put these analysis steps in order from first to last.", "ok":"Clean workflow. Inspect cell means first, fit both models, test the interaction formally, and only then choose between simple effects and pooled main effects.", "no":"Start by inspecting cell means before fitting models, and run the F-test before deciding what to report."}
- Compute cell means for every factor combination and check whether the lines look parallel or cross.
- Fit both the additive model (A + B) and the interaction model (A * B).
- Run anova(fit_add, fit_int) to test whether the interaction differs from chance noise.
- If the interaction is supported, report simple effects inside each level instead of the pooled main effect alone.
::hint You need both fitted models before you can compare them with anova().

=== step === concept
## Reporting Decision: What to Tell the Installer

Contrast the pooled mistake with a clear simple-effects write-up for the rooftop solar team:

- **Misleading pooled summary:** "Tilt averaged about 4.5 kWh/day for both mounts, so skip adjustable brackets."
- **Defensible simple-effects summary:** "Panel tilt strongly depends on season (F = 207.92, p below 2.2e-16). In summer, flat panels outproduce steep ones by 2.02 kWh/day (6.39 vs 4.37). In winter, steep panels outproduce flat ones by 1.68 kWh/day (4.40 vs 2.72)."
- **When a pooled main effect is valid:** when the interaction test is not supported and the observed shifts stay similar in size and direction, as in the rack-upgrade test (F = 1.33, p = 0.2547).

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: Fitting Linear Models (lm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- [R Documentation: Analysis of Variance for Linear Models (anova.lm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/anova.lm.html)
- [R Documentation: Reorder Levels of a Factor (relevel)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/relevel.html)
- [R Documentation: Apply a Function Over a Ragged Array (tapply)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/tapply.html)

=== step === complete
## Wrap-Up

You can now tell parallel, ordinal, and crossover patterns apart from a two-by-two table of cell means and explain why a real interaction breaks pooled main effects.

You can fit `lm(y ~ A * B)` in base R, translate all four treatment-coded coefficients into exact cell means and simple effects, and test the interaction with `anova(fit_add, fit_int)` before deciding what to report.
