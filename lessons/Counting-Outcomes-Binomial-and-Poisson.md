---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Distinguish fixed-trial Binomial counts from open-ended Poisson rates, compute exact and tail probabilities in R, and spot overdispersion when variance exceeds the mean."
keywords: "binomial distribution R, poisson distribution R, dbinom, pbinom, dpois, ppois, overdispersion, variance to mean ratio"
post_type: "LESSON"
curriculum_id: "4.10.3"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "4"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
course_next: "Why-Averages-Go-Normal.html"
catalog_blurb: "Tell a fixed-count problem from an open-ended one, and compute either exactly."
---

=== step === cover
## Binomial and Poisson Distributions

<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="A kraft tray holding a fixed stack of bound booklets beside a round timer and a brass desk bell with order slips" class="lesson-scene-img">

Picture a Tuesday morning at a neighborhood print shop. Two whole-number questions sit on your desk before you even finish your coffee:

- A stitched stack of 10 event booklets came off the bench, and each booklet can pick up a smudged cover. How many booklets in the stack will need a reprint?
- Between 10:00 and 11:00 AM, walk-in poster orders trickle in at the counter. How many orders will land during that hour?

Both answers are counts: `0`, `1`, `2`, and up. Yet treating them with the same probability formula can give you a very wrong risk estimate.

Let's separate the two problems, score each one exactly in R, and spot when real-world counts refuse to cooperate.

=== step === concept
## Two shapes of counting

Look at what stops each count from growing forever:

- **Smudged booklets in a stack of 10:** you have exactly `n = 10` booklets, each with an independent `20%` chance (`p = 0.2`) of a smudge. An outcome of `11` is impossible because there is no eleventh booklet. A fixed-ceiling count like this follows a **Binomial** distribution.
- **Walk-in poster orders in one hour:** customers show up independently at an average rate of `2` per hour (`lambda = 2`). Nothing locks the shop door at `10` customers, so `11`, `12`, or more orders are rare rather than impossible. An open-ended count in a fixed window follows a **Poisson** distribution.

Notice both setups share the exact same average of `2` (`10 * 0.2 = 2` smudged booklets, and `2` walk-in orders per hour). The diagram below puts their exact probability bars on the same vertical scale so you can see how a hard ceiling changes the shape.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson.svg" alt="Side-by-side probability bar charts comparing Binomial(10, 0.2) with a hard cap at 10 against open-ended Poisson(lambda = 2)" class="lesson-diagram">

The Binomial bars stop at the dashed wall at `10` and pile slightly higher around the center (`0.302` at `2`). The Poisson bars dip a touch lower in the middle (`0.271` at `2`), put more weight on `0` (`0.135` vs `0.107`), and keep trailing past `10`.

=== step === quiz
## Match each shop count to its rule

Before writing any code, test the ceiling rule on four everyday counts. Match each situation on the left with the right model description on the right.

::match {"gate":true, "prompt":"Match each count to Binomial (fixed ceiling) or Poisson (open-ended rate):", "pairs":[["Defects in a box of 25 laminated badges","Binomial: n = 25, hard cap at 25"],["Incoming phone calls per hour","Poisson: fixed hour, no upper cap"],["No-shows among 18 booked pickup slots","Binomial: n = 18, hard cap at 18"],["Paper jams across a 40-hour print week","Poisson: fixed week, no upper cap"]], "ok":"Clean sort. Boxes and booked slots impose a hard ceiling n (Binomial), while arrivals and jams over a time window have no upper cap (Poisson).", "no":"Check whether a fixed number of items limits the maximum possible count. If yes, pick Binomial; if the count tracks events arriving in a window with no cap, pick Poisson."}
::hint Ask yourself: could the count ever climb past a fixed number of tickets, slots, or items?
::hint Fixed batch or slot counts belong to Binomial; open-ended event counts per hour or week belong to Poisson.

=== step === widget
## Watch 10-booklet stacks play out

Suppose your shop considers a 10-booklet stack a bad batch when `4 or more` booklets come out smudged. Before computing the exact probabilities, simulate 10-booklet stacks below.

Each button runs independent groups of `10` booklets where each booklet smudges `20%` of the time. Press **Run 1,000** and watch where the bars pile up and how often chance reaches `4` or more (the ochre bars).

::widget luck-simulator {"trials": 10, "p": 0.2, "observed": 4, "unit": "smudged booklets", "seed": 42}

Notice the x-axis ends hard at `10`, most stacks land on `1`, `2`, or `3`, and roughly `12%` of simulated stacks hit `4 or more`. Next, let's get those probabilities directly without simulating a single stack.

=== step === concept
## Exact single-count probabilities

In R, every discrete (counting) distribution has a `d` function that returns the exact probability of landing on one specific value `k` (think of `d` for a single dot on the chart):

- `dbinom(k, size = n, prob = p)` gives the exact chance of `k` successes in `n` independent trials, each with chance `p`.
- `dpois(k, lambda)` gives the exact chance of `k` events in one fixed window when the average rate is `lambda`.

Start with one exact count first (we will add them up for `4 or more` next): compute the chance of **exactly 2** smudged booklets and **exactly 2** walk-in poster orders.

```r
# Compare exact probabilities for k = 2 in both print-shop counts
bin_k2 <- dbinom(2, size = 10, prob = 0.2)
pois_k2 <- dpois(2, lambda = 2)
round(c(binomial_k2 = bin_k2, poisson_k2 = pois_k2), 4)
#> binomial_k2  poisson_k2 
#>      0.3020      0.2707
```

Both numbers match the bar heights labeled earlier in the diagram: `0.3020` for Binomial and `0.2707` for Poisson. Notice the Binomial bar sits higher on `2` even though both counts average `2`. We will see why when we compare their spread (variance).

=== step === quiz
## Predict the edge case at k = 11

Both `dbinom()` and `dpois()` accept any whole number `k`. Predict what R prints when you ask whether `k = 11` has probability greater than zero in each print-shop model.

::predict {"correct":2, "gate":true, "code":"c(bin_11 = dbinom(11, size = 10, prob = 0.2) > 0,\n  pois_11 = dpois(11, lambda = 2) > 0)", "ok":"Right. A 10-booklet stack can never have 11 smudged booklets, so dbinom() returns exactly 0 (FALSE). Poisson has no upper cap, so dpois(11, lambda = 2) is tiny (about 0.000007) but still strictly positive (TRUE).", "no":"Remember the ceiling difference between the two models. One stops strictly at size = 10; the other assigns a positive chance to every whole number from 0 upward."}
- `bin_11 = TRUE, pois_11 = TRUE`
- `bin_11 = FALSE, pois_11 = TRUE`
- `bin_11 = FALSE, pois_11 = FALSE`
- `bin_11 = TRUE, pois_11 = FALSE`
::hint Can 11 out of 10 booklets come out smudged?
::hint Does a Poisson distribution have any hard upper limit on arrivals in an hour?

=== step === concept
## Tail probabilities and the off-by-one trap

At the print counter, you rarely care only about **exactly 4** smudges or **exactly 4** orders. You want to know the risk of **at least 4** (reprint threshold, or time to call a backup person to the counter).

R's `p` functions add up the lower tail from `0` through `k`, inclusive:

- `pbinom(k, size = n, prob = p)` gives the chance of **at most k** (`0, 1, ..., k`).
- `ppois(k, lambda)` gives the chance of **at most k** (`0, 1, ..., k`).

To get an upper tail, subtract the opposite outcome from `1`. Watch the **off-by-one** boundary carefully:

- **At least 4** (`4, 5, 6, ...`) is everything except `0, 1, 2, 3`, so you subtract `pbinom(3, ...)` or `ppois(3, ...)`.
- **More than 4** (`5, 6, 7, ...`) excludes `4` as well, so you subtract `pbinom(4, ...)` or `ppois(4, ...)`.

Run this block to compare those exact tails.

```r
# Compute cumulative and upper-tail probabilities for both shop counts
bin_at_most_3 <- pbinom(3, size = 10, prob = 0.2)
bin_at_least_4 <- 1 - pbinom(3, size = 10, prob = 0.2)
pois_at_least_4 <- 1 - ppois(3, lambda = 2)
pois_more_than_4 <- 1 - ppois(4, lambda = 2)
round(c(bin_le3 = bin_at_most_3, bin_ge4 = bin_at_least_4,
        pois_ge4 = pois_at_least_4, pois_gt4 = pois_more_than_4), 4)
#>  bin_le3  bin_ge4 pois_ge4 pois_gt4 
#>   0.8791   0.1209   0.1429   0.0527
```

That `0.1209` (`12.1%`) matches what your 1,000-stack simulation showed. And look how badly an off-by-one slip distorts the Poisson staffing call: `1 - ppois(3, lambda = 2)` is `14.3%`, whereas `1 - ppois(4, lambda = 2)` drops all the way to `5.3%`.

=== step === quiz
## Nail the tail boundary

Fill in the two blanks so each expression answers the exact wording requested.

::fill-blank {"gate":true, "prompt":"For walk-in orders averaging 2 per hour, the probability of at least 5 orders is 1 - ___(4, lambda = 2), and the probability of at most 5 orders is ppois(___, lambda = 2).", "blanks":["ppois","5"], "bank":["ppois","dpois","4","5","6"], "ok":"Spot on. Use ppois() for cumulative tails (never dpois()), subtract 0 through 4 to leave 5 or more, and pass 5 directly to include 0 through 5.", "no":"Remember two rules: dpois() scores only one exact count while ppois() adds 0 through k, and at least 5 excludes 0 through 4."}
::hint Which prefix adds up 0 through k: d or p?
::hint At most 5 includes the number 5 itself.

=== step === concept
## Checking mean and variance

To see why Binomial piled higher at `k = 2` (and to set up a quick check for real count data), compare each model's center (mean) and spread (variance).

For our two print-shop counts, both average `2.0`, yet Binomial sits tighter:

- **Binomial(10, 0.2):** `mean = 10 * 0.2 = 2.0`, and `variance = 10 * 0.2 * (1 - 0.2) = 1.6`.
- **Poisson(2):** `mean = 2.0`, and `variance = 2.0`.

In general:

- **Binomial:** `mean = n * p` and `variance = n * p * (1 - p)`. Because `1 - p` is less than `1` whenever `p > 0`, the variance stays strictly smaller than the mean.
- **Poisson:** `mean = lambda` and `variance = lambda`. Constant-rate independent arrivals lock spread equal to the average rate, with no extra knob to shrink or stretch it independently.

=== step === concept
## Verifying the formulas directly in R

Instead of taking those formulas on faith, verify them straight from the exact probabilities in R. Both `dbinom()` and `dpois()` are vectorized: passing a sequence like `0:10` returns all 11 probabilities at once, so you can multiply each count `k` by its probability `prob_k` and add them up with `sum()`:

- `sum(k * prob_k)` computes the probability-weighted mean across every count.
- `sum((k - mean)^2 * prob_k)` computes the probability-weighted squared gap (variance) from that mean.

```r
# Verify exact mean and variance for Binomial(10, 0.2) and Poisson(2)
k_bin <- 0:10
p_bin <- dbinom(k_bin, size = 10, prob = 0.2)
mean_bin <- sum(k_bin * p_bin)
var_bin <- sum((k_bin - mean_bin)^2 * p_bin)

k_pois <- 0:30
p_pois <- dpois(k_pois, lambda = 2)
mean_pois <- sum(k_pois * p_pois)
var_pois <- sum((k_pois - mean_pois)^2 * p_pois)

round(c(bin_mean = mean_bin, bin_var = var_bin,
        pois_mean = mean_pois, pois_var = var_pois), 4)
#>  bin_mean   bin_var pois_mean  pois_var 
#>       2.0       1.6       2.0       2.0
```

We sum `0:30` for Poisson because the probability past `30` when `lambda = 2` is effectively zero. Every formula checks out to the decimal: both means are `2.0`, while the variance is `1.6` for Binomial and `2.0` for Poisson.

=== step === quiz
## Slide to the Binomial variance

Suppose a larger press tray holds `n = 20` booklets, and each booklet has a `p = 0.5` chance of a fold crease (so the average is `10` creased booklets per tray).

The slider starts at the mean (`10`). Move it to the exact **variance** of this Binomial count.

::slider-guess {"gate":true, "min":0, "max":15, "step":0.5, "start":10, "answer":5, "tol":0.5, "label":"Exact variance for Binomial(n = 20, p = 0.5):", "unit":"", "ok":"Exact: 20 × 0.5 × (1 - 0.5) = 5.0, half as large as the mean. A Poisson model with mean 10 would wrongly double the variance to 10.", "no":"Do not leave the variance equal to the mean. Multiply n × p by (1 - p) to compute the Binomial variance."}
::hint Start from the mean: n × p = 20 × 0.5 = 10.
::hint Now multiply that mean by (1 - p), which is 1 - 0.5 = 0.5.

=== step === concept
## When real counts break Poisson

Now step away from the tidy textbook assumptions and look at **30 real morning hours** (10:00 to 11:00 AM) logged at the print shop counter. Rainy weekdays bring zero walk-ins; street-fair mornings bring a sudden rush of `6`, `7`, or `8` orders.

Compare the observed bars to the ochre `Poisson(lambda = 2)` line below.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/overdispersion-compare.svg" alt="Observed walk-in counts across 30 mornings compared with Poisson(lambda = 2) predictions, showing excess zeros and a heavier rush-morning tail" class="lesson-diagram">

The plain Poisson line misses on **both ends** even though the average matches exactly (`2.0`). It expects too many middling `1`, `2`, and `3` mornings, and far too few quiet `0`s or busy `5+` rushes.

When a count dataset has sample variance far greater than its sample mean (a variance-to-mean ratio well above `1`), that mismatch is called **overdispersion**. Next, measure that spread directly in R.

=== step === concept
## Diagnosing overdispersion in R

Now compute the variance-to-mean ratio and tail gaps on the 30-morning log (`walk_ins` below). Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean(walk_ins == 0)` gives the share of hours with zero walk-ins, and `mean(walk_ins >= 5)` gives the share with `5` or more.

Run this diagnostic check on the 30-morning log:

```r
# Check mean, variance, and tail gaps across 30 real morning hours
walk_ins <- c(0, 2, 1, 0, 5, 0, 1, 7, 0, 3,
              1, 0, 4, 2, 0, 1, 6, 0, 1, 2,
              0, 4, 5, 1, 0, 8, 3, 1, 0, 2)
avg <- mean(walk_ins)
spread <- var(walk_ins)
round(c(mean = avg, var = spread, ratio = spread / avg), 2)
#>  mean   var ratio 
#>  2.00  5.24  2.62

round(c(obs_0 = mean(walk_ins == 0), pois_0 = dpois(0, lambda = avg),
        obs_5plus = mean(walk_ins >= 5), pois_5plus = 1 - ppois(4, lambda = avg)), 3)
#>      obs_0     pois_0  obs_5plus pois_5plus 
#>      0.333      0.135      0.167      0.053
```

The ratio is `5.24 / 2.00 = 2.62`, more than two and a half times what Poisson assumes.

- **Quiet 0 mornings:** Poisson predicts `13.5%`, but they happened `33.3%` of the time.
- **Busy 5+ rush mornings:** Poisson predicts `5.3%`, but they happened `16.7%` of the time (more than triple as often).

Always check `var(y) / mean(y)` for any count vector `y` before trusting plain Poisson probabilities.

=== step === quiz
## Spot the overdispersed counts

You receive four quick summary logs from different corners of the shop. Which of them show clear **overdispersion** (sample variance far above the sample mean, breaking the Poisson variance = mean rule)?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Both daily walk-in orders (ratio 3.29) and weekly returns (ratio 3.44) have variance more than triple their mean. Hourly calls sit right next to a ratio of 1, and defective booklets per 10-booklet stack have variance below the mean, which fits Binomial rather than overdispersion.", "no":"Compare variance to mean for each summary. Overdispersion means variance is much larger than mean (ratio well above 1), not close to 1 and not smaller than the mean."}
- Daily walk-in orders with mean = 2.4 and variance = 7.9
- Hourly phone calls with mean = 4.0 and variance = 4.1
- Weekly reprint returns with mean = 1.8 and variance = 6.2
- Defective booklets per 10-booklet stack with mean = 2.0 and variance = 1.6
::hint Compute variance / mean roughly for each row.
::hint Overdispersion requires variance much bigger than the mean; variance smaller than the mean points toward a Binomial-style cap.

=== step === tryit
## Score a batch and flag a count log

Your afternoon sticker-sheet run has `15` sheets, and each sheet independently has a `0.25` chance of a miscut. You also have 10 days of rush courier pickups stored in `pickups`.

Replace the two `NA` placeholders in the code below so that:

1. `prob_at_least_6` computes the exact probability of **at least 6** miscut sheets out of `15` using `pbinom()`.
2. `disp_ratio` computes the variance-to-mean ratio using `var()` and `mean()` on `pickups`.

Run the code to check both numbers, then press **Check**.

```r
# Compute P(at least 6 miscuts out of 15) and the variance-to-mean ratio for pickups
pickups <- c(0, 1, 0, 0, 5, 2, 0, 7, 1, 4)

prob_at_least_6 <- NA
disp_ratio <- NA
c(prob_at_least_6 = prob_at_least_6, disp_ratio = disp_ratio)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*)?[ \\t]*(?:[A-Za-z._][A-Za-z0-9._]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:round|print)[ \\t]*[(][ \\t]*)?(?:1\\s*-\\s*\\bpbinom[(]\\s*(?:(?:q\\s*=\\s*)?5(?![0-9.])\\s*,\\s*(?:size\\s*=\\s*)?15(?![0-9.])\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.250*(?![0-9.])(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T)\\b)?|(?![^()#]*\\b(q|size|prob|lower\\.tail)\\s*=[^()#]*\\b\\1\\s*=)(?!5(?![0-9.])\\s*,[^()#]*\\bq\\s*=)(?=(?:(?:q\\s*=\\s*)?5(?![0-9.])\\s*,|[^()#]*\\bq\\s*=\\s*5(?![0-9.])\\s*[,)]))(?=[^()#]*\\bsize\\s*=\\s*15(?![0-9.])\\s*[,)])(?=[^()#]*\\bprob\\s*=\\s*0?\\.250*(?![0-9.])\\s*[,)])(?:(?:q\\s*=\\s*)?5(?![0-9.])|size\\s*=\\s*15(?![0-9.])|prob\\s*=\\s*0?\\.250*(?![0-9.])|lower\\.tail\\s*=\\s*(?:TRUE|T)\\b)(?:\\s*,\\s*(?:q\\s*=\\s*5(?![0-9.])|size\\s*=\\s*15(?![0-9.])|prob\\s*=\\s*0?\\.250*(?![0-9.])|lower\\.tail\\s*=\\s*(?:TRUE|T)\\b)){2,3})\\s*[)]|\\bpbinom[(]\\s*(?:(?:q\\s*=\\s*)?5(?![0-9.])\\s*,\\s*(?:size\\s*=\\s*)?15(?![0-9.])\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.250*(?![0-9.])\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\b|(?![^()#]*\\b(q|size|prob|lower\\.tail)\\s*=[^()#]*\\b\\2\\s*=)(?!5(?![0-9.])\\s*,[^()#]*\\bq\\s*=)(?=(?:(?:q\\s*=\\s*)?5(?![0-9.])\\s*,|[^()#]*\\bq\\s*=\\s*5(?![0-9.])\\s*[,)]))(?=[^()#]*\\bsize\\s*=\\s*15(?![0-9.])\\s*[,)])(?=[^()#]*\\bprob\\s*=\\s*0?\\.250*(?![0-9.])\\s*[,)])(?=[^()#]*\\blower\\.tail\\s*=\\s*(?:FALSE|F)\\b\\s*[,)])(?:(?:q\\s*=\\s*)?5(?![0-9.])|size\\s*=\\s*15(?![0-9.])|prob\\s*=\\s*0?\\.250*(?![0-9.])|lower\\.tail\\s*=\\s*(?:FALSE|F)\\b)(?:\\s*,\\s*(?:q\\s*=\\s*5(?![0-9.])|size\\s*=\\s*15(?![0-9.])|prob\\s*=\\s*0?\\.250*(?![0-9.])|lower\\.tail\\s*=\\s*(?:FALSE|F)\\b)){3})\\s*[)])(?=[ \\t]*(?:$|[\\r\\n#;]|,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)][ \\t]*(?:$|[\\r\\n#;])|[)][ \\t]*(?:$|[\\r\\n#;]))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*)?[ \\t]*(?:[A-Za-z._][A-Za-z0-9._]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:round|print)[ \\t]*[(][ \\t]*)?\\bvar[(]\\s*pickups\\s*[)]\\s*[/]\\s*mean[(]\\s*pickups\\s*[)](?=[ \\t]*(?:$|[\\r\\n#;]|,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)][ \\t]*(?:$|[\\r\\n#;])|[)][ \\t]*(?:$|[\\r\\n#;]))))[\\s\\S]*$", "gate":true, "ok":"Nice work. About 14.8% of 15-sheet runs hit 6 or more miscuts, and pickups has a variance-to-mean ratio of 3.11, well above 1 (clear overdispersion).", "no":"Double-check the off-by-one boundary in pbinom() (at least 6 excludes 0 through 5) and make sure you divide var(pickups) by mean(pickups), not the other way around."}
::hint First ask which counts are excluded when you want "at least 6": pass that highest excluded value into `1 - pbinom(...)`.
::hint Use `size = 15`, `prob = 0.25`, and `5` as the cutoff in `1 - pbinom(...)`, then divide `var(pickups)` by `mean(pickups)`.
::solution
```r
# Compute P(at least 6 miscuts out of 15) and the variance-to-mean ratio for pickups
pickups <- c(0, 1, 0, 0, 5, 2, 0, 7, 1, 4)

prob_at_least_6 <- 1 - pbinom(5, size = 15, prob = 0.25)
disp_ratio <- var(pickups) / mean(pickups)
c(prob_at_least_6 = round(prob_at_least_6, 4), disp_ratio = round(disp_ratio, 2))
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: The Binomial Distribution (dbinom, pbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R documentation: The Poisson Distribution (dpois, ppois)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html)
- [OpenIntro Statistics: Distributions of Random Variables](https://www.openintro.org/book/os/)
- [NIST/SEMATECH e-Handbook: Poisson Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm)

=== step === complete
## You can tell count models apart and score them

You now know how to separate fixed-ceiling Binomial counts from open-ended Poisson rates, compute exact values with `dbinom()` and `dpois()`, and score upper tails with `1 - pbinom()` and `1 - ppois()` without falling for the off-by-one trap. You also know to check `var(y) / mean(y)` before trusting plain Poisson probabilities, catching overdispersed real-world data before its tail estimates mislead you.
