---
title: "Multivariate Measurement and Missing Data Lesson 6: Missing-Data Mechanisms: MCAR, MAR, and MNAR"
catalog_blurb: "See how much bias MCAR, MAR and MNAR each cost a complete-case analysis."
description: "MCAR, MAR and MNAR are three reasons data can go missing. See how each one biases a complete-case mean differently, and why mean imputation does not fix it."
keywords: "MCAR, MAR, MNAR, missing data mechanisms, missing completely at random, missing at random, missing not at random, complete-case analysis, listwise deletion, mean imputation, Rubin missing data taxonomy, selection bias"
post_type: "LESSON"
curriculum_id: "4.150.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "6"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "Multiple-Imputation-Done-Properly.html"
course_prev: "Item-Response-Theory-and-the-Difficulty-of-a-Question.html"
---

=== step === cover
## Missing-Data Mechanisms: MCAR, MAR, and MNAR

Today let's understand the three different reasons a dataset can lose values, and why knowing which one happened matters more than knowing how many values are missing.

Here is the example we will use for the whole lesson. A clinic runs a 12-week weight-loss program with 300 patients. Every patient steps on a scale at the start, so baseline_weight_kg is known for all 300 of them.

At the end of the 12 weeks, each patient is supposed to come back for one more weigh-in, so the clinic can record how much weight they actually lost. But 81 of the 300 patients never come back for that final weigh-in.

The chart below plots every patient's baseline weight against whether they came back. A point at 1 means that patient's final weigh-in is missing. A point at 0 means it was recorded.

::widget chart-plotter {"data":[{"x":115.6,"y":0},{"x":86.5,"y":0},{"x":100.4,"y":0},{"x":104.5,"y":1},{"x":101.1,"y":0},{"x":93.4,"y":0},{"x":117.7,"y":0},{"x":93.6,"y":0},{"x":125.3,"y":1},{"x":94.1,"y":0},{"x":114.6,"y":0},{"x":129.3,"y":0},{"x":74.2,"y":1},{"x":90.8,"y":0},{"x":93.0,"y":0},{"x":104.5,"y":0},{"x":90.7,"y":1},{"x":55.2,"y":0},{"x":58.4,"y":1},{"x":114.8,"y":0},{"x":90.4,"y":0},{"x":68.3,"y":1},{"x":92.4,"y":0},{"x":113.2,"y":0},{"x":123.4,"y":0},{"x":88.5,"y":1},{"x":91.1,"y":0},{"x":68.6,"y":0},{"x":101.9,"y":1},{"x":85.4,"y":1},{"x":101.8,"y":0},{"x":105.6,"y":1},{"x":110.5,"y":0},{"x":85.9,"y":0},{"x":102.6,"y":0},{"x":69.2,"y":1},{"x":83.2,"y":1},{"x":82.2,"y":1},{"x":58.8,"y":1},{"x":95.5,"y":1},{"x":98.1,"y":1},{"x":89.6,"y":0},{"x":106.4,"y":0},{"x":84.1,"y":0},{"x":74.5,"y":0},{"x":101.5,"y":0},{"x":82.8,"y":0},{"x":116.7,"y":0},{"x":88.5,"y":0},{"x":104.8,"y":0},{"x":99.8,"y":0},{"x":83.2,"y":1},{"x":118.6,"y":0},{"x":104.6,"y":1},{"x":96.3,"y":0},{"x":99.1,"y":0},{"x":105.2,"y":0},{"x":96.3,"y":0},{"x":50.1,"y":0},{"x":99.3,"y":1},{"x":89.5,"y":0},{"x":97.8,"y":0},{"x":103.7,"y":1},{"x":116.0,"y":0},{"x":84.1,"y":1},{"x":114.5,"y":0},{"x":100.0,"y":0},{"x":110.6,"y":0},{"x":108.8,"y":0},{"x":105.8,"y":1},{"x":79.4,"y":0},{"x":93.6,"y":0},{"x":104.4,"y":0},{"x":80.7,"y":1},{"x":86.9,"y":0},{"x":103.7,"y":0},{"x":106.5,"y":0},{"x":102.0,"y":1},{"x":81.7,"y":0},{"x":78.5,"y":0},{"x":117.7,"y":0},{"x":98.9,"y":0},{"x":96.3,"y":0},{"x":93.2,"y":0},{"x":77.1,"y":1},{"x":104.2,"y":0},{"x":91.7,"y":0},{"x":92.3,"y":0},{"x":109.0,"y":0},{"x":107.3,"y":0},{"x":115.9,"y":0},{"x":87.9,"y":1},{"x":104.8,"y":0},{"x":115.9,"y":0},{"x":78.3,"y":0},{"x":82.1,"y":0},{"x":78.0,"y":1},{"x":73.1,"y":0},{"x":96.2,"y":0},{"x":104.8,"y":0},{"x":113.0,"y":0},{"x":110.7,"y":1},{"x":80.0,"y":1},{"x":122.7,"y":0},{"x":85.0,"y":0},{"x":96.6,"y":0},{"x":88.7,"y":0},{"x":93.2,"y":0},{"x":97.8,"y":0},{"x":96.8,"y":0},{"x":94.6,"y":1},{"x":96.6,"y":0},{"x":87.7,"y":0},{"x":87.4,"y":1},{"x":70.1,"y":0},{"x":89.3,"y":0},{"x":87.3,"y":0},{"x":135.5,"y":0},{"x":74.6,"y":0},{"x":97.1,"y":0},{"x":72.6,"y":0},{"x":72.9,"y":0},{"x":96.9,"y":0},{"x":80.1,"y":1},{"x":95.0,"y":0},{"x":88.6,"y":1},{"x":85.8,"y":0},{"x":64.6,"y":1},{"x":76.6,"y":0},{"x":97.7,"y":0},{"x":103.5,"y":0},{"x":87.6,"y":0},{"x":95.0,"y":1},{"x":111.8,"y":0},{"x":116.6,"y":0},{"x":78.5,"y":0},{"x":93.2,"y":1},{"x":113.0,"y":0},{"x":88.0,"y":0},{"x":94.2,"y":0},{"x":93.7,"y":0},{"x":81.7,"y":0},{"x":88.3,"y":0},{"x":94.6,"y":0},{"x":88.8,"y":0},{"x":111.7,"y":0},{"x":87.8,"y":1},{"x":88.5,"y":0},{"x":105.5,"y":1},{"x":79.2,"y":0},{"x":94.4,"y":0},{"x":71.7,"y":1},{"x":112.5,"y":0},{"x":90.9,"y":1},{"x":88.0,"y":0},{"x":76.4,"y":0},{"x":94.9,"y":0},{"x":83.0,"y":0},{"x":87.0,"y":0},{"x":114.3,"y":0},{"x":92.4,"y":0},{"x":78.9,"y":0},{"x":97.4,"y":0},{"x":89.6,"y":0},{"x":103.9,"y":1},{"x":116.5,"y":0},{"x":80.1,"y":0},{"x":101.8,"y":0},{"x":96.3,"y":1},{"x":108.4,"y":0},{"x":91.6,"y":1},{"x":107.5,"y":1},{"x":68.8,"y":0},{"x":120.3,"y":1},{"x":108.0,"y":1},{"x":92.7,"y":0},{"x":73.3,"y":0},{"x":104.6,"y":0},{"x":102.2,"y":0},{"x":94.9,"y":0},{"x":97.3,"y":1},{"x":86.2,"y":1},{"x":100.5,"y":1},{"x":99.4,"y":1},{"x":90.8,"y":0},{"x":75.0,"y":0},{"x":105.5,"y":0},{"x":103.3,"y":0},{"x":82.5,"y":1},{"x":71.1,"y":0},{"x":98.1,"y":0},{"x":89.8,"y":1},{"x":98.8,"y":0},{"x":75.6,"y":0},{"x":80.6,"y":0},{"x":111.3,"y":0},{"x":101.1,"y":0},{"x":103.8,"y":1},{"x":122.2,"y":0},{"x":96.9,"y":1},{"x":65.0,"y":1},{"x":100.0,"y":0},{"x":112.6,"y":0},{"x":125.9,"y":0},{"x":74.3,"y":0},{"x":77.7,"y":1},{"x":84.4,"y":0},{"x":79.2,"y":0},{"x":85.3,"y":1},{"x":92.2,"y":0},{"x":77.0,"y":0},{"x":125.6,"y":0},{"x":96.6,"y":1},{"x":93.7,"y":0},{"x":102.4,"y":0},{"x":95.6,"y":0},{"x":93.0,"y":1},{"x":117.2,"y":0},{"x":91.7,"y":0},{"x":75.7,"y":1},{"x":100.8,"y":0},{"x":89.7,"y":0},{"x":87.2,"y":0},{"x":79.0,"y":0},{"x":101.4,"y":0},{"x":92.4,"y":0},{"x":102.7,"y":1},{"x":91.5,"y":0},{"x":85.1,"y":0},{"x":113.8,"y":0},{"x":90.9,"y":1},{"x":109.2,"y":0},{"x":77.0,"y":0},{"x":88.0,"y":0},{"x":91.0,"y":0},{"x":89.1,"y":0},{"x":115.2,"y":0},{"x":94.7,"y":0},{"x":98.7,"y":0},{"x":80.9,"y":1},{"x":84.1,"y":1},{"x":110.0,"y":0},{"x":113.9,"y":0},{"x":113.7,"y":0},{"x":74.3,"y":1},{"x":125.7,"y":0},{"x":110.3,"y":1},{"x":94.6,"y":0},{"x":105.6,"y":0},{"x":80.4,"y":0},{"x":78.6,"y":1},{"x":95.7,"y":0},{"x":77.0,"y":0},{"x":97.9,"y":0},{"x":114.5,"y":0},{"x":79.5,"y":0},{"x":83.9,"y":0},{"x":95.7,"y":1},{"x":79.7,"y":0},{"x":89.3,"y":1},{"x":108.1,"y":0},{"x":109.5,"y":0},{"x":100.8,"y":0},{"x":67.2,"y":0},{"x":94.2,"y":1},{"x":111.0,"y":0},{"x":107.2,"y":0},{"x":92.1,"y":0},{"x":54.5,"y":1},{"x":95.9,"y":1},{"x":103.6,"y":0},{"x":95.7,"y":0},{"x":97.4,"y":0},{"x":101.5,"y":1},{"x":89.1,"y":0},{"x":114.6,"y":0},{"x":102.1,"y":0},{"x":76.4,"y":1},{"x":115.7,"y":0},{"x":113.1,"y":0},{"x":107.4,"y":0},{"x":70.1,"y":1},{"x":86.5,"y":1},{"x":104.5,"y":0},{"x":95.7,"y":0},{"x":100.2,"y":1},{"x":131.9,"y":0},{"x":82.7,"y":1},{"x":63.3,"y":1},{"x":99.1,"y":0},{"x":84.7,"y":1},{"x":101.7,"y":0},{"x":82.8,"y":0},{"x":128.2,"y":0},{"x":93.1,"y":0},{"x":87.8,"y":0},{"x":92.5,"y":0},{"x":107.9,"y":0},{"x":96.5,"y":1},{"x":70.6,"y":0}],"geoms":["point"],"x":"baseline weight (kg)","y":"missing (1) or observed (0)","code":{"point":"ggplot(patients, aes(x = baseline_weight_kg, y = missing)) +\n  geom_point(alpha = 0.5)"}}

Eighty-one patients sit up at 1. Look at where they fall along the x-axis: some light, some heavy, spread across the whole range, but maybe not quite evenly. Why did these particular 81 not come back, and not some other 81? That question has three different answers, and as you will see, they do not all cost you the same.

=== step === widget
## Three reasons a value can be missing

There are exactly three reasons a value can go missing, and statisticians have a name for each one. The name describes what the missingness depends on, nothing more.

The first reason is nothing at all. A lab misplaces a form, a courier loses a sample, a server drops a row. The chance a value is missing has nothing to do with the patient's weight, their progress, or anything else. Statisticians call this **MCAR**, missing completely at random.

The second reason is something you already measured. Heavier patients might find a 12-week program harder to stick with and drop out more often, regardless of how much weight they are actually losing. The missingness depends on baseline_weight_kg, a column you already have, in full, for everyone.

Statisticians call this **MAR**, missing at random. The name is a little misleading: it does not mean "missing for no reason." It means the reason is written down somewhere else in your data.

The third reason is the value itself. Patients who are losing the least weight may feel discouraged and skip the final weigh-in precisely because the number would be disappointing. Here the missingness depends on true_loss_kg, the very column with the hole in it. Statisticians call this **MNAR**, missing not at random.

The chart below shows all three side by side. It takes the same 60 patients and plots their baseline weight under each mechanism, colored by which one applies. Toggle to the histogram view to see how each mechanism spreads its missing patients across baseline weight differently.

::widget chart-plotter {"data":[{"x":100.4,"y":0,"fill":"MCAR"},{"x":93.4,"y":1,"fill":"MCAR"},{"x":94.1,"y":0,"fill":"MCAR"},{"x":55.2,"y":0,"fill":"MCAR"},{"x":90.4,"y":0,"fill":"MCAR"},{"x":68.3,"y":0,"fill":"MCAR"},{"x":101.8,"y":1,"fill":"MCAR"},{"x":105.6,"y":0,"fill":"MCAR"},{"x":95.5,"y":0,"fill":"MCAR"},{"x":98.1,"y":1,"fill":"MCAR"},{"x":96.3,"y":0,"fill":"MCAR"},{"x":99.1,"y":0,"fill":"MCAR"},{"x":50.1,"y":0,"fill":"MCAR"},{"x":116.0,"y":0,"fill":"MCAR"},{"x":93.6,"y":1,"fill":"MCAR"},{"x":80.7,"y":0,"fill":"MCAR"},{"x":92.3,"y":0,"fill":"MCAR"},{"x":107.3,"y":0,"fill":"MCAR"},{"x":104.8,"y":0,"fill":"MCAR"},{"x":104.8,"y":0,"fill":"MCAR"},{"x":80.0,"y":0,"fill":"MCAR"},{"x":97.8,"y":1,"fill":"MCAR"},{"x":87.4,"y":0,"fill":"MCAR"},{"x":135.5,"y":0,"fill":"MCAR"},{"x":72.6,"y":0,"fill":"MCAR"},{"x":80.1,"y":1,"fill":"MCAR"},{"x":111.8,"y":1,"fill":"MCAR"},{"x":79.2,"y":0,"fill":"MCAR"},{"x":116.5,"y":0,"fill":"MCAR"},{"x":80.1,"y":0,"fill":"MCAR"},{"x":101.8,"y":0,"fill":"MCAR"},{"x":91.6,"y":0,"fill":"MCAR"},{"x":107.5,"y":0,"fill":"MCAR"},{"x":120.3,"y":0,"fill":"MCAR"},{"x":104.6,"y":0,"fill":"MCAR"},{"x":97.3,"y":0,"fill":"MCAR"},{"x":75.0,"y":0,"fill":"MCAR"},{"x":105.5,"y":0,"fill":"MCAR"},{"x":75.6,"y":0,"fill":"MCAR"},{"x":80.6,"y":0,"fill":"MCAR"},{"x":84.4,"y":0,"fill":"MCAR"},{"x":102.4,"y":0,"fill":"MCAR"},{"x":117.2,"y":0,"fill":"MCAR"},{"x":89.7,"y":0,"fill":"MCAR"},{"x":77.0,"y":1,"fill":"MCAR"},{"x":80.9,"y":0,"fill":"MCAR"},{"x":125.7,"y":0,"fill":"MCAR"},{"x":94.6,"y":1,"fill":"MCAR"},{"x":105.6,"y":0,"fill":"MCAR"},{"x":67.2,"y":0,"fill":"MCAR"},{"x":92.1,"y":0,"fill":"MCAR"},{"x":103.6,"y":1,"fill":"MCAR"},{"x":95.7,"y":0,"fill":"MCAR"},{"x":101.5,"y":1,"fill":"MCAR"},{"x":115.7,"y":0,"fill":"MCAR"},{"x":113.1,"y":1,"fill":"MCAR"},{"x":70.1,"y":1,"fill":"MCAR"},{"x":131.9,"y":0,"fill":"MCAR"},{"x":82.8,"y":0,"fill":"MCAR"},{"x":107.9,"y":1,"fill":"MCAR"},{"x":100.4,"y":0,"fill":"MAR"},{"x":93.4,"y":0,"fill":"MAR"},{"x":94.1,"y":0,"fill":"MAR"},{"x":55.2,"y":0,"fill":"MAR"},{"x":90.4,"y":0,"fill":"MAR"},{"x":68.3,"y":0,"fill":"MAR"},{"x":101.8,"y":0,"fill":"MAR"},{"x":105.6,"y":1,"fill":"MAR"},{"x":95.5,"y":0,"fill":"MAR"},{"x":98.1,"y":1,"fill":"MAR"},{"x":96.3,"y":0,"fill":"MAR"},{"x":99.1,"y":1,"fill":"MAR"},{"x":50.1,"y":0,"fill":"MAR"},{"x":116.0,"y":1,"fill":"MAR"},{"x":93.6,"y":1,"fill":"MAR"},{"x":80.7,"y":0,"fill":"MAR"},{"x":92.3,"y":0,"fill":"MAR"},{"x":107.3,"y":1,"fill":"MAR"},{"x":104.8,"y":0,"fill":"MAR"},{"x":104.8,"y":1,"fill":"MAR"},{"x":80.0,"y":0,"fill":"MAR"},{"x":97.8,"y":0,"fill":"MAR"},{"x":87.4,"y":1,"fill":"MAR"},{"x":135.5,"y":1,"fill":"MAR"},{"x":72.6,"y":0,"fill":"MAR"},{"x":80.1,"y":0,"fill":"MAR"},{"x":111.8,"y":1,"fill":"MAR"},{"x":79.2,"y":0,"fill":"MAR"},{"x":116.5,"y":1,"fill":"MAR"},{"x":80.1,"y":0,"fill":"MAR"},{"x":101.8,"y":0,"fill":"MAR"},{"x":91.6,"y":0,"fill":"MAR"},{"x":107.5,"y":1,"fill":"MAR"},{"x":120.3,"y":1,"fill":"MAR"},{"x":104.6,"y":0,"fill":"MAR"},{"x":97.3,"y":1,"fill":"MAR"},{"x":75.0,"y":0,"fill":"MAR"},{"x":105.5,"y":0,"fill":"MAR"},{"x":75.6,"y":0,"fill":"MAR"},{"x":80.6,"y":0,"fill":"MAR"},{"x":84.4,"y":0,"fill":"MAR"},{"x":102.4,"y":0,"fill":"MAR"},{"x":117.2,"y":1,"fill":"MAR"},{"x":89.7,"y":0,"fill":"MAR"},{"x":77.0,"y":0,"fill":"MAR"},{"x":80.9,"y":0,"fill":"MAR"},{"x":125.7,"y":1,"fill":"MAR"},{"x":94.6,"y":0,"fill":"MAR"},{"x":105.6,"y":1,"fill":"MAR"},{"x":67.2,"y":0,"fill":"MAR"},{"x":92.1,"y":0,"fill":"MAR"},{"x":103.6,"y":1,"fill":"MAR"},{"x":95.7,"y":0,"fill":"MAR"},{"x":101.5,"y":1,"fill":"MAR"},{"x":115.7,"y":0,"fill":"MAR"},{"x":113.1,"y":1,"fill":"MAR"},{"x":70.1,"y":0,"fill":"MAR"},{"x":131.9,"y":1,"fill":"MAR"},{"x":82.8,"y":0,"fill":"MAR"},{"x":107.9,"y":1,"fill":"MAR"},{"x":100.4,"y":0,"fill":"MNAR"},{"x":93.4,"y":0,"fill":"MNAR"},{"x":94.1,"y":0,"fill":"MNAR"},{"x":55.2,"y":0,"fill":"MNAR"},{"x":90.4,"y":0,"fill":"MNAR"},{"x":68.3,"y":1,"fill":"MNAR"},{"x":101.8,"y":0,"fill":"MNAR"},{"x":105.6,"y":1,"fill":"MNAR"},{"x":95.5,"y":1,"fill":"MNAR"},{"x":98.1,"y":1,"fill":"MNAR"},{"x":96.3,"y":0,"fill":"MNAR"},{"x":99.1,"y":0,"fill":"MNAR"},{"x":50.1,"y":0,"fill":"MNAR"},{"x":116.0,"y":0,"fill":"MNAR"},{"x":93.6,"y":0,"fill":"MNAR"},{"x":80.7,"y":1,"fill":"MNAR"},{"x":92.3,"y":0,"fill":"MNAR"},{"x":107.3,"y":0,"fill":"MNAR"},{"x":104.8,"y":0,"fill":"MNAR"},{"x":104.8,"y":0,"fill":"MNAR"},{"x":80.0,"y":1,"fill":"MNAR"},{"x":97.8,"y":0,"fill":"MNAR"},{"x":87.4,"y":1,"fill":"MNAR"},{"x":135.5,"y":0,"fill":"MNAR"},{"x":72.6,"y":0,"fill":"MNAR"},{"x":80.1,"y":1,"fill":"MNAR"},{"x":111.8,"y":0,"fill":"MNAR"},{"x":79.2,"y":0,"fill":"MNAR"},{"x":116.5,"y":0,"fill":"MNAR"},{"x":80.1,"y":0,"fill":"MNAR"},{"x":101.8,"y":0,"fill":"MNAR"},{"x":91.6,"y":1,"fill":"MNAR"},{"x":107.5,"y":1,"fill":"MNAR"},{"x":120.3,"y":1,"fill":"MNAR"},{"x":104.6,"y":0,"fill":"MNAR"},{"x":97.3,"y":1,"fill":"MNAR"},{"x":75.0,"y":0,"fill":"MNAR"},{"x":105.5,"y":0,"fill":"MNAR"},{"x":75.6,"y":0,"fill":"MNAR"},{"x":80.6,"y":0,"fill":"MNAR"},{"x":84.4,"y":0,"fill":"MNAR"},{"x":102.4,"y":0,"fill":"MNAR"},{"x":117.2,"y":0,"fill":"MNAR"},{"x":89.7,"y":0,"fill":"MNAR"},{"x":77.0,"y":0,"fill":"MNAR"},{"x":80.9,"y":1,"fill":"MNAR"},{"x":125.7,"y":0,"fill":"MNAR"},{"x":94.6,"y":0,"fill":"MNAR"},{"x":105.6,"y":0,"fill":"MNAR"},{"x":67.2,"y":0,"fill":"MNAR"},{"x":92.1,"y":0,"fill":"MNAR"},{"x":103.6,"y":0,"fill":"MNAR"},{"x":95.7,"y":0,"fill":"MNAR"},{"x":101.5,"y":1,"fill":"MNAR"},{"x":115.7,"y":0,"fill":"MNAR"},{"x":113.1,"y":0,"fill":"MNAR"},{"x":70.1,"y":1,"fill":"MNAR"},{"x":131.9,"y":0,"fill":"MNAR"},{"x":82.8,"y":0,"fill":"MNAR"},{"x":107.9,"y":0,"fill":"MNAR"}],"geoms":["point","histogram"],"x":"baseline weight (kg)","y":"missing (1) or observed (0)","code":{"point":"ggplot(patients, aes(x = baseline_weight_kg, y = missing, color = mechanism)) +\n  geom_point(size = 2)","histogram":"ggplot(patients, aes(x = baseline_weight_kg, fill = mechanism)) +\n  geom_histogram(position = \"identity\", alpha = 0.5, bins = 15)"}}

Under MCAR, the missing points scatter evenly across the whole weight range, because nothing about the weight picked them out. Under MAR, they lean toward the heavier end, because baseline weight is literally the variable driving the dropout. Under MNAR, they follow a pattern too, but a weaker one that leans the other way, because nothing in the MNAR rule looks at baseline weight directly: it only looks at the loss, which happens to be related to baseline weight. You will see exactly how related in a few minutes.

=== step === quiz
## Quick check: name the mechanism

A separate clinical trial includes a follow-up blood draw at the end of the study. Younger patients skip that blood draw more often than older patients, regardless of what the result would have shown. Which mechanism is this?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- MCAR, because there is no reason a blood draw should ever be skipped ::no
- MAR, because the missingness depends on age, something already recorded for every patient ::ok Right. Age is recorded for every patient, including the ones who skipped the draw, so once you know age, whether the draw happened has nothing left to do with the result it would have shown. That is exactly what MAR means.
- MNAR, because it is the younger patients who are skipping it ::no Not quite. The missingness here tracks age, something already written down for every patient, not the blood result itself. That makes it MAR: missing at random, conditional on an observed variable. MCAR would need no reason at all, and MNAR would need the unobserved result itself to be doing the driving.

=== step === concept
## One dataset, three missing versions

Before building the three mechanisms, start with the complete truth: what every patient's weight loss actually was, if nobody had skipped a single weigh-in.

Simulate baseline weight and true weight loss for all 300 patients.

```r
# Simulate baseline weight and true weight loss for all 300 patients
set.seed(42)
baseline_weight_kg <- rnorm(300, mean = 95, sd = 15)
true_loss_kg <- 2 + 0.05 * baseline_weight_kg + rnorm(300, mean = 0, sd = 2.5)
mean(true_loss_kg)
sd(true_loss_kg)
#> [1] 6.66489
#> [1] 2.5979
```

`rnorm(300, mean = 95, sd = 15)` draws 300 baseline weights from a normal distribution centered at 95 kg. `true_loss_kg` is built so that heavier patients tend to lose a little more weight, through the `0.05 * baseline_weight_kg` term, plus some random noise on top. Across all 300 patients, the true mean weight loss is 6.66 kg, with a standard deviation of 2.60 kg.

This is the dataset nobody in real life ever gets to see complete, because real studies have dropouts. From here, the same 300 true values will go missing three separate ways, one mechanism at a time, so you can compare the exact same analysis against the exact same truth every time.

=== step === concept
## Complete-case analysis under MCAR

Start with the easiest case. Under MCAR, whether a value is missing has nothing to do with anything, not the baseline weight and not the loss itself. Simulate that by giving every patient an independent 30% chance of missing their final weigh-in.

```r
# Give every patient an independent chance of missing the final weigh-in
miss_mcar <- rbinom(300, 1, 0.3) == 1
mean(miss_mcar)
mean(true_loss_kg[!miss_mcar])
#> [1] 0.2833333
#> [1] 6.700796
```

`rbinom(300, 1, 0.3)` flips 300 independent coins, each one landing missing with probability 0.3. This particular draw happened to miss 28.3% of patients, 85 of the 300. A **complete-case analysis** simply drops every patient with a missing value and averages what is left: `true_loss_kg[!miss_mcar]` keeps only the 215 patients who returned.

The complete-case mean comes out to 6.70 kg, against a true mean of 6.66 kg. That 0.04 kg gap is not a problem. It is just sampling noise, the same kind of wobble you would get from averaging any random 215 patients out of 300. Under MCAR, dropping the missing patients costs you precision, since you now have fewer patients to average over, but it does not cost you accuracy.

=== step === concept
## What MAR costs a complete-case analysis

Now make missingness depend on something you can see: baseline weight. Heavier patients are more likely to drop out of the program before the final weigh-in.

```r
# Give heavier patients a higher chance of missing the final weigh-in
miss_mar <- rbinom(300, 1, plogis(-1.10 + 0.09 * (baseline_weight_kg - 95))) == 1
mean(miss_mar)
mean(baseline_weight_kg)
mean(baseline_weight_kg[!miss_mar])
mean(true_loss_kg[!miss_mar])
#> [1] 0.31
#> [1] 94.67331
#> [1] 89.87914
#> [1] 6.432029
```

`plogis()` turns a number into a probability between 0 and 1. Here, the probability of missing rises as baseline_weight_kg climbs above 95 kg, so heavier patients are more likely to drop out. This draw lost 31% of patients, 93 of the 300.

Look at the two baseline-weight means. Across all 300 patients, the average baseline weight is 94.67 kg. But among the 207 patients who stayed in the study, it drops to 89.88 kg: the heavier patients, the ones more likely to miss their final weigh-in, are underrepresented in what is left.

Since true_loss_kg was built so that heavier patients lose slightly more weight, a sample that skews lighter also skews toward smaller losses. The complete-case mean comes out to 6.43 kg against a true 6.66 kg, a bias of -0.23 kg. That is a real, moderate bias, and it comes entirely from the dropout rule, not from anything wrong with the measurement itself.

=== step === concept
## Why MNAR is the one that really hurts

The last mechanism makes missingness depend on the value that is actually missing: the weight loss itself. Patients who lost the least weight are the ones most likely to skip the final weigh-in, perhaps because a disappointing number is not one they want recorded.

```r
# Give patients who lost the least weight a higher chance of missing the weigh-in
miss_mnar <- rbinom(300, 1, plogis(-1.16 - 0.55 * (true_loss_kg - mean(true_loss_kg)))) == 1
mean(miss_mnar)
mean(true_loss_kg[!miss_mnar])
#> [1] 0.27
#> [1] 7.401821
```

This time the probability of missing falls as true_loss_kg rises above its own mean, so the lowest losers are the ones who go missing most. This draw lost 27% of patients, 81 of the 300.

The complete-case mean comes out to 7.40 kg against a true 6.66 kg, a bias of +0.74 kg, more than three times the size of MAR's bias, and in the opposite direction. Under MAR, the remaining sample skewed toward smaller losses. Under MNAR, it skews toward bigger ones, because the patients doing the worst are exactly the ones who left. This is the mechanism that does the most damage, and it is also the one a complete-case analysis has no way to detect, because the one piece of information that would explain the gap is the very piece that is missing.

=== step === concept
## Does mean imputation fix MNAR's bias?

A common instinct, when 81 values are missing, is to fill them in rather than drop them. The simplest version of this is **mean imputation**: replace every missing value with the average of the ones you do have. Does that fix MNAR's bias?

```r
# Compare the spread of deletion (219 real values) against imputation
# (300 values, 81 of them a repeated constant)
deletion_sd <- sd(true_loss_kg[!miss_mnar])
deletion_n  <- sum(!miss_mnar)
deletion_se <- deletion_sd / sqrt(deletion_n)

loss_mnar_imputed <- true_loss_kg
loss_mnar_imputed[miss_mnar] <- mean(true_loss_kg[!miss_mnar])
imputed_sd <- sd(loss_mnar_imputed)
imputed_se <- imputed_sd / sqrt(length(loss_mnar_imputed))

c(deletion_sd = deletion_sd, deletion_se = deletion_se,
  imputed_sd = imputed_sd, imputed_se = imputed_se)
#> deletion_sd deletion_se  imputed_sd  imputed_se 
#>   2.4359640   0.1646072   2.0800008   0.1200889 
```

The mean itself cannot move: filling every missing slot with the observed mean, 7.40 kg, just adds 81 copies of a number already equal to that average, so the overall mean of all 300 values stays exactly 7.40 kg. Mean imputation carries forward the entire bias from complete-case deletion. It has not fixed anything.

But look at what else changed. The **standard deviation** dropped from 2.44 kg (the 219 real observations) to 2.08 kg (all 300 values, 81 of them a repeated constant), because a value that never varies pulls the spread down. The **standard error**, the standard deviation divided by the square root of the sample size, fell even further, from 0.165 to 0.12, because the sample size in that denominator jumped from 219 to 300 on top of the smaller standard deviation.

```r
# Test both the deletion mean and the imputed mean against the true mean
t.test(true_loss_kg[!miss_mnar], mu = mean(true_loss_kg))
#> 
#> 	One Sample t-test
#> 
#> data:  true_loss_kg[!miss_mnar]
#> t = 4.4769, df = 218, p-value = 1.221e-05
#> alternative hypothesis: true mean is not equal to 6.66489
#> 95 percent confidence interval:
#>  7.077396 7.726247
#> sample estimates:
#> mean of x 
#>  7.401821 

t.test(loss_mnar_imputed, mu = mean(true_loss_kg))
#> 
#> 	One Sample t-test
#> 
#> data:  loss_mnar_imputed
#> t = 6.1365, df = 299, p-value = 2.672e-09
#> alternative hypothesis: true mean is not equal to 6.66489
#> 95 percent confidence interval:
#>  7.165495 7.638148
#> sample estimates:
#> mean of x 
#>  7.401821 
```

Both tests are checking the exact same wrong number, 7.40 kg, against the true 6.66 kg. Deletion reports t = 4.48. Imputation reports t = 6.14, with a p-value nearly four orders of magnitude smaller.

The imputed version looks far more certain, even though it is exactly as wrong as the deleted one. Mean imputation did not just fail to fix the bias, it manufactured false confidence on top of it, by treating 81 guesses as if they were 81 real measurements.

=== step === widget
## Comparing all three against the truth

Put all three mechanisms next to the truth and the difference is easy to see at a glance.

::widget chart-plotter {"data":[{"x":"Full data","y":6.66},{"x":"MCAR","y":6.70},{"x":"MAR","y":6.43},{"x":"MNAR","y":7.40}],"geoms":["bar"],"x":"dataset","y":"mean weight lost (kg)"}

MCAR sits almost exactly on the true 6.66 kg. MAR undershoots it. MNAR overshoots it by the widest margin of the three, and in the opposite direction from MAR. The size and the direction of the bias both depend on which mechanism produced the missing data, not on how much data is missing: MCAR, MAR and MNAR lost 28%, 31% and 27% of patients respectively, almost the same amount, with very different consequences.

=== step === concept
## Can you tell MAR from MNAR by looking at the data?

MAR and MNAR both did real damage to the complete-case mean. A natural next question: can you tell which one you are dealing with just by inspecting the data you have?

```r
# Correlate baseline weight with each missingness indicator
cor(baseline_weight_kg, as.numeric(miss_mcar))
cor(baseline_weight_kg, as.numeric(miss_mar))
cor(baseline_weight_kg, as.numeric(miss_mnar))
#> [1] 0.05278355
#> [1] 0.483793
#> [1] -0.2192776
```

MCAR shows almost no correlation, 0.05, exactly as expected: nothing about baseline weight should predict missingness when the dropout is pure chance. MAR shows a strong correlation, 0.48, because baseline weight is literally what drives its missingness. But MNAR also shows a correlation with baseline weight, -0.22, even though baseline weight plays no direct role in the MNAR rule at all. It shows up only because true_loss_kg, the thing that actually drives MNAR missingness, is itself correlated with baseline weight.

This is the uncomfortable part. A correlation between missingness and something you observed turns up under MAR and under MNAR alike, for completely different reasons.

Seeing that correlation tells you the missingness is not pure chance, but it cannot tell you whether the real driver is the observed variable itself, which is MAR, or an unobserved one that happens to be related to it, which is MNAR.

Telling the two apart needs an argument about where the missingness plausibly comes from: is it more believable that heavier patients drop out, or that patients who lost less weight drop out? Either story would produce a correlation like the ones above. The data alone cannot settle it.

=== step === quiz
## Quick check: mechanism and direction

A website collects a satisfaction rating after checkout, but customers who had a bad experience are the ones most likely to leave without rating anything. Which of these correctly names the mechanism and predicts the direction of the bias in the average rating?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- MNAR; the average rating will be biased too high, because the worst experiences are the ones going unrated ::ok Right. The rating is missing exactly when the experience was bad enough to make the customer leave without rating it, so the ratings you do have skew toward the better experiences. That pulls the average up, and it depends on the unobserved rating itself, which makes it MNAR.
- MNAR; the average rating will stay unbiased, because too few customers skip the rating for it to matter ::no
- MNAR; the average rating will be biased too low, because satisfied customers do not bother leaving a rating ::no Not quite. The customers going missing here are the ones with bad experiences, not the satisfied ones, so the ratings left behind skew toward the better experiences, pulling the average up rather than down or leaving it alone. The mechanism is MNAR, because missingness depends on the unobserved rating itself, and the direction follows from which customers are actually the ones disappearing.

=== step === tryit
## Your turn: compute the complete-case mean

Here are 20 customer satisfaction scores on a 1-to-5 scale. The true mean across all 20, before anything went missing, was 3.65. But scores below 4 were never recorded, the same mechanism you just read about: the worse the experience, the less likely it is to show up.

```r
# scores holds 20 satisfaction scores, with NA wherever a score
# below 4 was never recorded.
# Compute the mean of the scores that were actually recorded.
scores <- c(5, 4, NA, 5, NA, 4, 5, NA, NA, 4, 5, NA, 4, 5, NA, 4, 5, NA, 4, NA)
```
::check {"regex": "na\\.rm\\s*=\\s*TRUE", "gate": true, "difficulty": "intermediate", "ok": "Right: 4.5 against a true mean of 3.65. Dropping the NAs did not just lose precision here, it pulled the average up by 0.85, because the scores that are missing are exactly the low ones.", "no": "mean() returns NA whenever any value in the vector is NA. Add na.rm = TRUE to the call so R skips the missing values and averages what is left: mean(scores, na.rm = TRUE)."}
::solution
```r
# Skip the NAs and average the scores that were actually recorded
mean(scores, na.rm = TRUE)
#> [1] 4.5
```

4.5 against a true mean of 3.65. That is a complete-case bias of 0.85, in the same direction and for the same reason as the weight-loss example: the values doing the hiding are the low ones, so what is left behind reads better than the truth.

=== step === concept
## References

::prose-only the point is already made in numbers; references point to the sources for the taxonomy and for imputation's hazards

- Rubin, D. B. (1976). [Inference and missing data](https://doi.org/10.1093/biomet/63.3.581). Biometrika, 63(3), 581-592. The paper that first defined MCAR, MAR and MNAR.
- Little, R. J. A., and Rubin, D. B. (2019). Statistical Analysis with Missing Data (3rd ed.). Wiley. The standard reference text for the whole taxonomy and what to do about each mechanism.
- Enders, C. K. (2010). Applied Missing Data Analysis. Guilford Press. A practitioner-level treatment with worked examples close to the ones in this lesson.
- Schafer, J. L., and Graham, J. W. (2002). [Missing data: our view of the state of the art](https://doi.org/10.1037/1082-989X.7.2.147). Psychological Methods, 7(2), 147-177. Includes the evidence behind why mean imputation understates uncertainty.
- Van Buuren, S. (2018). [Flexible Imputation of Missing Data](https://doi.org/10.1201/9780429492259) (2nd ed.). CRC Press. The standard modern reference for multiple imputation.

=== step === complete
## What you can now do with a dataset that has gaps

You now have a name for every way a value can go missing, and you have seen what each one actually costs.

- **MCAR**: missing for no reason connected to anything. A complete-case analysis loses precision, not accuracy. The weight-loss mean came out at 6.70 kg against a true 6.66 kg, well within noise.
- **MAR**: missing for a reason you already recorded. A complete-case analysis carries a real, moderate bias. The mean came out at 6.43 kg, a bias of -0.23 kg, because the dropout rule correlated with baseline weight, and baseline weight correlated with the outcome.
- **MNAR**: missing for the value itself. A complete-case analysis can be badly wrong, and in either direction. The mean came out at 7.40 kg, a bias of +0.74 kg, more than three times MAR's size.
- Filling the gaps with the observed mean does not fix an MNAR bias. It keeps the bias exactly as it was, 7.40 kg either way, and shrinks the standard error enough to turn t = 4.48 into t = 6.14, manufacturing confidence in a number that is still wrong.
- MAR and MNAR can leave the same kind of fingerprint, a correlation between missingness and something you observed, for different underlying reasons. Naming the mechanism correctly is an argument about where the missingness plausibly comes from, not something the data alone can prove.

Next time a dataset has gaps in it, the first question is not how many values are missing. It is why.
