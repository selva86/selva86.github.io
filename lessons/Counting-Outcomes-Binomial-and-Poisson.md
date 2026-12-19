---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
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
course_next: "Why-Averages-Go-Normal.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
catalog_blurb: "Tell a fixed-count problem from an open-ended one, and compute either exactly."
description: "Tell fixed-trial Binomial counts from open-ended Poisson counts, compute exact and tail probabilities in R, and spot overdispersion when variance exceeds the mean."
keywords: "binomial distribution R, poisson distribution R, dbinom, pbinom, dpois, ppois, equidispersion, overdispersion"
---

=== step === cover
## Binomial and Poisson Distributions

<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Kraft pastry box with emerald ribbon, minimalist counter clock, ochre service bell, and three flat tally tiles" class="lesson-scene-img">

Picture a busy Saturday at a small neighborhood bakery. Two counting questions sit side by side on the clipboard, and both have an average of `3`:

- Out of `12` pre-ordered pastry boxes, how many go unclaimed (no-shows), if each buyer forgets independently `25%` of the time?
- Between `2:00 PM` and `3:00 PM`, how many unscheduled catering calls ring the counter phone when the shop averages `3` calls an hour?

Both averages are `3`. Yet these two counts behave differently, especially when you ask how often a spike of `6` or more happens.

=== step === concept
## One Count Has a Ceiling, the Other Does Not

Before naming any formula, compare what is actually being counted in each bakery question.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/fixed-vs-open-counts.svg" alt="Side-by-side comparison of 12 fixed pastry pre-order slots with a hard wall at 12 versus an open 1-hour timeline for catering calls with no upper cap" class="lesson-diagram">

On the left, you hold `12` paper slips. Each slip ends as picked up or no-show, so the count can never reach `13`.

On the right, no roster caps the phone line. You just watch the clock from `2:00` to `3:00` and tally every call that rings in.

Those two shapes give us two core count models:

- **Binomial distribution**: counts yes/no outcomes across a fixed number of independent trials `n`, each with the same chance `p`.
- **Poisson distribution**: counts independent events arriving across a fixed window (time, space, or area) at an average rate `lambda`, with no hard upper ceiling.

On any new dataset, one question tells them apart: is there a fixed cap `n`? Then two shared checks confirm either basic model applies: are outcomes independent, and does `p` (or `lambda`) stay steady?

=== step === quiz
## Spot the Counting Rule

Which of the counts below follow a **Binomial** setup (fixed number of independent yes/no trials, each with the same chance)?

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. A sealed box of 20 bulbs and 8 coin flips both have a fixed trial cap n and a yes/no result on every trial.", "no":"Check for a fixed number of trials n. Calls in an hour and typos on a page arrive across an open window with no fixed cap."}
- Number of defective bulbs in a sealed box of 20 independent bulbs
- Number of emergency calls reaching a clinic desk between noon and 1 PM
- Number of heads in 8 flips of a fair coin
- Number of typos appearing on a random magazine page
::hint Ask: could you write down the exact maximum possible count before you start looking?
::hint Open-ended arrivals over an hour or a page belong to the Poisson family, not Binomial.

=== step === widget
## Watch Fixed Trials Pile Up

Before computing exact formulas, watch the `12` Saturday pre-orders play out by pure chance.

Each run simulates one Saturday morning: `12` independent reservations, each becoming a no-show `25%` of the time. Amber bars mark **6 or more** no-shows.

::widget luck-simulator {"trials":12, "p":0.25, "observed":6, "unit":"no-shows", "seed":42}

Click **Run 1,000** once or twice. Notice the pile peaks near `3`, and watch the share of Saturdays with `6 or more` no-shows hover around `5%` to `7%` as random sampling settles.

=== step === concept
## Exact Binomial Chances in R

Running 1,000 simulated Saturdays gives a rough estimate. R computes the exact probability for any count `k` using `dbinom(k, size, prob)`.

Here `d` gives the exact probability of landing on one whole number, `size` is the fixed trial count `n`, and `prob` is the single-trial chance `p`.

Run this block to check the exact probabilities for `0`, `1`, `2`, `3`, `6`, and `13` no-shows:

```r
# Exact probabilities for 0, 1, 2, 3, 6, and 13 no-shows out of 12 pre-orders
probs <- dbinom(c(0, 1, 2, 3, 6, 13), size = 12, prob = 0.25)
names(probs) <- c("k=0", "k=1", "k=2", "k=3", "k=6", "k=13")
round(probs, 4)
#>    k=0    k=1    k=2    k=3    k=6   k=13 
#> 0.0317 0.1267 0.2323 0.2581 0.0401 0.0000 
```

The peak sits right at `k = 3` (`25.8%`), and `k = 13` returns exactly `0` because you cannot lose more boxes than were reserved.

=== step === concept
## Tail Probabilities Without Off-by-One Errors

Asking for a single value like `k = 6` rarely answers a baking or waste question. The baker wants the chance of **6 or more** no-shows, which matches every amber bar from `6` through `12`.

`pbinom(q, size, prob)`, where `p` gives cumulative probability, returns `P(X <= q)`, meaning `q` or fewer.

Setting `lower.tail = FALSE` flips it to `P(X > q)`, meaning **strictly greater than** `q`. Because counts are whole numbers, "6 or more" (`>= 6`) is the same as "strictly more than 5" (`> 5`), so pass `q = 5`, not `6`.

Verify that in R against adding up the bars from `6` to `12`:

```r
# Compare P(X >= 6) via pbinom() with the sum of exact bars and the off-by-one trap
c(
  at_least_6 = round(pbinom(5, size = 12, prob = 0.25, lower.tail = FALSE), 4),
  sum_6_to_12 = round(sum(dbinom(6:12, size = 12, prob = 0.25)), 4),
  wrong_q_6 = round(pbinom(6, size = 12, prob = 0.25, lower.tail = FALSE), 4)
)
#>  at_least_6 sum_6_to_12   wrong_q_6 
#>      0.0544      0.0544      0.0143 
```

Both `at_least_6` and `sum_6_to_12` agree at `0.0544` (`5.4%`). Passing `q = 6` drops the `k = 6` bar (`0.0544 - 0.0143 = 0.0401`) completely and reports `1.4%` instead.

=== step === quiz
## Catch the Off-by-One Cutoff

Suppose your bakery can only resell `4` unclaimed pre-ordered boxes to afternoon walk-ins, so `5` or more no-shows means wasted pastry. Which call computes the probability of **5 or more** no-shows out of `12` pre-orders (`prob = 0.25`)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. With whole-number counts, 5 or more equals strictly greater than 4, so q = 4 with lower.tail = FALSE gives 0.1576 (15.8%).", "no":"Watch both the tail and the cutoff: omitting lower.tail = FALSE gives P(X <= 5), setting lower.tail = FALSE gives P(X > q) rather than P(X >= q), and dbinom() returns just one exact count."}
- `pbinom(5, size = 12, prob = 0.25, lower.tail = FALSE)`
- `pbinom(4, size = 12, prob = 0.25, lower.tail = FALSE)`
- `pbinom(5, size = 12, prob = 0.25)`
- `dbinom(5, size = 12, prob = 0.25)`
::hint Remember that `lower.tail = FALSE` excludes the cutoff `q` itself.
::hint Rewrite "5 or more" as "strictly greater than ___" before choosing `q`.

=== step === concept
## Now Drop the Ceiling: Poisson Counts

Now switch from the pre-order clipboard to the counter bell between `2:00 PM` and `3:00 PM`. There is no fixed roster of callers, just a steady average rate of `lambda = 3` catering calls per hour.

R mirrors the Binomial naming pattern with `dpois(k, lambda)` for an exact count and `ppois(q, lambda)` for a cumulative count. The exact same `lower.tail = FALSE` rule applies (`P(X > q)`).

Check `3` calls, `6 or more` calls, and `13` calls at `lambda = 3`:

```r
# Exact and upper-tail probabilities for catering calls averaging 3 per hour
c(
  exact_3 = round(dpois(3, lambda = 3), 4),
  at_least_6 = round(ppois(5, lambda = 3, lower.tail = FALSE), 4),
  exact_13 = round(dpois(13, lambda = 3), 5)
)
#>    exact_3 at_least_6   exact_13 
#>    0.22400    0.08390    0.00001 
```

Reading across the output: there is a `22.4%` chance of exactly `3` calls, an `8.4%` chance of `6 or more`, and a tiny non-zero `0.00001` at `13` because nothing stops a 13th caller from dialing in.

=== step === concept
## Why Binomial Variance Stays Below the Mean

Before putting the two bakery counts side by side, check how much each one spreads around its average of `3`.

For our `12` pre-orders (`p = 0.25`), the average is `12 * 0.25 = 3.00`, and the variance multiplies that average by the non-event chance `1 - 0.25 = 0.75`, giving `12 * 0.25 * 0.75 = 2.25`.

In general, any Binomial count has `mean = n * p` and `variance = n * p * (1 - p)`. If `p = 0` or `p = 1`, every day is identical so variance is `0`; anywhere in between, `(1 - p)` is less than `1` and keeps variance below the mean.

```r
# Mean and variance for 12 pre-orders with a 25% no-show chance
c(mean = 12 * 0.25, variance = 12 * 0.25 * (1 - 0.25))
#>     mean variance 
#>     3.00     2.25 
```

That `2.25` variance is noticeably smaller than the mean of `3.00`. Now compare it with the uncapped hourly phone line.

=== step === concept
## Same Mean of 3, Different Tails

Put the bakery's two counting problems side by side on the same axis. Both average `3.0`, yet the Poisson bars spread wider and spill past `12`.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson-mean3.svg" alt="Grouped bar chart showing Binomial(12, 0.25) and Poisson(3) probabilities for k = 0 through 12, with the 6-or-more tail shaded" class="lesson-diagram">

The fixed `12` pre-orders (`p = 0.25`) had Binomial variance `2.25`, while a Poisson count averaging `3` has variance `3.00`. To see why, think of the hour as `n = 1,000` tiny slots, each with call chance `p = 0.003`.

Because `1 - p = 0.997` is almost `1`, `n * p * (1 - p) = 2.991` barely shrinks below `3`. As those slots get smaller while keeping the average at `3`, variance lands right on the mean (`mean = lambda`, `variance = lambda`), a balance called **equidispersion**.

Check the exact ratio of those two shaded `6 or more` tails in R:

```r
# Compare the chance of 6 or more events when both distributions share mean 3
b_tail <- pbinom(5, size = 12, prob = 0.25, lower.tail = FALSE)
p_tail <- ppois(5, lambda = 3, lower.tail = FALSE)
c(binomial = round(b_tail, 4), poisson = round(p_tail, 4), ratio = round(p_tail / b_tail, 2))
#> binomial  poisson    ratio 
#>   0.0544   0.0839   1.5400 
```

Same mean of `3`, yet a surge of `6 or more` happens `8.4%` of the time under Poisson versus `5.4%` under Binomial: **1.54 times** as likely when there is no cap at `12`. Picking the right counting family matters most in the extremes.

=== step === quiz
## Match the R Function to the Question

Pair each R expression on the left with the exact bakery question it answers on the right.

::match {"gate":true, "prompt":"Match each R call to its plain-English probability:", "pairs":[["dbinom(2, 12, 0.25)","Exactly 2 of 12 pre-orders are no-shows"],["pbinom(2, 12, 0.25)","At most 2 of 12 pre-orders are no-shows"],["dpois(2, lambda = 3)","Exactly 2 catering calls arrive in an hour"],["ppois(2, lambda = 3, lower.tail = FALSE)","3 or more catering calls arrive in an hour"]], "ok":"Every match is right. Prefix d gives one exact count, p gives at most q, and lower.tail = FALSE flips to strictly above q.", "no":"Look at the prefix (d for exact, p for cumulative) and whether the tail is upper (lower.tail = FALSE means strictly greater than 2, so 3 or more)."}
::hint `dbinom` and `pbinom` belong to the fixed `12` pre-orders; `dpois` and `ppois` belong to the hourly calls.
::hint `ppois(2, lambda = 3, lower.tail = FALSE)` means strictly more than `2`, which starts at `3`.

=== step === tryit
## Compute an Upper-Tail Probability in R

On a busy holiday Saturday afternoon, catering calls jump to an average of `lambda = 5` per hour. Your staff can comfortably handle `7` calls an hour.

Using `ppois()`, compute the probability of getting **8 or more** catering calls (`P(X >= 8)`).

```r
# Compute the probability of 8 or more calls when lambda = 5

```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*>[ \\t])(?![\\s\\S]*\\n[ \\t]*>[ \\t])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?=[A-Za-z.1])(?:([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:round[(]\\s*(?:(?:x\\s*=\\s*)?(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])|digits\\s*=\\s*(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)]))\\s*[)]|(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])(?:\\s*[|]>\\s*round[(]\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*[)])?)(?:\\s*[|]>\\s*print[(]\\s*[)])?|print[(]\\s*(?:x\\s*=\\s*)?(?:round[(]\\s*(?:(?:x\\s*=\\s*)?(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])|digits\\s*=\\s*(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)]))\\s*[)]|(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.]))|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.])|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))|lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])\\s*,\\s*(?:q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])))(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]|1(?:[.]0+)?\\s*-\\s*(?:ppois[(]\\s*(?:(?:q\\s*=\\s*)?(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*q\\s*=\\s*(?:7(?:[.]0+)?|8[ \\t]*-[ \\t]*1)(?![0-9.]))(?:\\s*,\\s*(?:(?:lower[.]t(?:a(?:i(?:l)?)?)?\\s*=\\s*)?(?:TRUE|T)(?![A-Za-z0-9_.])(?:\\s*,\\s*(?:log[.]p\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?|log[.]p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9_.])))?\\s*[)]|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*0(?:[.]0+)?[ \\t]*:[ \\t]*7(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])|sum[(]\\s*dpois[(]\\s*(?:(?:x\\s*=\\s*)?8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.])\\s*,\\s*(?:lambda\\s*=\\s*)?5(?:[.]0+)?(?![0-9.])|lambda\\s*=\\s*5(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*8(?:[.]0+)?[ \\t]*:[ \\t]*(?:[3-9][0-9]|[1-9][0-9]{2,})(?:[.]0+)?(?![0-9.]))(?:\\s*,\\s*(?:log\\s*=\\s*)?(?:FALSE|F)(?![A-Za-z0-9_.]))?\\s*[)]\\s*[)])(?:\\s*[|]>\\s*round[(]\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*[)])?)\\s*[)])(?:(?:[ \\t]*;[ \\t]*|[ \\t]*(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:(?=[A-Za-z.])\\1(?![A-Za-z0-9_.])(?:\\s*[|]>\\s*round[(]\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*[)])?(?:\\s*[|]>\\s*print[(]\\s*[)])?|print[(]\\s*(?:x\\s*=\\s*)?(?=[A-Za-z.])\\1(?![A-Za-z0-9_.])(?:\\s*[|]>\\s*round[(]\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*[)])?\\s*[)]|round[(]\\s*(?:(?:x\\s*=\\s*)?(?=[A-Za-z.])\\1(?![A-Za-z0-9_.])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])|digits\\s*=\\s*(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])\\s*,\\s*x\\s*=\\s*(?=[A-Za-z.])\\1(?![A-Za-z0-9_.]))\\s*[)](?:\\s*[|]>\\s*print[(]\\s*[)])?))?[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$","gate":true,"ok":"Right on: because counts are whole numbers, 8 or more means strictly greater than 7, giving 0.1334 (13.3%).","no":"Use ppois() with lambda = 5 and the strict greater-than cutoff q = 7 (with lower.tail = FALSE, or 1 - ppois(7, 5))."}
::hint Whole-number counts mean "8 or more" is identical to "strictly greater than 7".
::hint Either pass `lower.tail = FALSE` to `ppois(7, 5, ...)` or compute `1 - ppois(7, 5)`.
::solution
```r
# Exact probability of 8 or more catering calls when lambda = 5
ppois(7, lambda = 5, lower.tail = FALSE)
#> [1] 0.1333717
```

=== step === concept
## When Real Counts Refuse to Match the Mean

A pure Poisson model assumes every hour shares the exact same arrival rate, so variance stays tied to the mean. Real bakery records are rarely that calm.

Suppose half your hours are rainy and quiet (`lambda = 0.5`) and half hit an office-party rush (`lambda = 5.5`), so their combined average is still `(0.5 + 5.5) / 2 = 3`.

Below, `set.seed(2026)` locks the random draw so your output matches ours, and `rpois()` draws random Poisson counts:

```r
# Compare 400 steady Poisson(3) hours against 400 mixed hours (200 quiet + 200 rush)
set.seed(2026)
steady <- rpois(400, lambda = 3)
mixed <- c(rpois(200, lambda = 0.5), rpois(200, lambda = 5.5))
data.frame(
  schedule = c("steady", "mixed"),
  mean = round(c(mean(steady), mean(mixed)), 2),
  variance = round(c(var(steady), var(mixed)), 2),
  ratio = round(c(var(steady) / mean(steady), var(mixed) / mean(mixed)), 2)
)
#>   schedule mean variance ratio
#> 1   steady 2.89     2.85  0.99
#> 2    mixed 2.90     9.08  3.13
```

Both schedules average about `2.9` calls an hour, yet `steady` sits at a variance-to-mean ratio of `0.99` (right near `1.0`) while `mixed` leaps to `3.13` (more than `3x`).

When a count column's variance runs noticeably higher than its mean, you have **overdispersion**. Hidden shifts between quiet and rush hours widen the spread far beyond what a single-rate Poisson allows.

=== step === concept
## What Overdispersion Does to Zeros and Spikes

How does that `3x` variance jump change quiet zero-call hours and `8+` rush spikes?

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/overdispersed-calls.svg" alt="Bar chart of 400 mixed bakery call hours overlaid with a Poisson curve sharing the same mean of 2.905, highlighting far more zeros and 8-or-more spikes than Poisson predicts" class="lesson-diagram">

Notice the plain Poisson curve fails at both ends at once: it sits far below the tall `0` bar and drops too quickly across `8` and `9+`.

In R, logical tests turn `TRUE` into `1` and `FALSE` into `0`, so `mean(mixed == 0)` gives the share of empty hours and `mean(mixed >= 8)` gives the share of `8+` rush hours.

Compare `mixed` directly against a plain Poisson using `mean(mixed)` (`2.905` exact, displayed as `2.90` under R's 2-decimal rounding on the previous slide):

```r
# Compare mixed hours against a plain Poisson sharing the exact same mean (2.905)
set.seed(2026)
steady <- rpois(400, lambda = 3) # re-run so 'mixed' gets the exact same random draw as the previous slide
mixed <- c(rpois(200, lambda = 0.5), rpois(200, lambda = 5.5))
c(
  mixed_mean = round(mean(mixed), 3),
  mixed_zero = round(mean(mixed == 0), 4),
  pois_zero = round(dpois(0, mean(mixed)), 4),
  mixed_8plus = round(mean(mixed >= 8), 4),
  pois_8plus = round(ppois(7, mean(mixed), lower.tail = FALSE), 4)
)
#>  mixed_mean  mixed_zero   pois_zero mixed_8plus  pois_8plus 
#>      2.9050      0.3200      0.0547      0.0925      0.0100 
```

A plain Poisson fitted to `2.905` expects just `5.5%` empty hours instead of `32.0%`, and only `1.0%` rush hours of `8+` instead of `9.25%`. When variance beats the mean, stop trusting plain Poisson tail probabilities and flag the data as overdispersed.

=== step === quiz
## Quick Overdispersion Check

Fill in the three blanks to lock in the diagnostic check you should run on any real count column.

::fill-blank {"gate":true, "prompt":"A Poisson model locks variance equal to the ___. When real counts swing between quiet and rush hours, their variance climbs above the mean, a pattern called ___. A plain Poisson then ___ the chance of extreme spikes.", "blanks":["mean","overdispersion","understates"], "bank":["mean","ceiling","overdispersion","equidispersion","understates","overstates"], "ok":"Exactly right. Hidden rate swings push variance above the mean, leaving too little probability in both the zero bar and the upper tail.", "no":"Check the three slots: what does Poisson force variance to equal, what is variance above the mean called, and does a plain Poisson understate or overstate extremes?"}
::hint Equidispersion means variance equals the mean; overdispersion means variance runs larger than the mean.
::hint Remember the mixed shop had `9.25%` rush hours of `8+`, while a plain Poisson expected only `1.0%`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - Reference for dbinom, pbinom, qbinom, and rbinom in base R.
- [R Documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html) - Reference for dpois, ppois, qpois, and rpois in base R.
- [Penn State STAT 414, Lesson 10: Binomial Distribution](https://online.stat.psu.edu/stat414/lesson/10) - Fixed-trial assumptions, mean, and variance derivations.
- [Penn State STAT 414, Lesson 12: Poisson Distribution](https://online.stat.psu.edu/stat414/lesson/12) - Arrival-rate setup, mean-equals-variance property, and tail calculations.

=== step === complete
## You Can Model Counts and Spot When Poisson Falls Short

You can now tell a fixed-trial Binomial problem from an open-ended Poisson arrival count, and compute exact and upper-tail probabilities in R without falling for the `lower.tail = FALSE` off-by-one trap.

Whenever you inspect real count data, compare `var(x)` to `mean(x)` before trusting a plain Poisson tail probability. Next, you will see what happens when you average repeated draws from whole-number counts like these.
