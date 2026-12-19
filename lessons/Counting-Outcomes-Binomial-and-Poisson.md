---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Tell Binomial and Poisson counts apart, check for overdispersion, and compute exact and cumulative probabilities in R with dbinom, pbinom, dpois, and ppois."
catalog_blurb: "Choose between fixed-cap and arrival-rate count models and spot overdispersion."
post_type: "LESSON"
curriculum_id: "4.10.3"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "4"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
course_next: "Why-Averages-Go-Normal.html"
lesson_access: "pro"
target_minutes: "7"
webr: true
mathjax: false
---

=== step === cover
## Binomial and Poisson Distributions
<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="A shelf tray holding four hardcover books beside an hourglass and a service desk bell" class="lesson-scene-img">

A public library branch tracks two daily counts on the same clipboard:

- **Morning pickup shelf:** `10` reserved holds wait on the tray, and each patron shows up independently with a `60%` chance (`0.6`).
- **Tuesday 2-3 PM help desk:** walk-up questions arrive at an average rate of `3` per hour, with no ticket limit stopping extra visitors.

Both counts produce whole numbers (`0`, `1`, `2`, and up). Treating them as the same kind of count breaks staffing forecasts right at the upper end.

How do you pick the right model from the counting process alone, and how do you compute exact and "at least" probabilities for both in R?

=== step === quiz
## First instinct: check the ceiling

Before writing any formula, picture an unusually busy day at the branch.

Could the morning pickup shelf (`10` holds) record `11` pickups, and could the Tuesday 2-3 PM help desk (average `3`/hr) record `11` walk-up questions?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Ten reserved holds cap the shelf at 10 pickups, while walk-up questions have no upper limit, so 11 is possible (just rare).", "no":"Look at what sets the top of each count. Only 10 books sit on the hold shelf, whereas anyone can walk up to the help desk."}
- Both can easily hit `11` if the day gets busy enough.
- Neither can reach `11` because `10` is a hard cap on both.
- Only the help desk can record `11`; the pickup shelf cannot pass `10`.
- Only the pickup shelf can record `11`; the help desk stops at `3`.
::hint Ask yourself what physically stops each count from climbing one unit higher.

=== step === concept
## Shrink the shelf to 3 holds

To see the exact mechanics of the pickup shelf, shrink it from `10` holds down to `3`. Each hold is either picked up (`P`, chance `0.6`) or left behind (`N`, chance `0.4`), and one patron showing up does not change another patron coming in (**independence**).

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/toy-3-holds.svg" alt="Exact probabilities for 3 reserved library holds at 0.6 pickup chance each, showing bars for 0, 1, 2, and 3 pickups, way counts, and a hard wall at n equals 3" class="lesson-diagram">

Every bar combines the chance of one pattern with how many orderings produce that total:

- `0` pickups: `1` way (`NNN`), chance `0.4^3 = 0.064`.
- `1` pickup: `3` ways (`PNN`, `NPN`, `NNP`), chance `3 * 0.6 * 0.4^2 = 0.288`.
- `2` pickups: `3` ways (`PPN`, `PNP`, `NPP`), chance `3 * 0.6^2 * 0.4 = 0.432`.
- `3` pickups: `1` way (`PPP`), chance `0.6^3 = 0.216`.

All four bars add up to `1.000`, and `4` pickups is impossible. That pattern defines the **Binomial distribution**: you count successes across a fixed ceiling of `n` independent yes/no trials, each with the same success chance `p`.

Its average (mean) is `n * p` (`3 * 0.6 = 1.8`), and its spread (variance) is `n * p * (1 - p)` (`3 * 0.6 * 0.4 = 0.72`).

Because `1 - p` is below `1` whenever `p > 0`, a Binomial count leaves a clear fingerprint: **variance is always smaller than the mean**.

=== step === widget
## Watch 10 holds play out

Return to the full morning shelf: `n = 10` holds and `p = 0.6` pickup chance (mean `6.0`, variance `2.4`). Suppose `8` patrons pick up their books today.

Click **Run 100** or **Run 1,000** below. Each bar counts simulated mornings, and the amber bars highlight `8` or more pickups.

::widget luck-simulator {"trials":10,"p":0.6,"observed":8,"unit":"pickups","seed":42}

Watch the horizontal axis stop dead at `10`, while the tallest bars cluster near `6`. Repeated batches wiggle slightly around the true chance of `8` or more pickups, which is why exact calculations in R are worth keeping handy.

=== step === concept
## Exact and cumulative counts in R

R computes Binomial probabilities directly using two paired functions, where `size` is `n` and `prob` is `p`:

- `dbinom(x, size, prob)` gives the probability of **exactly** `x` successes (one bar).
- `pbinom(q, size, prob)` gives the cumulative probability of `q` **or fewer** successes (bars `0` through `q`, inclusive).

To ask for **at least 8** pickups (`8`, `9`, or `10`), subtract everything below `8` from `1`: that means `1 - pbinom(7, size = 10, prob = 0.6)`, not `1 - pbinom(8, ...)` (which would drop `8` itself).

```r
# Morning shelf (n = 10 holds, p = 0.6 pickup chance): exact and tail probabilities
dbinom(6, size = 10, prob = 0.6)
#> [1] 0.2508227
dbinom(8, size = 10, prob = 0.6)
#> [1] 0.1209324
pbinom(7, size = 10, prob = 0.6)
#> [1] 0.8327102
1 - pbinom(7, size = 10, prob = 0.6)
#> [1] 0.1672898
sum(dbinom(8:10, size = 10, prob = 0.6))
#> [1] 0.1672898
```

About `25.1%` of mornings hit the average of `6` pickups (`0.2508`), `12.1%` hit exactly `8` (`0.1209`), and `83.3%` stay at `7` or fewer (`0.8327`). The last two lines match at `0.1673`, so roughly `16.7%` of mornings see `8` or more pickups.

=== step === quiz
## Read a binomial tail expression

Now the branch emails `8` patrons on a book waitlist. Each patron replies independently with a `75%` chance (`0.75`).

Read this R expression carefully and pick the event and probability it computes.

::predict {"correct":3, "gate":true, "code":"1 - pbinom(5, size = 8, prob = 0.75)", "ok":"Correct. pbinom(5, size = 8, prob = 0.75) sums outcomes 0 through 5, so subtracting from 1 leaves 6, 7, or 8 replies (0.6785).", "no":"Remember that pbinom(q, size, prob) always includes q itself and everything below it. Taking 0 through 5 away from 1 leaves only counts above 5."}
- Exactly `5` replies out of `8` (`0.2076`).
- At most `5` replies, meaning `0` through `5` (`0.3215`).
- At least `6` replies, meaning `6`, `7`, or `8` (`0.6785`).
- More than `4` replies, meaning `5` through `8` (`0.8862`).
::hint Split 0 through 8 into two groups: what sits inside `pbinom(5, ...)` and what remains after subtracting from 1.

=== step === concept
## Now drop the ceiling: walk-up arrivals

Move over to the Tuesday 2-3 PM help desk. Patrons walk up independently at a steady average rate of `3` questions per hour, with no reservation list capping the total. One quiet hour might bring `0`; a lively hour could bring `6`, `8`, or even `12`.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/ceiling-vs-open-tail.svg" alt="Side-by-side comparison of Binomial n equals 10, p equals 0.6 with a hard cap at 10 and Poisson lambda equals 3 with an open right tail" class="lesson-diagram">

That uncapped process is the **Poisson distribution**. It models the count of independent events arriving across a fixed window of time or space (such as an hour or a page) at a constant average rate, called `lambda` (here `lambda = 3` per hour).

Compare the two shapes side by side on the same vertical scale:

- **Binomial** (`n = 10`, `p = 0.6`) stops at a hard wall `n`, and its variance sits below its mean (`2.4 < 6.0`).
- **Poisson** keeps an open right tail past `8`, and its variance equals its mean (`3.0 = 3.0`).

Statisticians call that matching condition (`variance = mean`) **equidispersion**. It gives you a quick reality check before trusting a Poisson rate on real logs.

=== step === quiz
## Pick the Poisson scenarios

Apply the ceiling-and-process test to four fresh situations. Select every scenario that matches a Poisson count (uncapped independent arrivals over a fixed window at a steady rate).

::multi-select {"correct":[2,4], "gate":true, "ok":"Right. Error requests in a steady hour and typos across pages have no fixed ceiling, whereas 12 free throws and 20 reminder emails both cap the count at n.", "no":"Ask one question for each case: does a fixed batch of yes/no trials cap the count, or can events keep arriving freely across a window?"}
- Free throws made out of `12` attempts by a player shooting independently.
- Accidental `404` page requests hitting a quiet library website during a steady morning hour.
- Patrons who renew a book from a batch of `20` reminder emails sent at `9` AM.
- Printing typos spotted across a `10`-page newsletter written at a steady editing pace.
::hint Two options hand you a fixed batch size that acts as a hard ceiling; skip those two.

=== step === concept
## Exact and cumulative Poisson counts

R keeps the exact same naming pattern for Poisson: swap `binom` for `pois`, and supply the single rate parameter `lambda` instead of `size` and `prob`.

- `dpois(x, lambda)` returns the probability of **exactly** `x` arrivals.
- `ppois(q, lambda)` returns the probability of `q` **or fewer** arrivals (`<= q`).

Here are the Tuesday 2-3 PM help desk probabilities when `lambda = 3`:

```r
# Tuesday 2-3 PM desk (lambda = 3 questions/hour): exact and tail probabilities
dpois(0, lambda = 3)
#> [1] 0.04978707
dpois(3, lambda = 3)
#> [1] 0.2240418
ppois(4, lambda = 3)
#> [1] 0.8152632
1 - ppois(4, lambda = 3)
#> [1] 0.1847368
1 - ppois(7, lambda = 3)
#> [1] 0.0119045
```

Roughly `5.0%` of quiet Tuesday hours bring zero questions (`0.0498`), `22.4%` bring exactly `3` (`0.2240`), and `81.5%` bring `4` or fewer (`0.8153`). About `18.5%` bring `5` or more (`0.1847`), and even `8` or more still happens a little over `1%` of the time (`0.0119`).

=== step === quiz
## Match the question to the R function

Four questions sit on the branch manager's desk. Pair each R function with the question it answers directly (no subtraction from `1` needed).

::match {"gate":true, "prompt":"Match each R function to the library question it computes directly:", "pairs":[["`dbinom()`","Exactly 7 out of 10 holds are picked up"],["`pbinom()`","At most 4 out of 10 holds are picked up"],["`dpois()`","Exactly 2 walk-up questions arrive in an hour"],["`ppois()`","At most 5 walk-up questions arrive in an hour"]], "ok":"Clean match. Prefix d computes one exact count and prefix p sums 0 through q; binom models the capped shelf and pois models uncapped arrivals.", "no":"Use two clues per pair: exact (d) versus at most (p), and capped holds (binom) versus uncapped hourly arrivals (pois)."}
::hint Read the first letter (`d` for one bar, `p` for cumulative up through `q`), then check whether a ceiling exists.

=== step === concept
## Same mean does not mean Poisson

A common mistake is plugging *any* hourly average into `dpois()` simply because the counts are whole numbers. Before trusting a Poisson rate, compare the sample variance to the sample mean.

Suppose the branch logs `10` hours at the quiet Tuesday desk and `10` hours at a Saturday desk next to family story hour, where groups arrive in bursts and leave long empty gaps in between:

```r
# Compare dispersion across 10 recorded hours on Tuesday vs Saturday
tue <- c(1, 2, 5, 0, 3, 4, 2, 6, 4, 3)
sat <- c(0, 0, 1, 9, 0, 2, 8, 1, 9, 0)

c(mean = mean(tue), var = var(tue), ratio = var(tue) / mean(tue))
#>     mean      var    ratio 
#> 3.000000 3.333333 1.111111
c(mean = mean(sat), var = var(sat), ratio = var(sat) / mean(sat))
#>      mean       var     ratio 
#>  3.000000 15.777778  5.259259
```

Both days average `3.0` questions per hour, yet they behave nothing alike. Tuesday's ratio (`1.11`) sits right near `1`, matching equidispersion. Saturday's variance (`15.78`) is over five times its mean (ratio `5.26`).

When variance runs much higher than the mean, the data shows **overdispersion**. Clustered bursts break Poisson independence, so plugging `lambda = 3` into `dpois()` would understate both the quiet zeros and the `9`-question rushes.

=== step === widget
## When zeros pile up too high

Bursting crowds are not the only way a Poisson model falls short. This widget loads a **separate built-in dataset** of counts from `0` to `9`, compared against a Poisson curve at rate `2.3`. Gray bars show observed proportions, and the colored line shows each model's prediction.

Click through the three tabs to see how each curve handles the mismatch:

- **Poisson:** the green line underpredicts the zero bar by `0.24` and drops below the right tail, because pinning variance to the mean cannot accommodate extra spread or extra zeros.
- **Neg. Binomial** (allows extra spread, covered later): lifts the line along the right tail.
- **Zero-Inflated** (allows extra zeros, covered later): jumps up to meet the tall zero bar.

::widget count-dist {}

Call the widget's vector of counts `y`. Its built-in R check compares the observed share of zeros, `mean(y == 0)` (`TRUE` counts as `1`, `FALSE` as `0`), against `dpois(0, mean(y))`.

Using the sample mean `mean(y)` as the Poisson rate `lambda`, a wide gap at zero flags a bad fit just like a `var(y) / mean(y)` ratio far above `1`.

=== step === quiz
## Diagnose a new counter log

Put the variance-to-mean check to work on a separate branch service: the library tool-lending counter.

::fill-blank {"gate":true, "prompt":"A tool-lending counter logs checkouts per hour and finds a mean of 4.0 and a variance of 19.2. A Poisson model expects variance to equal the ___, so a ratio of 4.8 warns of ___, likely caused by clustered rushes.", "blanks":["mean","overdispersion"], "bank":["mean","overdispersion","ceiling","equidispersion"], "ok":"Spot on. Because variance (19.2) is nearly five times the mean (4.0), overdispersion tells you checkouts are too clustered for a plain Poisson rate.", "no":"Check the Poisson fingerprint first (variance compared to mean), then pick the term for variance climbing far above that average."}
::hint Divide 19.2 by 4.0. A ratio close to 1 fits equidispersion; a ratio near 5 signals the opposite breakdown.

=== step === tryit
## Your turn: evening help desk

Now compute staffing probabilities for a quiet evening library desk (6-7 PM). Walk-up questions arrive independently at a steady average rate of `4` per hour (`lambda = 4`), with no upper cap and variance close to the mean.

Write two lines of R code:

- The probability of **exactly 6** questions arriving in that hour (use `dpois`).
- The probability of **at least 6** questions arriving, meaning `6` or more (use `ppois`).

```r
# Quiet evening desk (6-7 PM): steady average of 4 questions per hour
# 1. Exact probability of 6 questions
# 2. Probability of at least 6 questions (6 or more)

```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*>))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bdpois\\s*[(]\\s*(?:(?:x\\s*=\\s*)?6(?:\\.0+)?\\s*,\\s*(?:lambda\\s*=\\s*)?4(?:\\.0+)?|lambda\\s*=\\s*4(?:\\.0+)?\\s*,\\s*(?:x\\s*=\\s*)?6(?:\\.0+)?)\\s*[)])(?=[\\s\\S]*(?:(?:^|\\n)[^#\\n]*(?<![A-Za-z0-9_.])1(?:\\.0+)?\\s*-\\s*ppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?5(?:\\.0+)?\\s*,\\s*(?:lambda\\s*=\\s*)?4(?:\\.0+)?|lambda\\s*=\\s*4(?:\\.0+)?\\s*,\\s*(?:q\\s*=\\s*)?5(?:\\.0+)?)(?:\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:TRUE|T))?\\s*[)]|(?:^|\\n)(?:[^#\\n]*(?:[;=,(+*/]|<-))?[ \\t]*ppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?5(?:\\.0+)?\\s*,\\s*(?:lambda\\s*=\\s*)?4(?:\\.0+)?|lambda\\s*=\\s*4(?:\\.0+)?\\s*,\\s*(?:q\\s*=\\s*)?5(?:\\.0+)?)\\s*,\\s*(?:lower\\.tail\\s*=\\s*)?(?:FALSE|F)\\s*[)]))[\\s\\S]*$", "gate":true, "ok":"Nice work. About 10.4% of evening hours get exactly 6 questions (0.1042), and about 21.5% get 6 or more (0.2149).", "no":"Include both a dpois call for exactly 6 with lambda = 4 and an upper-tail ppois call starting at cutoff 5 (1 - ppois(5, lambda = 4)), with no console output pasted in."}
::hint Use `dpois(x, lambda)` for the exact count of `6` questions with rate `4`.
::hint Because `ppois(q, lambda)` includes `q` and everything below it, subtract `ppois(5, lambda = 4)` from `1` to keep `6` and higher.
::solution
```r
# Evening desk probabilities when average rate lambda = 4 per hour
dpois(6, lambda = 4)
#> [1] 0.1041956
1 - ppois(5, lambda = 4)
#> [1] 0.2148696
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - official `stats` reference for `dbinom()`, `pbinom()`, `qbinom()`, and `rbinom()`.
- [R Documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html) - official `stats` reference for `dpois()`, `ppois()`, `qpois()`, and `rpois()`.
- [OpenStax Introductory Statistics: Chapter 4 Discrete Distributions](https://openstax.org/books/introductory-statistics/pages/4-introduction) - accessible overview of Binomial and Poisson conditions, means, and variance formulas.
- [OpenIntro Statistics](https://www.openintro.org/book/os) - open-source textbook covering discrete count models and applied probability intuition.

=== step === complete
## Count models ready to use

You can now tell Binomial and Poisson counts apart from the process that generates them: a fixed ceiling of independent yes/no trials follows Binomial (variance below mean), while uncapped independent arrivals over a fixed window follow Poisson (variance close to mean).

Before trusting any Poisson rate for a count vector `y`, check `var(y) / mean(y)` for overdispersion and compare the observed share of zeros (`mean(y == 0)`) against `dpois(0, mean(y))`.

When the model fits, you can compute exact counts, cumulative (at most `q`) probabilities, and upper tails (subtracted from `1`) cleanly with `dbinom()`, `pbinom()`, `dpois()`, and `ppois()`.
