---
title: "Generalized Linear Models Lesson 7: Zero-Inflated and Hurdle Models"
description: "Learn why plain Poisson and Negative Binomial models miss excess zeros, how to tell Zero-Inflated and Hurdle stories apart, and how to fit both models in base R."
catalog_blurb: "Diagnose excess zeros and fit zero-inflated and hurdle Poisson models."
keywords: "zero-inflated poisson, hurdle model, excess zeros, structural zeros, count regression, R, base R"
post_type: "LESSON"
webr: true
mathjax: true
target_minutes: "14"
lesson_access: "pro"
curriculum_id: "4.80.7"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "7"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Outcomes-with-an-Order-and-Outcomes-Without"
course_next: "Checking-a-GLM-with-Simulated-Residuals"
---

=== step === cover
## Zero-Inflated and Hurdle Models

<img src="www/lesson-scenes/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them.webp" alt="A tilted balance scale weighed down on the left by four empty woven fishing baskets, outweighing two deep-emerald trout on the raised right pan" class="lesson-scene-img">

At Silver Pine Lake, a park biologist checks weekend exit cards from 400 visitors. Nearly half of them, 175 visitors, went home with 0 trout.

She fits an ordinary Poisson count model using time spent at the lake. That model expects only about 71 visitors to go home empty-handed, missing the real tally by a wide margin.

Walk the shoreline, though, and the gap makes sense. Many visitors come only to picnic or hike and never cast a line, while actual anglers fish for hours and still sometimes catch nothing.

How can a count model handle all those extra zeros when zeros happen for two completely different reasons?

=== step === concept
## Checking Silver Pine Lake in R

Let us recreate the Silver Pine Lake survey so we can inspect the counts directly. Each simulated visitor has three values: `hours` is how long they stayed, `non_angler` marks visitors who never fished, and `trout` is the fish they caught.

The simulation uses five base R helpers: `set.seed()` locks the random draw, `runif()` samples trip lengths between 1 and 5 hours, `rbinom()` flags non-anglers with a 40 percent chance, and `rpois()` draws fish counts for anglers. `ifelse()` assigns 0 to every non-angler.

```r
# Simulate 400 Silver Pine Lake exit cards and summarize the trout counts
set.seed(42)
n <- 400
hours <- round(runif(n, 1, 5), 1)
non_angler <- rbinom(n, 1, 0.40)
trout <- ifelse(non_angler == 1, 0, rpois(n, exp(0.2 + 0.3 * hours)))

table(trout)
#> trout
#>   0   1   2   3   4   5   6   7   8   9 
#> 175  45  39  48  44  21  14   8   5   1 
round(c(mean = mean(trout), var = var(trout), zeros = sum(trout == 0)), 2)
#>   mean    var  zeros 
#>   1.84   4.51 175.00 
```

`table(trout)` counts how many visitors caught each number of fish. Look at the jump from `175` zeros down to `45` ones and `39` twos, then a second rise to `48` threes and `44` fours.

The average catch is `1.84` trout, while the variance `var(trout)` is `4.51`. Remember that a plain Poisson model forces variance to equal the mean at each trip length, so a gap this wide signals trouble right away.

=== step === widget
## Explore the Spike and the Hump

Below are the exact Silver Pine Lake counts from 0 through 9 trout. Switch between `bar` and `line` to see the tall spike at 0 drop sharply before climbing back into a rounded hump around 3 and 4 fish.

::widget chart-plotter {"data":[{"x":0,"y":175},{"x":1,"y":45},{"x":2,"y":39},{"x":3,"y":48},{"x":4,"y":44},{"x":5,"y":21},{"x":6,"y":14},{"x":7,"y":8},{"x":8,"y":5},{"x":9,"y":1}],"geoms":["bar","line"],"x":"trout","y":"visitors","code":{"bar":"ggplot(df, aes(factor(trout), visitors)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Trout caught\", y = \"Visitors\")","line":"ggplot(df, aes(trout, visitors)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Trout caught\", y = \"Visitors\")"}}

Notice why no single smooth Poisson curve can match that silhouette. Pushing the curve down to stay under 1 and 2 trout ruins the hump at 3 and 4, while lifting the zero bar distorts the rest.

=== step === quiz
## Check: Mean vs. Variance Clue

A trail ranger logs fallen branches blocking 60 campsites after summer storms. The mean is `2.4` branches per site, while the variance is `7.1`. What does that gap tell you before fitting any count model?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. Plain Poisson forces the variance to equal the mean, so a variance nearly three times the mean warns you right away to expect poor fit or excess zeros.", "no":"Think about the core Poisson assumption linking mean and variance. A wide gap warns you away from plain Poisson, without yet proving which separate process created the extra zeros."}
- Plain Poisson will likely struggle because variance should roughly equal the mean
- The data are guaranteed to come from one specific zero-count model
- Ordinary linear regression is required whenever variance exceeds the mean
- The sample mean of 2.4 must have been computed incorrectly
::hint Recall the relationship between a Poisson distribution's mean and its variance.
::hint Summary statistics alone cannot prove which underlying process created the extra zeros.

=== step === concept
## Why Plain Poisson and Negative Binomial Miss the Zeros

Back at Silver Pine Lake, to check how badly standard GLMs miss the zero spike, compare observed zeros against expected zeros. `fitted(m_pois)` returns each visitor's predicted mean catch, so `dpois(0, fitted(m_pois))` gives each visitor's predicted chance of catching 0.

Summing those probabilities gives the expected total number of zeros. For the Negative Binomial model, `dnbinom()` does the same calculation using the fitted mean and the dispersion parameter `m_nb$theta`.

```r
# Compare observed zeros and AIC for plain Poisson and Negative Binomial
library(MASS)
set.seed(42)
n <- 400
hours <- round(runif(n, 1, 5), 1)
non_angler <- rbinom(n, 1, 0.40)
trout <- ifelse(non_angler == 1, 0, rpois(n, exp(0.2 + 0.3 * hours)))

m_pois <- glm(trout ~ hours, family = poisson)
m_nb <- glm.nb(trout ~ hours)

obs_0 <- sum(trout == 0)
pois_0 <- sum(dpois(0, fitted(m_pois)))
nb_0 <- sum(dnbinom(0, size = m_nb$theta, mu = fitted(m_nb)))
round(c(observed = obs_0, poisson = pois_0, neg_bin = nb_0), 1)
#> observed  poisson  neg_bin 
#>    175.0     70.5    155.2 
round(c(aic_pois = AIC(m_pois), aic_nb = AIC(m_nb), theta = m_nb$theta), 1)
#> aic_pois   aic_nb    theta 
#>   1686.6   1460.8      0.8 
round(coef(m_pois), 3)
#> (Intercept)       hours 
#>      -0.090       0.223 
```

Plain Poisson expects `70.5` zeros when `175.0` actually occurred, falling short by more than 104 visitors (AIC `1686.6`).

Its intercept drops to `-0.090`, pulled down toward non-anglers' zeros, while the `0.223` `hours` slope blends anglers and non-anglers together. We reuse both later to compare predicted catches.

Adding overdispersion with `glm.nb()` estimates `theta` at `0.8` (well below plain Poisson's implicit `theta = infinity`, signaling strong overdispersion) and drops AIC sharply to `1460.8`. Even so, Negative Binomial expects only `155.2` zeros, still nearly 20 short.

=== step === concept
## Seeing the Whole Curve Misfit

Expected zeros tell only half the story. Plotting the expected visitor counts across every trout tally from 0 through 8+ shows where both single-process models break down.

<img src="www/lesson-diagrams/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them/poisson-nb-misfit.svg" alt="Bar chart of observed trout counts from 0 to 8 plus with dashed amber Poisson curve and dotted blue Negative Binomial curve showing both models miss the zero spike and overshoot 1 trout" class="lesson-diagram">

Look closely at the count of 1 trout. Only `45` visitors caught a single fish, yet plain Poisson expects `115.5` (more than double) and Negative Binomial expects `86.5` (nearly double).

Worse, Negative Binomial stretches the upper tail to absorb the extra zeros, predicting `16.0` visitors with 8 or more trout when only `6` happened. The problem is not just extra variance: the data contain a separate zero-generating process.

=== step === quiz
## Check: Reading Excess Zeros

A campground biologist fits a Poisson model to raccoons spotted per campsite. For four campsites, every fitted mean is `2` raccoons. What does this expression return?

::predict {"correct":2, "gate":true, "code":"mu <- c(2, 2, 2, 2); round(sum(dpois(0, mu)), 2)", "ok":"Correct. At mean 2, dpois(0, 2) is about 0.135 per campsite, and summing across all 4 campsites gives an expected count of 0.54 zeros.", "no":"Remember dpois(0, mu) gives a zero probability between 0 and 1 for each row, and sum() adds those four probabilities into an expected count of zeros."}
- 0.14
- 0.54
- 2.00
- 8.00
::hint Each campsite has probability exp(-2), which is roughly 0.135, of seeing 0 raccoons.
::hint Multiply that single-site probability by 4 campsites because sum() adds all four values.

=== step === concept
## Two Stories Behind Extra Zeros

Before writing any new R code, look at two everyday ways extra zeros show up in count data:

- **Silver Pine Lake (two paths to 0):** A picnicker never casts a line and always gets `0`. An angler casts a line and can still get unlucky and catch `0`. Looking at a `0` card alone, you cannot tell which path produced it.
- **Harborview Bookshop (one gate to pass):** A shopper either decides to buy (leaving with `1, 2, 3, ...` books) or leaves empty-handed (`0` books). Nobody completes a checkout and walks out with `0` books.

Statisticians give these two stories two distinct names: **Zero-Inflated Poisson (ZIP)** models a mixture with *two* sources of zeros (structural zeros plus sampling zeros from a Poisson process), whereas **Hurdle Poisson** models a *single* binary gate separating `0` from strictly positive counts (`1, 2, 3, ...`).

<img src="www/lesson-diagrams/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them/zip-vs-hurdle-paths.svg" alt="Side by side flowchart comparing Zero-Inflated Poisson with two arrows feeding into observed zero versus Hurdle Poisson with a single binary gate feeding zero and a zero-truncated Poisson feeding positive counts" class="lesson-diagram">

Keep this rule front and center: the **histogram shape** alone cannot tell you which model belongs on your problem. You choose between ZIP and Hurdle from how the data are actually produced.

=== step === quiz
## Check: Spot the Zero-Inflated Stories

Select every scenario where observed zeros come from **two separate sources** (a Zero-Inflated story, rather than a clean one-way Hurdle).

::multi-select {"correct":[1,4], "gate":true, "ok":"Spot on. Both trail-camera fox zones and pond-fish parasites mix impossible zeros with unlucky zeros from an active process. Shopper receipts and shoe purchases cross one clean buy-or-leave gate.", "no":"Ask yourself whether an active case can still produce a 0. If crossing the gate guarantees at least 1, that is a Hurdle, not Zero-Inflated."}
- Fox photos per trail camera per night (nights no fox lives in that zone vs. nights a resident fox walks out of frame)
- Items bought per grocery shopper (non-buyers leave with 0; buyers check out with 1 or more)
- Pairs of shoes bought per mall visitor (leaves empty-handed vs. purchases 1 or more pairs)
- Parasites counted per pond fish (immune fish can never host parasites, while susceptible fish sometimes pick up 0)
::hint Ask which scenarios allow a subject in the active group to still record a 0.
::hint A shopper who completes a purchase cannot buy 0 items.

=== step === concept
## How a Hurdle Poisson Builds Its Likelihood

Start with the simpler story, Harborview Bookshop. Suppose a shopper has probability \(p = 0.60\) of buying at least one book, and among buyers the underlying Poisson rate (before removing zero) is \(\lambda = 2.0\).

<img src="www/lesson-diagrams/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them/ztp-rescale-slice.webp" alt="Two width-matched probability bars where the narrow amber far-left slice is lifted out and dashed lines show the four remaining emerald and tan slices expanding to fill the lower bar" data-caption="Removing the amber zero slice leaves 0.865, so the remaining emerald and tan positive slices widen proportionally to sum back to 1." class="lesson-intuition-img">

Under a plain Poisson with mean `2.0`, the chance of `0` books is `dpois(0, 2) = 0.135`. Because buyers *must* buy at least 1 book, we remove that zero slice. The remaining positive counts hold probability \(1 - 0.135 = 0.865\).

Dividing every positive Poisson probability by `0.865` rescales the `1, 2, 3, ...` piece so it sums back to `1`. That rescaled distribution is called a **zero-truncated Poisson (ZTP)**. For example (where plain `dpois(2, 2) = 0.271`), the chance a random shopper buys exactly `2` books is \(0.60 \times 0.271 / 0.865 = 0.188\).

\[
P(Y = 0) = 1 - p, \qquad P(Y = y) = p \cdot \frac{\text{Pois}(y;\,\lambda)}{1 - e^{-\lambda}} \quad (y \ge 1)
\]

Because zeros and positive counts never mix, the Hurdle log-likelihood splits cleanly into **two separate pieces**: a logistic regression on `y > 0` using `glm()`, and a zero-truncated Poisson on the positive rows `y >= 1` using `optim()`.

=== step === quiz
## Check: Rescaling the Positive Part

At a small bakery counter, buyers follow a Poisson rate of `1.5` pastries before removing zero. Plain `dpois(1, 1.5)` is `0.335`, and `dpois(0, 1.5)` is `0.223`. Estimate the zero-truncated probability of buying `1` pastry among buyers.

::slider-guess {"gate":true, "min":0.20, "max":0.70, "step":0.01, "start":0.30, "answer":0.43, "tol":0.04, "label":"Probability of 1 pastry given at least 1", "unit":"", "ok":"Right on target. Dividing 0.335 by (1 - 0.223) = 0.777 gives 0.431, boosting the share of 1-pastry orders once 0 is excluded.", "no":"Divide dpois(1, 1.5) by the probability of a positive count, which is 1 minus dpois(0, 1.5)."}
::hint First compute 1 - 0.223 = 0.777, the probability left for positive counts.
::hint Now compute 0.335 / 0.777. It should be larger than 0.335.

=== step === concept
## Fitting the Hurdle Binary Gate

Now let us fit a Hurdle Poisson model to Silver Pine Lake, even though its story is ZIP, so we can compare both two-part models side by side on the exact same data. (Packages like `pscl::hurdle()` and `pscl::zeroinfl()` wrap these exact likelihoods into formula calls, though fitting them directly takes only a few lines of base R.)

First, turn `trout > 0` into `1` or `0` with `as.integer()` and fit a logistic `glm()`. `logLik()` extracts its log-likelihood, and `as.numeric()` turns it into a plain number we can carry into the second step.

```r
# Step 1 of Hurdle: fit the binary zero-vs-positive gate with glm()
set.seed(42)
hours <- round(runif(400, 1, 5), 1)
trout <- ifelse(rbinom(400, 1, 0.40) == 1, 0, rpois(400, exp(0.2 + 0.3 * hours)))

y_pos <- as.integer(trout > 0)
h_bin <- glm(y_pos ~ hours, family = binomial)
round(coef(h_bin), 3)
#> (Intercept)       hours 
#>      -0.103       0.119 
round(c(hurdle_0 = sum(1 - fitted(h_bin)), ll_bin = as.numeric(logLik(h_bin))), 2)
#> hurdle_0   ll_bin 
#>   175.00  -273.17 
```

The coefficients `(Intercept) = -0.103` and `hours = 0.119` show that longer trips slightly raise the log-odds of catching at least 1 fish.

Since `fitted(h_bin)` is each visitor's predicted `P(trout > 0)`, `1 - fitted(h_bin)` is their chance of catching `0`. Summing it yields `hurdle_0 = 175.00`, matching the `175` observed zeros *exactly* (an intercept preserves the overall zero share), with log-likelihood `-273.17`.

=== step === concept
## Fitting the Hurdle Count Model

Next, keep only the positive rows (`pos <- trout > 0`) and use `optim()` to minimize the zero-truncated Poisson negative log-likelihood. Dividing by `1 - dpois(0, lam)` becomes subtracting `log(1 - dpois(0, lam))` on the log scale.

```r
# Step 2 of Hurdle: fit the zero-truncated Poisson and compute total AIC
set.seed(42)
hours <- round(runif(400, 1, 5), 1)
trout <- ifelse(rbinom(400, 1, 0.40) == 1, 0, rpois(400, exp(0.2 + 0.3 * hours)))

pos <- trout > 0
nll_ztp <- function(par) {
  lam <- exp(par[1] + par[2] * hours[pos])
  -sum(dpois(trout[pos], lam, log = TRUE) - log(1 - dpois(0, lam)))
}
h_cnt <- optim(c(0, 0), nll_ztp)
hurdle_aic <- 2 * 4 - 2 * (-273.17 - h_cnt$value)

round(c(b0 = h_cnt$par[1], b1 = h_cnt$par[2], conv = h_cnt$convergence), 3)
#>    b0    b1  conv 
#> 0.448 0.215 0.000 
round(c(ll_ztp = -h_cnt$value, hurdle_aic = hurdle_aic), 1)
#>     ll_ztp hurdle_aic 
#>     -414.7     1383.7 
```

`conv = 0` confirms convergence. Among successful trips, `b0 = 0.448` is the intercept and `b1 = 0.215` is a positive `hours` slope inside `exp()`, so longer trips raise expected catch.

Flipping the minimized negative log-likelihood gives `ll_ztp = -h_cnt$value = -414.7`. Adding `ll_bin = -273.17` across `4` total parameters (`2` binary-gate + `2` count) yields `hurdle_aic = 1383.7`, beating Negative Binomial (`1460.8`) by 77 points!

=== step === quiz
## Check: Order the Hurdle Workflow

Arrange these four steps in the exact order needed to fit a Hurdle Poisson model in base R.

::reorder {"gate":true, "prompt":"Order the Hurdle Poisson fitting workflow from first to last.", "ok":"Clean sequence. You fit the binary gate on every row, filter to positive counts for the truncated Poisson optimization, and then combine both log-likelihoods for total AIC.", "no":"Remember the two pieces are independent: binary gate on all rows first, positive-row subsetting before optim(), and total AIC only after both models finish."}
- Create a binary indicator for y greater than 0 and fit logistic glm() on all rows
- Filter the data to keep only positive rows where y is at least 1
- Minimize the zero-truncated Poisson negative log-likelihood using optim()
- Add both log-likelihoods to compute combined Hurdle AIC
::hint Start with the model that still sees every 0 row.
::hint You cannot compute combined AIC until both the binary model and optim() have finished.

=== step === tryit
## Your Turn: Fit the Hurdle Binary Gate

Here is a fresh 200-visitor park sample (`trip_hr` and `catch`). Fill in the two `____` blanks to create the binary indicator `crossed` (1 when `catch` is positive, 0 otherwise) and fit the logistic gate `gate_fit` against `trip_hr`.

The final line prints the model's expected number of zeros, which should equal the exact count of zeros in `catch`.

```r
# Build the binary indicator and fit the Hurdle gate with glm()
set.seed(15)
n <- 200
trip_hr <- round(runif(n, 1, 5), 1)
catch <- ifelse(rbinom(n, 1, 0.35) == 1, 0, rpois(n, exp(0.3 + 0.25 * trip_hr)))

crossed <- as.integer(____)
gate_fit <- glm(____, family = binomial)
round(sum(1 - fitted(gate_fit)), 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(crossed|gate_fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:gate_fit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcrossed\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*crossed[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*crossed[ \\t]*(?:<-|=)[ \\t]*(?:base::)?as\\.integer[ \\t]*[(]\\s*(?:(?:[(]\\s*(?:(?:[(]\\s*(?:(?:catch\\s*>\\s*0|0\\s*<\\s*catch))\\s*[)]|(?:(?:catch\\s*>\\s*0|0\\s*<\\s*catch))))\\s*[)]|(?:(?:[(]\\s*(?:(?:catch\\s*>\\s*0|0\\s*<\\s*catch))\\s*[)]|(?:(?:catch\\s*>\\s*0|0\\s*<\\s*catch)))))|(?:[(]\\s*(?:(?:[(]\\s*(?:(?:catch\\s*>=\\s*1|1\\s*<=\\s*catch))\\s*[)]|(?:(?:catch\\s*>=\\s*1|1\\s*<=\\s*catch))))\\s*[)]|(?:(?:[(]\\s*(?:(?:catch\\s*>=\\s*1|1\\s*<=\\s*catch))\\s*[)]|(?:(?:catch\\s*>=\\s*1|1\\s*<=\\s*catch))))))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gate_fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?glm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?crossed[ \\t]*~[ \\t]*trip_hr[ \\t]*,[ \\t]*(?:family[ \\t]*=[ \\t]*)?(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*(?:\"logit\"|\\x27logit\\x27))?[ \\t]*[)])?|(?:family[ \\t]*=[ \\t]*)?(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*(?:\"logit\"|\\x27logit\\x27))?[ \\t]*[)])?[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?crossed[ \\t]*~[ \\t]*trip_hr)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?sum[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*(?:stats::)?fitted[ \\t]*[(][ \\t]*gate_fit[ \\t]*[)]\\s*[)][ \\t]*,[ \\t]*1[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?sum[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*(?:stats::)?fitted[ \\t]*[(][ \\t]*gate_fit[ \\t]*[)]\\s*[)][ \\t]*,[ \\t]*1[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. crossed flags positive trips as 1 and zero trips as 0, and the logistic gate predicts exactly 80 zeros.", "no":"Use catch greater than 0 inside as.integer(), then pass the formula crossed ~ trip_hr into glm()."}
::hint The first blank checks whether catch is strictly greater than 0.
::hint The second blank regresses crossed on trip_hr using the tilde formula operator.
::solution
```r
# Build the binary indicator and fit the Hurdle gate with glm()
set.seed(15)
n <- 200
trip_hr <- round(runif(n, 1, 5), 1)
catch <- ifelse(rbinom(n, 1, 0.35) == 1, 0, rpois(n, exp(0.3 + 0.25 * trip_hr)))

crossed <- as.integer(catch > 0)
gate_fit <- glm(crossed ~ trip_hr, family = binomial)
round(sum(1 - fitted(gate_fit)), 1)
#> [1] 80
```

=== step === concept
## How Zero-Inflated Poisson Mixes Two Zeros

Now turn back to Silver Pine Lake, where zeros have *two* origins. Suppose a visitor has chance \(\pi = 0.40\) of being a non-angler (structural zero) and, if they fish (chance \(1 - \pi = 0.60\)), their catch follows Poisson with mean \(\lambda = 2.0\).

<img src="www/lesson-diagrams/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them/zip-mixed-zeros.webp" alt="A Y-shaped charcoal funnel where a wider amber left chute with a rolled picnic blanket and a narrower emerald right chute with a curved fishing rod both drop empty woven baskets into one shared tray" data-caption="Non-anglers send more zeros down the wider amber chute and unlucky anglers fewer down the emerald chute, mixing unmarked in one pile." class="lesson-intuition-img">

At \(\lambda = 2.0\), `dpois(0, 2) = 0.135` and `dpois(2, 2) = 0.271`. Add the two mutually exclusive ways to leave with `0` trout: either you never fished (`0.40`), or you fished *and* got unlucky (`0.60` times `0.135`), giving \(0.40 + 0.081 = 0.481\).

About 83% of those zeros (`0.40 / 0.481`) are structural non-anglers and 17% (`0.081 / 0.481`) are unlucky anglers. Meanwhile, catching `2` trout can only happen on the angler branch: `0.60` times `dpois(2, 2)` equals about `0.162`.

\[
P(Y = 0) = \pi + (1 - \pi) e^{-\lambda}, \qquad P(Y = y) = (1 - \pi)\,\text{Pois}(y;\,\lambda) \quad (y \ge 1)
\]

Because we never know which branch generated an observed `0`, **Zero-Inflated Poisson** cannot split into two separate `glm()` calls. We must fit all parameters jointly inside one mixture log-likelihood.

=== step === quiz
## Check: Predict the ZIP Zero Probability

At another lake zone, 30% of visitors are non-anglers (\(\pi = 0.30\)). Among visitors who do fish, the Poisson probability of catching `0` trout is `0.20`. What fraction of **all** visitors leave with `0` trout?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. You add the 0.30 structural zeros to the 0.70 times 0.20 = 0.14 unlucky-angler zeros, giving 0.44 total.", "no":"Remember the Poisson 0.20 applies only to the 70 percent who actually fish, not all visitors."}
- 0.30
- 0.44
- 0.50
- 0.06
::hint First compute the share of visitors who are anglers: 1 - 0.30 = 0.70.
::hint Multiply 0.70 by 0.20 to get unlucky-angler zeros, then add the 0.30 non-anglers.

=== step === concept
## Fitting Zero-Inflated Poisson in Base R

Now let us turn that mixture formula into `nll_zip()` and fit it to Silver Pine Lake with `optim()`.

`par` holds **3** unconstrained numbers: `pi_z` (named to avoid overwriting R's built-in `pi`) has no `hours` term, unlike Hurdle's 4-parameter model. `plogis(par[1])` keeps `pi_z` in `(0, 1)`, while `exp(par[2] + par[3] * hours)` keeps `lam` positive.

Inside `ifelse()`, `trout == 0` rows score `log(p0)`, and positive rows score `log(1 - pi_z) + dpois(trout, lam, log = TRUE)`.

```r
# Fit a Zero-Inflated Poisson (ZIP) model jointly with optim()
set.seed(42)
hours <- round(runif(400, 1, 5), 1)
trout <- ifelse(rbinom(400, 1, 0.40) == 1, 0, rpois(400, exp(0.2 + 0.3 * hours)))

nll_zip <- function(par) {
  pi_z <- plogis(par[1])
  lam <- exp(par[2] + par[3] * hours)
  p0 <- pi_z + (1 - pi_z) * dpois(0, lam)
  -sum(ifelse(trout == 0, log(p0), log(1 - pi_z) + dpois(trout, lam, log = TRUE)))
}
zip_fit <- optim(c(0, 0, 0), nll_zip)
pi_hat <- plogis(zip_fit$par[1])
zip_0 <- sum(pi_hat + (1 - pi_hat) * dpois(0, exp(zip_fit$par[2] + zip_fit$par[3] * hours)))
round(c(pi = pi_hat, b0 = zip_fit$par[2], b1 = zip_fit$par[3], conv = zip_fit$convergence), 3)
#>    pi    b0    b1  conv 
#> 0.400 0.428 0.220 0.000 
round(c(zip_0 = zip_0, zip_aic = 2 * 3 + 2 * zip_fit$value), 1)
#>   zip_0 zip_aic 
#>   174.7  1381.5 
```

The fit hits `pi = 0.400` spot-on (`conv = 0`). Its angler intercept `b0 = 0.428` and positive `hours` slope `b1 = 0.220` (longer trips raise angler catch) shift slightly from the simulated `(0.2, 0.3)` by sample noise at `n = 400`.

Expected zeros are `174.7` (vs. `175` observed). Because `optim()` minimized the *negative* log-likelihood, AIC adds `+ 2 * zip_fit$value`, giving `1381.5` (lower than Hurdle's `1383.7` with 3 parameters vs. 4).

=== step === tryit
## Your Turn: Write the ZIP Mixture Likelihood

Complete the two `____` blanks inside `nll_zip()` for a fresh 250-visitor creek dataset (`creek_hr`, `creek_trout`): first the total zero probability `p0`, then the log-likelihood term for positive counts (`creek_trout > 0`).

```r
# Complete the mixture probability p0 and log-likelihood for ZIP
set.seed(21)
n <- 250
creek_hr <- round(runif(n, 1, 5), 1)
creek_trout <- ifelse(rbinom(n, 1, 0.35) == 1, 0, rpois(n, exp(0.2 + 0.3 * creek_hr)))

nll_zip <- function(par) {
  pi_z <- plogis(par[1])
  lam <- exp(par[2] + par[3] * creek_hr)
  p0 <- ____
  ll <- ifelse(creek_trout == 0, log(p0), ____)
  -sum(ll)
}
fit <- optim(c(0, 0, 0), nll_zip)
round(c(pi = plogis(fit$par[1]), b0 = fit$par[2], b1 = fit$par[3]), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p0|ll)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:ll[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp0\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p0[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p0[ \\t]*(?:<-|=)[ \\t]*(?:(?:pi_z[ \\t]*\\+[ \\t]*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])|(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])[ \\t]*\\+[ \\t]*pi_z)|[(]\\s*(?:pi_z[ \\t]*\\+[ \\t]*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])|(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])[ \\t]*\\+[ \\t]*pi_z)\\s*[)]|pi_z[ \\t]*\\+[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])\\s*[)]|[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])|(?:dpois[ \\t]*[(][ \\t]*0[ \\t]*,[ \\t]*lam[ \\t]*[)]|exp[ \\t]*[(][ \\t]*-[ \\t]*lam[ \\t]*[)])[ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])\\s*[)][ \\t]*\\+[ \\t]*pi_z)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll[ \\t]*(?:<-|=)[ \\t]*(?:base::)?ifelse[ \\t]*[(]\\s*(?:(?:creek_trout[ \\t]*==[ \\t]*0|0[ \\t]*==[ \\t]*creek_trout)[ \\t]*,[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*p0[ \\t]*[)][ \\t]*,[ \\t]*(?:(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)]|1[ \\t]*-[ \\t]*pi_z)\\s*[)][ \\t]*\\+[ \\t]*(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]\\s*[)])|(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]\\s*[)])[ \\t]*\\+[ \\t]*(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)]|1[ \\t]*-[ \\t]*pi_z)\\s*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:stats::)?dpois[ \\t]*[(][ \\t]*creek_trout[ \\t]*,[ \\t]*lam[ \\t]*[)]|(?:stats::)?dpois[ \\t]*[(][ \\t]*creek_trout[ \\t]*,[ \\t]*lam[ \\t]*[)][ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])\\s*[)])|(?:creek_trout[ \\t]*>[ \\t]*0|0[ \\t]*<[ \\t]*creek_trout|creek_trout[ \\t]*>=[ \\t]*1|1[ \\t]*<=[ \\t]*creek_trout|creek_trout[ \\t]*!=[ \\t]*0|0[ \\t]*!=[ \\t]*creek_trout)[ \\t]*,[ \\t]*(?:(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)]|1[ \\t]*-[ \\t]*pi_z)\\s*[)][ \\t]*\\+[ \\t]*(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]\\s*[)])|(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?creek_trout[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam[ \\t]*[)]\\s*[)])[ \\t]*\\+[ \\t]*(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)]|1[ \\t]*-[ \\t]*pi_z)\\s*[)]|(?:base::)?log[ \\t]*[(]\\s*(?:[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)][ \\t]*\\*[ \\t]*(?:stats::)?dpois[ \\t]*[(][ \\t]*creek_trout[ \\t]*,[ \\t]*lam[ \\t]*[)]|(?:stats::)?dpois[ \\t]*[(][ \\t]*creek_trout[ \\t]*,[ \\t]*lam[ \\t]*[)][ \\t]*\\*[ \\t]*[(]\\s*1[ \\t]*-[ \\t]*pi_z\\s*[)])\\s*[)])[ \\t]*,[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*p0[ \\t]*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?return[ \\t]*[(][ \\t]*-[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*ll[ \\t]*[)][ \\t]*[)]|-[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*ll[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match. optim() recovers pi near 0.377, close to the true 0.35 structural-zero share.", "no":"For p0, add pi_z to (1 - pi_z) times dpois(0, lam). For positive rows, add log(1 - pi_z) to dpois(creek_trout, lam, log = TRUE)."}
::hint Total zero probability mixes structural zeros (pi_z) with angler zeros ((1 - pi_z) times dpois(0, lam)).
::hint On the log scale, multiplying (1 - pi_z) by dpois(creek_trout, lam) turns into addition with log = TRUE.
::solution
```r
# Complete the mixture probability p0 and log-likelihood for ZIP
set.seed(21)
n <- 250
creek_hr <- round(runif(n, 1, 5), 1)
creek_trout <- ifelse(rbinom(n, 1, 0.35) == 1, 0, rpois(n, exp(0.2 + 0.3 * creek_hr)))

nll_zip <- function(par) {
  pi_z <- plogis(par[1])
  lam <- exp(par[2] + par[3] * creek_hr)
  p0 <- pi_z + (1 - pi_z) * dpois(0, lam)
  ll <- ifelse(creek_trout == 0, log(p0), log(1 - pi_z) + dpois(creek_trout, lam, log = TRUE))
  -sum(ll)
}
fit <- optim(c(0, 0, 0), nll_zip)
round(c(pi = plogis(fit$par[1]), b0 = fit$par[2], b1 = fit$par[3]), 3)
#>    pi    b0    b1 
#> 0.377 0.404 0.247 
```

=== step === concept
## Comparing All Four Models Side by Side

Here are all four models evaluated on the same 400 Silver Pine Lake visitors (`175` observed zeros):

| Model | Expected Zeros | AIC | What It Assumes |
| :--- | :---: | :---: | :--- |
| Plain Poisson | 70.5 | 1686.6 | One count process; variance equals mean |
| Negative Binomial | 155.2 | 1460.8 | Extra dispersion; still one process |
| Hurdle Poisson | 175.0 | 1383.7 | One binary gate plus positive counts (\(y \ge 1\)) |
| Zero-Inflated Poisson | 174.7 | 1381.5 | Structural zeros plus Poisson counts (\(y \ge 0\)) |

<img src="www/lesson-diagrams/Too-Many-Zeros-and-the-Two-Ways-to-Model-Them/all-models-fit.svg" alt="Bar chart of observed trout counts overlaid with Poisson, Negative Binomial, and thick emerald Zero-Inflated Poisson curves showing ZIP matching both the 175 zero spike and the angler hump around 2 to 4 trout" class="lesson-diagram">

Look at how tightly ZIP matches both the `175` zero tower and the dip-and-hump from `1` through `8+` trout.

Just as important, ZIP (`1381.5`) and Hurdle (`1383.7`) sit only `2.2` AIC points apart. That tiny gap is why you choose from the real-world story rather than chasing the smallest AIC. (If positive counts stay overdispersed after removing extra zeros, a zero-inflated Negative Binomial swaps `dpois()` for `dnbinom()`.)

=== step === concept
## Interpreting Both Parts Without Mixing Them Up

Reading `exp(b0 + b1 * hours)` as average catch across *all* visitors is a common ZIP mistake. Plug our rounded estimates into `hours = 1, 3, 5` and `data.frame()` prints all six columns side by side.

Non-anglers contribute `0` fish, so `zip_all = (1 - 0.400) * zip_lam`. For Hurdle, `plogis()` gives `P(y >= 1)`, and because positive trips exclude the Poisson zero slice (just like the ZTP rescaling earlier), `hurdle_pos = h_lam / (1 - dpois(0, h_lam))` scales `h_lam` up to average positive trips (`y >= 1`) only.

```r
# Compare overall and active-group predictions using the fitted estimates
h <- c(1, 3, 5)
pois_all <- exp(-0.090 + 0.223 * h)
zip_lam <- exp(0.428 + 0.220 * h)
h_ppos <- plogis(-0.103 + 0.119 * h)
h_lam <- exp(0.448 + 0.215 * h)

round(data.frame(
  hours = h,
  pois_all = pois_all,
  zip_all = (1 - 0.400) * zip_lam,
  zip_angler = zip_lam,
  hurdle_ppos = h_ppos,
  hurdle_pos = h_lam / (1 - dpois(0, h_lam))
), 2)
#>   hours pois_all zip_all zip_angler hurdle_ppos hurdle_pos
#> 1     1     1.14    1.15       1.91        0.50       2.27
#> 2     3     1.78    1.78       2.97        0.56       3.14
#> 3     5     2.79    2.77       4.61        0.62       4.63
round(exp(0.220), 2)
#> [1] 1.25
```

At 3 hours, plain Poisson (`1.78`) and overall ZIP (`1.78`) agree, yet **anglers** average `2.97` trout (`zip_angler`). Hurdle predicts a `0.56` chance of catching at least 1 fish and `3.14` trout on positive trips (`hurdle_pos`).

Also, `exp(0.220) = 1.25`: each extra hour multiplies expected catch *among anglers* by 1.25 (about a 25% increase). Forgetting `(1 - 0.400)` overstates the average visitor's catch by two-thirds.

=== step === quiz
## Check: Interpret the ZIP and Hurdle Parts

Fill in the three blanks to keep conditional and overall interpretations straight.

::fill-blank {"gate":true, "prompt":"In a ZIP model, multiplying the Poisson mean by ___ gives the overall average across all visitors, while the bare Poisson mean describes only the ___ group. In a Hurdle model, the binary part models crossing from 0 to a ___ count.", "blanks":["1 - pi", "angler", "positive"], "bank":["1 - pi", "pi", "angler", "non-angler", "positive", "zero"], "ok":"Exactly right. Only the 1 - pi angler branch contributes to the overall mean, and Hurdle's binary gate predicts crossing from 0 to positive counts.", "no":"Check which fraction enters the Poisson branch (1 - pi, not pi), which group fishes, and what lies past a Hurdle gate."}
::hint Non-anglers always contribute 0, so weight the Poisson mean by the share who actually fish.
::hint A Hurdle gate separates 0 from counts of 1 or more.

=== step === quiz
## Check: Pick the Right Model From Evidence

A clinic analyzes missed appointments per patient over one year (`n = 300`). It observes `165` zeros, while plain Poisson expects `68`. A Hurdle Poisson scores AIC `910` and a Zero-Inflated Poisson scores AIC `908`. What should the analyst do?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. A 2-point AIC gap is tiny; deciding whether zeros can come from two processes or one clean gate determines which model matches the clinic's reality.", "no":"When ZIP and Hurdle fit almost equally well by AIC, let the domain mechanism decide rather than a 2-point gap."}
- Inspect how zeros happen in the clinic story and choose the model matching that mechanism
- Automatically pick ZIP because 908 beats 910 by 2 AIC points
- Return to plain Poisson because the gap between ZIP and Hurdle is small
- Delete all 165 zero rows and fit ordinary linear regression
::hint Remember Silver Pine Lake: ZIP beat Hurdle by only 2.2 AIC points even when the true process was ZIP.
::hint Ask whether one patient can belong to two distinct zero pathways or cross one single gate.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Lambert, D. (1992). Zero-Inflated Poisson Regression, with an Application to Defects in Manufacturing. *Technometrics*, 34(1), 1-14. [https://doi.org/10.2307/1269547](https://doi.org/10.2307/1269547)
- Mullahy, J. (1986). Specification and testing of some modified count data models. *Journal of Econometrics*, 33(3), 341-365. [https://doi.org/10.1016/0304-4076%2886%2990002-3](https://doi.org/10.1016/0304-4076%2886%2990002-3)
- Zeileis, A., Kleiber, C., & Jackman, S. (2008). Regression Models for Count Data in R. *Journal of Statistical Software*, 27(8), 1-25. [https://doi.org/10.18637/jss.v027.i08](https://doi.org/10.18637/jss.v027.i08)
- R Core Team. `optim`: General-purpose Optimization (`stats` package documentation). [https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optim.html](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optim.html)

=== step === complete
## Lesson Complete

You diagnosed excess zeros with `sum(dpois(0, fitted(fit)))` and saw why plain Poisson and Negative Binomial miss when a separate zero process is present. You also distinguished Zero-Inflated from Hurdle stories using the real-world mechanism rather than AIC alone.

You fitted both a Hurdle Poisson and a Zero-Inflated Poisson in pure base R using `glm()` and `optim()`, and learned to separate overall averages from active-group rates. Next in Lesson 8, you will check full GLM fit using simulated residuals.
