# Lesson Visual Catalog (SSOT)

The menu of visuals `/write-lesson` chooses from, and the inventory that makes "every visualizable concept gets a visual" checkable. Pairs with `_build/lesson-pedagogy.md` R6 (show, don't tell) and `_build/lesson-contract.md` (how a widget is wired). If a concept can be drawn, it must be drawn; this file says with what.

## The rule (R6, restated as a pipeline)

- **Plan time:** the step arc names a visual for every step that introduces something visualizable, or marks it `prose-only (why)`.
- **Author time:** pick the visual from the catalog below. If none fits, add a NEEDS-BUILD row and flag it for hand-build. Never skip, never fake.
- **Verify time:** `lesson_quality_check.py` flags any step whose prose hits the lexicon below but carries no `::widget`, `<img>`, or inline `<svg>`; the judge asks "is any visualizable concept taught in prose alone, and is each visual the right one?"

## Visualizable lexicon (deterministic trigger)

A concept step is "visualizable" if its prose contains any of: tree, split, node, leaf, branch, boundary, region, distribution, curve, histogram, sample / resample / bootstrap, correlation, matrix, network / graph, architecture / pipeline / flow / steps, importance / ranking, gradient / surface, vector / projection, cluster, path, timeline, hypothesis, significance, agent, token, **table / column / row, join / merge, pivot / reshape / tidy, chart / plot / scatter / bar / line, facet, theme / palette, dashboard, report, document**, **bias / variance / overfit / underfit, residual / leverage / influence, threshold / ROC / AUC / precision / recall / confusion, fold / cross-validation / resample, learning rate / loss / converge, leakage / train-test split, confidence / prediction interval**. A hit means a visual is expected on that step.

## Static vs interactive (pick the cheaper one that teaches)

- **Interactive widget:** ONLY for a "feel-it" moment, a parameter the learner moves to see an effect, AND it computes real results (overfit slider, averaging slider, mtry tuner).
- **Static SVG / image:** everything else, structures and flows and one-shot illustrations. Cheaper, no flash.

## Catalog

| Concept archetype | Visual | Widget id | Kind | Status |
|---|---|---|---|---|
| A tree / hierarchy of decisions | labeled node-edge tree | `tree-diagram` | static | built |
| Overfitting vs depth / complexity | train-vs-test boundary + accuracy | `decision-region` | interactive | built |
| Averaging many models cuts variance | boundary smooths as N rises | `forest-averaging` | interactive | built |
| De-correlation / feature subsetting | first-split feature spread | `decorrelation` | interactive | built |
| Tuning a U-shaped error curve | error vs knob, draggable | `oob-tuner` | interactive | built |
| Impurity drop at a split | before / after class mix + Gini number | `gini-split` | static | built |
| Sampling with replacement / OOB | row strip resampled, ~37% greyed | `bootstrap-sample` | interactive | built |
| Ranking of feature importance | sorted horizontal bars | `importance-bars` | static | built |
| An N-step process / pipeline | numbered flow diagram | `process-flow` | static | built |
| Hypothesis test: null dist + p-value tail | shaded tail under H0, draggable statistic | `null-distribution` | interactive | built |
| How surprising is a result under pure chance | guessing-game histogram, live >= counter | `luck-simulator` | interactive | built |
| The four inference distributions, and what df buys | distribution switch + df slider; the t drawn over a dashed standard normal | `dist-shapes` | interactive | built |
| Central limit theorem, including where it fails | parent-shape switch + n slider; the population beside the distribution of its mean, x axis pinned | `clt-sampler` | interactive | built |
| Where an estimate comes from, and its error bar | model switch + sample-size slider; log-likelihood curve, its peak, and the parabola a Wald interval assumes | `likelihood-curve` | interactive | built |
| What 95% confidence actually promises | recipe switch + population switch + n slider; 60 intervals against the truth, misses counted | `ci-coverage` | interactive | built |
| Agent reasoning loop (ReAct) | Thought -> Action -> Observation cycle, stepped | `agent-loop` | interactive | built |
| A table changing under a dplyr/data.table verb | before -> after table diff + the code | `table-transform` | interactive | built |
| Joining two keyed tables | two tables + switchable join type + live result | `join-diagram` | interactive | built |
| Reshaping wide <-> long (pivot) | table morphs, id vs names/values tinted | `reshape-grid` | interactive | built |
| Raw data vs a report-ready table | raw -> formatted (gt / flextable) toggle | `styled-table` | interactive | built |
| Chart type / grammar of graphics | geom switch + live ggplot2 code (+ Pearson r) | `chart-plotter` | interactive | built |
| A correlation matrix | diverging color grid of r (computed) | `correlation-heatmap` | static | built |
| Facets / small multiples | one chart vs facet_wrap small multiples | `facet-grid` | interactive | built |
| Theme / palette / accessibility | restyle a chart live + scale/theme code | `theme-styler` | interactive | built |
| Dashboard layout / reactivity | one filter input -> value boxes + chart tiles update | `dashboard-layout` | interactive | built |
| R Markdown / Quarto doc anatomy | source (.qmd) <-> rendered toggle | `doc-structure` | interactive | built |
| Atomic-vector type coercion | add mixed-type elements, vector coerces up the hierarchy + run | `vector-coercion` | interactive | built |
| A data frame as equal-length typed columns | toggle columns -> table, dim, per-column type + run | `dataframe-builder` | interactive | built |
| Control flow: a loop with if/else executing | step a for-loop, branch taken + console builds up + run | `control-flow` | interactive | built |
| Lexical scoping / environment lookup | name resolves local-then-global, chain highlighted + run | `scope-chain` | interactive | built |
| What a regular expression matches | pick a pattern, every match highlights in a sample string + run | `regex-highlight` | interactive | built |
| List-columns: nest / unnest | toggle flat frame vs one-row-per-group nested tibbles + run nest()/unnest() | `nest-unnest` | interactive | built |
| Spread of estimates averaging to a mean | dots collapsing to a line | `estimate-averaging` | interactive | NEEDS BUILD (optional) |

## Gaps surfaced by the RF audit (2026-06-24)

Built 2026-06-24 to make the RF proof course fully "show, don't tell" and to seed the library for the stats / ML lessons that reuse them:

- `gini-split` - L1 "How it chooses": two-panel before / after of one split with the Gini number dropping. Reusable for any impurity / entropy lesson.
- `bootstrap-sample` - L2 "Give each tree different data" and L3 "Out-of-bag error": a row strip resampled with replacement, duplicates highlighted, ~37% greyed as out-of-bag. One widget serves both steps.
- `importance-bars` - L3 "Which features mattered": sorted horizontal bars (tenure, spend, ...). Reusable for any feature-importance / coefficient lesson.
- `process-flow` - L2 "The whole forest in three rules": a numbered 3-step flow. Generic, reusable everywhere.

Softer (formula already carries the idea, a viz would reinforce): L2 "wisdom of crowds" and "bootstrap is not enough" (correlation floor).

## Data Analyst widget family (2026-06-24)

Built to make the Data Analyst track (level 2 / track `analyst`) "show, don't tell" - the library was stats/ML-only before this. All share a helper layer in `index.js` (`LessonWidgets.u`: palette, `tbl`, `seg`/`wireSeg`, `code`, `plot` - a compact multi-geom SVG engine). Every widget has meaningful DEFAULTS (renders from `{}`) and accepts `cfg` to carry the lesson's own data. Config must not contain single quotes or raw `<` / `>`.

| Widget | cfg (all optional; defaults shown render standalone) | Serves sections |
|---|---|---|
| `table-transform` | `{code, caption, before:{cols,rows}, after:{cols,rows}}` - diffs before/after, new cols green, removed rows struck | S1 (filter/select/mutate/arrange/distinct/summarise/recode/missing), S2 (separate/unite), S6 (data.table verbs) |
| `join-diagram` | `{left:{cols,rows}, right:{cols,rows}, key, op}` - switch inner/left/right/full/semi/anti | S2 |
| `reshape-grid` | `{wide:{cols,rows}, idCols:[], namesTo, valuesTo}` - derives + toggles long form | S1 (tidy data), S2 (pivot) |
| `styled-table` | `{cols, rows, formats:{col:"dollar|pct|comma|1dp"}, title, note}` - raw vs report table | S7 |
| `chart-plotter` | `{data:[{x,y,fill}], geoms:[], x, y, code:{}}` - geom switch + ggplot code + r | S3 (univariate/bivariate), S4 (all chart types + grammar) |
| `correlation-heatmap` | `{vars:[], data:{var:[]}}` or `{vars, matrix:[[]]}` - computes Pearson r | S3 |
| `facet-grid` | `{data:[{x,y,facet}], geom, x, y, facetVar}` - one chart vs small multiples | S5 |
| `theme-styler` | `{data:[{x,y}], x, y}` - palette (incl. colorblind) + theme switch | S5 |
| `dashboard-layout` | `{filterLabel, views:{name:{boxes:[[label,value]], line:[{x,y}], bar:[{x,y}]}}}` - reactive filter | S8 |
| `doc-structure` | `{blocks:[{type:"yaml|prose|code", text, chart}]}` - source vs rendered | S9 |

Reuse for `analyst`: `process-flow` (S1 import flow, S3 EDA framework, S6 data.table anatomy, S8 reactivity, S9 parameterized reports), `agent-loop` (S9 LLM/ellmer), `chart-plotter` bar geom (S6 speed benchmark). `u.plot` geoms: point (with `corr`), line, bar/col, histogram, boxplot - all compute real scales/quartiles/r, no faked numbers.

## Data Scientist / ML widget family (2026-06-30)

For the Data Scientist track (track `ds` / `scientist`, sections 1-5+). Each renders from `{}` with built-in DEFAULTS, is interactive (a parameter the learner MOVES), AND emits a runnable R block beside the SVG (the `u.runnable` pattern); every widget's emitted R was verified executing in WebR. The standing rule that a widget must be runnable: [[feedback_widgets_runnable]] / `project_lesson_runnable_widgets`.

| Widget | What the learner moves (the feel-it) | Serves lessons |
|---|---|---|
| `bias-variance` | complexity slider -> train vs test U-curve | §1 bias-variance; any underfit/overfit moment |
| `bias-variance-target` | bias + variance sliders -> dartboard shots; MSE = bias^2 + variance | §1 bias-variance (dartboard view) |
| `ols-fit` | slope/intercept -> residual SQUARES + SSE; snap-to-least-squares | §2 OLS from scratch |
| `gradient-descent` | learning-rate slider -> converge / oscillate / diverge on a loss bowl | §1-2 optimization; §4 boosting learning rate |
| `residual-plot` | healthy / funnel / curve toggle | §2 assumptions, heteroskedasticity, influence |
| `leverage-point` | drag one far point -> the line swings; Cook's distance | §2 influence and leverage |
| `regression-intervals` | sample-size n -> confidence band shrinks, prediction band stays | §2 inference; §4 quantile-RF intervals |
| `logistic-curve` | threshold slider -> S-curve cutoff; FP/FN trade | §2 logistic regression |
| `knn-vote` | click to place a query + k slider -> k nearest vote | §3 kNN |
| `roc-curve` | threshold -> ROC operating point + confusion matrix + AUC | §3 reading a classifier; §5 yardstick |
| `gradient-boosting` | rounds slider -> trees stack, residuals shrink | §4 gradient boosting |
| `learning-curve` | early-stop marker -> train vs validation over rounds | §4 hyperparameters, early stopping |
| `cv-folds` | fold stepper + k -> rotating holdout; CV mean | §5 rsample / resampling; §7 CV strategies, nested CV |
| `calibration-curve` | confidence slider -> reliability curve bows off the diagonal | §8 calibrating probabilities; why AUC is not enough |
| `pca-projection` | PC1/PC2 scatter by group + variance-explained bars | §9 PCA, factor analysis, t-SNE/UMAP |
| `kmeans-cluster` | step button -> assign / move centroids; within-SS drops | §9 k-means, hierarchical, GMM |
| `shap-bars` | baseline + signed per-feature bars that sum to the prediction | §11 SHAP, global vs local explanations |
| `pdp-curve` | ICE lines + their average (the PDP) over a feature sweep | §11 partial dependence / ICE / ALE |
| `transform-shaper` | transform toggle (log / sqrt / Box-Cox) -> skewed histogram becomes symmetric; skew stat | §6 scaling and transformations |
| `tuning-search` | grid vs random toggle over a 2D loss surface; best point ringed | §7 hyperparameter tuning |
| `imbalance-resample` | original / oversample / SMOTE -> minority region fills in; class counts | §8 class imbalance and resampling |
| `dendrogram` | cut-height slider -> the merge tree splits into k coloured clusters | §9 hierarchical and density clustering |
| `gmm-clusters` | soft vs hard toggle -> boundary points take an in-between colour (responsibilities) | §9 Gaussian mixture models |
| `cluster-validate` | k marker on the elbow (within-SS) + silhouette bars | §9 choosing k, cluster validation/stability |
| `assoc-rules` | pick a rule -> support / confidence / lift bars | §9 association rules / market basket |
| `causal-dag` | confounder / collider / mediator toggle -> what to control for | §10 causal diagrams (DAGs) |
| `fairness-metrics` | fairness-definition toggle -> per-group selection / TPR / FPR bars + the gap | §11 fairness basics |
| `drift-monitor` | weeks-since-launch slider -> live histogram drifts; PSI climbs to an alert | §12 monitoring and drift |
| `robust-weights` | OLS/Huber/Tukey toggle -> the outlier's weight drops and the line snaps back to the honest slope | §13 robust regression I/II |
| `quantile-lines` | 10th/median/90th percentile lines fan apart on heteroskedastic data | §13 quantile regression; §21 distributional/quantile uncertainty |
| `coef-path` | lasso/ridge toggle + lambda slider -> coefficients shrink; lasso hits exactly 0 (selection) | §13 regularized regression I/II |
| `spline-smoother` | smoothness slider -> stiff line to good fit to overfit wiggle vs the true curve | §13 GAMs I/II |
| `count-dist` | Poisson/NB/zero-inflated toggle -> the fitted line matches the excess-zero bar and long tail | §13 count, overdispersion, zero-inflated/hurdle |
| `glm-family-shapes` | Gamma/Beta/Tweedie toggle -> the density shape each family implies (positive-skewed, [0,1], spike-at-0) | §13 Gamma/Tweedie/beta regression |
| `ordinal-cumlogit` | predictor slider -> stacked category bands shift low->high (proportional odds) | §13 ordinal/multinomial regression |
| `shrinkage-pool` | pooling slider -> small noisy groups shrink toward the grand mean | §13 mixed/multilevel models; §16 hierarchical models, partial pooling |
| `kernel-svm` | linear/poly/RBF toggle -> boundary bends to wrap the inner class; support vectors circled | §14 SVM + the kernel trick |
| `bayes-update` | prior mean/confidence + data sliders -> prior x likelihood -> posterior; tightens with n | §16 the Bayesian update, conjugacy, choosing priors |
| `gp-posterior` | lengthscale toggle -> GP posterior mean + 95% band that pinches at data, flares in gaps | §14 Gaussian processes for regression & uncertainty |
| `stacking-blend` | errors/weights toggle -> stacked RMSE beats every base learner; meta-learner blend weights | §14 stacking & the Super Learner |
| `bayesopt-acq` | Next-sample button -> GP surrogate + Expected-Improvement acquisition homes in on the global max | §14 Bayesian optimization for hyperparameters |
| `km-curve` | arm toggle -> Kaplan-Meier step curves with censoring ticks; medians where curves cross 50% | §15 survival data, Kaplan-Meier & log-rank |
| `hazard-ratio` | HR toggle -> S1(t)=S0(t)^HR; curve pulls below (HR>1) or above (HR<1) baseline, never crossing | §15 Cox proportional hazards, checking PH |
| `competing-risks` | time-point toggle -> stacked cumulative-incidence bands (event-free/relapse/death) summing to 1 | §15 competing risks & cumulative incidence |
| `mcmc-walk` | proposal-width toggle -> Metropolis trace + running histogram vs true posterior; mixing/acceptance trade-off | §16 MCMC, the Metropolis sampler, diagnostics |
| `ppc-overlay` | good/bad-model toggle -> histogram of a replicated test statistic with the observed value marked (PPC p-value) | §16 posterior predictive checks, Bayesian workflow |
| `power-curve` | effect-size toggle -> power-vs-sample-size curve with the n-for-80%-power mark; emits `power.t.test` | §17 designing for power, sample size, the effect/alpha/n tradeoff |
| `cuped-variance` | pre-period correlation toggle -> raw vs CUPED 95% CI shrinking by sqrt(1-rho^2); emits the raw-vs-CUPED SEs | §17 variance reduction, CUPED, stratification |
| `bandit-explore` | epsilon-greedy vs Thompson toggle -> cumulative-regret curves for a 3-arm bandit; emits a base-R bandit sim | §17 multi-armed bandits, explore/exploit, Thompson sampling |
| `matching-overlap` | before/after-matching toggle -> mirrored propensity-score histograms (treated vs control) + standardized mean difference; emits glm propensity + NN match | §18 matching, propensity score, IPW, covariate balance |
| `did-parallel` | Naive vs DiD toggle -> two 2-period trend lines + dashed counterfactual + the double-difference gap; emits lm(y ~ treat*post) | §18 difference-in-differences, parallel trends, staggered DiD |
| `rdd-cutoff` | bandwidth toggle -> scatter with a local line each side of the cutoff + the jump; emits lm each side | §18 regression discontinuity |
| `iv-2stage` | strong/weak-instrument toggle -> x-y scatter with biased-OLS vs IV slope + first-stage F; emits manual 2SLS | §18 instrumental variables, 2SLS, weak instruments |
| `synth-control` | trajectories/gap toggle -> treated vs weighted-donor synthetic over time + post-policy gap; emits optim simplex weights | §18 synthetic control |
| `uplift-curve` | model/random toggle -> Qini curve (cumulative incremental conversions vs fraction targeted); emits a T-learner uplift model | §18 uplift, heterogeneous effects, causal forests |
| `shift-types` | covariate/label/concept toggle -> which distribution moves (P(x), P(y), or P(y|x)); emits a glm accuracy demo showing concept shift breaks the model | §19 distribution shift kinds |
| `ood-detect` | strict/medium/loose threshold toggle -> inlier vs OOD novelty-score histograms with FPR and detection rate; emits Mahalanobis + chi-square detector | §19 out-of-distribution / novelty detection |
| `adversarial-perturb` | perturbation-budget toggle -> a point crossing the decision boundary under a tiny nudge; emits an FGSM flip on a logistic model | §19 adversarial robustness |
| `worst-group` | ERM/DRO toggle -> per-group accuracy bars (majority/minority/worst/avg); emits ERM vs group-reweighted glm | §19 group robustness, DRO, worst-group accuracy |
| `isolation-forest` | cluster-point vs outlier toggle -> live random axis-aligned splits isolating the point; shows path length + anomaly score (short path = anomaly); emits a from-scratch isolation forest in base R | §20 isolation forest / extended isolation forest |
| `lof-density` | k = 5/8/12 toggle -> scatter coloured + sized by Local Outlier Factor; a locally-sparse point lights up (LOF >> 1); emits a from-scratch LOF via dist + kNN density ratios | §20 local outlier factor, density-based detection |
| `autoencoder-recon` | normal-point vs anomaly toggle -> points hugging a bottleneck line (the learned manifold) with a red residual = reconstruction error; anomaly sits off-manifold with a large error; emits PCA reconstruction error (linear autoencoder) in base R | §20 autoencoders for anomaly detection |
| `conformal-bands` | target 80/90/95% toggle -> a regression band y-hat +/- q-hat (half-width from the calibration-residual quantile) widens with the target while empirical coverage on test points tracks at/above target; red = points outside; emits split conformal in base R | §21 conformal prediction, guaranteed-coverage intervals |

Reuse for `ds` (sections 6-12): `table-transform` + `data-split` (§6 feature engineering, encoding, imputation, leakage), `importance-bars` (§6 feature selection; §11 permutation importance), `learning-curve` + `oob-tuner` (§7 tuning), `null-distribution` (§7 model comparison; §10 A/B testing, reading an experiment), `roc-curve` + `logistic-curve` + `decision-region` (§8 imbalance, thresholds, curves), `tree-diagram` (§9 hierarchical clustering; §10 DAGs), `process-flow` (§10 causal frames; §12 pipelines/serving/monitoring), `doc-structure` (§11 model cards; §12 system-design checklist).

Reuse for `ds`: `tree-diagram`+`gini-split` (§3 + §4 decision trees), `decision-region` (§3 LDA/QDA, decision boundaries, and Naive Bayes), `correlation-heatmap` (§2 multicollinearity), `process-flow` (§1 CRISP-DM; §5 recipes/parsnip/workflows), and the RF set `forest-averaging`/`decorrelation`/`oob-tuner`/`bootstrap-sample`/`importance-bars` for §4 (the existing `random-forest` course owns trees-as-ensemble).

## Adding a widget

One IIFE per file in `www/lesson-widgets/`, contract `mount(el, cfg)`, register with `window.LessonWidgets.register('<id>', mount)`, deterministic data, idempotent. `build.py` bundles it. Author into a lesson with `::widget <id> {json-cfg}` (config must not contain single quotes or raw `<` / `>`; use word forms). Full mechanics: `_build/lesson-contract.md`.

## Publishing Handbook widget family (2026-08-07)

For the Publishing Handbook lesson courses. All eight were hand-built and
numerically verified before this entry: the Cox fitter matches `survival::coxph`
to eight significant figures, the cluster standard errors match `sandwich::vcovHC`,
`vcovCL` and `lme4::lmer`, and the DAG's path-tracing solution checks against
`lm()` on 300k rows. Each renders from `{}` with defaults, is interactive, and
emits a runnable R block beside its visual ([[feedback_widgets_runnable]]).

They were built during the handbook work and only registered here on 2026-08-07,
which is why no lesson before that date selects one.

| Widget | What the learner moves (the feel-it) | Serves |
|---|---|---|
| `assumption-dial` | severity dial on ONE violated assumption -> interval COVERAGE collapses while model FIT sits still; one cfg key picks the violation | ch 31-37: normality, equal variance, independence, autocorrelation, multicollinearity, linearity, proportional hazards |
| `cluster-icc-sim` | intraclass correlation slider -> four standard errors (naive, robust, clustered, mixed) diverge | ch 33 independence, ch 55 mixed models |
| `dag-editor` | edits a causal diagram -> the estimate moves as back doors open and close, colliders included | ch 39-42: confounding, baseline imbalance, selection bias, non-comparable controls |
| `multiplicity-sim` | number of tests + correction -> false positives accumulate under a true null | ch 43-48: multiple comparisons, subgroups, borderline p, exploratory analysis, dichotomising, outlier removal |
| `report-four-ways` | switches between four write-ups of ONE result -> the reveal that they are the same result | ch 49-53: effect sizes, intervals, trends, model fit, missing data |
| `wrong-family-fit` | picks the wrong model family -> watches the specific way it fails | ch 54, 56-59: ordinal outcomes, link function, zero-inflation, too many predictors, interactions |
| `repro-repair` | repairs a broken script fault by fault until it runs twice from a clean session with the same answer | ch 60 code and data sharing, and Part 10 |
| `review-triage` | sorts a real-looking review into the three outcomes before answering any of it | ch 30 the hub, and Part 10 response and revision |


## Researcher widget family (2026-11-02)

Built for Researcher section 1. Both answer a question the existing 101 could
not: every stats widget on the shelf assumed a distribution and tested against
it, and none of them showed where the distributions themselves come from.

| Widget | What the learner moves (the feel-it) | Serves |
|---|---|---|
| `dist-shapes` | distribution switch (normal / t / chi-squared / F) + a df slider; the t is drawn over a dashed standard normal and the readout prices the gap as a real cutoff you can check with qt() | researcher S1 "Normal, t, F, Chi-Squared"; S3 confidence intervals; S4 test selection |
| `clt-sampler` | parent-shape switch (flat / skewed / two humps / heavy tail) + a sample-size slider; the population sits beside the distribution of its mean on a pinned x axis, so raising n visibly tightens the right panel | researcher S1 "Central Limit Theorem" and "Sampling Distributions"; S2 estimation |

`clt-sampler`'s fourth parent has no finite variance and the theorem fails on
it, on purpose. A reader who only ever sees a theorem work learns a rule; a
reader who sees its one honest counterexample learns the condition. Its readout
reports a range rather than a standard deviation in that case, because quoting
an sd for a population that has none would commit the error the widget teaches
against.

`count-dist` takes a `cfg` argument and reads no key out of it. Its modes are
Poisson, Negative Binomial and Zero-Inflated over one built-in dataset: there is
no binomial mode and no lambda or n to set. It earns its place on the
overdispersion story, not on the binomial-to-Poisson limit, which needs a
runnable block. Checked 2026-11-03, after a writer lost time configuring it.

A widget whose header comment does not document its `cfg` keys ignores `cfg`.
Roughly half the shelf is hardcoded that way. Read the source before planning a
cfg block, or the plan promises a configuration the page will not honour.

Reuse for `researcher` section 1 (no new widgets needed for these five):

| Curriculum item | Widget |
|---|---|
| Random Variables | `luck-simulator` (chance as a histogram), `count-dist` |
| Discrete distributions: binomial and Poisson | `count-dist` for the Poisson side only, plus `luck-simulator` for the binomial side |
| Sampling Distributions | `clt-sampler`, `null-distribution` |
| Point estimation and standard errors | `bias-variance` (bias, variance and their sum), `regression-intervals` |
| Bootstrap Confidence Intervals | `bootstrap-sample`, `null-distribution` |


## Researcher widget family, sections 2 and 3 (2026-11-03)

Two more, for the two places sections 2 and 3 had nothing to point at. Both
were checked against R before they shipped: every number `likelihood-curve`
prints matches R to the digit shown, at both models and all six sample sizes,
and `ci-coverage`'s counts sit inside sampling error of the true coverage R
measures over ten thousand repetitions.

| Widget | What the learner moves (the feel-it) | Serves |
|---|---|---|
| `likelihood-curve` | model switch (coin flips / waiting times) + a sample-size slider; the log-likelihood curve with its peak marked, the quadratic approximation dashed over it, and the 95% cutoff drawn as a line you can read a confidence interval off | researcher S2 "Maximum likelihood estimation", "Fisher information and the Cramer-Rao bound", "The delta method"; S3 interval width |
| `ci-coverage` | recipe switch (z / t / bootstrap) + population switch + an n slider; sixty intervals drawn against the true value, misses coloured and marked, and the count printed against the 95% on the label | researcher S3 "Confidence Intervals done right", "Interval coverage and calibration"; S2 "The bootstrap: percentile vs BCa" |

`likelihood-curve` puts the estimate, its standard error and its confidence
interval on one picture on purpose. They are three readings of one curve, and
students normally meet them as three unrelated chapters. The dashed parabola is
the honest part: at n = 10 it is visibly the wrong shape, which is the real
reason a Wald interval misbehaves on small samples, and the readout prices the
gap rather than asserting it.

`ci-coverage` holds its sixty samples fixed when the recipe changes. Identical
data, three recipes, three counts, so a shortfall is provably the recipe's
fault and not a bad draw. The combination worth opening it on is a skewed
population at n = 5 with the z recipe: 50 of 60, against the 95% on the label.
The bootstrap is no better there (48 of 60), which is worth knowing before
teaching it as a cure.

Widget configs for researcher sections 2 and 3:

| Curriculum item | Widget | Honours cfg |
|---|---|---|
| Point estimation: bias, variance and MSE | `bias-variance`, `bias-variance-target` | yes, both |
| Maximum likelihood estimation | `likelihood-curve` | yes: model, n |
| Method of moments | `likelihood-curve`, `chart-plotter` | yes |
| Fisher information and the Cramer-Rao bound | `likelihood-curve` | yes |
| The bootstrap: percentile vs BCa | `bootstrap-sample`, `ci-coverage` | yes, both |
| The jackknife | `bootstrap-sample`, `leverage-point` | `leverage-point` is hardcoded, pass `{}` |
| The delta method | `likelihood-curve` (rate against mean is the delta method in action) | yes |
| Confidence Intervals done right | `ci-coverage`, `regression-intervals` | `regression-intervals` is hardcoded, pass `{}` |
| What a p-value is, and is not | `null-distribution`, `luck-simulator` | yes, both |
| Simulation-based inference | `luck-simulator`, `null-distribution` | yes, both |
| Interval coverage and calibration | `ci-coverage`, `chart-plotter` | yes, both |
| Standard errors you can trust | `cluster-icc-sim`, `robust-weights` | `robust-weights` is hardcoded, pass `{}` |
| Communicating uncertainty | `report-four-ways`, `styled-table` | yes, both |

## Known Widget Quirks & Quarantine Notes (Read Before Choosing)

Inspect the target widget's source in `www/lesson-widgets/` before putting `::widget` into a lesson. Known traps already verified on disk:

- **`ppc-overlay` (quarantined for Bayesian PPC lessons):** Its JS computes a plug-in fixed-parameter p-value (`p = 0.216`) that disagrees with its own emitted R code (`p = 0.149`), and its `"observed = 15"` label collides with the vertical red reference line. Do not use `ppc-overlay`; use `chart-plotter` with the lesson's exact data alongside a bespoke conceptual SVG diagram instead.
- **`chart-plotter`:** Pass `"geoms": ["histogram"]` (or `["bar", "line"]`), NOT `"type"` (`type` is ignored). In `"histogram"` mode with non-numeric `x`, the SVG preview falls back to binning `y`, so pass an explicit `"code": {"histogram": "..."}` override or numeric `x` so emitted R stays valid. In `"line"` mode with numeric `x`, the SVG preview omits x-axis ticks (defaulting to `"bar"` first shows all numeric x ticks cleanly).
- **`count-dist`, `leverage-point`, `regression-intervals`, `robust-weights`:** Hardcoded built-in datasets — they ignore custom `cfg` keys. Only use when the built-in demonstration fits the lesson directly, and pass `{}`.
