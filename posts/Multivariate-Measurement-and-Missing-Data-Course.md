---
title: "Multivariate Measurement and Missing Data in R: An Interactive Course"
slug: "Multivariate-Measurement-and-Missing-Data-Course"
description: "Learn multivariate analysis and missing data in R across seven interactive lessons: MANOVA on correlated outcomes, PCA against factor analysis, scale reliability and validity, structural equation models, item response theory, the MCAR MAR MNAR distinction, and multiple imputation with Rubin's rules."
keywords: "multivariate analysis in R, MANOVA in R, correlated outcomes, discriminant analysis, canonical correlation, PCA in R, principal component analysis, factor analysis in R, eigen decomposition correlation matrix, scree plot, factor loadings, Cronbach's alpha in R, scale reliability, construct validity, item-total correlation, structural equation modelling in R, lavaan, path diagram, model fit indices, item response theory in R, item characteristic curve, item difficulty, item discrimination, missing data in R, MCAR MAR MNAR, complete case analysis bias, mean imputation, multiple imputation in R, Rubin's rules, mice package"
mathjax: false
webr: false
date: "2026-12-10"
curriculum_id: "4.150.0"
post_type: "C"
sidebar_section: "Statistics"
sidebar_title: "Multivariate Measurement and Missing Data (Course)"
sidebar_order: "46"
---

# Multivariate Measurement and Missing Data in R: A Hands-On Interactive Course

<p class="lead">Two problems sit at the end of an applied statistics track because every method before them assumed they had been solved. The first is that your outcome is rarely one number: you measured four things on the same subjects, or you measured one thing badly with twelve questions. The second is that some of your cells are empty, and the analysis you ran cheerfully ignored them. This seven-lesson interactive course treats both as statistical problems with answers rather than as data-cleaning chores.</p>

The course opens where the multiplicity sections left off. Four correlated outcomes measured on the same people cannot be tested with four separate t-tests, and the reason is not only the multiple comparison problem: four separate tests throw away the correlation between the outcomes, and that correlation carries information. MANOVA is built as a single test on all four jointly, with the between-group and within-group covariance matrices computed by hand on a small example so the test statistic has a visible origin rather than a name. Then the case that makes it worth the trouble, where no individual outcome reaches significance but the joint test does, is simulated so you can see it happen.

From there the course separates two methods that get used interchangeably and answer different questions. Principal component analysis is a rotation: it re-expresses the same variance in new coordinates, assumes no model, and is exactly reversible, all of which is shown by doing the eigen-decomposition of a correlation matrix by hand. Factor analysis posits latent causes behind the observed variables and splits variance into common and unique, which makes it a model that can fit badly. The same data goes through both and produces similar-looking loadings with different meanings. Then data simulated from a known two-factor structure settles it: factor analysis recovers the truth and PCA does not.

Measurement gets the next two lessons, because a latent variable is only as good as the instrument. Reliability and validity are separated in one sentence each and then made numerical. Cronbach's alpha is computed by hand from the item covariance matrix, and its two honest limitations are demonstrated rather than footnoted: it rises with the number of items whatever their quality, and a high alpha is perfectly consistent with measuring two things at once. Structural equation modelling then arrives as the measurement model and the path model fitted together, with a path diagram drawn first and written as a specification so the arrows and the syntax correspond line for line. The most important thing about an SEM is handled directly: a well-fitting model is not evidence of causal direction, because the reversed model often fits identically, and the course shows you that rather than warning you about it.

Item response theory closes the measurement half by treating a test score as a measurement rather than a count. The item characteristic curve is a logistic function of a person's latent ability, which makes this a direct application of the generalized linear models section, and each question's difficulty and discrimination are read off its own curve. Several items plotted together give the practical payoff: a test measures precisely at some ability levels and vaguely at others, so two people with the same raw score can be measured with very different precision.

The last two lessons are about the empty cells. The three missingness mechanisms are defined by what the missingness depends on, and then made consequential by simulating all three from one complete dataset and running the identical analysis on each. Complete-case analysis is fine under the first, biased under the second, and badly biased under the third, so the taxonomy earns its keep by predicting the damage. Mean imputation is included and shown to be worse than deleting the rows. Multiple imputation is then built by hand as a loop, which is genuinely all it is, and Rubin's rules for combining the estimates are written out and applied rather than delegated.

Each lesson is a guided, interactive experience: you run real R in the page, drive live simulations, answer checkpoints as you go, and write code yourself. Nothing to install.

## What the course covers

### Lesson 1: MANOVA, Discriminant Analysis, and Canonical Correlation

Four correlated outcomes on the same subjects, and why four separate t-tests are both a multiplicity problem and a waste, since they discard the correlation that carries information. MANOVA is built as one test on all four jointly, with the between and within covariance matrices computed by hand on a small example so the test statistic has a visible origin. The case that justifies it, where no single outcome is significant alone but the joint test is, is simulated. Discriminant analysis and canonical correlation then arrive as the two natural follow-up questions.

[Start Lesson 1: MANOVA, Discriminant Analysis, and Canonical Correlation](Several-Outcomes-at-Once.html)

### Lesson 2: PCA vs. Exploratory Factor Analysis

Two methods constantly confused, separated by what they assume. PCA is a rotation with no model behind it, computed from the eigen-decomposition of the correlation matrix by hand and shown to be exactly reversible. Factor analysis posits latent causes and partitions variance into common and unique, so it can fit badly. The same data runs through both, giving similar loadings and different interpretations, and then data simulated from a known two-factor structure shows factor analysis recovering the truth where PCA does not. Scree plots and the retention decision are treated as the judgment call they are.

[Start Lesson 2: PCA vs. Exploratory Factor Analysis](PCA-and-Factor-Analysis-Are-Not-the-Same-Question.html)

### Lesson 3: Reliability, Validity, and Cronbach's Alpha

Reliability and validity separated, then made numerical. Cronbach's alpha is computed by hand from the item covariance matrix, with its two real limitations demonstrated: it rises with the number of items regardless of quality, and a high alpha is consistent with measuring two things at once. Both are shown on simulated item sets. Then validity, which no internal statistic can establish, and the practical checks that approximate it: item-total correlations, a test against an external criterion, and what to do with an item that is dragging the scale down.

[Start Lesson 3: Reliability, Validity, and Cronbach's Alpha](Does-Your-Scale-Measure-Anything.html)

### Lesson 4: Structural Equation Modeling (SEM)

Structural equation modelling introduced as the measurement model of lesson 2 and a path model fitted together. A path diagram is drawn first and then written as a model specification, so the arrows and the syntax line up. The fit is read in the order that matters: does it converge, does it fit, and only then what the path coefficients say, with the warning that fit indices routinely disagree. The thing to be most careful about is demonstrated rather than asserted: a well-fitting model is not evidence of causal direction, because the reversed model often fits identically.

[Start Lesson 4: Structural Equation Modeling (SEM)](Fitting-a-Model-of-How-Things-Relate.html)

### Lesson 5: Item Response Theory (IRT)

A test score treated as a measurement rather than a count. The item characteristic curve is a logistic function of latent ability, which makes this a direct application of the generalized linear models section, and each item's difficulty and discrimination are read off its own curve. Several items plotted together show how a test's information concentrates at some ability levels and thins at others, which is the practical payoff: two people with the same raw score can be measured with different precision. One-, two- and three-parameter models are compared on what each extra parameter buys.

[Start Lesson 5: Item Response Theory (IRT)](Item-Response-Theory-and-the-Difficulty-of-a-Question.html)

### Lesson 6: Missing-Data Mechanisms: MCAR, MAR, and MNAR

The three mechanisms defined by what the missingness depends on, then made consequential by simulating all three from one complete dataset and running the identical analysis on each. Complete-case analysis comes out fine under the first, biased under the second and badly biased under the third, so the taxonomy earns its place by predicting the damage. Mean imputation is included and shown to be worse than deletion, because it shrinks the variance and strengthens associations that are not there. The uncomfortable conclusion is stated plainly: you cannot tell MAR from MNAR with the data, only with an argument.

[Start Lesson 6: Missing-Data Mechanisms: MCAR, MAR, and MNAR](MCAR-MAR-and-MNAR-Told-Apart.html)

### Lesson 7: Multiple Imputation

Why one imputed dataset is not enough, derived rather than asserted: a single imputation treats a guess as a fact and produces intervals that are too narrow, with the coverage measured. Multiple imputation is then built by hand as a loop, which is all it is, and Rubin's rules for combining the estimates and their variances are written out and applied. The practical decisions that actually matter are covered: what to include in the imputation model, including the outcome, which surprises people, and how many imputations are enough.

[Start Lesson 7: Multiple Imputation](Multiple-Imputation-Done-Properly.html)

## Who this is for

Anyone who measures more than one thing, or measures one thing with a questionnaire, or has gaps in their data and has been handling them by deletion. That covers psychology and education, where a construct is measured with items rather than a ruler, clinical and epidemiological work with multiple endpoints, and survey analysis of any kind, where nonresponse is the normal state rather than an accident. [Generalized Linear Models](Generalized-Linear-Models-Course.html) is the natural companion, since item response theory is logistic regression with a latent predictor, and [Causal Inference from Data](Causal-Inference-from-Data-Course.html) covers the path models this course fits. Neither is required. You should be able to fit `lm()` and `glm()`, read a correlation matrix, and subset a data frame.

It is also the right course if you have reported a Cronbach's alpha without being able to say what would make it misleading, or run `prcomp()` and called the output factors, or dropped incomplete rows and reported the result without an argument about why that was safe.

## What you will be able to do

- Test several correlated outcomes jointly and explain what separate tests throw away
- Compute the between and within covariance matrices behind a MANOVA and say what the test statistic compares
- Tell PCA and factor analysis apart by what each one assumes, not by the shape of its output
- Decide how many components or factors to retain, and defend the decision as a judgment
- Compute Cronbach's alpha by hand and name the two situations where it misleads
- Separate reliability from validity and run the practical checks that approximate validity
- Draw a path diagram, write it as a model specification, and read the fit in the right order
- Explain why a well-fitting structural model is not evidence of causal direction
- Read an item characteristic curve and extract an item's difficulty and discrimination
- Say why two people with the same test score can be measured with different precision
- Distinguish MCAR, MAR and MNAR by what the missingness depends on, and predict the bias each one causes
- Show why mean imputation is worse than deleting the incomplete rows
- Build multiple imputation as a loop and combine the results with Rubin's rules
- Choose what belongs in an imputation model, and say why the outcome belongs there

Ready? [Begin with Lesson 1: MANOVA, Discriminant Analysis, and Canonical Correlation](Several-Outcomes-at-Once.html).
