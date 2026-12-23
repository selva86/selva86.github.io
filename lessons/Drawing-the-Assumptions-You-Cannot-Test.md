---
title: "Causal Inference from Data Lesson 2: Causal Diagrams (DAGs) and Confounding"
description: "Draw causal diagrams (DAGs) to separate confounders, mediators, and colliders, block backdoor paths, and choose the right adjustment set in base R."
catalog_blurb: "Read causal diagrams and choose variables to adjust for."
keywords: "causal diagram, DAG, confounding, mediator, collider, backdoor path, adjustment set, causal inference R"
post_type: "LESSON"
curriculum_id: "4.130.2"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "2"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "What-a-Causal-Effect-Actually-Is"
course_next: "Propensity-Scores-and-Inverse-Probability-Weights"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Causal Diagrams (DAGs) and Confounding

<img src="www/lesson-scenes/Drawing-the-Assumptions-You-Cannot-Test.svg" alt="Flat vector illustration of a veterinary clinic clipboard showing a three-node causal diagram beside a stethoscope and medicine vial" class="lesson-scene-img">

You run analytics for a regional network of 14 veterinary clinics deciding whether to fund free annual preventive wellness visits for dogs. The executive team expects one clear number: how much does an annual wellness visit change a dog's emergency vet bills over the next 12 months?

You pull a year of records comparing dogs that booked an annual wellness visit against dogs that skipped it. Preventive checkups should prevent emergencies and lower bills, yet the raw average points the opposite way: visited dogs averaged **$1,103** in emergency bills, while skipped dogs averaged **$1,029** (about **+$74** higher for visited dogs).

Before concluding that wellness visits cause extra emergencies, you need a map of the story behind the spreadsheet. How do you draw your causal assumptions, decide which columns belong in `lm()`, and spot the columns that silently make your estimate worse?

=== step === concept
## Start With a Tiny 100-Dog Clinic Table

Before drawing anything fancy, look at a separate, simplified table of 100 dogs. Half are healthy young dogs, and half are older, frailer dogs with chronic health risks.

| Group | Wellness visit (`wellness = 1`) | No visit (`wellness = 0`) | Within-group difference |
|---|---|---|---|
| Healthy (`frailty = 0`) | 10 dogs, avg $200 | 40 dogs, avg $380 | -$180 |
| Frail (`frailty = 1`) | 40 dogs, avg $700 | 10 dogs, avg $880 | -$180 |

Inside both groups, a wellness visit lowers emergency bills by **$180**. Yet frail dogs are far more likely to book preventive visits, so the wellness group holds mostly frail dogs: `(10 * 200 + 40 * 700) / 50 = $600`, versus `(40 * 380 + 10 * 880) / 50 = $480` without a visit.

```r
# Compare raw and frailty-adjusted slopes on the 100-dog clinic table
clinic_tiny <- data.frame(
  frailty  = c(rep(0, 50), rep(1, 50)),
  wellness = c(rep(1, 10), rep(0, 40), rep(1, 40), rep(0, 10)),
  bill     = c(rep(200, 10), rep(380, 40), rep(700, 40), rep(880, 10))
)

# unname() strips the "wellness" label so raw_diff and adj_diff print cleanly
round(c(
  raw_diff = unname(coef(lm(bill ~ wellness, data = clinic_tiny))["wellness"]),
  adj_diff = unname(coef(lm(bill ~ wellness + frailty, data = clinic_tiny))["wellness"])
), 1)
#> raw_diff adj_diff 
#>      120     -180
```

Adding `frailty` flips the slope from **+$120** to the true **-$180**. The real question is whether you should *always* throw extra columns into `lm()` like that. You should not, and a small diagram explains why.

=== step === concept
## Turning Your Story Into Arrows: What a DAG Is

A **causal diagram**, or **DAG** (**Directed Acyclic Graph**), turns your assumptions about how the clinic data arose into boxes and arrows:

- **Directed:** each arrow points from a cause to an effect, like `frailty -> wellness`, `frailty -> bill`, and `wellness -> bill`.
- **Acyclic:** arrows never loop back in a circle, because a future emergency bill cannot reach back in time to cause last year's `frailty`.
- **Graph:** nodes are variables (`frailty`, `wellness`, and `bill`, or unmeasured traits) and arrows show the causal links you assume exist.

Start with just those three nodes. Every large DAG is built from three simple shapes, and we will meet each shape through one clinic variable at a time.

=== step === concept
## Motif 1: The Fork (Confounder)

Unlike the 0/1 flag in the 100-dog table, in the clinic network `frailty` is a baseline health-risk score (0 is an average dog, higher values mean older, frailer dogs, and negative values are younger, healthier dogs). Frailer dogs are both more likely to book a wellness visit and more likely to face expensive emergencies.

That creates the fork `wellness <- frailty -> bill`, leaving two routes connecting `wellness` to `bill`:

| Route between `wellness` and `bill` | Meaning | Effect on raw comparison |
|---|---|---|
| `wellness -> bill` | Causal path | The true visit effect we want |
| `wellness <- frailty -> bill` | **Backdoor path** | Leaks `frailty` costs into the raw average |

A route from treatment (`wellness`) to outcome (`bill`) that starts with an arrow pointing *into* treatment is a **backdoor path**. A variable at the top of a fork is a **confounder**. Adjusting for `frailty` in `lm()` blocks the backdoor path by comparing dogs with the same baseline frailty.

=== step === quiz
## Quick Check: Why Frailty Biases the Raw Comparison

In the fork `wellness <- frailty -> bill`, why does a raw comparison of visited dogs against skipped dogs miss the true effect of `wellness`?

::quiz {"correct":2, "gate":true, "ok":"Because frailty points into both wellness and bill, it opens a backdoor path that mixes baseline health risk into the raw comparison. Adjusting for frailty blocks that path.", "no":"Trace the arrows from frailty: it affects both who books a visit and who faces an expensive emergency, so raw averages compare dogs with different baseline risks."}
- Because `bill` reaches back in time to cause `frailty`, creating a loop.
- Because `frailty` creates a backdoor path between `wellness` and `bill` by pointing into both, mixing baseline risk into the comparison.
- Because adjusting for `frailty` deletes the direct arrow from `wellness` to `bill`.
- Because `wellness` causes `frailty`, so the raw average hides half the visit effect.
::hint Look for the route from `wellness` to `bill` that begins with an arrow pointing into `wellness`.

=== step === concept
## Setting Up the 5,000-Dog Clinic Data

Next, we simulate one 5,000-dog dataset reused across all three motifs, including `early_care` (problems caught at the visit or during unrelated clinic visits).

Two base R helpers turn risks into yes/no outcomes: `plogis()` converts a risk score into a 0-to-1 probability, and `rbinom(n, 1, ...)` makes one 0/1 coin flip per dog.

| Piece of the simulation | What it represents in the clinic |
|---|---|
| `frailty` (mean `0`, SD `1`) | Baseline health-risk score for each dog |
| `1.4 * frailty` inside `plogis()` | Tilts sicker dogs to book a wellness visit (`frailty = 0` gives 50%, higher scores tilt higher) |
| `early_care` (`0.8` vs. `0.2`) | Early care flag: 80% of visited dogs vs. 20% of skipped dogs (via unrelated visits) |
| `$1,200` baseline bill | Starting annual emergency bill before risk, visits, or noise |
| `+$250` per frailty SD | Extra emergency cost for frailer dogs |
| `-$60` for `wellness` | Direct annual saving from the visit itself |
| `-$200` for `early_care` | Saving when early preventive care catches a problem early |
| `130` SD random noise | Unpredictable year-to-year billing swings around each dog's average |

Putting the visit's `-$60` saving together with its `0.8 - 0.2 = 0.60` jump in early care (`0.60 * (-$200) = -$120`) gives a true total saving of `-$180`.

Because `early_care` is part of how a wellness visit lowers bills, it stays out of `lm()` on the next slide so we recover the full `-$180` saving (Motif 2 tests what happens if you add it by mistake).

=== step === concept
## Watching the Fork Distort lm()

Run the 5,000-dog clinic simulation below. Here `tapply(bill, wellness, mean)` computes the average emergency bill separately for skipped (`0`) and visited (`1`) dogs before comparing the naive and `frailty`-adjusted slopes.

```r
# Simulate 5,000 clinic dogs (true total effect of wellness = -$180)
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
# early_care is created here and unpacked in Motif 2 (after the quick check)
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)

round(tapply(bill, wellness, mean), 1)
#>      0      1 
#> 1029.3 1103.1
round(c(
  naive    = unname(coef(lm(bill ~ wellness))["wellness"]),
  adjusted = unname(coef(lm(bill ~ wellness + frailty))["wellness"])
), 1)
#>    naive adjusted 
#>     73.7   -178.6
```

The `tapply()` printout matches the raw clinic averages from the start: skipped dogs average **$1,029.3** versus **$1,103.1** for visited dogs.

That gives a naive slope of **+$73.7** (the wrong sign), while adjusting for `frailty` blocks the backdoor path and lands at **-$178.6**, right beside the true **-$180** total saving (whose `-$60` and `-$120` pieces we unpack in Motif 2 right after a quick check).

=== step === quiz
## Quick Check: Why the Naive Slope Flipped Sign

In our 5,000-dog clinic simulation, why did naive `lm(bill ~ wellness)` print **+$73.7** when the visit actually saves **$180**?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Higher frailty pushed dogs toward both booking a wellness visit and ringing up higher emergency bills, pulling the raw average above zero.", "no":"Look at the two lines driven by frailty in the simulation: it raises both the chance of booking wellness and the expected emergency bill."}
- Random billing noise added roughly +$250 to every visited dog.
- Because `plogis()` turned negative frailty scores into bills above $1,200.
- Sicker dogs (higher frailty) booked visits more often and had higher bills.
- Leaving `early_care` out of `lm()` turned the `-$60` visit saving into `+$73.7`.
::hint Check which variable appears in both the `wellness` formula and the `bill` formula with a positive sign.

=== step === concept
## Motif 2: The Chain (Mediator)

Unlike a confounder that sits *before* both treatment and outcome, a second kind of variable sits *between* them. During a wellness visit, the vet often catches early dental or parasite problems and treats them before they turn into emergencies.

That variable, `early_care`, sits on the chain `wellness -> early_care -> bill` and is called a **mediator**. In our clinic data, **80%** of visited dogs receive early care versus **20%** of skipped dogs (some skipped dogs still catch early care during unrelated clinic visits), creating a `+0.60` jump.

| Pathway from `wellness` to `bill` | How it works | Dollar contribution |
|---|---|---|
| Direct (`wellness -> bill`) | Visit effect unrelated to `early_care` | `-$60` |
| Indirect (`wellness -> early_care -> bill`) | `+0.60` extra early care times `-$200` | `-$120` |

Adding both paths gives the **total causal effect**: `-$60 + 0.60 * (-$200) = -$180`, matching the `-$180` benchmark from the previous simulation.

=== step === concept
## Seeing Mediator Bias in R

First check the simulated share of early care inside each visit group, then compare adding `early_care` to `lm()` against leaving it out. In `prop.table(table(wellness, early_care), 1)`, the `, 1` asks for row proportions so each row sums to `1`.

```r
# Compare adjusting for frailty only vs. adding the mediator early_care
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)

round(prop.table(table(wellness, early_care), 1), 3)
#>         early_care
#> wellness     0     1
#>        0 0.803 0.197
#>        1 0.195 0.805
round(c(
  total_effect  = unname(coef(lm(bill ~ wellness + frailty))["wellness"]),
  with_mediator = unname(coef(lm(bill ~ wellness + frailty + early_care))["wellness"])
), 1)
#>  total_effect with_mediator 
#>        -178.6         -58.6
```

In the row proportions, **80.5%** (`0.805`) of visited dogs receive `early_care` versus **19.7%** (`0.197`) of skipped dogs. Adding `early_care` to `lm()` changes the question, because `lm()` holds `early_care` constant and compares only dogs with the same early-care status.

That cuts the estimate from **-$178.6** down to **-$58.6**, erasing the `-$120` indirect benefit, so leave mediators out when estimating a **total causal effect**.

=== step === quiz
## Predict the Mediator Trap

Suppose a different clinic dataset has a `-$50` direct saving from `wellness` and a `-$90` indirect saving through `early_care`, for a total effect of `-$140`. What will the line below return?

::predict {"correct":2, "gate":true, "code":"coef(lm(bill ~ wellness + frailty + early_care))[\"wellness\"]", "ok":"Adding early_care blocks the -$90 indirect pathway, so lm() isolates only the -$50 direct effect.", "no":"Remember what early_care sits between: adjusting for or filtering to (often called conditioning on) a mediator removes the part of the effect that travels through it, leaving only the direct arrow."}
- Around -$140, because adding more columns always sharpens a causal estimate.
- Around -$50, because holding early_care constant strips out the -$90 indirect saving.
- Around +$60, because adding early_care reopens the frailty backdoor path.
- Around -$230, because early_care double-counts the benefit of the visit.
::hint Subtract the indirect path (wellness to early_care to bill) from the total effect (-$140).

=== step === quiz
## Quick Check: Estimate a Total Effect

Suppose a second clinic program has a **-$40** direct effect on emergency bills. It also raises early-care screenings from **10%** to **60%** (a `+0.50` jump), and each screening lowers emergency bills by **$180**. What is the program's **total causal effect** (before adjusting for the mediator)?

::slider-guess {"gate":true, "min":-250, "max":50, "step":5, "start":-40, "answer":-130, "tol":10, "label":"Total causal effect ($):", "unit":"", "ok":"Spot on: direct (-$40) plus indirect (0.50 times -$180 = -$90) equals -$130. Adjusting for the mediator would leave only -$40.", "no":"Add the direct effect (-$40) to the indirect effect through screenings (0.50 multiplied by -$180)."}
::hint First multiply the screening jump (+0.50) by its saving (-$180), then add the direct effect (-$40).

=== step === concept
## Motif 3: The Collider (Inverted Fork)

A third kind of variable sits neither before both nor between them: it is *caused by both* treatment and outcome. Suppose the clinic network flags a dog for a follow-up call (`followup = 1`) if *either* the dog had a wellness visit *or* its emergency bill topped **$1,250**.

Both `wellness` and `bill` point *into* `followup`: `wellness -> followup <- bill`. When two arrowheads meet at one variable, that variable is a **collider**. Unlike a fork, a collider path starts **naturally blocked**: leaving `followup` out lets zero bias leak through.

| Group | Unflagged (`followup = 0`) | Flagged (`followup = 1`) |
|---|---|---|
| Skipped (`wellness = 0`) | Emergency bill `$1,250` or less | Emergency bill over `$1,250` |
| Visited (`wellness = 1`) | None (every visited dog is flagged) | All visited dogs |

Filtering to `followup == 1` opens that blocked path, because any skipped dog inside the flagged group *must* have had a bill over `$1,250`, making skipping visits look far worse.

Adding `followup` to `lm()` mimics filtering because `lm()` can only estimate the wellness gap inside groups that contain both visited and skipped dogs, and here only `followup == 1` does.

=== step === concept
## Seeing Collider Bias in R

Now add `followup` to the 5,000-dog clinic simulation and compare adding it to `lm()` against filtering to flagged dogs. Here `as.integer()` turns the `TRUE`/`FALSE` flag rule into `1`/`0`.

```r
# Inspect the collider followup (1 if wellness == 1 or bill > 1250)
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)
vet        <- data.frame(frailty, wellness, early_care, bill, followup)

table(wellness, followup)
#>         followup
#> wellness    0    1
#>        0 2017  506
#>        1    0 2477
round(tapply(bill[followup == 1], wellness[followup == 1], mean), 1)
#>      0      1 
#> 1391.1 1103.1
round(c(
  right_set     = unname(coef(lm(bill ~ wellness + frailty))["wellness"]),
  with_collider = unname(coef(lm(bill ~ wellness + frailty + followup))["wellness"]),
  flagged_only  = unname(coef(lm(bill ~ wellness + frailty, data = vet[vet$followup == 1, ]))["wellness"])
), 1)
#>     right_set with_collider  flagged_only 
#>        -178.6        -294.7        -295.1
```

Zero visited dogs sit in `followup == 0`, while **506** skipped dogs sit in `followup == 1` because their bills topped `$1,250`. Inside that flagged group, skipped dogs average **$1,391.1** versus **$1,103.1** for visited dogs: that raw gap (`1103.1 - 1391.1 = -$288.0`) ignores `frailty`, which is why it sits slightly off from the frailty-adjusted estimates below.

Adding `followup` invents over **$110** of fake extra savings (**-294.7** instead of **-178.6**), and filtering to flagged dogs gives nearly the same bias (**-295.1**).

=== step === concept
## The Three Building Blocks Side by Side

Now that you have seen all three clinic variables in R, place the three core DAG shapes side by side. Every arrow pattern gives a different instruction for `lm()`.

<img src="www/lesson-diagrams/Drawing-the-Assumptions-You-Cannot-Test/three-motifs.svg" alt="Three side-by-side causal diagram cards showing a fork with frailty pointing to wellness and bill, a chain from wellness through early_care to bill, and a collider with both wellness and bill pointing into followup" class="lesson-diagram">

Read each card from the third variable's point of view: `frailty` causes both (a **fork** to adjust for), `early_care` sits between `wellness` and `bill` (a **chain** to leave open for total effects), and `followup` is caused by both (a **collider** to leave alone).

=== step === quiz
## Quick Check: Match Each Shape to Its Role

Match each veterinary clinic variable to the DAG shape it creates.

::match {"gate":true, "prompt":"Pair each clinic variable with the DAG shape it creates.", "pairs":[["frailty drives both wellness and bill","Fork (confounder)"],["early_care follows wellness and lowers bill","Chain (mediator)"],["followup is triggered by wellness or high bill","Collider"]], "ok":"Every arrow direction matches: frailty sends two arrows out (fork), early_care sits between wellness and bill (chain), and followup receives two arrows in (collider).", "no":"Trace the arrowheads: two arrows leaving means fork, one in and one out means chain, and two arrows pointing in means collider."}
::hint Ask whether the third variable happens before both `wellness` and `bill`, between them, or after both.

=== step === quiz
## Fill in the Blocking Rules

Complete the rule connecting forks, backdoor paths, and colliders.

::fill-blank {"gate":true, "prompt":"A fork creates an open ___ path, so you adjust for the confounder. Two arrows pointing into one variable form a ___, which starts blocked and opens only if you adjust for it.", "blanks":["backdoor","collider"], "bank":["backdoor","collider","mediator","direct"], "ok":"Exactly right: block open backdoor paths by adjusting for confounders, and leave colliders alone so they stay blocked.", "no":"Look at the arrow directions: the fork creates a path starting with an arrow into treatment, while two colliding arrowheads mark a variable that starts shut."}
::hint The first blank names a non-causal path entering treatment; the second names the shape where two arrowheads meet.

=== step === concept
## Putting All Five Variables Together

Real datasets combine all three motifs at once. Put the entire veterinary clinic network onto one diagram so you can read every route between `wellness` and `bill` before writing `lm()`.

<img src="www/lesson-diagrams/Drawing-the-Assumptions-You-Cannot-Test/backdoor-paths.svg" alt="Complete five-variable veterinary clinic causal diagram showing frailty boxed as the adjusted confounder, wellness connected to bill directly and through early_care, and followup dashed at the bottom as an unadjusted collider" class="lesson-diagram">

| Route between `wellness` and `bill` | Shape | Starts | Action |
|---|---|---|---|
| `wellness <- frailty -> bill` | Fork (backdoor) | Open | Adjust for `frailty` |
| `wellness -> bill` and `wellness -> early_care -> bill` | Direct + chain | Open | Leave open (total effect) |
| `wellness -> followup <- bill` | Collider | Blocked | Do not adjust or filter |

Next, compare all five model specifications side by side to see why throwing every column into `lm()` creates a deceptive trap.

=== step === concept
## The Kitchen-Sink Trap: All Five Models

Measure each model's **absolute bias** (`abs_bias`) as its distance in dollars from the true **-$180** total effect, and `pct_bias` as its share of the naive model's bias (`0%` means zero bias).

```r
# Compare all five clinic models against the true -$180 total effect
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)

ests <- c(
  naive     = unname(coef(lm(bill ~ wellness))["wellness"]),
  frailty   = unname(coef(lm(bill ~ wellness + frailty))["wellness"]),
  mediator  = unname(coef(lm(bill ~ wellness + frailty + early_care))["wellness"]),
  collider  = unname(coef(lm(bill ~ wellness + frailty + followup))["wellness"]),
  all_three = unname(coef(lm(bill ~ wellness + frailty + early_care + followup))["wellness"])
)
abs_bias <- abs(ests - (-180))
data.frame(estimate = round(ests, 1), abs_bias = round(abs_bias, 1), pct_bias = round(100 * abs_bias / abs_bias["naive"], 1))
#>           estimate abs_bias pct_bias
#> naive         73.7    253.7    100.0
#> frailty     -178.6      1.4      0.5
#> mediator     -58.6    121.4     47.9
#> collider    -294.7    114.7     45.2
#> all_three   -156.8     23.2      9.1
```

- **Right set** (`frailty` only): lands at **-$178.6** (**$1.4** off truth, **0.5%** of naive bias).
- **One bad extra** (`+mediator` or `+collider`): adding `early_care` drops the estimate to **-$58.6** (**$121.4** off), while adding `followup` pushes it to **-$294.7** (**$114.7** off).
- **Kitchen sink** (`all_three`): lands at **-$156.8** (**$23.2** off, **9.1%** of naive bias) only because the mediator and collider biases push in opposite directions and partly cancel.

=== step === widget
## Try It Live: Compare Bias Across All Five Models

Compare each model's remaining bias as a percentage of the naive model's **$253.7** bias (`pct_bias` from the previous slide, where lower is better and `0%` means zero bias). Toggle between `bar` and `line`, then click **Run this chart** to draw the real ggplot2 plot and see how cleanly `frailty` alone collapses the error.

::widget chart-plotter {"data":[{"x":"Naive","y":100},{"x":"Frailty","y":0.5},{"x":"+Mediator","y":47.9},{"x":"+Collider","y":45.2},{"x":"+All three","y":9.1}],"geoms":["bar","line"],"x":"model","y":"pct_bias","code":{"bar":"ggplot(df, aes(factor(model, levels = model), pct_bias)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Model specification\", y = \"Share of naive bias (%)\")","line":"ggplot(df, aes(factor(model, levels = model), pct_bias, group = 1)) +\n  geom_line(linewidth = 1, color = \"#1f7a55\") +\n  geom_point(size = 3, color = \"#1f7a55\") +\n  labs(x = \"Model specification\", y = \"Share of naive bias (%)\")"}}

=== step === quiz
## Which Variables Should Stay Out of the Model?

Your model needs an **adjustment set** (the columns you include alongside `wellness` in `lm()`) for the **total effect** of `wellness` on `bill`. Select the two variables that would **bias** your estimate if you add them to `lm()`.

::multi-select {"correct":[1,2], "gate":true, "ok":"Adding early_care blocks part of the causal effect (mediator bias), and adding followup opens a fake link between treatment and outcome (collider bias). frailty belongs in the model, and a random raffle ID connects to nothing.", "no":"Check the full diagram: keep confounders in, leave mediators and colliders out, and ignore unrelated IDs."}
- early_care (early dental or parasite issue caught during the visit)
- followup (care-plan flag triggered by either the visit or a bill over $1,250)
- frailty (baseline health-risk score recorded before the visit)
- raffle_id (random clinic drawing number unrelated to visits or bills)
::hint Two of these four variables introduce bias: one sits on a causal chain, and one is a collider.

=== step === tryit
## Hands-On: Recover the True Wellness Effect

The starter script builds the 5,000-dog clinic dataset (true total effect: **-$180**). Replace the two `____` blanks so `right_model` fits `lm()` with only the valid adjustment set and `right_est` pulls out the `"wellness"` coefficient.

```r
# Build the 5,000-dog clinic dataset
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)

# Compare the naive slope with your adjusted model
naive_est   <- coef(lm(bill ~ wellness))["wellness"]
right_model <- lm(____)
right_est   <- coef(right_model)["____"]
round(c(naive = unname(naive_est), adjusted = unname(right_est)), 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*right_model[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*right_est[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*right_model[ \\t]*[)][ \\t]*(?:\\x5B\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D\\x5D|\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D)[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*right_model[ \\t]*[)][ \\t]*(?:\\x5B\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D\\x5D|\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D))|[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*right_model[ \\t]*[)][ \\t]*(?:\\x5B\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D\\x5D|\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D)[ \\t]*[)]|(?:stats::)?(?:coef|coefficients)[ \\t]*[(][ \\t]*right_model[ \\t]*[)][ \\t]*(?:\\x5B\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D\\x5D|\\x5B[ \\t]*[\"']wellness[\"'][ \\t]*\\x5D)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*right_model[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*right_model[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*right_est[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*right_est[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*right_est[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bright_model\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*right_model[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Adjusting only for frailty recovers -178.6, right on top of the true -$180 total effect.", "no":"Include only wellness and frailty on the right side of bill ~, leave out early_care and followup, and extract the \"wellness\" coefficient."}
::hint Use bill ~ wellness + frailty inside lm(), and index coef(right_model) with "wellness".
::solution
```r
# Build the 5,000-dog clinic dataset
set.seed(42)
n <- 5000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)

# Compare the naive slope with your adjusted model
naive_est   <- coef(lm(bill ~ wellness))["wellness"]
right_model <- lm(bill ~ wellness + frailty)
right_est   <- coef(right_model)["wellness"]
round(c(naive = unname(naive_est), adjusted = unname(right_est)), 1)
#>    naive adjusted 
#>     73.7   -178.6
```

=== step === concept
## Why Data Alone Cannot Pick the Graph

Here is the humbling punchline behind causal diagrams: **correlations and regression tables cannot always tell you which arrows drew the data.**

Step back from the clinic variables to three abstract standardized variables (`mean 0, SD 1`): treatment `x`, third variable `z`, and outcome `y`. Three different causal graphs over `x`, `z`, and `y` produce the exact same pairwise correlations (`cor(x, z) = 0.60`, `cor(z, y) = 0.60`, and `cor(x, y) = 0.36`), even though their true causal stories disagree:

| Graph | Arrow structure | True effect of `x` on `y` |
|---|---|---|
| Fork | `x <- z -> y` | `0.00` |
| Chain | `x -> z -> y` | `0.36` (`0.60 * 0.60 = 0.36`) |
| Collider (with `x -> y`) | `x -> y`, `x -> z <- y` | `0.36` |

Without an `x -> y` arrow, a pure collider shows zero raw correlation between `x` and `y`. Once an `x -> y` link exists, even a collider blends right in with a fork and a chain.

=== step === concept
## Same Numbers, Opposite Stories: Fork vs. Chain

Simulate the fork and chain below with 50,000 rows. Adding noise with SD `0.8` (`sqrt(1 - 0.6^2)`) keeps each variable's variance equal to `1`. Columns `b_yx` and `b_yxz` report the `x` slope from `lm(y ~ x)` and `lm(y ~ x + z)`.

```r
# Simulate a fork and a chain on unit-variance variables
set.seed(7)
m <- 50000

z_f <- rnorm(m)
x_f <- 0.6 * z_f + rnorm(m, 0, 0.8)
y_f <- 0.6 * z_f + rnorm(m, 0, 0.8)

x_c <- rnorm(m)
z_c <- 0.6 * x_c + rnorm(m, 0, 0.8)
y_c <- 0.6 * z_c + rnorm(m, 0, 0.8)

# Compute pairwise correlations plus x slopes before and after adjusting for z
stats_row <- function(x, z, y) {
  c(cor_xz = round(cor(x, z), 2), cor_zy = round(cor(z, y), 2), cor_xy = round(cor(x, y), 2),
    b_yx = round(unname(coef(lm(y ~ x))["x"]), 2), b_yxz = round(unname(coef(lm(y ~ x + z))["x"]), 2))
}
rbind(Fork = stats_row(x_f, z_f, y_f), Chain = stats_row(x_c, z_c, y_c))
#>       cor_xz cor_zy cor_xy b_yx b_yxz
#> Fork     0.6    0.6   0.36 0.36 -0.01
#> Chain    0.6    0.6   0.37 0.37  0.01
```

Both rows match up to tiny sampling noise: `cor_xz` and `cor_zy` round to `0.6` (`0.60`), while `cor_xy` and `b_yx` are `0.36` for the fork and `0.37` for the chain. The adjusted slope `b_yxz` lands near zero either way (`-0.01` and `0.01`).

Yet `b_yxz` (`-0.01`) recovers the true **0.00** effect for the fork, while `b_yx` (`0.37`) recovers the true **0.36** effect for the chain.

=== step === quiz
## Quick Check: Fork vs. Chain Slopes

In the Fork and Chain simulation above, both rows showed `b_yx` near `0.36` and `b_yxz` near `0.00`. Which column recovered the **true** effect of `x` on `y` for the **Chain** (`x -> z -> y`)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"In the chain x to z to y, the entire effect passes through z, so the unadjusted slope b_yx (0.37) recovers the true 0.36 effect while adjusting for z erases it.", "no":"Trace the arrows in the chain: z sits between x and y, so holding z constant blocks the causal effect rather than removing a backdoor path."}
- `b_yxz` (`0.01`), because `z` blocks a backdoor path in the chain.
- `b_yx` (`0.37`), because adjusting for the mediator `z` erases the effect.
- `cor_xz` (`0.60`), because the first arrow sets the full causal effect.
- Neither column, because a chain always needs a third variable in `lm()`.
::hint Ask whether `z` sits before both `x` and `y` or between them in the chain `x -> z -> y`.

=== step === concept
## Tuning a Collider to Match the Numbers

Next, we build a collider (`x -> z <- y`) that also carries a direct `x -> y` link of **0.36**, calibrated to reproduce the exact same correlation triple (`cor_xz = 0.60`, `cor_zy = 0.60`, `cor_xy = 0.36`):

- **Generating equations:** `y = 0.36 * x + noise` and `z = a * x + a * y + noise`, where `x`, `y`, and `z` each have mean `0` and variance `1`, so covariance equals correlation and `Cov(x, y) = 0.36`.
- **Solve for the shared weight:** independent noise in `z` drops out, so `Cov(x, z) = a * Var(x) + a * Cov(x, y) = a * (1 + 0.36) = 1.36 * a`. Setting `1.36 * a = 0.60` gives `a = 0.6 / 1.36` (about `0.44`), and symmetry gives `Cov(y, z) = 0.60` too.
- **Set the noise SD:** expanding gives `Var(a*x + a*y) = a^2 * (1 + 1 + 2 * 0.36) = 2.72 * a^2` (about `0.53`). That leaves `1 - 0.53 = 0.47` for independent noise variance, so `s_z = sqrt(1 - 2.72 * a^2)` (about `0.69`) keeps `Var(z) = 1`.

=== step === concept
## Why This Collider Cancels the Direct Effect

::prose-only short conceptual reminder directly bridging to the simulation on the next slide

Just like the clinic `followup` flag earlier, when both `x` and `y` push `z` upward, holding `z` fixed forces high `x` values to pair with low `y` values, creating negative collider bias.

Because `lm(y ~ x + z)` computes the `x` slope solely from the three pairwise correlations (`cor_xz`, `cor_zy`, and `cor_xy`), any dataset with the same correlation table must produce the exact same `b_yxz`. Since this collider reproduces `(0.60, 0.60, 0.36)`, its negative collider bias cancels the true `+0.36` effect down to the fork's `0.00` (not because every collider equals `0.00`).

=== step === concept
## Running the Calibrated Collider and Comparing All Three

Run the calibrated collider below. Here `sqrt(1 - 0.36^2)` is the noise SD that keeps `y_k`'s variance equal to `1`.

```r
# Simulate a calibrated collider (with x -> y) matching the fork and chain
set.seed(7)
m <- 50000
a   <- 0.6 / 1.36
s_z <- sqrt(1 - (2 + 2 * 0.36) * a^2)

x_k <- rnorm(m)
y_k <- 0.36 * x_k + rnorm(m, 0, sqrt(1 - 0.36^2))
z_k <- a * x_k + a * y_k + rnorm(m, 0, s_z)

# Compute pairwise correlations plus x slopes before and after adjusting for z
stats_row <- function(x, z, y) {
  c(cor_xz = round(cor(x, z), 2), cor_zy = round(cor(z, y), 2), cor_xy = round(cor(x, y), 2),
    b_yx = round(unname(coef(lm(y ~ x))["x"]), 2), b_yxz = round(unname(coef(lm(y ~ x + z))["x"]), 2))
}
rbind(Collider = stats_row(x_k, z_k, y_k))
#>          cor_xz cor_zy cor_xy b_yx b_yxz
#> Collider    0.6    0.6   0.36 0.36     0
```

All five columns line up with the fork and chain: `cor_xz = 0.60`, `cor_zy = 0.60`, `cor_xy = 0.36`, `b_yx = 0.36`, and `b_yxz = 0.00` (`0` in R's printout).

| Graph | `cor_xz` | `cor_zy` | `cor_xy` | `b_yx` | `b_yxz` | True effect |
|---|---|---|---|---|---|---|
| Fork (`x <- z -> y`) | `0.60` | `0.60` | `0.36` | `0.36` | `-0.01` | `0.00` |
| Chain (`x -> z -> y`) | `0.60` | `0.60` | `0.37` | `0.37` | `0.01` | `0.36` |
| Collider (`x -> y`, `x -> z <- y`) | `0.60` | `0.60` | `0.36` | `0.36` | `0.00` | `0.36` |

Comparing all three rows, `b_yxz` recovers the truth only for the fork (`0.00`), while `b_yx` recovers the truth for the chain and collider (`0.36`). That is why arrows come from **time order and domain knowledge**, not from `cor()` or `summary(lm())`.

=== step === quiz
## Quick Check: When Correlations Agree

You see three standardized variables with `cor(x, z) = 0.60`, `cor(z, y) = 0.60`, and `cor(x, y) = 0.36`. Fitting `lm(y ~ x + z)` returns `0.00` for `x`. What can you conclude from those numbers alone?

::quiz {"correct":3, "gate":true, "ok":"All three graphs (fork, chain, and collider with a direct x-to-y arrow) produce the same correlations and slopes. You need time order or domain knowledge to know which arrows generated the data.", "no":"Look back at the two simulations: Fork, Chain, and Collider all give cor_xz = 0.60, cor_zy = 0.60, cor_xy = 0.36, and b_yxz near 0.00."}
- `z` must be a confounder, so the true causal effect of `x` on `y` is `0.00`.
- `z` must be a mediator, so the true causal effect of `x` on `y` is `0.36`.
- None of the three shapes can be ruled out from these numbers alone; you need a DAG built from domain knowledge.
- `z` must be a collider, because adjusting for it dropped the slope of `x` to `0.00`.
::hint Compare the three rows of the simulation table: do `cor_xz`, `cor_zy`, `cor_xy`, or `b_yxz` separate the fork from the chain or collider?

=== step === concept
## A Four-Step Habit Before Running a Regression

Because correlations alone cannot pick the graph, follow four quick habits before inspecting any slope:

1. **Name the target effect** (total effect of `wellness` on `bill`).
2. **Draw arrows from time order** and domain knowledge.
3. **Trace every path** for open backdoors, chains, and colliders.
4. **Lock your adjustment set** before peeking at `summary(lm())`.

One last payoff of drawing the graph: if a key fork node exists in the real world (say, owner income or home yard hazards) and you **do not have that column**, put it on the diagram anyway as an unmeasured confounder. It turns a hidden flaw into a visible assumption you can report clearly.

=== step === quiz
## Put the Causal Workflow in Order

Arrange these four actions from first to last when answering a causal question with observational data.

::reorder {"gate":true, "prompt":"Drag the four actions into the right order, from start to finish.", "ok":"Drawing the DAG and tracing paths before fitting the model keeps p-values and slope-hunting from steering your variable choices.", "no":"Domain assumptions and path tracing always come before fitting lm()."}
- Draw the causal diagram using time order and domain knowledge.
- List every path connecting the treatment to the outcome.
- Pick variables that block backdoor paths without touching mediators or colliders.
- Fit the regression model with that chosen adjustment set.
::hint Regression comes last, only after you know which paths are open and which are blocked.

=== step === tryit
## Hands-On: Compare Two Common Mistakes

On a fresh 4,000-dog clinic sample (`set.seed(202)`, true total effect still **-$180**), `right_mod` is already fitted for you. Replace the two `____` blanks to fit `mediator_mod` (adding the mediator on top of `frailty`) and `collider_mod` (adding the collider on top of `frailty`), then watch how far each slope drifts.

```r
# Fresh 4,000-dog clinic sample (true total effect is still -$180)
set.seed(202)
n <- 4000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)

# Compare the right model against two common mistakes
right_mod    <- lm(bill ~ wellness + frailty)
mediator_mod <- lm(____)
collider_mod <- lm(____)

round(c(
  right    = unname(coef(right_mod)["wellness"]),
  mediator = unname(coef(mediator_mod)["wellness"]),
  collider = unname(coef(collider_mod)["wellness"])
), 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mediator_mod[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*early_care|wellness[ \\t]*\\+[ \\t]*early_care[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*early_care|frailty[ \\t]*\\+[ \\t]*early_care[ \\t]*\\+[ \\t]*wellness|early_care[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*frailty|early_care[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*early_care|wellness[ \\t]*\\+[ \\t]*early_care[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*early_care|frailty[ \\t]*\\+[ \\t]*early_care[ \\t]*\\+[ \\t]*wellness|early_care[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*frailty|early_care[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*collider_mod[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*followup|wellness[ \\t]*\\+[ \\t]*followup[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*followup|frailty[ \\t]*\\+[ \\t]*followup[ \\t]*\\+[ \\t]*wellness|followup[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*frailty|followup[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*(?:wellness[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*followup|wellness[ \\t]*\\+[ \\t]*followup[ \\t]*\\+[ \\t]*frailty|frailty[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*followup|frailty[ \\t]*\\+[ \\t]*followup[ \\t]*\\+[ \\t]*wellness|followup[ \\t]*\\+[ \\t]*wellness[ \\t]*\\+[ \\t]*frailty|followup[ \\t]*\\+[ \\t]*frailty[ \\t]*\\+[ \\t]*wellness)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*[A-Za-z.][\\w.]*)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mediator_mod[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mediator_mod[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*collider_mod[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*collider_mod[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Adding early_care shrinks the estimate to -59.8 (direct effect only), while adding followup inflates it to -300.2 (collider bias). Both miss -184.5 by more than $115.", "no":"Put bill ~ wellness + frailty + early_care in mediator_mod and bill ~ wellness + frailty + followup in collider_mod."}
::hint Start from bill ~ wellness + frailty, then add early_care in the first model and followup in the second.
::solution
```r
# Fresh 4,000-dog clinic sample (true total effect is still -$180)
set.seed(202)
n <- 4000
frailty    <- rnorm(n, mean = 0, sd = 1)
wellness   <- rbinom(n, 1, plogis(1.4 * frailty))
early_care <- rbinom(n, 1, ifelse(wellness == 1, 0.8, 0.2))
bill       <- 1200 + 250 * frailty - 60 * wellness - 200 * early_care + rnorm(n, 0, 130)
followup   <- as.integer(wellness == 1 | bill > 1250)

# Compare the right model against two common mistakes
right_mod    <- lm(bill ~ wellness + frailty)
mediator_mod <- lm(bill ~ wellness + frailty + early_care)
collider_mod <- lm(bill ~ wellness + frailty + followup)

round(c(
  right    = unname(coef(right_mod)["wellness"]),
  mediator = unname(coef(mediator_mod)["wellness"]),
  collider = unname(coef(collider_mod)["wellness"])
), 1)
#>    right mediator collider 
#>   -184.5    -59.8   -300.2
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hernan, M. A., and Robins, J. M. (2020). [Causal Inference: What If](https://miguelhernan.org/whatifbook). Chapters 6 to 8 on causal diagrams, confounding, and selection bias.
- Cunningham, S. (2021). [Causal Inference: The Mixtape](https://mixtape.scunning.com/03-directed_acyclical_graphs). Directed Acyclic Graphs and backdoor criterion.
- Huntington-Klein, N. (2022). [The Effect: Causal Diagrams](https://theeffectbook.net/ch-CausalDiagrams.html). Chapter 6 on building DAGs from domain knowledge.
- Huntington-Klein, N. (2022). [The Effect: Causal Paths and Closing Back Doors](https://theeffectbook.net/ch-CausalPaths.html). Chapter 8 on front doors, back doors, and adjustment sets.
- Pearl, J. (2009). [Causality: Models, Reasoning, and Inference](https://bayes.cs.ucla.edu/BOOK-2K/) (2nd ed.). Cambridge University Press.

=== step === complete
## Causal Diagrams (DAGs) and Confounding

You can now read a causal diagram to sort any third variable into a **fork** (confounder), **chain** (mediator), or **collider**, and trace which paths start open versus blocked. You also verified in base R that adjusting for a confounder removes bias, adjusting for a mediator or collider creates bias, and correlations alone cannot reveal the arrows behind the data.

Next in the course, you will turn a valid adjustment set into **propensity scores and inverse probability weights** so you can balance groups even when you adjust for many confounders at once.
