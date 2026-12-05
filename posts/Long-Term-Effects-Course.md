---
title: "Long-Term Product Effects in R: An Interactive Course"
slug: "Long-Term-Effects-Course"
description: "Measure what a launch does after the first week: short versus long-term effects, novelty and primacy, surrogate metrics and the surrogate index, long-term holdouts, retention as survival, and cannibalisation."
keywords: "long-term treatment effects, novelty effect, primacy effect, surrogate metrics, surrogate index, long-term holdout, retention curve, survival analysis for retention, churn, cannibalisation, A/B testing long term"
mathjax: false
webr: false
date: "2026-11-26"
curriculum_id: "3.90.0"
post_type: "C"
sidebar_section: "Statistics"
sidebar_title: "Long Term Effects"
sidebar_order: "193"
---

# Long-Term Effects: A Hands-On Interactive Course

<p class="lead">A two-week experiment measures a two-week effect. Sometimes that is the answer, and sometimes it is the opposite of the answer: a change that lifts clicks this fortnight and costs retention next quarter will look like a win every single time you measure it the usual way.</p>

The course begins by enumerating the reasons short and long-term effects differ, because they are a short and knowable list rather than a mystery, and because the direction of the gap is usually predictable once you know which reason applies.

Novelty and primacy come next, and they are treated as the pair they are: one makes the first week too good and the other makes it too bad. Both are simulated, with the test that tells you which one you are looking at.

Then the two ways to measure a long-run effect without waiting a year. A surrogate index predicts the distant outcome from near-term signals, and the course states the validity conditions and then violates them so the estimate visibly breaks. A long-term holdout simply waits, and the lesson is honest about the revenue and the goodwill that costs.

It closes on two measurement ideas product teams reach for constantly and usually get wrong. Retention is a survival curve, with censoring and a hazard, and a single day-30 number hides the shape that decides the business. And cannibalisation, where a launch moves volume rather than creating it, needs a design that can tell the two apart.

Each lesson is a guided, interactive experience: you run real R in the page, drive live simulations, answer checkpoints as you go, and write code yourself. Nothing to install.

## What the course covers

### Lesson 1: Short-Term and Long-Term Treatment Effects

The reasons the two differ, enumerated rather than gestured at, and why the gap usually runs in a predictable direction.

[Start Lesson 1: Short-Term and Long-Term Treatment Effects](Short-Term-and-Long-Term-Treatment-Effects.html)

### Lesson 2: Novelty and Primacy Effects

The first week overstates in one direction and understates in the other. Both simulated, with the test that tells you which you have.

[Start Lesson 2: Novelty and Primacy Effects](Novelty-and-Primacy-Effects.html)

### Lesson 3: Surrogate Metrics and the Surrogate Index

Predicting a long-run outcome from short-run signals, the validity conditions, and the estimate visibly breaking when they fail.

[Start Lesson 3: Surrogate Metrics and the Surrogate Index](Surrogate-Metrics-and-the-Surrogate-Index.html)

### Lesson 4: Long-Term Holdouts

Holding a group back for months to measure the cumulative effect: what it buys, what it costs, and how long is long enough.

[Start Lesson 4: Long-Term Holdouts](Long-Term-Holdouts.html)

### Lesson 5: Retention Curves and Survival Analysis

Retention is a survival curve. Censoring, hazard, and why a single day-30 number hides the shape that decides the business.

[Start Lesson 5: Retention Curves and Survival Analysis](Retention-Curves-and-Survival-Analysis.html)

### Lesson 6: Cannibalisation

A launch that moves volume rather than creating it, and the design that tells the two apart.

[Start Lesson 6: Cannibalisation](Cannibalisation.html)

### Lesson 7: Quiz

Section quiz.

[Start Lesson 7: Quiz](Long-Term-Effects-Quiz.html)

## Who this is for

Anyone whose launches are judged on a two-week readout but lived with for years: product data scientists, growth teams and anyone who owns retention. [Survival and Event History Analysis](Survival-and-Event-History-Analysis-Course.html) goes much deeper on the time-to-event machinery this course uses for retention. You should be comfortable with a regression and a survival curve.

## What you will be able to do

- List the reasons a long-term effect differs from a short-term one, and predict the direction
- Tell a novelty effect from a primacy effect with a test rather than a guess
- Judge whether a surrogate metric is valid for the outcome you care about
- Design a long-term holdout and state what it costs
- Read retention as a survival curve rather than a single-day number
- Design a study that separates cannibalisation from genuine growth

Ready? [Begin with Lesson 1: Short-term and long-term treatment effects](Short-Term-and-Long-Term-Treatment-Effects.html).
