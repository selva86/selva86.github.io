---
title: "Advanced Supervised Learning Lesson 1: Support Vector Machines and the Maximum Margin"
description: "Compute signed geometric distances to linear boundaries, see why only support vectors set the maximum margin street, and tune soft-margin cost C with hinge loss in base R."
post_type: LESSON
catalog_blurb: "Find the widest separating street, spot support vectors, and tune soft margins."
curriculum_id: "6.140.1"
course_id: "ds-advanced-supervised"
course_title: "Advanced Supervised Learning in R"
course_lesson: "1"
course_total: "8"
course_landing: "R-Advanced-Supervised-Learning-Course.html"
course_prev: ""
course_next: "Kernel-SVMs-and-the-Kernel-Trick.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## Support Vector Machines and the Maximum Margin

<img src="www/lesson-scenes/Support-Vector-Machines-Maximum-Margin.webp" alt="Overhead three-quarter view of a tan ceramic tile sorting bench with a wide central divider lane separating three cracked amber tiles behind the left curb from three solid emerald tiles behind the right curb, with charcoal stoppers touching the nearest edge tiles" class="lesson-scene-img">

A ceramic floor-tile factory runs an automated tap-test station before packing. Each tile produces two numbers, both scaled 1 to 6: ring pitch in kHz and ring decay in ms. Solid tiles ring high and long; cracked tiles sound dull and die out fast.

Eight calibration tiles split cleanly, so dozens of straight rules score 8 out of 8. Yet `pitch = 3.2` passes within **0.20 kHz** of a cracked tile, so +0.3 kHz of pitch jitter ships a cracked tile as pass. On the shared 1-to-6 scale, a tilted rule stays **1.41 units** clear, over seven times wider.

When every separating rule gets 100% training accuracy, how do you pick the straight boundary with the widest empty clearance, and what happens when one freak noisy tile lands on the wrong side?

=== step === concept
## Meet the Eight Ceramic Tiles

We encode cracked reject tiles as `y = -1` and solid pass tiles as `y = +1`. Both measurements sit on the same `1` to `6` numeric scale, so one unit of pitch and one unit of decay carry equal geometric weight.

A straight **decision boundary** is written as `w1 * pitch + w2 * decay + b = 0`. Plugging a tile into the left side gives its raw score: negative sends it to reject, positive sends it to pass.

| Tile | Pitch (kHz) | Decay (ms) | Class `y` |
| --- | ---: | ---: | ---: |
| T1 | 1.0 | 1.0 | -1 (reject) |
| T2 | 1.5 | 1.5 | -1 (reject) |
| T3 | 1.0 | 3.0 | -1 (reject) |
| T4 | 3.0 | 1.0 | -1 (reject) |
| T5 | 4.0 | 4.0 | +1 (pass) |
| T6 | 5.0 | 4.0 | +1 (pass) |
| T7 | 4.5 | 5.5 | +1 (pass) |
| T8 | 5.5 | 5.0 | +1 (pass) |

Let's compare two candidate rules in R: Line A (`pitch - 3.2 = 0`) and Line B (`0.5 * pitch + 0.5 * decay - 3 = 0`).

```r
# Score the 8 calibration tiles under two separating rules
tiles <- data.frame(
  id    = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y     = c(-1,  -1,  -1,  -1,   1,   1,   1,   1)
)
tiles$score_A <- round(tiles$pitch - 3.2, 2)
tiles$score_B <- round(0.5 * tiles$pitch + 0.5 * tiles$decay - 3, 2)
print(tiles, row.names = FALSE)
#>  id pitch decay  y score_A score_B
#>  T1   1.0   1.0 -1    -2.2   -2.00
#>  T2   1.5   1.5 -1    -1.7   -1.50
#>  T3   1.0   3.0 -1    -2.2   -1.00
#>  T4   3.0   1.0 -1    -0.2   -1.00
#>  T5   4.0   4.0  1     0.8    1.00
#>  T6   5.0   4.0  1     1.8    1.50
#>  T7   4.5   5.5  1     1.3    2.00
#>  T8   5.5   5.0  1     2.3    2.25
```

Every `-1` tile gets a negative score and every `+1` tile gets a positive score under both rules. Training accuracy says it is a dead tie: 8 out of 8.

=== step === concept
## Why Raw Scores Mislead: Signed Geometric Distance

If training accuracy ties, you might compare raw scores directly, except raw scores have a hidden trap.

Multiply `(w1, w2, b) = (0.5, 0.5, -3)` by 2 to get `(1, 1, -6)`. That draws the exact same line (`pitch + decay = 6`), yet tile `T3 (1.0, 3.0)` suddenly jumps from raw score `-1` to `-2` without moving an inch.

To turn any raw score into real perpendicular distance, divide by the weight vector's Euclidean length `||w|| = sqrt(w1^2 + w2^2)`. That ratio is the **signed geometric distance**: its sign gives the predicted class side, and its magnitude gives the true gap to the line.

Run this check on `T3` (`sum(w_b1 * t3) + b1` multiplies each weight by its feature and adds the intercept) to verify that rescaling `(w, b)` changes the raw score while leaving signed geometric distance unchanged.

```r
# Signed geometric distance is invariant to scaling (w, b)
w_b1 <- c(0.5, 0.5); b1 <- -3
w_b2 <- c(1.0, 1.0); b2 <- -6
t3 <- c(1.0, 3.0)
s1 <- sum(w_b1 * t3) + b1
s2 <- sum(w_b2 * t3) + b2
d1 <- s1 / sqrt(sum(w_b1^2))
d2 <- s2 / sqrt(sum(w_b2^2))
round(c(raw_b1 = s1, raw_b2 = s2, dist_b1 = d1, dist_b2 = d2), 3)
#>  raw_b1  raw_b2 dist_b1 dist_b2 
#>  -1.000  -2.000  -1.414  -1.414 
```

Doubling `(w, b)` doubled the raw score from `-1.000` to `-2.000`, yet the signed geometric distance stayed locked at `-1.414`.

=== step === concept
## Comparing Both Rules Under Sensor Jitter

With scale-free distance in hand, we can fairly compare Line A and Line B under sensor jitter.

Compare the left and right panels below: the tight vertical rule leaves only `0.20` clearance, so jittered `T4` crosses into pass. The tilted boundary stays `1.41` units clear of `T3` and `T4` on the reject side and `1.41` clear of `T5` on the pass side, keeping jittered `T4` safely reject.

<img src="www/lesson-diagrams/Support-Vector-Machines-Maximum-Margin/margin-comparison.svg" alt="Side-by-side comparison of tight vertical rule pitch equals 3.2 with 0.20 clearance that misclassifies a jittered cracked tile versus the tilted boundary with 1.41 clearance on each side and three circled nearest boundary tiles" class="lesson-diagram">

Suppose cracked tile `T4 (3.0, 1.0)` picks up `+0.3` kHz of sensor jitter and reads `(3.3, 1.0)`. Compute its signed geometric distance to Line A and Line B.

```r
# Test +0.3 kHz jitter on cracked tile T4 (3.0, 1.0) -> (3.3, 1.0)
t4_jit <- c(3.3, 1.0)
dist_A_jit <- (1 * t4_jit[1] + 0 * t4_jit[2] - 3.2) / 1
w_b <- c(0.5, 0.5); b_b <- -3
dist_B_jit <- (sum(w_b * t4_jit) + b_b) / sqrt(sum(w_b^2))
round(c(jit_A = dist_A_jit, jit_B = dist_B_jit), 3)
#>  jit_A  jit_B 
#>  0.100 -1.202 
```

On the jittered cracked tile, Line A flips positive (`+0.100`, shipping a defect as pass), while Line B stays safely negative (`-1.202`, rejecting it).

=== step === quiz
## Predict: Scaling the Weights

Suppose a teammate multiplies Line B's weights and intercept `(0.5, 0.5, -3)` by 4 to get `(2, 2, -12)`. What is the signed geometric distance of pass tile `T5 (4.0, 4.0)` to this rescaled rule?

::predict {"correct":2, "gate":true, "code":"round((2 * 4 + 2 * 4 - 12) / sqrt(2^2 + 2^2), 3)", "ok":"Right! Both the numerator and the weight length multiply by 4, so the factor cancels and the distance stays 1.414.", "no":"Remember that multiplying w and b by 4 scales both the raw score and ||w|| by 4. Try dividing numerator by denominator."}
- 5.657 (four times larger)
- 1.414 (unchanged)
- 0.354 (four times smaller)
::hint Check the numerator first: `2 * 4 + 2 * 4 - 12 = 4`.
::hint Now divide by `sqrt(2^2 + 2^2) = sqrt(8) = 2.828`.

=== step === concept
## Functional Margin

To check both -1 and +1 tiles with one signed number (positive when correct, negative when wrong), multiply each raw score by its true label y.

Look at four tiles under Line B (`w = (0.5, 0.5), b = -3`): reject `T1 (1.0, 1.0)` scores `-2.00`, reject `T3 (1.0, 3.0)` and `T4 (3.0, 1.0)` score `-1.00`, and pass `T5 (4.0, 4.0)` scores `+1.00`.

Multiply each raw score by its true label `y`: `T1` flips to `(-1) * (-2.00) = +2.00`, `T3` and `T4` flip to `(-1) * (-1.00) = +1.00`, and `T5` stays `(+1) * (+1.00) = +1.00`.

Write the dot product `w·x` as shorthand for `w1 * pitch + w2 * decay` (which R computes as `sum(w * x)`). Multiplying a tile's raw score by its true label `y` gives its **functional margin**, `y * (w·x + b)`: positive means the tile sits on the correct side of the line.

```r
# Score all 8 tiles under Line B and multiply by true label y
tiles <- data.frame(
  id = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1)
)
w <- c(0.5, 0.5); b <- -3
raw <- w[1] * tiles$pitch + w[2] * tiles$decay + b
tiles$raw <- raw
tiles$func_margin <- tiles$y * raw
print(tiles[, c("id", "y", "raw", "func_margin")], row.names = FALSE)
#>  id  y   raw func_margin
#>  T1 -1 -2.00        2.00
#>  T2 -1 -1.50        1.50
#>  T3 -1 -1.00        1.00
#>  T4 -1 -1.00        1.00
#>  T5  1  1.00        1.00
#>  T6  1  1.50        1.50
#>  T7  1  2.00        2.00
#>  T8  1  2.25        2.25
```

Notice that `T3`, `T4`, and `T5` all hit a functional margin of exactly `1.00`, while the other five tiles sit safely farther back.

=== step === concept
## Canonical Scale and the Margin Street

Line B already put the nearest tiles at functional margin `1.00`. Setting the closest opposite tiles to `-1` and `+1` puts every rule on one shared scale, turning street width into a single formula (`2 / ||w||`) on the next slide. Compare how shifting `b` or rescaling `(w, b)` changes raw scores on `T3`, `T4`, and `T5`:

| Rule `(w1, w2, b)` | `T3 (1, 3)` | `T4 (3, 1)` | `T5 (4, 4)` | Status |
| --- | ---: | ---: | ---: | --- |
| Line A `(1, 0, -3.2)` | -2.20 | -0.20 | +0.80 | Off-center and unscaled |
| Centered Line A `(1, 0, -3.5)` | -2.50 | -0.50 | +0.50 | Shifted `b` to center; multiply by 2 for -1/+1 |
| Line B `(0.5, 0.5, -3)` | -1.00 | -1.00 | +1.00 | Centered at canonical scale |
| Doubled Line B `(1, 1, -6)` | -2.00 | -2.00 | +2.00 | Same line; divide by 2 to restore -1/+1 |

Shifting `b` centers the line evenly between the closest opposite tiles, and rescaling `(w, b)` sets their raw scores to `-1` and `+1`. Dividing doubled Line B by `2` brings `-2` and `+2` straight back to `-1` and `+1`.

At this canonical scale, the two parallel lines `w·x + b = -1` and `w·x + b = +1` form the curbs of an empty **margin street**. Every correctly placed tile on or outside its curb satisfies `y * (w·x + b) >= 1`, with `T3`, `T4`, and `T5` sitting right on the curbs.

=== step === concept
## Measuring Street Width: `2 / ||w||`

On Line B (`w = (0.5, 0.5), b = -3`), the weight length is `||w|| = sqrt(0.5^2 + 0.5^2) = 0.7071`. Dividing the canonical curb scores `-1` and `+1` by `||w||` converts them into real perpendicular distances: `-1 / 0.7071 = -1.414` for the reject curb and `+1 / 0.7071 = +1.414` for the pass curb.

Together, the empty street spans `2.828` units (`2 / 0.7071`).

The same formula holds for any canonical rule: the centerline sits `1 / ||w||` from each curb, so the full curb-to-curb street width is **2 / ||w||**.

Let's convert Line B's weights `w = (0.5, 0.5)` into each tile's signed distance, the half-margin, and the total street width.

```r
# Convert Line B weights into signed distances, half-margin, and street width
tiles <- data.frame(
  id = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1)
)
w <- c(0.5, 0.5); b <- -3
norm_w <- sqrt(sum(w^2))
raw <- w[1] * tiles$pitch + w[2] * tiles$decay + b
tiles$signed_dist <- round(raw / norm_w, 3)
print(tiles[, c("id", "y", "signed_dist")], row.names = FALSE)
round(c(norm_w = norm_w, half_margin = 1 / norm_w, street_width = 2 / norm_w), 3)
#>  id  y signed_dist
#>  T1 -1      -2.828
#>  T2 -1      -2.121
#>  T3 -1      -1.414
#>  T4 -1      -1.414
#>  T5  1       1.414
#>  T6  1       2.121
#>  T7  1       2.828
#>  T8  1       3.182
#>       norm_w  half_margin street_width 
#>        0.707        1.414        2.828 
```

No tile sits closer than `1.414` units from Line B (`half_margin`), giving a total empty street width of `2.828` units (`2 / sqrt(0.5^2 + 0.5^2)`, which is `2 / 0.707`).

=== step === quiz
## Estimate the Street Width

A different inspection line uses canonical weights `w = (0.3, 0.4)`, where the closest reject and pass tiles sit at raw scores `-1` and `+1`. Slide to the total width of its empty margin street (`2 / ||w||`).

::slider-guess {"gate":true, "min":0.5, "max":6.0, "step":0.1, "start":2.0, "answer":4.0, "tol":0.15, "label":"Total street width (2 / ||w||)", "unit":" units", "ok":"Spot on! A 0.3-0.4-0.5 right triangle gives ||w|| = 0.5, so the total empty street spans 2 / 0.5 = 4.0 units.", "no":"First find ||w|| = sqrt(0.3^2 + 0.4^2), which is 0.5. Then divide 2 by that length."}
::hint Compute `sqrt(0.09 + 0.16)` first to get the vector length `||w||`.
::hint Now compute `2 / ||w||` for the full curb-to-curb width (both sides combined).

=== step === concept
## Why SVMs Minimize `0.5 * sum(w^2)`

::prose-only explains why the curb constraint prevents shrinking weights to zero

To make the street width `2 / ||w||` as wide as possible, you shrink `||w||` as far as the data allows. Why not shrink `w` all the way to zero?

Halving Line B from `(0.5, 0.5, -3)` to `(0.25, 0.25, -1.5)` pushes `T3 (1, 3)`, `T4 (3, 1)`, and `T5 (4, 4)` from functional margin `1.00` down to `0.50`, breaking the `y * (w·x + b) >= 1` curb constraint.

So the optimization shrinks `||w||` while keeping every tile on or outside its curb (`y * (w·x + b) >= 1`), preventing `w` from collapsing toward zero.

Because `||w|| >= 0`, the exact same weights minimize `||w||` and `||w||^2`. SVMs minimize `0.5 * sum(w^2)` instead: squaring drops the square root, and the `0.5` factor cancels the factor of `2` from squaring when taking derivatives (measuring how fast the penalty changes as weights shift).

=== step === concept
## Meet the Support Vectors

On Line B's canonical street, only three tiles touch the curb lines at functional margin `1.00`: `T3 (1, 3)` and `T4 (3, 1)` on `pitch + decay = 4`, and `T5 (4, 4)` on `pitch + decay = 8` (from `0.5 * (pitch + decay) - 3 = -1` and `+1`).

Those boundary-touching tiles are the **support vectors**: the pillars holding up the street.

A **hard-margin SVM** insists on zero errors and maximizes the empty gap between the nearest opposite tiles. That creates a clean deletion thought experiment:

- **Far tiles** (`T1, T2, T6, T7, T8`): They sit safely past functional margin `1`, so deleting one leaves the boundary right where it is.
- **Curb tiles** (`T3, T4, T5`): They hold up the curbs, so deleting one lets a curb slide outward or tilt the street.

First predict which single-tile deletions move the boundary, then test dropping far tile `T2` against dropping support vector `T4` in base R.

=== step === quiz
## Multi-Select: Which Deletions Move the Boundary?

Using the full 8-tile calibration set (`pitch + decay = 6` with curbs at `4` and `8`, from `0.5 * (pitch + decay) - 3 = -1` and `+1`), select every tile below that **changes** the maximum-margin boundary if you delete it by itself.

::multi-select {"correct":[2,3], "gate":true, "ok":"Correct! T3 (sum 4) and T5 (sum 8) sit directly on the curbs as support vectors, while T1 (sum 2) and T8 (sum 10.5) sit well behind the curbs.", "no":"Check pitch + decay for each tile. Only tiles touching the curb lines (sum = 4 for reject, sum = 8 for pass) hold up the boundary."}
- T1 at (1.0, 1.0), reject
- T3 at (1.0, 3.0), reject
- T5 at (4.0, 4.0), pass
- T8 at (5.5, 5.0), pass
::hint Add `pitch + decay` for each tile and compare to the curb sums `4` (reject) and `8` (pass).
::hint Far-back tiles sit safely behind the curbs, so removing them leaves the gap unchanged.

=== step === concept
## Penalty Warm-Up: Turning Curbs Into a Loss

To run that deletion test in base R after dropping a tile, we need R to find the widest legal boundary automatically.

Base R's `optim()` searches for parameter values that minimize a loss function, starting from an initial guess such as `c(0.5, 0.5, -3)`. Because `optim()` does not enforce hard curb rules directly, our `fit_hard()` helper (shown next) turns curb violations into a steep fine.

Test that fine on two functional margins first: `m = c(1.5, 0.6)`. Subtracting from `1` gives `1 - m = c(-0.5, 0.4)`, and `pmax(0, 1 - m)` replaces negative entries element by element to give `c(0, 0.4)`:

| Functional margin `m` | `1 - m` | `pmax(0, 1 - m)` | Penalty meaning |
| ---: | ---: | ---: | --- |
| 1.5 | -0.5 | 0 | Safely past the curb |
| 0.6 | 0.4 | 0.4 | Slipped inside the curb |

Multiplying `sum(pmax(0, 1 - m))` by `100` creates a steep hard-curb fine with a sharp corner right at `m = 1`. Because the default downhill search can stall early near a kink, calling `optim()` a second time from the first answer polishes the fit closer to the optimum.

=== step === concept
## Reading the `fit_hard()` Helper

Read the annotated helper below before running it next (`optim()` stops after `maxit = 5000` steps or when improvements drop below `reltol = 1e-10`). Notice these four base R pieces:

- `c(0.5, 0.5, -3)`: the starting guess for `(w1, w2, b)`.
- `as.matrix()`, `%*%`, and `as.vector()`: convert the two feature columns to a matrix, compute every row's dot product at once, and flatten the one-column result back into a plain vector.
- `df[["y"]]`: the same column extraction as `df$y`.
- `opt[["par"]]`: the best `(w1, w2, b)` vector found by `optim()`.

```r-static
# Annotated hard-margin SVM helper using optim() with a steep curb fine
fit_hard <- function(df) {
  X <- as.matrix(df[, c("pitch", "decay")])  # matrix needed for %*%
  y <- df[["y"]]                             # same column as df$y
  loss <- function(th) {
    # th[1:2] holds (w1, w2); th[3] holds intercept b
    # %*% gives row dot products; as.vector() flattens 1-column result
    0.5 * sum(th[1:2]^2) +
      100 * sum(pmax(0, 1 - y * as.vector(X %*% th[1:2] + th[3])))
  }
  opt <- optim(c(0.5, 0.5, -3), loss,        # starting guess (w1, w2, b)
               control = list(maxit = 5000, reltol = 1e-10))
  opt <- optim(opt[["par"]], loss,           # polish sharp-corner fit
               control = list(maxit = 5000, reltol = 1e-10))
  p <- opt[["par"]]                          # best (w1, w2, b) vector
  round(c(w1 = p[1], w2 = p[2], b = p[3],
          width = 2 / sqrt(sum(p[1:2]^2))), 3)
}
```

=== step === concept
## Running the Leave-One-Out Deletion Check

Now run `fit_hard()` three times. Below, `tiles[-2, ]` drops row 2 (`T2`) and `tiles[-4, ]` drops row 4 (`T4`).

```r
# Fit hard-margin SVM via optim(); compare dropping far T2 vs support vector T4
tiles <- data.frame(
  id = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1)
)
fit_hard <- function(df) {
  X <- as.matrix(df[, c("pitch", "decay")]); y <- df[["y"]]
  loss <- function(th) {
    0.5 * sum(th[1:2]^2) +
      100 * sum(pmax(0, 1 - y * as.vector(X %*% th[1:2] + th[3])))
  }
  opt <- optim(c(0.5, 0.5, -3), loss, control = list(maxit = 5000, reltol = 1e-10))
  opt <- optim(opt[["par"]], loss, control = list(maxit = 5000, reltol = 1e-10))
  p <- opt[["par"]]
  round(c(w1 = p[1], w2 = p[2], b = p[3], width = 2 / sqrt(sum(p[1:2]^2))), 3)
}
rbind(all_8 = fit_hard(tiles), drop_T2 = fit_hard(tiles[-2, ]), drop_T4 = fit_hard(tiles[-4, ]))
#>            w1    w2      b width
#> all_8   0.500 0.500 -3.000 2.828
#> drop_T2 0.500 0.500 -3.000 2.828
#> drop_T4 0.598 0.205 -2.215 3.162
```

Removing `T2` leaves `w`, `b`, and the `2.828` width completely untouched. Removing support vector `T4` tilts the line and shifts the street width to `3.162`.

=== step === tryit
## Try It: Compute Distance and Street Width in Base R

Before adding a noisy outlier tile that breaks the hard margin, lock in Line B's distance and street-width formulas yourself in base R.

Fill in the two `____` blanks below to compute the Euclidean vector length `norm_w` (using `sqrt()` and `sum()`) and the full curb-to-curb margin street width `margin_width` for Line B.

```r
# Ceramic tile measurements and hard-margin rule w = (0.5, 0.5), b = -3
tiles <- data.frame(
  id = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1)
)
w <- c(0.5, 0.5)
b <- -3
raw_score <- w[1] * tiles$pitch + w[2] * tiles$decay + b

# Fill in the two blanks to compute Euclidean length and street width
norm_w <- ____
signed_dist <- raw_score / norm_w
margin_width <- ____
round(c(norm_w = norm_w, min_abs_dist = min(abs(signed_dist)), width = margin_width), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:norm_w[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*norm_w[ \\t]*(?:<-|=)(?![=])|margin_width[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*margin_width[ \\t]*(?:<-|=)(?![=])|margin_width[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnorm_w\\b(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*norm_w[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*norm_w[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:base::)?norm[ \\t]*[(][ \\t]*w[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\\x22\\x27]2[\\x22\\x27][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*margin_width[ \\t]*(?:<-|=)[ \\t]*(?:2[ \\t]*/[ \\t]*(?:(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)])|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:base::)?norm[ \\t]*[(][ \\t]*w[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\\x22\\x27]2[\\x22\\x27][ \\t]*[)]))|2[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*/[ \\t]*(?:(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)])|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:base::)?norm[ \\t]*[(][ \\t]*w[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\\x22\\x27]2[\\x22\\x27][ \\t]*[)]))[ \\t]*[)]|2[ \\t]*\\*[ \\t]*1[ \\t]*/[ \\t]*(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)])|[(][ \\t]*1[ \\t]*/[ \\t]*(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)])[ \\t]*[)][ \\t]*\\*[ \\t]*2|1[ \\t]*/[ \\t]*(?:(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)])|(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])|(?:base::)?norm[ \\t]*[(][ \\t]*w[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\\x22\\x27]2[\\x22\\x27][ \\t]*[)]))[ \\t]*\\*[ \\t]*2|2[ \\t]*\\*[ \\t]*(?:norm_w[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])|[(][ \\t]*norm_w[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])[ \\t]*[)])|(?:norm_w[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])|[(][ \\t]*norm_w[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])[ \\t]*[)])[ \\t]*\\*[ \\t]*2|2[ \\t]*\\*[ \\t]*min[ \\t]*[(][ \\t]*abs[ \\t]*[(][ \\t]*(?:signed_dist|raw_score[ \\t]*/[ \\t]*(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)]))[ \\t]*[)][ \\t]*[)]|min[ \\t]*[(][ \\t]*abs[ \\t]*[(][ \\t]*(?:signed_dist|raw_score[ \\t]*/[ \\t]*(?:norm_w|[(][ \\t]*norm_w[ \\t]*[)]))[ \\t]*[)][ \\t]*[)][ \\t]*\\*[ \\t]*2)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! norm_w is 0.707, the nearest tiles sit 1.414 units from the line, and the full street spans 2.828 units.","no":"Use sqrt(sum(w^2)) for norm_w and 2 / norm_w for margin_width (avoid hardcoding decimals)."}
::hint Euclidean length squares every element of `w`, sums them, and takes `sqrt()`.
::hint At canonical scale, each side of the street has width `1 / norm_w`, so both sides together equal `2 / norm_w`.
::solution
```r
# Complete solution computing vector length, distances, and street width
tiles <- data.frame(
  id = paste0("T", 1:8),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1)
)
w <- c(0.5, 0.5)
b <- -3
raw_score <- w[1] * tiles$pitch + w[2] * tiles$decay + b
norm_w <- sqrt(sum(w^2))
signed_dist <- raw_score / norm_w
margin_width <- 2 / norm_w
round(c(norm_w = norm_w, min_abs_dist = min(abs(signed_dist)), width = margin_width), 3)
#>       norm_w min_abs_dist        width 
#>        0.707        1.414        2.828 
```

=== step === concept
## When One Freak Tile Pinches the Weights

::prose-only introduces outlier T9 and derives the pinched weights before computing width collapse

Real factory sensors are noisy. Suppose one freak cracked tile `T9` reads `(3.6, 3.6)` (sum `7.2`, label `y = -1`), sitting right beside solid tile `T5 (4.0, 4.0)` (sum `8.0`, label `y = +1`), well inside the gap between the other cracked tiles (sum at most `4.0`) and the remaining solid tiles (sum at least `9.0`).

A strict hard-margin SVM insists on zero errors and zero street intrusions. Pinning `T9 (3.6, 3.6)` at `-1` and `T5 (4.0, 4.0)` at `+1` requires the raw score to jump by `2` across their `0.4` step in both pitch and decay, so `0.4 * (w1 + w2) = 2`, or `w1 + w2 = 5`.

To maximize street width (`2 / ||w||`), the SVM minimizes `w1^2 + w2^2`. Splitting `5` evenly gives `w1 = w2 = 2.5`, because `2.5^2 + 2.5^2 = 12.5` beats unequal splits like `4^2 + 1^2 = 17`.

=== step === concept
## Why the Hard Margin Collapses

::prose-only finishes the intercept calculation and shows the 5x street-width collapse

With `w = (2.5, 2.5)` locked in, solving `2.5 * 7.2 + b = -1` for `T9` gives `b = -19.0`, and checking `T5` confirms `2.5 * 8.0 - 19.0 = +1`.

That separates every tile, yet collapses the street from `2.828` down to **0.566 units** (`2 / sqrt(2.5^2 + 2.5^2)`): five times narrower.

If a noisy tile instead lands strictly inside the opposite cluster where no straight line can separate the data at all, a hard-margin SVM has no solution. Allowing controlled violations solves both problems.

=== step === concept
## A Forgiving Soft-Margin Rule

Compare that squeezed hard-margin rule to a forgiving **soft-margin** rule `w = (0.4, 0.4), b = -2.6`. It pins `T3` and `T4` (sum `4`) at `-1` and `T6 (5.0, 4.0)` (sum `9`) at `+1`, widening the street to `3.536` units (even wider than the clean-data `2.828`-unit street).

In `stats()` below, `sum()` counts `TRUE` rows as `1`, so `sum(m < 0)` counts misclassified tiles and `sum(m <= 1.001)` counts tiles on or inside the curbs (`1.001` adds a tiny buffer against floating-point rounding).

```r
# Compare squeezed hard-margin vs wide soft-margin on 9 tiles (with outlier T9)
noisy <- data.frame(
  id = paste0("T", 1:9),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5, 3.6),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0, 3.6),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1, -1)
)
stats <- function(w, b) {
  m <- noisy$y * (w[1] * noisy$pitch + w[2] * noisy$decay + b)
  c(width = round(2 / sqrt(sum(w^2)), 3), errors = sum(m < 0), inside_or_on = sum(m <= 1.001))
}
rbind(hard = stats(c(2.5, 2.5), -19.0), soft = stats(c(0.4, 0.4), -2.6))
#>      width errors inside_or_on
#> hard 0.566      0            2
#> soft 3.536      1            5
```

Reading the table: `hard` achieves `0` errors with only `2` tiles on the curbs (`T5` and `T9` pinched across a `0.566`-unit gap). `soft` accepts `1` error (`T9` misclassified) and puts `5` tiles on or inside the curbs (`T3`, `T4`, and `T6` on the curbs, `T5` slightly inside, and `T9` crossed over) in exchange for a `3.536`-unit street.

=== step === quiz
## Check: Why Soft Margin Widens the Street

Once freak cracked tile T9 (3.6, 3.6) enters the data, why is the soft-margin street (3.536 units) so much wider than the hard-margin street (0.566 units)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Allowing T9 to cross and T5 to step inside the street frees the curbs to sit outward at T3/T4 and T6.", "no":"Look at which tiles pin the curbs: hard margin must squeeze between T9 and T5, while soft margin lets those two tiles violate the curbs."}
- It deletes T9 from the dataset before fitting the line
- It lets T9 cross the boundary and T5 step inside the street so the curbs can sit wider apart at T3/T4 and T6
- It multiplies w and b by 2 without changing which tiles touch the curbs
::hint Compare the coordinate sums just past T9: T5 sums to 8.0, whereas T6 sums to 9.0.
::hint Soft margin keeps every row in the data and accepts controlled violations instead of rescaling the same boundary.

=== step === concept
## Measuring Violations With Hinge Loss

To weigh curb violations numerically instead of just comparing widths, measure each tile's shortfall using the same `max(0, 1 - m)` penalty you saw in `fit_hard()`.

Under the soft-margin rule `w = (0.4, 0.4), b = -2.6`, solid tile `T5 (4.0, 4.0, y = +1)` has functional margin `(+1) * (0.4 * 8.0 - 2.6) = 0.60`, putting it `1 - 0.60 = 0.40` short of its safe `+1` curb.

Freak cracked tile `T9 (3.6, 3.6, y = -1)` lands on the wrong side at `(-1) * (0.4 * 7.2 - 2.6) = -0.28`, putting it `1 - (-0.28) = 1.28` short.

That shortfall penalty is **hinge loss**:

`hinge = max(0, 1 - y * score)`

Watch the plot from right to left: a flat zero floor beyond margin `1`, the linear `0`-to-`1` ramp inside the street, and the steady upward climb above `1` on the wrong side.

<img src="www/lesson-diagrams/Support-Vector-Machines-Maximum-Margin/soft-margin-hinge.svg" alt="Hinge loss curve max(0, 1 - y times score) showing three zones: wrong side loss above 1, inside the street loss between 0 and 1, and safely outside with zero loss, with ceramic tiles T9, T5, T3/T4/T6, T2, and T1 plotted" class="lesson-diagram">

=== step === concept
## Computing Hinge Loss Across All Nine Tiles

Because `pmax()` works element by element in R (whereas `max()` collapses the whole vector to one number), every tile gets its own violation score across three zones.

Let's evaluate every tile on the 9-tile noisy set under the wide soft-margin rule `w = (0.4, 0.4), b = -2.6`.

```r
# Compute per-tile functional margin and hinge loss on the noisy 9-tile set
noisy <- data.frame(
  id = paste0("T", 1:9),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5, 3.6),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0, 3.6),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1, -1)
)
w <- c(0.4, 0.4); b <- -2.6
noisy$func_margin <- round(noisy$y * (w[1] * noisy$pitch + w[2] * noisy$decay + b), 2)
noisy$hinge <- pmax(0, 1 - noisy$func_margin)
print(noisy[, c("id", "y", "func_margin", "hinge")], row.names = FALSE)
c(total_hinge = sum(noisy$hinge))
#>  id  y func_margin hinge
#>  T1 -1        1.80  0.00
#>  T2 -1        1.40  0.00
#>  T3 -1        1.00  0.00
#>  T4 -1        1.00  0.00
#>  T5  1        0.60  0.40
#>  T6  1        1.00  0.00
#>  T7  1        1.40  0.00
#>  T8  1        1.60  0.00
#>  T9 -1       -0.28  1.28
#> total_hinge 
#>        1.68 
```

Only `T5` (`0.40`) and `T9` (`1.28`) contribute positive loss, summing to `total_hinge = 1.68`.

=== step === concept
## Which Tiles Are Support Vectors in a Soft-Margin SVM?

::prose-only contrasts curb, interior, misclassified, and far tiles with a list

In a soft-margin SVM, **support vectors** are all tiles with `func_margin <= 1`:

- **On the curbs** (`func_margin = 1.00`, hinge `0`): `T3`, `T4`, and `T6` touch the curb lines and hold up the street.
- **Inside the street** (`0 < func_margin < 1`, hinge `> 0`): `T5` (`0.60`, hinge `0.40`) steps inside the margin.
- **Across the boundary** (`func_margin < 0`, hinge `> 1`): `T9` (`-0.28`, hinge `1.28`) lands on the wrong side.

Far tiles (`T1`, `T2`, `T7`, `T8`) sit strictly beyond `1`. Even though they also have hinge `0`, they do not touch the curb and do not affect the boundary.

=== step === quiz
## Fill in the Blanks: Reading Hinge Loss

Complete this plain-English rule for hinge loss `max(0, 1 - y * score)`.

::fill-blank {"gate":true, "prompt":"A tile safely outside the curb has hinge loss ___. A tile sitting inside the street has hinge loss between 0 and ___. A misclassified tile has hinge loss greater than 1.", "blanks":["0","1"], "bank":["0","1","2","negative"], "ok":"Exactly right! Once functional margin reaches 1 or higher, loss flattens to 0; between 0 and 1 it grows from 0 to 1; below 0 it exceeds 1.", "no":"Plug functional margins of 1.5, 0.5, and -0.3 into max(0, 1 - m) to check each boundary value."}
::hint When `y * score` is `1` or larger, `1 - y * score` is zero or negative, so `max(0, ...)` clips it.
::hint Right on the decision boundary (`y * score = 0`), `1 - 0 = 1`.

=== step === concept
## Balancing Margin Width Against Violations: Cost `C`

::prose-only introduces the soft-margin trade-off and cost C from concrete numbers before running R

Start with each rule's margin penalty `0.5 * sum(w^2)` from earlier. The wide soft rule `w = (0.4, 0.4)` has margin penalty `0.5 * (0.4^2 + 0.4^2) = 0.16` and total hinge `1.68`. The tight hard rule `w = (2.5, 2.5)` has margin penalty `0.5 * (2.5^2 + 2.5^2) = 6.25` and total hinge `0.00`.

If you charge `0.5` per unit of hinge loss, the wide soft rule scores `0.16 + 0.5 * 1.68 = 1.00`, easily beating the tight hard rule's `6.25`.

In general, a **soft-margin SVM** multiplies total hinge loss by a user-chosen fine called **cost C** and minimizes one combined score:

`0.5 * sum(w^2) + C * sum(hinge)`

Think of `C` as the fine for each unit of hinge loss: **small C** tolerates a stray outlier to keep a wide street, while **large C** pays almost any width sacrifice to eliminate violations.

=== step === quiz
## Quick Check: Raising Cost C

Suppose you keep the same 9-tile noisy dataset and raise **cost C** from `0.5` up to `10`. What does raising `C` tell the soft-margin SVM to prioritize?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A higher C multiplies every unit of hinge loss by a larger fine, pushing the boundary to narrow the street and cut violations.", "no":"Remember C multiplies sum(hinge): a larger C makes each curb violation much more expensive relative to keeping a wide street."}
- Ignore the freak outlier and widen the street further
- Pay a higher penalty for curb violations, narrowing the street to reduce hinge loss
- Delete every row with functional margin below 1 before refitting
- Turn the margin penalty term `0.5 * sum(w^2)` off completely
::hint Look at `0.5 * sum(w^2) + C * sum(hinge)`: which term grows when `C` jumps from `0.5` to `10`?

=== step === concept
## Comparing Soft and Hard Rules at Two Values of `C`

Now check whether the winner flips in base R for `C = 0.5` versus `C = 10` using the two fixed candidate rules (`soft`: margin penalty `0.16`, hinge `1.68`; `hard`: margin penalty `6.25`, hinge `0.00`).

```r
# Compare the two fixed candidate rules at C = 0.5 vs C = 10
soft_pen <- 0.5 * (0.4^2 + 0.4^2); soft_h <- 1.68
hard_pen <- 0.5 * (2.5^2 + 2.5^2); hard_h <- 0.00
round(rbind(
  C_0.5 = c(soft = soft_pen + 0.5 * soft_h, hard = hard_pen + 0.5 * hard_h),
  C_10  = c(soft = soft_pen + 10  * soft_h, hard = hard_pen + 10  * hard_h)
), 2)
#>        soft hard
#> C_0.5  1.00 6.25
#> C_10  16.96 6.25
```

At `C = 0.5`, `soft` wins easily (`1.00` vs `6.25`) because the wide street outweighs the small violation fine. At `C = 10`, `hard` wins (`6.25` vs `16.96`) because `C = 10` heavily penalizes the violations from `T9` and `T5`.

=== step === concept
## Sweeping Cost `C` Across Seven Values

Instead of comparing just two fixed rules, let's optimize the soft-margin boundary in a base R `for` loop across seven values of `C` on the 9-tile noisy set and watch the street width, total hinge loss, and support-vector count shift.

In the loop below, `Cs` sweeps seven values from `0.1` to `10`, and `init` sets the starting `(w1, w2, b)` guess passed to `optim()`.

```r
# Sweep cost C from 0.1 to 10 on the noisy 9-tile set in pure base R
X <- cbind(pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5, 3.6),
           decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0, 3.6))
y <- c(-1, -1, -1, -1, 1, 1, 1, 1, -1)
Cs <- c(0.1, 0.25, 0.5, 1, 2, 5, 10)
out <- data.frame(C = Cs, width = NA, hinge_sum = NA, n_sv = NA)
for (i in seq_along(Cs)) {
  C <- Cs[i]
  loss <- function(th) 0.5 * sum(th[1:2]^2) +
    C * sum(pmax(0, 1 - y * as.vector(X %*% th[1:2] + th[3])))
  # Start closer to the narrow hard-margin rule when C >= 5 so optim() does not stall near the sharp hinge bend
  init <- if (C >= 5) c(2.0, 2.0, -15) else c(0.4, 0.4, -2.6)
  opt <- optim(init, loss, control = list(maxit = 10000, reltol = 1e-11))
  opt <- optim(opt[["par"]], loss, control = list(maxit = 10000, reltol = 1e-11))
  m <- y * as.vector(X %*% opt[["par"]][1:2] + opt[["par"]][3])
  # 1.005 gives optimizer rounding room when counting support vectors
  out[i, 2:4] <- c(round(2 / sqrt(sum(opt[["par"]][1:2]^2)), 2),
                   round(sum(pmax(0, 1 - m)), 2), sum(m <= 1.005))
}
print(out, row.names = FALSE)
#>      C width hinge_sum n_sv
#>   0.10  4.24      2.07    6
#>   0.25  3.54      1.68    5
#>   0.50  3.54      1.68    5
#>   1.00  3.54      1.68    5
#>   2.00  1.77      1.36    2
#>   5.00  0.71      0.40    2
#>  10.00  0.57      0.00    2
```

At `C = 0.10`, the wider `4.24`-unit street picks up an extra tile (`n_sv = 6`, `hinge_sum = 2.07`), while from `C = 0.25` to `1` it holds steady at a `3.54`-unit plateau with `5` support vectors and `hinge_sum = 1.68`.

Once `C = 2`, the street narrows to `width = 1.77` with `n_sv = 2` (leaving only `T5` and `T9` at `func_margin <= 1`, with `T9` still crossed over onto the wrong side) and `hinge_sum = 1.36`.

By `C = 5`, total hinge drops to `0.40`, below `1`, which proves no tile crosses onto the wrong side (since any misclassified tile alone adds `hinge > 1`), before `C = 10` collapses total hinge loss to `0.00` at `width = 0.57`.

=== step === widget
## Explore How Cost `C` Squeezes the Street

Here are the exact optimal street widths from the R loop above. Toggle between `bar` and `line` to compare the bars and curve across this roughly doubling grid.

At low `C`, the street stays wide (`4.24` to `3.54`, flat from `C = 0.25` to `1`). Once `C` climbs past `1` to squeeze between `T9` and `T5`, the width drops sharply.

::widget chart-plotter {"x":"cost", "y":"margin_width", "geoms":["bar","line"], "data":[{"x":"C=0.1","y":4.24},{"x":"C=0.25","y":3.54},{"x":"C=0.5","y":3.54},{"x":"C=1","y":3.54},{"x":"C=2","y":1.77},{"x":"C=5","y":0.71},{"x":"C=10","y":0.57}], "code":{"bar":"ggplot(df, aes(factor(cost, levels = cost), margin_width)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Cost C\", y = \"Street width (2 / ||w||)\")", "line":"ggplot(df, aes(factor(cost, levels = cost), margin_width, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#131720\", size = 2.5) +\n  labs(x = \"Cost C\", y = \"Street width (2 / ||w||)\")"}}

Notice the trade-off is opposite to intuition at first glance: a **larger** `C` forces a **narrower** street, because every tiny violation costs more.

=== step === quiz
## Match Each SVM Piece to Its Effect

Match each concept on the left with what it controls on the ceramic tile inspection line.

::match {"gate":true, "prompt":"Match each term to its role in a linear SVM.", "pairs":[["Support vectors","Only training tiles on or inside the curbs, holding up the line"],["Small cost C","Accepts a stray outlier to preserve a wide empty street"],["Large cost C","Penalizes violations heavily, squeezing toward a hard margin"],["Hinge loss = 0","Tile sits correctly on or beyond its own curb line"]], "ok":"Every match is right! You now have the complete mental model linking margin width, support vectors, hinge loss, and cost C.", "no":"Think of C as the fine for each curb violation, and remember that tiles past functional margin 1 add zero hinge loss."}
::hint Start with the two `C` settings: ask which one treats outlier `T9` as expensive to ignore.
::hint Remember which tiles actually touch or cross the curb (`func_margin <= 1`).

=== step === tryit
## Try It: Evaluate Soft-Margin Cost in Base R

Fill in the two `____` blanks below to compute the per-tile hinge loss `hinge` (remember: vectorized `pmax()`, not `max()`!) and the combined soft-margin objective `total_cost` at `C = 0.5`.

```r
# 9 ceramic tiles including freak cracked tile T9 at (3.6, 3.6)
noisy <- data.frame(
  id = paste0("T", 1:9),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5, 3.6),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0, 3.6),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1, -1)
)
w <- c(0.4, 0.4)
b <- -2.6
C <- 0.5
func_margin <- noisy$y * (w[1] * noisy$pitch + w[2] * noisy$decay + b)

# Fill in the two blanks: hinge loss per tile and soft-margin total cost
hinge <- ____
total_cost <- ____
n_sv <- sum(func_margin <= 1.001)
round(c(hinge_sum = sum(hinge), total_cost = total_cost, n_sv = n_sv), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:hinge[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*hinge[ \\t]*(?:<-|=)(?![=])|total_cost[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*total_cost[ \\t]*(?:<-|=)(?![=])|total_cost[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bhinge\\b(?:[^#\\n]*;|[\\s\\S]*\\n(?:[^#\\n]*;)?)[ \\t]*hinge[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hinge[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total_cost[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)|w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)])|[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)|w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)])[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:C[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*C|(?:base::)?sum[ \\t]*[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*hinge|hinge[ \\t]*\\*[ \\t]*C)[ \\t]*[)])|[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*C|(?:base::)?sum[ \\t]*[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*hinge|hinge[ \\t]*\\*[ \\t]*C)[ \\t]*[)])[ \\t]*[)])|(?:(?:C[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*C|(?:base::)?sum[ \\t]*[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*hinge|hinge[ \\t]*\\*[ \\t]*C)[ \\t]*[)])|[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:hinge|(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])|(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?)[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:func_margin[ \\t]*<=?[ \\t]*1|1[ \\t]*>=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*>=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)])[ \\t]*,[ \\t]*0(?:\\.0)?|(?:func_margin[ \\t]*>=?[ \\t]*1|1[ \\t]*<=?[ \\t]*func_margin|1[ \\t]*-[ \\t]*func_margin[ \\t]*<=?[ \\t]*0(?:\\.0)?)[ \\t]*,[ \\t]*0(?:\\.0)?[ \\t]*,[ \\t]*(?:1[ \\t]*-[ \\t]*func_margin|[(][ \\t]*1[ \\t]*-[ \\t]*func_margin[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*C|(?:base::)?sum[ \\t]*[(][ \\t]*(?:C[ \\t]*\\*[ \\t]*hinge|hinge[ \\t]*\\*[ \\t]*C)[ \\t]*[)])[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)|w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)])|[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])|(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*[)]|(?:w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)[ \\t]*\\+[ \\t]*w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)|w\\x5B2\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B2\\x5D)[ \\t]*\\+[ \\t]*w\\x5B1\\x5D[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w\\x5B1\\x5D)))[ \\t]*[)])[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])[ \\t]*\\*[ \\t]*w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)|w[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*w)[ \\t]*(?:/[ \\t]*2|\\*[ \\t]*(?:0?\\.5|1[ \\t]*/[ \\t]*2|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)])[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Exact match! Hinge loss sums to 1.68, total cost at C = 0.5 is 1.00, and 5 tiles act as support vectors.","no":"Use vectorized pmax(0, 1 - func_margin) for hinge, and 0.5 times sum(w^2) + C times sum(hinge) for total_cost."}
::hint Remember to use `pmax()`, not `max()`, so each of the 9 tiles keeps its own non-negative penalty.
::hint Combine the width term `0.5 * sum(w^2)` with the weighted violation term `C * sum(hinge)`.
::solution
```r
# Complete solution computing hinge loss, soft-margin cost, and support vectors
noisy <- data.frame(
  id = paste0("T", 1:9),
  pitch = c(1.0, 1.5, 1.0, 3.0, 4.0, 5.0, 4.5, 5.5, 3.6),
  decay = c(1.0, 1.5, 3.0, 1.0, 4.0, 4.0, 5.5, 5.0, 3.6),
  y = c(-1, -1, -1, -1, 1, 1, 1, 1, -1)
)
w <- c(0.4, 0.4)
b <- -2.6
C <- 0.5
func_margin <- noisy$y * (w[1] * noisy$pitch + w[2] * noisy$decay + b)
hinge <- pmax(0, 1 - func_margin)
total_cost <- 0.5 * sum(w^2) + C * sum(hinge)
n_sv <- sum(func_margin <= 1.001)
round(c(hinge_sum = sum(hinge), total_cost = total_cost, n_sv = n_sv), 3)
#>  hinge_sum total_cost       n_sv 
#>       1.68       1.00       5.00 
```

=== step === concept
## How This Maps to `e1071::svm()` in Local R

In production R scripts, you do not call `optim()` by hand. The `e1071` package fits the exact same soft-margin objective with a specialized solver (run locally, since `e1071` is not loaded in interactive R here):

```r-static
# Illustrative local R call matching the base R soft-margin setup
library(e1071)
noisy$cls <- factor(noisy$y)
fit <- svm(cls ~ pitch + decay, data = noisy,
           kernel = "linear", cost = 0.5, scale = FALSE)
fit$index   # row indices of the support vectors
```

Converting `noisy$y` with `factor(noisy$y)` tells `svm()` to classify rather than fit a regression model.

| Hand-built term | `e1071::svm()` equivalent |
| --- | --- |
| Linear score `w·x + b` | `kernel = "linear"` |
| Cost penalty `C` | `cost = 0.5` |
| Same-unit measurements | `scale = FALSE` (default `TRUE` standardizes columns for you) |
| Tiles with `func_margin <= 1` | `fit$index` (row numbers) and `fit$SV` (support-vector coordinate rows) |

Notice how `scale = TRUE` protects you when one column is measured in millimeters and another in thousands of ohms, preventing a large-number column from dominating Euclidean distance.

=== step === quiz
## Reorder the Steps: Auditing a Linear SVM Rule

Put these four checks in the order you run them when evaluating a candidate boundary `(w, b)` and cost `C` on labeled training data.

::reorder {"gate":true, "prompt":"Drag the four steps into execution order (first step on top).", "ok":"Clean sequence! Raw score feeds functional margin, functional margin feeds hinge loss, and hinge loss joins 0.5 times ||w||^2 inside total cost.", "no":"Think about data dependencies: you need the raw score before functional margin, and hinge loss before the combined objective."}
- Compute the raw score `w1 * x1 + w2 * x2 + b` for every row
- Multiply by class label `y` to get each row's functional margin (or divide raw score by `||w||` for geometric distance)
- Apply `pmax(0, 1 - func_margin)` to calculate each row's hinge loss
- Combine `0.5 * sum(w^2) + C * sum(hinge)` to score the boundary
::hint Which quantity depends only on `x`, `w`, and `b`? Put that one first.
::hint `total_cost` needs `hinge` to exist before you can sum it.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Cortes, C. and Vapnik, V. (1995). [Support-Vector Networks](https://link.springer.com/article/10.1007/BF00994018), *Machine Learning*, 20(3), 273 to 297.
- James, G., Witten, D., Hastie, T., and Tibshirani, R. [An Introduction to Statistical Learning](https://www.statlearning.com/), Chapter 9: Support Vector Machines.
- Hastie, T., Tibshirani, R., and Friedman, J. [The Elements of Statistical Learning](https://hastie.su.domains/ElemStatLearn/), Chapter 12: Support Vector Machines and Flexible Discriminants.
- Meyer, D., Dimitriadou, E., Hornik, K., Weingessel, A., and Leisch, F. [CRAN Manual for e1071](https://cran.r-project.org/web/packages/e1071/index.html).

=== step === complete
## You Built the Maximum-Margin Instinct

You computed signed geometric distances to prove why dividing by `||w||` cancels rescaling, derived the `2 / ||w||` street width, and verified in base R that only the boundary-touching support vectors hold the line in place. You also evaluated hinge loss across noisy overlap and watched cost `C` trade street width against violation penalties.

Next up in Lesson 2: what happens when cracked and solid points form a ring or curve that no straight line can ever separate? That is where the kernel trick enters.
