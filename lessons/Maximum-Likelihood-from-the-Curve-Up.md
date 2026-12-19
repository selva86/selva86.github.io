---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "Learn maximum likelihood estimation from first principles: flip probability into likelihood, prevent underflow with log-likelihood, and find the peak in R with grid search and optimise()."
keywords: "maximum likelihood estimation R, MLE R tutorial, log-likelihood R, dbinom log TRUE, optimise maximum TRUE, binomial MLE"
catalog_blurb: "Score candidate parameters with log-likelihood and locate the peak in R"
post_type: "LESSON"
curriculum_id: "4.20.2"
webr: true
mathjax: false
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "2"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
lesson_access: "pro"
target_minutes: "7"
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Three flat glazed ceramic mugs resting on a kiln tile swatch: an emerald mug, an ochre mug, and a kraft mug propped tilted on a small emerald swatch" class="lesson-scene-img">

Picture a small pottery studio testing a new mug glaze. You pull a batch of 20 mugs out of the kiln: 14 come out smooth, and 6 show tiny pinholes.

Before mixing a full bucket of glaze, you want one best guess for this recipe's true smooth-mug rate `p`. Could `p` realistically be 0.20, 0.50, 0.70, or 0.95? You can score every candidate rate against the batch already sitting on the table.

=== step === quiz
## First Instinct on the Kiln Batch

Trust your gut before any formulas: out of 20 mugs, 14 came out smooth and 6 had pinholes. Which candidate smooth-mug rate `p` makes that batch easiest to believe?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Spot on. Fourteen smooth mugs out of 20 is 0.70, so a candidate rate of 0.70 puts your observed batch right at the center of what you would expect.", "no":"Compare each candidate to the share in the kiln batch: 14 smooth mugs out of 20 is 70 percent, or 0.70. Pick the rate closest to that fraction."}
- 0.20
- 0.50
- 0.70
- 0.95
::hint Divide the smooth mugs (14) by the total mugs in the batch (20).

=== step === concept
## Scoring Four Candidates on a Tiny Tray

Your instinct landed on 0.70 right away. Now let's turn that instinct into a number we can compute and compare.

Start with a tiny preview tray of 4 mugs where 3 came out smooth (`n = 4`, `k = 3`).

In R, `dbinom(3, size = 4, prob = p)` computes the chance of seeing 3 smooth mugs out of 4 if the true rate were `p`. Hold the tray fixed at `k = 3` and test four candidate rates:

| Candidate `p` | Score: `dbinom(3, 4, p)` |
| --- | --- |
| `0.25` | `0.0469` |
| `0.50` | `0.2500` |
| `0.75` | `0.4219` |
| `0.90` | `0.2916` |

Two details stand out. First, `p = 0.75` wins with the highest score (`0.4219`). Second, add the four rounded scores: `0.0469 + 0.2500 + 0.4219 + 0.2916 = 1.0104` (exact unrounded sum: `1.01035`). They already add up to more than 1.

That score, holding the observed data fixed while varying candidate `p`, is called the **likelihood**. The candidate value that maximizes it (`0.75` on this tray) is the **maximum likelihood estimate**, or **MLE**.

=== step === concept
## Probability Fixes p; Likelihood Fixes the Data

That sum of `1.01035` breaks a common assumption: likelihood scores are not probabilities over `p`. Probability and likelihood call the exact same formula, but they slide different dials.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Two side-by-side panels on the same 0.00 to 0.23 vertical scale. The left panel shows binomial probability bars for k from 0 to 20 with p fixed at 0.70 summing to 1.000. The right panel shows the smooth likelihood curve over candidate p from 0 to 1 with k fixed at 14 peaking at p equals 0.70." class="lesson-diagram">

Back on our 20-mug batch, each panel holds a different dial fixed:

- **Probability (left):** fix the glaze rate `p = 0.70` and vary the outcome `k` from `0` to `20`. Those 21 bars cover every possible kiln result, so they sum to exactly `1.000`.
- **Likelihood (right):** fix the observed batch `k = 14` and vary the candidate rate `p` from `0` to `1`. Each height scores how plausible that `p` makes the batch you got, and those scores do not need to sum to `1`.

At `k = 14` and `p = 0.70`, both panels read the exact same height (`0.19164`) because both evaluate `dbinom(14, 20, 0.70)`. What changes is which quantity stays frozen and which one moves.

=== step === quiz
## Do Likelihoods Sum to One?

Keep two results in front of you: on the 4-mug tray (`k = 3`), scores at `p = 0.25, 0.50, 0.75, 0.90` summed to `1.01035`. On the 20-mug batch (`k = 14`), the peak score is `0.19164` at `p = 0.70`.

Which statements are true?

::multi-select {"correct":[2,4], "gate":true, "ok":"Exact. Probability sums to 1 across possible outcomes k when p is fixed, whereas likelihood holds k fixed and ranks candidate values of p without summing to 1.", "no":"Check the two axes carefully: likelihood scores are not probabilities that p is true, and they do not have to sum to 1."}
- The score 0.19164 means there is about a 19 percent chance that the true rate p equals 0.70.
- With p fixed at 0.70, the probabilities for k = 0 through 20 sum to 1.
- Scores from a likelihood curve must add up to 1 across all candidate values of p.
- Likelihood compares how plausible each candidate p makes the observed batch k = 14.
::hint Ask which axis sums to 1: summing across possible outcomes k, or summing across candidate rates p?
::hint On the 4-mug tray, four candidate scores already added up to 1.01035.

=== step === widget
## Step From Nine Bars to a Smooth Curve

Now score the full 20-mug test batch (`k = 14` smooth) across nine evenly spaced candidate rates from `p = 0.1` to `p = 0.9`. Toggle between **bar** and **line** to move from discrete scores to a curve, then press **Run this chart** to render the live `ggplot2` plot in the page.

::widget chart-plotter {"data":[{"x":0.1,"y":0},{"x":0.2,"y":0},{"x":0.3,"y":0.00022},{"x":0.4,"y":0.00485},{"x":0.5,"y":0.03696},{"x":0.6,"y":0.12441},{"x":0.7,"y":0.19164},{"x":0.8,"y":0.1091},{"x":0.9,"y":0.00887}],"geoms":["bar","line"],"x":"p","y":"likelihood"}

Notice two things: `p = 0.7` towers over every neighbor at `0.19164`, and the first two bars (`p = 0.1` and `p = 0.2`) round to `0` at five decimal places (their exact values are `2.06e-10` and `1.66e-06`).

=== step === concept
## When Tiny Products Collapse to Zero

Notice how quickly `p = 0.1` and `p = 0.2` shrank to almost nothing with just 20 mugs. Even at the winning rate `p = 0.7`, multiplying one probability factor per mug (without the ordering count) shrinks fast: `0.7^14 * 0.3^6 = 4.94e-06`.

Why track the raw per-mug product `p^k * (1 - p)^(n - k)`? Because `dbinom()` only multiplies it by the fixed count of mug orderings, which never depends on `p` (scaling `4.94e-06` up to `0.19164` without moving the peak). In general likelihood formulas, you multiply one factor per observation directly.

Watch what happens to `0.7^k * 0.3^(n - k)` as kiln batches grow at a 70 percent smooth share:

| Total mugs `n` | Smooth mugs `k` | Raw product `0.7^k * 0.3^(n - k)` |
| --- | --- | --- |
| `20` | `14` | `4.94e-06` |
| `200` | `140` | `8.73e-54` |
| `1,000` | `700` | `5.07e-266` |

Standard 64-bit numbers cannot store positive values smaller than about `5e-324`; anything below halfway (`2.5e-324`) rounds down to exact `0`. For our 70% smooth batch, that happens around 1,220 mugs.

That silent collapse to zero is called **underflow**. On a full season of `n = 2,000` mugs (`k = 1,400` smooth), raw multiplication erases the difference between a good candidate rate and a terrible one.

=== step === concept
## Turning Tiny Products Into Plain Sums

Taking the natural logarithm with `log()` fixes underflow without moving the answer. Check two concrete numbers first:

- `log(0.7 * 0.3)` is `-1.561`, matching `log(0.7) + log(0.3)` (`-0.357 + (-1.204) = -1.561`).
- At `p = 0.7`, `dbinom(14, 20, 0.7)` is `0.19164`, beating `p = 0.5` (`0.03696`); after `log()`, `-1.652` still beats `-3.298`.

Two general rules do all the work:

| Rule | What it means for our mug batch |
| --- | --- |
| **Products turn into sums:** `log(a * b) = log(a) + log(b)` | `log(p^k * (1 - p)^(n - k))` becomes `k * log(p) + (n - k) * log(1 - p)`: a plain sum of modest negative numbers instead of multiplying 2,000 fractions into a vanishing product. |
| **The peak never moves:** `log()` only rises as its input grows | If candidate A beats candidate B before the log, `log(A)` still beats `log(B)` after the log. |

=== step === concept
## The Log-Likelihood Curve

Putting that logarithm on the vertical axis gives the **log-likelihood**. Because probabilities sit below 1, every log score is negative (or zero), so maximizing it means picking the **least negative** value.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/likelihood-vs-loglik.svg" alt="Two stacked curves for n equals 20 and k equals 14 sharing one vertical dashed line at p equals 0.70. Raw likelihood looks flat at 0.00000 when p is 0.10, while log-likelihood clearly reads -22.3." class="lesson-diagram">

At `p = 0.10`, raw likelihood looks flat at `0.00000`, while R's direct log score `dbinom(14, 20, 0.10, log = TRUE)` clearly reads `-22.3`.

That `-22.3` includes the log of the fixed count of mug orderings (unlike the raw sequence sum `k * log(p) + (n - k) * log(1 - p)`), and both curves still share the exact peak at `p = 0.70`.

=== step === quiz
## Predict What Happens on a 2,000-Mug Season

Over a full season, the studio fires `n = 2,000` mugs and gets `k = 1,400` smooth (`600` with pinholes). The code below scores `p = 0.7` against `p = 0.5` first with raw products, then with log sums.

::predict {"correct":3, "gate":true, "code":"c(\n  raw_07 = 0.7^1400 * 0.3^600,\n  raw_05 = 0.5^1400 * 0.5^600,\n  log_07 = 1400 * log(0.7) + 600 * log(0.3),\n  log_05 = 1400 * log(0.5) + 600 * log(0.5)\n)", "ok":"Right on. Both raw products underflow straight to 0, wiping out the winner, while the log sums stay cleanly finite and put p = 0.7 (-1221.73) well above p = 0.5 (-1386.29).", "no":"Remember how underflow behaves: multiplying 2,000 fractions forces both raw products to 0. On the log scale, both scores stay negative and finite, and the least negative one wins."}
- raw_07 is slightly above raw_05, and both log sums are positive.
- Both raw products are 0, and both log sums tie at -1386.29.
- Both raw products underflow to 0, while log_07 (-1221.73) clearly beats log_05 (-1386.29).
- raw_07 is 0.0195 and raw_05 is 0, so logs are not needed here.
::hint Multiplying `0.7^1400 * 0.3^600` (about `2.6e-531`) or `0.5^1400 * 0.5^600` (about `8.7e-603`) shrinks far below `5e-324`, so raw multiplication returns `0` for both rates.
::hint Since probabilities are less than 1, log(p) is negative; the stronger candidate has the less negative sum.

=== step === concept
## Grid Search in R With log = TRUE

To locate the peak in R without checking values by hand, build a grid of candidate rates with `seq()`, score them all at once with `dbinom(..., log = TRUE)`, and find the winning position with `which.max()`.

```r
# Score a grid of smooth-mug rates for 14 smooth out of 20
p_grid <- seq(0.1, 0.9, by = 0.1)
log_lik <- dbinom(14, size = 20, prob = p_grid, log = TRUE)
best_i <- which.max(log_lik)
c(best_p = p_grid[best_i], best_loglik = round(log_lik[best_i], 3))
#>      best_p best_loglik
#>       0.700      -1.652
```

Here `best_p = 0.700` picks a 70% smooth-mug rate, and `best_loglik = -1.652` is the least negative log-likelihood on the grid (the peak height). Notice two practical details:

- `which.max(log_lik)` returns the **position** of the least negative score (`7`), not the score itself, so `p_grid[best_i]` extracts `0.7`. Passing `log = TRUE` tells R to work directly in log space rather than computing a tiny probability first and calling `log()` afterward.
- On the 2,000-mug season, `dbinom(1400, 2000, p, log = TRUE)` gives `-3.939` at `0.7` and `-168.505` at `0.5`. Just as on the 20-mug batch, adding the log of the fixed count of mug orderings shifts `-1221.73` (`p = 0.7`) and `-1386.29` (`p = 0.5`) up equally, keeping the `164.566` gap and peak unchanged.

=== step === quiz
## Complete the Grid Search

Using `p_grid <- seq(0.1, 0.9, by = 0.1)`, fill in the two blanks so R scores the 20-mug batch (`k = 14`) safely on the log scale and returns the winning candidate rate `p`.

::fill-blank {"gate":true, "prompt":"log_lik <- dbinom(14, 20, prob = p_grid, ___); p_grid[___(log_lik)]", "blanks":["log = TRUE","which.max"], "bank":["log = TRUE","log = FALSE","which.max","which.min","max"], "ok":"Nice. log = TRUE scores the batch directly in log space, and which.max() returns the position of the least negative score so p_grid[...] pulls out 0.7.", "no":"Match each slot to its job: the first argument selects the log scale inside dbinom(), and the second function returns the index of the highest score, not the score itself."}
::hint Ask dbinom() to return natural log probabilities directly to prevent underflow.
::hint max(log_lik) gives -1.652, not an index. Use the function that returns where the peak sits.

=== step === concept
## Finding the Exact Peak With optimise()

A grid spaced by `0.1` can only land on `0.6`, `0.7`, or `0.8`. If a recipe's true peak sits at `0.73` or `0.425`, a coarse grid steps right over it.

To search continuously across every rate between `0` and `1`, wrap the log-likelihood in a one-argument `function(p)` and pass it to `optimise()` (R also accepts the US spelling `optimize()`).

```r
# Maximize the binomial log-likelihood for 14 smooth out of 20
ll_mugs <- function(p) dbinom(14, size = 20, prob = p, log = TRUE)

# Full interval with maximum = TRUE finds the peak
optimise(ll_mugs, interval = c(0, 1), maximum = TRUE)
#> $maximum
#> [1] 0.7000058
#>
#> $objective
#> [1] -1.652142

# Two common traps: forgetting maximum = TRUE, or narrowing the interval
optimise(ll_mugs, interval = c(0.01, 0.99))$minimum
#> [1] 0.01006413
optimise(ll_mugs, interval = c(0.01, 0.50), maximum = TRUE)$maximum
#> [1] 0.4999559
```

- `$maximum` is the winning rate (`0.7000058`, matching `14/20 = 0.70` within `optimise()`'s default tolerance of about `0.0001`), and `$objective` is the log-likelihood height there (`-1.652142`).
- **Trap 1 (default minimizes):** leave off `maximum = TRUE` and `optimise()` returns `$minimum` instead, hunting for the **lowest** point and plunging to `0.01006413` at the left end of `c(0.01, 0.99)`. Insetting slightly from `0` and `1` makes that edge clamp easy to spot instead of showing a tiny number near `0`.
- **Trap 2 (narrow interval):** `optimise()` never leaves `interval`. Passing `c(0.01, 0.50)` stops flush against the right wall at `0.4999559` because `0.70` sits outside the search range.

=== step === quiz
## Match Each optimise() Call to Its Output

All three calls below reuse `ll_mugs <- function(p) dbinom(14, size = 20, prob = p, log = TRUE)` on the 20-mug batch (`k = 14`). Match each call to the rate `p` it returns.

::match {"gate":true, "prompt":"Pair each optimise() call with the rate p it returns:", "pairs":[["optimise(ll_mugs, c(0.01, 0.99))","About 0.01 (minimizes to left edge)"],["optimise(ll_mugs, c(0.01, 0.50), maximum = TRUE)","About 0.50 (clamped at right wall)"],["optimise(ll_mugs, c(0, 1), maximum = TRUE)","About 0.70 (true peak)"]], "ok":"All three matched. Always verify both arguments before trusting an MLE: maximum = TRUE to climb to the peak, and an interval wide enough to contain it.", "no":"Check two things in each call: without maximum = TRUE it searches downward to the edge, and it can never search past the endpoints of interval."}
::hint By default, optimise() minimizes the function instead of maximizing it.
::hint When the true peak lies outside interval, optimise() stops right against the nearest wall.

=== step === tryit
## Try It: Estimate a Second Glaze Recipe

The studio tests a second glaze recipe on `n = 40` bowls and pulls `k = 17` smooth bowls from the kiln.

Write a one-argument log-likelihood function using `dbinom(..., log = TRUE)`, then call `optimise(..., maximum = TRUE)` over `c(0, 1)` (or a wide interior range like `c(0.001, 0.999)`). Click **Run** to confirm your peak lands near `17/40 = 0.425`, then click **Check**.

```r
# Estimate the smooth-bowl rate for k = 17 smooth out of n = 40 bowls
ll_bowls <- function(p) {
  # Return the binomial log-likelihood at candidate rate p
}

# Call optimise() over c(0, 1) with maximum = TRUE
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[^A-Za-z0-9._#\\n])?optimi[sz]e[ \\t]*[(](?=(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*[)])(?:(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*(?:interval\\s*=\\s*)?c\\s*[(]\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)\\s*,\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)\\s*[)](?:\\s|#[^\\n]*\\n)*[,)])|(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*lower\\s*=\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*upper\\s*=\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)]))(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*maximum\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[^A-Za-z0-9._#\\n])?((?!(?:TRUE|FALSE|T|F|NA|NULL|Inf|NaN)(?![A-Za-z0-9._]))[A-Za-z._][A-Za-z0-9._]*)[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(]\\s*((?!(?:TRUE|FALSE|T|F|NA|NULL|Inf|NaN)(?![A-Za-z0-9._]))[A-Za-z._][A-Za-z0-9._]*)\\s*[)](?:(?:\\s|#[^\\n]*\\n)*\\{(?:(?:[^}#]|#[^\\n]*\\n)*?[^A-Za-z0-9._}#])?dbinom[ \\t]*[(](?=(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*[)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*x\\s*=\\s*17(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*17(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*size\\s*=\\s*40(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*40(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*prob\\s*=\\s*\\2(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*\\2(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*log\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])|(?:\\s|#[^\\n]*\\n)*(?:return\\s*[(](?:\\s|#[^\\n]*\\n)*)?dbinom[ \\t]*[(](?=(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*[)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*x\\s*=\\s*17(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*17(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*size\\s*=\\s*40(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*40(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*prob\\s*=\\s*\\2(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*\\2(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*log\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]))(?=(?:[^#\\n;]*;(?:[^#\\n]*[^A-Za-z0-9._#\\n])?|[\\s\\S]*\\n(?:[^#\\n]*[^A-Za-z0-9._#\\n])?)optimi[sz]e[ \\t]*[(](?=(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*[)])(?=(?:\\s|#[^\\n]*\\n)*(?:f\\s*=\\s*)?\\1(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]|(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*f\\s*=\\s*\\1(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])(?:(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*(?:interval\\s*=\\s*)?c\\s*[(]\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)\\s*,\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)\\s*[)](?:\\s|#[^\\n]*\\n)*[,)])|(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*lower\\s*=\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*upper\\s*=\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)]))(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*maximum\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[^A-Za-z0-9._#\\n])?optimi[sz]e[ \\t]*[(](?=(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*[)])(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*(?:f\\s*=\\s*)?function[ \\t]*[(]\\s*((?!(?:TRUE|FALSE|T|F|NA|NULL|Inf|NaN)(?![A-Za-z0-9._]))[A-Za-z._][A-Za-z0-9._]*)\\s*[)](?:\\s|#[^\\n]*\\n)*(?:\\{(?:\\s|#[^\\n]*\\n)*)?(?:return\\s*[(](?:\\s|#[^\\n]*\\n)*)?dbinom[ \\t]*[(](?=(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*[)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*x\\s*=\\s*17(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*17(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*size\\s*=\\s*40(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*40(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*prob\\s*=\\s*\\3(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]|(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?:[^(),#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*\\3(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(][^()#;]*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*log\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)]))(?:(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*(?:interval\\s*=\\s*)?c\\s*[(]\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)\\s*,\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)\\s*[)](?:\\s|#[^\\n]*\\n)*[,)])|(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*lower\\s*=\\s*(?:0(?:\\.0+[1-9]\\d*|\\.0+)?|\\.0+[1-9]\\d*|1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*upper\\s*=\\s*(?:1(?:\\.0+)?|0\\.99\\d*|\\.99\\d*|1[ \\t]*-[ \\t]*1e-[1-9]\\d*)(?:\\s|#[^\\n]*\\n)*[,)]))(?=(?:(?:[^()#;]|[(](?:[^()#;]|[(][^()#;]*[)])*[)]|#[^\\n]*\\n)*,)?(?:\\s|#[^\\n]*\\n)*maximum\\s*=\\s*T(?:RUE)?(?![A-Za-z0-9._])(?:\\s|#[^\\n]*\\n)*[,)])))", "gate":true, "ok":"Great work. Your log-likelihood function uses dbinom(17, 40, p, log = TRUE), and optimise(..., maximum = TRUE) over the full range finds about 0.425 (matching 17 / 40).", "no":"Make sure your code includes: a one-argument function(p) returning dbinom(17, 40, p, log = TRUE), and optimise() over c(0, 1) (or a wide range like c(0.001, 0.999)) with maximum = TRUE. Paste only R code, not console output."}
::hint Inside ll_bowls, return dbinom(17, size = 40, prob = p, log = TRUE).
::hint Call optimise(ll_bowls, interval = c(0, 1), maximum = TRUE) right below the function definition.
::solution
```r
# Maximize the binomial log-likelihood for 17 smooth bowls out of 40
ll_bowls <- function(p) dbinom(17, size = 40, prob = p, log = TRUE)
optimise(ll_bowls, interval = c(0, 1), maximum = TRUE)
#> $maximum
#> [1] 0.4249993
#>
#> $objective
#> [1] -2.065294
```

=== step === concept
## When the Curve Beats a Shortcut Formula

Compare both kiln glaze batches side by side:

| Glaze batch | Simple share `k / n` | `optimise()` result | Peak log-likelihood |
| --- | --- | --- | --- |
| Mugs (`14` smooth of `20`) | `0.700` | `0.7000058` | `-1.652` |
| Bowls (`17` smooth of `40`) | `0.425` | `0.4249993` | `-2.065` |

For a simple binomial count, the MLE matches `k / n` right away, and `optimise()` lands within its default tolerance of about `0.0001`.

Why draw the curve and call `optimise()` when `k / n` is so easy?

The moment a model stops giving you a clean fraction shortcut, the exact same three-step recipe still works:

- Write the log-likelihood as a function of the candidate parameter.
- Stay on the log scale so products stay finite.
- Search the curve for its peak.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats manual: Binomial distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - official documentation for dbinom() and its log = TRUE argument.
- [R stats manual: One-dimensional optimization](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html) - details on optimise(), interval, and maximum = TRUE.
- [Maximum likelihood estimation (Wikipedia)](https://en.wikipedia.org/wiki/Maximum_likelihood_estimation) - background on likelihood functions and log-likelihood maximization.
- [Seeing Theory (Brown University)](https://seeing-theory.brown.edu/) - interactive visual guide to probability distributions and inference.

=== step === complete
## Well Done

You can now hold observed data fixed and score candidate parameter values with likelihood, not probabilities summing to 1.

You can also prevent underflow with `log()` while keeping the same peak, then locate it in R via `dbinom(..., log = TRUE)` with a grid search or `optimise(..., maximum = TRUE)`.
