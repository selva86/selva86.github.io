---
title: "Causal Inference from Data Lesson 2: Drawing the assumptions you cannot test"
catalog_blurb: "How to read a causal diagram and know which variables belong in your regression."
description: "A software company's onboarding call shows how a causal diagram, not the dataset's columns, decides which variables belong in a regression and which bias it."
keywords: "causal diagram, confounder, mediator, collider, directed acyclic graph, DAG, adjustment set, causal inference, regression, R"
post_type: "LESSON"
curriculum_id: "4.130.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "2"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_next: "Propensity-Scores-and-Inverse-Probability-Weights"
course_prev: "What-a-Causal-Effect-Actually-Is"
---

=== step === cover
## Drawing the assumptions you cannot test

Today let's learn how to read a causal diagram, a simple picture that gives you a rule for deciding which variables belong in a regression.

Priya runs a software company. She wants to know whether a first-week onboarding call raises how much a customer spends a year later. She has the data to run a regression and get a number. To know whether that number is the honest answer, she also needs to know what else is going on between the call and the spend, and the regression by itself cannot tell her that.

Below is a causal diagram with three variables, X, Y and Z. Switch between its three buttons, confounder, collider and mediator, and watch how Z connects to X and Y differently each time.

::widget causal-dag {}

Z plays a different part in each of those three pictures. You can read that part straight off the diagram, from where the arrows point.

=== step === concept
## What a causal diagram actually claims
::prose-only the three shapes arrive one at a time starting next step, so there is nothing to draw on this step yet

A causal diagram is a simple picture with two parts. A node is a variable. An arrow from one node to another says that the first one causes the second.

That is the whole vocabulary. A diagram with three nodes and two arrows makes exactly two factual claims. If you draw an arrow where there is no cause, or leave out an arrow where there is a cause, the diagram tells you to do the wrong thing with your data.

So you have to decide how to draw the diagram before you look at the data. The data cannot hand you the diagram.

Here are Priya's two fixed nodes. The onboarding call is X. The year-two spend is Y.

A third variable, Z, can sit in Priya's data in three different ways. Each time, Z is a real, measured column that Priya could add to her regression. Only the arrows change, and where they point decides whether adding Z helps or hurts her.

=== step === concept
## The confounder: a variable that explains a correlation away

Z's first role is a confounder. A confounder is a variable with an arrow pointing into both X and Y.

Suppose Priya's sales team already has a sense of which new customers look like big future spenders, and the team spends its limited calling time on exactly those accounts. So a customer's spend before signing up, call it baseline_spend, pushes up both the chance of getting the onboarding call and the spend in year two. baseline_spend has an arrow into onboarding_call and a separate arrow into year2_spend. That makes baseline_spend a confounder.

Because baseline_spend is a confounder, you cannot fairly compare year-two spend between customers who got the call and customers who did not. The two groups differ in more than the call: the customers who got the call were already headed for higher spend.

Let's simulate this problem and measure its size instead of guessing. Each of 1,000 customers gets a random baseline_spend score, and the chance of getting the call rises with that score. year2_spend depends only on baseline_spend here, and onboarding_call has no effect on it. So the true effect of the call on year2_spend in this data is exactly zero.

```r
# Simulate 1,000 customers where baseline spend confounds the call and the outcome
set.seed(1)
n <- 1000
baseline_spend <- rnorm(n)
onboarding_call <- rbinom(n, 1, plogis(1.2 * baseline_spend))
year2_spend <- 1.5 * baseline_spend + rnorm(n)
confound_dat <- data.frame(baseline_spend, onboarding_call, year2_spend)

coef(lm(year2_spend ~ onboarding_call, data = confound_dat))["onboarding_call"]
#> onboarding_call 
#>           1.467 
coef(lm(year2_spend ~ onboarding_call + baseline_spend, data = confound_dat))["onboarding_call"]
#> onboarding_call 
#>           0.047 
```

`plogis()` uses the logistic curve to turn any real number into a probability between 0 and 1. The code multiplies baseline_spend by 1.2 before handing it to plogis(), so a higher baseline spend turns into a higher chance of getting the call. That is the confounding described above.

Look at the two coefficients on onboarding_call. With the call as the only predictor, the coefficient is 1.467. Add baseline_spend, and the coefficient drops to 0.047, close enough to zero to call noise.

The true effect built into this data is zero, so the 1.467 was never the call's effect. It was baseline_spend's effect, leaking through onboarding_call because those two variables move together.

So the rule for a confounder is to adjust for it. Add the confounder to the regression, and you remove the bias it was creating.

=== step === concept
## The mediator: adjusting for it deletes the effect you wanted

Z's second role is a mediator. A mediator sits on the path between X and Y: X has an arrow into the mediator, and the mediator has an arrow into Y.

Suppose the onboarding call genuinely helps, but only because it gets customers to set up more integrations in their first month. Call that integrations_setup. The call raises integrations_setup, and integrations_setup is what drives higher year-two spend. So the call still matters here, but it works through integrations_setup.

This time, build the real effect in on purpose. integrations_setup depends on onboarding_call, and year2_spend depends only on integrations_setup. So the call's entire effect on year2_spend runs through integrations_setup, and the true total effect works out to 6.

```r
# Simulate 1,000 customers where the call's whole effect runs through integrations_setup
set.seed(2)
n <- 1000
onboarding_call <- rbinom(n, 1, 0.5)
integrations_setup <- 2 * onboarding_call + rnorm(n)
year2_spend <- 3 * integrations_setup + rnorm(n)
mediator_dat <- data.frame(onboarding_call, integrations_setup, year2_spend)

coef(lm(year2_spend ~ onboarding_call, data = mediator_dat))["onboarding_call"]
#> onboarding_call 
#>           6.081 
coef(lm(year2_spend ~ onboarding_call + integrations_setup, data = mediator_dat))["onboarding_call"]
#> onboarding_call 
#>          -0.094 
```

The unadjusted regression reports 6.081, almost exactly the 6 built into the data, and it gets that right answer without even naming integrations_setup.

Add integrations_setup, and the coefficient on onboarding_call collapses to -0.094, indistinguishable from zero. Adding the mediator did not make the estimate more honest. It deleted the effect we were trying to measure.

Once the regression knows how many integrations a customer set up, the call tells it nothing more about that customer's spend, because the call's whole effect already sits inside integrations_setup.

So the rule for a mediator is the opposite of the rule for a confounder: if you want the call's total effect, leave the mediator out.

=== step === concept
## The collider: inventing a correlation from nothing

Z's third role is a collider. A collider is the reverse of a confounder: X and Y each have an arrow pointing into the collider.

Say Priya's customer success team nominates a customer for the advisory board, call that board_selected, whenever the customer either took the onboarding call, or already has high year-two spend, or both. board_selected has an arrow coming in from onboarding_call and a separate arrow coming in from year2_spend. The call and the spend have nothing to do with each other.

In this simulation, the code generates year2_spend with no connection to onboarding_call, so the true effect of the call is exactly zero, the same as in the confounder example.

```r
# Simulate 1,000 customers where board_selected is caused by BOTH the call and the spend
set.seed(3)
n <- 1000
onboarding_call <- rbinom(n, 1, 0.5)
year2_spend <- rnorm(n)
board_selected <- 0.9 * onboarding_call + 0.9 * year2_spend + rnorm(n)
collider_dat <- data.frame(onboarding_call, year2_spend, board_selected)

coef(lm(year2_spend ~ onboarding_call, data = collider_dat))["onboarding_call"]
#> onboarding_call 
#>           0.072 
coef(lm(year2_spend ~ onboarding_call + board_selected, data = collider_dat))["onboarding_call"]
#> onboarding_call 
#>          -0.430 
```

The unadjusted regression reports 0.072, close to the true zero. That answer is correct, because the call and the spend are unrelated here.

Add board_selected, and the coefficient on onboarding_call jumps to -0.430. That is not noise sitting around zero but a clear, sizeable, entirely fake relationship, and you created it by adjusting for board_selected.

Here is why. Inside the group of customers nominated to the board, the two routes into the group trade off against each other.

A board member who did not get the onboarding call must have earned the nomination through high year2_spend. A board member who did get the call does not need an especially high spend to explain the nomination.

So inside the nominated group, knowing someone got the call now points to a lower expected spend, purely because of how board_selected was built. That pattern says nothing about what the call does to spend.

The collider catches people out because it runs backward from the other two. Adding a variable to a regression feels like it should only make the estimate more honest, and the collider is the counter-example. Leave a collider alone, because putting it in invents an effect that was never there.

=== step === quiz
## Quick check: confounder, mediator or collider?

Now classify a variable you have not seen simulated.

A teammate looks at whether a customer was invited to the year-two customer advisory panel, call it panel_invite. Customers get invited to the panel when they either received the onboarding call, or already have high year-two spend, or both. Since panel_invite is correlated with both onboarding_call and year2_spend, the teammate wants to add it to the regression and adjust for it the same way you adjusted for baseline_spend.

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- It is a confounder. panel_invite happens before year2_spend is fully realised, so add it to the regression the way baseline_spend was added. ::no
- It is a mediator. The call drives panel_invite, and panel_invite is what actually drives the spend, so add it to isolate the direct effect. ::no
- It is a collider. Both onboarding_call and year2_spend point into panel_invite, not the other way round, so leave it out of the regression. ::ok Right. The arrows run from onboarding_call and from year2_spend into panel_invite, which makes panel_invite a collider. Adding it would invent an association between the call and the spend the same way adjusting for board_selected did.
- It does not matter either way, since panel_invite is correlated with both onboarding_call and year2_spend regardless of which variable caused which. ::no Correlation with both variables is not enough to decide what to do here. Check the direction of the arrows: a confounder points out to X and Y, a mediator sits between them, and a collider has arrows pointing in from both. panel_invite has arrows pointing in, so it is a collider, and adjusting for a collider invents a relationship instead of removing one.

=== step === widget
## Reading the adjustment set off a diagram

Real data usually mixes more than one of these shapes, so this diagram lets you edit a confounder and a mediator on the same picture.

::widget dag-editor {"scenario": "confounding"}

The names in this diagram map directly onto Priya's story. Z, labelled baseline severity, is baseline_spend. X, labelled treatment, is onboarding_call.

Y, labelled outcome, is year2_spend. M, labelled adherence, is integrations_setup, the mediator.

As the diagram loads, Z confounds X and Y exactly like baseline_spend did, and the path through M is switched off. The panel above the diagram already shows the result: the model reports 0.690 for X, while the true direct effect drawn into the diagram is only 0.300.

Click the node Z to adjust for it. The reported coefficient drops to 0.300, matching the truth exactly, the same way adding baseline_spend closed the gap in the confounder simulation.

Now click the two ghosted arrows, the one running from X to M and the one from M to Y, to switch the mediator path on. The true effect printed above the diagram grows to 0.520, because a real part of the call's effect now runs through M, just as integrations_setup carried the whole effect when it played the mediator. With only Z adjusted, the model still correctly reports 0.520, because the path from X through M to Y is open.

Click M as well, to adjust for it the way an analyst might out of habit. The model's number falls back to 0.300. That number is not more honest. By adjusting for M, you blocked the 0.220 of real effect running through it. This is the mediator mistake, now on the same diagram as the confounder you just fixed.

=== step === widget
## The mistake with a name: controlling for everything you measured

Now switch to the diagram's other shape. Here the mistake is already built into how the data were collected, not into the regression formula.

::widget dag-editor {"scenario": "selection"}

X and Y are still onboarding_call and year2_spend. S, stayed in the study, stands for whether a customer answered this quarter's customer survey, and the survey respondents are the dataset Priya is actually sitting on. The diagram loads already adjusting for S, because analysing only survey respondents amounts to exactly that: every row in that dataset already satisfies S.

Look at what the model reports: about -0.212. The true effect, built into the diagram, is 0.300. The onboarding call looks like it hurts spend, but it helps.

Here is why. Say only customers who either got the call or who already spend a lot tend to answer the survey.

Most survey respondents who did not get the call qualified for the survey only through high spend. Respondents who did get the call needed no high spend to qualify.

So inside the surveyed group alone, getting the call now points to a lower typical spend, purely because of who answered the survey, not because of anything the call did.

Click S to stop adjusting for it. In Priya's data, that means analysing every customer, not only the ones who answered the survey. The reported coefficient jumps to 0.300, matching the truth exactly.

This is collider bias again, in a different disguise. X and Y both cause S, just as they both caused board_selected. When you restrict a dataset to survey respondents, to patients who completed a trial, or to customers who are still active a year later, you make the same move as adjusting for a collider.

This restriction happens automatically, often before anyone writes a line of regression code, which is why controlling for everything you measured is not a safe default. Sometimes the rows that made it into the dataset do the controlling for you.

=== step === tryit
## Your turn: pick the regression the diagram asks for

The code below builds a fourth customer dataset and prints the true effect of the call on spend. Your regression should recover that number.

```r
# Build a fourth dataset and reveal the true effect baked into it
set.seed(4)
n <- 1000
account_size <- rnorm(n)
onboarding_call <- rbinom(n, 1, plogis(1.2 * account_size))
year2_spend <- 1.5 * account_size + rnorm(n)
tryit_dat <- data.frame(account_size, onboarding_call, year2_spend)

true_effect <- 0
true_effect
#> [1] 0
```

Read the three lines that build account_size, onboarding_call and year2_spend the way you would read a diagram: which variable is a parent of which. Then decide whether account_size belongs in the regression, and edit the line below so that it recovers the true effect, 0.

```r
# Edit this line: does the regression need account_size, or not?
lm(year2_spend ~ onboarding_call, data = tryit_dat)
```
::check {"regex": "(?=[\\s\\S]*lm[(])(?=[\\s\\S]*year2_spend)(?=[\\s\\S]*onboarding_call)(?=[\\s\\S]*account_size)", "gate": true, "difficulty": "intermediate", "ok": "Right. account_size causes both onboarding_call and year2_spend, the same shape baseline_spend had, so account_size has to go in. With it in the regression, the coefficient on onboarding_call lands at 0.001, matching the true effect of 0.", "no": "Trace the three lines again. account_size feeds into both onboarding_call and year2_spend, which makes account_size a confounder of the call and the spend, the same shape baseline_spend had. Add it to the formula: lm(year2_spend ~ onboarding_call + account_size, data = tryit_dat)."}
::solution
```r
# The correct fit: adjust for the confounder, account_size
lm(year2_spend ~ onboarding_call + account_size, data = tryit_dat)
#> 
#> Call:
#> lm(formula = year2_spend ~ onboarding_call + account_size, data = tryit_dat)
#> 
#> Coefficients:
#>     (Intercept)  onboarding_call     account_size  
#>           0.040            0.001            1.506  
```

If you leave account_size out, the regression reports 1.320 for the call instead. That is the same kind of bias you get when you leave baseline_spend out of a regression it belongs in.

=== step === quiz
## Closing check: read the diagram, choose the fix

One more, and this one asks for everything at once: name the shape, decide whether to adjust, and predict which way a wrong adjustment would move the answer.

Priya's account managers offer a renewal discount to a customer if the customer either got the onboarding call, or already has high year-two spend, or both. An analyst wants to add renewal_discount to the regression, since it looks related to both the call and the spend.

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- renewal_discount is a confounder, since it is tied to both onboarding_call and year2_spend, so add it to the regression to remove the bias. ::no
- renewal_discount is a mediator, since the call leads to the discount and the discount is part of how spend plays out, so add it to isolate the direct effect. ::no
- renewal_discount is a collider, since both onboarding_call and year2_spend cause it rather than the other way round. Leave it out. Adjusting for it would turn a real, near-zero relationship between the call and the spend into a reported negative one. ::ok Right. The arrows into renewal_discount come from onboarding_call and from year2_spend, which makes it a collider, and it works the same way board_selected did. Adjusting for a variable that two positively related causes both feed into manufactures a negative association between those two causes, where none exists.
- renewal_discount is a collider, so leave it out, but adjusting for it would not change the coefficient at all, since the call and the spend are unrelated to begin with. ::no Both onboarding_call and year2_spend feed into renewal_discount here, which makes it a collider. A collider is exactly the kind of variable that does change the coefficient once adjusted for, often by a lot. Adjusting for this one would manufacture a negative association between the call and the spend where none exists, as you saw with board_selected.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Causal diagrams for empirical research](https://academic.oup.com/biomet/article/82/4/669/246105) - Pearl, J. (1995), Biometrika, 82(4), 669-688. Introduces d-separation and the back-door criterion the adjustment-set rule in this lesson comes from.
- [Causal diagrams for epidemiologic research](https://doi.org/10.1097/00001648-199901000-00008) - Greenland, S., Pearl, J., Robins, J.M. (1999), Epidemiology, 10(1), 37-48. The practical guide to drawing a diagram and reading confounders off it.
- [A structural approach to selection bias](https://doi.org/10.1097/01.ede.0000135174.63482.43) - Hernan, M.A., Hernandez-Diaz, S., Robins, J.M. (2004), Epidemiology, 15(5), 615-625. The basis for the survey-respondents collider example in this lesson.
- [Endogenous selection bias: the problem of conditioning on a collider variable](https://doi.org/10.1146/annurev-soc-071913-043455) - Elwert, F., Winship, C. (2014), Annual Review of Sociology, 40, 31-53. The collider-bias result demonstrated numerically in this lesson.
- [Causal Inference: What If](https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/) - Hernan, M.A., Robins, J.M. (2020), Chapman and Hall/CRC. A free, rigorous text covering confounders, mediators and colliders in full.

=== step === complete
## What this gives you before you run a single regression

Priya wants to know whether the onboarding call raised year-two spend, and the honest answer depends on which diagram is true: baseline_spend reaching into both the call and the spend, integrations_setup carrying the call's effect forward, or board_selected pulled in from both sides. The dataset's columns look the same regardless of which one it is. Only the diagram tells you which one you are looking at.

So follow this rule. Adjust for a confounder. If you want the call's total effect, leave a mediator and a collider out. And do not treat controlling for everything you measured as a safe default, because some of what gets measured is a collider waiting to invent an effect that was never there, sometimes through nothing more than which rows made it into the dataset.

Draw the diagram first. Read the adjustment set off it. Then write the regression.

Next, you will use the propensity score, the fitted probability of getting the treatment, both as a weight and as a check that the two groups overlap.
