---
title: "Probability and Estimation Lesson 1: Random Variables, Expectation, and Variance"
post_type: "LESSON"
curriculum_id: "4.10.1"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "1"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "The-Four-Distributions-Inference-Runs-On.html"
course_prev: ""
catalog_blurb: "Turn random outcomes into numbers, then compute expectation, variance, and standard deviation."
description: "Learn what a random variable is, how discrete counts differ from continuous measurements, and how to compute and interpret expectation, variance, and standard deviation in R."
keywords: "random variable, expected value, expectation, variance, standard deviation, discrete, continuous, R"
---

=== step === cover
## Random Variables, Expectation, and Variance

<img src="www/lesson-scenes/What-a-Random-Variable-Really-Is.webp" alt="Three potted fern plants in open kraft shipping boxes beside a round mechanical dial weighing scale and two ochre parcel tags" class="lesson-scene-img">

Every morning at a neighborhood plant-parcel desk, a worker opens a crate of four potted ferns before the delivery van leaves. On calm mornings, none of the boxes need extra padding. On bumpy mornings, one, two, three, or all four need to be re-wrapped, and every sealed carton also goes onto the dial scale before loading.

Tomorrow's crate has not arrived yet, so nobody knows its exact count or weight. How do we turn that everyday uncertainty into clear numbers that tell us what a typical morning looks like and how wildly mornings can swing?

=== step === concept
## Turning Chance into Numbers

A messy morning outcome (a tilted corner, damp kraft paper, or smooth packing) is hard to average directly. To work with it in R, we pick a fixed rule that turns every random outcome into one number, such as counting how many boxes need extra padding (`0, 1, 2, 3, or 4`).

That fixed rule is called a **random variable**. The rule itself never changes from day to day; only the outcome plugged into it is random.

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/random-variable-map.svg" alt="Diagram comparing a discrete random variable that maps morning crate outcomes to whole-number counts 0 to 4 with gaps, and a continuous random variable that maps carton weights to any value along an unbroken range from 1.5 to 3.0 kg" class="lesson-diagram">

Random variables come in two everyday flavors:

- **Discrete:** whole-number counts with empty gaps between possible values, like `0, 1, 2, 3, or 4` re-packed boxes (you never re-pack `1.5` boxes).
- **Continuous:** measurements along an unbroken range, like carton weight on the dial scale (`1.82 kg`, `2.07 kg`, `2.49 kg`), where another value always fits between any two readings.

=== step === quiz
## Count or Measure?

Think about the same plant-parcel desk on a busy morning. Which of these recorded values is **continuous** rather than discrete?

::quiz {"correct":2, "gate":true, "retry":true}
- The number of potted ferns in a crate that need extra padding ::no You count boxes in whole numbers (0, 1, 2, 3, or 4), with empty gaps between them, so that is discrete.
- The exact time in minutes the van takes to reach its first stop ::ok Correct. Travel time runs along an unbroken scale (such as 14.2 or 14.27 minutes), so it is continuous.
- The number of amber tags clipped to the crate handle ::no Tags are counted one by one in whole numbers, so that is discrete.
::hint Ask yourself whether 1.5 or 2.37 makes physical sense for each measurement.
::hint Counts of physical objects have gaps; scale readings like weight or travel time do not.

=== step === concept
## Watching Random Counts Pile Up

One morning's count tells us very little about what usually happens. To see the pattern underneath, imagine watching hundreds of mornings roll past and stacking each count above its number.

The simulator below uses a simple starter rule where each of the 4 boxes in a crate independently has a 30% chance of needing extra padding. Click **Run 1 game**, then **Run 100**, then **Run 1,000**, and watch how quickly the bumpy bars settle into a steady shape while 3 or 4 re-packed boxes (amber) stay fairly rare.

::widget luck-simulator {"trials":4, "p":0.3, "observed":3, "unit":"re-packed boxes", "seed":21}

=== step === concept
## The Shop's Real Probability Table

In the nursery's actual year-long ledger, boxes inside the same crate jostle together on one road bump, so they are not independent. Instead of a coin-style rule, the shop records how often each count actually showed up:

| Extra-padding boxes | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Probability | 0.30 | 0.40 | 0.15 | 0.10 | 0.05 |

Every valid discrete probability table obeys two rules: no probability is negative, and all probabilities add up to `1`. Let us store the outcomes and probabilities as two R vectors and check that total.

```r
# Store the morning ledger and confirm probabilities sum to 1
boxes <- c(0, 1, 2, 3, 4)
prob  <- c(0.30, 0.40, 0.15, 0.10, 0.05)

sum(prob)
#> [1] 1
```

::prose-only the compact table and R check verify the probabilities directly

=== step === quiz
## Estimate the Balance Point

Picture placing those probability weights along a seesaw labeled `0, 1, 2, 3, 4`:

- `0` carries `30%` of the weight and `1` carries `40%` (`70%` sits on the left side!).
- `2` carries `15%`, `3` carries `10%`, and `4` carries just `5%`.

Drag the slider to where you think the seesaw balances.

::slider-guess {"gate":true, "min":0, "max":4, "step":0.1, "start":2.0, "answer":1.2, "tol":0.3, "label":"Balance point (expected boxes per morning):", "unit":" boxes", "ok":"Spot on. The exact balance point is 1.2 boxes, pulled well left of 2 because 0 and 1 hold 70% of the probability.", "no":"Look at which side is heavier: 0 and 1 together hold 70% of the weight, so the balance point sits left of 2."}
::hint An even split would balance at 2.0, but here 0 and 1 are much heavier than 3 and 4.
::hint Try a number just above 1, since 0 pulls slightly below 1 while 2, 3, and 4 pull upward.

=== step === concept
## Expectation: The Probability-Weighted Average

If you run `mean(boxes)`, R averages `0, 1, 2, 3, 4` equally and returns `2`. That misses the shop's reality because `4` happens only 5% of the time while `1` happens 40% of the time.

Instead, we multiply each outcome by its probability and add the pieces with `sum(boxes * prob)`. That probability-weighted balance point is the **expectation** (also called the **expected value**): the long-run average of a random variable.

```r
# Compare the unweighted mean against the probability-weighted expectation
boxes <- c(0, 1, 2, 3, 4)
prob  <- c(0.30, 0.40, 0.15, 0.10, 0.05)

mean(boxes)
#> [1] 2
expected_boxes <- sum(boxes * prob)
expected_boxes
#> [1] 1.2
```

No single morning will ever have literally `1.2` re-packed boxes. Yet if the nursery ships hundreds of crates, the average extra-padding count per morning homes in on `1.2` boxes.

::prose-only this step contrasts two short R calculations directly with the balance point guessed on the previous slide

=== step === concept
## One Sample vs the Long Run

Here is the trap that fools beginners: a single week's **sample average** from a handful of mornings does not equal the expectation. Chance streaks push small samples high or low.

The chart below tracks the running sample average across one simulated 15-morning run drawn from our exact shop ledger (`0` through `4` with probabilities `0.30, 0.40, 0.15, 0.10, 0.05`). The first two mornings happened to need `3` and `3` boxes, starting the average at `3.00`, far above `1.2`. Toggle between **line** and **bar**, and press **Run** to redraw the chart in R.

::widget chart-plotter {"data":[{"x":1,"y":3},{"x":2,"y":3},{"x":3,"y":2.33},{"x":4,"y":2.25},{"x":5,"y":1.8},{"x":6,"y":1.5},{"x":7,"y":1.57},{"x":8,"y":1.5},{"x":9,"y":1.33},{"x":10,"y":1.4},{"x":11,"y":1.27},{"x":12,"y":1.33},{"x":13,"y":1.46},{"x":14,"y":1.43},{"x":15,"y":1.33}], "geoms":["line","bar"], "x":"morning", "y":"running_avg"}

Notice how after 15 mornings the average has drifted down to `1.33`, much closer to `1.2` than day 2 was, though still slightly bumpy because 15 mornings is still a finite sample.

=== step === concept
## Same Expectation, Very Different Days

Expectation tells us the balance point, not how wild the swings are. Imagine two packing benches that handle the same `0, 1, 2, 3, 4` counts:

- **Bench A** has probabilities `0.05, 0.20, 0.50, 0.20, 0.05`. Most mornings cluster right around `2`.
- **Bench B** has probabilities `0.35, 0.05, 0.20, 0.05, 0.35`. Most mornings swing to the extremes, `0` or `4`.

Both benches are symmetric around `2`, so both balance at the exact same expectation, `E = 2.0`. Yet planning foam wrap for Bench B feels completely different from planning for Bench A.

<img src="www/lesson-diagrams/What-a-Random-Variable-Really-Is/expectation-and-spread.svg" alt="Two aligned bar charts on the same 0 to 4 scale comparing Bench A (steady: E = 2.0, Var = 0.80, SD = 0.89) and Bench B (wide swings: E = 2.0, Var = 2.90, SD = 1.70), both balancing on a fulcrum at 2.0" class="lesson-diagram">

To separate a steady bench from a wildly swinging bench, we need a second summary number that measures how far outcomes scatter from the expectation.

=== step === quiz
## Why Not Just Add the Gaps?

Suppose we measure each outcome's gap from Bench A's expectation (`boxes - 2`), weight each gap by Bench A's probabilities (`0.05, 0.20, 0.50, 0.20, 0.05`), and add them up. What does R print?

::predict {"correct":2, "gate":true, "code":"boxes <- c(0, 1, 2, 3, 4)\nprob_a <- c(0.05, 0.20, 0.50, 0.20, 0.05)\nsum(prob_a * (boxes - 2))", "ok":"Exactly right. Negative gaps below 2 and positive gaps above 2 balance out and cancel to 0.", "no":"Check the signs of (boxes - 2): values below 2 give negative gaps, and values above 2 give positive gaps."}
- -0.8
- 0
- 0.8
- 2
::hint Remember that Bench A is symmetric around 2: 0 is 2 below, and 4 is 2 above, with the same probability.
::hint Negative weighted gaps and positive weighted gaps around the expectation always add up to the same total in opposite directions.

=== step === concept
## Squaring the Gaps: Variance and Standard Deviation

Adding raw signed gaps always cancels to `0`, which hides all the scatter. Squaring every gap with `(boxes - 2)^2` solves two problems at once: every negative gap becomes positive, and big swings count much harder than tiny ones (`2^2 = 4` vs `1^2 = 1`).

The probability-weighted average of those squared gaps is the **variance**: `sum(prob * (boxes - expected)^2)`. One catch: variance is measured in *squared boxes*, which is awkward to picture. Taking `sqrt()` brings the spread right back to plain boxes, giving the **standard deviation**.

```r
# Compute variance and standard deviation for Bench A and Bench B
boxes  <- c(0, 1, 2, 3, 4)
prob_a <- c(0.05, 0.20, 0.50, 0.20, 0.05)
prob_b <- c(0.35, 0.05, 0.20, 0.05, 0.35)

var_a <- sum(prob_a * (boxes - 2)^2)
var_b <- sum(prob_b * (boxes - 2)^2)
c(var_a = var_a, sd_a = sqrt(var_a), var_b = var_b, sd_b = sqrt(var_b))
#>     var_a      sd_a     var_b      sd_b 
#> 0.8000000 0.8944272 2.9000000 1.7029386 
```

Both benches average `2.0` boxes, yet Bench B's variance (`2.90`) is more than three times Bench A's (`0.80`), giving a standard deviation of about `1.70` boxes versus `0.89` boxes. That single gap explains why Bench B needs much more spare padding on hand.

::prose-only this step builds directly on the Bench A vs Bench B bar diagram shown two slides earlier

=== step === quiz
## Spot the True Statements

Imagine a packing bench with an expectation of `2.0` boxes and a standard deviation of `1.70` boxes. Select **all** statements that are true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Expectation alone misses spread, and taking the square root returns variance to plain boxes.", "no":"Re-check both false statements: expectation is a long-run average, and squaring prevents cancellation."}
- Two benches can share the same expectation of 2.0 yet have very different spreads.
- An expectation of 2.0 guarantees every single morning will need exactly 2 boxes.
- Standard deviation puts the spread back into plain boxes instead of squared boxes.
- Squaring the gaps makes negative misses cancel out positive misses.
::hint Remember Bench A and Bench B from the diagram: did they have the same expectation?
::hint Check what squaring a negative number like -2 produces.

=== step === concept
## Back to the Morning Ledger

Let us finish the shop's original asymmetric morning ledger (`0.30, 0.40, 0.15, 0.10, 0.05`) by computing its expectation, variance, and standard deviation together, and comparing its expectation against the sample average of the first 5 simulated mornings (`3, 3, 1, 2, 0`).

```r
# Summarize the morning ledger and compare with a 5-morning sample average
boxes <- c(0, 1, 2, 3, 4)
prob  <- c(0.30, 0.40, 0.15, 0.10, 0.05)

expected_boxes <- sum(boxes * prob)
var_boxes      <- sum(prob * (boxes - expected_boxes)^2)
sd_boxes       <- sqrt(var_boxes)
c(expected = expected_boxes, variance = var_boxes, sd = sd_boxes)
#> expected variance       sd 
#> 1.200000 1.260000 1.122497 

first_five <- c(3, 3, 1, 2, 0)
mean(first_five)
#> [1] 1.8
```

Notice the habit worth keeping: use `mean()` when you have raw observed mornings like `first_five`. When you have a probability table, always weight by `prob` using `sum(boxes * prob)` and `sum(prob * (boxes - expected_boxes)^2)` instead of applying `mean()` to `boxes` alone.

::prose-only this step applies the variance formula to the shop ledger and contrasts it with a 5-number sample vector

=== step === quiz
## Match Each Piece to Its Job

Click a left-side R expression, then click its matching plain-English job on the right.

::match {"gate":true, "prompt":"Connect each R expression to what it measures.", "pairs":[["sum(boxes * prob)","Expectation: long-run balance point"],["mean(first_five)","Sample average of recorded mornings"],["sum(prob * (boxes - expected_boxes)^2)","Variance: weighted average squared gap"],["sqrt(var_boxes)","Standard deviation: spread in plain boxes"]], "ok":"Every piece matched. You can read and write all three summaries cleanly in R.", "no":"Check which expression uses raw observed data, which one squares the gaps, and which one takes the square root."}
::hint Only one expression uses first_five (raw recorded mornings instead of probabilities).
::hint Look for ^2 to spot variance and sqrt() to spot standard deviation.

=== step === tryit
## Your Turn: Evening Express Shelf

The nursery also packs an evening express shelf that needs `0, 1, 2, or 3` extra-padding boxes per batch with probabilities `0.10, 0.50, 0.30, 0.10`.

Using the `shelf` and `p` vectors provided below:

1. Compute the **expectation** with `sum()` and store it in a variable.
2. Compute the **variance** as the probability-weighted sum of squared gaps around that expectation.
3. Compute the **standard deviation** with `sqrt()`.
4. Print all three results so you can inspect them.

```r
# Compute expectation, variance, and standard deviation for the evening shelf
shelf <- c(0, 1, 2, 3)
p     <- c(0.10, 0.50, 0.30, 0.10)

# Add your calculations below
```

::check {"regex":"(?=[\\s\\S]*sum\\s*[(]\\s*(?:shelf\\s*[*]\\s*p|p\\s*[*]\\s*shelf)\\s*[)])(?=[\\s\\S]*sum\\s*[(]\\s*(?:p\\s*[*]\\s*[(](?:[^()]|[(][^()]*[)])*-(?:[^()]|[(][^()]*[)])*[)]\\s*(?:\\^|[*][*])\\s*2|[(](?:[^()]|[(][^()]*[)])*-(?:[^()]|[(][^()]*[)])*[)]\\s*(?:\\^|[*][*])\\s*2\\s*[*]\\s*p)\\s*[)])(?=[\\s\\S]*sqrt\\s*[(])", "gate":true, "ok":"Nice work. Your R code computes expectation (1.4), variance (0.64), and standard deviation (0.8) directly from the probability table.", "no":"Make sure your code multiplies outcomes by probabilities inside sum() for expectation, multiplies p by the squared gap from that expectation inside sum() for variance, and uses sqrt() for standard deviation."}
::hint Start by saving the weighted average of shelf and p into a variable such as ev.
::hint Next, subtract that expectation from shelf, square the gaps with ^2, multiply by p inside sum(), and finish with sqrt() on the variance.
::solution
```r
# Compute expectation, variance, and standard deviation for the evening shelf
shelf <- c(0, 1, 2, 3)
p     <- c(0.10, 0.50, 0.30, 0.10)

ev <- sum(shelf * p)
vr <- sum(p * (shelf - ev)^2)
sd_shelf <- sqrt(vr)
c(expected = ev, variance = vr, sd = sd_shelf)
#> expected variance       sd 
#>     1.40     0.64     0.80 
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [OpenStax Introductory Statistics 2e: Mean or Expected Value and Standard Deviation](https://openstax.org/books/introductory-statistics-2e/pages/4-2-mean-or-expected-value-and-standard-deviation)
- [Seeing Theory, Brown University: Basic Probability](https://seeing-theory.brown.edu/basic-probability/index.html)
- [OpenIntro Statistics (4th Edition)](https://www.openintro.org/book/os/)
- [R Documentation: sum()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sum.html)

=== step === complete
## Ready for Named Distributions

You can now turn an everyday uncertain situation into a **random variable**, tell discrete counts apart from continuous measurements, and compute **expectation**, **variance**, and **standard deviation** directly in R. You also know why a single sample average bounces around the long-run expectation and why two rules with the exact same average can behave very differently once you inspect their spread.

Next, you will meet the four named probability distributions that everyday statistical inference runs on.
