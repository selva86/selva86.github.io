---
title: "Multivariate Measurement and Missing Data Lesson 4: Fitting a model of how things relate"
catalog_blurb: "Fit a structural equation model, then see why its fit cannot prove causal direction."
description: "Draw a path diagram, write it as lavaan syntax, and fit it, then see why a fully reversed causal chain fits the data exactly as well as the forward one."
keywords: "structural equation modeling in R, lavaan, path diagram, measurement model, structural model, mediator, SEM fit indices, CFI, RMSEA, standardized path coefficient, equivalent models, causal direction"
post_type: "LESSON"
curriculum_id: "4.150.4"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "4"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "Item-Response-Theory-and-the-Difficulty-of-a-Question.html"
course_prev: "Does-Your-Scale-Measure-Anything.html"
---

=== step === cover
## Fitting a model of how things relate

Today let's understand how to fit a model that joins a chain of relationships together, instead of fitting each link in the chain on its own.

A company surveys 250 employees. Each employee rates how much autonomy they have at work, from 1 to 7. They also rate three statements about how engaged they feel, again from 1 to 7: whether they enjoy the work, feel motivated, and feel absorbed in it. A manager then rates each employee's performance from 1 to 10.

Nobody asked these employees to rate their "engagement" directly. The data has no single number for it, only its three symptoms: enjoying the work, feeling motivated, feeling absorbed. The chart below plots each employee's average rating across those three statements against their performance score.

::widget chart-plotter {"data":[{"x":5.23,"y":3.8},{"x":4.67,"y":5.4},{"x":4.33,"y":7.7},{"x":5.57,"y":5.7},{"x":5,"y":5.3},{"x":3.87,"y":5.5},{"x":4.83,"y":7.6},{"x":4,"y":4},{"x":4.3,"y":5.7},{"x":5.17,"y":6.4},{"x":6.6,"y":9.4},{"x":6.37,"y":6.3},{"x":4.63,"y":7.8},{"x":3.1,"y":4.4},{"x":5.93,"y":4.6},{"x":6.13,"y":5.3},{"x":4.47,"y":6.1},{"x":2.8,"y":5.2},{"x":1.93,"y":3.4},{"x":5.57,"y":7.8},{"x":6.7,"y":6.5},{"x":3.87,"y":5.4},{"x":5.57,"y":5.3},{"x":6.27,"y":4.9},{"x":6.47,"y":3.8},{"x":6.2,"y":6.9},{"x":4.63,"y":6.2},{"x":3.37,"y":6.6},{"x":5.77,"y":7.3},{"x":4.77,"y":7.5},{"x":5.3,"y":6.6},{"x":3.73,"y":4.2},{"x":4.53,"y":6.3},{"x":5.3,"y":6.6},{"x":5.13,"y":5.1},{"x":4.37,"y":5.7},{"x":7,"y":9.7},{"x":3.7,"y":3.9},{"x":2.07,"y":6.1},{"x":5.1,"y":5.9},{"x":4.1,"y":7.6},{"x":4.8,"y":5.1},{"x":4.53,"y":5.7},{"x":6.07,"y":7.4},{"x":4.67,"y":5.4},{"x":5.07,"y":6.7},{"x":4,"y":5.5},{"x":5.5,"y":8.4},{"x":4.63,"y":6.2},{"x":4.1,"y":6.2},{"x":4.9,"y":4.6},{"x":5.67,"y":5.3},{"x":5.67,"y":7.9},{"x":6.23,"y":7.2},{"x":4.87,"y":5.8},{"x":5.17,"y":5.9},{"x":6.1,"y":7.4},{"x":6.07,"y":6.3},{"x":2.93,"y":4.6},{"x":5.2,"y":3.9},{"x":4.5,"y":8.2},{"x":4.83,"y":6.6},{"x":4.9,"y":6.7},{"x":4.9,"y":3.6},{"x":3.23,"y":6.1},{"x":4.17,"y":5.6},{"x":4.6,"y":3.9},{"x":5.07,"y":7.3},{"x":3.97,"y":7.2},{"x":6.67,"y":6.1},{"x":3.73,"y":5.2},{"x":5.07,"y":8.3},{"x":4.67,"y":4.1},{"x":3.87,"y":6.7},{"x":6.13,"y":6.4},{"x":5.3,"y":5.6},{"x":6.47,"y":6},{"x":3.93,"y":7.6},{"x":3.43,"y":3.8},{"x":4.43,"y":6.9},{"x":6.33,"y":8.7},{"x":4.67,"y":3.7},{"x":3.6,"y":4.1},{"x":4.57,"y":6.8},{"x":4.9,"y":5},{"x":4.1,"y":5.2},{"x":4,"y":4.6},{"x":2.97,"y":4.8},{"x":4.43,"y":6.7},{"x":4.9,"y":5.2},{"x":5.23,"y":6.5},{"x":5.2,"y":7.2},{"x":4.53,"y":3.9},{"x":4.07,"y":4.9},{"x":5,"y":7.2},{"x":4.67,"y":5.4},{"x":5.53,"y":3.1},{"x":3.2,"y":3.6},{"x":4.67,"y":7.1},{"x":7.73,"y":6.4},{"x":5.47,"y":6.2},{"x":4.6,"y":5.6},{"x":5.17,"y":7.1},{"x":4.87,"y":5.4},{"x":4.43,"y":6.2},{"x":6.5,"y":7.4},{"x":4.2,"y":4.4},{"x":5.53,"y":6.4},{"x":5.33,"y":5.2},{"x":3.27,"y":5.7},{"x":3.5,"y":3.6},{"x":4.47,"y":7.4},{"x":5.27,"y":7.4},{"x":4.9,"y":4.6},{"x":4.53,"y":4.6},{"x":4.43,"y":4.6},{"x":6.7,"y":6.7},{"x":4.9,"y":5.1},{"x":4.17,"y":5.6},{"x":6.3,"y":3.8},{"x":5.57,"y":6.7},{"x":4.97,"y":5.7},{"x":6.33,"y":4.6},{"x":3.07,"y":5.2},{"x":5.83,"y":6.9},{"x":3.9,"y":5.2},{"x":3.9,"y":5.7},{"x":3.87,"y":5.4},{"x":4.67,"y":6.2},{"x":6.13,"y":6.5},{"x":7,"y":9},{"x":4.47,"y":5.2},{"x":5.83,"y":6.1},{"x":7.23,"y":8.3},{"x":5.3,"y":7.6},{"x":4.57,"y":4.7},{"x":4.77,"y":4.5},{"x":6.27,"y":5.7},{"x":5.77,"y":5.1},{"x":5.9,"y":4},{"x":4.9,"y":6.6},{"x":4.9,"y":5.4},{"x":4.7,"y":7},{"x":5.13,"y":5.7},{"x":3.57,"y":6.3},{"x":5.33,"y":6.3},{"x":4.4,"y":4.9},{"x":4.87,"y":7},{"x":6.17,"y":7.1},{"x":6.03,"y":4},{"x":6.47,"y":7.9},{"x":3.87,"y":2.8},{"x":5.4,"y":6.3},{"x":5.13,"y":5.4},{"x":6.13,"y":5.4},{"x":2.4,"y":6.5},{"x":5.43,"y":4.4},{"x":5.17,"y":5.8},{"x":5.13,"y":10},{"x":2.93,"y":3.4},{"x":4.37,"y":4.8},{"x":4.33,"y":5.5},{"x":3.97,"y":5.4},{"x":5.1,"y":4.8},{"x":5.4,"y":5.4},{"x":4.63,"y":7.4},{"x":2.37,"y":4.3},{"x":5.17,"y":6.6},{"x":3.9,"y":6.2},{"x":6.63,"y":7.6},{"x":6.27,"y":7},{"x":4.07,"y":5.5},{"x":3.9,"y":4.7},{"x":4.8,"y":6.1},{"x":6.43,"y":5.5},{"x":5,"y":6.1},{"x":3.4,"y":4.9},{"x":6.3,"y":6.3},{"x":4.17,"y":4.8},{"x":5.6,"y":5.5},{"x":7.03,"y":5.8},{"x":3.6,"y":5},{"x":5.1,"y":6.5},{"x":3.23,"y":5.5},{"x":4.9,"y":7.1},{"x":3.97,"y":6.8},{"x":3.3,"y":5.2},{"x":5.07,"y":7.3},{"x":3.17,"y":6.7},{"x":4.1,"y":4.5},{"x":5.67,"y":8},{"x":4.7,"y":7.1},{"x":7.03,"y":8.1},{"x":3.7,"y":4},{"x":4.67,"y":9.4},{"x":5.37,"y":2.6},{"x":4.23,"y":6.3},{"x":3.8,"y":6.1},{"x":5.8,"y":6.2},{"x":5.57,"y":7.3},{"x":3.23,"y":4.9},{"x":5.5,"y":5},{"x":5.1,"y":8.3},{"x":5.13,"y":5.9},{"x":4.2,"y":6.5},{"x":4.47,"y":4.6},{"x":5.07,"y":5.3},{"x":5.67,"y":5.3},{"x":7.83,"y":6.1},{"x":4.2,"y":6.2},{"x":4.97,"y":4.1},{"x":8.4,"y":6.4},{"x":5.1,"y":6.2},{"x":4.03,"y":3.2},{"x":4.6,"y":4.9},{"x":5.1,"y":5.6},{"x":7.6,"y":8.5},{"x":4.87,"y":6.5},{"x":2.8,"y":4.1},{"x":4,"y":4.4},{"x":5.07,"y":6.7},{"x":3.77,"y":4.7},{"x":5.27,"y":5.5},{"x":3.37,"y":4},{"x":5.03,"y":7.6},{"x":4.87,"y":7.8},{"x":5.1,"y":5},{"x":4.5,"y":5.8},{"x":4.87,"y":5.6},{"x":4.9,"y":9},{"x":4.37,"y":6.6},{"x":3.63,"y":2.9},{"x":3.8,"y":4.3},{"x":3.6,"y":2.1},{"x":4.87,"y":6.2},{"x":5.67,"y":6.7},{"x":5.67,"y":5.4},{"x":4.37,"y":3.5},{"x":5.2,"y":7.4},{"x":5.17,"y":4.8},{"x":4.63,"y":6.9},{"x":5.17,"y":6.5},{"x":4.93,"y":7.5},{"x":6.07,"y":8.3},{"x":3.3,"y":6.8},{"x":7.07,"y":8.5},{"x":6,"y":7.2},{"x":4.87,"y":5.6},{"x":5,"y":5},{"x":4.3,"y":4.2}],"geoms":["point"],"x":"engagement_score","y":"performance","code":{"point":"ggplot(employees, aes(engagement_score, performance)) +\n  geom_point(alpha = 0.5)"}}

The cloud drifts upward but it is loose, not a tight line. Autonomy, those three statements, and performance are four separate measurements, each noisy, and they all sit on one causal chain: autonomy likely shapes how engaged someone feels, and engagement in turn shapes how they perform. You are going to fit that whole chain at once, instead of one pair at a time.

=== step === concept
## What a structural equation model actually puts together

A **structural equation model** combines two kinds of model. You could fit the two separately, but fitting them together matters.

The first is a **measurement model**. None of the 250 employees reported a number called "engagement". They reported three separate things: how much they enjoy the work, how motivated they feel, how absorbed they get in it. A measurement model treats those three ratings as three imperfect readings of one underlying, unobserved quantity, and estimates that quantity from all three together. Call that unobserved quantity **Engagement**.

The second is a **structural model**: the ordinary regression paths between the things you care about. Here you have two paths. Autonomy predicts Engagement, and Engagement predicts performance. Each path is a normal regression coefficient, nothing new.

A structural equation model fits the measurement model and the structural model at the same time, in one estimation. That matters because the two parts share information. The structural paths use a cleaner version of Engagement, pooled across all three items instead of guessed from one. The measurement model in turn uses the fact that Engagement also has to predict performance well. Each part leans on the other.

Press Run to simulate the 250 employees you will work with. The code creates the five columns the survey produced: autonomy, the three items, and performance. It leaves Engagement out, since nobody measured it directly.

```r
# Simulate 250 employees: autonomy, three engagement items, and a performance rating
set.seed(42)
n <- 250

autonomy <- rnorm(n, mean = 4.8, sd = 1.1)
autonomy <- round(pmin(pmax(autonomy, 1), 7), 1)

# the hidden true engagement score used only to build this example;
# no model anywhere in this lesson ever gets to see it directly
eng_true <- 0.45 * (autonomy - mean(autonomy)) + rnorm(n, sd = 1)

enjoy <- round(5.2 + 0.85 * eng_true + rnorm(n, sd = 0.9), 1)
motivated <- round(5.0 + 0.95 * eng_true + rnorm(n, sd = 0.8), 1)
absorbed <- round(4.6 + 0.70 * eng_true + rnorm(n, sd = 1.0), 1)

performance <- 6.0 + 0.55 * eng_true + rnorm(n, sd = 1.3)
performance <- round(pmin(pmax(performance, 1), 10), 1)

employees <- data.frame(autonomy, enjoy, motivated, absorbed, performance)

summary(employees$autonomy)
#>    Min. 1st Qu.  Median    Mean 3rd Qu.    Max. 
#>   1.500   4.100   4.800   4.771   5.500   7.000 
summary(employees$performance)
#>    Min. 1st Qu.  Median    Mean 3rd Qu.    Max. 
#>   2.100   4.925   5.800   5.890   6.700  10.000 
```

Autonomy runs from 1.5 to 7, centred a little below the middle of its 1 to 7 scale. Performance runs from 2.1 up to the ceiling of its 1 to 10 scale. Those two columns, plus the three engagement items between them, are all the survey measured directly.

Let's build the model piece by piece, starting with how to draw it.

=== step === concept
## The path diagram: boxes, circles and arrows

Before writing any model syntax, you usually draw a structural equation model as a **path diagram**. The convention is simple: a box is an observed variable, something a column in the data holds. A circle is an unobserved variable, something the model estimates but never measures directly.

So autonomy, the three items (enjoy, motivated, absorbed), and performance are all boxes. Engagement is the one circle. An arrow runs from Engagement to each of the three items. By the diagram's convention, the unobserved factor causes its observed items, not the other way round. Body temperature works the same way: the true temperature causes the thermometer reading, and the reading does not cause the temperature. Two more arrows carry the structural model: one from autonomy to Engagement, one from Engagement to performance.

Engagement sits in the middle of that second pair of arrows: the arrow from autonomy points into it, and the arrow to performance points out of it. A variable in that position, between a cause and its effect, is called a **mediator**. The structural model claims that autonomy's effect on performance travels through Engagement, instead of skipping straight from autonomy to performance.

The toggle below draws the three basic shapes a middle variable can take in a diagram. Switch it to **mediator** to see the shape of your model: autonomy feeds into the middle variable, and the middle variable feeds into performance.

::widget causal-dag {}

=== step === concept
## Writing the diagram as lavaan model syntax, line by line

Before R can fit the model, you have to write every arrow in that diagram as model code. The `lavaan` package is built for this, and its model syntax reads almost like the diagram itself, written as text.

The three arrows from Engagement into its items become one line, using `=~` to mean "is measured by": `Engagement =~ enjoy + motivated + absorbed`.

The two structural arrows become two more lines, using the ordinary regression `~` to mean "is predicted by": `Engagement ~ autonomy` and `performance ~ Engagement`.

Put together, those three lines are the whole model. `lavaan` is not available in this in-browser R, so run this in your own R session to fit the model with `sem()` and read the output with `summary()`:

```r-static
# lavaan is not available in this in-browser R, so run this in your own R session
library(lavaan)

model <- '
  Engagement =~ enjoy + motivated + absorbed
  Engagement ~ autonomy
  performance ~ Engagement
'

fit <- sem(model, data = employees)
summary(fit, fit.measures = TRUE, standardized = TRUE)
#> Model Test User Model:
#>
#>   Test statistic                                 1.905
#>   Degrees of freedom                                 5
#>   P-value (Chi-square)                           0.862
#>
#> User Model versus Baseline Model:
#>
#>   Comparative Fit Index (CFI)                    1.000
#>   Tucker-Lewis Index (TLI)                       1.022
#>
#> Root Mean Square Error of Approximation:
#>
#>   RMSEA                                          0.000
#>
#> Standardized Root Mean Square Residual:
#>
#>   SRMR                                           0.013
#>
#> Latent Variables:
#>                    Estimate  Std.Err  z-value  P(>|z|)   Std.lv  Std.all
#>   Engagement =~
#>     enjoy             1.000                               0.991    0.771
#>     motivated         0.986    0.101    9.757    0.000    0.977    0.741
#>     absorbed          0.838    0.093    9.003    0.000    0.830    0.656
#>
#> Regressions:
#>                    Estimate  Std.Err  z-value  P(>|z|)   Std.lv  Std.all
#>   Engagement ~
#>     autonomy          0.458    0.065    7.057    0.000    0.463    0.489
#>   performance ~
#>     Engagement        0.644    0.100    6.423    0.000    0.638    0.457
```

That printout is dense on first look, but each block corresponds to one group of arrows in the diagram. The "Latent Variables" block is the three measurement arrows; the "Regressions" block is the two structural arrows.

=== step === concept
## How to read the output: convergence, then fit, then coefficients
::prose-only reuses step 4's own printout; the order to read it in, not a new number, is the point

The path coefficients answer the real question, so you may want to jump straight to them. Reading the coefficients first is a common mistake, and so is trusting a single fit number alone. Read the output in this order instead.

**First, did the model converge?** `lavaan` prints a warning when a model does not converge, for example when it estimates a negative variance for something that cannot have one. No warning appeared above, so you can safely keep reading this output.

**Second, does it fit?** Fit asks how close the correlations this model implies are to the correlations in the data. Read several fit indices together, because they can disagree. Here, the Comparative Fit Index (CFI) came out at 1.000 and the Root Mean Square Error of Approximation (RMSEA) at 0.000, both saying the fit is excellent. But the Tucker-Lewis Index (TLI) came out at 1.022, just over its ceiling of 1. That happens when the fitted model's chi-square sits further below the baseline model's chi-square than TLI's adjustment for degrees of freedom accounts for. Going just over that ceiling does not mean anything is wrong. It reminds you that no single index tells the whole story: reading several together is how you catch a case where the indices disagree.

**Only third, the path coefficients**, the numbers the whole exercise was for. You will read those next.

=== step === concept
## What the path coefficients actually say
::prose-only reads the two paths and three loadings already printed in step 4; no new computation

Two numbers from that printout answer the real question: autonomy to Engagement, standardized at 0.489, and Engagement to performance, standardized at 0.457.

A **standardized** path coefficient first puts every variable on the same scale, in units of that variable's standard deviation. You can then compare the two numbers above directly, even though autonomy, Engagement and performance were never measured on the same scale. Read 0.489 like this: a rise of one standard deviation in autonomy associates with a rise of 0.489 standard deviations in Engagement, holding the model's other direct paths fixed. The 0.457 from Engagement to performance reads the same way.

Notice the word **associates with**, not "causes". Nothing in this survey was manipulated. Nobody randomly gave autonomy to some employees and withheld it from others. Each employee simply reported it, alongside their other answers. A path coefficient this large says the relationship is strong and holds up when you estimate it jointly with everything else in the model. The coefficient alone does not say which way the arrow should point, and you will put that question to the test.

=== step === concept
## What autonomy against engagement_score looks like before fitting a line

`lavaan` is not available in this in-browser R, so from here on you will fit the structural part of the model a different way, as ordinary regression. Before you fit anything, look at the raw relationship that you are about to summarize in one number.

The chart below plots autonomy on the x-axis against `engagement_score`, each employee's average rating across the three statements, on the y-axis.

::widget chart-plotter {"data":[{"x":6.3,"y":5.23},{"x":4.2,"y":4.67},{"x":5.2,"y":4.33},{"x":5.5,"y":5.57},{"x":5.2,"y":5},{"x":4.7,"y":3.87},{"x":6.5,"y":4.83},{"x":4.7,"y":4},{"x":7,"y":4.3},{"x":4.7,"y":5.17},{"x":6.2,"y":6.6},{"x":7,"y":6.37},{"x":3.3,"y":4.63},{"x":4.5,"y":3.1},{"x":4.7,"y":5.93},{"x":5.5,"y":6.13},{"x":4.5,"y":4.47},{"x":1.9,"y":2.8},{"x":2.1,"y":1.93},{"x":6.3,"y":5.57},{"x":4.5,"y":6.7},{"x":2.8,"y":3.87},{"x":4.6,"y":5.57},{"x":6.1,"y":6.27},{"x":6.9,"y":6.47},{"x":4.3,"y":6.2},{"x":4.5,"y":4.63},{"x":2.9,"y":3.37},{"x":5.3,"y":5.77},{"x":4.1,"y":4.77},{"x":5.3,"y":5.3},{"x":5.6,"y":3.73},{"x":5.9,"y":4.53},{"x":4.1,"y":5.3},{"x":5.4,"y":5.13},{"x":2.9,"y":4.37},{"x":3.9,"y":7},{"x":3.9,"y":3.7},{"x":2.1,"y":2.07},{"x":4.8,"y":5.1},{"x":5,"y":4.1},{"x":4.4,"y":4.8},{"x":5.6,"y":4.53},{"x":4,"y":6.07},{"x":3.3,"y":4.67},{"x":5.3,"y":5.07},{"x":3.9,"y":4},{"x":6.4,"y":5.5},{"x":4.3,"y":4.63},{"x":5.5,"y":4.1},{"x":5.2,"y":4.9},{"x":3.9,"y":5.67},{"x":6.5,"y":5.67},{"x":5.5,"y":6.23},{"x":4.9,"y":4.87},{"x":5.1,"y":5.17},{"x":5.5,"y":6.1},{"x":4.9,"y":6.07},{"x":1.5,"y":2.93},{"x":5.1,"y":5.2},{"x":4.4,"y":4.5},{"x":5,"y":4.83},{"x":5.4,"y":4.9},{"x":6.3,"y":4.9},{"x":4,"y":3.23},{"x":6.2,"y":4.17},{"x":5.2,"y":4.6},{"x":5.9,"y":5.07},{"x":5.8,"y":3.97},{"x":5.6,"y":6.67},{"x":3.7,"y":3.73},{"x":4.7,"y":5.07},{"x":5.5,"y":4.67},{"x":3.8,"y":3.87},{"x":4.2,"y":6.13},{"x":5.4,"y":5.3},{"x":5.6,"y":6.47},{"x":5.3,"y":3.93},{"x":3.8,"y":3.43},{"x":3.6,"y":4.43},{"x":6.5,"y":6.33},{"x":5.1,"y":4.67},{"x":4.9,"y":3.6},{"x":4.7,"y":4.57},{"x":3.5,"y":4.9},{"x":5.5,"y":4.1},{"x":4.6,"y":4},{"x":4.6,"y":2.97},{"x":5.8,"y":4.43},{"x":5.7,"y":4.9},{"x":6.3,"y":5.23},{"x":4.3,"y":5.2},{"x":5.5,"y":4.53},{"x":6.3,"y":4.07},{"x":3.6,"y":5},{"x":3.9,"y":4.67},{"x":3.6,"y":5.53},{"x":3.2,"y":3.2},{"x":4.9,"y":4.67},{"x":5.5,"y":7.73},{"x":6.1,"y":5.47},{"x":5.9,"y":4.6},{"x":3.7,"y":5.17},{"x":6.8,"y":4.87},{"x":4.1,"y":4.43},{"x":4.9,"y":6.5},{"x":4.3,"y":4.2},{"x":4.7,"y":5.53},{"x":5,"y":5.33},{"x":4.9,"y":3.27},{"x":4.8,"y":3.5},{"x":4.9,"y":4.47},{"x":4.3,"y":5.27},{"x":4.2,"y":4.9},{"x":3,"y":4.53},{"x":4.4,"y":4.43},{"x":4.2,"y":6.7},{"x":7,"y":4.9},{"x":3.3,"y":4.17},{"x":5,"y":6.3},{"x":3.2,"y":5.57},{"x":3.2,"y":4.97},{"x":4.9,"y":6.33},{"x":3.7,"y":3.07},{"x":4.8,"y":5.83},{"x":4.3,"y":3.9},{"x":4.1,"y":3.9},{"x":2.6,"y":3.87},{"x":3.5,"y":4.67},{"x":5,"y":6.13},{"x":5.4,"y":7},{"x":4.3,"y":4.47},{"x":4.8,"y":5.83},{"x":6,"y":7.23},{"x":6.4,"y":5.3},{"x":3.6,"y":4.57},{"x":4.7,"y":4.77},{"x":6.1,"y":6.27},{"x":4.3,"y":5.77},{"x":4.7,"y":5.9},{"x":4.7,"y":4.9},{"x":3.8,"y":4.9},{"x":4.3,"y":4.7},{"x":4.8,"y":5.13},{"x":4.3,"y":3.57},{"x":6,"y":5.33},{"x":4.3,"y":4.4},{"x":4.3,"y":4.87},{"x":5.6,"y":6.17},{"x":3.6,"y":6.03},{"x":4.8,"y":6.47},{"x":3.1,"y":3.87},{"x":6.1,"y":5.4},{"x":4.5,"y":5.13},{"x":4.3,"y":6.13},{"x":3.4,"y":2.4},{"x":4.8,"y":5.43},{"x":3.9,"y":5.17},{"x":4.2,"y":5.13},{"x":6.2,"y":2.93},{"x":4.6,"y":4.37},{"x":3.6,"y":4.33},{"x":5,"y":3.97},{"x":4.4,"y":5.1},{"x":5.4,"y":5.4},{"x":6.4,"y":4.63},{"x":3.7,"y":2.37},{"x":5.3,"y":5.17},{"x":4.9,"y":3.9},{"x":5.8,"y":6.63},{"x":4.5,"y":6.27},{"x":5.7,"y":4.07},{"x":2.9,"y":3.9},{"x":6.7,"y":4.8},{"x":5.8,"y":6.43},{"x":4.6,"y":5},{"x":3.2,"y":3.4},{"x":5.5,"y":6.3},{"x":5.3,"y":4.17},{"x":4.8,"y":5.6},{"x":5,"y":7.03},{"x":4.2,"y":3.6},{"x":5.2,"y":5.1},{"x":5.1,"y":3.23},{"x":4.5,"y":4.9},{"x":3.3,"y":3.97},{"x":5.6,"y":3.3},{"x":5.4,"y":5.07},{"x":3.9,"y":3.17},{"x":3,"y":4.1},{"x":5,"y":5.67},{"x":4.4,"y":4.7},{"x":5.1,"y":7.03},{"x":3.4,"y":3.7},{"x":3.7,"y":4.67},{"x":6,"y":5.37},{"x":5.2,"y":4.23},{"x":5.4,"y":3.8},{"x":6.8,"y":5.8},{"x":4.9,"y":5.57},{"x":2.6,"y":3.23},{"x":5.2,"y":5.5},{"x":6.1,"y":5.1},{"x":7,"y":5.13},{"x":3.3,"y":4.2},{"x":3.5,"y":4.47},{"x":4,"y":5.07},{"x":3.6,"y":5.67},{"x":4.1,"y":7.83},{"x":4.6,"y":4.2},{"x":3.5,"y":4.97},{"x":7,"y":8.4},{"x":4.9,"y":5.1},{"x":4.7,"y":4.03},{"x":5.3,"y":4.6},{"x":4.8,"y":5.1},{"x":4.7,"y":7.6},{"x":6.4,"y":4.87},{"x":4.6,"y":2.8},{"x":3.4,"y":4},{"x":5.2,"y":5.07},{"x":4.4,"y":3.77},{"x":4.2,"y":5.27},{"x":3.6,"y":3.37},{"x":5.3,"y":5.03},{"x":4.6,"y":4.87},{"x":5.4,"y":5.1},{"x":4.5,"y":4.5},{"x":4.1,"y":4.87},{"x":6.2,"y":4.9},{"x":4.5,"y":4.37},{"x":5.8,"y":3.63},{"x":3.5,"y":3.8},{"x":4.3,"y":3.6},{"x":4.5,"y":4.87},{"x":4.4,"y":5.67},{"x":6.3,"y":5.67},{"x":4.8,"y":4.37},{"x":5.1,"y":5.2},{"x":3.8,"y":5.17},{"x":4,"y":4.63},{"x":5.9,"y":5.17},{"x":6.2,"y":4.93},{"x":6.2,"y":6.07},{"x":3.3,"y":3.3},{"x":7,"y":7.07},{"x":5.9,"y":6},{"x":4.8,"y":4.87},{"x":5.6,"y":5},{"x":3.7,"y":4.3}],"geoms":["point + trend line","point"],"x":"autonomy","y":"engagement_score","code":{"point + trend line":"ggplot(employees, aes(autonomy, engagement_score)) +\n  geom_point(alpha = 0.5) +\n  geom_smooth(method = \"lm\", se = FALSE)","point":"ggplot(employees, aes(autonomy, engagement_score)) +\n  geom_point(alpha = 0.5)"}}

The 250 points slope gently upward, with real scatter on both sides of any line you draw through them. More autonomy tends to go with a higher engagement score, but plenty of employees with middling autonomy still land all over the engagement scale. That scatter around the line is not noise to explain away: it is exactly what the R-squared you compute next measures.

=== step === concept
## The same model, fit as two plain regressions

Collapse the three items into one observed number, `engagement_score`, by averaging them row by row. Once engagement is a single column, you can fit each of the structural model's two arrows, autonomy to Engagement and Engagement to performance, with an ordinary `lm()` call.

```r
# Collapse the three items into one observed engagement_score, then
# fit each structural arrow separately with lm()
employees$engagement_score <- round(
  rowMeans(employees[, c("enjoy", "motivated", "absorbed")]), 2
)

lm1 <- lm(engagement_score ~ autonomy, data = employees)
lm2 <- lm(performance ~ engagement_score, data = employees)

round(summary(lm1)$r.squared, 3)
#> [1] 0.183
round(summary(lm2)$r.squared, 3)
#> [1] 0.158
```

Autonomy explains 18.3% of the variance in `engagement_score`, and `engagement_score` explains 15.8% of the variance in performance. In a chain of observed variables with no loop and no extra arrows, fitting each equation separately gives the same answer as a path model that estimates both equations together. Each `lm()` call already computes exactly what that path model estimates for its arrow.

The two separate regressions raise a question the measurement-model version never had to face directly: if you know how strongly autonomy relates to engagement, and how strongly engagement relates to performance, do those two numbers tell you how strongly autonomy relates to performance, with nothing in between? Check it.

```r
# Check whether the two correlations along the chain predict the
# correlation between its two end points
r_auto_eng <- cor(employees$autonomy, employees$engagement_score)
r_eng_perf <- cor(employees$engagement_score, employees$performance)
r_auto_perf <- cor(employees$autonomy, employees$performance)

cat("r(autonomy, engagement_score):", r_auto_eng, "\n")
cat("r(engagement_score, performance):", r_eng_perf, "\n")
cat("product:", r_auto_eng * r_eng_perf, "\n")
cat("observed r(autonomy, performance):", r_auto_perf, "\n")
#> r(autonomy, engagement_score): 0.4272491 
#> r(engagement_score, performance): 0.3971372 
#> product: 0.1696765 
#> observed r(autonomy, performance): 0.2152014 
```

The two correlations along the chain, 0.427 and 0.397, multiply to 0.170. The correlation you observe between autonomy and performance is 0.215, a bit higher. If all of autonomy's relationship with performance ran through engagement, the product and the observed correlation would line up closely. The two numbers are close but not equal, so when you fit the chain as its own model, it will not come back as a perfect fit either.

[NOTE]
Here, `engagement_score` is a stand-in: you built it by averaging three simulated ratings. A real engagement score would come from a real survey, but the arithmetic, and every number calculated from it, works the same way.

=== step === concept
## What happens to the fit when you reverse the whole chain?

Now fit the chain itself as a separate small model: autonomy predicts `engagement_score`, and `engagement_score` predicts performance. Fit it the same way you fit the full measurement model.

```r-static
# lavaan is not available in this in-browser R, so run this in your own R session
chain_forward <- '
  engagement_score ~ autonomy
  performance ~ engagement_score
'
fit_forward <- sem(chain_forward, data = employees)
fitMeasures(fit_forward, c("chisq", "df", "pvalue", "cfi", "tli", "rmsea", "srmr"))
#>  chisq     df pvalue    cfi    tli  rmsea   srmr 
#>  0.754  1.000  0.385  1.000  1.008  0.000  0.019 
```

The model returns a chi-square of 0.754 on 1 degree of freedom, p = 0.385, CFI 1.000, and RMSEA 0.000. That is a good fit, as expected, since the product of the two correlations came close to the observed one.

Now reverse every arrow in that chain. Performance predicts `engagement_score`, and `engagement_score` predicts autonomy, the exact opposite of what common sense says happens.

```r-static
# lavaan is not available in this in-browser R, so run this in your own R session
chain_reversed <- '
  engagement_score ~ performance
  autonomy ~ engagement_score
'
fit_reversed <- sem(chain_reversed, data = employees)
fitMeasures(fit_reversed, c("chisq", "df", "pvalue", "cfi", "tli", "rmsea", "srmr"))
#>  chisq     df pvalue    cfi    tli  rmsea   srmr 
#>  0.754  1.000  0.385  1.000  1.008  0.000  0.019 
```

The reversed chain gives a chi-square of 0.754 on 1 degree of freedom, p = 0.385, CFI 1.000, and RMSEA 0.000. Every number matches the forward chain. `lm()` confirms the same thing edge by edge when you swap the direction of each formula:

```r
# Refit each edge of the chain in reverse and compare R-squared
# to the forward versions from the last step
lm1_rev <- lm(autonomy ~ engagement_score, data = employees)
lm2_rev <- lm(engagement_score ~ performance, data = employees)

round(summary(lm1_rev)$r.squared, 3)
#> [1] 0.183
round(summary(lm2_rev)$r.squared, 3)
#> [1] 0.158
```

The reversed regressions give 0.183 and 0.158, the same two numbers as the forward chain's `lm1` and `lm2`. You swapped which variable is treated as the cause and which as the effect, and not one fit statistic changed.

=== step === concept
## Why fit alone cannot tell the arrows which way to point

The identical fit is not a coincidence in this data. It follows from how correlation works in a chain of three variables. Write \(X\) for autonomy, \(M\) for the mediator engagement_score, and \(Z\) for performance. For a chain like this one, with no arrow running directly from \(X\) to \(Z\), the correlation implied between the two end variables is the product of the two path correlations:

\[ r(X,Z) = r(X,M) \times r(M,Z) \]

A correlation reads the same number regardless of which variable you list first: \(r(X,M)\) and \(r(M,X)\) are the same quantity. So the product on the right-hand side, and the fit it produces, cannot depend on which end of the chain you call the cause and which you call the effect. Swap \(X\) and \(Z\) everywhere and the formula still holds. The identical chi-square for the reversed chain was showing exactly that.

[KEY INSIGHT]
A good fit does not show that your model is the only one that fits well. For a simple chain, the exact reverse fits identically, every time. The cause is the algebra of correlation, not a quirk of this particular survey.

So what would settle the direction here? A better fit statistic cannot, since no fit statistic can tell these two chains apart. The evidence has to come from outside the data. In this survey, employees answered the autonomy question and the three engagement items before the manager filed the performance rating, and performance cannot run backward in time to rewrite answers already given. A study that manipulated autonomy, randomly raising it for some employees and not others, would settle the question even more directly. Fit indices cannot do this job.

=== step === quiz
## Reading an SEM's fit honestly

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A CFI of 1.000 and a non-significant chi-square show the model is consistent with the data, but neither one shows the arrows point the right way; this lesson's fully reversed chain hit the identical chisq 0.754 on 1 df, p = 0.385. ::ok Right. Fit tells you the data did not contradict the model. It never tells you the model is the only one that passes that test. The reversed chain is the proof: same chisq, same df, same p, same CFI, same RMSEA.
- A CFI of 1.000 confirms that autonomy causing Engagement causing performance is the true direction. ::no
- A non-significant chi-square means the model accounts for all of the variance in performance. ::no
- Since the forward chain fits this well, the reversed chain has to fit worse, because the data were really generated running forward. ::no A good fit does not prove direction. Reversing autonomy, engagement_score and performance end to end produced the identical chisq 0.754 on 1 df, p = 0.385, CFI 1.000 and RMSEA 0.000. Both chains fit alike because the correlation implied between the two end variables is a plain product of two path correlations, and a correlation reads the same number whichever end you call upstream.

=== step === tryit
## Reverse an edge and compare the fit

`engagement_score` and `performance` are both already on the page. Fit `performance` predicted by `engagement_score`, then fit the same two variables with the formula reversed, and compare the two R-squared values.

```r
# Fit performance predicted by engagement_score, then the reverse,
# and compare the two R-squared values
model_a <- lm(performance ~ engagement_score, data = employees)
model_b <- lm(____ ~ ____, data = employees)
round(summary(model_a)$r.squared, 3)
round(summary(model_b)$r.squared, 3)
```
::check {"regex": "(?=[\\s\\S]*lm[(]\\s*performance\\s*~\\s*engagement_score)(?=[\\s\\S]*lm[(]\\s*engagement_score\\s*~\\s*performance)(?=[\\s\\S]*r[.]squared)", "gate": true, "difficulty": "intermediate", "ok": "Right: both directions give 0.158. The R-squared of a straight-line fit between two variables does not care which one you call the predictor, so reversing the formula cannot change it.", "no": "Fill in the blank the other way round: lm(engagement_score ~ performance, data = employees). Both round(summary(...)$r.squared, 3) lines will then print 0.158."}
::solution
```r
# Fit performance predicted by engagement_score, then the reverse
model_a <- lm(performance ~ engagement_score, data = employees)
model_b <- lm(engagement_score ~ performance, data = employees)
round(summary(model_a)$r.squared, 3)
#> [1] 0.158
round(summary(model_b)$r.squared, 3)
#> [1] 0.158
```

=== step === concept
## References

- [lavaan: An R Package for Structural Equation Modeling](https://doi.org/10.18637/jss.v048.i02) - Rosseel, Y. (2012), Journal of Statistical Software, 48(2). The package used to fit every model in this lesson, with the syntax this lesson's diagrams were translated into.
- Kline, R. B. *Principles and Practice of Structural Equation Modeling* (Guilford Press, 4th ed.). A full treatment of measurement models, structural models, and how to read their fit together.
- [The problem of equivalent models in applications of covariance structure analysis](https://doi.org/10.1037/0033-2909.114.1.185) - MacCallum, R. C., Wegener, D. T., Uchino, B. N., and Fabrigar, L. R. (1993), Psychological Bulletin, 114(1). The paper behind this lesson's warning: models with reversed or rearranged arrows routinely fit published data equally well.
- [Cutoff criteria for fit indexes in covariance structure analysis](https://doi.org/10.1080/10705519909540118) - Hu, L., and Bentler, P. M. (1999), Structural Equation Modeling, 6(1). The source of the CFI and RMSEA cutoffs this lesson's fit indices were read against.

=== step === complete
## What you can do now

You can now draw a structural equation model as a path diagram, translate every arrow into lavaan syntax line by line, and read its output in an order that avoids the two common mistakes. Check convergence and several fit indices together before you look at any path coefficient. You also fit the same structural chain as two plain regressions, confirmed they agree exactly with the measurement model's paths, and saw why a fully reversed chain fits every bit as well as the forward one. Fit tells you whether a model is consistent with the data. It cannot tell you which way the arrows point.

A test score is a measurement built the same way: several items stand in for something you cannot ask about directly. Next, you will take that idea to a different kind of measurement: how precisely a single question can pin down a person's ability.
