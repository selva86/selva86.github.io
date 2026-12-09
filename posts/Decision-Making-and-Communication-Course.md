---
title: "Turning Experiments into Decisions in R: An Interactive Course"
slug: "Decision-Making-and-Communication-Course"
description: "Learn to turn an experiment result into a decision somebody acts on: expected loss, Bayesian A/B testing, equivalence testing, the experiment readout, stakeholder communication, launch criteria, meta-analysis across experiments, and research ethics."
keywords: "expected loss, decision theory, Bayesian A/B testing, probability to beat control, equivalence testing, TOST, reporting a null result, experiment readout, stakeholder communication, launch criteria, meta-analysis, experimentation ethics, practical significance"
mathjax: false
webr: false
date: "2026-11-26"
curriculum_id: "3.100.0"
post_type: "C"
sidebar_section: "Statistics"
sidebar_title: "Decision Making and Communication"
sidebar_order: "188"
---

# Decision-Making and Communication: A Hands-On Interactive Course

<p class="lead">A result nobody acts on was not worth producing. The last mile of experimentation is a set of skills in its own right: framing a decision as a cost rather than a threshold, reporting a null honestly, and writing the thing up so that a product manager and an executive both take the same correct meaning from it.</p>

It begins by separating the two significances that get confused in every readout. A statistically significant result that is not worth shipping, and a non-significant one that is, shown with the effect size and the cost side by side so the distinction is arithmetic rather than rhetorical.

Then the reframe the course is built on. A ship decision is a loss function, not a threshold: the p-value is one input and the cost of being wrong in each direction is the rest. Bayesian A/B testing follows, computing the probability that B beats A, which is the quantity stakeholders have always believed a p-value gives them, with the prior made explicit rather than smuggled in.

Equivalence testing turns a null into a finding. Testing against a margin chosen in advance lets you report "no meaningful difference" as a result, which is both honest and far more useful to a roadmap than a shrug.

The rest is the craft of being believed. The structure of a readout and the one chart that earns its place. The same result told three ways without any audience being misled. What a trustworthy experiment review checks and in what order. What a hundred past experiments tell you that one cannot. And the ethics of running tests on people who did not volunteer, which is the lesson most curricula leave out.

Each lesson is a guided, interactive experience: you run real R in the page, drive live simulations, answer checkpoints as you go, and write code yourself. Nothing to install.

## What the course covers

### Lesson 1: Reading and Reporting an Effect Size

Absolute against relative lift, why the relative interval is not symmetric, and the standardised effect sizes that travel between metrics but mislead a product decision.

[Start Lesson 1: Reading and Reporting an Effect Size](Reading-and-Reporting-an-Effect-Size.html)

### Lesson 2: Statistical and Practical Significance

A significant result not worth shipping and a non-significant one that is, with the effect size and the cost side by side.

[Start Lesson 2: Statistical and Practical Significance](Statistical-and-Practical-Significance.html)

### Lesson 3: Decision Theory and Expected Loss

The decision written as a loss function, where the p-value is one input and the cost of being wrong in each direction is the rest.

[Start Lesson 3: Decision Theory and Expected Loss](Decision-Theory-and-Expected-Loss.html)

### Lesson 4: Bayesian A/B Testing

The probability that B beats A, which is the quantity stakeholders already believe a p-value gives them, computed properly with the prior made explicit.

[Start Lesson 4: Bayesian A/B Testing](Bayesian-A-B-Testing.html)

### Lesson 5: Equivalence Testing and How to Report a Null Result

Testing against a margin chosen in advance, so "no effect" becomes a finding you can report rather than a failure you bury.

[Start Lesson 5: Equivalence Testing and How to Report a Null Result](Equivalence-Testing-and-Reporting-a-Null.html)

### Lesson 6: The Experiment Readout

Its structure, the one chart that earns its place, the caveat that belongs and the three that do not.

[Start Lesson 6: The Experiment Readout](The-Experiment-Readout.html)

### Lesson 7: Communicating to Non-Technical Stakeholders

The same result told three ways, to an engineer, a product manager and an executive, without any of the three being misled.

[Start Lesson 7: Communicating to Non-Technical Stakeholders](Communicating-to-Non-Technical-Stakeholders.html)

### Lesson 8: Experiment Review and Launch Criteria

What a trustworthy review checks, in what order, and which failures should block a launch outright.

[Start Lesson 8: Experiment Review and Launch Criteria](Experiment-Review-and-Launch-Criteria.html)

### Lesson 9: Institutional Memory and Meta-Analysis

What a hundred past experiments tell you that one cannot: pooled effects, the win rate, and the prior it gives you.

[Start Lesson 9: Institutional Memory and Meta-Analysis](Institutional-Memory-and-Meta-Analysis.html)

### Lesson 10: Research Ethics in Product Experimentation

Consent, risk and reversibility, and the tests you should not run even though you can.

[Start Lesson 10: Research Ethics in Product Experimentation](Research-Ethics-in-Product-Experimentation.html)

### Lesson 11: Quiz

Section quiz.

[Start Lesson 11: Quiz](Decision-Making-Quiz.html)

## Who this is for

Anyone who has to convert evidence into a recommendation and then defend it: product data scientists, analytics leads, and anyone who presents experiment results to people who will not read the appendix. [Bayesian Data Analysis](Bayesian-Data-Analysis-Course.html) goes deeper on the posterior machinery this course uses lightly. You should be able to read a confidence interval and fit a simple model.

## What you will be able to do

- Report a lift as both an absolute and a relative effect, with an interval that is not symmetric
- Tell statistical significance from practical significance, with numbers
- Frame a ship decision as expected loss rather than a p-value threshold
- Compute the probability that the treatment beats control, and state your prior
- Run an equivalence test and report a null result as a finding
- Write an experiment readout with one chart and the caveats that belong
- Tell the same result to an engineer, a product manager and an executive
- Run an experiment review that blocks the launches that should be blocked
- Pool evidence across many past experiments into a prior worth holding
- Recognise an experiment that should not be run at all

Ready? [Begin with Lesson 1: Reading and reporting an effect size](Reading-and-Reporting-an-Effect-Size.html).
