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

<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Flat vector illustration of a trivia clipboard, emerald ceramic coffee mug, tabletop counter bell, and wooden pencil" class="lesson-scene-img">

It is Friday trivia night at a neighborhood café. Two counting puzzles come up at your table:

- A team guesses blindly on **10 bonus questions** (4 choices each). How likely is getting **5 or more right** by pure luck?
- Walk-in players open the café door at an average of **3 per 5-minute window**. How likely is seeing **7 or more** before the next round starts?

Both questions ask about whole-number counts (`0, 1, 2, ...`). Yet one count hits a hard wall, and the other has no ceiling at all.

=== step === concept
## Fixed ceiling or open window?

Start by asking one question: is there a fixed number of tries?

- On the bonus sheet, you run `n = 10` independent yes/no guesses, each with the same chance of being right (1 in 4, so `p = 0.25`). You cannot score 11. That fixed-trial count follows a **Binomial distribution**, with average count `n * p` (`10 * 0.25 = 2.5`).
- At the café door, players arrive independently across a 5-minute window with no upper cap. That open-ended count follows a **Poisson distribution**, described by one number: the average count per window, called **lambda** (here `lambda = 3`).

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson.svg" alt="Side-by-side probability bar charts comparing Binomial(10, 0.25) with a hard cap at 10 and Poisson(3) with an open-ended axis continuing past 10" class="lesson-diagram">

Notice the dashed wall on the left versus the continuing arrow on the right. Many everyday counts start from one of those two shapes.

=== step === quiz
## Which counts are Binomial?

Remember the two rules for a Binomial count: a fixed number of independent yes/no tries, each with the same probability `p`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Both have a fixed number of independent tries with a steady yes/no chance. Texts and potholes happen over an open window with no hard cap.", "no":"Look for a hard ceiling on the count: a fixed number of tries where each try is a yes or no."}
- Number of heads in 12 fair coin flips
- Text messages arriving during a 10-minute bus ride
- Free throws made out of 8 independent attempts at a steady 0.70 make rate
- Potholes counted along a 5-kilometer stretch of city road
::hint Ask yourself: could the count ever climb past a fixed maximum number of tries?
::hint Coin flips stop at 12 and free throws stop at 8. Bus-ride texts and road potholes have no built-in ceiling.

=== step === widget
## Feel the Binomial tail by simulating

Before computing exact formulas, watch pure guessing play out across hundreds of 10-question bonus rounds. Each simulated game flips 10 independent guesses, each landing right 25% of the time.

Press **Run 100** or **Run 1,000** below and watch the amber bars (`5 or more right guesses`) settle down.

::widget luck-simulator {"trials":10, "p":0.25, "observed":5, "unit":"right guesses", "seed":42}

Most rounds cluster at 2 or 3 right guesses, right around `n * p = 2.5`. Reaching 5 or more happens only about 8% of the time.

=== step === concept
## Exact Binomial probabilities with dbinom()

Simulation gives a feel for the shape, but R computes the exact height of every bar in one call.

Use `dbinom(k, size, prob)` for the probability of getting **exactly** `k` successes out of `size` independent tries, each with chance `prob`. Think `d` for a single exact **dot** on the chart.

Run the block below to get the exact chance of 3 right guesses, then the bar heights from 0 through 5. Passing `0:5` calculates all six bars at once:

```r
# Exact Binomial probabilities for 10 blind guesses (p = 0.25)
round(dbinom(3, size = 10, prob = 0.25), 3)
#> [1] 0.25

round(dbinom(0:5, size = 10, prob = 0.25), 3)
#> [1] 0.056 0.188 0.282 0.250 0.146 0.058
```

The tallest bars sit at 2 (`0.282`) and 3 (`0.250`), matching the average of `2.5`. Getting exactly 5 right happens just `5.8%` of the time.

=== step === concept
## Tail probabilities with pbinom()

At trivia night, nobody asks "what is the chance of *exactly* 5 right?" They ask "what is the chance of **5 or more** right?"

Adding `dbinom(5, ...)` through `dbinom(10, ...)` by hand works, yet R gives a shortcut: `pbinom(k, size, prob)`. Think `p` for **pile-up**: it sums every bar from `0` up to `k` (**inclusive**, `<= k`).

That inclusive rule creates a classic off-by-one trap. To get **5 or more**, subtract everything strictly below 5, which stops at **4**. Setting `lower.tail = FALSE` flips `pbinom(k, ...)` to sum everything strictly **above** `k` (so with `k = 4`, it sums `> 4`, meaning `5` or more):

```r
# Cumulative (0 to 4) and upper-tail (5 or more) probabilities
round(pbinom(4, size = 10, prob = 0.25), 3)
#> [1] 0.922

round(1 - pbinom(4, size = 10, prob = 0.25), 3)
#> [1] 0.078

round(pbinom(4, size = 10, prob = 0.25, lower.tail = FALSE), 3)
#> [1] 0.078
```

You have a 92.2% chance of getting 4 or fewer right (`0.922`), leaving 7.8% (`0.078`) for 5 or more under either `1 - pbinom(4, ...)` or `lower.tail = FALSE`, matching the simulation you just ran.

=== step === quiz
## Watch the boundary at 4 vs 5

For the 10-question bonus round (`p = 0.25`), you know `pbinom(4, size = 10, prob = 0.25)` is `0.922` and `dbinom(5, size = 10, prob = 0.25)` is `0.058`.

What does the expression below print?

::predict {"correct":2, "gate":true, "code":"round(1 - pbinom(5, size = 10, prob = 0.25), 3)", "ok":"Spot on! pbinom(5, ...) piles up 0 through 5 inclusive (0.922 + 0.058 = 0.980), leaving only 6 through 10 (0.02).", "no":"Remember that pbinom(k, ...) includes k itself. Subtracting pbinom(5, ...) drops the 5 bar too."}
- 0.078
- 0.02
- 0.058
::hint Add the 0-through-4 pile (0.922) to the exact 5 bar (0.058) to see what pbinom(5, ...) includes.
::hint Subtract that total from 1. Notice 0.078 was 5 or more, and 0.058 was exactly 5.

=== step === concept
## Open-ended arrivals with dpois() and ppois()

Now leave the 10-question sheet and step over to the café door. There is no `size` ceiling anymore, only an average rate of `lambda = 3` walk-ins per 5-minute window.

The same `d` and `p` prefixes carry straight over:

- `dpois(k, lambda)` returns the exact chance of **exactly** `k` arrivals.
- `ppois(k, lambda)` piles up `0` through `k` (**inclusive**, `<= k`).

Run the block below for three quick café door checks: exactly 3 arrivals, a completely empty window (`0`), and 4 or fewer arrivals:

```r
# Exact and cumulative Poisson probabilities when lambda = 3 per 5 min
round(dpois(3, lambda = 3), 3)
#> [1] 0.224

round(dpois(0, lambda = 3), 3)
#> [1] 0.05

round(ppois(4, lambda = 3), 3)
#> [1] 0.815
```

Exactly 3 arrivals happens 22.4% of the time (`0.224`), about 1 in 20 windows (`5%`) is completely quiet, and `81.5%` see 4 or fewer people.

=== step === quiz
## Pick the right R function

Match each trivia-night question to the R function that answers it directly.

::match {"gate":true, "prompt":"Link each counting question on the left with its matching R function on the right:", "pairs":[["Exactly 3 right guesses out of 10","dbinom"],["At most 4 right guesses out of 10","pbinom"],["Exactly 0 walk-in arrivals in 5 minutes","dpois"],["At most 4 walk-in arrivals in 5 minutes","ppois"]], "ok":"Clean match! The prefix picks exact (d) versus cumulative (p), and the root picks fixed-trial (binom) versus open-window (pois).", "no":"Check two clues for each item: fixed cap (binom) vs open window (pois), and exact count (d) vs at most (p)."}
::hint Use binom for the 10-question sheet and pois for the café door.
::hint Use d for an exact single count and p for an accumulated "at most" count.

=== step === tryit
## Your turn: crowded doorway tail

The café keeps extra chairs stacked by the door and only runs short when **7 or more** players arrive in one 5-minute window (`lambda = 3`).

Compute the exact probability of **7 or more** arrivals using `ppois()`.

```r
# Compute the probability of 7 or more arrivals when lambda = 3

```

::check {"regex":"(?:^|\\r?\\n)[ \\t]*(?![ \\t])(?:([A-Za-z._][A-Za-z0-9._]*)[ \\t]*(?:<-|=)[ \\t]*3(?:[.]0+)?(?![0-9.])(?:[ \\t]*;[ \\t]*(?![ \\t])|[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*(?![ \\t]))(?:[A-Za-z._][A-Za-z0-9._]*[ \\t]*(?:<-|=)[ \\t]*(?![ \\t]))?(?=(?:print[(][ \\t]*(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])(?:[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?)[ \\t]*[)]|(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])(?:[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?))(?:[ \\t]*->[ \\t]*[A-Za-z._][A-Za-z0-9._]*)?[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?:print[(][ \\t]*)?(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?)?(?:[(][ \\t]*)?(?:1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(](?:(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])\\1(?![A-Za-z0-9._])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))[ \\t]*[,)])[^),]*,[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])[^),]*,[^),]*,[^),]*,[^),]*\\))[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))(?:[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))){1,3}|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])\\1(?![A-Za-z0-9._])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._]))[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._]))[ \\t]*,[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])(?:[ \\t]*,[ \\t]*(?:log(?:[.]p)?[ \\t]*=[ \\t]*)?(?:FALSE|F)(?![A-Za-z0-9._]))?)[ \\t]*[)]|ppois[(](?:(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])\\1(?![A-Za-z0-9._])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=[^),]*,[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])[^),]*,[^),]*,[^),]*,[^),]*\\))[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))(?:[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))){2,3}|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])\\1(?![A-Za-z0-9._])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._]))[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?\\1(?![A-Za-z0-9._]))[ \\t]*,[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])(?:[ \\t]*,[ \\t]*(?:log(?:[.]p)?[ \\t]*=[ \\t]*)?(?:FALSE|F)(?![A-Za-z0-9._]))?)[ \\t]*[)])(?:[ \\t]*[)])?(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?(?:[ \\t]*[)])?(?:[ \\t]*->[ \\t]*[A-Za-z._][A-Za-z0-9._]*)?[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)|(?:[A-Za-z._][A-Za-z0-9._]*[ \\t]*(?:<-|=)[ \\t]*(?![ \\t]))?(?=(?:print[(][ \\t]*(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])(?:[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?)[ \\t]*[)]|(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|(?:[(][ \\t]*(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)][ \\t]*[)]|(?:1(?:[.]0+)?[ \\t]*-[ \\t]*)?ppois[(][^)]*[)])(?:[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?))(?:[ \\t]*->[ \\t]*[A-Za-z._][A-Za-z0-9._]*)?[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?:print[(][ \\t]*)?(?:round[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?)?(?:[(][ \\t]*)?(?:1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(](?:(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])3(?:[.]0+)?(?![0-9.])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))[ \\t]*[,)])[^),]*,[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])[^),]*,[^),]*,[^),]*,[^),]*\\))[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))(?:[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))){1,3}|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])3(?:[.]0+)?(?![0-9.])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.]))[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.]))[ \\t]*,[ \\t]*(?:TRUE|T)(?![A-Za-z0-9._])(?:[ \\t]*,[ \\t]*(?:log(?:[.]p)?[ \\t]*=[ \\t]*)?(?:FALSE|F)(?![A-Za-z0-9._]))?)[ \\t]*[)]|ppois[(](?:(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])3(?:[.]0+)?(?![0-9.])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=[^),]*,[^),]*,[^),]*\\)|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])[ \\t]*[,)])[^),]*,[^),]*,[^),]*,[^),]*\\))[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))(?:[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])|lower(?:[.](?:tail|tai|ta|t))?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])|log(?:[.]p)?[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))){2,3}|(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])(?=(?:[^)]*,)?[ \\t]*(?![ \\t])(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.])[ \\t]*[,)])(?!(?:[^)]*,)?[ \\t]*(?![ \\t])3(?:[.]0+)?(?![0-9.])[ \\t]*,(?:[^)]*,)?[ \\t]*(?![ \\t])(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])[ \\t]*[,)])[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.]))[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:6(?:[.]0+)?|7(?:[.]0+)?[ \\t]*-[ \\t]*1(?:[.]0+)?)(?![0-9.])|(?:lambda[ \\t]*=[ \\t]*)?3(?:[.]0+)?(?![0-9.]))[ \\t]*,[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])(?:[ \\t]*,[ \\t]*(?:log(?:[.]p)?[ \\t]*=[ \\t]*)?(?:FALSE|F)(?![A-Za-z0-9._]))?)[ \\t]*[)])(?:[ \\t]*[)])?(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)]|[ \\t]*\\|[>][ \\t]*round[(][ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[2-9]|[1-9][0-9]+)(?:[.]0+)?(?![0-9.])[ \\t]*[)])?(?:[ \\t]*[)])?(?:[ \\t]*->[ \\t]*[A-Za-z._][A-Za-z0-9._]*)?[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))","gate":true,"ok":"Nice work! That returns 0.0335 (about 3.4%), meaning a steady Poisson doorway only hits 7 or more arrivals about once every 30 windows.","no":"Remember the off-by-one rule: 7 or more means excluding 0 through 6. Subtract ppois(6, lambda = 3) from 1, or set lower.tail = FALSE."}
::hint Which integer count sits right below 7? Subtract ppois() up to that count from 1.
::hint Write either 1 - ppois(6, lambda = 3) or ppois(6, lambda = 3, lower.tail = FALSE).
::solution
```r
# Probability of 7 or more walk-in arrivals when lambda = 3 (0.0335, ~3.4%)
1 - ppois(6, lambda = 3)
# Equivalent upper-tail call
ppois(6, lambda = 3, lower.tail = FALSE)
```

=== step === concept
## Mean equals variance: the Poisson check

Computing `ppois()` takes one line, so the real mistake is trusting a plain Poisson on counts that do not match it. Luckily, both distributions leave a clear fingerprint in their **variance**.

- A **Binomial** count (`n = 10, p = 0.25`) has mean `n * p = 2.5` and variance `n * p * (1 - p) = 1.875`. That multiplies the mean by `1 - p` (here `0.75`), so Binomial variance is always **smaller** than its mean whenever `p > 0`.
- A **Poisson** count (`lambda = 3`) has no ceiling, and its variance **equals** its mean (`3`). Statisticians call that exact balance **equidispersion**.

Below, `0.75` is `1 - 0.25` for the Binomial variance. Next, `rpois(400, lambda = 3)` draws 400 simulated Poisson windows (`r` for random, matching `d` and `p`), and `set.seed(12)` locks the random draw so your numbers match ours:

```r
# Compare Binomial mean vs variance with a clean Poisson sample
c(binom_mean = 10 * 0.25, binom_var = 10 * 0.25 * 0.75)
#> binom_mean  binom_var 
#>      2.500      1.875

set.seed(12)
clean <- rpois(400, lambda = 3)
round(c(pois_mean = mean(clean), pois_var = var(clean)), 2)
#> pois_mean  pois_var 
#>      2.94      2.83
```

In a true Poisson sample, the mean (`2.94`) and variance (`2.83`) sit right next to each other.

=== step === concept
## When real counts spread wider: overdispersion

Now look at how a café door behaves across a real month. Roughly 70% of 5-minute windows are quiet (`lambda = 1.5`) as solo walkers trickle in, and 30% are rush waves (`lambda = 6.5`) when carpools and round-break surges hit.

Below, `runif(400)` draws 400 random decimals evenly between `0` and `1`, so `runif(400) < 0.30` flags roughly 30% of the windows as rush waves. Then `ifelse()` chooses a rush draw or a quiet draw for each window. Run it to inspect the mean and variance:

```r
# Simulate 400 bursty cafe windows (70% quiet, 30% rush waves)
set.seed(12)
is_rush <- runif(400) < 0.30
bursty <- ifelse(is_rush, rpois(400, lambda = 6.5), rpois(400, lambda = 1.5))

round(c(mean = mean(bursty), var = var(bursty)), 2)
#> mean  var 
#> 3.03 8.22
```

The mean barely moved (`3.03`), yet the variance jumped to `8.22` (nearly 3 times the mean). When a real count log has variance much larger than its mean, it has **overdispersion**.

=== step === concept
## What overdispersion does to the tails

What does that extra spread actually do to quiet spells and sudden rush waves?

In R, `TRUE` counts as `1` and `FALSE` as `0`, so `mean(bursty >= 7)` gives the share of windows with 7 or more arrivals. Run the block below to compare the bursty café windows against a plain Poisson with the same mean (`m = 3.03`):

```r
# Compare observed tail shares to a plain Poisson at the same mean
set.seed(12)
is_rush <- runif(400) < 0.30
bursty <- ifelse(is_rush, rpois(400, lambda = 6.5), rpois(400, lambda = 1.5))
m <- mean(bursty)

round(c(obs_zero = mean(bursty == 0), pois_zero = dpois(0, m)), 3)
#>  obs_zero pois_zero
#>     0.138     0.048

round(c(obs_7plus = mean(bursty >= 7), pois_7plus = 1 - ppois(6, m)), 3)
#>  obs_7plus pois_7plus
#>      0.135      0.035

round(c(obs_10plus = mean(bursty >= 10), pois_10plus = 1 - ppois(9, m)), 3)
#>  obs_10plus pois_10plus
#>       0.048       0.001
```

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/poisson-vs-overdispersed.svg" alt="Bar chart of 400 bursty café windows overlaid with a plain Poisson curve at mean 3.03, showing far more empty windows and far more 7+ surges than Poisson predicts" class="lesson-diagram">

Look at all three gaps the green Poisson curve misses:

- **Empty windows:** `13.8%` (`0.138`) in reality versus `4.8%` (`0.048`) predicted.
- **Rushes of 7 or more:** `13.5%` (`0.135`) in reality versus `3.5%` (`0.035`) predicted.
- **Surges of 10 or more:** `4.8%` (`0.048`) in reality versus just `0.1%` (`0.001`) predicted.

Relying on `ppois()` alone makes you run out of chairs nearly four times as often as planned.

=== step === quiz
## Does a plain Poisson fit this log?

Suppose three cafés log their 5-minute walk-in counts across a full month:

| Café | Mean arrivals | Variance |
| --- | ---: | ---: |
| A | 2.9 | 3.1 |
| B | 3.0 | 9.8 |
| C | 2.5 | 1.9 |

You plan to compute the probability of **7 or more** arrivals with a plain Poisson model. Which conclusion holds?

::quiz {"correct":2, "gate":true, "retry":true, "no":"Compare variance to mean for each café: small wobble (2.9 vs 3.1) is normal, variance below the mean (1.9 vs 2.5) is not overdispersion, and matching the mean alone is never enough. Look for variance far larger than the mean."}
- Café A is overdispersed because its variance is above its mean by 0.2.
- Café B is overdispersed, so a plain Poisson model will understate extreme arrival spikes. ::ok Exactly! Variance (9.8) is over three times the mean (3.0), so real quiet stretches and crowded surges will happen far more often than ppois() predicts.
- Café B fits Poisson best because its mean is exactly 3.0.
- Café C is overdispersed because its variance is smaller than its mean.
::hint Compare the variance column directly against the mean column for each café.
::hint Small wobble (2.9 vs 3.1) is fine. Look for the café where variance is several times the mean.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) (exact definitions for `dbinom()`, `pbinom()`, and `lower.tail`).
- [R stats documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html) (exact definitions for `dpois()`, `ppois()`, and rate `lambda`).
- [OpenIntro Statistics](https://www.openintro.org/book/os/) (chapter on discrete distributions covering Binomial and Poisson counts with worked examples).
- [Penn State STAT 504: Analysis of Discrete Data](https://online.stat.psu.edu/stat504/) (clear treatment of Poisson variance equals mean and what goes wrong under overdispersion).

=== step === complete
## You can model and check count data

You can now tell a fixed-trial **Binomial** count from an open-ended **Poisson** count before touching R, then compute exact bars (`dbinom()`, `dpois()`) and upper tails (`1 - pbinom(k - 1, ...)`, `1 - ppois(k - 1, ...)`) without the off-by-one mistake.

Just as important, you now check `mean()` against `var()` before trusting a Poisson tail. When variance sits far above the mean, **overdispersion** is waving a flag that extremes will hit much harder than a plain Poisson warns.
