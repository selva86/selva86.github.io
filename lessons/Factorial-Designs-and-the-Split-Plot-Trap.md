---
title: "Experimental Design and A/B Testing Lesson 3: Factorial and Split-Plot Designs"
description: "Compare balanced 2x2 factorial designs against one-factor-at-a-time tests, simulate the split-plot false-positive trap, and fix it in R with Error(batch)."
keywords: "factorial design, split-plot design, whole-plot factor, subplot factor, Error stratum, aov Error, one-factor-at-a-time, interaction effect, base R ANOVA, false positive rate"
mathjax: false
webr: true
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.3"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "3"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "Randomize-What-You-Can-Block-What-You-Cannot"
course_next: "Power-Analysis-by-Simulation-Not-Formula"
target_minutes: "14"
catalog_blurb: "Run balanced 2x2 designs and avoid split-plot false positives."
---

=== step === cover
## Factorial and Split-Plot Designs

<img src="www/lesson-scenes/Factorial-Designs-and-the-Split-Plot-Trap.webp" alt="Two industrial dye vats side by side on a low stand, one amber and one steaming emerald, each holding four suspended cloth swatches of alternating colors" class="lesson-scene-img">

A textile dye-house wants cotton cloth to hold richer color after washing. They test **vat temperature** (Warm or Hot) and **fabric pre-soak** (Standard or Salt) on 24 swatches.

Heating or cooling a 500-gallon vat takes an hour, so they run 6 vat batches: 3 Warm and 3 Hot, with 4 swatches per vat (2 Standard, 2 Salt).

A standard two-way test declares Warm the clear winner by nearly 9 colorfastness points. Yet on fresh batches where temperature truly does nothing, that same test cries wolf nearly four times in ten instead of one in twenty, while burying real pre-soak differences inside each vat.

Why does a standard analysis cry wolf on vat temperature while burying real pre-soak differences inside each vat?

=== step === concept
## Testing One Factor at a Time Wastes Runs

Before we solve the dye-vat puzzle, let us see how to set up a two-factor experiment efficiently. Suppose each factor comparison needs 4 swatches per side for steady precision.

The old habit runs two separate tests. Test 1 holds pre-soak at Standard and runs 4 Warm swatches against 4 Hot swatches (8 swatches). Test 2 holds temperature at Warm and runs 4 Standard swatches against 4 Salt swatches (8 swatches).

<img src="www/lesson-diagrams/Factorial-Designs-and-the-Split-Plot-Trap/ofat-vs-factorial.svg" alt="Comparison of two separate one-factor-at-a-time tests requiring 16 swatches with the Hot plus Salt corner empty, versus a balanced 2 by 2 factorial design requiring 8 swatches across all four corners" class="lesson-diagram">

That approach is called **one-factor-at-a-time (OFAT)** testing. It burns `8 + 8 = 16` swatches just to test two settings, and look at the empty corner on the left: Hot with Salt is never run once.

=== step === concept
## Reuse Every Swatch in a 2 x 2 Grid

Now put 2 swatches into every corner of the 2 x 2 table instead. That uses only `4 x 2 = 8` swatches in total, half as many as two separate OFAT tests.

| Temperature | Standard pre-soak | Salt pre-soak | Total swatches |
|---|---|---|---|
| Warm | 2 swatches | 2 swatches | 4 swatches |
| Hot | 2 swatches | 2 swatches | 4 swatches |

Count the comparison sizes again. Comparing Warm against Hot still uses 4 swatches on each side (`2 + 2` vs `2 + 2`). Comparing Standard against Salt also uses 4 swatches on each side.

Every single swatch pulls double duty because it belongs to both comparisons. Placing an equal number of runs in every combination of factor levels is a **balanced 2 x 2 factorial design**.

=== step === quiz
## Quick Check: Why the Factorial Costs Half as Much

Match each setup detail to what it gives the dye-house.

::match {"gate":true, "prompt":"Match each item on the left with its matching description on the right.", "pairs":[["Two separate OFAT tests (4 per side)","16 swatches, leaves Hot + Salt empty"],["Balanced 2 x 2 factorial (2 per corner)","8 swatches, still 4 per side for each factor"],["Every swatch in a 2 x 2 factorial","Contributes to both temperature and pre-soak comparisons"]], "ok":"Exact match. Reusing every swatch across both comparisons cuts the run count in half while covering all four combinations.", "no":"Count how many swatches sit in each row and column of the 2 x 2 table. Every swatch appears in one temperature group and one pre-soak group."}
::hint Separate OFAT tests repeat the Warm + Standard baseline instead of sharing rows across both questions.
::hint In the balanced 2 x 2 table, adding the two cells in a row gives 4 swatches, and adding the two cells in a column also gives 4 swatches.

=== step === concept
## Estimate Both Effects From 8 Swatches in R

Suppose colorfastness runs on a 0 to 100 scale, where higher scores mean richer color after washing. Here are 8 swatches where Hot adds 6 points over Warm and Salt adds 4 points over Standard:

- Warm + Standard: `68, 70` (mean `69`)
- Warm + Salt: `72, 74` (mean `73`)
- Hot + Standard: `74, 76` (mean `75`)
- Hot + Salt: `78, 80` (mean `79`)

Notice how every single row enters both effect calculations below:

```r
# Estimate temperature and pre-soak main effects from 8 swatches
swatch_add <- data.frame(
  temp = factor(rep(c("Warm", "Hot"), each = 4), levels = c("Warm", "Hot")),
  soak = factor(rep(c("Standard", "Salt"), times = 4), levels = c("Standard", "Salt")),
  score = c(68, 72, 70, 74, 74, 78, 76, 80)
)
temp_effect <- mean(swatch_add$score[swatch_add$temp == "Hot"]) -
  mean(swatch_add$score[swatch_add$temp == "Warm"])
soak_effect <- mean(swatch_add$score[swatch_add$soak == "Salt"]) -
  mean(swatch_add$score[swatch_add$soak == "Standard"])
c(temp_effect = temp_effect, soak_effect = soak_effect)
#> temp_effect soak_effect
#>           6           4
```

Both answers are exact from just 8 swatches: `temp_effect` is `6` points (comparing the 4 Hot swatches against the 4 Warm swatches) and `soak_effect` is `4` points (comparing the 4 Salt swatches against the 4 Standard swatches).

=== step === concept
## The Surprise Corner OFAT Never Ran

In that first example, the two effects simply added together: Salt added `+4` points at Warm (`73 - 69`) and `+4` points at Hot (`79 - 75`). Real chemistry is not always that neat.

<img src="www/lesson-diagrams/Factorial-Designs-and-the-Split-Plot-Trap/interaction-swatch-rack.webp" alt="Two-tier metal rack with four draped cotton swatches: top row pairs two nearly matching tan swatches, while the steaming bottom row pairs a tan swatch with a bold emerald-green swatch" data-caption="At Warm (top), Salt barely shifts swatch color. At Hot (bottom), Salt jumps it to rich emerald, an interaction OFAT misses." class="lesson-intuition-img">

Now consider a second 8-swatch experiment where Warm + Salt and Hot + Standard both average 71, while Hot + Salt jumps to 85:

```r
# Check how Salt's lift changes between Warm and Hot vats
swatch_int <- data.frame(
  temp = factor(rep(c("Warm", "Hot"), each = 4), levels = c("Warm", "Hot")),
  soak = factor(rep(c("Standard", "Salt"), times = 4), levels = c("Standard", "Salt")),
  score = c(68, 70, 70, 72, 70, 84, 72, 86)
)
# tapply() computes the mean score inside each (temp, soak) combination
cell_means <- tapply(swatch_int$score, list(swatch_int$temp, swatch_int$soak), mean)
cell_means
#>      Standard Salt
#> Warm       69   71
#> Hot        71   85
salt_at_warm <- cell_means["Warm", "Salt"] - cell_means["Warm", "Standard"]
salt_at_hot  <- cell_means["Hot", "Salt"]  - cell_means["Hot", "Standard"]
c(salt_at_warm = salt_at_warm, salt_at_hot = salt_at_hot, interaction = salt_at_hot - salt_at_warm)
#> salt_at_warm  salt_at_hot  interaction
#>            2           14           12
```

At Warm, Salt adds only `2` points (`71 - 69`). At Hot, Salt jumps by `14` points (`85 - 71`), a difference of `12` points between the two lifts.

When the effect of one factor changes depending on the level of the other factor, the two factors have an **interaction**. Two separate OFAT tests starting from Warm + Standard would report a modest `+2` for Hot and `+2` for Salt, walking right past the winning Hot + Salt recipe at `85`.

=== step === quiz
## Quick Check: Predict What OFAT Would Report

Look at the cell means from the surprise example: Warm + Standard = `69`, Warm + Salt = `71`, Hot + Standard = `71`, Hot + Salt = `85`.

::predict {"correct":3, "gate":true, "code":"salt_at_warm <- 71 - 69; hot_at_std <- 71 - 69; salt_at_hot <- 85 - 71", "ok":"Spot on. An OFAT test anchored at Warm + Standard only sees +2 for Hot and +2 for Salt, missing the +14 Salt jump at Hot (an interaction of 12 points).", "no":"OFAT never tests the Hot + Salt corner. It can only read the two lifts starting from Warm + Standard, which are both 2 points."}
- OFAT reports +14 for Salt because it checks Hot + Salt automatically.
- OFAT detects the 12-point interaction using the Warm + Standard baseline.
- OFAT reports only +2 for Hot and +2 for Salt, missing the jump to 85 in the Hot + Salt corner.
::hint Remember which cell stayed empty on the left side of our OFAT vs factorial diagram.
::hint Compare 71 minus 69 against 85 minus 71: OFAT sees only the first pair of differences.

=== step === tryit
## Try It: Measure an Interaction in R

A fresh 8-swatch test is loaded in `swatch_test`. Complete the two `____` blanks to compute Salt's lift inside Hot (`salt_at_hot`), keeping the `mean(swatch_test$score[...])` pattern shown for `salt_at_warm`, and then set `interaction` to subtract `salt_at_warm` from `salt_at_hot`.

```r
# Compute Salt's lift at Warm and at Hot, then their difference
swatch_test <- data.frame(
  temp = factor(rep(c("Warm", "Hot"), each = 4), levels = c("Warm", "Hot")),
  soak = factor(rep(c("Standard", "Salt"), times = 4), levels = c("Standard", "Salt")),
  score = c(66, 70, 68, 72, 72, 82, 74, 84)
)
salt_at_warm <- mean(swatch_test$score[swatch_test$temp == "Warm" & swatch_test$soak == "Salt"]) -
  mean(swatch_test$score[swatch_test$temp == "Warm" & swatch_test$soak == "Standard"])
salt_at_hot <- ____
interaction <- ____
c(salt_at_warm = salt_at_warm, salt_at_hot = salt_at_hot, interaction = interaction)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(salt_at_warm|salt_at_hot|interaction)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:interaction[ \\t]*(?:<-|=)(?![=])[^#;]*\\bsalt_at_hot\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*salt_at_hot[ \\t]*(?:<-|=)(?![=])|interaction[ \\t]*(?:<-|=)(?![=])[^#;]*\\bsalt_at_warm\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*salt_at_warm[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*salt_at_hot[ \\t]*(?:<-|=)\\s*(?:[(]\\s*(?:[(]\\s*(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)]|(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*-\\s*(?:[(]\\s*(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)]|(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:[(]\\s*(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)]|(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Salt\"|\\x27Salt\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*-\\s*(?:[(]\\s*(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)]|(?:base::)?mean\\s*[(]\\s*swatch_test\\$score\\s*\\x5B\\s*(?:swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27)\\s*&\\s*swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)|swatch_test\\$soak\\s*==\\s*(?:\"Standard\"|\\x27Standard\\x27)\\s*&\\s*swatch_test\\$temp\\s*==\\s*(?:\"Hot\"|\\x27Hot\\x27))\\s*\\x5D(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*interaction[ \\t]*(?:<-|=)\\s*(?:[(]\\s*salt_at_hot\\s*-\\s*salt_at_warm\\s*[)]|salt_at_hot\\s*-\\s*salt_at_warm)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Salt adds 4 points at Warm and 10 points at Hot, so the interaction gap is 6 points.", "no":"Copy the exact pattern from salt_at_warm, changing Warm to Hot to get salt_at_hot. Then set interaction to salt_at_hot minus salt_at_warm."}
::hint For salt_at_hot, subtract the mean Standard score at Hot from the mean Salt score at Hot.
::hint For interaction, compute salt_at_hot - salt_at_warm using the variable names already set up.
::solution
```r
# Compute Salt's lift at Warm and at Hot, then their difference
swatch_test <- data.frame(
  temp = factor(rep(c("Warm", "Hot"), each = 4), levels = c("Warm", "Hot")),
  soak = factor(rep(c("Standard", "Salt"), times = 4), levels = c("Standard", "Salt")),
  score = c(66, 70, 68, 72, 72, 82, 74, 84)
)
salt_at_warm <- mean(swatch_test$score[swatch_test$temp == "Warm" & swatch_test$soak == "Salt"]) -
  mean(swatch_test$score[swatch_test$temp == "Warm" & swatch_test$soak == "Standard"])
salt_at_hot <- mean(swatch_test$score[swatch_test$temp == "Hot" & swatch_test$soak == "Salt"]) -
  mean(swatch_test$score[swatch_test$temp == "Hot" & swatch_test$soak == "Standard"])
interaction <- salt_at_hot - salt_at_warm
c(salt_at_warm = salt_at_warm, salt_at_hot = salt_at_hot, interaction = interaction)
```

=== step === concept
## How the Dye-House Actually Runs 24 Swatches

Now bring in the real-world snag from Slide 1. In a textbook, you change temperature independently for every single swatch.

In a dye-house, heating a 500-gallon vat takes an hour. So the team runs 6 vat batches (`W1`, `W2`, `W3` set to Warm; `H1`, `H2`, `H3` set to Hot) and dips 4 swatches into each vat: 2 Standard and 2 Salt.

<img src="www/lesson-diagrams/Factorial-Designs-and-the-Split-Plot-Trap/split-plot-structure.svg" alt="Dye-house split-plot layout with 6 vat batches (3 Warm vats W1 to W3 and 3 Hot vats H1 to H3), each containing 2 Standard and 2 Salt swatches, with full-width summary bars for whole-plot factor temp across all 6 vats and subplot factor soak inside every vat" class="lesson-diagram">

That structure has a name: a **split-plot design** (borrowed from farming, where big fields got one irrigation setting and smaller strips inside got different seeds).

- **Whole-plot factor** (`temp`): hard to change, applied once to an entire vat batch.
- **Subplot factor** (`soak`): easy to change, assigned separately to swatches inside each vat.

=== step === concept
## Two Different Kinds of Noise

Every vat run carries its own quirks: slight shifts in water minerals, dye mixing, or room temperature. Those batch quirks move all 4 swatches in the same vat up or down together (**batch noise**). Individual cloth variation inside a vat adds much smaller **swatch noise**.

Toggle between `point` and `boxplot` below to inspect all 24 swatches from a study where neither temperature nor pre-soak has any true effect (standard deviation `6` across vats, `2` inside a vat): compare the tight vertical spread inside each vat against the big jumps between vat centers.

::widget chart-plotter {"data":[{"x":"W1","y":79.5},{"x":"W1","y":78.1},{"x":"W1","y":75.9},{"x":"W1","y":81.3},{"x":"W2","y":70.7},{"x":"W2","y":70.4},{"x":"W2","y":70.4},{"x":"W2","y":67.3},{"x":"W3","y":88.4},{"x":"W3","y":85.1},{"x":"W3","y":84.9},{"x":"W3","y":87.4},{"x":"H1","y":63.0},{"x":"H1","y":63.9},{"x":"H1","y":62.1},{"x":"H1","y":62.5},{"x":"H2","y":67.0},{"x":"H2","y":68.5},{"x":"H2","y":69.8},{"x":"H2","y":66.2},{"x":"H3","y":76.4},{"x":"H3","y":79.7},{"x":"H3","y":77.0},{"x":"H3","y":79.9}],"geoms":["point","boxplot"],"x":"batch","y":"score","code":{"point":"ggplot(df, aes(factor(batch, levels = c(\"W1\", \"W2\", \"W3\", \"H1\", \"H2\", \"H3\")), score)) +\n  geom_point(size = 2.5) +\n  labs(x = \"batch\")","boxplot":"ggplot(df, aes(factor(batch, levels = c(\"W1\", \"W2\", \"W3\", \"H1\", \"H2\", \"H3\")), score)) +\n  geom_boxplot() +\n  labs(x = \"batch\")"}}

Look how tightly the 4 swatches cluster inside each vat (a spread of `1.8` to `5.4` points), while vat averages leap from `62.9` (`H1`) to `86.4` (`W3`). That `23.5`-point gap between rounded vat means (`23.6` exact) is driven almost entirely by batch noise.

=== step === quiz
## Quick Check: Name the Split-Plot Roles

Fill in the three blanks describing the dye-house layout you just inspected.

::fill-blank {"gate":true, "prompt":"Vat temperature is the ___ factor, fabric pre-soak is the ___ factor, and vat-to-vat quirks add ___ noise shared by all four swatches in a vat.", "blanks":["whole-plot","subplot","batch"], "bank":["whole-plot","subplot","batch","additive","constant"], "ok":"Exactly right. Whole-plot settings change once per batch, subplot settings vary inside each batch, and batch noise shifts every swatch in that vat together.", "no":"Think about what moves together: vat temperature applies to the whole vat, pre-soak applies to smaller swatches inside it, and shared vat quirks create batch noise."}
::hint The hard-to-change setting applied to an entire vat shares its name with the larger unit.
::hint The third blank names the noise that shifts W3 up to 86.4 and H1 down to 62.9.

=== step === concept
## Naive `aov()` Pretends You Ran 24 Independent Vats

Here is the exact 24-swatch null dataset from the chart above, where true temperature and pre-soak effects are both zero. Let us see what happens if we ignore `batch` and run standard `aov(score ~ temp * soak)`:

```r
# Fit a naive two-way ANOVA ignoring vat batches (true effects are 0)
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4),
                levels = c("W1", "W2", "W3", "H1", "H2", "H3"))
temp  <- factor(rep(c("Warm", "Hot"), each = 12), levels = c("Warm", "Hot"))
soak  <- factor(rep(c("Standard", "Salt"), times = 12), levels = c("Standard", "Salt"))
score <- c(79.5, 78.1, 75.9, 81.3, 70.7, 70.4, 70.4, 67.3,
           88.4, 85.1, 84.9, 87.4, 63.0, 63.9, 62.1, 62.5,
           67.0, 68.5, 69.8, 66.2, 76.4, 79.7, 77.0, 79.9)
dyehouse <- data.frame(batch = batch, temp = temp, soak = soak, score = score)
round(tapply(dyehouse$score, dyehouse$batch, mean), 1)
#>   W1   W2   W3   H1   H2   H3
#> 78.7 69.7 86.4 62.9 67.9 78.2
summary(aov(score ~ temp * soak, data = dyehouse))
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> temp         1  445.5   445.5   8.075 0.0101 *
#> soak         1    1.1     1.1   0.020 0.8878
#> temp:soak    1    1.3     1.3   0.024 0.8792
#> Residuals   20 1103.3    55.2
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Look at that `temp` row: Warm averages `78.3` versus Hot at `69.7` (an `8.6`-point gap, echoing the "nearly 9 colorfastness points" from Slide 1), so naive `aov()` reports `F = 8.075` and `Pr(>F) = 0.0101`, screaming that temperature made a huge difference even though it was generated with zero true effect.

Notice the giveaway in `Residuals`: `Df` says `20` (`24` swatches minus `4` cells), treating all 4 swatches inside `W3` as 4 independent proofs that Warm works.

=== step === concept
## Why the F-Test Yardstick Breaks

An F-test divides a factor's `Mean Sq` (signal) by a residual `Mean Sq` (the noise yardstick). Ignoring `batch` dumps both huge vat-to-vat swings and tiny swatch-to-swatch wiggles into one pooled `Residuals` row (`Mean Sq = 55.2`).

<img src="www/lesson-diagrams/Factorial-Designs-and-the-Split-Plot-Trap/pooled-yardstick-mismatch.webp" alt="Two round riveted dye vats on uneven stands, amber low and steaming emerald high, each holding four nearly level swatches, with a plain tan measuring bar too short between dashed rod lines" data-caption="One pooled yardstick sits in the middle: too short for big vat-to-vat shifts, yet too wide for tiny within-vat swatch differences." class="lesson-intuition-img">

When we split the two error levels in a few slides, this dataset yields `263.6` for vat-to-vat noise and `3.07` for within-vat swatch noise, which naive `aov()` pools awkwardly to `55.2` in the middle (nearly `5x` too small for `temp`, yet about `18x` too large for `soak` and `temp:soak`).

Comparing `Salt - Standard` inside each vat cancels out that vat's shared batch shift before averaging or comparing Warm versus Hot lifts, which is why both `soak` and `temp:soak` are judged against tiny within-vat swatch noise.

| Term | What it actually compares | True noise yardstick | What naive `Residuals` does |
|---|---|---|---|
| `temp` | 3 Warm vats vs 3 Hot vats | Big vat-to-vat noise | Too small (false alarms jump) |
| `soak` | Standard vs Salt inside each vat | Tiny swatch-to-swatch noise | Too large (real effects get buried) |
| `temp:soak` | Does Salt lift differ inside Warm vs Hot vats? | Tiny swatch-to-swatch noise | Too large (real effects get buried) |

That mismatch is the **split-plot trap**: one pooled error yardstick is simultaneously too small for the whole-plot factor (`temp`) and too large for the subplot factor (`soak`) and interaction (`temp:soak`).

=== step === quiz
## Quick Check: Diagnose the Split-Plot Trap

Select every statement that accurately explains why naive `aov()` breaks on the dye-house data.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Naive ANOVA counts 4 correlated swatches inside each vat as 4 independent temperature checks, and measures temperature swings against a pooled yardstick pulled down by small within-vat swatch noise.", "no":"Look back at the comparison table. Temperature needs vat-to-vat noise as its yardstick, while pre-soak happens inside each vat where batch shifts cancel out."}
- It treats 4 swatches from the same vat as 4 independent temperature checks.
- Adding 20 more swatches inside the same 6 vats fixes the temperature test.
- It judges vat-to-vat temperature swings against a pooled yardstick dragged down by quiet within-vat noise.
- It always inflates the false-positive rate on the easy-to-change pre-soak too.
::hint Ask yourself how many independent temperature changes the team actually ran: 24 or 6?
::hint Putting batch noise into the pooled residual makes the yardstick smaller than vat noise, yet larger than pure swatch noise.

=== step === concept
## Simulate 500 Null Dye-House Runs

One dataset (`p = 0.0101`) could just be an unlucky draw. Let us repeat the exact same null dye-house experiment 500 times in base R, where true effects are all zero (`temp = 0`, `soak = 0`), batch noise has `sd = 6`, and swatch noise has `sd = 2`.

We define `batch` now to reuse the same setup when we fix the model shortly. Inside the loop, `summary(fit)[[1]][["Pr(>F)"]][1:3]` unwraps the single ANOVA table to grab its 3 `Pr(>F)` p-values, and `colMeans(p_naive < 0.05)` treats `TRUE`/`FALSE` as `1`/`0` to compute the false-positive share in each column.

```r
# Measure naive aov() false-positive rates across 500 null experiments
set.seed(2026)
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4))
temp  <- factor(rep(c("Warm", "Hot"), each = 12))
soak  <- factor(rep(c("Standard", "Salt"), times = 12))
n_sim <- 500
p_naive <- matrix(NA, nrow = n_sim, ncol = 3)
colnames(p_naive) <- c("temp", "soak", "interaction")
for (i in 1:n_sim) {
  vat_shift <- rep(rnorm(6, 0, 6), each = 4)
  sim_score <- 72 + vat_shift + rnorm(24, 0, 2)
  fit <- aov(sim_score ~ temp * soak)
  p_naive[i, ] <- summary(fit)[[1]][["Pr(>F)"]][1:3]
}
round(colMeans(p_naive < 0.05), 3)
#>        temp        soak interaction
#>       0.368       0.000       0.000
```

An honest test at the 5% cutoff should hit a false positive around `0.05` (1 time in 20). Instead, naive `aov()` fires a false alarm on `temp` in `0.368` of runs: **36.8%**, over seven times too often.

Meanwhile, `soak` and `interaction` drop all the way to `0.000` (zero out of 500 runs). That is not good news: big vat noise polluted the pooled yardstick, crushing their sensitivity.

=== step === quiz
## Quick Check: Why Did `soak` Drop to `0.000`?

In the 500-run null simulation, naive `aov()` gave a `0.368` false-positive rate for `temp`, but `0.000` for `soak` and `interaction`. Why did `soak` drop below `0.05`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because vat-to-vat variance sits inside the pooled Residuals row, the error yardstick becomes far bigger than true within-vat swatch noise, making soak and interaction overly conservative.", "no":"Remember how big vat noise is compared with swatch noise. When both get pooled into Residuals, soak gets divided by a much larger number than its true within-vat noise."}
- Because `soak` never has random noise inside a vat.
- Because huge vat noise leaked into the pooled residual yardstick, making it way too big for within-vat comparisons.
- Because `aov()` skips testing `soak` whenever `temp` already has a small p-value.
::hint Compare the pure swatch noise (`sd = 2`, variance `4`) to the pooled `Mean Sq` we saw earlier (`55.2`).
::hint Dividing a tiny within-vat difference by a bloated yardstick makes its F value artificially small.

=== step === concept
## The One-Line Fix: `+ Error(batch)`

To fix the yardsticks, tell `aov()` which column defines the whole-plot batches by adding `+ Error(batch)`. Make sure `batch` is a factor or character label (never a raw numeric ID `1` to `6`, otherwise R treats `batch` as a numeric slope instead of separate vats).

```r
# Fit the split-plot ANOVA with separate batch and within-vat error strata
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4),
                levels = c("W1", "W2", "W3", "H1", "H2", "H3"))
temp  <- factor(rep(c("Warm", "Hot"), each = 12), levels = c("Warm", "Hot"))
soak  <- factor(rep(c("Standard", "Salt"), times = 12), levels = c("Standard", "Salt"))
score <- c(79.5, 78.1, 75.9, 81.3, 70.7, 70.4, 70.4, 67.3,
           88.4, 85.1, 84.9, 87.4, 63.0, 63.9, 62.1, 62.5,
           67.0, 68.5, 69.8, 66.2, 76.4, 79.7, 77.0, 79.9)
dyehouse <- data.frame(batch = batch, temp = temp, soak = soak, score = score)
fit_sp <- aov(score ~ temp * soak + Error(batch), data = dyehouse)
summary(fit_sp)
#>
#> Error: batch
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> temp       1  445.5   445.5    1.69  0.263
#> Residuals  4 1054.2   263.6
#>
#> Error: Within
#>           Df Sum Sq Mean Sq F value Pr(>F)
#> soak       1   1.13   1.127   0.367  0.553
#> temp:soak  1   1.31   1.307   0.426  0.523
#> Residuals 16  49.12   3.070
```

Look how the exact same data splits cleanly into two **error strata**:

- `Error: batch` tests `temp` against vat-to-vat noise (`Mean Sq = 263.6`). The fake alarm vanishes: `F` drops from `8.075` to `1.69`, and `p` rises from `0.0101` to `0.263`.
- `Error: Within` tests `soak` (`p = 0.553`) and `temp:soak` (`p = 0.523`) against true within-vat swatch noise (`Mean Sq = 3.070`).

=== step === concept
## Read the Two Strata Side by Side

Check the `Sum Sq` numbers to see what `Error(batch)` unscrambled. Naive `Residuals` (`Sum Sq = 1103.3`, `Df = 20`) was literally the sum of two completely different piles:

`1054.2` (`4 df`, huge vat noise) `+ 49.12` (`16 df`, tiny swatch noise) `= 1103.32` (`20 df`).

| Stratum | Terms tested | Residual `Df` formula | Dye-house `Df` | Noise `Mean Sq` |
|---|---|---|---|---|
| `Error: batch` | `temp` | batches minus whole-plot levels | `6 - 2 = 4` | `263.6` |
| `Error: Within` | `soak`, `temp:soak` | within-vat df minus subplot terms | `18 - 2 = 16` | `3.07` |

Read that `Error: batch` rule again: with 2 temperature levels (`Warm` and `Hot`), residual degrees of freedom equals `batches - 2`. Extra swatches inside an existing vat only feed `Error: Within`; they add zero `df` to `temp`.

For `Error: Within`, each of the 6 vats has `4 - 1 = 3` within-vat df (`6 vats x (4 - 1) = 18`, or `24` swatches minus `6` vats), and subtracting `1 df` for `soak` and `1 df` for `temp:soak` leaves `16` residual df.

=== step === quiz
## Quick Check: Count the Whole-Plot Residual df

Suppose the dye-house expands to **10 vats** (5 Warm and 5 Hot), still with 4 swatches inside each vat (40 swatches total).

::slider-guess {"gate":true, "min":2, "max":36, "step":1, "start":20, "answer":8, "tol":0, "label":"Residual df left in Error: batch to test vat temperature", "unit":" df", "ok":"Exact. With 10 batches split across 2 temperature levels, Error: batch has 10 minus 2 = 8 residual df, no matter how many swatches sit inside each vat.", "no":"Ignore the 40 swatches for the whole-plot stratum. Use batches minus whole-plot levels: 10 vats minus 2 temperature levels."}
::hint Swatches inside a vat only affect Error: Within, not Error: batch.
::hint Subtract the number of temperature levels (2) from the number of vats (10).

=== step === tryit
## Try It: Fit the Split-Plot Model Yourself

Replace the `____` blank inside `aov()` so that `fit_sp` tests `temp`, `soak`, and their interaction while placing vat `batch` in its own whole-plot error stratum, then prints `summary(fit_sp)`.

```r
# Fit the split-plot ANOVA with vat batch as the whole-plot error stratum
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4),
                levels = c("W1", "W2", "W3", "H1", "H2", "H3"))
temp  <- factor(rep(c("Warm", "Hot"), each = 12), levels = c("Warm", "Hot"))
soak  <- factor(rep(c("Standard", "Salt"), times = 12), levels = c("Standard", "Salt"))
score <- c(79.5, 78.1, 75.9, 81.3, 70.7, 70.4, 70.4, 67.3,
           88.4, 85.1, 84.9, 87.4, 63.0, 63.9, 62.1, 62.5,
           67.0, 68.5, 69.8, 66.2, 76.4, 79.7, 77.0, 79.9)
dyehouse <- data.frame(batch = batch, temp = temp, soak = soak, score = score)
fit_sp <- aov(____, data = dyehouse)
summary(fit_sp)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_sp)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sp[ \\t]*(?:<-|=)\\s*(?:[(]\\s*(?:stats::)?aov\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?score\\s*~\\s*(?:(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))\\s*\\+\\s*(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]|(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]\\s*\\+\\s*(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp))))\\s*,\\s*(?:data\\s*=\\s*)?dyehouse|data\\s*=\\s*dyehouse\\s*,\\s*(?:formula\\s*=\\s*)?score\\s*~\\s*(?:(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))\\s*\\+\\s*(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]|(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]\\s*\\+\\s*(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))))\\s*[)]\\s*[)]|(?:stats::)?aov\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?score\\s*~\\s*(?:(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))\\s*\\+\\s*(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]|(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]\\s*\\+\\s*(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp))))\\s*,\\s*(?:data\\s*=\\s*)?dyehouse|data\\s*=\\s*dyehouse\\s*,\\s*(?:formula\\s*=\\s*)?score\\s*~\\s*(?:(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))\\s*\\+\\s*(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]|(?:stats::)?Error\\s*[(]\\s*(?:(?:base::)?(?:as\\.)?factor\\s*[(]\\s*batch\\s*[)]|batch)\\s*[)]\\s*\\+\\s*(?:temp\\s*\\*\\s*soak|soak\\s*\\*\\s*temp|(?:temp\\s*\\+\\s*(?:soak\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*soak)|soak\\s*\\+\\s*(?:temp\\s*\\+\\s*(?:temp:soak|soak:temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*temp)|(?:temp:soak|soak:temp)\\s*\\+\\s*(?:temp\\s*\\+\\s*soak|soak\\s*\\+\\s*temp)))))\\s*[)])(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?summary\\s*[(]\\s*fit_sp\\s*[)]|fit_sp\\s*\\|>\\s*(?:base::)?summary\\s*[(]\\s*[)])\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)\\s*)?(?:(?:base::)?summary\\s*[(]\\s*fit_sp\\s*[)]|fit_sp\\s*\\|>\\s*(?:base::)?summary\\s*[(]\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. You should see two strata in the output: Error: batch with temp at p = 0.263, and Error: Within with soak at p = 0.553 and temp:soak at p = 0.523.", "no":"Include the interaction formula (temp times soak) plus Error(batch) on the right side of score ~, then keep summary(fit_sp)."}
::hint Start with the standard interaction formula: score ~ temp + soak + temp:soak (or the shorthand using the multiplication sign between temp and soak).
::hint Add + Error(batch) inside the formula so aov() separates whole-plot noise from within-vat noise.
::solution
```r
# Fit the split-plot ANOVA with vat batch as the whole-plot error stratum
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4),
                levels = c("W1", "W2", "W3", "H1", "H2", "H3"))
temp  <- factor(rep(c("Warm", "Hot"), each = 12), levels = c("Warm", "Hot"))
soak  <- factor(rep(c("Standard", "Salt"), times = 12), levels = c("Standard", "Salt"))
score <- c(79.5, 78.1, 75.9, 81.3, 70.7, 70.4, 70.4, 67.3,
           88.4, 85.1, 84.9, 87.4, 63.0, 63.9, 62.1, 62.5,
           67.0, 68.5, 69.8, 66.2, 76.4, 79.7, 77.0, 79.9)
dyehouse <- data.frame(batch = batch, temp = temp, soak = soak, score = score)
fit_sp <- aov(score ~ temp * soak + Error(batch), data = dyehouse)
summary(fit_sp)
```

=== step === concept
## Pull P-Values Out of Both Strata

Before we re-run our 500-run simulation, we need one quick R detail: `summary(fit_sp)` is a list with two slots, one per stratum.

- Slot `[[1]]` holds the `Error: batch` table, where `temp` is row `1`.
- Slot `[[2]]` holds the `Error: Within` table, where `soak` is row `1` and `temp:soak` is row `2`.

```r
# Extract the three p-values from a two-stratum aov() summary
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4),
                levels = c("W1", "W2", "W3", "H1", "H2", "H3"))
temp  <- factor(rep(c("Warm", "Hot"), each = 12), levels = c("Warm", "Hot"))
soak  <- factor(rep(c("Standard", "Salt"), times = 12), levels = c("Standard", "Salt"))
score <- c(79.5, 78.1, 75.9, 81.3, 70.7, 70.4, 70.4, 67.3,
           88.4, 85.1, 84.9, 87.4, 63.0, 63.9, 62.1, 62.5,
           67.0, 68.5, 69.8, 66.2, 76.4, 79.7, 77.0, 79.9)
dyehouse <- data.frame(batch = batch, temp = temp, soak = soak, score = score)
s_sp <- summary(aov(score ~ temp * soak + Error(batch), data = dyehouse))
p_temp <- s_sp[[1]][[1]][["Pr(>F)"]][1]
p_soak <- s_sp[[2]][[1]][["Pr(>F)"]][1]
p_int  <- s_sp[[2]][[1]][["Pr(>F)"]][2]
round(c(temp = p_temp, soak = p_soak, interaction = p_int), 4)
#>        temp        soak interaction
#>      0.2634      0.5532      0.5234
```

Those three values (`0.2634`, `0.5532`, `0.5234`) match the rounded `Pr(>F)` columns we read straight from `summary(fit_sp)` (`0.263`, `0.553`, `0.523`). The extra `[[1]]` inside each stratum simply unwraps the single ANOVA table stored inside that slot.

=== step === concept
## Verify the Fix Over 500 Null Runs

Now run both models side by side on the exact same 500 simulated null dye-house datasets (`temp = 0`, `soak = 0`, `batch_sd = 6`, `swatch_sd = 2`).

```r
# Compare naive vs split-plot false-positive rates on identical null data
set.seed(2026)
batch <- factor(rep(c("W1", "W2", "W3", "H1", "H2", "H3"), each = 4))
temp  <- factor(rep(c("Warm", "Hot"), each = 12))
soak  <- factor(rep(c("Standard", "Salt"), times = 12))
cols <- c("temp", "soak", "interaction")
p_naive <- matrix(NA, 500, 3, dimnames = list(NULL, cols))
p_sp    <- matrix(NA, 500, 3, dimnames = list(NULL, cols))
for (i in 1:500) {
  sim_score <- 72 + rep(rnorm(6, 0, 6), each = 4) + rnorm(24, 0, 2)
  p_naive[i, ] <- summary(aov(sim_score ~ temp * soak))[[1]][["Pr(>F)"]][1:3]
  s_b <- summary(aov(sim_score ~ temp * soak + Error(batch)))
  p_sp[i, ] <- c(s_b[[1]][[1]][["Pr(>F)"]][1], s_b[[2]][[1]][["Pr(>F)"]][1:2])
}
round(rbind(naive = colMeans(p_naive < 0.05), split_plot = colMeans(p_sp < 0.05)), 3)
#>             temp  soak interaction
#> naive      0.368 0.000       0.000
#> split_plot 0.050 0.052       0.046
```

That single `+ Error(batch)` term fixed every single column at once:

- `temp` dropped from `0.368` (36.8%) right back to `0.050` (5.0%).
- `soak` climbed from `0.000` right back to `0.052` (5.2%).
- `interaction` climbed from `0.000` right back to `0.046` (4.6%).

Every test is calibrated back to the promised 5% false-positive rate.

=== step === quiz
## Quick Check: Order the Split-Plot Workflow

Arrange these four steps in the right order for designing and analyzing a split-plot study.

::reorder {"gate":true, "prompt":"Drag or click the steps into order from planning to analysis.", "ok":"Clean workflow. Identify the hard-to-change factor first, randomize at both levels, track batch as a factor, and analyze with Error(batch).", "no":"Start with physical planning (which factor is hard to change), then randomize batches and units, record batch as a factor, and fit the model last."}
- Identify which factor is hard to change (whole-plot) and which is easy to change (subplot).
- Randomize whole-plot levels across batches, then randomize subplot levels inside each batch.
- Record the batch ID for every row and make sure it is stored as a factor.
- Fit the interaction model with Error(batch) and read each test from its own error stratum.
::hint Physical randomization always happens before recording columns and running aov().
::hint Storing batch as a factor comes right before passing Error(batch) to aov().

=== step === concept
## Before You Heat the Vat: Practical Checks

Three quick habits prevent the split-plot trap before and after data reaches R:

- **Spot hidden batches early:** oven trays, hospital clinics, school classrooms, test rigs, and cloud server racks all share quirks across units inside the same group.
- **Invest in more batches for hard-to-change factors:** adding extra swatches inside 6 vats sharpens `soak` and `temp:soak`, but only running more vats adds residual df for `temp`.
- **Check your strata before trusting any p-value:** verify `batch` is a factor and confirm the whole-plot term appears inside `Error: batch`, never pooled inside `Error: Within`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Core Team, aov() Documentation (stats package)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html) - official syntax and multistratum `Error()` behavior in base R.
- [NIST/SEMATECH e-Handbook of Statistical Methods, Section 5.3.3.3: Full Factorial Designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri333.htm) - overview of balanced two-level factorial layouts and interactions.
- [Penn State STAT 503: Design of Experiments](https://online.stat.psu.edu/stat503/) - Lesson 14 walks through nested and split-plot designs and their error strata.
- [Gary W. Oehlert, A First Course in Design and Analysis of Experiments](https://www.stat.umn.edu/~gary/book/fcdae.html) - free Creative Commons textbook covering factorial structure, restricted randomization, and split-plot analysis.

=== step === complete
## Lesson Complete

You can now explain why a balanced 2 x 2 factorial design matches two separate one-factor-at-a-time tests in half the runs while catching interactions OFAT leaves blank.

You also saw how batch noise pushes naive `aov()` to cry wolf on a hard-to-change whole-plot factor (`36.8%` false positives instead of `5%`) while hiding within-batch effects, and you fixed every stratum cleanly with `aov(y ~ A * B + Error(batch))`.
