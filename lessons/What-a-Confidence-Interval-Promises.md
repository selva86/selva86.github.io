---
title: "Confidence Intervals and P-Values Lesson 1: Interpreting Confidence Intervals"
description: "Learn what 95% confidence actually promises about repeated-sampling coverage, why one finished interval either hits or misses, and how sample size controls width."
catalog_blurb: "Explain what 95% confidence promises and measure coverage in R"
post_type: LESSON
curriculum_id: "4.30.1"
webr: true
mathjax: true
lesson_access: "free"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "1"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: ""
course_next: "What-a-P-Value-Is-and-Is-Not.html"
target_minutes: "15"
---

=== step === cover
## Interpreting Confidence Intervals

<img src="www/lesson-scenes/What-a-Confidence-Interval-Promises.webp" alt="A glass honey jar filled with kraft-tan honey and capped with an emerald lid beside a vertical dashed emerald target line crossed by four emerald caliper brackets and missed by one amber bracket shifted to the right" class="lesson-scene-img">

Your family's small honey farm fills 250-gram jars of wildflower honey. Because warm honey flows faster than cool honey, every jar lands slightly above or below the mark.

You pull 20 jars off the line, weigh them, and compute a **95% confidence interval** for the machine's true average fill: **247.4 g to 250.3 g**. Your partner smiles and says, "Great, there is a 95% chance the true average sits between 247.4 and 250.3 grams."

Is that really what the 95% promises about this single range?

=== step === concept
## A Fixed Target and One Frozen Range

Imagine you already know the filling machine's true long-run average is fixed at **250.0 g**. That number does not drift or roll dice while you look at your jar weights.

You weigh two separate batches of 20 jars. Batch A produces **247.4 to 250.3 g**, while Batch B produces **251.1 to 253.8 g**.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/hit-or-miss.svg" alt="Two computed 95 percent confidence intervals compared against a fixed true mean of 250.0 grams. Batch A spans 247.4 to 250.3 grams and hits 250.0. Batch B spans 251.1 to 253.8 grams and misses 250.0." class="lesson-diagram">

Once an interval is computed, its two endpoints are frozen too. Batch A contains 250.0 g (a **hit**, probability 1), and Batch B does not (a **miss**, probability 0). Neither range holds a 95% probability once computed.

=== step === quiz
## Check: One Computed Interval

Suppose the machine's true average fill is fixed at **250.0 g**. Batch B's 95% confidence interval came out to **251.1 g to 253.8 g**.

What is the probability that this specific interval contains 250.0 g?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Both 250.0 and the endpoints 251.1 to 253.8 are fixed numbers, so this interval has already missed.", "no":"Look at the two frozen numbers: 251.1 and 253.8. Once computed, an interval either contains 250.0 (probability 1) or misses it (probability 0)."}
- 0.95 (95%)
- 0 (it already missed)
- 0.05 (5%)
- 0.50 (half the time)
::hint Check whether 250.0 sits between 251.1 and 253.8.
::hint Probability describes random outcomes before they happen; here the endpoints are already locked in.

=== step === concept
## Middle 95%, 2.5% in Each Tail

Before we see what 95% promises across repeated batches, let us look inside the recipe that built Batch A (`247.4 to 250.3 g`).

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/bell-curve-tails.webp" alt="A symmetric bell curve with a broad emerald green middle region, two slim amber outer tails, and dashed charcoal center and cutoff lines." data-caption="The emerald center holds the middle 95% of batch-mean errors, leaving 2.5% in each amber outer tail past the cutoff." class="lesson-intuition-img">

Across thousands of fresh batches, how far each *batch average* lands from `250.0 g` (measured in standard errors, such as `+1.5 SE` above or `-0.8 SE` below) follows a symmetric bell-shaped curve.

Keeping the middle **95%** of those batch-mean errors leaves **2.5%** in the lower tail and **2.5%** in the upper tail. For 95%, each 2.5% tail begins near `2 SE` from zero error (`0 SE` away from `250.0 g`).

That distance from zero in standard errors is the **cutoff** (`2` is a round placeholder before we ask R for the exact value).

=== step === concept
## Why Stepping Out Captures 95%

Apply `2` as that round placeholder to Batch A (`mean = 248.84 g`, `SE = 0.68 g`, from raw weights we inspect in R shortly). Stepping down and up by `2 * 0.68 = 1.36 g` gives `247.48 g` to `250.20 g`, just shy of the exact `247.4 to 250.3 g`.

See what happens across three batches when every sample steps down and up by `2 SE`:

| Batch mean offset from `250.0 g` | Stepping down and up by `2 SE` | Captures `250.0 g`? |
|---|---|---|
| `+1.5 SE` above `250.0 g` | Reaches `0.5 SE` below `250.0 g` | **Hit** |
| `-1.5 SE` below `250.0 g` | Reaches `0.5 SE` above `250.0 g` | **Hit** |
| `+2.5 SE` above `250.0 g` | Stops `0.5 SE` above `250.0 g` | **Miss** |

In general, a two-sided interval runs from `batch mean - cutoff * SE` to `batch mean + cutoff * SE`. Because 95% of batch means land within the cutoff of the true mean, stepping out by `cutoff * SE` captures the true mean 95% of the time.

=== step === concept
## Why R Asks for 0.975, Not 0.95

To ask R for that exact cutoff instead of eyeballing `2 SE`, keep one quirk in mind: R's cutoff function counts probability starting from the far left edge of the curve, not from the middle outward.

| Region of the curve | Share of batches |
|---|---:|
| Lower outer tail | `2.5%` |
| Middle capture zone | `95.0%` |
| **Everything below the upper cutoff** | **97.5%** (`0.975`) |

Because the lower tail holds `2.5%` and the middle holds `95%`, the upper edge sits at `2.5% + 95% = 97.5%` (`0.975`), called the cumulative probability from the left tail.

=== step === quiz
## Check: Left-Tail Share for a 90% Interval

Suppose you wanted a **90%** confidence interval instead of 95% (keeping 90% in the middle, leaving **5%** in each outer tail). What cumulative left-tail share do you pass to R for the upper cutoff?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Spot on. Counting from the far left edge adds the 5% lower tail plus the 90% middle, giving 95% (0.95).", "no":"Add the lower tail share (5%) and the middle share (90%) together from the left edge."}
- 0.90
- 0.95
- 0.975
::hint A 90% middle leaves 10% total outside, split into 5% in the lower tail and 5% in the upper tail.
::hint Start at the far left edge: 5% lower tail + 90% middle = ?

=== step === concept
## Why Sample Spread Can Make Margins Too Narrow

::prose-only fixed normal 1.96 benchmark, 4-jar tight-cluster example, and margin definition

Returning to our 95% interval (which uses the `0.975` left-tail share), which bell curve do we read that cutoff from?

If we knew the machine's true jar-to-jar spread, we could read that `0.975` cutoff off a fixed normal bell curve, where it equals **1.96 standard errors** (the exact version of our round `2 SE` placeholder).

In practice we estimate spread from our sample instead.

On a small batch, four jars might randomly cluster tightly (say `249.8`, `250.0`, `250.1`, and `250.2 g`, a sample SD of just `0.17 g`), far smaller than a typical `~3.5 g` jar-to-jar machine spread, making the **margin** (the reach on each side of the mean) too narrow.

=== step === concept
## Why Wide Samples Do Not Cancel Narrow Ones

You might wonder whether batches that *overestimate* spread cancel out those narrow misses.

Call the standard error built from the machine's true spread **true SE**. Using the true spread, multiplying by `1.96` reaches `1.96` true SE on each side of the mean. Because `SE` scales directly with spread, halving your sample spread cuts that reach in half (and doubling it doubles that reach).

Compare how that changes hits against batch means measured in true SE from `250.0 g`:

| Sample spread vs true spread | Reach using `1.96` | Effect on coverage |
|---|---|---|
| Half of true spread | `1.96 * 0.5 = 0.98` true SE | Misses common batches around `1.1` true SE from `250.0 g` (which `1.96` would have caught) |
| Double true spread | `1.96 * 2 = 3.92` true SE | Only rescues rarer thin-tail batches past `1.96` true SE (such as `2.2` true SE) |

On a bell curve, far more batches land near `1.1` true SE than out in the thin tails past `1.96` true SE, so extra misses outnumber rescued ones.

=== step === quiz
## Check: Why Extra Misses Win Out

When a small sample estimates spread imperfectly and still uses the fixed normal cutoff `1.96`, why does long-run coverage dip below 95%?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. More batch means land in the busy middle near 1.1 true SE than out in the thin tails past 1.96 true SE, so narrow intervals lose more captures than overly wide intervals rescue.", "no":"Compare where most batch means actually fall on a bell curve: near 1.1 true SE (common) versus past 1.96 true SE (rare thin tails)."}
- Overly wide intervals miss the true mean on purpose
- Sample spread is always smaller than true spread on every batch
- Narrow intervals lose common batches near 1.1 true SE faster than wide intervals rescue rare tail batches past 1.96 true SE
::hint Compare the two rows of the table you just read: which region of a bell curve holds more batches, near 1.1 true SE or past 1.96 true SE?

=== step === concept
## Why We Use the Wider t-Curve

::prose-only concise bridge introducing the wider t-curve cutoff 2.093 for 20 jars before degrees of freedom and qt()

Because using `1.96` with an estimated spread creates more extra misses than rescues, we need a slightly wider cutoff to bring long-run coverage back up to 95%.

We get that cushion from the bell-shaped **t-curve**: for a batch of `20` jars, the cutoff widens from `1.96` to **2.093** (which we look up with `qt()` next and run in code shortly).

=== step === concept
## Degrees of Freedom and qt()

How does the `t`-curve know how much extra cushion to add?

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/degrees-of-freedom-jars.webp" alt="Three honey jars on a line: two emerald-lidded jars with up-down arrows above them, and one amber-lidded jar beneath a closed charcoal padlock." data-caption="Once the three-jar average is fixed, the two emerald jars vary freely while the amber jar is locked in place." class="lesson-intuition-img">

Suppose 3 honey jars average **250 g**, and the first two weigh **248 g** and **251 g**. The third jar is locked at **251 g** so the average hits 250 g, leaving only `3 - 1 = 2` values free to vary.

That count of values free to vary is **degrees of freedom** (`df = n - 1`, where `n` is the batch size): fewer degrees of freedom mean a less certain spread estimate and a larger `t`-curve cushion.

In R, `qt(0.975, df = n - 1)` is the `t`-curve cutoff function: for Batch A's `n = 20` jars (`df = 19`), `qt(0.975, df = 19)` returns **2.093** standard errors.

=== step === quiz
## Check: Degrees of Freedom for One Batch

Suppose you weigh a fresh batch of **12 honey jars** and compute their sample average. What degrees of freedom (`df`) do you pass to `qt(0.975, df = ...)`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. With 12 jars and the batch mean already computed, n - 1 = 11 values are free to vary.", "no":"Subtract 1 from the batch size n because fixing the batch average locks in the last jar weight."}
- 11
- 12
- 10
::hint Remember the rule df = n - 1 from the 3-jar example.
::hint Plug n = 12 into n - 1.

=== step === concept
## How One 95% Interval Gets Built

Now apply that recipe to Batch A's `n = 20` honey-jar weights in R. We compute the sample average (`x_bar`), the **standard error** (`se = sd(jars) / sqrt(n)`), and the **margin of error** (`margin = t_crit * se`).

```r
# Build a 95% confidence interval for 20 honey-jar weights
jars <- c(244.8, 255.5, 246.7, 246.8, 243.0, 249.0, 248.9, 247.8, 249.6, 251.5,
          247.3, 245.5, 247.3, 250.0, 249.5, 247.5, 254.2, 251.2, 251.8, 249.0)
n <- length(jars)
x_bar <- mean(jars)
se <- sd(jars) / sqrt(n)
t_crit <- qt(0.975, df = n - 1)
margin <- t_crit * se
round(c(mean = x_bar, se = se, t_crit = t_crit, low = x_bar - margin, high = x_bar + margin), 2)
#>   mean     se t_crit    low   high 
#> 248.84   0.68   2.09 247.43 250.26
```

Reading those numbers for Batch A:

- `mean = 248.84`: the average weight of our 20 jars is **248.84 g**.
- `se = 0.68`: the estimated bounce of 20-jar averages from batch to batch is **0.68 g**.
- `t_crit = 2.09` (`2.093` before rounding to two decimals): multiplying `2.093 * 0.68` gives a margin of error of **1.42 g** on each side of the mean.
- `low = 247.43` and `high = 250.26`: subtracting and adding **1.42 g** (using unrounded values) gives the 95% interval endpoints, which round to **247.4 to 250.3 g**.

=== step === concept
## The Formula and the 1.96 Benchmark

::prose-only connecting the R recipe to the compact formula and the large-sample 1.96 benchmark

Written as a formula, the two endpoints are \(\bar{x} \pm t_{0.975,\,n-1} \cdot s / \sqrt{n}\), where \(\bar{x}\) is the sample mean, \(s\) is the sample standard deviation `sd(jars)`, and \(t_{0.975,\,n-1}\) is formula notation for `qt(0.975, df = n - 1)`.

For very large samples (large `df`), that **t cutoff** approaches **1.96** (1.96 standard errors from the center on the fixed normal bell curve, leaving 2.5% in each tail).

With only 20 jars (`df = 19`), the cutoff sits slightly higher (`2.093`) to add a small cushion for estimating spread from a small batch.

=== step === quiz
## Predict: A Larger Sample Cutoff

For 20 jars (`df = 19`), `qt(0.975, df = 19)` equals **2.093**.

Predict what R prints when we jump to 80 jars (`df = 79`).

::predict {"correct":2, "gate":true, "code":"qt(0.975, df = 79)", "ok":"Right. With 80 jars, the spread estimate is steadier, so the t cutoff shrinks toward the bell-curve value of 1.96 and lands at 1.990.", "no":"As sample size grows, estimating spread gets more reliable, so the t cutoff moves closer to the bell-curve cutoff of 1.96."}
- Larger than 2.093 (around 2.30)
- Smaller than 2.093, closer to 1.96 (around 1.99)
- Drops below 1.0 (around 0.85)
::hint More jars give a tighter estimate of the standard deviation, so we need less extra cushion.
::hint Remember that the bell-curve 95% cutoff is 1.96.

=== step === concept
## What the 95% Actually Promises: Coverage

Now that we have seen the recipe for one interval, let us return to what 95% promises across repeated batches. Here are 20 fresh batches of 20 jars from the same machine (true mean **250.0 g**), each built with the exact same `t` interval recipe.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/coverage-net.svg" alt="Twenty repeated 95 percent confidence intervals computed from twenty fresh batches of 20 honey jars around a fixed true mean of 250.0 grams. Nineteen emerald intervals cross 250.0 and batch 9 in rust orange misses below 250.0." class="lesson-diagram">

Nineteen of the 20 intervals cross 250.0 g (95%), while Batch 9 misses below the line. Across thousands of fresh batches built the same way, that capture rate settles near 95%, which we call **long-run coverage**: the 95% rate belongs to the *procedure* across repeated batches, not to any single interval you have already computed.

=== step === quiz
## Match Each Term to Its Role

Connect each piece of a confidence interval to what it actually describes.

::match {"gate":true, "prompt":"Match each term on the left with its meaning on the right.", "pairs":[["95% confidence","Long-run capture rate of the procedure"],["A single computed interval","Two fixed numbers that either hit or miss"],["Sample mean","Center of one batch interval"],["Standard error","Typical bounce of batch means across samples"]], "ok":"Clean match. Keeping the procedure track record separate from one finished interval removes the classic confusion.", "no":"Focus on which item repeats across many batches and which item is frozen after one sample."}
::hint Ask yourself which number changes when you pull a new batch of jars.
::hint Only the procedure has a percentage hit rate; one finished range is already locked in.

=== step === concept
## Drawing One Simulated Batch in R

Twenty batches help us picture coverage, though random luck bounces a small count around. Before running thousands of batches, let us simulate **one batch** of `n = 20` jars in R and check whether its interval hits **250.0 g**.

```r
# Draw one simulated batch of 20 honey jars and check if it hits 250.0 g
set.seed(42)
true_mean <- 250
n <- 20
t_crit <- qt(0.975, df = n - 1)
sample_jars <- rnorm(n, mean = true_mean, sd = 3.5)
se <- sd(sample_jars) / sqrt(n)
low <- mean(sample_jars) - t_crit * se
high <- mean(sample_jars) + t_crit * se
hit <- low <= true_mean & true_mean <= high

data.frame(mean = round(mean(sample_jars), 2),
           se = round(se, 2),
           low = round(low, 2),
           high = round(high, 2),
           hit = hit)
#>     mean   se    low   high  hit
#> 1 250.67 1.03 248.52 252.82 TRUE
```

Three small tools make this single batch work:

- `set.seed(42)` locks in the same random draw each time you press Run.
- `rnorm(n, mean = true_mean, sd = 3.5)` draws 20 bell-shaped weights around 250 g, using `sd = 3.5` g as a realistic jar-to-jar fill spread.
- `&` checks that both inequalities hold at the same time (`TRUE` only if both sides pass).

This first simulated batch averages **250.67 g** with a standard error of **1.03 g**, giving an interval from **248.52 to 252.82 g**. Because 250.0 sits inside that range, `hit` is `TRUE`.

=== step === concept
## Repeating 2,000 Batches in a Loop

Now wrap that exact same batch step inside a `for` loop to simulate **2,000 fresh batches** of `n = 20` jars and track both the hit rate and interval width.

```r
# Measure 95% coverage and average width for n = 20 jars
set.seed(42)
true_mean <- 250
n <- 20
reps <- 2000
t_crit <- qt(0.975, df = n - 1)
hits <- logical(reps)
widths <- numeric(reps)

for (i in 1:reps) {
  sample_jars <- rnorm(n, mean = true_mean, sd = 3.5)
  se <- sd(sample_jars) / sqrt(n)
  low <- mean(sample_jars) - t_crit * se
  high <- mean(sample_jars) + t_crit * se
  hits[i] <- low <= true_mean & true_mean <= high
  widths[i] <- high - low
}

c(coverage = mean(hits), avg_width = round(mean(widths), 2))
#>  coverage avg_width 
#>    0.9515    3.2600
```

Here `logical(reps)` and `numeric(reps)` create empty 2,000-slot containers to hold each batch's `TRUE`/`FALSE` hit and interval width (`high - low`). Because R treats `TRUE` as 1 and `FALSE` as 0, `mean(hits)` returns the fraction of intervals that hit **250.0 g**.

Across 2,000 batches, `coverage = 0.9515` means **95.15%** of intervals captured 250.0 g, right on the 95% target. Meanwhile, `avg_width = 3.2600` (padded with trailing zeros to line up with `0.9515`) means the average distance from `low` to `high` was **3.26 g**.

=== step === tryit
## Your Turn: Check Coverage for Larger Samples

Now test what changes when each batch jumps from `n <- 20` to `n <- 80` jars.

Finish the two blank lines (`____`): first compute the standard error of `sample_jars`, then store `TRUE` or `FALSE` in `hits[i]` for whether `true_mean` sits between `low` and `high`.

```r
# Measure 95% coverage and average width for n = 80 jars
set.seed(42)
true_mean <- 250
n <- 80
reps <- 2000
t_crit <- qt(0.975, df = n - 1)
hits <- logical(reps)
widths <- numeric(reps)

for (i in 1:reps) {
  sample_jars <- rnorm(n, mean = true_mean, sd = 3.5)
  se <- ____
  low <- mean(sample_jars) - t_crit * se
  high <- mean(sample_jars) + t_crit * se
  hits[i] <- ____
  widths[i] <- high - low
}

c(coverage = mean(hits), avg_width = round(mean(widths), 2))
```

::check {"regex":"^(?![\\s\\S]*#\\x3E)(?![\\s\\S]*(?:^|\\n)[ \\t]*\\x3E )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se[ \\t]*(?:\\x3C-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*se[ \\t]*(?:\\x3C-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hits\\x5Bi\\x5D[ \\t]*(?:\\x3C-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*hits\\x5Bi\\x5D[ \\t]*(?:\\x3C-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se[ \\t]*(?:\\x3C-|=)[ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*sample_jars[ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?/[ \\t]*(?:\\n[ \\t]*)?(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:n|80|length[ \\t]*[(][ \\t]*sample_jars[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:\\n[ \\t]*)?(?:stats::)?sd[ \\t]*[(][ \\t]*sample_jars[ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?/[ \\t]*(?:\\n[ \\t]*)?(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:n|80|length[ \\t]*[(][ \\t]*sample_jars[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hits\\x5Bi\\x5D[ \\t]*(?:\\x3C-|=)[ \\t]*(?:(?:(?:(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)|[(][ \\t]*(?:\\n[ \\t]*)?(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)[ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:\\n[ \\t]*)?&&?[ \\t]*(?:\\n[ \\t]*)?(?:(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))|[(][ \\t]*(?:\\n[ \\t]*)?(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))[ \\t]*(?:\\n[ \\t]*)?[)])|(?:(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))|[(][ \\t]*(?:\\n[ \\t]*)?(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))[ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:\\n[ \\t]*)?&&?[ \\t]*(?:\\n[ \\t]*)?(?:(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)|[(][ \\t]*(?:\\n[ \\t]*)?(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)[ \\t]*(?:\\n[ \\t]*)?[)]))|[(][ \\t]*(?:\\n[ \\t]*)?(?:(?:(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)|[(][ \\t]*(?:\\n[ \\t]*)?(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)[ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:\\n[ \\t]*)?&&?[ \\t]*(?:\\n[ \\t]*)?(?:(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))|[(][ \\t]*(?:\\n[ \\t]*)?(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))[ \\t]*(?:\\n[ \\t]*)?[)])|(?:(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))|[(][ \\t]*(?:\\n[ \\t]*)?(?:(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3C=?[ \\t]*high|high[ \\t]*\\x3E=?[ \\t]*(?:true_mean|250(?:\\.0*)?))[ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:\\n[ \\t]*)?&&?[ \\t]*(?:\\n[ \\t]*)?(?:(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)|[(][ \\t]*(?:\\n[ \\t]*)?(?:low[ \\t]*\\x3C=?[ \\t]*(?:true_mean|250(?:\\.0*)?)|(?:true_mean|250(?:\\.0*)?)[ \\t]*\\x3E=?[ \\t]*low)[ \\t]*(?:\\n[ \\t]*)?[)]))[ \\t]*(?:\\n[ \\t]*)?[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Coverage hovered right around 95% (94.3% in these 2,000 draws), while the average width plunged from 3.26 g down to 1.55 g.", "no":"Check both blank lines: divide sd(sample_jars) by sqrt(n), and test with & that low is at or below true_mean while true_mean is at or below high."}
::hint Standard error divides the sample standard deviation by the square root of the batch size n.
::hint A hit means both low is at or below true_mean AND true_mean is at or below high, joined with &.
::solution
```r
# Measure 95% coverage and average width for n = 80 jars
set.seed(42)
true_mean <- 250
n <- 80
reps <- 2000
t_crit <- qt(0.975, df = n - 1)
hits <- logical(reps)
widths <- numeric(reps)

for (i in 1:reps) {
  sample_jars <- rnorm(n, mean = true_mean, sd = 3.5)
  se <- sd(sample_jars) / sqrt(n)
  low <- mean(sample_jars) - t_crit * se
  high <- mean(sample_jars) + t_crit * se
  hits[i] <- low <= true_mean & true_mean <= high
  widths[i] <- high - low
}

c(coverage = mean(hits), avg_width = round(mean(widths), 2))
#>  coverage avg_width 
#>     0.943     1.550
```

=== step === concept
## Bigger Samples Shrink Width, Not Confidence

Put the two runs side by side and compare their **empirical (simulated) coverage** and average width:

| Batch size (`n`) | Empirical coverage | Average width | `t_crit` |
|---|---|---|---|
| 20 jars | 95.15% | 3.26 g | 2.093 |
| 80 jars | 94.30% | 1.55 g | 1.990 |

Notice **coverage did not climb toward 100%**. Both 95.15% and 94.30% sit within normal simulation wobble of 95% across 2,000 runs (roughly plus or minus 1 percentage point), because a 95% recipe always aims to miss the most extreme 5% of batches.

What changed dramatically is **precision**: quadrupling `n` doubles `sqrt(n)`, which cuts the standard error in half (and `t_crit` nudges down too), shrinking the average interval from **3.26 g** to **1.55 g**.

=== step === quiz
## Estimate the Width at n = 320

At `n = 80` jars, the average 95% interval width is **1.55 g**.

If you quadruple the batch size again to **n = 320** jars, slide to predict the new average interval width.

::slider-guess {"gate":true, "min":0.2, "max":1.8, "step":0.01, "start":1.2, "answer":0.77, "tol":0.15, "label":"Predicted average width at n = 320 (grams)", "unit":" g", "ok":"Spot on. Quadrupling n doubles sqrt(n), cutting 1.55 g roughly in half to 0.77 g.", "no":"Remember the square-root rule: multiplying n by 4 multiplies sqrt(n) by 2, so the interval width divides roughly by 2."}
::hint Compare 320 to 80: the sample size is 4 times larger.
::hint Divide 1.55 g by 2 to get your estimate.

=== step === concept
## Meet a Strongly Right-Skewed Measurement

So far our honey-jar weights followed a symmetric bell curve, where the `t` interval keeps its 95% promise even on small samples.

Now switch to **excess grams spilled over the fill line**, which is strongly right-skewed: most jars barely spill over, while roughly 1 in 20 spills over 3 g.

We model those spills with `rexp(n, rate = 1)`, which generates exponential random draws (clustered near 0 with a long right tail) whose true mean and true standard deviation both equal `1 / rate = 1.0 g`.

```r
# Draw one small skewed sample of n = 5 excess spills
set.seed(14)
excess <- rexp(5, rate = 1)
round(excess, 2)
#> [1] 0.71 0.28 0.38 0.02 0.30
```

Look at all five spills: `0.71`, `0.28`, `0.38`, `0.02`, and `0.30` grams. Because this tiny sample missed the rare big spills, every single jar landed well below the true mean of **1.0 g**.

=== step === concept
## Why One Small Skewed Sample Drops Too Low and Too Narrow

Now build the 95% `t` interval from those same five skewed draws (`set.seed(14)`) and check whether it captures `true_excess = 1.0 g`.

```r
# Build a 95% t-interval on those same 5 skewed excess spills
set.seed(14)
true_excess <- 1
excess <- rexp(5, rate = 1)
se <- sd(excess) / sqrt(5)
t_crit <- qt(0.975, df = 4)
low <- mean(excess) - t_crit * se
high <- mean(excess) + t_crit * se

data.frame(mean = round(mean(excess), 2),
           sd = round(sd(excess), 2),
           low = round(low, 2),
           high = round(high, 2),
           hit = low <= true_excess & true_excess <= high)
#>   mean   sd  low high   hit
#> 1 0.34 0.25 0.03 0.64 FALSE
```

Missing the rare big spills made both `mean = 0.34 g` and `sd = 0.25 g` (which directly shrinks `se = sd / sqrt(5)`) collapse far below the true mean and true standard deviation of `1.0 g` at the same time.

That double drop yields a narrow interval from **0.03 to 0.64 g**, so `hit = FALSE`: it completely misses the true mean of **1.0 g**.

=== step === concept
## Measuring Skewed Undercoverage at n = 5

One miss proves it can happen; now let us measure how *often* it happens across **2,000 simulated batches** of `n = 5` skewed spills (`rexp(5, rate = 1)`), using the exact same `low <= 1 & 1 <= high` hit check.

```r
# Measure 95% t-interval coverage on skewed excess fills at n = 5
set.seed(2024)
reps <- 2000
t_5 <- qt(0.975, df = 4)
hits_5 <- logical(reps)
for (i in 1:reps) {
  excess <- rexp(5, rate = 1)
  se <- sd(excess) / sqrt(5)
  low <- mean(excess) - t_5 * se
  high <- mean(excess) + t_5 * se
  hits_5[i] <- low <= 1 & 1 <= high
}

c(coverage_n5 = mean(hits_5))
#> coverage_n5 
#>      0.8825
```

At `n = 5`, `coverage_n5 = 0.8825` means the "95%" interval captures the true mean of **1.0 g** only **88.25%** of the time, nearly 7 percentage points short of its promise.

=== step === quiz
## Check: What Happens at n = 40 on Skewed Spills?

At `n = 5`, skewed excess spills gave only **88.25%** empirical coverage because tiny samples often miss the rare large spills.

If we raise the batch size from `n = 5` to `n = 40`, what should happen to empirical coverage of the 95% `t` interval?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Larger samples catch more of the rare large spills, so the sample mean and standard deviation behave better and coverage climbs closer to 95%.", "no":"Think about why n = 5 missed: tiny samples rarely caught the big right-tail spills. With 40 jars per batch, more batches see the full skewed shape."}
- It drops further, down toward 80%
- It overshoots past 99% coverage
- It climbs back closer to the 95% target
::hint Why did n = 5 drop below 95%? Because 5 jars rarely caught a large spill.
::hint Remember a 95% interval recipe targets 95%, not 99%.

=== step === concept
## Does a Bigger Sample Recover Coverage?

Now run the exact same 2,000-batch simulation at **n = 40** (`df = 39`) so each batch is far more likely to include some of those larger spills.

```r
# Measure 95% t-interval coverage on skewed excess fills at n = 40
set.seed(2024)
reps <- 2000
t_40 <- qt(0.975, df = 39)
hits_40 <- logical(reps)
for (i in 1:reps) {
  excess <- rexp(40, rate = 1)
  se <- sd(excess) / sqrt(40)
  low <- mean(excess) - t_40 * se
  high <- mean(excess) + t_40 * se
  hits_40[i] <- low <= 1 & 1 <= high
}

c(coverage_n40 = mean(hits_40))
#> coverage_n40 
#>        0.933
```

At `n = 40`, `coverage_n40 = 0.933` means coverage climbs to **93.30%**, much closer to 95% though still slightly shy.

=== step === widget
## Explore Skewed Coverage Across Sample Sizes

Now inspect empirical 95% `t`-interval coverage across five sample sizes (`n = 5, 10, 20, 40, 80`) for our skewed `rexp(n, rate = 1)` excess-spill model.

Each bar or point summarizes **2,000 simulated batches** run with `set.seed(2024)` at that sample size, matching `88.25%` at `n = 5` and `93.30%` at `n = 40` from the earlier simulations.

::widget chart-plotter {"data":[{"x":"n=5","y":88.25},{"x":"n=10","y":90.7},{"x":"n=20","y":92.35},{"x":"n=40","y":93.3},{"x":"n=80","y":94.25}],"geoms":["bar","line"],"x":"sample_n","y":"coverage_pct","code":{"bar":"ggplot(skew_cov_df, aes(factor(sample_n, levels = sample_n), coverage_pct)) +\n  geom_col(fill = \"#1f7a55\", width = 0.62) +\n  geom_hline(yintercept = 95, linetype = \"dashed\", color = \"#131720\") +\n  coord_cartesian(ylim = c(0, 100)) +\n  labs(x = \"Sample size\", y = \"Empirical coverage (%)\")","line":"ggplot(skew_cov_df, aes(factor(sample_n, levels = sample_n), coverage_pct, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  geom_hline(yintercept = 95, linetype = \"dashed\", color = \"#131720\") +\n  coord_cartesian(ylim = c(0, 100)) +\n  labs(x = \"Sample size\", y = \"Empirical coverage (%)\")"}}

Toggle between **bar** and **line**, then click **Run** to render the chart with the dashed **95%** promise line. Watch empirical coverage climb steadily from **88.25%** at `n = 5` to **94.25%** at `n = 80` as larger samples catch more of those rare big spills.

=== step === quiz
## Check: What Moves Width and Coverage?

Select every true statement based on this lesson.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Larger n narrows the interval and leaves target coverage at 95%, while strong skew at small n drops true coverage below the 95% label.", "no":"Check each option carefully: larger n boosts precision rather than raising the 95% confidence level, and one fixed interval is already locked in."}
- Increasing n from 20 to 80 cuts average interval width roughly in half.
- Increasing n from 20 to 80 raises a 95% interval recipe to 99% coverage.
- On strongly skewed data at n = 5, a 95% recipe can cover less than 95% of the time.
- A finished interval of 247.4 to 250.3 g has a 95% chance of containing 250.0 g.
::hint Two of these four statements are true.
::hint Remember what stayed steady near 0.95 between n = 20 and n = 80, and what dropped to 0.8825 at n = 5.

=== step === quiz
## Order the Coverage Simulation

Arrange the four steps needed to measure empirical coverage for a confidence interval recipe.

::reorder {"gate":true, "prompt":"Drag the four steps into the order your simulation runs them.", "ok":"Exact match. Fix a known truth, draw and compute one interval, check if it contains the truth, then average the hits over thousands of repeats.", "no":"Think about the order inside the R loop: you need a sample before computing bounds, and you need bounds before checking whether the truth falls inside."}
- Choose a known true mean and draw one random sample of size n.
- Compute the sample mean, standard error, and interval endpoints.
- Check whether the true mean sits between the lower and upper endpoints.
- Repeat thousands of times and average the TRUE/FALSE hits.
::hint The first action sets up the known target and draws fake data before any math runs.
::hint Averaging hits only happens once the loop finishes all repetitions.

=== step === concept
## Why a Confidence Interval Is Not 95% of the Jars

Before we wrap up, examine one more common misreading. Looking at Batch A's 20 raw honey-jar weights from earlier (which gave the 95% interval `247.4 g to 250.3 g`) gives these numbers:

| What you are looking at | Batch A span or count | Why it differs |
|---|---|---|
| Individual jars in Batch A (20 jars) | **243.0 g to 255.5 g** (`sd = 3.03 g`) | Measures jar-to-jar spread |
| Jars inside `247.4 to 250.3 g` | **8 of 20 jars (40%)** | Far fewer than 95% of jars |
| 95% confidence interval for the mean | **247.4 g to 250.3 g** (`se = 0.68 g`) | Tracks the bounce of 20-jar *averages* |

Because `se = sd / sqrt(n)` divides jar-to-jar spread by `sqrt(20)`, the interval is much narrower than the spread of individual jars. A 95% confidence interval estimates the **average fill**, never where 95% of individual jars land.

=== step === concept
## Saying It Plainly: Three Misreadings to Drop

Next time a teammate hands you a 95% confidence interval for those honey jars (`247.4 g to 250.3 g`), swap out the tempting wording on the left for the accurate phrasing on the right.

| Tempting misreading | Accurate statement |
|---|---|
| "There is a 95% chance the true mean sits between 247.4 and 250.3 g." | "This range came from a procedure that captures the true mean in about 95% of repeated samples." |
| "95% of individual jars weigh between 247.4 and 250.3 g." | "The interval estimates the machine's average fill, not individual jar weights." |
| "A bigger sample guarantees better than 95% coverage." | "A bigger sample makes the interval narrower and brings coverage closer to 95% when data are skewed." |

Those wording shifts keep you honest when communicating results, and remind you to check whether a small skewed sample puts the 95% label at risk.

=== step === quiz
## Complete the Core Promise

Fill in the three blanks to state what a 95% confidence interval actually promises.

::fill-blank {"gate":true, "prompt":"The 95% label describes the long-run ___ of the ___ across repeated samples, not the probability that one finished interval contains the ___.", "blanks":["coverage","procedure","true mean"], "bank":["coverage","procedure","true mean","width","sample","midpoint"], "ok":"Exactly right. Confidence belongs to the procedure across repeated samples, never to one fixed interval.", "no":"Re-read the three slots: what hit rate do we measure, what generates repeated intervals, and what fixed target sits inside or outside?"}
::hint Slot 1 is the long-run percentage of intervals that hit the target.
::hint Slot 2 is the recipe you apply again and again; slot 3 is the fixed value you are estimating.

=== step === concept
## References

::prose-only the sources are text, not a visual

- OpenStax, [Introductory Statistics 2e: Confidence Intervals](https://openstax.org/books/introductory-statistics-2e/pages/8-introduction)
- NIST/SEMATECH e-Handbook, [Confidence Limits for the Mean](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm)
- R Documentation, [The Student t Distribution (qt)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html)
- Seeing Theory (Brown University), [Frequentist Inference: Confidence Intervals](https://seeing-theory.brown.edu/frequentist-inference/index.html)

=== step === complete
## You Can Read a Confidence Interval Honestly

You now know why one finished interval either hits or misses, why 95% belongs to the procedure's long-run coverage across repeated samples, and why it does not describe 95% of individual observations. You also simulated in R how quadrupling `n` roughly halves width while leaving target coverage at 95%, and how skew at small `n` pulls coverage below 95%.
