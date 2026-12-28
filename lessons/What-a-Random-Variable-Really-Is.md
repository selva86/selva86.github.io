---
title: "Probability and Estimation Lesson 1: Random Variables, Expectation, and Variance"
description: "Learn what a random variable is, tell discrete from continuous, compute exact expectation and variance in R, and watch sample averages settle with sample()."
keywords: "random variable, expectation, expected value, variance, standard deviation, discrete random variable, probability distribution, R"
mathjax: false
webr: true
curriculum_id: "4.10.1"
post_type: "LESSON"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "1"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: ""
course_next: "The-Four-Distributions-Inference-Runs-On.html"
lesson_access: "free"
catalog_blurb: "Map outcomes to numbers, compute expectation and variance, and simulate."
target_minutes: "11"
---

=== step === cover
## Random Variables, Expectation, and Variance

<img src="www/lesson-scenes/What-a-Random-Variable-Really-Is.webp" alt="A tilted charcoal balance scale holding one coiled emerald bicycle inner tube on the raised left pan and a heavy stack of five kraft-tan and amber inner tubes weighing down the right pan" class="lesson-scene-img">

Sam runs a small neighborhood bike-repair counter and orders inner tubes in weekly batches. One quiet week, morning walk-ins used `0, 0, 1, 0, 1` tubes across five days, averaging `0.4` tubes a morning. The very next week, the counter burned through `0, 2, 5, 1, 2` tubes, averaging `2.0` tubes a morning.

Both weeks came from the exact same shop, yet the quiet week's average is five times smaller than the busy week's.

When single-week averages jump around like this, what fixed number actually describes morning tube demand itself?

=== step === concept
## Turning Outcomes Into Numbers

To find that fixed number, start one step earlier: each real morning starts as an event, not a digit. R cannot take the average of a morning log written in words like "Quiet morning" or "Group blowout," so we first need a clear rule that turns each random outcome into a number.

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/outcome-to-number.svg" alt="Diagram mapping four random bike-shop morning outcomes through rule X to numbers 0, 1, 2, and 5 with probabilities 0.40, 0.30, 0.20, and 0.10" class="lesson-diagram">

That rule is called a **random variable**, usually written with a capital letter like `X`. Here `X` counts how many inner tubes a morning uses, while lowercase `x` stands for one specific result (`0`, `1`, `2`, or `5` in this simplified shop model). The bars on the right preview each outcome's long-run chance, which we unpack next.

=== step === concept
## Building the Probability Distribution

Once `X` turns every morning into a number, the next step is attaching each value's long-run chance. Suppose in this simplified shop model, mornings follow these true chances:

| Morning tubes `x` | `0` | `1` | `2` | `5` |
|---|---:|---:|---:|---:|
| Chance `P(X = x)` | `0.40` | `0.30` | `0.20` | `0.10` |

Pairing every possible value `x` with its chance `P(X = x)` (read as "the probability that `X` equals `x`") gives the **probability distribution** of `X`. All probabilities are zero or larger, and together they add up to exactly `1` (`0.40 + 0.30 + 0.20 + 0.10 = 1.00`).

=== step === quiz
## Check: Spot a Valid Probability Distribution

Suppose a repair counter tracks a random variable with three possible counts (`0`, `1`, `2`). Which set of chances forms a valid **probability distribution**?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Every probability is zero or larger, and 0.50 + 0.35 + 0.15 adds up to exactly 1.00.", "no":"A valid probability distribution needs every chance to be at least 0 and all chances to add up to exactly 1."}
- 0.50, 0.30, and 0.10
- 0.50, 0.35, and 0.15
- 0.60, 0.50, and -0.10
::hint Add the three numbers in each option to check whether they total 1.00.
::hint Also check that none of the probabilities is negative.

=== step === concept
## Discrete vs. Continuous Random Variables

Listing every value and summing `P(X = x)` works cleanly for Sam's tube counts because there are gaps between them: a morning can use `1` tube or `2` tubes, never `1.4` tubes. Other random quantities, like exact repair time, flow smoothly with no gaps at all.

| Type | How you get the value | Bike-shop example | Values between two neighboring steps? |
|---|---|---|---|
| **Discrete** | You count distinct steps | Inner tubes used (`0, 1, 2, 5`) | No |
| **Continuous** | You measure on a scale | Exact repair time (`12.4` min, `12.43` min) | Yes, infinitely many |

A **discrete random variable** takes separate, countable values, so every value has its own probability `P(X = x)` that you can sum.

A **continuous random variable** can land anywhere along an interval, with infinitely many decimal values between any two numbers.

=== step === concept
## Why Continuous Values Focus on Ranges

::prose-only explaining why a single exact decimal has probability zero and why continuous probabilities use ranges

If you gave every exact decimal the same tiny positive slice of probability (say `0.0001`), infinitely many decimals would add up past `1`. In fact, on a continuous scale, any single exact value like `12.4000...` minutes has probability `0`.

So instead of asking for one exact number, we ask for the chance of a range like `12` to `13` minutes (later lessons show the curves used to compute those ranges).

=== step === quiz
## Check: Spot the Discrete Quantities

Which of the following are **discrete** random variables? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. You count flat tires and rented helmets in whole steps, whereas PSI pressure and elapsed seconds sit on a continuous scale.", "no":"Ask whether you count distinct whole steps (discrete) or measure on a smooth scale that allows decimals in between (continuous)."}
- Number of flat tires fixed before noon
- Exact air pressure in a tire, measured in pounds per square inch (PSI)
- Number of spare helmets rented on Saturday
- Exact time spent straightening a bent wheel, measured in seconds
::hint Discrete quantities come from counting separate steps with gaps in between.
::hint Pressure gauges and stopwatches can report decimals between any two numbers.

=== step === concept
## Why a Plain Average Misses the Mark

Now that Sam's morning tube count is defined as a discrete random variable, how do we summarize it with one fixed number?

It is tempting to feed the four possible tube counts `c(0, 1, 2, 5)` straight into `mean()`. That gives `2.0`, because `mean()` treats every value as equally likely, yet a `0`-tube morning happens `40%` of the time while a `5`-tube blowout happens only `10%` of the time.

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/weighted-balance.webp" alt="A horizontal charcoal plank balanced level on an off-center left-third fulcrum, holding stacks of four emerald, three emerald, and two tan coiled bike inner tubes on the left and one amber tube far out on the right tip" data-caption="Heavy probability weights near zero pull the balance point left to 1.2 tubes, far below the unweighted midpoint." class="lesson-intuition-img">

Below, `sum(tube_p) = 1` confirms the probabilities add to 1. In R, `tubes * tube_p` multiplies matching positions element by element, so `sum()` adds `0*0.4 + 1*0.3 + 2*0.2 + 5*0.1 = 1.2`.

```r
# Compare unweighted mean() with the probability-weighted expectation
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

sum(tube_p)
#> [1] 1
mean(tubes)
#> [1] 2
sum(tubes * tube_p)
#> [1] 1.2
```

Multiplying each value by its probability and adding them up gives the **expectation** (or **expected value**), written `E[X]` (or Greek letter `mu`): `E[X] = sum(x * P(X = x))`.

Notice that `1.2` tubes sits well below the unweighted `mean()` of `2`, and is never observed on any single morning; it is the long-run balance point of the distribution itself.

=== step === quiz
## Check: Predict the Weighted Mean

Suppose a small repair add-on pays `$0` half the time (`0.5`), `$10` thirty percent of the time (`0.3`), and `$20` twenty percent of the time (`0.2`). Predict what R prints.

::predict {"correct":2, "gate":true, "code":"v <- c(0, 10, 20); w <- c(0.5, 0.3, 0.2); sum(v * w)", "ok":"Right. Multiplying each payout by its chance gives 0 plus 3 plus 4, which totals 7.", "no":"Multiply each value by its matching probability first, then sum the three results. An unweighted average of 0, 10, and 20 would give 10."}
- 10
- 7
- 5
::hint Compute each pair separately: 0 with 0.5, 10 with 0.3, and 20 with 0.2.
::hint Add the three weighted pieces together rather than dividing by 3.

=== step === concept
## Distribution vs. Sample: Two Different Averages

Now Sam's puzzle from the opening slide clicks into place. We are dealing with two completely different kinds of averages.

| Quantity | Formula / R call | Shop value | Moves when you collect a new week? |
|---|---|---|---|
| **Expectation** `E[X]` | `sum(tubes * tube_p)` | `1.2` tubes | No, fixed property of the distribution |
| **Quiet week mean** | `mean(c(0, 0, 1, 0, 1))` | `0.4` tubes | Yes, one random snapshot |
| **Busy week mean** | `mean(c(0, 2, 5, 1, 2))` | `2.0` tubes | Yes, another random snapshot |

`E[X]` belongs to the **distribution itself**, not to any five-day log. A **sample mean** changes every time a new week rolls in, even when the underlying probabilities stay completely unchanged.

=== step === quiz
## Check: Fixed Expectation vs. Sample Mean

If Sam logs 100 fresh mornings instead of 5, which number changes from sample to sample?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. The sample average depends on the 100 mornings that happened to arrive, while E[X] stays fixed at 1.2.", "no":"Remember that E[X] belongs to the underlying distribution, not to any single batch of mornings."}
- The expectation E[X] = 1.2 of the distribution
- The sample average from those 100 mornings
- Neither one changes
::hint Ask which number comes from the true probabilities and which one comes from a newly collected log.
::hint Even a larger batch of 100 mornings produces a fresh sample mean each time you repeat it.

=== step === concept
## Same Average, Very Different Risk

Knowing `E[X] = 1.2` is helpful, yet it hides how wildly daily demand swings. Compare Sam's shop (**Shop A**) with a commuter shop down the road (**Shop B**).

| Shop | Morning tube counts and probabilities | Expectation `E[X]` |
|---|---|---:|
| **Shop B** | `1` at `80%`, `2` at `20%` (`1 * 0.8 + 2 * 0.2`) | `1.2` |
| **Shop A** | `0` at `40%`, `1` at `30%`, `2` at `20%`, `5` at `10%` | `1.2` |

Both shops share the exact same expectation `E[X] = 1.2`, yet Shop B almost never surprises its mechanic while Shop A spikes all the way to `5`.

What if we try scoring spread with the weighted plain gaps `x - mu` (where `mu = E[X]`)? For Shop A, they cancel straight back to zero: `0.4 * (-1.2) + 0.3 * (-0.2) + 0.2 * 0.8 + 0.1 * 3.8 = 0`.

Squaring each distance from `mu = E[X]` stops positive and negative gaps from cancelling out while giving big swings extra weight.

=== step === concept
## Breaking Down Variance Term by Term

Here is every term that builds Shop A's spread score around `mu = 1.2`, with the totals along the bottom row.

| `x` | `P(X = x)` | `x - 1.2` | `(x - 1.2)^2` | `P(X = x) * (x - 1.2)^2` |
|---:|---:|---:|---:|---:|
| 0 | 0.4 | -1.2 | 1.44 | 0.576 |
| 1 | 0.3 | -0.2 | 0.04 | 0.012 |
| 2 | 0.2 | 0.8 | 0.64 | 0.128 |
| 5 | 0.1 | 3.8 | 14.44 | 1.444 |
| **Total** | **1.0** | | | **2.16** |

Adding that last column gives the **variance**, `Var(X) = sum((x - mu)^2 * P(X = x))`, a fixed score of the distribution just like `E[X]`.

Notice that the rare `5`-tube blowout (`10%` chance) contributes `1.444` out of `2.16`, roughly two-thirds of the entire variance, because squaring heavily amplifies big swings.

=== step === quiz
## Check: What Drives Shop A's Variance?

In Shop A's variance breakdown around `mu = 1.2` (total `Var(X) = 2.16`), which outcome contributes the largest share of the variance?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. Even with only a 10% chance, a 5-tube morning sits 3.8 tubes above 1.2, so squaring gives 0.1 times 14.44 = 1.444 out of 2.16.", "no":"Look at how squaring scales a big gap: multiply each probability by (x - 1.2)^2 to compare the contributions."}
- 0 tubes (probability 0.4, gap -1.2)
- 2 tubes (probability 0.2, gap +0.8)
- 5 tubes (probability 0.1, gap +3.8)
::hint Compare the squared gaps first: (-1.2)^2 = 1.44, 0.8^2 = 0.64, and 3.8^2 = 14.44.
::hint Multiply each squared gap by its probability (0.4, 0.2, and 0.1).

=== step === concept
## Computing Variance in R

Now compute Shop A's exact expectation and variance directly in R. Below, `tubes - mu` subtracts `1.2` from every entry in `tubes` element by element before squaring and weighting by `tube_p`.

```r
# Compute exact expectation and variance for Shop A
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

mu <- sum(tubes * tube_p)
var_x <- sum((tubes - mu)^2 * tube_p)
c(mean = mu, var = var_x)
#> mean  var 
#> 1.20 2.16 
```

The output confirms `mean = 1.20` tubes and `var = 2.16` squared tubes.

=== step === concept
## Standard Deviation: Back to Plain Tubes

Because variance squares every gap from `mu`, Shop A's `2.16` is measured in **squared tubes**, which is awkward to picture when ordering stock. Taking the square root returns the spread to plain inner tubes.

That square root is the **standard deviation**, `SD(X) = sqrt(Var(X))`, also a fixed property of the distribution alongside `E[X]` and `Var(X)`.

```r
# Recompute Shop A variance and take its square root for standard deviation
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

mu <- sum(tubes * tube_p)
var_x <- sum((tubes - mu)^2 * tube_p)
sd_x <- sqrt(var_x)
sd_x
#> [1] 1.469694
```

So Shop A's standard deviation is about `1.47` plain tubes. Next, estimate Shop B's variance so we can compare both shops side by side.

=== step === quiz
## Check: Estimate Shop B's Variance

Shop B uses `1` tube with probability `0.8` and `2` tubes with probability `0.2`, so its expectation is `E[X] = 1.2`. Slide to estimate its variance `Var(X)`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.02, "start":0.5, "answer":0.16, "tol":0.06, "label":"Variance Var(X) for Shop B", "unit":"", "ok":"Spot on. The weighted squared gaps are 0.032 and 0.128, which sum to 0.16 squared tubes.", "no":"Square each distance from 1.2 first (0.04 and 0.64), then weight by 0.8 and 0.2. Note that 0.40 is the standard deviation, not the variance."}
::hint Distance from 1.2 is -0.2 for x = 1 and +0.8 for x = 2. Square both before multiplying by 0.8 and 0.2.
::hint 0.8 times 0.04 is 0.032, and 0.2 times 0.64 is 0.128. Add them together.

=== step === concept
## Comparing Shop A and Shop B Side by Side

For Shop B, `Var(X) = 0.16` and `SD(X) = sqrt(0.16) = 0.40` plain tubes. Compare that directly with Shop A's `Var(X) = 2.16` and `SD(X) = 1.47` plain tubes:

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/same-mean-diff-spread.svg" alt="Side-by-side probability bar charts on identical axes comparing Shop B with values 1 and 2 (SD 0.40) and Shop A with values 0, 1, 2, and 5 (SD 1.47), both centered at expected value 1.2" class="lesson-diagram">

Both shops center on the dashed line at `1.2`, yet Shop B's spread (`SD 0.40`) is nearly four times tighter than Shop A's (`SD 1.47`).

=== step === tryit
## Practice: Compute E[X], Var(X), and SD(X)

At the end of each day, Sam also tracks brake-pad sets used: `0` sets (`0.5`), `1` set (`0.3`), or `3` sets (`0.2`). Fill in the three blanks using `sum()` and `sqrt()` so `pad_mu`, `pad_var`, and `pad_sd` hold the exact expectation, variance, and standard deviation of `pads`.

```r
# Compute exact expectation, variance, and standard deviation
pads <- c(0, 1, 3)
pad_p <- c(0.5, 0.3, 0.2)

pad_mu <- ____
pad_var <- ____
pad_sd <- ____
c(mean = pad_mu, var = pad_var, sd = pad_sd)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_mu[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*pad_mu[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_var[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*pad_var[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_sd[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*pad_sd[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpad_mu\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*pad_mu[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_sd[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpad_var\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*pad_var[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_mu[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pads[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*pads)|[(][ \\t]*(?:pads[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*pads)[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pads[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*pads)|[(][ \\t]*(?:pads[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*pads)[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])[ \\t]*[)])[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*(?:(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])[ \\t]*[)])|(?:[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*pad_p[ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*pad_p[ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])[ \\t]*[)])[ \\t]*[*][ \\t]*pad_p|pad_p[ \\t]*[*][ \\t]*(?:(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*(?:pads[ \\t]*-[ \\t]*pad_mu|pad_mu[ \\t]*-[ \\t]*pads)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)])[ \\t]*[)])|(?:[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)][ \\t]*[*][ \\t]*pad_p[ \\t]*[*][ \\t]*[(][ \\t]*pads[ \\t]*-[ \\t]*pad_mu[ \\t]*[)]|[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)][ \\t]*[*][ \\t]*pad_p[ \\t]*[*][ \\t]*[(][ \\t]*pad_mu[ \\t]*-[ \\t]*pads[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*pad_sd[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*pad_var[ \\t]*[)]|pad_var[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*pad_var[ \\t]*[)]|pad_var[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You computed E[X] = 0.9, Var(X) = 1.29, and SD(X) around 1.14 brake-pad sets using the exact distribution formulas.", "no":"Compute each value from pads, pad_p, and the previous variable using sum() and sqrt(), keeping the assignments in order."}
::hint Multiply pads by pad_p inside sum() for pad_mu, then square the gap from pad_mu times pad_p inside sum() for pad_var.
::hint Wrap pad_var inside sqrt() to get pad_sd.
::solution
```r
# Compute exact expectation, variance, and standard deviation
pads <- c(0, 1, 3)
pad_p <- c(0.5, 0.3, 0.2)

pad_mu <- sum(pads * pad_p)
pad_var <- sum((pads - pad_mu)^2 * pad_p)
pad_sd <- sqrt(pad_var)
c(mean = pad_mu, var = pad_var, sd = pad_sd)
#>     mean      var       sd 
#> 0.900000 1.290000 1.135782 
```

=== step === concept
## Simulating Mornings with sample()

We can check our exact expectation `E[X] = 1.2` by simulating Shop A's mornings in R using two new helpers:

- `sample(x, size = n, replace = TRUE, prob = probs)` draws `n` random mornings from the vector of possible counts `x` according to the weights in `probs`. Setting `replace = TRUE` lets the same count (`0, 1, 2, or 5`) happen again on later mornings.
- `set.seed(42)` locks R's random number generator so every run produces the exact same draws (any whole number like `42` works).

```r
# Compare one 5-morning week with 1,000 simulated mornings
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

set.seed(42)
week1 <- sample(tubes, size = 5, replace = TRUE, prob = tube_p)
long_run <- sample(tubes, size = 1000, replace = TRUE, prob = tube_p)

week1
#> [1] 5 5 0 2 1
c(week1_mean = mean(week1), long_run_mean = mean(long_run))
#>    week1_mean long_run_mean 
#>         2.600         1.198 
```

That single five-day week happened to draw two `5`-tube blowouts and averaged `2.600`. Across `1,000` simulated mornings, the sample average landed at `1.198`, right next to the fixed theoretical `1.200`.

=== step === widget
## Watch Sample Averages Settle Toward E[X]

Below are five separate samples of size `10`, `50`, `200`, `1,000`, and `5,000` drawn one after another from Shop A using `sample(tubes, size = n, replace = TRUE, prob = tube_p)` after calling `set.seed(88)` once.

Switch between `bar` and `line` to watch the early jump at `2.20` bounce and settle near `1.20`, then click **Run** to render the R chart with a dashed reference line at `E[X] = 1.2`.

::widget chart-plotter {"data":[{"x":"n = 10","y":2.2},{"x":"n = 50","y":1.26},{"x":"n = 200","y":1.125},{"x":"n = 1000","y":1.161},{"x":"n = 5000","y":1.2076}],"geoms":["bar","line"],"x":"draws","y":"sample_mean","code":{"bar":"ggplot(conv_df, aes(factor(draws, levels = draws), sample_mean)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 1.2, linetype = \"dashed\") +\n  labs(x = \"Sample size\", y = \"Sample average\")","line":"ggplot(conv_df, aes(factor(draws, levels = draws), sample_mean, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  geom_hline(yintercept = 1.2, linetype = \"dashed\") +\n  labs(x = \"Sample size\", y = \"Sample average\")"}}

Notice the average does not march toward `1.2` in a straight line: it dipped slightly below (`1.125` at `n = 200`) before landing at `1.2076` at `n = 5000`. Larger samples shrink the wobble around the fixed expectation.

=== step === quiz
## Check: Order the Simulation Steps

Drag the steps into the right order to verify `E[X]` by simulation.

::reorder {"gate":true, "prompt":"Order these four steps from setup to comparison:", "ok":"Exactly right. Define the distribution, compute the exact expectation, simulate with replacement, and compare the sample average.", "no":"Start by defining the possible values and probabilities, then compute the exact target before running any simulation."}
- Define every possible value x and its probabilities (summing to 1)
- Compute the exact theoretical mean E[X] by summing each x times its probability
- Draw a large simulated sample with replacement using those probabilities
- Compare the average of the simulated draws against E[X]
::hint Before simulating anything, you need the numbers, their probabilities, and the exact target mean.
::hint Comparing comes last, once you have both the exact E[X] and the simulated draws.

=== step === tryit
## Practice: Simulate 2,000 Mornings

Draw `2000` simulated mornings into `draws` using `sample()` (with replacement and probabilities `tube_p`), then compute the average of `draws` with `mean()` and store it in `sim_mean`.

```r
# Simulate 2,000 mornings and compare the average to E[X] = 1.2
set.seed(101)
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

draws <- ____
sim_mean <- ____
c(simulated = sim_mean, theoretical = 1.2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*draws[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*draws[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*sim_mean[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*sim_mean[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*sim_mean[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdraws\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^;#\\n]*;)?)[ \\t]*draws[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*draws[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sample[ \\t]*[(](?:[ \\t]*(?:x[ \\t]*=[ \\t]*)?tubes[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?2000[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?tube_p[ \\t]*|[ \\t]*(?:x[ \\t]*=[ \\t]*)?tubes[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?2000[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*tube_p|prob[ \\t]*=[ \\t]*tube_p[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*|[ \\t]*tubes[ \\t]*,(?=(?:[^(),\\n]+,){0,2}[ \\t]*size[ \\t]*=[ \\t]*2000[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,2}[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,2}[ \\t]*prob[ \\t]*=[ \\t]*tube_p[ \\t]*[,)])[^(),\\n]+,[^(),\\n]+,[^(),\\n]+|(?=(?:[^(),\\n]+,){0,3}[ \\t]*x[ \\t]*=[ \\t]*tubes[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*size[ \\t]*=[ \\t]*2000[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*prob[ \\t]*=[ \\t]*tube_p[ \\t]*[,)])[^(),\\n]+,[^(),\\n]+,[^(),\\n]+,[^(),\\n]+)[)]|[(][ \\t]*(?:(?:base::)?sample[ \\t]*[(](?:[ \\t]*(?:x[ \\t]*=[ \\t]*)?tubes[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?2000[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?tube_p[ \\t]*|[ \\t]*(?:x[ \\t]*=[ \\t]*)?tubes[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?2000[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*prob[ \\t]*=[ \\t]*tube_p|prob[ \\t]*=[ \\t]*tube_p[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*|[ \\t]*tubes[ \\t]*,(?=(?:[^(),\\n]+,){0,2}[ \\t]*size[ \\t]*=[ \\t]*2000[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,2}[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,2}[ \\t]*prob[ \\t]*=[ \\t]*tube_p[ \\t]*[,)])[^(),\\n]+,[^(),\\n]+,[^(),\\n]+|(?=(?:[^(),\\n]+,){0,3}[ \\t]*x[ \\t]*=[ \\t]*tubes[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*size[ \\t]*=[ \\t]*2000[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[,)])(?=(?:[^(),\\n]+,){0,3}[ \\t]*prob[ \\t]*=[ \\t]*tube_p[ \\t]*[,)])[^(),\\n]+,[^(),\\n]+,[^(),\\n]+,[^(),\\n]+)[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^;#\\n]*;)?[ \\t]*sim_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?draws[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?draws[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Across 2,000 simulated mornings the sample average landed at 1.215, right beside the fixed expectation 1.200.", "no":"Call sample() with tubes, size = 2000, replace = TRUE, and prob = tube_p, then take mean() of draws."}
::hint You need four arguments inside sample(): the values vector, size = 2000, replace = TRUE, and prob = tube_p.
::hint Store mean() of draws inside sim_mean on the next line.
::solution
```r
# Simulate 2,000 mornings and compare the average to E[X] = 1.2
set.seed(101)
tubes <- c(0, 1, 2, 5)
tube_p <- c(0.4, 0.3, 0.2, 0.1)

draws <- sample(tubes, size = 2000, replace = TRUE, prob = tube_p)
sim_mean <- mean(draws)
c(simulated = sim_mean, theoretical = 1.2)
#>   simulated theoretical 
#>       1.215       1.200 
```

=== step === concept
## One Rule, Three Lenses

All three averages you just met connect back to Sam's counter in a single view.

| Lens | What it uses | Shop A average | Changes on a new draw? |
|---|---|---|---|
| **Exact distribution** | True values and `P(X = x)` | `1.200` (SD `1.47`) | No, fixed |
| **One week** (`n = 5`) | 5 real or simulated mornings | `2.600` (simulated, seed 42) | Yes, swings widely |
| **Large simulation** (`n = 5000`) | 5,000 draws via `sample()` | `1.2076` (5th sample after `n = 10, 50, 200, 1,000`; seed 88) | Barely, hugs `1.200` |

That gap between a fixed distribution property (`E[X]`, `Var(X)`, `SD(X)`) and a moving sample estimate is the foundation behind every statistical inference method ahead.

=== step === quiz
## Check: Match Each Term to Its Meaning

Match each core term with the plain-English description that defines it.

::match {"gate":true, "prompt":"Pair each concept with its exact role:", "pairs":[["Random variable X","Rule mapping each outcome to a number"],["Expectation E[X]","Probability-weighted mean of the distribution"],["Variance Var(X)","Probability-weighted average squared gap from E[X]"],["Standard deviation SD(X)","Square root of variance, in original units"]], "ok":"All four matched cleanly. You have the complete core vocabulary for discrete random variables.", "no":"Focus on the difference between the mapping rule (X), its center (E[X]), its squared spread (Var), and its original-unit spread (SD)."}
::hint Only one description mentions turning an outcome into a number.
::hint Standard deviation fixes the squared units created by variance.

=== step === quiz
## Check: Complete the Core Takeaway

Fill in the three blanks to lock in the relationship between the distribution and a sample.

::fill-blank {"gate":true, "prompt":"The exact expectation and variance belong to the ___, while a sample average (like a single five-day mean) is a random ___ that settles toward E[X] as sample size ___.", "blanks":["distribution","estimate","grows"], "bank":["distribution","estimate","grows","spreadsheet","constant","shrinks"], "ok":"Exactly right. Theoretical properties stay pinned to the distribution while larger samples bring estimates closer to E[X].", "no":"Keep fixed properties tied to the distribution, a sample average as a moving estimate, and convergence happening when sample size gets larger."}
::hint What object holds the true probabilities P(X = x)?
::hint Think about whether the wobble gets smaller when sample size grows or shrinks.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [OpenStax Introductory Statistics 2e, Section 4.2: Mean or Expected Value and Standard Deviation](https://openstax.org/books/introductory-statistics-2e/pages/4-2-mean-or-expected-value-and-standard-deviation)
- [Harvard Stat 110 (Blitzstein and Hwang, Introduction to Probability)](https://projects.iq.harvard.edu/stat110/home)
- [Grinstead and Snell, Introduction to Probability (Dartmouth CHANCE Project)](https://chance.dartmouth.edu/teaching_aids/books_articles/probability_book/book.html)
- [R Base Documentation: sample() - Random Samples and Permutations](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)

=== step === complete
## Lesson Complete

You mapped random outcomes to a discrete random variable, computed exact `E[X]`, `Var(X)`, and `SD(X)` in R, and confirmed with `sample()` that larger samples settle toward the fixed expectation of the distribution.

Next up, you will meet four named probability distributions built on this exact foundation.
