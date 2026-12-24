---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Distinguish fixed-ceiling Binomial counts from open-ended Poisson arrival counts, compute exact and tail probabilities in R, and catch overdispersion."
catalog_blurb: "Pick the right count model and spot overdispersion in real data."
post_type: "LESSON"
curriculum_id: "4.10.3"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: 4
course_total: 8
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
course_next: "Why-Averages-Go-Normal.html"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Binomial and Poisson Distributions

<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Bike-share docking station rack with three green indicator lights and one amber fault light beside a clipboard, clock dial, and wrench" class="lesson-scene-img">

You manage a city bike-share fleet and decide when to dispatch a repair van or add extra afternoon staff. On Monday morning, two surprises sit side by side on your clipboard.

First, a 12-dock rack flagged **5 faulty lock latches** overnight, when each latch usually fails 20% of the time (an average of 2.4 faults per rack). Second, the downtown repair hotline logged **6 jammed-bike tickets** in one hour, when calm afternoons average 2.5 tickets per hour.

Both counts are roughly double their usual average, yet they behave differently: a 12-dock rack can never exceed 12 faults, while the hotline has no fixed cap. How do you choose the right count model for each surprise, compute how rare those spikes are in R, and check whether real ticket logs spread too wide for a simple rate model?

=== step === concept
## Two Kinds of Counts

Before touching R, look at the **ceiling** on each number. The rack checks 12 physical docks, so 13 faulty latches is impossible. The hotline counts events arriving during one hour, so 6, 10, or 15 tickets could all happen on a rough afternoon.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson.svg" alt="Side-by-side comparison of Binomial(12, 0.20) with a dashed wall at 12 docks and Poisson(2.5) with an open-ended arrow continuing past 12" class="lesson-diagram">

- **Fixed trial ceiling (Binomial):** You inspect a known number of independent yes/no checks (`n = 12` docks), and each check fails with the same chance (`p = 0.20`).
- **Open-ended arrival window (Poisson):** Events arrive independently over a stretch of time or space at a steady average rate (`lambda = 2.5` tickets per hour), with no preset roster of trials.

=== step === quiz
## Spot the Count Model

Which of these bike-share counts are **Binomial** (a fixed ceiling of independent yes/no checks)?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Both 15 random bikes and 8 spare batteries give you a fixed ceiling of independent yes/no checks. Calls in an hour and reported bikes downtown have no preset trial cap.", "no":"Look for the counts that come from checking a fixed list of items where each item is either yes or no."}
- Number of bikes with a flat tire when inspecting 15 random bikes across the city.
- Number of rider support calls arriving between 4 pm and 5 pm.
- Number of dead batteries among 8 spare packs tested individually.
- Number of unlocked bikes reported downtown on a rainy Tuesday.
::hint Ask yourself: could I write down the exact maximum possible count before starting the check?
::hint Fixed counts come from testing a known number of items; open-ended counts track events arriving inside a window of time.

=== step === concept
## Start Tiny: Three Docks

Start with a mini rack that has just **3 docks**, each with a `0.20` chance of failing and a `0.80` chance of passing, independently. Only four fault totals are possible:

- **0 faults:** All three pass (`0.80 * 0.80 * 0.80 = 0.512`, just 1 way).
- **1 fault:** One fails and two pass (`3 * 0.20 * 0.80 * 0.80 = 0.384`, 3 ways: dock 1, dock 2, or dock 3).
- **2 faults:** Two fail and one passes (`3 * 0.20 * 0.20 * 0.80 = 0.096`, 3 ways).
- **3 faults:** All three fail (`0.20 * 0.20 * 0.20 = 0.008`, just 1 way).

Together those four chances add to `1.000`. That pattern is the **Binomial distribution**: it assigns a probability to every whole-number count from `0` up to `n` across `n` independent yes/no trials, each with probability `p`. In R, `dbinom(count, size, prob)` takes the target count, total docks (`size`), and per-dock failure chance (`prob`); passing `0:3` scores all four counts at once.

```r
# Exact probability of 0, 1, 2, or 3 faulty latches on a 3-dock rack (p = 0.20)
faults_3 <- 0:3
probs_3 <- dbinom(faults_3, size = 3, prob = 0.20)
round(probs_3, 3)
#> [1] 0.512 0.384 0.096 0.008
```

Reading left to right, the R output matches our hand arithmetic: just over half of 3-dock racks (`51.2%`) have 0 faulty latches, `38.4%` have 1, `9.6%` have 2, and all 3 failing happens less than 1% of the time (`0.8%`).

=== step === concept
## Simulate a Full 12-Dock Rack

Now scale up from 3 docks to the full 12-dock rack (`n = 12`, `p = 0.20`). On a typical night you expect `12 * 0.20 = 2.4` faulty latches, and Monday's rack showed **5**.

In the simulator below, each "game" represents one nightly inspection of a 12-dock rack where every latch fails 20% of the time independently. Press **Run 1,000** to watch simulated racks stack up and track how often pure chance hits **5 or more** faulty latches (the orange bars).

::widget luck-simulator {"trials":12, "p":0.2, "observed":5, "unit":"faulty latches", "seed":104}

=== step === quiz
## Predict the Exact Chance

The simulator grouped 5, 6, 7, and higher counts together into the orange bars (roughly 7% of racks). Before running the code, what do you expect R to print for **exactly 5** faulty latches?

::predict {"correct":2, "gate":true, "code":"round(dbinom(5, size = 12, prob = 0.20), 4)", "ok":"Spot on! Exactly 5 faulty latches happens 0.0532 (5.3%) of the time, while 6, 7, and higher add the remaining 1.9% to make roughly 7.3% total.", "no":"Remember that 5 or more combines 5, 6, 7, up to 12 into roughly 7%. Exactly 5 must be a slice just smaller than that total."}
- 0.0053 (about 0.5%)
- 0.0532 (about 5.3%)
- 0.2000 (same as the single-latch fault rate p = 0.20)
::hint Since 5 or more adds up to roughly 7%, most of that orange tail sits right at k = 5.
::hint The per-latch chance (0.20) is for one dock, not the chance of hitting 5 out of 12 docks.

=== step === concept
## Exact vs. At Least in R

Two base R functions answer every Binomial probability question. `dbinom(k, size, prob)` gives the probability of **exact** count `k`, and `pbinom(q, size, prob)` adds up everything **up to and including** `q` (meaning `q` or fewer).

Watch out for the classic off-by-one trap when finding **5 or more**. Subtracting `pbinom(5, ...)` removes 5 itself and gives **6 or more** (`0.0194`, almost four times too small). Subtract `pbinom(4, ...)` instead, or pass `lower.tail = FALSE` with `4`, which returns counts strictly above `4` (`5` or more).

```r
# Exact vs at-least probabilities for 5 faulty latches on a 12-dock rack (p = 0.20)
exact_5 <- dbinom(5, size = 12, prob = 0.20)
at_most_4 <- pbinom(4, size = 12, prob = 0.20)
at_least_5 <- 1 - pbinom(4, size = 12, prob = 0.20)
upper_tail_5 <- pbinom(4, size = 12, prob = 0.20, lower.tail = FALSE)
wrong_tail <- 1 - pbinom(5, size = 12, prob = 0.20)
round(c(
  exact_5 = exact_5,
  at_most_4 = at_most_4,
  at_least_5 = at_least_5,
  upper_tail_5 = upper_tail_5,
  strictly_gt_5 = wrong_tail
), 4)
#>       exact_5     at_most_4    at_least_5  upper_tail_5 strictly_gt_5 
#>        0.0532        0.9274        0.0726        0.0726        0.0194
```

At `7.3%` (about 1 rack in 14), 5 faulty latches happens often enough by pure chance that you should flag the rack for a closer look rather than assume water leaked in immediately.

=== step === tryit
## Check a 10-Dock Rack

A smaller neighborhood rack holds **10 docks**, and each latch has a `0.15` nightly fault chance. Fill in the two blanks so `p_exact` holds the chance of **exactly 4** faulty latches and `p_at_least` holds the chance of **4 or more** faulty latches, then run the code.

```r
# Probability of exactly 4, and 4 or more, faulty latches in a 10-dock rack
p_exact <- ____
p_at_least <- ____
round(c(exact_4 = p_exact, at_least_4 = p_at_least), 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_exact[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_exact[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_at_least[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_at_least[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_exact[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?dbinom\\s*[(]\\s*(?:(?:x\\s*=\\s*)?4(?:\\.0*)?\\s*,\\s*(?:size\\s*=\\s*)?10(?:\\.0*)?\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.150*|(?:x\\s*=\\s*)?4(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:x\\s*=\\s*)?4(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*|prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:x\\s*=\\s*)?4(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:x\\s*=\\s*)?4(?:\\.0*)?|prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:x\\s*=\\s*)?4(?:\\.0*)?\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_at_least[ \\t]*(?:<-|=)[ \\t]*(?:1(?:\\.0*)?\\s*-\\s*(?:stats::)?pbinom\\s*[(]\\s*(?:(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*(?:size\\s*=\\s*)?10(?:\\.0*)?\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.150*|(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*|prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?|prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?)(?:\\s*,\\s*lower\\.tail\\s*=\\s*(?:TRUE|T))?\\s*[)]|(?:stats::)?pbinom\\s*[(]\\s*(?:(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*(?:size\\s*=\\s*)?10(?:\\.0*)?\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.150*|(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*|prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?|prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:q\\s*=\\s*)?3(?:\\.0*)?\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?)\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*[)]|(?:base::)?sum\\s*[(]\\s*(?:stats::)?dbinom\\s*[(]\\s*(?:(?:x\\s*=\\s*)?4\\s*:\\s*10\\s*,\\s*(?:size\\s*=\\s*)?10(?:\\.0*)?\\s*,\\s*(?:prob\\s*=\\s*)?0?\\.150*|(?:x\\s*=\\s*)?4\\s*:\\s*10\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:x\\s*=\\s*)?4\\s*:\\s*10\\s*,\\s*prob\\s*=\\s*0?\\.150*|prob\\s*=\\s*0?\\.150*\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*(?:x\\s*=\\s*)?4\\s*:\\s*10|size\\s*=\\s*10(?:\\.0*)?\\s*,\\s*prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:x\\s*=\\s*)?4\\s*:\\s*10|prob\\s*=\\s*0?\\.150*\\s*,\\s*(?:x\\s*=\\s*)?4\\s*:\\s*10\\s*,\\s*size\\s*=\\s*10(?:\\.0*)?)\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Exactly 4 faulty latches has probability 0.0401 (4.0%), and 4 or more has probability 0.0500 (5.0%).", "no":"Check that p_exact uses dbinom(4, 10, 0.15) and p_at_least keeps 4 in the upper tail with 1 - pbinom(3, 10, 0.15) or pbinom(3, 10, 0.15, lower.tail = FALSE)."}
::hint Use dbinom(k, size = 10, prob = 0.15) for the exact chance of 4 faulty latches.
::hint To keep 4 inside the "4 or more" tail, subtract everything up to 3 (pbinom(3, size = 10, prob = 0.15)).
::solution
```r
# Probability of exactly 4, and 4 or more, faulty latches in a 10-dock rack
p_exact <- dbinom(4, size = 10, prob = 0.15)
p_at_least <- 1 - pbinom(3, size = 10, prob = 0.15)
round(c(exact_4 = p_exact, at_least_4 = p_at_least), 4)
```

=== step === concept
## Binomial Mean and Variance

Before leaving the rack checks, compute Binomial's average and spread so you have a clear benchmark to compare against the hotline counts later. Every Binomial model has two shortcut formulas built directly from `n` and `p`:

- **Mean:** `n * p` (here `12 * 0.20 = 2.4` faulty latches).
- **Variance:** `n * p * (1 - p)` (here `12 * 0.20 * 0.80 = 1.92`).

Dividing variance by mean measures spread relative to the typical count, giving a simple benchmark across scales. For Binomial, that ratio simplifies to `1 - p`, which equals `0.80` here.

Because a fault probability `p` sits strictly between 0 and 1 here, a Binomial variance is **always smaller than its mean**: the hard ceiling at `n` stops extreme high counts from pulling the spread wide. Let's confirm directly from all 13 probabilities in R.

```r
# Mean, variance, and variance-to-mean ratio for Binomial(n = 12, p = 0.20)
k <- 0:12
pk <- dbinom(k, size = 12, prob = 0.20)
mu_bin <- sum(k * pk)
var_bin <- sum((k - mu_bin)^2 * pk)
c(mean = mu_bin, variance = var_bin, ratio = var_bin / mu_bin)
#>     mean variance    ratio 
#>     2.40     1.92     0.80
```

The R calculation matches the shortcut formulas exactly (`2.40`, `1.92`, and `0.80`). Whenever `p` sits strictly between 0 and 1, a Binomial count's spread is always smaller than its average.

=== step === quiz
## Complete the Binomial Rule

Fill both blanks to lock in the two R functions from the Binomial rack checks.

::fill-blank {"gate":true, "prompt":"For a fixed rack of n docks, dbinom() finds an ___ count probability, while subtracting pbinom(k - 1, ...) from 1 finds the chance of ___ k faults.", "blanks":["exact","at least"], "bank":["exact","at least","average","fewer than"], "ok":"Locked in! dbinom() hits one single count, and 1 - pbinom(k - 1, ...) keeps k inside the upper tail.", "no":"Think about the difference between hitting k precisely versus hitting k, k + 1, k + 2, and so on."}
::hint The first function begins with d (for density / mass at one value).
::hint Subtracting k - 1 and everything below leaves k and every higher count.

=== step === concept
## Open-Ended Arrivals: Poisson

Now turn to the second surprise on the clipboard: **6 jammed-bike tickets** in one downtown hour, when calm afternoons average `lambda = 2.5` tickets per hour. There is no fixed roster of 12 docks here, so Binomial no longer fits.

| Feature | 12-dock rack (Binomial) | Downtown hotline (Poisson) |
|---|---|---|
| Ceiling | Hard cap at 12 docks | No fixed cap |
| What you know | `n = 12` docks, `p = 0.20` per dock | Average rate `lambda = 2.5` per hour |
| Typical count | `2.4` faulty latches | `2.5` tickets per hour |

The **Poisson distribution** models how many independent events arrive in a fixed window of time or space at a steady average rate `lambda`. It needs only that one number (`lambda = 2.5`), as long as events arrive independently at a steady rate rather than in coordinated bursts.

=== step === concept
## Explore the Poisson Shape

The chart below plots the exact Poisson probability for `0` through `9` tickets in one calm downtown hour (`lambda = 2.5`), computed from Poisson's single-rate formula (which we run in R next). It peaks at `2` tickets (`25.7%`), tapers smoothly to the right, and never hits a hard wall (`9` tickets is `0.09%`, tiny but not zero).

Toggle between `bar` and `line`: `bar` separates each discrete whole-number ticket count, while `line` traces the peak at `2` and the long tapering right tail. Click **Run this chart** to draw it with `ggplot2` in R.

::widget chart-plotter {"data":[{"x":0,"y":0.0821},{"x":1,"y":0.2052},{"x":2,"y":0.2565},{"x":3,"y":0.2138},{"x":4,"y":0.1336},{"x":5,"y":0.0668},{"x":6,"y":0.0278},{"x":7,"y":0.0099},{"x":8,"y":0.0031},{"x":9,"y":0.0009}], "geoms":["bar","line"], "x":"tickets", "y":"prob", "code":{"bar":"ggplot(df, aes(factor(tickets), prob)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Tickets per hour\", y = \"Probability\")", "line":"ggplot(df, aes(tickets, prob)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Tickets per hour\", y = \"Probability\")"}}

=== step === quiz
## Estimate the 6+ Ticket Tail

Looking at the right end of that `lambda = 2.5` chart, the probabilities for 6, 7, 8, and 9 tickets are `2.8%`, `1.0%`, `0.3%`, and `0.1%` (with values past 9 contributing under `0.03%`). Slide to estimate the total percentage chance of seeing **6 or more tickets** in one calm hour.

::slider-guess {"gate":true, "min":0, "max":20, "step":0.2, "start":10, "answer":4.2, "tol":1.2, "label":"Percent chance of 6 or more tickets when lambda = 2.5", "unit":"%", "ok":"Great eye! Adding 2.8% + 1.0% + 0.3% + 0.1% gives right around 4.2%, roughly 1 calm hour in 24.", "no":"Add the four tiny right-tail bars (2.8, 1.0, 0.3, and 0.1) together to estimate the combined percent chance."}
::hint Sum 2.8 + 1.0 + 0.3 + 0.1 in your head; the values above 9 are barely noticeable.
::hint The answer sits between 3% and 5.4%.

=== step === concept
## Exact and Tail Poisson in R

Poisson functions in R mirror Binomial directly: swap `binom` for `pois`, and replace `size, prob` with the single rate `lambda`. The exact same off-by-one rule applies: use `ppois(5, lambda = 2.5)` inside `1 - ...` so **6 stays inside the tail**.

Better yet, `lambda` scales directly with window length. If calm afternoons average `2.5` tickets per hour, a **2-hour shift** averages `2 * 2.5 = 5.0` tickets, so checking `8 or more` tickets during a 2-hour rush shift uses `lambda = 5.0`.

```r
# Exact and tail probabilities for downtown tickets (lambda = 2.5 per hour)
exact_6 <- dpois(6, lambda = 2.5)
at_most_5 <- ppois(5, lambda = 2.5)
at_least_6 <- 1 - ppois(5, lambda = 2.5)
two_hr_at_least_8 <- 1 - ppois(7, lambda = 5.0)
round(c(
  exact_6 = exact_6,
  at_most_5 = at_most_5,
  at_least_6 = at_least_6,
  two_hr_at_least_8 = two_hr_at_least_8
), 4)
#>           exact_6         at_most_5        at_least_6 two_hr_at_least_8 
#>            0.0278            0.9580            0.0420            0.1334
```

So 6 or more tickets in one calm hour happens only `4.2%` of the time (about 1 hour in 24), while seeing exactly 6 happens `2.8%` of the time. Across a 2-hour shift, 8 or more tickets happens `13.3%` of the time, which is fairly routine.

=== step === quiz
## Order the Poisson Workflow

Drag these four steps into the right order to judge how surprising `k` or more tickets are during a 2-hour shift.

::reorder {"gate":true, "prompt":"Order the steps from first check to final tail probability.", "ok":"Clean workflow! Confirm the open-ended window, scale lambda to the shift length, get the lower tail up to k - 1, then subtract from 1.", "no":"Start by choosing the right model before scaling lambda, and compute ppois(k - 1, lambda) before subtracting from 1."}
- Confirm the count has no fixed trial ceiling (open-ended time window).
- Scale the average rate lambda to match the full 2-hour window.
- Compute ppois(k - 1, lambda) to cover all counts strictly below k.
- Subtract from 1 to get the chance of seeing k or more tickets.
::hint Before touching R, make sure Binomial is not the better fit.
::hint Subtraction from 1 comes last, right after you compute the cumulative probability below k.

=== step === concept
## The Variance Equals the Mean

Now that you can score steady Poisson arrivals, how do you check whether downtown's real hotline log actually follows a steady Poisson rate?

A Poisson model has no separate spread knob, and its **variance always equals its mean** (`mean = lambda`, `variance = lambda`). Check that directly in R for `lambda = 2.5` across counts `0` through `20`:

```r
# Verify mean, variance, and variance-to-mean ratio for Poisson(lambda = 2.5)
k <- 0:20
pk <- dpois(k, lambda = 2.5)
mu <- sum(k * pk)
vr <- sum((k - mu)^2 * pk)
round(c(mean = mu, variance = vr, ratio = vr / mu), 2)
#>     mean variance    ratio 
#>      2.5      2.5      1.0
```

To two decimal places, the mean and variance both land at `2.5`, locking the variance-to-mean ratio at `1.0`.

| Model | Ceiling | Mean | Variance | `var / mean` |
|---|---|---|---|---|
| Binomial (`n = 12`, `p = 0.20`) | 12 docks | 2.4 | 1.92 | 0.80 (under 1) |
| Poisson (`lambda = 2.5`) | None | 2.5 | 2.50 | 1.00 (always equals 1) |

That built-in lock gives you a fast reality check on any real count log: compute the sample variance divided by the sample mean. If the data genuinely follows a steady Poisson rate, `var / mean` should hover near **1**.

=== step === concept
## When Real Counts Spread Too Wide

At month's end, you compare 20 steady afternoon hours against 20 logged downtown hours. **Both logs average exactly 2.5 tickets per hour**, yet their shapes look worlds apart.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/overdispersion-compare.svg" alt="Steady 20-hour ticket counts closely matching the Poisson(2.5) curve compared with downtown counts showing 35% zeros and 25% of hours with 6 or more tickets" class="lesson-diagram">

When observed variance climbs well above the mean, the data shows **overdispersion**. Rainstorms, school dismissal waves, and a brief app outage caused downtown tickets to arrive in clumps instead of at one steady rate.

=== step === concept
## Measure Overdispersion in R

Put both 20-hour ticket logs side by side in R to measure that extra spread. Inside `data.frame()`, `mean(x == 0)` and `mean(x >= 6)` count `TRUE` as `1` and `FALSE` as `0`, turning logical checks into proportions (multiplied by `100` for percentages).

```r
# Compare variance-to-mean ratio for steady vs clustered 20-hour ticket logs
steady_tickets <- c(2, 3, 1, 4, 2, 0, 3, 2, 5, 1, 3, 2, 4, 0, 2, 3, 1, 6, 2, 4)
downtown_tickets <- c(0, 1, 0, 2, 6, 1, 0, 0, 7, 3, 0, 1, 5, 0, 2, 8, 1, 6, 0, 7)

data.frame(
  log = c("steady", "downtown"),
  mean = c(mean(steady_tickets), mean(downtown_tickets)),
  variance = round(c(var(steady_tickets), var(downtown_tickets)), 3),
  var_to_mean = round(c(var(steady_tickets) / mean(steady_tickets),
                        var(downtown_tickets) / mean(downtown_tickets)), 2),
  pct_zero = 100 * c(mean(steady_tickets == 0), mean(downtown_tickets == 0)),
  pct_6_plus = 100 * c(mean(steady_tickets >= 6), mean(downtown_tickets >= 6))
)
#>        log mean variance var_to_mean pct_zero pct_6_plus
#> 1   steady  2.5    2.474        0.99       10          5
#> 2 downtown  2.5    8.158        3.26       35         25
```

Same `2.5` average, yet downtown's variance-to-mean ratio jumps to `3.26` compared with `0.99` on steady afternoons. That extra spread pushes both tails outward: `35%` quiet zero-ticket hours versus `10%`, and `25%` busy `6+` ticket hours versus `5%` (far above the `4.2%` a simple Poisson predicted).

=== step === quiz
## Match the Clue to the Meaning

Match each variance-to-mean ratio to the story it tells about your count data.

::match {"gate":true, "prompt":"Pair each ratio with its diagnosis.", "pairs":[["var / mean = 0.80 (cap at 12 docks)","Variance sits below the mean, matching a fixed-ceiling Binomial"],["var / mean = 0.99 (open-ended hour)","Spread matches the average, consistent with a steady Poisson rate"],["var / mean = 3.26 (same mean of 2.5)","Clear overdispersion; a simple Poisson understates busy spikes"]], "ok":"Exactly right! Ratios below 1 point toward a ceiling, near 1 fits a steady Poisson, and well above 1 warns of overdispersion.", "no":"Compare each ratio against the Poisson benchmark of 1: below 1 is tighter than Poisson, above 1 is wider."}
::hint Remember that Poisson forces variance equal to the mean, so its ratio is 1.00.
::hint A fixed ceiling trims high extremes, pulling variance below the mean.

=== step === tryit
## Check the Northside Log

You pull 10 afternoon hours from the Northside district. Compute the sample variance in `spread_var` using `var()`, then divide it by `avg_rate` in `vm_ratio` to check for overdispersion.

```r
# Check whether Northside repair tickets look overdispersed
north_tickets <- c(0, 1, 0, 7, 2, 0, 6, 1, 0, 8)
avg_rate <- mean(north_tickets)
spread_var <- ____
vm_ratio <- ____
round(vm_ratio, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread_var[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spread_var[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vm_ratio[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*vm_ratio[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vm_ratio[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bspread_var\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spread_var[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vm_ratio[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bavg_rate\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_rate[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vm_ratio[ \\t]*(?:<-|=)[ \\t]*(?:(?:spread_var|(?:stats::)?var[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)])[ \\t]*/[ \\t]*(?:avg_rate|(?:base::)?mean[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)])|[(][ \\t]*(?:(?:spread_var|(?:stats::)?var[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)])[ \\t]*/[ \\t]*(?:avg_rate|(?:base::)?mean[ \\t]*[(][ \\t]*north_tickets[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"You caught it! With a variance-to-mean ratio of 4.11, Northside tickets are heavily overdispersed, so a simple Poisson model will understate surges there too.", "no":"Use var(north_tickets) for spread_var, and divide variance by mean (spread_var / avg_rate) for vm_ratio."}
::hint Pass north_tickets into var() to compute the sample variance.
::hint Variance goes on top and mean goes on the bottom: spread_var / avg_rate.
::solution
```r
# Check whether Northside repair tickets look overdispersed
north_tickets <- c(0, 1, 0, 7, 2, 0, 6, 1, 0, 8)
avg_rate <- mean(north_tickets)
spread_var <- var(north_tickets)
vm_ratio <- spread_var / avg_rate
round(vm_ratio, 2)
```

=== step === concept
## How Much Wobble Is Normal?

A real 20-hour sample rarely hits `1.00` on the nose. In the simulation below, `rpois()` draws 20 simulated Poisson hourly counts, `replicate()` repeats that 1,000 times, and `set.seed()` makes the random draw repeatable. Then `quantile(..., c(0.05, 0.50, 0.95))` reports the 5th, 50th, and 95th percentiles, marking the middle 90% of simulated ratios.

```r
# Typical variance-to-mean ratios across 1,000 simulated 20-hour Poisson(2.5) logs
set.seed(12)
ratios <- replicate(1000, {
  hrs <- rpois(20, lambda = 2.5)
  var(hrs) / mean(hrs)
})
round(quantile(ratios, c(0.05, 0.50, 0.95)), 2)
#>   5%  50%  95% 
#> 0.55 0.97 1.60
```

Even a perfectly steady Poisson process naturally wobbles so the **middle 90%** of simulated 20-hour logs fall between `0.55` and `1.60`. A ratio of `1.15` gives you no reason to panic, whereas `3.26` downtown sits far outside normal wobble; Northside's smaller 10-hour log would wobble slightly wider than a 20-hour log, yet `4.11` still sits far outside normal Poisson variation.

=== step === quiz
## Decide What to Trust

Your downtown log averages `2.5` tickets per hour, yet its variance-to-mean ratio is `3.26`. What happens if you ignore that ratio and still use `1 - ppois(5, lambda = 2.5)` to staff for 6+ ticket hours?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! Poisson predicted 4.2% (1 hour in 24), while your real downtown log hit 6+ tickets in 25% of hours (1 in 4). Relying on Poisson would leave your crew repeatedly short-handed.", "no":"Remember the downtown comparison: the simple Poisson predicted only 4.2% of hours at 6+ tickets, far below the 25% actually logged."}
- It overestimates busy spikes, so you end up paying idle staff.
- It badly underestimates busy spikes, leaving you short-handed during surges.
- It gives the exact right staffing forecast because the mean of 2.5 has not changed.
::hint Overdispersion stretches counts outward into both zeros and high spikes while keeping the mean fixed at 2.5.
::hint Compare Poisson's 4.2% prediction for 6+ tickets with the 25% actually observed downtown.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R stats documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html)
- [NIST Engineering Statistics Handbook: Binomial Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm)
- [NIST Engineering Statistics Handbook: Poisson Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm)

=== step === complete
## Count Check Complete

You can now tell a fixed-ceiling Binomial count from an open-ended Poisson arrival count before writing a line of code. You also computed exact and upper-tail probabilities in R with `dbinom()`, `pbinom()`, `dpois()`, and `ppois()`, avoiding the off-by-one trap by passing `k - 1` inside `1 - ...`.

Finally, you checked `var / mean` on real ticket logs to catch overdispersion when clustering or shifting rates stretch variance far past the mean, rather than blindly trusting a simple Poisson forecast.
