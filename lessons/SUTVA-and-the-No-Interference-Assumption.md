---
title: "Interference and Network Effects Lesson 1: SUTVA and the No Interference Assumption"
description: "Learn both parts of SUTVA, recognize everyday spillover traps, and quantify capacity interference bias in R by comparing naive A/B lifts to global rollouts."
post_type: "LESSON"
curriculum_id: "3.60.1"
webr: true
mathjax: true
lesson_access: "free"
course_id: "pds-interference"
course_title: "Interference and Network Effects"
course_lesson: "1"
course_total: "6"
course_landing: "Interference-and-Network-Effects-Course.html"
course_prev: ""
course_next: "Cluster-Randomisation.html"
target_minutes: "12"
catalog_blurb: "Spot spillover bias and quantify how shared pools distort A/B tests."
---

=== step === cover
## SUTVA and the No Interference Assumption

<img src="www/lesson-scenes/SUTVA-and-the-No-Interference-Assumption.webp" alt="One pickleball paddle inside a single emerald court slot beside a tan coupon tag pulling an amber gate shut in front of a second waiting paddle" class="lesson-scene-img">

Clearview Courts runs an app where 200 local players book Saturday morning indoor pickleball courts. Only 40 courts open each Saturday at 8:00 AM, and they fill up fast.

Last month, the team tested a \$5 early-bird coupon by randomly giving it to half the players (100 coupon, 100 no coupon). The A/B test looked like a runaway win: coupon players booked 33 courts (33%), while control players booked only 7 courts (7%), a +26 percentage point lift.

Yet when everyone got the \$5 coupon the next Saturday, bookings stayed stuck at 40 courts (20%), matching the pre-test baseline. How could a +26 percentage point A/B win create zero extra bookings at full rollout?

=== step === concept
## One Court, Two Players

Shrink the club down to just **1 open court** at 8:00 AM and **2 players**: Maya and Ben. Trace what happens in all three worlds.

| World | Maya | Ben | Total filled |
|---|---|---|---|
| Neither gets coupon (baseline) | No court (`0`) | Regular 8:00 AM player; books court 1 first (`1`) | 1 court |
| Only Maya gets \$5 coupon (50/50 test) | Rushes right at 8:00 AM with her coupon and grabs court 1 before Ben (`1`) | Blocked out (`0`) | 1 court |
| Both get \$5 coupon (full rollout) | Still beats Ben to the lone court (`1`) | Blocked out (`0`) | 1 court |

<img src="www/lesson-diagrams/SUTVA-and-the-No-Interference-Assumption/two-player-spillover.svg" alt="Side-by-side comparison showing Ben booking the lone court without coupons, then getting blocked out when Maya receives a 5 dollar coupon and takes that same court" class="lesson-diagram">

Look closely at Ben in the middle row. His own app never changed and he never received a coupon, yet his booking flipped from `1` to `0` purely because Maya got treated. Comparing Maya minus Ben gives `+100 percentage points (pp)`, even though total bookings stayed at 1 court.

=== step === quiz
## Quick Check: Why Ben Dropped

In the one-court example above, Ben never received a coupon, yet his booking dropped from `1` to `0` during the 50/50 test. Why?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Maya and Ben share a single court, so giving Maya a coupon changed the outcome for Ben too.", "no":"Ben got the exact same app experience with no coupon, and the club still had only one court to share."}
- Random assignment accidentally put fewer active players in the control group.
- Maya used her coupon to claim the only court, which left no spot for Ben.
- The booking app stopped logging control bookings after the coupon launched.
::hint Ask whether Ben could still book court 1 once Maya already held it.

=== step === concept
## SUTVA Part 1: No Interference

::prose-only introduces the core definition right after the two-player diagram

What Maya just did to Ben has a name: **interference**, also called spillover. It happens whenever one person's treatment changes another person's outcome.

Standard A/B tests quietly depend on the **Stable Unit Treatment Value Assumption (SUTVA)**. Its first requirement is **no interference between units**: each unit (such as one player) has an outcome that depends only on whether they were treated, not on who else received the treatment.

When interference breaks that rule, the control group stops showing what happens when nobody gets a coupon. Every court Maya takes out of the shared pool pushes the control group's booking rate down, making the gap between groups look bigger than any real gain.

=== step === concept
## SUTVA Part 2: One Version of Treatment

SUTVA has a second requirement that teams miss just as often. Suppose Clearview Courts logs `coupon = 1` for every treated player in the database, but iOS and Android actually delivered the offer differently.

| Device | Logged label | What the player actually got | Time sent |
|---|---|---|---|
| iOS | `coupon = 1` | Instant push alert with one-tap booking | 7:55 AM (before courts open) |
| Android | `coupon = 1` | Plain email buried in the inbox | 2:00 PM (after courts sell out) |

Both rows say `coupon = 1`, yet iOS players received a head start before the 8:00 AM rush while Android players saw the offer after every court was already gone.

This breaks the second part of SUTVA: **no hidden multiple versions of treatment** (sometimes called consistency). Every unit labeled `1` must receive the same well-defined treatment, or your test mixes two different offers under a single number.

=== step === quiz
## Spot the Two Parts of SUTVA

Fill in the blanks to summarize both requirements of SUTVA.

::fill-blank {"gate":true, "prompt":"SUTVA requires two conditions: treating one person cannot change the outcome of another person (no ___), and one treatment label cannot hide different ___.", "blanks":["interference","versions"], "bank":["interference","versions","randomization","baselines"], "ok":"Spot on! Both no interference across units and no hidden multiple versions must hold for a naive A/B estimate to be clean.", "no":"Part 1 covers cross-person spillover between Maya and Ben; Part 2 covers the iOS push alert versus the late Android email."}
::hint Check the bolded names from the last two slides.

=== step === concept
## Three Everyday Spillover Traps

Interference does not only happen on pickleball courts. Most marketplace and product tests hit one of three everyday spillover mechanisms, and they do not all bend your naive lift (the treated rate minus the control rate) in the same direction.

<img src="www/lesson-diagrams/SUTVA-and-the-No-Interference-Assumption/three-spillover-mechanisms.svg" alt="Three spillover mechanisms: scarce inventory makes naive lift too high, social spillover makes naive lift too low, and ranking or budget competition makes naive lift too high" class="lesson-diagram">

- **Shared scarce inventory (cannibalization):** Fixed pools of courts, hotel rooms, rides, or flash-sale tickets. Treated buyers claim spots that control buyers would have taken, so the naive lift looks **too high**.
- **Social spillover (peer effects):** A referral perk where Maya invites Ben (in control) to split a doubles court. Control bookings rise because of Maya's treatment, so the naive lift looks **too low**.
- **Shared budget or ranking competition:** A boosted listing grabs one of the top 3 search slots, or uses up a fixed daily ad/promo budget leaving less exposure for control listings, so the naive lift looks **too high**.

=== step === quiz
## Match the Mechanism and Bias Direction

Match each experiment to the spillover mechanism it triggers and the direction it bends the naive A/B lift.

::match {"gate":true, "prompt":"Pair each scenario with its mechanism and bias direction.", "pairs":[["Flash-sale concert seats where coupon holders buy out control shoppers","Scarce inventory (overstates lift)"],["Doubles referral perk where treated players bring control friends to book","Social spillover (understates lift)"],["Search boost placing treated listings in the only 3 top slots on page 1","Ranking competition (overstates lift)"]], "ok":"Nice work! Cannibalization and ranking competition squeeze control down (too high), while social invites lift control up (too low).", "no":"Ask whether each scenario hurts the control group (naive lift too high) or helps the control group (naive lift too low)."}
::hint Only one of these three mechanisms makes control users book more often.

=== step === concept
## Defining Spillover Bias

Now let us put an exact number on how badly a shared pool misleads you. Compare the two lifts for Clearview Courts' original 40-court Saturday (200 players), along with the gap between them:

| Quantity | Comparison | Clearview Courts (40 courts) |
|---|---|---|
| Naive lift | 50/50 test: treated rate minus control rate | `33% - 7% = +26 pp` |
| True global lift | All players treated minus no players treated | `20% - 20% = 0 pp` |
| Spillover bias | Naive lift minus true global lift | `26 - 0 = +26 pp` |

That gap is **spillover bias**: the naive A/B lift minus the true global lift (what a full rollout delivers compared with no treatment):

$$\text{spillover bias} = \text{naive lift} - \text{true global lift}$$

A positive spillover bias means the user-level test **overstated** the real rollout effect. A negative bias (for example, when social invites lift control) means the test **understated** it.

=== step === quiz
## Estimate the Bias on an Expanded Saturday

Suppose Clearview Courts opens a second hall so **80 courts** are available to the 200 players.

- Nobody gets a coupon: **60 players** book (30%).
- Everyone gets a coupon: all **80 courts** fill (40%).
- In a 50/50 test: treated players book **60%** and control players book **20%**.

Slide to the **spillover bias** (in percentage points) for this 80-court Saturday.

::slider-guess {"gate":true, "min":0, "max":50, "step":1, "start":15, "answer":30, "tol":2, "label":"Spillover bias (naive lift minus true global lift)", "unit":" pp", "ok":"Exact! Naive lift is 60 - 20 = 40 pp, true global lift is 40 - 30 = 10 pp, so spillover bias is 40 - 10 = 30 pp.", "no":"Subtract the true global lift (40 minus 30) from the naive A/B lift (60 minus 20)."}
::hint First compute treated minus control for the naive lift, then all-treated minus none-treated for the true global lift.

=== step === concept
## Simulating Player Demand in R

In that 80-court example, 20 courts started empty yet the naive lift (40 pp) was 4x the true lift (10 pp). Let us build the Clearview Courts booking rule in R, starting with the original 40-court Saturday so we can reproduce our opening 40-court test (33% vs 7%).

First, we create 200 players and give each a random eagerness score: `set.seed(42)` fixes the random draw so every run produces the same players, and `rnorm(n_players)` draws scores centered at `0` with a typical spread of `1`. Anyone scoring above `0.5` wants to book a court.

```r
# Generate 200 players and count how many want a court without a coupon
set.seed(42)
n_players <- 200
base_score <- rnorm(n_players)
sum(base_score > 0.5)
#> [1] 60
```

Here `sum()` counts `TRUE` values as `1` (and `FALSE` as `0`), showing that `60` of the 200 players want a court even before any coupon exists.

=== step === concept
## Ranking Players by Eagerness

Before capping 200 players at 40 courts, try R's `rank()` on just three player scores: `c(0.2, 1.5, 0.8)`. By default, `rank()` gives rank `1` to the **lowest** number, so `-scores` flips the order and gives rank `1` to the **highest** score.

Setting `ties.method = "first"` breaks any exact tie by giving the earlier player in the vector the smaller rank number (putting them ahead in line). Comparing the result with `<= 2` marks the top two players `TRUE`.

```r
# Rank three players from highest score to lowest, keeping the top 2
scores <- c(0.2, 1.5, 0.8)
rank(-scores, ties.method = "first")
#> [1] 3 1 2
rank(-scores, ties.method = "first") <= 2
#> [1] FALSE  TRUE  TRUE
```

Player 2 (score `1.5`) earns rank `1` and Player 3 (score `0.8`) earns rank `2`, so only those two fit inside a 2-court cap.

=== step === quiz
## Quick Check: Flipping Ranks and Breaking Ties

For `scores <- c(0.9, 1.4, 0.9)`, what does `rank(-scores, ties.method = "first")` return?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Player 2 (1.4) gets rank 1. Players 1 and 3 tie at 0.9, so ties.method = first gives the earlier one (Player 1) rank 2 and Player 3 rank 3.", "no":"First negate each score to get c(-0.9, -1.4, -0.9). Then assign rank 1 to the smallest negated value, breaking ties from left to right."}
- c(1, 3, 2)
- c(2, 1, 3)
- c(3, 1, 2)
::hint Remember that minus flips the order so the highest score gets rank 1, and first gives the earlier position the smaller rank number (putting them ahead in line) on a tie.

=== step === concept
## Adding the Shared Court Cap

Now apply that ranking rule to the 200 players with `cap = 40`. For each player, `&` checks that **both** conditions are `TRUE`: they want a court (`score > 0.5`) AND they rank in the top `cap`.

Wrapping the rule in `book_courts <- function(score, cap)` lets us reuse it for any coupon boost or pool size, while `as.integer(...)` turns each `TRUE`/`FALSE` result into `1` (booked) or `0` (not booked).

```r
# Apply the 40-court capacity cap to the same 200 players
set.seed(42)
n_players <- 200
base_score <- rnorm(n_players)

book_courts <- function(score, cap) {
  as.integer(score > 0.5 & rank(-score, ties.method = "first") <= cap)
}

sum(book_courts(base_score, cap = 40))
#> [1] 40
```

With 60 players above `0.5` and only `cap = 40` courts available, the highest-scoring 40 players book and the other 20 get shut out.

=== step === quiz
## Predict the Booking Count

The \$5 coupon adds `+1.0` to every player's eagerness score, pushing 143 out of 200 players above `0.5`. What will this R line print?

::predict {"correct":1, "gate":true, "code":"sum(book_courts(base_score + 1.0, cap = 40))", "ok":"Right! Even though 143 players now want a court, cap = 40 limits total bookings to 40.", "no":"Look at the second argument passed to book_courts(): only 40 courts exist."}
- 40
- 60
- 143
::hint Adding 1.0 boosts demand, but it does not build extra courts.

=== step === concept
## Assigning a Random 50/50 Split in R

Before comparing all three worlds, assign half the 200 players to receive the coupon. Inside `treat`, `rep(c(0, 1), each = n_players / 2)` creates 100 zeros followed by 100 ones, and `sample()` shuffles them into a random order.

```r
# Assign 100 players to coupon (1) and 100 to control (0)
set.seed(42)
n_players <- 200
base_score <- rnorm(n_players)
treat <- sample(rep(c(0, 1), each = n_players / 2))
c(treated = sum(treat == 1), control = sum(treat == 0))
#> treated control
#>     100     100
```

The output confirms a balanced 50/50 split: 100 coupon players and 100 control players. We still draw `base_score` first so the random number generator produces the exact same split in the next step and in the exercise ahead.

=== step === concept
## Comparing Naive Lift vs. True Global Lift

Now run all three worlds on that same Saturday (`cap = 40`): nobody gets the coupon (`b_none`), everyone gets it (`b_all`), and our 50/50 split (`b_test`). In `b_test`, `1.0 * treat` adds `+1.0` only when `treat == 1`, and `mean()` of `0`s and `1`s gives each group's booking rate.

Inside `mean()`, logical bracket subsetting pulls one group at a time: `b_test[treat == 1]` selects only coupon players' outcomes and `b_test[treat == 0]` selects control players' outcomes.

```r
# Compare a 50/50 test against none-treated and all-treated worlds (cap = 40)
set.seed(42)
n_players <- 200
base_score <- rnorm(n_players)
treat <- sample(rep(c(0, 1), each = n_players / 2))
book_courts <- function(score, cap) {
  as.integer(score > 0.5 & rank(-score, ties.method = "first") <= cap)
}

b_none <- book_courts(base_score, cap = 40)
b_all <- book_courts(base_score + 1.0, cap = 40)
b_test <- book_courts(base_score + 1.0 * treat, cap = 40)

naive_lift <- mean(b_test[treat == 1]) - mean(b_test[treat == 0])
true_lift <- mean(b_all) - mean(b_none)
c(treated = mean(b_test[treat == 1]), control = mean(b_test[treat == 0]),
  naive = naive_lift, true = true_lift, bias = naive_lift - true_lift)
#> treated control   naive    true    bias
#>    0.33    0.07    0.26    0.00    0.26
```

In this single simulated Saturday, 33 of 100 treated players book (`0.33`) and only 7 of 100 control players book (`0.07`), matching our cover mystery to the exact court: naive lift (`0.26`, or +26 pp), true global lift (`0.00`, or 0 pp), and spillover bias (`0.26`, or +26 pp).

=== step === tryit
## Try It: Measure Spillover Bias at 80 Courts

Clearview Courts opens a second hall so `cap <- 80` courts are available for the same 200 players. Fill in the three `____` blanks below:

- Set `naive_lift` to the difference between the treated and control booking rates inside `b_test` (use `mean()` and `treat == 1` vs `treat == 0`).
- Set `true_lift` to the difference between the all-treated (`b_all`) and none-treated (`b_none`) booking rates (use `mean()`).
- Set `spillover_bias` by subtracting `true_lift` from `naive_lift`.

```r
# Quantify spillover bias when 200 players compete for 80 courts
set.seed(42)
n_players <- 200
cap <- 80
base_score <- rnorm(n_players)
treat <- sample(rep(c(0, 1), each = n_players / 2))
book_courts <- function(score, cap) {
  as.integer(score > 0.5 & rank(-score, ties.method = "first") <= cap)
}

b_none <- book_courts(base_score, cap)
b_all <- book_courts(base_score + 1.0, cap)
b_test <- book_courts(base_score + 1.0 * treat, cap)

naive_lift <- ____
true_lift <- ____
spillover_bias <- ____
c(naive = naive_lift, true = true_lift, bias = spillover_bias)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(naive_lift|true_lift|spillover_bias)[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*?\\n(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spillover_bias[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(naive_lift|true_lift)\\b(?:[^#\\n]*;|[\\s\\S]*?\\n(?:[^#\\n]*;)?)[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*naive_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*)?[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:1L?|TRUE|T)[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:0L?|FALSE|F)[ \\t]*\\x5D[ \\t]*[)]|-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:0L?|FALSE|F)[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:1L?|TRUE|T)[ \\t]*\\x5D[ \\t]*[)])[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:1L?|TRUE|T)[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:0L?|FALSE|F)[ \\t]*\\x5D[ \\t]*[)]|-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:0L?|FALSE|F)[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_test[ \\t]*\\x5B[ \\t]*treat[ \\t]*==[ \\t]*(?:1L?|TRUE|T)[ \\t]*\\x5D[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*true_lift[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*)?[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*b_all[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_none[ \\t]*[)]|-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_none[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_all[ \\t]*[)])[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*b_all[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_none[ \\t]*[)]|-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_none[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*b_all[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spillover_bias[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*)?[(][ \\t]*(?:(?:naive_lift[ \\t]*-[ \\t]*true_lift|-true_lift[ \\t]*\\+[ \\t]*naive_lift))[ \\t]*[)]|(?:naive_lift[ \\t]*-[ \\t]*true_lift|-true_lift[ \\t]*\\+[ \\t]*naive_lift))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! At 80 courts, naive lift is 0.40, true global lift is 0.10, and spillover bias is 0.30 (30 percentage points).", "no":"Check the order of each subtraction: treated minus control for naive_lift, all minus none for true_lift, and naive minus true for spillover_bias."}
::hint Subset b_test with brackets using treat == 1 and treat == 0, and pass each slice to mean().
::hint Compute spillover_bias by referencing the naive_lift and true_lift variables you just created.
::solution
```r
# Quantify spillover bias when 200 players compete for 80 courts
set.seed(42)
n_players <- 200
cap <- 80
base_score <- rnorm(n_players)
treat <- sample(rep(c(0, 1), each = n_players / 2))
book_courts <- function(score, cap) {
  as.integer(score > 0.5 & rank(-score, ties.method = "first") <= cap)
}

b_none <- book_courts(base_score, cap)
b_all <- book_courts(base_score + 1.0, cap)
b_test <- book_courts(base_score + 1.0 * treat, cap)

naive_lift <- mean(b_test[treat == 1]) - mean(b_test[treat == 0])
true_lift <- mean(b_all) - mean(b_none)
spillover_bias <- naive_lift - true_lift
c(naive = naive_lift, true = true_lift, bias = spillover_bias)
#> naive  true  bias
#>   0.4   0.1   0.3
```

=== step === concept
## How Pool Size Moves Spillover Bias

Repeating that simulation across **500 Saturdays** for six pool sizes shows exactly when capacity interference strikes hardest. Switch to `line` below to spot the peak at 60 courts, or press **Run** to render the chart directly in R.

::widget chart-plotter {"x":"capacity", "y":"bias_pp", "geoms":["bar","line"], "data":[{"x":"40 courts","y":25.3},{"x":"60 courts","y":31.7},{"x":"80 courts","y":27.8},{"x":"100 courts","y":19.0},{"x":"120 courts","y":9.1},{"x":"200 courts","y":0.2}], "code":{"bar":"ggplot(df, aes(factor(capacity, levels = capacity), bias_pp)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Pool size\", y = \"Spillover bias (pp)\")", "line":"ggplot(df, aes(factor(capacity, levels = capacity), bias_pp, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Pool size\", y = \"Spillover bias (pp)\")"}}

Notice the shape: at 40 courts, the hard ceiling holds treated bookings down so bias averages `25.3 pp`. At 60 courts, treated players have room to grab more spots while control players still get squeezed out, so bias peaks at `31.7 pp` before falling to `0.2 pp` once 200 courts fit every player who wants to play.

Averaging 500 random Saturdays smooths out single-day luck. Across those runs, 40 courts averages 25.3 pp (compared to 26 pp on our single draw), and 80 courts averages 27.8 pp (compared to 30 pp).

At 200 courts, everyone who wants a court fits, so the true expected bias is 0.0 pp. The tiny 0.2 pp reading is just 500-run random draw noise from slight differences in player eagerness (`base_score`) between the 100 treated and 100 control players.

=== step === concept
## Checking SUTVA Before You Trust a Lift

Before acting on any user-level A/B result, run four quick sanity checks against your experiment design and totals.

| Question | Red flag | What it signals |
|---|---|---|
| Can one user's booking take a spot from another? | Waitlists, sell-outs, or limited slots | Scarce inventory interference |
| Do treated users invite or influence control users? | Referral links, shares, or team rooms | Social spillover |
| Did every row marked `1` get the same offer and timing? | Different channels, delays, or terms | Hidden multiple versions |
| Did total bookings rise alongside treated bookings? | Treated jumped, overall total stayed flat | Redistribution, not real growth |

When users cannot be kept isolated, splitting individuals at random breaks down. Teams instead turn to cluster randomization to randomize interacting groups as whole units.

=== step === quiz
## Check Your Intuition: Valid or Biased?

Which two experiments are **most likely to violate SUTVA** in a user-level A/B test?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! A fixed 50-ticket pool creates scarce inventory interference, and mixing an instant popup with a delayed email under one label hides multiple versions of treatment.", "no":"Look for one shared scarce resource and one label that silently hides two different versions of the offer."}
- A coupon for a flash sale with only 50 concert tickets remaining.
- Testing a brighter checkout button when digital stock is unlimited.
- A promo logged as discount = 1 where mobile users see an instant popup and desktop users get an email next week.
- Testing a larger font size inside a private settings screen that users never share.
::hint One right answer involves a fixed pool of seats; the other involves two delivery channels wearing the same label.

=== step === quiz
## Order the Spillover Audit

Put the four steps of measuring capacity spillover bias in R into the right sequence.

::reorder {"gate":true, "prompt":"Drag or order the steps from setup to final spillover bias.", "ok":"Exact! Setup comes first, then the three simulated worlds, then both lifts, and finally their difference.", "no":"Follow the dependency chain in R: set up the players and rule, simulate all three worlds, compute naive_lift and true_lift, then subtract last."}
- Set up the 200 players, random 50/50 treat split, and fixed-capacity booking rule.
- Simulate all three worlds (b_none, b_all, and b_test) under the same court cap.
- Compute naive_lift from b_test and true_lift from mean(b_all) minus mean(b_none).
- Subtract true_lift from naive_lift to measure spillover_bias.
::hint You cannot compute naive_lift or true_lift until b_test, b_all, and b_none exist, and you cannot subtract until both lifts are ready.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Rubin, D. B. (1980). Randomization analysis of experimental data: The Fisher randomization test comment. *Journal of the American Statistical Association*, 75(371), 591-593. [JSTOR record](https://www.jstor.org/stable/2287649)
- Imbens, G. W., & Rubin, D. B. (2015). *Causal Inference for Statistics, Social, and Biomedical Sciences: An Introduction* (Chapter 1: Causality: The Basic Framework, SUTVA). Cambridge University Press. [DOI link](https://doi.org/10.1017/CBO9781139025751)
- Blake, T., & Coey, D. (2014). Why marketplace experimentation is harder than it seems: The role of test-control interference. *Proceedings of the 15th ACM Conference on Economics and Computation*. [DOI link](https://doi.org/10.1145/2600057.2602837)
- Holtz, D., Lobel, R., Liskovich, I., & Aral, S. (2020). Reducing interference bias in online marketplace pricing experiments. [arXiv:2004.12489](https://arxiv.org/abs/2004.12489)
- Kohavi, R., Tang, D., & Xu, Y. (2020). *Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing* (Chapter 22: Leakage and Interference between Variants). Cambridge University Press. [Official book site](https://experimentguide.com/)

=== step === complete
You can now explain both parts of SUTVA: no interference across units and no hidden multiple versions of treatment. You can also spot whether scarce inventory, social spillover, or ranking competition pushes a naive A/B lift too high or too low.

In R, you simulated a shared capacity pool to compare a naive user-level lift against the true global rollout effect and measure the exact spillover bias.
