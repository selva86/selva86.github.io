---
title: "Regression Modeling Lesson 1: OLS Regression from Scratch"
description: "Build ordinary least squares from residuals, closed-form formulas, matrix normal equations, and R-squared using base R and a print-shop example."
post_type: LESSON
catalog_blurb: "Compute the exact least-squares line using closed-form formulas and matrices."
curriculum_id: "6.20.1"
course_id: "ds-regression"
course_title: "Regression Modeling in R"
course_lesson: "1"
course_total: "8"
course_landing: "R-Regression-Modeling-Course.html"
course_prev: ""
course_next: "Regression-Assumptions-and-Residuals.html"
lesson_access: "free"
difficulty: "intermediate"
target_minutes: "15"
webr: true
mathjax: false
---

=== step === cover
## OLS Regression from Scratch

<img src="www/lesson-scenes/OLS-Regression-from-Scratch.webp" alt="A single emerald bound booklet resting beside a stack of blank kraft paper on the left, contrasted against a tall stack of emerald bound booklets beside a mechanical stopwatch with an amber time wedge on the right" class="lesson-scene-img">

Maya runs a neighborhood print shop that binds 20-page booklets, and rush customers always ask how long their order will take before she presses Start. Yesterday she timed six completed jobs: a 1-booklet order took **3.0 minutes**, while a 7-booklet order took **6.5 minutes**.

Her old habit is quoting the average job time, **4.6 minutes**, for every order, which misses both jobs by more than 1.5 minutes. A coworker suggests a quick rule instead: 1 minute of setup plus 1 minute per booklet, predicting **2.0 minutes** for 1 booklet and **8.0 minutes** for 7 booklets, missing both ends by a full minute or more.

How do you find the single straight line that fits all six timed jobs best, and be sure no other line can beat it?

=== step === concept
## Meet the Six Timed Print Jobs

Before choosing a rule, lay out the six timed jobs side by side. Each job records how many booklets were ordered (`booklets`, our input `x`) and how many minutes it took from setup to finish (`minutes`, our outcome `y`).

| Job | Booklets (`x`) | Minutes (`y`) |
| --- | --- | --- |
| 1 | 1 | 3.0 |
| 2 | 2 | 2.6 |
| 3 | 3 | 4.0 |
| 4 | 5 | 4.7 |
| 5 | 6 | 6.8 |
| 6 | 7 | 6.5 |

Bigger orders generally take longer, though small bumps from paper reloads and ink checks keep the dots from sitting on one exact line.

```r
# Store the six print-shop jobs and check their averages
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
mean(booklets)
#> [1] 4
mean(minutes)
#> [1] 4.6
```

The typical order is 4 booklets and 4.6 minutes. To compare Maya's flat average against her coworker's rule, we first need a fair way to measure how far a line misses each job.

=== step === concept
## Measuring Each Miss: The Residual

Zoom in on Job 6: 7 booklets, which actually took 6.5 minutes. Her coworker's rule (`1.0 + 1.0 * booklets`) predicts 8.0 minutes, so the prediction runs 1.5 minutes too high.

That signed vertical gap is called a **residual**: `e_i = y_i - y_hat_i` (actual minus predicted), where `_i` indexes the job (`1` to `6`) and `y_hat` marks the predicted time. Positive means slower than predicted; negative means faster.

Compute all six residuals for the coworker's quick guess in R:

```r
# Compute residuals for the coworker rule: 1.0 + 1.0 * booklets
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
guess_pred <- 1.0 + 1.0 * booklets
e_guess <- minutes - guess_pred
e_guess
#> [1]  1.0 -0.4  0.0 -1.3 -0.2 -1.5
sum(e_guess)
#> [1] -2.4
```

Summed across all 6 jobs, `-2.4` means the coworker's rule predicts 2.4 minutes too high in total. Five of the six predictions miss, and Jobs 4 and 6 are off by more than a minute.

=== step === quiz
## Check: Sign of a Residual

Use `actual - predicted` to find the residual for Job 2 (2 booklets, actual 2.6 min) against the coworker rule `1.0 + 1.0x` (predicted 3.0 min).

::predict {"correct":1, "gate":true, "code":"y <- 2.6; y_hat <- 3.0; y - y_hat", "ok":"Exact. Because Job 2 finished faster than the coworker rule predicted (2.6 vs 3.0 minutes), the residual is -0.4 minutes.", "no":"Remember the order: actual minus predicted (y - y_hat). When a job finishes below the line, the residual is negative."}
- -0.4
- 0.4
- 5.6
::hint Compare 2.6 to 3.0: did the actual job finish faster or slower than the coworker rule predicted?
::hint Subtract in the order y - y_hat, keeping the minus sign.

=== step === concept
## Why Raw Residual Sums Cancel Out

You might be tempted to score a line by adding its raw residuals. Watch what happens with Maya's flat average line (always quoting 4.6 minutes):

```r
# Print each raw residual from the flat mean, then sum them
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
e_mean <- minutes - mean(minutes)
e_mean
#> [1] -1.6 -2.0 -0.6  0.1  2.2  1.9
round(sum(e_mean), 10)
#> [1] 0
```

Look at those six residuals: `-1.6`, `-2.0`, `-0.6`, `0.1`, `2.2`, and `1.9`. Summing raw residuals fails because positive and negative signs cancel out (`sum(e_mean) = 0`, after rounding trims a tiny computer decimal leftover), hiding big misses in both directions.

Even if you drop signs with absolute values, big misses scale only proportionally, whereas a big miss on a rush quote hurts Maya far more than a tiny bump. Squaring turns `0.5` into `0.25` and jumps a 3x bigger miss (`1.5`) 9x higher to `2.25`.

=== step === concept
## Squaring Into SSE and Defining OLS

Squaring every residual makes every miss non-negative (`(-2)^2 = 4, 0^2 = 0`) and penalizes large misses harder. Adding those squared misses gives the **Sum of Squared Errors (SSE)** (in `min^2`): `SSE = sum((y - y_hat)^2)`.

**Ordinary Least Squares (OLS)** chooses the straight line `y_hat = a + b * x`, where `a` is the intercept and `b` is the slope, that minimizes `SSE`. Compare Maya's flat average against her coworker's guess in R:

```r
# Compute SSE for the flat mean and coworker rules
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
e_mean <- minutes - mean(minutes)
sse_mean <- sum(e_mean^2)
sse_guess <- sum((minutes - (1.0 + 1.0 * booklets))^2)
c(flat_mean_sse = sse_mean, coworker_guess_sse = sse_guess)
#>      flat_mean_sse coworker_guess_sse 
#>              15.38               5.14 
```

The coworker's rule (`5.14`) already beats Maya's flat average (`15.38`). Next, drag the sliders yourself to hunt for the straight line with the lowest possible `SSE`.

=== step === widget
## Feel Least Squares in Action

Drag the **slope** and **intercept** sliders below to tilt the line through Maya's six jobs. Each vertical residual turns into a literal square whose area is that job's squared error, and the total updates live underneath. Once you have hunted for the lowest score, press **Snap to least squares** to lock onto the exact minimum.

::widget ols-fit {"points":[{"x":1,"y":3.0},{"x":2,"y":2.6},{"x":3,"y":4.0},{"x":5,"y":4.7},{"x":6,"y":6.8},{"x":7,"y":6.5}]}

Notice where the line lands: `intercept = 1.80`, `slope = 0.70`, and `SSE = 1.66`. Every tiny nudge away from that pair grows the total area of all six squares and pushes `SSE` back up.

=== step === quiz
## Check: Penalty of a Bigger Miss

On Job 6 (7 booklets), the coworker's rule predicted 8.0 minutes when the job took 6.5 minutes, a miss of 1.5 minutes. Slide to the exact amount that one job adds to SSE.

::slider-guess {"gate":true, "min":0, "max":5, "step":0.05, "start":1.5, "answer":2.25, "tol":0.1, "label":"Squared error for a 1.5-minute miss", "unit":"min^2", "ok":"Spot on. Squaring turns a 1.5-minute miss into 1.5 squared = 2.25 min^2, nearly half of the coworker rule's entire SSE of 5.14.", "no":"Square the residual: multiply 1.5 by 1.5 rather than leaving it at 1.5 or doubling it."}
::hint SSE sums squared residuals, so compute e^2 = 1.5^2.
::hint 1.5 * 1.5 is between 2.0 and 2.5.

=== step === concept
## Visualizing Residuals as Squares

Freeze the winning line `y_hat = 1.8 + 0.7x` (`SSE = 1.66`) on the scatter plot to see every residual side by side:

<img src="www/lesson-diagrams/OLS-Regression-from-Scratch/residual-and-sse.svg" alt="Scatter plot of the six print-shop jobs showing the fitted line 1.8 plus 0.7x, dashed vertical residual bars for every job, a negative residual of -0.6 minutes on Job 2, and a shaded 0.64 square on Job 5" class="lesson-diagram">

Job 5 (6 booklets, actual 6.8 min; predicted 6.0 min) sits `+0.8` min above the line, so its square adds `0.8^2 = 0.64` to `SSE`. Job 2 (2 booklets, actual 2.6 min; predicted 3.2 min) sits `-0.6` min below, adding `(-0.6)^2 = 0.36`.

=== step === concept
## Centering Each Job Around the Means

Dragging sliders builds intuition, but you do not have to guess. Because `SSE` forms a smooth bowl in `a` and `b`, its lowest point occurs where the rate of change of `SSE` with respect to both `a` and `b` equals zero.

We skip the calculus algebra here and jump straight to the deviations used in the final formula. Subtract `x_bar = 4` (mean `booklets`) and `y_bar = 4.6` (mean `minutes`) from every job:

| Job | `x` (`booklets`) | `y` (`minutes`) | `x - x_bar` | `y - y_bar` |
| --- | --- | --- | --- | --- |
| 1 | 1 | 3.0 | -3 | -1.6 |
| 2 | 2 | 2.6 | -2 | -2.0 |
| 3 | 3 | 4.0 | -1 | -0.6 |
| 4 | 5 | 4.7 | 1 | 0.1 |
| 5 | 6 | 6.8 | 2 | 2.2 |
| 6 | 7 | 6.5 | 3 | 1.9 |
| **Sum** | **24** | **27.6** | **0** | **0.0** |

The signed distances `x - x_bar` and `y - y_bar` are **centered deviations**. Because positive and negative offsets around a mean always balance, both deviation columns sum to `0` (`0` and `0.0`).

=== step === concept
## Paired Products and Spread in x

Keep those centered deviations beside the two columns the slope formula needs next: their product `(x - x_bar)(y - y_bar)` and the squared `x` deviation `(x - x_bar)^2`:

| Job | `x - x_bar` | `y - y_bar` | `(x - x_bar)(y - y_bar)` | `(x - x_bar)^2` |
| --- | --- | --- | --- | --- |
| 1 | -3 | -1.6 | 4.8 | 9 |
| 2 | -2 | -2.0 | 4.0 | 4 |
| 3 | -1 | -0.6 | 0.6 | 1 |
| 4 | 1 | 0.1 | 0.1 | 1 |
| 5 | 2 | 2.2 | 4.4 | 4 |
| 6 | 3 | 1.9 | 5.7 | 9 |
| **Sum** | **0** | **0.0** | **19.6** | **28** |

The paired products sum to `19.6`, measuring how `x` and `y` move together. Big, slow orders (Jobs 4 to 6: positive times positive) add positively. Small, fast orders (Jobs 1 to 3: negative times negative, such as `(-3) * (-1.6) = +4.8` on Job 1) also add positively.

The squared `x` deviations sum to `28` (`9 + 4 + 1 + 1 + 4 + 9 = 28`), measuring spread in `booklets`.

=== step === quiz
## Check: Why Small, Fast Orders Add Positive Products

Job 1 (`1` booklet, `3.0` minutes) sits below both sample means (`x_bar = 4`, `y_bar = 4.6`), yet it contributes `+4.8` to the product sum `19.6`. Why is its product positive?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Both deviations are negative (-3 booklets and -1.6 minutes), and negative times negative gives +4.8, pushing the slope positive, consistent with smaller orders taking less time.", "no":"Look at the signs of both centered deviations for Job 1: 1 - 4 is -3, and 3.0 - 4.6 is -1.6. Remember what happens when you multiply two negative numbers."}
- Because that column wraps each product in absolute value before adding.
- Because both deviations are negative (`-3` and `-1.6`), and their product is positive, pushing the slope positive, consistent with smaller orders taking less time.
- Because Job 1 is multiplied by `(x - x_bar)^2`, which is always positive.
::hint Check the signs of `x - x_bar` and `y - y_bar` for Job 1 in the table you just saw.
::hint Subtract `4` from `1` and `4.6` from `3.0`, then multiply those two signed numbers together.

=== step === concept
## The Closed-Form Slope Formula

Solving the zero-rate-of-change conditions gives a simple verbal rule: the slope equals the co-movement of `x` and `y` divided by the spread in `x`.

From our deviation table, the paired products sum to `19.6` (`booklet * min`) and the squared `x` deviations sum to `28` (`booklet^2`). Dividing those two totals cancels one `booklet` unit (`booklet * min / booklet^2 = min / booklet`), giving `19.6 / 28 = 0.7 min/booklet`.

In formula form, that exact least-squares slope is:

- **Slope:** `b = sum((x - x_bar) * (y - y_bar)) / sum((x - x_bar)^2) = 19.6 / 28 = 0.7 min/booklet`

=== step === concept
## Anchoring the Intercept and Checking in R

For any slope `b`, shifting the line vertically until the average residual equals zero minimizes `SSE` (the zero-rate-of-change result for `a`). Writing `mean(y - (a + b * x)) = 0` rearranges straight to `a + b * x_bar = y_bar`.

That forces the line through the center point `(x_bar, y_bar) = (4, 4.6)`, locking in the intercept:

- **Intercept:** `a = y_bar - b * x_bar = 4.6 - 0.7 * 4 = 1.8 min` (check: `1.8 + 0.7 * 4 = 4.6`)

In R below, `_hat` marks a sample estimate computed from our six jobs (`b_hat` for the slope, `a_hat` for the intercept). Compute `num`, `den`, `b_hat`, `a_hat`, and the resulting `SSE`:

```r
# Compute exact closed-form OLS slope, intercept, and SSE
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
x_bar <- mean(booklets)
y_bar <- mean(minutes)
num <- sum((booklets - x_bar) * (minutes - y_bar))
den <- sum((booklets - x_bar)^2)
b_hat <- num / den
a_hat <- y_bar - b_hat * x_bar
sse <- sum((minutes - (a_hat + b_hat * booklets))^2)
c(num = num, den = den, intercept = a_hat, slope = b_hat, SSE = sse)
#>       num       den intercept     slope       SSE 
#>     19.60     28.00      1.80      0.70      1.66 
```

Numerator `19.6` divided by denominator `28` gives `0.7` minutes per booklet, and `4.6 - 0.7 * 4` gives `1.8` minutes. Notice `SSE = 1.66` matches the exact minimum from the interactive widget.

=== step === quiz
## Check: Anchor of the OLS Line

Complete the rule connecting the two closed-form OLS equations.

::fill-blank {"gate":true, "prompt":"The OLS line always passes through the sample ___ of x and y, and its slope divides their paired deviations by the squared deviations of ___.", "blanks":["means","x"], "bank":["means","x","y","medians"], "ok":"Exactly right. Anchoring at (x_bar, y_bar) guarantees zero net residual, and dividing by sum((x - x_bar)^2) gives units of y per unit of x.", "no":"Check a = y_bar - b times x_bar for the anchor point, and check which variable sits in the denominator of b."}
::hint When x equals x_bar, a + b * x_bar simplifies straight to y_bar.
::hint A slope measures change in y per one-unit change in x, so the squared spread of x belongs on the bottom.

=== step === tryit
## Try It: Compute the Closed-Form Slope and Intercept

Fill in the two `____` blanks using `booklets`, `minutes`, `x_bar`, and `y_bar` to compute the exact closed-form OLS slope (`b_hat`) and intercept (`a_hat`). Run the code to confirm you get `1.8` and `0.7`.

```r
# Complete the closed-form OLS formulas
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
x_bar <- mean(booklets)
y_bar <- mean(minutes)
b_hat <- ____
a_hat <- ____
c(intercept = a_hat, slope = b_hat)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:b_hat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_hat[ \\t]*(?:<-|=)(?![=])|a_hat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a_hat[ \\t]*(?:<-|=)(?![=])|num[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*num[ \\t]*(?:<-|=)(?![=])|den[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*den[ \\t]*(?:<-|=)(?![=])|a_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb_hat\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_hat[ \\t]*(?:<-|=)(?![=])|b_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnum\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*num[ \\t]*(?:<-|=)(?![=])|b_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bden\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*den[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:num|sum *[(] *(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)]|[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)] *\\* *[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)]|[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)] *\\* *[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *[)])|[(] *(?:num|sum *[(] *(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)]|[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)] *\\* *[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)]|[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)] *\\* *[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *[)]) *[)]) */ *(?:(?:den|sum *[(] *(?:(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *(?:\\^|\\*\\*) *2|[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]) *[)])|[(] *(?:den|sum *[(] *(?:(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *(?:\\^|\\*\\*) *2|[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]) *[)]) *[)])|[(] *(?:sum *[(] *(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)]|[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)] *\\* *[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)]|[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)] *\\* *[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *[)] */ *sum *[(] *(?:(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *(?:\\^|\\*\\*) *2|[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]) *[)]|(?:num|[(] *num *[)]) */ *(?:den|[(] *den *[)])|(?:cov *[(] *(?:booklets *, *minutes|minutes *, *booklets) *[)]|[(] *cov *[(] *(?:booklets *, *minutes|minutes *, *booklets) *[)] *[)]) */ *(?:var *[(] *booklets *[)]|[(] *var *[(] *booklets *[)] *[)])) *[)]|(?:cov *[(] *(?:booklets *, *minutes|minutes *, *booklets) *[)]|[(] *cov *[(] *(?:booklets *, *minutes|minutes *, *booklets) *[)] *[)]) */ *(?:var *[(] *booklets *[)]|[(] *var *[(] *booklets *[)] *[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:y_bar|mean[(]minutes[)]) *- *(?:(?:b_hat *\\* *(?:x_bar|mean[(]booklets[)])|(?:x_bar|mean[(]booklets[)]) *\\* *b_hat)|[(] *(?:b_hat *\\* *(?:x_bar|mean[(]booklets[)])|(?:x_bar|mean[(]booklets[)]) *\\* *b_hat) *[)])|[(][ \\t]*(?:(?:y_bar|mean[(]minutes[)]) *- *(?:(?:b_hat *\\* *(?:x_bar|mean[(]booklets[)])|(?:x_bar|mean[(]booklets[)]) *\\* *b_hat)|[(] *(?:b_hat *\\* *(?:x_bar|mean[(]booklets[)])|(?:x_bar|mean[(]booklets[)]) *\\* *b_hat) *[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?!(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*num[ \\t]*(?:<-|=)[ \\t]*(?:sum *[(] *(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)]|[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)] *\\* *[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)]|[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)] *\\* *[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *[)]|[(] *sum *[(] *(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)]|[(] *minutes *- *(?:y_bar|mean[(]minutes[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)] *\\* *[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)]|[(] *(?:y_bar|mean[(]minutes[)]) *- *minutes *[)] *\\* *[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *[)] *[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n)[^#\\n]*\\bnum\\b)(?!(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*den[ \\t]*(?:<-|=)[ \\t]*(?:sum *[(] *(?:(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *(?:\\^|\\*\\*) *2|[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]) *[)]|[(] *sum *[(] *(?:(?:[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]|[(] *(?:x_bar|mean[(]booklets[)]) *- *booklets *[)]) *(?:\\^|\\*\\*) *2|[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)] *\\* *[(] *booklets *- *(?:x_bar|mean[(]booklets[)]) *[)]) *[)] *[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n)[^#\\n]*\\bden\\b)[\\s\\S]*$", "gate":true, "ok":"Nice work. You derived the exact least-squares intercept (1.8) and slope (0.7) from scratch using base R.", "no":"Check both formulas: b_hat divides sum of (booklets - x_bar) times (minutes - y_bar) by sum of squared (booklets - x_bar), and a_hat subtracts b_hat times x_bar from y_bar."}
::hint Use `sum((booklets - x_bar) * (minutes - y_bar)) / sum((booklets - x_bar)^2)` for `b_hat`.
::hint Once `b_hat` is computed, set `a_hat` to `y_bar` minus `b_hat * x_bar`.
::solution
```r
# Complete the closed-form OLS formulas
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
x_bar <- mean(booklets)
y_bar <- mean(minutes)
b_hat <- sum((booklets - x_bar) * (minutes - y_bar)) / sum((booklets - x_bar)^2)
a_hat <- y_bar - b_hat * x_bar
c(intercept = a_hat, slope = b_hat)
```

=== step === concept
## Interpreting Slope and Intercept in Minutes

Numbers only help Maya schedule jobs when read in print-shop units:

- **Slope (0.7 minutes per booklet):** Each additional booklet adds about `0.7` minutes (`42` seconds) to the expected job duration.
- **Intercept (1.8 minutes):** The line's predicted duration when `booklets = 0`. Here that fits fixed setup time (warming up the press, loading cover stock, checking the proof).

Always check whether `x = 0` sits inside your observed data. Maya only timed 1 to 7 booklets, so the intercept is an extension past the left edge of the scatter - useful when setup makes physical sense, meaningless in datasets where zero cannot happen.

```r
# Predict turnaround time for 4-booklet and 7-booklet orders
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
a_hat <- 1.8
b_hat <- 0.7
pred_4 <- a_hat + b_hat * 4
pred_7 <- a_hat + b_hat * 7
c(pred_4_booklets = pred_4, pred_7_booklets = pred_7, resid_7 = 6.5 - pred_7)
#> pred_4_booklets pred_7_booklets         resid_7 
#>             4.6             6.7            -0.2 
```

For a 7-booklet order, the OLS line predicts 6.7 minutes, putting the timed 6.5 just 0.2 minutes below the line (residual `-0.2`), far closer than the coworker's `1 + 1 * 7 = 8.0`-minute quote. Notice `pred_4_booklets` equals `4.6` (our sample mean `y_bar`) because `4` booklets is the sample mean `x_bar`.

=== step === quiz
## Check: Reading Slope and Intercept

Select every statement that correctly interprets `predicted_minutes = 1.8 + 0.7 * booklets`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Slope tracks the average change per extra booklet, and the intercept describes x = 0 (which lies just outside the 1 to 7 range).", "no":"Re-check which number multiplies booklets (slope = 0.7) and remember a regression line predicts an average, not an exact guarantee for every job."}
- Each extra booklet adds about 0.7 minutes (42 seconds) to the predicted duration.
- Every future 4-booklet order is guaranteed to finish in exactly 4.6 minutes.
- At 0 booklets the line predicts 1.8 minutes, which lies outside the timed 1 to 7 range even though it resembles fixed setup time.
- Adding 0.7 booklets to an order increases the predicted duration by 1.8 minutes.
::hint Multiply `booklets` by `0.7` to see what changes per extra booklet.
::hint Real jobs carry residuals above and below the line, so a line gives an expected time, never a guarantee.

=== step === concept
## Setting Up the Design Matrix X

The one-variable formula works great for one predictor (`booklets`), yet it breaks down as soon as you add paper weight or color pages. Matrix notation handles 1 predictor or 20 with the exact same one-line equation.

Stack a column of `1`s beside `booklets` to build the **design matrix** `X`. Multiplying `X` by a two-number vector `c(a, b)` computes `1 * a + booklets * b` for all six rows at once (for example, Job 6: `1 * 1.8 + 7 * 0.7 = 6.7` min):

| Row | Intercept col | Booklets col |
| --- | --- | --- |
| 1 | 1 | 1 |
| 2 | 1 | 2 |
| 3 | 1 | 3 |
| 4 | 1 | 5 |
| 5 | 1 | 6 |
| 6 | 1 | 7 |

In base R, `cbind(1, booklets)` glues that column of `1`s directly onto the predictor vector:

```r
# Build the 6 x 2 design matrix X and outcome vector y
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
X <- cbind(1, booklets)
y <- minutes
X
#>        booklets
#> [1,] 1        1
#> [2,] 1        2
#> [3,] 1        3
#> [4,] 1        5
#> [5,] 1        6
#> [6,] 1        7
dim(X)
#> [1] 6 2
```

Six rows (one per job), two columns (one for `a`, one for `b`).

=== step === concept
## Two Residual Conditions From X'

Let `beta` be the two-entry vector `c(a, b)` from the previous step. Two base R matrix tools handle the algebra:

- `t(X)`: takes the transpose `X'`, flipping `X` from `6 x 2` to `2 x 6` (row 1 is six `1`s, and row 2 is `booklets`: `1, 2, 3, 5, 6, 7`).
- `%*%`: performs matrix multiplication (never plain `*`, which multiplies cell by cell).

Because `X` is `6 x 2` and no straight line hits all 6 dots, `y - X beta = 0` has no exact solution. Skipping the calculus derivation, multiplying each row of `X'` by the residual vector `e = y - X beta` gives two concrete sums that must equal zero to minimize `SSE`:

- Row 1 of `X'` times `e` gives `sum(1 * e) = 0` (zero overall bias, matching our earlier anchor).
- Row 2 of `X'` times `e` gives `sum(x * e) = 0` (no leftover linear trend with `booklets`; otherwise tilting the slope would cut `SSE`).

=== step === quiz
## Check: Shape of the Transposed Matrix X'

Our design matrix `X` has `6` rows (one per job) and `2` columns (`1`s and `booklets`). What shape does `t(X)` (`X'`) have?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Transposing swaps rows and columns, turning the 6 x 2 design matrix into a 2 x 6 matrix whose two rows multiply the 6-entry residual vector e.", "no":"Transposing flips rows into columns and columns into rows, so a 6 x 2 matrix becomes 2 x 6."}
- `2 x 6` (2 rows, 6 columns)
- `6 x 2` (6 rows, 2 columns)
- `2 x 2` (2 rows, 2 columns)
::hint `t(X)` turns each column of `X` into a row.
::hint `X` has 2 columns and 6 rows, so `t(X)` has 2 rows and 6 columns.

=== step === concept
## Turning Residuals Into a Square System

::prose-only derives the 2 x 2 normal-equation matrix identity from X' e = 0 in two concise algebraic steps

Written together in matrix form, those two residual checks (`sum(1 * e) = 0` and `sum(x * e) = 0`) are `X' e = X'(y - X beta) = 0`.

Distributing `X'` gives `X'y - X'X beta = 0`, which rearranges straight to `X'X beta = X'y`. Because `X'` is `2 x 6`, `X` is `6 x 2`, and `y` is `6 x 1`, the matrix shapes collapse cleanly:

- `X'X` is `(2 x 6)` by `(6 x 2)` = a square `2 x 2` matrix.
- `X'y` is `(2 x 6)` by `(6 x 1)` = a `2 x 1` column.

=== step === concept
## Building XtX and Xty in Base R

Compute the `2 x 2` matrix `XtX` and the `2 x 1` column `Xty` in base R:

```r
# Compute X'X and X'y from the design matrix X and outcome y
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
X <- cbind(1, booklets)
y <- minutes
XtX <- t(X) %*% X
Xty <- t(X) %*% y
XtX
#>             booklets
#>           6       24
#> booklets 24      124
Xty
#>           [,1]
#>           27.6
#> booklets 130.0
```

Column 1 of `X` is all `1`s and column 2 is `booklets`, so row-by-column dot products produce five plain sums:

- In `XtX`: `sum(1 * 1) = 6` (top-left, `n = 6` jobs), `sum(1 * x) = 24` (both off-diagonal entries), and `sum(x * x) = 124` (bottom-right).
- In `Xty`: `sum(1 * y) = 27.6` (top) and `sum(x * y) = 130.0` (bottom).

=== step === quiz
## Check: Reading One Entry of XtX

In `XtX <- t(X) %*% X`, the bottom-right entry is `124`. Which sum does `124` represent?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Row 2 of t(X) and column 2 of X both hold booklets, giving sum(x^2) = 1^2 + 2^2 + 3^2 + 5^2 + 6^2 + 7^2 = 124 (whereas sum(x) = 24 and sum(xy) = 130.0).", "no":"Match row 2 of t(X) with column 2 of X: both hold the booklets vector (1, 2, 3, 5, 6, 7), not the column of ones or minutes."}
- `sum(x)`, the sum of the `booklets` column alone.
- `sum(x^2)`, the sum of squared `booklets` values.
- `sum(x * y)`, the sum of `booklets` times `minutes`.
::hint Both row 2 of `t(X)` and column 2 of `X` hold `booklets`, not the column of `1`s or `minutes`.
::hint Matrix multiplication pairs row 2 (`booklets`) with column 2 (`booklets`), squaring each entry before summing.

=== step === concept
## Reading the Normal Equations

Writing out `XtX %*% c(a, b) = Xty` with our `2 x 2` matrix (`6, 24` over `24, 124`) and `2 x 1` column (`27.6` over `130.0`) gives two concrete equations in `a` and `b`:

- **Row 1** (`n * a + sum(x) * b = sum(y)`): `6a + 24b = 27.6`
- **Row 2** (`sum(x) * a + sum(x^2) * b = sum(x * y)`): `24a + 124b = 130.0`

Both come directly from minimizing `SSE` (setting its rate of change in `a` and `b` to zero), and each rearranges into a plain check on the residuals `e = y - (a + b * x)`:

- **Row 1** rearranges to `sum(y - (a + b * x)) = 0`: the residuals sum to `0` (no overall bias up or down).
- **Row 2** rearranges to `sum(x * (y - (a + b * x))) = 0`: the residuals carry no leftover linear trend with `x`.

Mathematicians call that pair of equations the **normal equations**, written compactly as `X'X beta = X'y`.

=== step === concept
## Solving for beta_hat with solve()

When `X'X` is invertible (here, because `booklets` is not constant), multiplying both sides of `X'X beta = X'y` on the left by `(X'X)^(-1)` isolates the OLS estimate:

`beta_hat = (X'X)^(-1) X'y`

In base R, `solve(XtX)` computes the matrix inverse `(X'X)^(-1)`, and `%*%` multiplies that inverse by `Xty`:

```r
# Solve beta_hat = (X'X)^(-1) X'y in base R
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
X <- cbind(1, booklets)
y <- minutes
XtX <- t(X) %*% X
Xty <- t(X) %*% y
beta_hat <- solve(XtX) %*% Xty
beta_hat
#>          [,1]
#>           1.8
#> booklets  0.7
```

Solving gives the 2 x 1 column `(1.8, 0.7)`, identical to the closed-form one-variable formulas. R's `lm()` avoids forming the inverse directly and uses a more numerically stable matrix method under the hood, yet both solve the exact same least-squares problem.

=== step === quiz
## Check: Matrix Math to Base R

Match each piece of `(X'X)^(-1) X'y` to the base R expression that computes it.

::match {"gate":true, "prompt":"Pair each matrix piece with its base R expression.", "pairs":[["Transpose X'","t(X)"],["Inverse of X'X","solve(t(X) %*% X)"],["Column of ones for intercept","cbind(1, booklets)"],["Product X'y","t(X) %*% y"]], "ok":"Clean sweep. You mapped every piece of the normal equations to its exact base R code.", "no":"Check the operator roles: t() flips rows and columns, the matrix-multiply operator combines matrices, cbind() stacks columns, and solve() inverts a square matrix."}
::hint `t()` stands for transpose, and `%*%` is R's matrix-multiply operator.
::hint Calling `solve()` with a single square matrix returns its inverse.

=== step === concept
## Fitting the Same Line with lm()

R's built-in `lm()` function finds the exact line you just built twice by hand. Here `coef(fit)` extracts the fitted intercept and slope, while `residuals(fit)` returns the six residuals:

```r
# Fit the same line with lm() and inspect coefficients and SSE
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
fit <- lm(minutes ~ booklets)
coef(fit)
#> (Intercept)    booklets 
#>         1.8         0.7 
sum(residuals(fit)^2)
#> [1] 1.66
```

Read those printed numbers in print-shop units: the intercept is `1.8` minutes, the slope is `0.7` minutes per booklet, and squaring and summing the six residuals gives `SSE = 1.66`.

=== step === concept
## Checking All Three Methods Match

Compare the one-variable formulas, the matrix normal equations, and `lm()` side by side. Calling `unname()` and `as.numeric()` strips labels and matrix dimensions, and `all.equal()` checks agreement without tripping over tiny floating-point rounding like `==` can:

```r
# Verify one-variable OLS, normal equations, and lm() all agree
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
x_bar <- mean(booklets)
y_bar <- mean(minutes)
b_hat <- sum((booklets - x_bar) * (minutes - y_bar)) / sum((booklets - x_bar)^2)
a_hat <- y_bar - b_hat * x_bar
X <- cbind(1, booklets)
beta_hat <- solve(t(X) %*% X) %*% t(X) %*% minutes
fit <- lm(minutes ~ booklets)
all.equal(unname(coef(fit)), c(a_hat, b_hat))
#> [1] TRUE
all.equal(unname(coef(fit)), as.numeric(beta_hat))
#> [1] TRUE
```

Both `TRUE` lines confirm every method lands on the exact same line: `lm()` matches the one-variable formula (`c(a_hat, b_hat)`) and the matrix solution (`beta_hat`).

=== step === tryit
## Try It: Solve the Normal Equations and Verify lm()

Complete the two `____` blanks to compute `beta_hat` using `solve()`, `t()`, and `%*%`, and fit the same model with `lm()`. Run the block to see `all.equal()` return `TRUE`.

```r
# Solve the normal equations and confirm with lm()
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
X <- cbind(1, booklets)
y <- minutes
beta_hat <- ____
fit <- ____
all.equal(as.numeric(beta_hat), unname(coef(fit)))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:beta_hat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*beta_hat[ \\t]*(?:<-|=)(?![=])|fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])|XtX[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*XtX[ \\t]*(?:<-|=)(?![=])|Xty[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*Xty[ \\t]*(?:<-|=)(?![=])|beta_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bXtX\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*XtX[ \\t]*(?:<-|=)(?![=])|beta_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bXty\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*Xty[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*beta_hat[ \\t]*(?:<-|=)[ \\t]*(?:solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)[ \\t]*[)])|[(][ \\t]*solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*,[ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)[ \\t]*[)])|[(][ \\t]*solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*[)][ \\t]*%\\*%[ \\t]*t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|solve[ \\t]*[(][ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|XtX)[ \\t]*[)])[ \\t]*,[ \\t]*(?:(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)|[(][ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|Xty)[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:y|minutes)[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*booklets|booklets[ \\t]*\\+[ \\t]*1|booklets)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?!(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*XtX[ \\t]*(?:<-|=)[ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|[(][ \\t]*t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n)[^#\\n]*\\bXtX\\b)(?!(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*Xty[ \\t]*(?:<-|=)[ \\t]*(?:t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)|[(][ \\t]*t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*(?:y|minutes)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n)[^#\\n]*\\bXty\\b)[\\s\\S]*$", "gate":true, "ok":"Exact match. Both the matrix normal equations and lm() return c(1.8, 0.7).", "no":"Use the matrix-multiply operator from Hint 1 inside solve() to invert X'X and multiply by X'y, then fit lm(minutes ~ booklets)."}
::hint Start `beta_hat` with `solve(t(X) %*% X)` and multiply on the right by `t(X) %*% y`.
::hint Put the outcome (`minutes` or `y`) on the left side of `~` inside `lm()`.
::solution
```r
# Solve the normal equations and confirm with lm()
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
X <- cbind(1, booklets)
y <- minutes
beta_hat <- solve(t(X) %*% X) %*% t(X) %*% y
fit <- lm(minutes ~ booklets)
all.equal(as.numeric(beta_hat), unname(coef(fit)))
```

=== step === concept
## How Much Better Than Guessing? R-Squared

You now know `SSE = 1.66 min^2` is the smallest squared error any straight line can achieve on Maya's data. On its own, though, `1.66` depends on the unit: convert those same jobs from minutes to seconds and `SSE` jumps to `5,976 sec^2` (3,600 times bigger, since `60^2 = 3,600`) without changing the fit at all.

To get a unit-free score, compare `SSE` against Maya's simplest baseline: always quoting the average time `4.6` minutes while ignoring `booklets`. That baseline's squared error is the **Total Sum of Squares (SST)**: `SST = sum((y - y_bar)^2) = 15.38`.

<img src="www/lesson-diagrams/OLS-Regression-from-Scratch/sse-vs-sst.svg" alt="Side-by-side plots of the same six jobs comparing the flat mean baseline with SST of 15.38 against the OLS line with SSE of 1.66, yielding R-squared of 0.892" class="lesson-diagram">

Compare the tall baseline residual bars (whose squared lengths sum to `15.38`) around the flat mean line on the left against the short OLS residual bars (`1.66`) on the right.

**R-squared** measures the share of that baseline squared error that disappears once the line uses `booklets`: `R^2 = 1 - SSE / SST = 1 - 1.66 / 15.38 = 0.892` (`89.2%`).

=== step === concept
## Verifying R-Squared in R

Confirm `SSE = 1.66`, `SST = 15.38`, and `R^2` in R, checking against `lm()`'s built-in `summary(fit)$r.squared`:

```r
# Compute SST, SSE, and R-squared, then confirm against lm()
booklets <- c(1, 2, 3, 5, 6, 7)
minutes  <- c(3.0, 2.6, 4.0, 4.7, 6.8, 6.5)
fit <- lm(minutes ~ booklets)
sse <- sum(residuals(fit)^2)
sst <- sum((minutes - mean(minutes))^2)
r2 <- 1 - sse / sst
c(SSE = sse, SST = sst, R_squared = r2)
#>        SSE        SST  R_squared 
#>  1.6600000 15.3800000  0.8920676 
all.equal(r2, summary(fit)$r.squared)
#> [1] TRUE
```

In plain print-shop terms: knowing the booklet count wipes out **89.2%** of the squared prediction error compared with quoting the flat 4.6-minute average. Here `summary(fit)$r.squared` reads R's built-in R-squared, checked with `all.equal()` to ignore tiny floating-point rounding.

If you measured jobs in seconds instead, both `SSE` (`5,976 sec^2`) and `SST` (`55,368 sec^2`) would scale by 3,600, so that factor cancels out and leaves `R^2` at `0.892`.

=== step === quiz
## Check: Order the OLS Workflow

Put the four steps of building and scoring an OLS line in the order they depend on one another.

::reorder {"gate":true, "prompt":"Drag the four steps from first to last.", "ok":"You have the entire OLS pipeline in order: define each error, square and sum them, minimize that sum, then score the reduction against the mean baseline.", "no":"Think about dependencies: you need individual misses before you can square them, and you need the fitted SSE before you can compute R-squared."}
- Measure each prediction gap as a residual (actual minus predicted).
- Square and sum all residuals to compute SSE.
- Solve the closed-form formula or matrix normal equations to minimize SSE.
- Compare SSE against the mean-only baseline SST to calculate R-squared.
::hint What single quantity must exist before you can sum squared errors?
::hint R-squared uses SSE from the finished best-fit line, so it belongs at the end.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation: lm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html) - official reference for fitting linear models via ordinary least squares.
- [R base documentation: solve()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/solve.html) - official reference for inverting matrices and solving linear systems.
- [Penn State STAT 462: Applied Regression Analysis](https://online.stat.psu.edu/stat462/) - clear textbook derivation of simple linear regression, least squares, and R-squared.
- [OpenIntro: Introduction to Modern Statistics](https://openintro-ims.netlify.app/) - accessible coverage of residuals, least-squares lines, and interpreting slopes and intercepts.

=== step === complete
## What You Can Do Now

You started with six timed print-shop jobs and two rough guesses, defined each miss as a residual, and saw why squaring them into `SSE` turns line-fitting into one unique minimization problem.

You then computed the exact OLS intercept (`1.8` minutes) and slope (`0.7` minutes per booklet) three ways - closed-form one-variable formulas, the matrix normal equations `(X'X)^(-1) X'y`, and `lm()` - and confirmed all three match.

Finally, you translated slope, intercept, and `R^2 = 1 - SSE / SST` (`89.2%` of squared error removed vs the flat mean) back into plain print-shop terms. Next, Lesson 2 (`Regression Assumptions and Residuals`) shows how to inspect residuals to check whether a straight line actually fits your data honestly.
