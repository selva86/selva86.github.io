---
title: "Experiment Design and Power in R: An Interactive Course"
slug: "Experiment-Design-and-Power-Course"
description: "Learn to design an A/B test that answers the question it was built for: randomisation units, type I and type II error, power by simulation, the minimum detectable effect, staged rollout, and pre-registering the analysis."
keywords: "A/B test design, experiment design in R, randomisation unit, statistical power, power analysis by simulation, minimum detectable effect, MDE, sample size calculation, ramping, staged rollout, pre-registration, analysis plan, online controlled experiment"
mathjax: false
webr: false
date: "2026-11-26"
curriculum_id: "3.30.0"
post_type: "C"
sidebar_section: "Statistics"
sidebar_title: "Experiment Design and Power"
sidebar_order: "186"
---

# Experiment Design and Power: A Hands-On Interactive Course

<p class="lead">An experiment is mostly decided before anyone presses start. The unit you randomise, the effect you would act on, the number of users that implies, and what you wrote down beforehand about how you would analyse it. Get those wrong and no amount of care afterwards recovers the test.</p>

The course opens by running one experiment end to end in a single lesson, from the question to the decision, so the whole loop is visible before any part of it is pulled apart. Everything after that is a closer look at one step.

Randomisation units come first because the choice is irreversible once the test runs. User, session, device or cluster, each trading variance against validity, demonstrated by analysing one dataset at two different units and getting two different answers.

Then power, built rather than quoted. Type I error, type II error and power are simulated so the reader watches power rise as the sample grows, and the power calculation itself is done by simulating the design that will actually run, with its real metric and its real variance, rather than a formula for a design nobody runs. The minimum detectable effect is treated as what it is: a product decision about what would be worth shipping, which then becomes a sample size.

It closes on the two habits that separate a trustworthy team from a busy one. Ramping exposure in phases so a bad release is caught at one percent rather than fifty, and writing the analysis down before the data arrives, with the degrees of freedom that closes actually counted.

Each lesson is a guided, interactive experience: you run real R in the page, drive live simulations, answer checkpoints as you go, and write code yourself. Nothing to install.

## What the course covers

### Lesson 1: An A/B Test, End to End

One experiment walked from question to decision in a single lesson, so the whole loop is visible before any part of it is examined closely.

[Start Lesson 1: An A/B Test, End to End](An-A-B-Test-End-to-End.html)

### Lesson 2: Randomisation Units

User, session, device or cluster. The same dataset analysed at two units gives two answers, which is the lesson.

[Start Lesson 2: Randomisation Units](Randomisation-Units.html)

### Lesson 3: Choosing the Test for an Experiment Metric

Which test the metric itself dictates: a difference in means, a difference in proportions, or a rate per user, with Welch rather than Student as the default and a permutation test as the fallback when nothing holds.

[Start Lesson 3: Choosing the Test for an Experiment Metric](Choosing-the-Test-for-an-Experiment-Metric.html)

### Lesson 4: Type I Error, Type II Error and Power

The three quantities every design trades against each other, built by simulation rather than asserted, so the reader can see power rise as the sample grows.

[Start Lesson 4: Type I Error, Type II Error and Power](Type-I-Error-Type-II-Error-and-Power.html)

### Lesson 5: Power Analysis by Simulation

Simulating the design you will actually run, with the real metric and its real variance, instead of a formula for a design nobody runs.

[Start Lesson 5: Power Analysis by Simulation](Power-Analysis-by-Simulation.html)

### Lesson 6: Minimum Detectable Effect

The smallest effect worth shipping, chosen as a product decision first and then converted into a sample size.

[Start Lesson 6: Minimum Detectable Effect](Minimum-Detectable-Effect.html)

### Lesson 7: Sample Size and Test Duration

The closed-form number you can produce in a meeting, then the reasons the calendar overrides it: weekly cycles, a one-business-cycle floor, and why hitting the count in three days is not permission to stop.

[Start Lesson 7: Sample Size and Test Duration](Sample-Size-and-Test-Duration.html)

### Lesson 8: Ramping and Staged Rollout

Exposure raised in phases, trading speed against quality and risk, and what each phase is actually for.

[Start Lesson 8: Ramping and Staged Rollout](Ramping-and-Staged-Rollout.html)

### Lesson 9: Overlapping Experiments, Layers and Collisions

Running hundreds of tests at once without them contaminating each other: hashing users into independent layers, what a collision looks like in the data, and the holdback that measures the whole portfolio.

[Start Lesson 9: Overlapping Experiments, Layers and Collisions](Overlapping-Experiments-Layers-and-Collisions.html)

### Lesson 10: Pre-Registration and the Analysis Plan

Writing the analysis down before the data, and counting the degrees of freedom that closes.

[Start Lesson 10: Pre-Registration and the Analysis Plan](Pre-Registration-and-the-Analysis-Plan.html)

### Lesson 11: Quiz

Section quiz.

[Start Lesson 11: Quiz](Experiment-Design-Quiz.html)

## Who this is for

Anyone who runs or reviews online experiments: product data scientists, growth engineers and the analysts who get handed the readout. [Experimental Design and A/B Testing](Experimental-Design-and-A-B-Testing-Course.html) covers the classical design tradition, blocking and factorial layouts, and complements this course rather than repeating it. You should know what a p-value is and be able to simulate from `rnorm()` and `rbinom()`.

## What you will be able to do

- Run an experiment end to end, from a question to a shipped decision
- Choose a randomisation unit and say what it costs you
- Pick the right test for a mean, a proportion or a rate, and name the assumption you lean on
- Explain type I error, type II error and power in terms of a design you simulated
- Compute power by simulating the test you will actually run
- Set a minimum detectable effect as a business decision and convert it to a sample size
- Size a test by hand in a meeting, then defend a duration the arithmetic alone will not give you
- Ramp exposure in phases that trade speed against risk deliberately
- Place a test in its own layer so the other hundred running cannot contaminate it
- Write an analysis plan that closes the degrees of freedom you would otherwise spend

Ready? [Begin with Lesson 1: An A/B test end to end](An-A-B-Test-End-to-End.html).
