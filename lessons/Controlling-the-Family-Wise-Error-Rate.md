---
title: "ANOVA and Multiple Comparisons Lesson 6: Family-Wise Error Rate: Bonferroni and Holm"
description: "Quantify family-wise error rate inflation and control false positives under any dependence using Bonferroni and Holm adjusted p-values in base R."
catalog_blurb: "Control false alarms across multiple tests using Bonferroni and Holm."
post_type: "LESSON"
curriculum_id: "4.50.6"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "6"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "Asking-a-Specific-Question-of-Your-Groups.html"
course_next: "When-False-Discovery-Rate-Beats-Bonferroni.html"
target_minutes: "13"
---

=== step === cover
## Family-Wise Error Rate: Bonferroni and Holm

<img src="www/lesson-scenes/Controlling-the-Family-Wise-Error-Rate.webp" alt="A compact laboratory rack of water-sample vials where calm green vials sit in their slots while one amber vial pops upward with ripple rings" class="lesson-scene-img">

You run a municipal drinking-water lab evaluating a new filtration membrane against 20 regulated trace contaminants, from lead to arsenic.

For each contaminant, your team uses the standard 5% cutoff: on completely clean water, any single test has only a 1-in-20 chance of triggering a false alarm.

Yet when you run all 20 tests together on completely clean water, more than 6 out of 10 batches trigger at least one false alarm, threatening costly shutdowns and re-tests.

Why does checking 20 clean contaminants turn a 5% false-alarm rate into a 64% hazard, and how do we keep the whole batch safe without missing real leaks?

=== step === concept
## One Clean Batch, Two Checks

Start small before jumping to all 20 contaminants. Suppose a single clean batch faces tests that are **independent** (one contaminant triggering an alarm or staying quiet tells you nothing about another), each at a 5% per-test cutoff ($\alpha = 0.05$).

For 1 clean test, the chance it stays quiet (no alarm) is `0.95`. For 2 independent clean tests, *both* must stay quiet to avoid a false alarm, which happens `0.95 * 0.95 = 0.9025` of the time. That leaves `1 - 0.9025 = 0.0975` (nearly 10%) chance of at least one false alarm.

| Tests (`m`) | Chance all stay quiet (`0.95^m`) | At least one false alarm |
|---:|---:|---:|
| 1 | 0.950 | 5.0% |
| 2 | 0.903 | 9.8% |
| 3 | 0.857 | 14.3% |
| 4 | 0.815 | 18.5% |

Every extra clean check chips away at the chance that the entire batch comes back quiet. That batch-wide chance of making at least one false positive across a set (family) of `m` true-null tests is called the **Family-Wise Error Rate (FWER)**.

=== step === concept
## Watching the Risk Climb to 20

The pattern in the table extends directly to any number of independent clean tests `m` at per-test cutoff $\alpha$:

$$\text{FWER} = 1 - (1 - \alpha)^m$$

Here `m` is the number of tests in the family and $\alpha$ is the cutoff for each single test (0.05 in our lab). Plugging in `m = 20` gives `1 - 0.95^20 = 0.6415`, or 64.2%.

<img src="www/lesson-diagrams/Controlling-the-Family-Wise-Error-Rate/fwer-inflation.svg" alt="Line chart showing the family-wise error rate climbing from 5.0 percent at 1 test to 18.5 percent at 4 tests, 40.1 percent at 10 tests, and 64.2 percent at 20 tests, far above the dashed 5 percent target line" class="lesson-diagram">

Notice how fast the amber curve pulls away from the dashed 5% target line. By 10 contaminants, 4 out of 10 clean batches already raise a false alarm.

=== step === quiz
## Quick Check: Five Clean Checks

Suppose your lab checks `m = 5` independent clean contaminants, each at $\alpha = 0.05$. Without running R, predict what the expression below prints.

::predict {"correct":2, "gate":true, "code":"round(1 - (1 - 0.05)^5, 3)", "ok":"Right. Five tests give 0.95^5 = 0.774 chance all stay quiet (no alarm), leaving 0.226 (22.6%). It sits slightly below 5 times 0.05 = 0.25 because two false alarms can hit the same batch and only count once.", "no":"Remember the formula: multiply 0.95 by itself 5 times to get the chance all stay quiet, then subtract from 1. Two false alarms in the same batch only count as one bad batch."}
- 0.050
- 0.226
- 0.250
- 0.774
::hint Think about whether the risk for 5 tests can be exactly 5 times 0.05, or slightly smaller because false alarms can overlap in the same batch.
::hint Multiply 0.95 by itself 5 times (about 0.774), then subtract from 1.

=== step === concept
## Why Clean p-Values Are Uniform

To verify that formula by simulation in R, we first need to see what one completely clean batch of p-values looks like. When a contaminant is truly absent, a continuous hypothesis test produces p-values spread evenly between `0` and `1` (a **uniform** distribution), so any single clean test has a 5% chance of dropping below `0.05`.

In base R, `runif(m)` draws `m` random values uniformly between `0` and `1`, simulating one clean batch of `m` tests. Calling `set.seed(2026)` locks R's random number generator so you get the exact same draw every time.

Next, `p_one < 0.05` returns `TRUE` or `FALSE` for each contaminant, and `sum()` counts the false alarms by treating `TRUE` as `1` and `FALSE` as `0`.

```r
# Draw one clean batch of 20 independent uniform p-values
set.seed(2026)
m <- 20
p_one <- runif(m)
round(p_one[1:6], 3)
#> [1] 0.699 0.557 0.140 0.286 0.555 0.025
sum(p_one < 0.05)
#> [1] 4
```

Even in this single clean batch, the sixth value (`0.025`) already falls below `0.05`, and `4` of the `20` contaminants trigger false alarms.

=== step === concept
## Testing the Formula by Simulation

One batch fluctuates, so let us simulate 4,000 completely clean batches of 20 contaminants and compare the share of false-alarm batches against our `0.6415` formula:

- `logical(n_sims)` creates `n_sims` `FALSE` entries ready to overwrite.
- `seq_len(n_sims)` counts from `1` to `n_sims`.
- `any(p < alpha)` returns `TRUE` when at least one contaminant drops below `0.05`.
- `mean()` averages those same `1`s and `0`s (`TRUE` = `1`, `FALSE` = `0`), giving the share of batches with a false alarm.

```r
# Simulate 4,000 clean batches of 20 independent tests at alpha = 0.05
set.seed(2026)
alpha <- 0.05
m <- 20
n_sims <- 4000
false_alarm <- logical(n_sims)
for (i in seq_len(n_sims)) {
  p <- runif(m)
  false_alarm[i] <- any(p < alpha)
}
round(c(simulated = mean(false_alarm), formula = 1 - (1 - alpha)^m), 4)
#> simulated   formula 
#>    0.6358    0.6415
```

Out of 4,000 completely clean batches, `0.6358` (63.6%, or 2,543 batches) set off at least one false alarm, matching the theoretical `0.6415` (64.2%) closely.

=== step === tryit
## Your Turn: A 12-Contaminant Branch Check

A smaller branch line in your city tests `m = 12` independent clean contaminants at `alpha = 0.05`. Replace `____` to compute the exact FWER using the `alpha` and `m` variables already defined, then print `fwer_12`.

```r
# Calculate the exact FWER for 12 independent clean tests
alpha <- 0.05
m <- 12
fwer_12 <- ____
fwer_12
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(alpha|m|fwer_12)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:fwer_12[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\balpha\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*alpha[ \\t]*(?:<-|=)(?![=])|fwer_12[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*alpha[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:0?\\.05)\\s*[)]|(?:0?\\.05))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:12L?)\\s*[)]|(?:12L?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fwer_12[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:alpha|0?\\.05)\\s*[)]|(?:alpha|0?\\.05))\\s*[)]|(?:[(]\\s*(?:0?\\.95)\\s*[)]|(?:0?\\.95)))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:m|12L?)\\s*[)]|(?:m|12L?)))\\s*[)]|(?:(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:alpha|0?\\.05)\\s*[)]|(?:alpha|0?\\.05))\\s*[)]|(?:[(]\\s*(?:0?\\.95)\\s*[)]|(?:0?\\.95)))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:m|12L?)\\s*[)]|(?:m|12L?)))))\\s*[)]|(?:1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:alpha|0?\\.05)\\s*[)]|(?:alpha|0?\\.05))\\s*[)]|(?:[(]\\s*(?:0?\\.95)\\s*[)]|(?:0?\\.95)))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:m|12L?)\\s*[)]|(?:m|12L?)))\\s*[)]|(?:(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:alpha|0?\\.05)\\s*[)]|(?:alpha|0?\\.05))\\s*[)]|(?:[(]\\s*(?:0?\\.95)\\s*[)]|(?:0?\\.95)))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:m|12L?)\\s*[)]|(?:m|12L?))))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on. With 12 clean tests, the FWER reaches 0.4596 (46.0%): nearly half of all clean batches would trigger a false alarm.", "no":"Use the complement rule: find the chance that all m tests stay quiet (each staying quiet with chance 1 - alpha), then subtract that product from 1."}
::hint Start from the chance a single clean test stays quiet (no alarm): (1 - alpha).
::hint Raise that quiet chance to the power m with ^, then subtract from 1.
::solution
```r
# Calculate the exact FWER for 12 independent clean tests
alpha <- 0.05
m <- 12
fwer_12 <- 1 - (1 - alpha)^m
fwer_12
```

=== step === concept
## Splitting the Alarm Budget: Bonferroni

Now that we see the problem clearly, how do we push the whole-batch risk back down to 5%? Start with a tiny 4-contaminant pilot panel (`m = 4`, target batch limit $\alpha = 0.05$).

The simplest idea is to split the `0.05` alarm budget evenly across all 4 tests: each test gets a strict cutoff of `0.05 / 4 = 0.0125`.

| Contaminant | Raw p-value | Flagged at 0.05? | Flagged at 0.0125? |
|---|---:|---|---|
| Lead | 0.004 | Yes | Yes |
| Arsenic | 0.015 | Yes | No |
| Nitrate | 0.032 | Yes | No |
| Copper | 0.040 | Yes | No |

Testing each of `m` hypotheses against $\alpha / m$ is called the **Bonferroni correction**. It holds FWER at or below $\alpha$ because adding the individual limits gives `4 * 0.0125 = 0.05`. Whether tests are independent or correlated, overlapping false alarms only shrink the combined probability, never enlarge it.

=== step === concept
## Adjusted p-values With pmin() and p.adjust()

Changing the cutoff from `0.05` to `0.0125` works, yet lab reports usually prefer keeping `0.05` as the familiar threshold. Notice that checking $p < \alpha / m$ gives the exact same decision as checking $m \times p < \alpha$.

Because a p-value cannot exceed `1`, we cap any multiplied value above `1` using `pmin(1, m * raw_p)`. Unlike `min()`, which collapses a vector to one single smallest number, `pmin()` compares values position by position. Base R wraps this exact step into `p.adjust(raw_p, method = "bonferroni")`.

```r
# Compare manual Bonferroni adjusted p-values with p.adjust()
contaminants <- c("Nitrate", "Lead", "Copper", "Arsenic")
raw_p <- c(0.032, 0.004, 0.040, 0.015)
m <- length(raw_p)
bonf_hand <- pmin(1, m * raw_p)
bonf_r <- p.adjust(raw_p, method = "bonferroni")
data.frame(contaminant = contaminants, raw_p, bonf_hand, bonf_r)
#>   contaminant raw_p bonf_hand bonf_r
#> 1     Nitrate 0.032     0.128  0.128
#> 2        Lead 0.004     0.016  0.016
#> 3      Copper 0.040     0.160  0.160
#> 4     Arsenic 0.015     0.060  0.060
pmin(1, m * 0.300)
#> [1] 1
```

Every `bonf_hand` value matches `bonf_r` exactly: only **Lead** (`0.016`) stays below `0.05`. The final line confirms that a large raw p-value (`0.300`, where `4 * 0.300 = 1.2`) is capped cleanly at `1`.

=== step === quiz
## Quick Check: Bonferroni Cutoff at 20

Slide the marker to the Bonferroni per-test cutoff ($\alpha / m$) for our full panel of `m = 20` contaminants at a family-wise target of $\alpha = 0.05$.

::slider-guess {"gate":true, "min":0, "max":0.05, "step":0.0005, "start":0.025, "answer":0.0025, "tol":0.001, "label":"Bonferroni per-test cutoff (alpha / 20)", "unit":"", "ok":"Exactly right. Dividing 0.05 by 20 gives 0.0025, twenty times stricter than a single test cutoff.", "no":"Divide the batch-wide budget (0.05) evenly among all 20 tests."}
::hint Start with 0.05 and divide by 10 first (0.005).
::hint Now divide 0.005 in half to split across 20 tests.

=== step === concept
## The Hidden Price of Bonferroni

Bonferroni keeps false alarms rare, yet look again at our 4-contaminant pilot panel (`m = 4`, target `0.05`):

| Contaminant | Raw p-value | Bonferroni (`4 * p`) | Decision at 0.05 |
|---|---:|---:|---|
| Lead | 0.004 | 0.016 | Flagged |
| Arsenic | 0.015 | 0.060 | Not flagged (missed if real) |
| Nitrate | 0.032 | 0.128 | Not flagged |
| Copper | 0.040 | 0.160 | Not flagged |

Imagine Lead truly *is* leaking through the membrane. A real leak cannot be a false alarm! That leaves at most **3** clean contaminants that could ever cause a false alarm, yet Bonferroni keeps multiplying every p-value by 4 (equivalent to dividing `0.05` by 4), pushing Arsenic to `0.060` and hiding a real secondary leak.

=== step === concept
## Holm's Step-Down Staircase

To stop wasting that leftover budget, check the smallest p-value first and lower the divisor by 1 each time a test clears its hurdle. This is **Holm's step-down procedure** (also called Holm-Bonferroni):

1. Sort the `m` raw p-values smallest to largest.
2. Check the smallest against $\alpha / m$; if it misses the hurdle (not flagged), stop and leave all unflagged.
3. After each test clears the hurdle (flagged), lower the divisor by 1 ($\alpha / (m - 1)$, down to $\alpha / 1$), stopping at the first miss.

<img src="www/lesson-diagrams/Controlling-the-Family-Wise-Error-Rate/bonf-vs-holm-thresholds.svg" alt="Step chart comparing the flat Bonferroni cutoff of 0.0125 against Holm's rising thresholds of 0.0125, 0.0167, 0.0250, and 0.0500 across Lead (0.004), Arsenic (0.015), Nitrate (0.032), and Copper (0.040), highlighting Arsenic rescued by Holm and Holm stopping at Nitrate" class="lesson-diagram">

Lead (`0.004`) clears the rank 1 hurdle (`0.0125`, flagged), unlocking the rank 2 hurdle (`0.05 / 3 = 0.0167`). Arsenic (`0.015`) sits above Bonferroni's flat line yet below Holm's second hurdle, so **Holm rescues Arsenic** (flagged).

Nitrate (`0.032`) misses the rank 3 hurdle (`0.05 / 2 = 0.0250`, not flagged), halting the procedure. Copper (`0.040`) is therefore *not* flagged even though `0.040` lies below `0.0500`, because a larger (less convincing) p-value should not be flagged once a stronger one missed its hurdle.

=== step === quiz
## Quick Check: Order Holm's Steps

::reorder {"gate":true, "prompt":"Put Holm's step-down procedure in the order you carry it out on m p-values.", "ok":"Clean sequence. Sorting first lets you spend the strictest hurdle on the strongest signal, relax the divisor after each test clears its hurdle (flagged), and stop the instant a test misses its hurdle (not flagged).", "no":"Think about what must happen before you know which p-value faces alpha / m, and remember that Holm stops at the very first miss."}
- Sort the raw p-values from smallest to largest.
- Compare the smallest p-value against alpha divided by m.
- If a test clears its hurdle (flagged), reduce the divisor by 1 and test the next smallest p-value.
- Stop at the first miss (not flagged) and leave that test plus every larger p-value unflagged.
::hint You cannot know which test is smallest until you arrange the p-values in order.
::hint Stopping comes last, once a test misses its hurdle.

=== step === concept
## Why Adjusted p-values Need cummax()

Just like Bonferroni turns $\alpha / m$ into `m * p`, Holm turns its staircase into adjusted p-values by multiplying each *sorted* p-value by its shrinking factor `m, m - 1, ..., 1` (and capping at `1`).

Watch what happens to Copper on our 4-contaminant pilot panel when we skip one final safeguard:

| Rank | Contaminant | Raw p | Factor | Product (`min 1`) | Running max |
|---:|---|---:|---:|---:|---:|
| 1 | Lead | 0.004 | 4 | 0.016 | 0.016 |
| 2 | Arsenic | 0.015 | 3 | 0.045 | 0.045 |
| 3 | Nitrate | 0.032 | 2 | 0.064 | 0.064 |
| 4 | Copper | 0.040 | 1 | 0.040 | 0.064 |

Look at rank 4: Copper has a *larger* raw p-value (`0.040`) than Nitrate (`0.032`), yet `1 * 0.040 = 0.040` drops below `0.05`! Without protection, Copper would sneak past the stop-at-rank-3 rule.

Taking the **running maximum** from rank 1 downward guarantees that adjusted p-values never decrease as raw p-values increase (monotonicity). In R, `cummax()` pins Copper to Nitrate's `0.064`, matching the step-down rule perfectly.

=== step === concept
## Computing Holm by Hand and With p.adjust()

Let us write Holm from scratch in base R on our unsorted 4-contaminant panel and verify it against `p.adjust(raw_p, method = "holm")`.

Four base-R pieces do all the work:

- `order(raw_p)` returns the *positions* that sort `raw_p` smallest-to-largest (`ord = c(2, 4, 1, 3)` for Lead, Arsenic, Nitrate, Copper).
- `m:1` counts down `4, 3, 2, 1`.
- `cummax()` applies the running maximum.
- `numeric(m)` creates a numeric vector of `m` zeros so `holm_hand[ord] <- adj_sorted` puts each result back into its original slot: Lead's `0.016` into slot `2`, Arsenic's `0.045` into slot `4`, Nitrate's `0.064` into slot `1`, and Copper's `0.064` into slot `3`.

```r
# Compute Holm adjusted p-values by hand and compare with p.adjust()
contaminants <- c("Nitrate", "Lead", "Copper", "Arsenic")
raw_p <- c(0.032, 0.004, 0.040, 0.015)
m <- length(raw_p)
ord <- order(raw_p)
step_prod <- pmin(1, (m:1) * raw_p[ord])
adj_sorted <- cummax(step_prod)
holm_hand <- numeric(m)
holm_hand[ord] <- adj_sorted
holm_r <- p.adjust(raw_p, method = "holm")
data.frame(contaminant = contaminants, raw_p, holm_hand, holm_r)
#>   contaminant raw_p holm_hand holm_r
#> 1     Nitrate 0.032     0.064  0.064
#> 2        Lead 0.004     0.016  0.016
#> 3      Copper 0.040     0.064  0.064
#> 4     Arsenic 0.015     0.045  0.045
```

Every `holm_hand` entry matches `holm_r` to the last digit: **Lead** (`0.016`) and **Arsenic** (`0.045`) are both flagged below `0.05`, while **Nitrate** and **Copper** both sit at `0.064`.

=== step === tryit
## Your Turn: Compare Bonferroni and Holm

A second plant tests 5 contaminants (`panel_p`). Use `p.adjust()` with `"bonferroni"` and `"holm"` to fill in `bonf_p` and `holm_p`, then inspect which contaminants drop below `0.05` under each method.

```r
# Compare Bonferroni and Holm on a 5-contaminant panel
panel_names <- c("Benzene", "Fluoride", "Cadmium", "Mercury", "Chromium")
panel_p <- c(0.014, 0.004, 0.045, 0.028, 0.012)
bonf_p <- ____
holm_p <- ____
data.frame(name = panel_names, raw = panel_p, bonf = bonf_p, holm = holm_p)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(panel_p|bonf_p|holm_p)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:bonf_p[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpanel_p\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*panel_p[ \\t]*(?:<-|=)(?![=])|holm_p[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpanel_p\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*panel_p[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*panel_p[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:c[ \\t]*[(][ \\t]*0?\\.014\\s*,\\s*0?\\.004\\s*,\\s*0?\\.045\\s*,\\s*0?\\.028\\s*,\\s*0?\\.012[ \\t]*[)])\\s*[)]|(?:c[ \\t]*[(][ \\t]*0?\\.014\\s*,\\s*0?\\.004\\s*,\\s*0?\\.045\\s*,\\s*0?\\.028\\s*,\\s*0?\\.012[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bonf_p[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|p[ \\t]*=[ \\t]*panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"']\\s*,\\s*p[ \\t]*=[ \\t]*panel_p(?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|p[ \\t]*=[ \\t]*panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|(?:method[ \\t]*=[ \\t]*)?[\"']bonferroni[\"']\\s*,\\s*p[ \\t]*=[ \\t]*panel_p(?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*holm_p[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|p[ \\t]*=[ \\t]*panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"']\\s*,\\s*p[ \\t]*=[ \\t]*panel_p(?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|p[ \\t]*=[ \\t]*panel_p\\s*,\\s*(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"'](?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?|(?:method[ \\t]*=[ \\t]*)?[\"']holm[\"']\\s*,\\s*p[ \\t]*=[ \\t]*panel_p(?:,\\s*n[ \\t]*=[ \\t]*(?:length[ \\t]*[(][ \\t]*panel_p[ \\t]*[)]|5(?:L)?))?)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. Bonferroni catches only Fluoride (0.020), while Holm rescues both Chromium (0.048) and Benzene (0.048). Notice cummax() also held Benzene at 0.048 and Cadmium at 0.056.","no":"Call p.adjust() on panel_p twice: once with method = \"bonferroni\" for bonf_p and once with method = \"holm\" for holm_p."}
::hint Pass panel_p as the first argument to p.adjust() and name the adjustment with method = "...".
::hint Use "bonferroni" for bonf_p and "holm" for holm_p.
::solution
```r
# Compare Bonferroni and Holm on a 5-contaminant panel
panel_names <- c("Benzene", "Fluoride", "Cadmium", "Mercury", "Chromium")
panel_p <- c(0.014, 0.004, 0.045, 0.028, 0.012)
bonf_p <- p.adjust(panel_p, method = "bonferroni")
holm_p <- p.adjust(panel_p, method = "holm")
data.frame(name = panel_names, raw = panel_p, bonf = bonf_p, holm = holm_p)
```

=== step === widget
## Explore FWER Inflation Live

Step back from single panels and watch our formula and both corrections side by side across 4,000 simulated clean batches. (The slider labels the test count `k`, the same quantity we call `m`.)

Drag the slider from `1` to `20` with **No correction** selected to watch the red line hug the dashed formula up to roughly 64%. Then switch to **Bonferroni** and **Holm** at `k = 20` and watch both curves collapse back right near the `alpha = 0.05` line.

::widget multiplicity-sim {"kMax": 20, "kStart": 1, "alpha": 0.05, "nStudies": 4000, "corrections": ["none", "bonferroni", "holm"], "seed": 29, "study": 1}

Notice why **Bonferroni** and **Holm** draw the *exact same* curve here: when every contaminant is clean, both methods flag a batch only if the smallest p-value clears $\alpha / m$.

=== step === concept
## Why Holm Strictly Dominates Bonferroni

If both methods tie when *all* contaminants are clean, why should you almost always pick Holm? Compare their multipliers rank by rank for `m = 4`:

| Rank | Bonferroni factor | Holm factor | Who is stricter? |
|---:|---:|---:|---|
| 1 (smallest p) | 4 | 4 | Tie |
| 2 | 4 | 3 | Bonferroni |
| 3 | 4 | 2 | Bonferroni |
| 4 (largest p) | 4 | 1 | Bonferroni |

At rank 1, both match. At every later rank, Holm multiplies by a strictly smaller number, and because Bonferroni's `m * raw_p` never decreases as raw `p` rises, `cummax()` can never push a Holm adjusted p-value above Bonferroni's value at that rank.

That means Holm **strictly dominates** Bonferroni: every Holm adjusted p-value is **always less than or equal to** Bonferroni's, catching every contaminant Bonferroni catches plus real secondary leaks like Arsenic that Bonferroni misses.

=== step === concept
## Why Holm Still Controls FWER at alpha

If Holm relaxes later divisors, why does FWER stay at or below alpha? Suppose Lead is a real leak and the other `3` contaminants (Arsenic, Nitrate, Copper) are truly clean.

<img src="www/lesson-diagrams/Controlling-the-Family-Wise-Error-Rate/holm-first-clean-gate.webp" alt="A four-vial laboratory track where one amber vial with ripple rings stands past a lowered barrier gate holding back three emerald green vials inside one tray" data-caption="Once the real amber leak clears, the first clean green vial meets the gate with all three clean vials still behind it." class="lesson-intuition-img">

Think of the *first* clean contaminant Holm ever reaches in the sorted list: at least `3` tests remain (the `3` clean ones), so its divisor is **at least 3** (never smaller).

If that first clean contaminant misses its cutoff, Holm stops immediately with zero false alarms, so the later `alpha / 2` and `alpha / 1` steps can never create a first false alarm.

For any false alarm to happen, at least one of the `3` clean tests must fall below `alpha / 3` or stricter, capping total risk at `3 * (alpha / 3) = alpha` even under correlation.

=== step === quiz
## Quick Check: Why Holm Stays Safe

::fill-blank {"gate":true, "prompt":"With 4 tests and 3 truly clean contaminants, the first clean test Holm reaches faces a divisor of at least ___ (not 4). Because Holm multiplies later ranks by smaller factors, its adjusted p-values are always ___ than or equal to Bonferroni's, catching ___ real effects while keeping FWER at or below alpha.", "blanks":["3","smaller","at least as many"], "bank":["3","4","smaller","larger","at least as many","fewer"], "ok":"Exactly right. Holm only ever relaxes past Bonferroni after clearing earlier hurdles, so it preserves the exact same FWER ceiling while never losing a detection that Bonferroni would make.", "no":"Count how many clean tests remain at minimum when the first clean test appears, and remember that smaller multipliers yield smaller adjusted p-values."}
::hint When the first clean test shows up, all 3 clean tests are still in line (including that one).
::hint Multiplying a p-value by 3 instead of 4 produces a smaller adjusted p-value, which makes it easier to flag (detect) a real secondary effect.

=== step === concept
## Simulating Correlated Water Tests

Earlier, our independent simulation produced a `0.6358` raw false-alarm rate at `m = 20` (matching the `0.6415` formula). In real water, though, several contaminants often rise and fall together (for instance, from the same aging pipe).

Three pieces let us draw one clean batch with strong correlation `r = 0.8`:

- `rnorm()` draws standard normal noise (mean `0`, variance `1`).
- Scaling a `shared` shock by `sqrt(0.8)` and private noise by `sqrt(0.2)` keeps total variance at `1`, because `sqrt(0.8)^2 + sqrt(0.2)^2 = 0.8 + 0.2 = 1`.
- `2 * pnorm(-abs(z))` grabs one extreme tail of the normal curve and doubles it for both sides, giving a two-sided p-value.

```r
# Draw one clean batch of 20 correlated tests (r = 0.8)
set.seed(2026)
m <- 20
shared <- rnorm(1)
z <- sqrt(0.8) * shared + sqrt(0.2) * rnorm(m)
p <- 2 * pnorm(-abs(z))
round(c(shared = shared, min_p = min(p), max_p = max(p), alarms = sum(p < 0.05)), 3)
#> shared  min_p  max_p alarms 
#>  0.521  0.286  0.992  0.000
```

Here the shared shock sat gently at `0.521`, so none of the `20` contaminants crossed `0.05`. When a rare extreme shock hits instead, many contaminants cross `0.05` together in the same batch.

=== step === concept
## Bonferroni and Holm Under High Correlation

Repeat that `r = 0.8` draw across 4,000 clean batches to compare the raw, Bonferroni, and Holm false-alarm rates:

<img src="www/lesson-diagrams/Controlling-the-Family-Wise-Error-Rate/correlated-overlapping-alarms.webp" alt="Two rows of three small vial trays: the top row puts one rippled amber vial in every tray, while the bottom row groups all three amber vials in the last tray under one shared ripple arc" data-caption="Independent alarms (top) flag every batch, while correlated alarms (bottom) overlap inside one batch and leave most batches quiet." class="lesson-intuition-img">

```r
# Simulate 4,000 clean batches with correlated tests (r = 0.8, m = 20)
set.seed(2026)
alpha <- 0.05
m <- 20
n_sims <- 4000
corr_raw <- corr_bonf <- corr_holm <- logical(n_sims)
for (i in seq_len(n_sims)) {
  shared <- rnorm(1)
  z <- sqrt(0.8) * shared + sqrt(0.2) * rnorm(m)
  p <- 2 * pnorm(-abs(z))
  corr_raw[i] <- any(p < alpha)
  corr_bonf[i] <- any(p.adjust(p, method = "bonferroni") < alpha)
  corr_holm[i] <- any(p.adjust(p, method = "holm") < alpha)
}
round(c(raw = mean(corr_raw), bonf = mean(corr_bonf), holm = mean(corr_holm)), 4)
#>    raw   bonf   holm 
#> 0.2270 0.0163 0.0163
```

Because the 20 tests move together, false alarms overlap heavily: the uncorrected rate drops from `0.6358` down to `0.2270`, and both Bonferroni and Holm drop to `0.0163`, safely below `0.05`. Neither method needs an independence assumption to guarantee $\text{FWER} \le \alpha$.

=== step === quiz
## Quick Check: Comparing Bonferroni and Holm

Which statements are **true** about Bonferroni and Holm? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both guarantees hold under arbitrary dependence, and when all hypotheses are truly clean, both start at the exact same alpha / m check.", "no":"Remember Holm's multipliers never exceed Bonferroni's, and both safety proofs rely on adding overlapping chances rather than assuming independence."}
- Holm keeps FWER at or below alpha even when tests are strongly correlated.
- Bonferroni can flag a contaminant that Holm fails to flag at the same alpha.
- When all m hypotheses are truly clean, Bonferroni and Holm have the exact same chance of at least one false alarm.
- Holm requires all m tests to be statistically independent.
::hint Check whether Holm's rank-1 step matches Bonferroni, and whether Holm's multipliers at ranks 2..m are smaller or larger than m.
::hint Recall the r = 0.8 simulation: both Bonferroni and Holm stayed at 0.0163, well under 0.05.

=== step === concept
## When to Demand FWER Control

Knowing *how* to cap FWER is half the job; the other half is knowing *when* such a strict guarantee matches your real decision.

| Situation | Recommended rule | Why |
|---|---|---|
| Confirmatory water-safety certification (20 contaminants) | **FWER (Holm)** | One false shutdown carries heavy regulatory and cost penalties; Holm keeps that risk at or below alpha while missing fewer real leaks than Bonferroni. |
| Pre-registered confirmatory clinical endpoints | **FWER (Holm)** | Regulators reject claims built on even a single false positive. |
| Small panel of 3 to 6 follow-up comparisons | **FWER (Holm)** | Power loss is mild while batch-wide protection stays strict. |
| Exploratory screen of hundreds or thousands of candidates | **Often too strict** | Guarding against *any* false lead makes it very hard to spot real signals worth chasing. |

For any confirmatory family where a single false alarm is unacceptable, **default to Holm over Bonferroni** and leave Bonferroni for quick mental back-of-the-envelope cutoffs like `0.05 / 20 = 0.0025`. When you instead run large exploratory screens where missing true leads hurts more than following up an occasional false lead, a softer error-rate approach fits better.

=== step === quiz
## Quick Check: Match Concept to Role

::match {"gate":true, "prompt":"Match each concept or R tool to the exact job it performs.", "pairs":[["FWER","Chance of at least one false alarm in the batch"],["Bonferroni cutoff","Flat threshold alpha divided by m for every test"],["Holm step-down","Shrinking divisors from m down to 1 after sorting"],["cummax()","Stops adjusted p-values from dropping as raw p grows"]], "ok":"All four matched cleanly. Those four pieces cover both the risk you are controlling and the exact mechanics of both fixes.", "no":"Pair the overall error rate with the batch-wide probability, the flat division with Bonferroni, the shrinking divisors with Holm, and the monotonicity guard with cummax()."}
::hint Look for which term names the problem itself rather than a fix.
::hint Remember why Copper needed a running maximum at rank 4.

=== step === concept
## Putting It Together: Quick Workflow

Here is the side-by-side comparison you can carry straight into your own analyses at a target $\alpha = 0.05$:

| Method | Per-test rule | Base R call | Needs independence? | Power / risk trade-off |
|---|---|---|---|---|
| Uncorrected | Compare raw `p` to $\alpha$ | none | N/A | Highest false-alarm risk (64.2% at `m = 20` under independence) |
| Bonferroni | Compare `p` to $\alpha / m$ | `p.adjust(p, method = "bonferroni")` | No | Lowest power (most conservative) |
| Holm | Step down $\alpha / m, \dots, \alpha / 1$ | `p.adjust(p, method = "holm")` | No | Strictly more powerful than Bonferroni |

In practice, reach for `p.adjust(raw_p, method = "holm")` whenever you must protect a confirmatory family against even one false alarm, regardless of how your tests correlate.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Holm, S. (1979). A simple sequentially rejective multiple test procedure. *Scandinavian Journal of Statistics*, 6(2), 65-70. [https://www.jstor.org/stable/4615733](https://www.jstor.org/stable/4615733)
- R Core Team. `p.adjust`: Adjust P-values for Multiple Comparisons (`stats` package documentation). [https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html)
- NIST/SEMATECH e-Handbook of Statistical Methods: Multiple Comparisons (Section 7.4.7). [https://www.itl.nist.gov/div898/handbook/prc/section4/prc47.htm](https://www.itl.nist.gov/div898/handbook/prc/section4/prc47.htm)
- Wikipedia: Holm-Bonferroni method. [https://en.wikipedia.org/wiki/Holm%E2%80%93Bonferroni_method](https://en.wikipedia.org/wiki/Holm%E2%80%93Bonferroni_method)

=== step === complete
## Lesson Complete

You can now quantify how quickly the Family-Wise Error Rate inflates (`1 - (1 - alpha)^m`) both analytically and by base-R simulation, and compute Bonferroni and Holm adjusted p-values both by hand (`pmin()`, `order()`, `cummax()`) and with `p.adjust()`.

Because Holm strictly dominates Bonferroni while guaranteeing the exact same FWER ceiling under any correlation structure, `p.adjust(raw_p, method = "holm")` is your default tool whenever even a single confirmatory false positive is costly.

When you move to large exploratory screens where missing real leads hurts more than chasing an occasional false alarm, the next lesson introduces False Discovery Rate.
