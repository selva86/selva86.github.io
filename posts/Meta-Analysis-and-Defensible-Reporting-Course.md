---
title: "Meta-Analysis and Defensible Reporting in R: An Interactive Course"
slug: "Meta-Analysis-and-Defensible-Reporting-Course"
description: "Learn meta-analysis and research integrity in R across ten interactive lessons: effect sizes on a common scale, fixed and random effects pooling, heterogeneity and meta-regression, forest and funnel plots, publication bias, the garden of forking paths, pre-registration, reproducible manuscripts, reporting checklists, and specification curve analysis."
keywords: "meta-analysis in R, standardized mean difference, log odds ratio, effect size conversion, inverse variance weighting, fixed effect meta-analysis, random effects meta-analysis, DerSimonian-Laird, metafor, heterogeneity, Cochran's Q, tau squared, I squared, meta-regression, ecological fallacy, forest plot in R, funnel plot in R, publication bias, Egger's regression, trim and fill, garden of forking paths, p-hacking, researcher degrees of freedom, pre-registration, registered reports, reproducible research in R, R Markdown, Quarto, renv, CONSORT, STROBE, PRISMA, specification curve analysis, multiverse analysis"
mathjax: false
webr: false
date: "2026-12-10"
curriculum_id: "4.160.0"
post_type: "C"
sidebar_section: "Statistics"
sidebar_title: "Meta-Analysis and Defensible Reporting (Course)"
sidebar_order: "47"
---

# Meta-Analysis and Defensible Reporting in R: A Hands-On Interactive Course

<p class="lead">Every other course in this track makes one analysis correct. This one asks a harder question: whether a body of work can be trusted, and whether yours will survive someone checking it. Ten interactive lessons, the first five on combining studies that were never designed to be combined, the last five on the practices that decide whether a single result means anything at all.</p>

Meta-analysis opens with the problem that makes it possible. Ten studies measuring the same thing on ten different instruments cannot be averaged until they are on one scale, so a standardized mean difference, a correlation and a log odds ratio are each computed from study summaries by hand, together with their standard errors. The standard error is not a detail here: it is what every later lesson weights by. The conversions between the three are then done and checked, with the warning that a conversion assumes something about the underlying distributions rather than being arithmetic.

The pooled estimate itself turns out to be three lines. It is an inverse-variance weighted mean, computed by hand, which demystifies the entire procedure. The fixed-effect model's assumption is then named out loud, that every study estimates one common effect, and the random-effects model arrives as what you do when they do not: estimate a between-study variance, widen the weights and widen the interval. Both run on the same ten studies, and the comparison teaches what the choice costs, because the pooled estimate barely moves while the interval changes a great deal.

Heterogeneity is then quantified rather than eyeballed. Q, tau-squared and I-squared are each computed by hand and interpreted for what they actually measure, including the trap that I-squared is a proportion rather than an amount and can be large in a set of studies that all agree closely. Meta-regression follows as the obvious next question, and brings its own trap: a relationship across studies is not a relationship across people, which is the ecological fallacy wearing a new hat. The two standard pictures are then built rather than consumed. A forest plot is assembled from the components of lesson 1, so you learn that the box sizes are weights, and a funnel plot is built as effect against precision, first symmetric and then with the small null studies removed, which produces the characteristic gap.

Publication bias closes the meta-analysis half by being treated as a missing data problem, which connects it directly to the previous section: the absent studies are absent for a reason related to their results, which is MNAR. A hundred studies of a known small effect are simulated, only the significant ones kept, and the survivors meta-analysed, which overstates the effect by a factor the lesson reports. Egger's regression and trim-and-fill are both implemented and applied, with the honest verdict that they detect asymmetry rather than bias and can be fooled by genuine heterogeneity.

Then the course turns on the reader. The garden of forking paths explains why a field of careful researchers, none of them cheating, produces a literature that does not replicate: one dataset, a handful of individually defensible choices, and a false-positive rate far above five percent, simulated so it is undeniable. That is the diagnosis, and the remaining four lessons are the treatments. Pre-registration is made concrete and unromantic, with a weak and a strong registration of the same study side by side. Reproducibility is built in rather than audited, as a document that contains its own code so no number in the text can drift from the data. The reporting checklists are treated as a reviewer's questions arriving early, with each commonly-missed item traced back to the lesson in this track that produced the number it asks for. And the course ends on the constructive answer to lesson 6: instead of defending one analysis, run all the defensible ones and report the distribution.

Each lesson is a guided, interactive experience: you run real R in the page, drive live simulations, answer checkpoints as you go, and write code yourself. Nothing to install.

## What the course covers

### Lesson 1: Standardizing Effect Sizes for Meta-Analysis

The problem that makes meta-analysis possible: ten studies measuring the same thing on ten different instruments cannot be averaged until they are put on one scale. A standardized mean difference, a correlation and a log odds ratio are each computed from study summaries by hand, with their standard errors, because the standard error is what every later lesson weights by. Then the conversions between them, done and checked, and the warning that a conversion assumes something about the underlying distributions. Why the interval around an effect size belongs in every report.

[Start Lesson 1: Standardizing Effect Sizes for Meta-Analysis](Effect-Sizes-on-a-Common-Scale.html)

### Lesson 2: Fixed-Effect vs. Random-Effects Meta-Analysis

The pooled estimate built as an inverse-variance weighted mean, computed by hand in three lines, which demystifies the whole procedure. The fixed-effect model's assumption is named, that every study estimates one common effect, and the random-effects model is introduced as what you do when they do not, estimating a between-study variance and widening the weights and the interval accordingly. Both run on the same ten studies, with the pooled estimate barely moving and the interval changing a lot, which is the comparison that teaches what the choice costs.

[Start Lesson 2: Fixed-Effect vs. Random-Effects Meta-Analysis](Fixed-or-Random-Effects-Meta-Analysis.html)

### Lesson 3: Heterogeneity (I-Squared) and Meta-Regression

Between-study variation quantified rather than eyeballed: Q, tau-squared and I-squared each computed by hand and interpreted for what they measure, with the warning that I-squared is a proportion rather than an amount and can be large in a set of studies that all agree closely. Then meta-regression as the follow-up question, regressing the study effect on a study-level covariate such as dose or year, with the aggregation trap flagged, since a study-level relationship is not a patient-level one. Why few studies means a meta-regression that cannot support more than one covariate.

[Start Lesson 3: Heterogeneity (I-Squared) and Meta-Regression](Heterogeneity-and-What-Explains-It.html)

### Lesson 4: Forest Plots and Funnel Plots

The two standard pictures, built rather than consumed. A forest plot is assembled from the components of lesson 1, one row per study with its estimate and an interval sized by precision, and the pooled diamond at the bottom, so you learn that the box sizes are weights. A funnel plot is built as effect against precision, with the symmetric cloud expected under no bias, and then the same plot after small null studies are removed, which produces the characteristic gap. Each visual is read for the three things it reveals and the two it cannot.

[Start Lesson 4: Forest Plots and Funnel Plots](Reading-a-Forest-Plot-and-a-Funnel-Plot.html)

### Lesson 5: Publication Bias and Trim-and-Fill

Publication bias treated as a missing data problem, which connects it straight to the missing data lesson of the previous section: the studies that are absent are absent for a reason related to their results, which is MNAR. It is simulated by generating a hundred studies of a known small effect and keeping only the significant ones, then meta-analysing the survivors, which overstates the effect by a factor the lesson reports. Egger's regression and trim-and-fill are both implemented and applied, with the honest verdict that they detect asymmetry rather than bias and can be fooled by real heterogeneity.

[Start Lesson 5: Publication Bias and Trim-and-Fill](Detecting-What-Was-Never-Published.html)

### Lesson 6: P-Hacking and the Garden of Forking Paths

Why a field of careful researchers, none of them cheating, produces a literature that does not replicate. The simulation that makes it undeniable: one dataset, a researcher making a handful of individually defensible choices about which outliers to exclude, which covariates to adjust for and which outcome is primary, and a false-positive rate far above five percent. Then the distinction that matters, between a hypothesis specified in advance and one that crystallized while looking, and why the second kind of p-value does not mean what it says. This is the diagnosis; lessons 7 to 10 are the treatments.

[Start Lesson 6: P-Hacking and the Garden of Forking Paths](The-Garden-of-Forking-Paths.html)

### Lesson 7: Pre-Registration and Open Science

The response to lesson 6, made concrete and unromantic. What a registration actually contains, written out as a template you can reuse, and what separates a registration that constrains the analysis from one too vague to constrain anything, with a weak and a strong example of the same study side by side. Registered reports, data and code sharing, and the exploratory against confirmatory split within a single paper, which is the practical way to keep discovery without laundering it as confirmation. What to do, and write, when you deviate from the plan.

[Start Lesson 7: Pre-Registration and Open Science](Pre-Registration-and-Open-Science-in-Practice.html)

### Lesson 8: Reproducible Manuscripts (Quarto, targets, renv)

Reproducibility as a property you build in rather than an audit you survive. One analysis is assembled as a document that contains its own code, so every number and figure in the text is generated at render time and cannot drift from the data. Then the two problems that remain and the tools that address them: the order of operations, where a pipeline recomputes only what changed and makes the dependency graph explicit, and the package versions, where a lockfile records what the results were actually produced with. The failure this prevents is a result nobody can regenerate, including its author.

[Start Lesson 8: Reproducible Manuscripts (Quarto, targets, renv)](A-Manuscript-That-Rebuilds-Itself.html)

### Lesson 9: Reporting Standards: CONSORT, STROBE, and PRISMA

The reporting checklists treated as a reviewer's questions arriving early rather than as bureaucracy. What CONSORT asks of a trial, STROBE of an observational study and PRISMA of a review, with the most commonly missed items identified and each one traced back to the lesson in this track that produced the number it asks for. One short results section is written badly and then rewritten against the checklist, so the improvement is visible rather than described. Which numbers a careful reader needs in order to reuse your work in the meta-analysis of lesson 2.

[Start Lesson 9: Reporting Standards: CONSORT, STROBE, and PRISMA](Reporting-Standards-and-the-Checklist-That-Helps.html)

### Lesson 10: Specification-Curve (Multiverse) Analysis

The constructive answer to lesson 6: instead of defending one analysis, run all the defensible ones and report the distribution. A specification curve is built by enumerating the reasonable combinations of choices, estimating each, sorting them, and plotting them above a matrix showing which choices produced which estimate, so you can see whether the result depends on one fork. Then the inference layer, which tests whether the observed curve is more extreme than curves generated under the null. The honest limit: a multiverse over choices you thought of says nothing about the one you did not.

[Start Lesson 10: Specification-Curve (Multiverse) Analysis](Specification-Curve-Analysis.html)

## Who this is for

Anyone who has to combine other people's results, or defend their own. That covers systematic reviewers and anyone writing the evidence section of a paper, grant or guideline, analysts who are asked how robust a finding is and want a better answer than "quite", and researchers in any field where replication has become the question. [Confidence Intervals and P-Values](Confidence-Intervals-and-P-Values-Course.html) is assumed, since an effect size without its standard error cannot be pooled, and [Multivariate Measurement and Missing Data](Multivariate-Measurement-and-Missing-Data-Course.html) is the natural companion, because publication bias is a missing data problem. You should be able to fit `lm()`, write a short loop, and read a plot.

It is also the right course if you have run a meta-analysis through a package without being able to say what it weighted by, or reported an I-squared of 70% as though it were an amount of disagreement, or made a series of reasonable analysis choices and then wondered, honestly, whether a different series would have produced a different paper.

## What you will be able to do

- Put a mean difference, a correlation and an odds ratio on one scale, with standard errors
- Convert between effect sizes and say what each conversion assumes
- Compute a pooled estimate as an inverse-variance weighted mean, by hand
- Choose between fixed and random effects by naming the assumption, and say what the choice costs
- Compute Q, tau-squared and I-squared and interpret each for what it measures
- Run a meta-regression and avoid reading a study-level relationship as a patient-level one
- Build a forest plot from its components and explain why the boxes are different sizes
- Build a funnel plot and read the three things it shows and the two it cannot
- Quantify how much publication bias inflates a pooled effect, by simulating it
- Apply Egger's regression and trim-and-fill, and state what they actually detect
- Demonstrate how defensible analysis choices alone can push a false-positive rate past five percent
- Write a pre-registration specific enough to constrain your own later decisions
- Build an analysis whose manuscript regenerates its own numbers and figures
- Record an environment so a result can be reproduced, including by you
- Audit a results section against CONSORT, STROBE or PRISMA and fix what is missing
- Run a specification curve, test it against the null, and report what the result depends on

Ready? [Begin with Lesson 1: Standardizing Effect Sizes for Meta-Analysis](Effect-Sizes-on-a-Common-Scale.html).
