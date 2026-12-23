---
title: "Mixed Effects and Longitudinal Models Lesson 4: Variance Components and the ICC"
description: "Split total variance into between-group and within-group pieces, compute the intraclass correlation from nlme::lme() and ANOVA mean squares, and size clustered studies with the design effect."
catalog_blurb: "Split total variance, compute the ICC, and size clustered studies."
post_type: "LESSON"
curriculum_id: "4.90.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "4"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Modeling-Change-Within-a-Person"
course_next: "GEE-or-Mixed-Model-Two-Different-Questions"
target_minutes: "16"
---

=== step === cover
## Variance Components and the ICC

<img src="www/lesson-scenes/Reading-Variance-Components-and-the-ICC.svg" alt="Three flat-vector school buildings dotted with clustered student scores behind an open reading book and pencil" class="lesson-scene-img">

You are the evaluation analyst for a regional school district. Your pilot measured Grade 3 reading fluency, in words read correctly per minute (WCPM), across 16 elementary schools with 20 students per school, giving 320 student scores in all. Leadership has budget for 320 extra student tests next term, bringing the total to 640.

Your spreadsheet lists 320 student rows with a district average of 89.7 WCPM and an overall variance near 404 (SD about 20.1). A colleague treats those 320 rows as independent observations and calls two 640-test plans tied: Option A tests 40 students in each of the same 16 schools, while Option B recruits 16 new schools with 20 students each.

If students were placed into schools at random, 16 averages of 20 students would typically span only about 16 WCPM from lowest to highest school. Yet in your actual pilot, school averages stretch from 75 to 115 WCPM, a 40 WCPM span.

With budget for only 320 extra tests, how much independent information do our 320 current scores actually carry, and should the district double the students per school or double the number of schools?

=== step === concept
## Same Spread, Two Very Different Patterns

Start small before looking at all 16 schools. Picture two tiny districts, each with 3 schools (`North`, `Central`, and `South`) and 4 students per school. Both districts share the exact same overall average of 92 WCPM and roughly the same overall spread.

<img src="www/lesson-diagrams/Reading-Variance-Components-and-the-ICC/low-vs-high-icc.svg" alt="Side-by-side dot strips comparing Low ICC 0.04 where school distributions overlap heavily and High ICC 0.84 where scores cluster tightly around separated school means" class="lesson-diagram">

On the left, school means sit close together (`85`, `92`, `99`), while scores span 70 to 114 overall and classmates spread across 30 WCPM inside each school. On the right, school means sit far apart (`80`, `92`, `104`), and classmates spread across just 12 WCPM inside each school (6 below to 6 above their school mean).

That visual split divides total variation into two distinct pieces:

- **Between-group variance** (`var_b`): how far the group means sit from one another.
- **Within-group variance** (`var_w`): how far individuals scatter around their own group mean.

=== step === concept
## What the ICC Measures

Once total variation splits into `var_b` and `var_w`, their ratio gives a single summary number. The **intraclass correlation (ICC)** is the share of total variance that lives at the group level:

`ICC = var_b / (var_b + var_w)`

An ICC near `0` means knowing a student's school tells you almost nothing about their score. An ICC near `1` means every student inside a school earns nearly the exact same score.

| Tiny district | `var_b` (between) | `var_w` (within) | ICC | Plain-English reading |
|---|---:|---:|---:|---|
| Left panel (Low) | 7.3 | 166.7 | 0.04 | Only 4% of variance sits between schools |
| Right panel (High) | 137.3 | 26.7 | 0.84 | 84% of variance sits between schools |

Notice how both panels have similar total variance (`var_b + var_w`: `174.0` vs. `164.0`), yet clustering turns nearly all of the variation into school differences on the right.

Those `var_b` values (`7.3` and `137.3`) adjust out random student noise from the raw school averages (`85, 92, 99` and `80, 92, 104`); shortly you will compute the High panel's `137.3` step by step.

=== step === quiz
## Check: Spot the Highest ICC

Three small districts each test 4 students in 3 schools and share the same grand mean of 92 WCPM. Which district has the **highest ICC**?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Widely separated school means combined with tight within-school spreads put most variation between schools, pushing the ICC close to 1.", "no":"Compare the gap between school means against the scatter inside each school. The ICC rises when schools separate far apart and classmates stay close together."}
- District X: school means are 90, 92, and 94, while students within each school range from 72 to 112.
- District Y: school means are 78, 92, and 106, while students within each school stay within 3 WCPM of their school mean.
- District Z: all three schools average 92, and students within each school range from 75 to 109.
::hint Ask yourself: if you know which school a student attends, how tightly can you predict their score?
::hint High ICC means large between-school variance and small within-school variance.

=== step === concept
## Reading the ICC as a Same-School Correlation

There is a second, equally practical way to read the ICC: pick two different students at random from the **same school** and ask how closely their scores move together.

- **Low panel** (`ICC = 0.04`): knowing one student's score tells you almost nothing about a classmate, because nearly all the variation is individual noise (`var_w = 166.7`).
- **High panel** (`ICC = 0.84`): look at two South classmates where the school mean sits `+12` above the district mean of `92`. One student has individual deviation `+2` (`92 + 12 + 2 = 106`), and a classmate has individual deviation `-2` (`92 + 12 - 2 = 102`).

Even though those two classmates differ slightly from each other, both land well above `92` because both carry the same `+12` school shift.

=== step === concept
## Measuring How Two Classmates Move Together

How tightly do two classmates move together? Picture a school whose **true underlying shift** (before random student draws) is `+12` above the district mean (`92`). Subtracting `92` leaves two random classmates' deviations as `12 + d1` and `12 + d2`, where `d1` and `d2` are their independent individual deviations around their school's true mean.

Multiplying two classmates' deviations measures how strongly they move together: when both land on the same side of `92`, their product is positive; when they land on opposite sides, it is negative; so the average product measures co-movement.

Multiply `(12 + d1) * (12 + d2)` across four balanced independent draws (`d1` in `+6, -6` and `d2` in `+2, -2`; different magnitudes keep the two middle terms easy to track):

| Independent draws (`d1`, `d2`) | `(12 + d1) * (12 + d2) = 12^2 + 12*d1 + 12*d2 + d1*d2` | Total |
|---|---|---:|
| `+6` and `+2` | `144 + 72 + 24 + 12` | `252` |
| `+6` and `-2` | `144 + 72 - 24 - 12` | `180` |
| `-6` and `+2` | `144 - 72 + 24 - 12` | `84` |
| `-6` and `-2` | `144 - 72 - 24 + 12` | `60` |
| **Average across draws** | `144 + 0 + 0 + 0` | **144** |

Across all schools in the district, the average product of two classmates' deviations from the district mean is their **covariance**. For this `+12` school alone, all three deviation terms cancel to `0`, contributing `12^2 = 144` to that district-wide average.

=== step === quiz
## Check: What Survives Inside One School?

Suppose another school has a true underlying shift of `-10` (10 below the district mean). Across many balanced independent pairs of classmates in that school, what does the product `(-10 + d1) * (-10 + d2)` average to?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Spot on. The three terms containing independent zero-mean deviations cancel to 0, leaving (-10)^2 = 100.", "no":"Expand (-10 + d1) times (-10 + d2). The three terms containing d1 or d2 average to 0, leaving only (-10)^2."}
- `-10`, because the school sits below the district mean.
- `100`, because the three deviation terms average to `0`, leaving `(-10)^2 = 100`.
- `0`, because deviations below the mean cancel out completely.
::hint Expand `(-10 + d1) * (-10 + d2) = (-10)^2 + (-10)*d1 + (-10)*d2 + d1*d2`.
::hint Remember that squaring a negative number (`-10`) gives a positive number (`+100`).

=== step === concept
## Why Classmate Covariance Equals `var_b`

Now average across all `K` schools in the population (where `K` is the number of schools). For example, if `K = 3` schools have true population shifts `-12, 0, +12`, their squared shifts are `144, 0, 144`.

Dividing by `K = 3` gives an exact population between-school variance of `(144 + 0 + 144) / 3 = 96` across those three known true shifts. Shortly, we will estimate that same between-school variance `var_b` from noisy sample school averages by using `K - 1` and subtracting out the student-level noise.

In general, multiplying `(shift + d1) * (shift + d2) = shift^2 + shift * d1 + shift * d2 + d1 * d2`:

- **Deviation terms average to zero:** `shift * d1` and `shift * d2` average to `0` because student deviations average zero, and `d1 * d2` averages to `0` because classmates' deviations are independent.
- **Shared shift averages to between-school variance:** only `shift^2` remains, and its average across all schools is the population between-school variance `var_b`, so classmate covariance equals `var_b`.

=== step === concept
## Turning Classmate Covariance Into the ICC

Now convert that classmate covariance (`var_b`) into a correlation between two randomly chosen classmates from the same school:

- **Total variance per student:** because `shift` and each student's deviation `d` are independent, their variances add to `var_b + var_w`.
- **Product of standard deviations:** each student has standard deviation `sqrt(var_b + var_w)`, so multiplying them gives `SD_1 * SD_2 = var_b + var_w`.
- **Same-school correlation:** by definition, correlation equals covariance divided by `SD_1 * SD_2`, so dividing `var_b` by `var_b + var_w` gives `var_b / (var_b + var_w)`, the exact same number as the ICC.

=== step === quiz
## Check: What an ICC of 0.35 Means for Classmates

A district fits a random-intercept model with no predictors and finds `ICC = 0.35`. What is the expected correlation between two randomly chosen students from the **same school**?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The ICC is both the share of total variance between schools (35%) and the expected correlation between two random classmates from the same school (0.35).", "no":"Remember the two equivalent readings of the ICC: the share of total variance sitting between schools equals the expected correlation between two classmates from the same school."}
- `0.65`, because within-school variance makes up the remaining 65%.
- `0.35`, because the shared school variance `var_b` divided by total variance `var_b + var_w` is the exact classmate correlation.
- `0.00`, because two different students in the same school are always independent.
::hint Divide the shared classmate covariance (`var_b`) by the product of their standard deviations (`var_b + var_w`).
::hint Compare `var_b / (var_b + var_w)` to the definition of the ICC.

=== step === concept
## How Random Noise Inflates School Means

Now that you can read the ICC both as a variance share and as a classmate correlation, return to estimating `var_b` from sample data, starting with the High panel's `137.3`.

Start with its `K = 3` school averages (`80`, `92`, `104`, each based on `m = 4` students). Dividing their squared deviations by `K - 1 = 2` gives a sample variance of `((80 - 92)^2 + (92 - 92)^2 + (104 - 92)^2) / 2 = 144`, and the average within-school variance is `26.7`.

Why is `144` slightly larger than the noise-adjusted between-school variance? Two variance pieces combine in the spread of 4-student school averages (`var(school means) = var_b + var_w / 4`):

- **School-level variance** (`var_b`): all 4 students in one school share that school's shift up or down, so averaging 4 classmates does not shrink `var_b`.
- **Averaged student scatter** (`var_w / 4`): the variance of an average of 4 independent scores shrinks by a factor of `4`, leaving `26.7 / 4 = 6.7` of leftover student-noise variance in the spread of school means.

Subtracting that `6.7` of leftover student noise gives the noise-adjusted between-school variance: `144 - 6.7 = 137.3`.

=== step === concept
## Turning ANOVA Mean Squares Into `var_b`

In R, `aov()` computes `MS_between` and `MS_within` so you can perform that noise subtraction directly. From the previous slide, a school mean of `m` students has variance `var(school means) = var_b + var_w / m`; multiplying by `m` gives `m * var_b + var_w`.

In a **balanced** study (equal students `m` in every school), that scaling makes `MS_between` roughly match `MS_within` (both estimating `var_w`) whenever true school means are identical.

| Mean square | What it measures | What it estimates |
|---|---|---|
| `MS_within` | Average squared scatter inside each school | `var_w` |
| `MS_between` | Variance of school means around the overall mean, multiplied by `m` | `var_w + m * var_b` |

On the High panel (`m = 4`), `MS_between = 4 * 144 = 576` and `MS_within = 26.7`. Subtracting `MS_within` peels out the student noise, and dividing by `m` brings `var_b` back onto the single-student variance scale:

`var_b = (MS_between - MS_within) / m = (576 - 26.7) / 4 = 137.3`

=== step === concept
## Computing Variance Components With aov()

Now compute those exact numbers for the High-clustering district (`m = 4` students per school). `summary(aov(...))[[1]]` extracts the ANOVA table, where row `1` (`school`) holds `MS_between` and row `2` (`Residuals`) holds `MS_within`.

```r
# Compute between- and within-school variance from ANOVA on 3 tiny schools
tiny_high <- data.frame(
  school = factor(rep(c("North", "Central", "South"), each = 4)),
  wcpm = c(74, 78, 82, 86, 86, 90, 94, 98, 98, 102, 106, 110)
)
tab <- summary(aov(wcpm ~ school, data = tiny_high))[[1]]
ms_b <- tab[1, "Mean Sq"]
ms_w <- tab[2, "Mean Sq"]
var_b <- (ms_b - ms_w) / 4
var_w <- ms_w
icc <- var_b / (var_b + var_w)
round(c(ms_b = ms_b, ms_w = ms_w, var_b = var_b, var_w = var_w, icc = icc), 3)
#>    ms_b    ms_w   var_b   var_w     icc 
#> 576.000  26.667 137.333  26.667   0.837 
```

`MS_between` is `576.000` and `MS_within` is `26.667`. Subtracting `26.667` strips out the student-level noise, and dividing by `m = 4` rescales the gap to `var_b = 137.333`, giving an ICC of `0.837` (`83.7%` of variance between schools).

=== step === quiz
## Check: Peel Out the Within-Group Noise

Complete the rule for computing balanced between-group variance from an ANOVA table.

::fill-blank {"gate":true, "prompt":"To estimate between-group variance from balanced ANOVA, start with MS_between, subtract ___ to strip out student-level noise, and divide by ___ to scale back to a single student.", "blanks":["MS_within","m"], "bank":["MS_within","m","var_w","MS_between"], "ok":"Spot on. Because MS_between estimates var_w plus m times var_b, you subtract MS_within (which estimates var_w directly) and divide by the group size m.", "no":"Remember what MS_between estimates in a balanced design: var_w plus m times var_b. Reverse those two operations in order."}
::hint First remove the piece that comes purely from variation inside each school.
::hint Divide by the number of students inside each school.

=== step === concept
## Matching ANOVA With a Mixed Model

Now return to the district's `K = 16` schools with `m = 20` students each (`N = 320` students total). With an **unconditional random-intercept model** in `nlme::lme()`, you include no predictors other than the intercept `~ 1` and let each school shift up or down via `random = ~ 1 | school`.

On balanced data, `VarCorr()` from `lme()` and the ANOVA mean-squares formula give identical estimates (whenever `var_b` is above zero). Mixed models also keep working when schools have unequal numbers of students, where the single-`m` ANOVA shortcut breaks down.

Below, `set.seed(169)` simulates the 320-student pilot using random school shifts (SD `10`) plus individual student noise (SD `17.3`) to match Slide 1's summary (mean near `89.7`, variance near `404`). `sprintf("S%02d", 1:16)` creates labels `"S01"` through `"S16"`.

```r
# Compare nlme::lme() and ANOVA mean squares on 16 schools x 20 students
library(nlme)
set.seed(169)
reading <- data.frame(
  school = factor(rep(sprintf("S%02d", 1:16), each = 20)),
  wcpm = round(90 + rep(rnorm(16, 0, 10), each = 20) + rnorm(320, 0, 17.3), 1)
)
fit_lme <- lme(wcpm ~ 1, random = ~ 1 | school, data = reading)
VarCorr(fit_lme)
tab <- summary(aov(wcpm ~ school, data = reading))[[1]]
var_b <- (tab[1, "Mean Sq"] - tab[2, "Mean Sq"]) / 20
var_w <- tab[2, "Mean Sq"]
round(c(var_b = var_b, var_w = var_w, icc = var_b / (var_b + var_w)), 4)
#> school = pdLogChol(1) 
#>             Variance StdDev   
#> (Intercept)  99.3175  9.965817
#> Residual    310.3555 17.616909
#>    var_b    var_w      icc 
#>  99.3175 310.3555   0.2424 
```

Both methods report `var_b = 99.32` and `var_w = 310.36`, giving **ICC = 0.2424**. Roughly a quarter (`24.2%`) of reading-fluency variation lives at the school level.

=== step === concept
## Extracting Numbers From VarCorr

To save `fit_lme`'s ICC for the study-sizing steps ahead, watch out for one formatting quirk when storing `vc <- VarCorr(fit_lme)`.

`VarCorr(fit_lme)` looks like a numeric matrix when printed, but `nlme` stores its entries as **text strings** so it can format spaces cleanly. If you try `vc[1, "Variance"] / (vc[1, "Variance"] + vc[2, "Variance"])`, R throws a non-numeric error.

Wrap each cell in `as.numeric()` before computing the ICC. Row 1 holds the school `(Intercept)` variance (`var_b`), and row 2 holds the `Residual` variance (`var_w`).

```r
# Pull numeric variance components out of VarCorr() to compute the ICC
library(nlme)
set.seed(169)
reading <- data.frame(
  school = factor(rep(sprintf("S%02d", 1:16), each = 20)),
  wcpm = round(90 + rep(rnorm(16, 0, 10), each = 20) + rnorm(320, 0, 17.3), 1)
)
fit_lme <- lme(wcpm ~ 1, random = ~ 1 | school, data = reading)
vc <- VarCorr(fit_lme)
var_b <- as.numeric(vc[1, "Variance"])
var_w <- as.numeric(vc[2, "Variance"])
icc <- var_b / (var_b + var_w)
round(c(var_b = var_b, var_w = var_w, icc = icc), 4)
#>    var_b    var_w      icc 
#>  99.3175 310.3555   0.2424 
```

That gives you a clean, reusable numeric `icc = 0.2424`. Next, try fitting `lme()` yourself, then check two quick pilot edge details before sizing a larger study.

=== step === tryit
## Try It: Compute the ICC From lme

A smaller pilot (`schools10`) tests 10 schools with 12 students each. Replace the two `____` blanks to fit an unconditional random-intercept model using `lme()` with `school` as the grouping variable, then compute `icc` from `var_b` and `var_w`.

```r
# Fit an unconditional random-intercept model and compute the ICC
library(nlme)
set.seed(42)
schools10 <- data.frame(
  school = factor(rep(paste0("S", 1:10), each = 12)),
  wcpm = round(88 + rep(rnorm(10, 0, 9), each = 12) + rnorm(120, 0, 16), 1)
)
fit <- ____
vc <- VarCorr(fit)
var_b <- as.numeric(vc[1, "Variance"])
var_w <- as.numeric(vc[2, "Variance"])
icc <- ____
round(icc, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:nlme::)?lme[ \\t]*[(]\\s*(?:(?:fixed\\s*=\\s*)?wcpm\\s*~\\s*1\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*(?:data\\s*=\\s*)?schools10|(?:fixed\\s*=\\s*)?wcpm\\s*~\\s*1\\s*,\\s*(?:data\\s*=\\s*)?schools10\\s*,\\s*(?:random\\s*=\\s*)?~\\s*1\\s*\\|\\s*school|random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1\\s*,\\s*data\\s*=\\s*schools10|random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*data\\s*=\\s*schools10\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1|data\\s*=\\s*schools10\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school|data\\s*=\\s*schools10\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1)(?:\\s*,\\s*(?:method\\s*=\\s*(?:\"REML\"|\\x27REML\\x27)|na\\.action\\s*=\\s*(?:stats::)?na\\.(?:omit|fail|exclude)|keep\\.data\\s*=\\s*(?:TRUE|T)))*\\s*[)]|[(][ \\t]*(?:(?:nlme::)?lme[ \\t]*[(]\\s*(?:(?:fixed\\s*=\\s*)?wcpm\\s*~\\s*1\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*(?:data\\s*=\\s*)?schools10|(?:fixed\\s*=\\s*)?wcpm\\s*~\\s*1\\s*,\\s*(?:data\\s*=\\s*)?schools10\\s*,\\s*(?:random\\s*=\\s*)?~\\s*1\\s*\\|\\s*school|random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1\\s*,\\s*data\\s*=\\s*schools10|random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*data\\s*=\\s*schools10\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1|data\\s*=\\s*schools10\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school|data\\s*=\\s*schools10\\s*,\\s*random\\s*=\\s*~\\s*1\\s*\\|\\s*school\\s*,\\s*fixed\\s*=\\s*wcpm\\s*~\\s*1)(?:\\s*,\\s*(?:method\\s*=\\s*(?:\"REML\"|\\x27REML\\x27)|na\\.action\\s*=\\s*(?:stats::)?na\\.(?:omit|fail|exclude)|keep\\.data\\s*=\\s*(?:TRUE|T)))*\\s*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vc[ \\t]*(?:<-|=)[ \\t]*(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*fit[ \\t]*[)]|[(][ \\t]*(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*fit[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*var_b[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*vc[ \\t]*\\x5B[ \\t]*1[ \\t]*,[ \\t]*(?:\"Variance\"|\\x27Variance\\x27)[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*vc[ \\t]*\\x5B[ \\t]*1[ \\t]*,[ \\t]*(?:\"Variance\"|\\x27Variance\\x27)[ \\t]*\\x5D[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*var_w[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*vc[ \\t]*\\x5B[ \\t]*2[ \\t]*,[ \\t]*(?:\"Variance\"|\\x27Variance\\x27)[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*vc[ \\t]*\\x5B[ \\t]*2[ \\t]*,[ \\t]*(?:\"Variance\"|\\x27Variance\\x27)[ \\t]*\\x5D[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*icc[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*\\+[ \\t]*(?:(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)])|[(][ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*[)])[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*\\+[ \\t]*(?:(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)])|[(][ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*[)])[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:var_b|[(][ \\t]*var_b[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_w|[(][ \\t]*var_w[ \\t]*[)])|(?:var_w|[(][ \\t]*var_w[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:var_b|[(][ \\t]*var_b[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:[ \\t]*(?:#[^\\n]*|(?!schools10[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*schools10[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!schools10[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!schools10[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!fit[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*fit[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!fit[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!fit[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*vc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!var_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*var_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!var_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!var_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!var_w[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*var_w[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!var_w[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!var_w[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=[ \\t]*fit[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!vc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bfit\\b)(?!fit[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!vc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bfit\\b)(?!fit[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*fit[ \\t]*(?:<-|=)(?![=])|$))(?=[ \\t]*vc[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!var_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvc\\b)(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!var_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvc\\b)(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*vc[ \\t]*(?:<-|=)(?![=])|$))(?=[ \\t]*vc[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!var_w[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvc\\b)(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!var_w[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvc\\b)(?!vc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*vc[ \\t]*(?:<-|=)(?![=])|$))(?=[ \\t]*var_b[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvar_b\\b)(?!var_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvar_b\\b)(?!var_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*var_b[ \\t]*(?:<-|=)(?![=])|$))(?=[ \\t]*var_w[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvar_w\\b)(?!var_w[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bvar_w\\b)(?!var_w[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*var_w[ \\t]*(?:<-|=)(?![=])|$))[\\s\\S]*$","gate":true,"ok":"Nice work. Your model returns var_b = 80.25 and var_w = 268.57, putting the ICC at 0.230 (23.0% of variance between schools).","no":"Check both blanks: pass wcpm ~ 1, random = ~ 1 | school, and data = schools10 to lme(), and divide var_b by the total variance (var_b + var_w)."}
::hint Use lme(wcpm ~ 1, random = ~ 1 | school, data = schools10) for the unconditional model.
::hint Remember ICC is the between-school share of total variance: var_b / (var_b + var_w).
::solution
```r
# Fit an unconditional random-intercept model and compute the ICC
library(nlme)
set.seed(42)
schools10 <- data.frame(
  school = factor(rep(paste0("S", 1:10), each = 12)),
  wcpm = round(88 + rep(rnorm(10, 0, 9), each = 12) + rnorm(120, 0, 16), 1)
)
fit <- lme(wcpm ~ 1, random = ~ 1 | school, data = schools10)
vc <- VarCorr(fit)
var_b <- as.numeric(vc[1, "Variance"])
var_w <- as.numeric(vc[2, "Variance"])
icc <- var_b / (var_b + var_w)
round(icc, 3)
#> [1] 0.23
```

=== step === concept
## Comparing var_b + var_w Against Ordinary var()

First of our two quick pilot checks before study sizing: notice that `var_b + var_w` equals `99.3175 + 310.3555 = 409.67`, slightly above the "near 404" overall variance on Slide 1. Here is the exact gap between those two numbers.

```r
# Compare the sum of variance components against ordinary var()
set.seed(169)
reading <- data.frame(
  school = factor(rep(sprintf("S%02d", 1:16), each = 20)),
  wcpm = round(90 + rep(rnorm(16, 0, 10), each = 20) + rnorm(320, 0, 17.3), 1)
)
tab <- summary(aov(wcpm ~ school, data = reading))[[1]]
var_b <- (tab[1, "Mean Sq"] - tab[2, "Mean Sq"]) / 20
var_w <- tab[2, "Mean Sq"]
var_total <- var(reading$wcpm)
round(c(sum_components = var_b + var_w, var_total = var_total), 2)
#> sum_components      var_total 
#>         409.67         403.76 
```

Here `sum_components = 409.67` sits `5.91` above ordinary `var_total = 403.76` (about `1.5%` higher). Next, see the exact ANOVA degrees-of-freedom reason why ordinary `var()` lands slightly lower.

=== step === concept
## Splitting Total Variation by Degrees of Freedom

Recall our pilot has `K = 16` schools, `m = 20` students per school, and `N = 320` students total. ANOVA splits the total squared deviations around the overall mean (the numerator of ordinary `var()`) into two additive pieces: `SS_between + SS_within`.

Each sum of squares equals its degrees of freedom times its mean square:

| Piece | Degrees of freedom | Sum of squares |
|---|---:|---|
| Between schools | `df_between = K - 1 = 15` | `SS_between = 15 * MS_between` |
| Within schools | `df_within = K * (m - 1) = 304` | `SS_within = 304 * MS_within` |
| **Total** | `N - 1 = 319` | `SS_between + SS_within` |

Each school uses 1 degree of freedom for its own mean, leaving `16 * 19 = 304` within-school degrees of freedom. Next, substitute `var_b` and `var_w` into those two rows.

=== step === concept
## Why Ordinary `var()` Lands Slightly Lower

Rearranging our sample definitions (`var_b = (MS_between - MS_within) / 20` and `var_w = MS_within`) gives the exact algebraic equalities `MS_between = var_w + 20 * var_b` and `MS_within = var_w`. Plugging both into the previous slide's sum of squares (`15 * MS_between + 304 * MS_within`):

- `SS_between` = `15 * (var_w + 20 * var_b)` = `15 * var_w + 300 * var_b`
- `SS_within` = `304 * var_w`
- **Total sum of squares:** `SS_between + SS_within` = `319 * var_w + 300 * var_b`
- **Divide by** `N - 1 = 319`: `var_w` keeps weight `319 / 319` (`100%`), while `var_b` gets weight `300 / 319` (about `94%`).
- **Plug in the pilot numbers** (`var_w = 310.36`, `var_b = 99.32`): `310.36 + (300 / 319) * 99.32 = 403.76`, just below `409.67`.

=== step === quiz
## Check: Why `var_total` Is Slightly Smaller

Why does ordinary `var(reading$wcpm)` (`403.76`) sit slightly below `var_b + var_w` (`409.67`) on this 16-school pilot?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Pooling all 320 rows divides by N - 1 = 319, giving var_b weight 300 / 319 (about 94%) instead of 100%.", "no":"Look at the two weights after dividing 319 times var_w plus 300 times var_b by N - 1 = 319: var_w keeps 100%, while var_b gets 300 / 319."}
- Because `aov()` and `lme()` disagree on balanced data.
- Because dividing total sum of squares by `N - 1 = 319` weights `var_b` by `300 / 319` instead of `100%`.
- Because `var_w` is negative in clustered data.
::hint Compare `319 / 319` (the weight on `var_w`) with `300 / 319` (the weight on `var_b`).
::hint On balanced data with positive `var_b`, `aov()` and `lme()` agree exactly, and variance cannot be negative.

=== step === concept
## When Between-Group Variance Drops to Zero

Second of our two quick pilot checks before study sizing: what happens when school differences are tiny or absent? Occasionally, sample school means happen to land even closer together than random student noise would predict, so `MS_between` falls below `MS_within`. The raw ANOVA subtraction then turns negative.

Because a variance can never be negative, you clamp negative ANOVA estimates to `0` using `max(0, raw_var_b)`. That matches what `nlme::lme()` does internally, shrinking the `(Intercept)` variance right down to the zero boundary.

```r
# Show what happens when MS_between falls below MS_within
library(nlme)
flat <- data.frame(
  school = factor(rep(c("Oak", "Pine", "Elm"), each = 4)),
  wcpm = c(74, 88, 96, 106, 76, 86, 98, 108, 78, 90, 94, 108)
)
tab <- summary(aov(wcpm ~ school, data = flat))[[1]]
raw_var_b <- (tab[1, "Mean Sq"] - tab[2, "Mean Sq"]) / 4
clamped_var_b <- max(0, raw_var_b)
icc <- clamped_var_b / (clamped_var_b + tab[2, "Mean Sq"])
round(c(ms_b = tab[1, "Mean Sq"], ms_w = tab[2, "Mean Sq"], raw = raw_var_b, icc = icc), 2)
VarCorr(lme(wcpm ~ 1, random = ~ 1 | school, data = flat))
#>   ms_b   ms_w    raw    icc 
#>   2.33 176.78 -43.61   0.00 
#> school = pdLogChol(1) 
#>             Variance     StdDev      
#> (Intercept) 1.828626e-07 4.276244e-04
#> Residual    1.450606e+02 1.204411e+01
```

Here `raw = -43.61` clamps cleanly to `0`, giving `ICC = 0.00`, while `lme()` drives the school variance to `1.83e-07` (essentially zero).

Notice that `lme()`'s `Residual` variance drops from `ms_w = 176.78` to `145.06`. Once `lme()` pins the school `(Intercept)` variance near zero, it pools all remaining variation across the 12 students into the residual variance (`var(flat$wcpm) = 145.06`).

=== step === quiz
## Check: Negative Raw Variance

Predict what this R snippet prints when `ms_b` is far below `ms_w`.

::predict {"correct":2, "gate":true, "code":"ms_b <- 12; ms_w <- 100; var_b <- max(0, (ms_b - ms_w) / 10); round(var_b / (var_b + ms_w), 2)", "ok":"Exactly right. Because max(0, -8.8) returns 0, the numerator is 0 and the reported ICC is 0.", "no":"Trace max(0, (12 - 100) / 10) first. Variance cannot be negative, so the negative raw difference is clamped to zero before dividing."}
- -0.09
- 0
- 0.11
- 0.88
::hint What does max(0, -8.8) return?
::hint Zero divided by any positive number equals zero.

=== step === concept
## Why 320 Students Do Not Act Like 320

Now connect the district's `ICC = 0.2424` back to the colleague's mistake. When classmates share a school environment, each extra student in the same school echoes information you already collected.

Picture 20 classmates from one school:

- If `ICC = 0`, they act like 20 independent scores (variance multiplier `1`).
- If `ICC = 1`, they act like 20 identical copies of one score, so averaging them gives the variance of 1 score (`var / 1` instead of `var / 20`, a variance multiplier of `20`).

That multiplier is the **design effect (DEFF)**, which measures how much clustering inflates the variance of a sample mean compared to independent sampling:

`DEFF = 1 + (m - 1) * ICC`

- `1` represents a student's own fresh contribution.
- `(m - 1) * ICC` adds the shared correlation overlap from their `m - 1` classmates.

=== step === concept
## Checking DEFF Against lme() Standard Errors

`DEFF` inflates variance, so taking its square root (`sqrt(DEFF)`) gives the inflation factor for a standard error.

Below, `summary(fit_lme)$tTable[1, "Std.Error"]` pulls the mixed-model standard error of the district mean so you can compare `se_lme / se_naive` directly against `sqrt(DEFF)`.

```r
# Compare the naive SE against the mixed-model SE and sqrt(DEFF)
library(nlme)
set.seed(169)
reading <- data.frame(
  school = factor(rep(sprintf("S%02d", 1:16), each = 20)),
  wcpm = round(90 + rep(rnorm(16, 0, 10), each = 20) + rnorm(320, 0, 17.3), 1)
)
fit_lme <- lme(wcpm ~ 1, random = ~ 1 | school, data = reading)
vc <- VarCorr(fit_lme)
var_b <- as.numeric(vc[1, "Variance"])
var_w <- as.numeric(vc[2, "Variance"])
icc <- var_b / (var_b + var_w)
deff <- 1 + (20 - 1) * icc
se_naive <- sqrt(var(reading$wcpm) / nrow(reading))
se_lme <- summary(fit_lme)$tTable[1, "Std.Error"]
round(c(deff = deff, sqrt_deff = sqrt(deff), se_naive = se_naive, se_lme = se_lme, ratio = se_lme / se_naive), 3)
#>      deff sqrt_deff  se_naive    se_lme     ratio 
#>     5.606     2.368     1.123     2.679     2.385 
```

The honest `lme()` standard error (`se_lme = 2.679` WCPM) is **2.39 times wider** than the naive calculation (`se_naive = 1.123` WCPM). That observed `ratio = 2.385` closely matches `sqrt_deff = 2.368`; the tiny gap comes solely from `var_b + var_w` (`409.67`) sitting just above the pooled sample variance (`403.76`).

=== step === concept
## Turning DEFF Into Effective Sample Size

With `DEFF = 5.606` quantifying the variance penalty, you can translate the 320-student pilot into an equivalent count of independent students.

Divide total students `N = K * m` by `DEFF` (since the variance of a mean scales as `1 / n`) to find the **effective sample size** (`n_eff`), the number of independent students that carry the same precision:

- **Formula:** `n_eff = N / DEFF`
- **District pilot** (`K = 16` schools, `m = 20` students per school, `N = 320`, `ICC = 0.2424`): `DEFF = 5.606`, so `n_eff = 320 / 5.606 = 57.1`.

Those 320 rows buy roughly the same precision as **57 independent students**. Try the same formula on a smaller study next.

=== step === quiz
## Check: Estimate the Effective Sample Size

A neighboring study plans **10 schools** with **11 students per school** (`N = 110` students total) and expects `ICC = 0.20`. Slide to the study's effective sample size (`n_eff`).

::slider-guess {"gate":true, "min":10, "max":110, "step":1, "start":80, "answer":37, "tol":3, "label":"Effective sample size (n_eff) for 10 schools x 11 students at ICC = 0.20", "unit":" students", "ok":"Nailed it. DEFF is 1 + (11 - 1) times 0.20 = 3.0, so 110 / 3.0 = 36.7 effective independent students.", "no":"Compute DEFF first using 1 + (m - 1) times ICC with m = 11 and ICC = 0.20, then divide N = 110 by DEFF."}
::hint Start with DEFF = 1 + (11 - 1) times 0.20 = 1 + 2 = 3.0.
::hint Now divide 110 total students by 3.0.

=== step === concept
## Why Adding Students Hits a Hard Ceiling

Now look at what happens in the district's `K = 16` schools (`ICC = 0.2424`) when you hold the number of schools fixed and keep cranking `m` (students per school) upward:

| Schools (`K`) | Students/school (`m`) | Total (`N`) | `DEFF` | `n_eff` |
|---:|---:|---:|---:|---:|
| 16 | 10 | 160 | 3.18 | 50.3 |
| 16 | 20 | 320 | 5.61 | 57.1 |
| 16 | 40 | 640 | 10.45 | 61.2 |
| 16 | 200 | 3,200 | 49.24 | 65.0 |

As `m` grows large, `1 + (m - 1) * ICC` behaves like `m * ICC`, so `m` cancels out of `K * m / (m * ICC)`. That leaves a hard ceiling of **K / ICC**. With 16 schools at `ICC = 0.2424`, `n_eff` can never pass `16 / 0.2424 = 66.0`, no matter how many students you test.

=== step === widget
## Watch Extra Students Hit a Ceiling

Here are the effective sample sizes (rounded to 1 decimal) for the district's **16 schools** (`ICC = 0.2424`) as you test from 10 to 60 students per school (`160` to `960` total students). Toggle between `bar` and `line` to see the gains flatten out, and click Run to plot the dashed `66.0` ceiling line on a 0-to-72 scale.

::widget chart-plotter {"data":[{"x":"10/sch","y":50.3},{"x":"20/sch","y":57.1},{"x":"30/sch","y":59.8},{"x":"40/sch","y":61.2},{"x":"50/sch","y":62.1},{"x":"60/sch","y":62.7}],"geoms":["bar","line"],"x":"students_per_school","y":"effective_n","code":{"bar":"ggplot(df, aes(factor(students_per_school, levels = students_per_school), effective_n)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 66.0, linetype = \"dashed\", color = \"#b45309\") +\n  coord_cartesian(ylim = c(0, 72)) +\n  labs(x = \"Students per school (16 schools fixed)\", y = \"Effective sample size\")","line":"ggplot(df, aes(factor(students_per_school, levels = students_per_school), effective_n, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  geom_hline(yintercept = 66.0, linetype = \"dashed\", color = \"#b45309\") +\n  coord_cartesian(ylim = c(0, 72)) +\n  labs(x = \"Students per school (16 schools fixed)\", y = \"Effective sample size\")"}}

Going from `20/sch` (320 tests) to `40/sch` (640 tests) doubles your testing bill yet lifts `n_eff` from `57.1` to just `61.2`.

=== step === concept
## More Students per School vs. More Schools

Now put both budget paths on the same axes at `ICC = 0.2424`. The amber curve holds `K = 16` schools fixed and adds more students per school. The emerald line keeps `m = 20` students per school and adds more schools.

<img src="www/lesson-diagrams/Reading-Variance-Components-and-the-ICC/neff-ceiling-vs-schools.svg" alt="Line chart comparing effective sample size against total students tested at ICC 0.2424: holding 16 schools hits a ceiling below 66.0 while adding more schools climbs linearly to 114.2 at 640 students" class="lesson-diagram">

That answers the district's budget question cleanly. For the exact same 640 student tests, **Option A** (`16 x 40`) buys only `+4.1` effective students (`57.1` to `61.2`). By contrast, **Option B** (`32 x 20`) doubles your information to **114.2** (`+57.1` effective students, beating Option A by `52.9`, computed from unrounded values).

=== step === quiz
## Check: Match Each Study-Sizing Quantity

Match each quantity on the left to its plain-English meaning.

::match {"gate":true, "prompt":"Pair each quantity with its meaning.", "pairs":[["ICC","Share of total variance sitting between schools"],["DEFF","Factor showing how much clustering inflates variance"],["n_eff","Equivalent number of independent observations"],["K / ICC","Hard ceiling on n_eff when m keeps growing"]], "ok":"Every pair matches. ICC sets the clustering strength, DEFF measures the variance penalty, n_eff translates N into independent units, and K / ICC marks the brick wall when K stays fixed.", "no":"Look at the role each symbol plays: ICC is a proportion, DEFF is a variance multiplier, n_eff is a sample size, and K / ICC is a limit."}
::hint Start with ICC (a share between 0 and 1) and n_eff (an effective headcount).
::hint DEFF multiplies variance (and appears in the denominator of n_eff).

=== step === concept
## Linking Effective Sample Size to Standard Error

Before comparing Option A and Option B in R, connect `n_eff` directly to the standard error of the district average.

The variance of one school average combines the school-level variance (`var_b`) with the variance of an `m`-student average (`var_w / m`). Averaging `K` independent schools divides that variance by `K`, giving a district-mean standard error of `sqrt((var_b + var_w / m) / K)`.

Check that against the independent-sample formula `sqrt((var_b + var_w) / n_eff)` on our pilot (`K = 16`, `m = 20`, `var_b = 99.32`, `var_w = 310.36`, unrounded `var_b + var_w = 409.67`, `n_eff = 57.1`):

- **Two-component formula:** `sqrt((99.32 + 310.36 / 20) / 16) = 2.68` WCPM.
- **Effective-sample formula:** `sqrt(409.67 / 57.1) = 2.68` WCPM.

=== step === concept
## Why Both Standard Error Formulas Always Match

Those two formulas did not match `2.68` by coincidence. Start from the variance of an `n_eff`-student independent mean, `(var_b + var_w) / n_eff`, and substitute `n_eff = K * m / DEFF` with `DEFF = 1 + (m - 1) * var_b / (var_b + var_w)`:

- **Flip the fraction:** `(var_b + var_w) / (K * m / DEFF)` becomes `((var_b + var_w) * DEFF) / (K * m)`.
- **Cancel total variance in the numerator:** `(var_b + var_w) * (1 + (m - 1) * var_b / (var_b + var_w))` simplifies to `(var_b + var_w) + (m - 1) * var_b = var_w + m * var_b`.
- **Divide by total students:** `(var_w + m * var_b) / (K * m)` equals `(var_b + var_w / m) / K`. Taking the square root gives the exact same standard error for any `K`, `m`, and `ICC`.

=== step === concept
## Testing Option A and Option B in R

Now compare the district's current `16 x 20` pilot directly against **Option A** (`16 x 40`) and **Option B** (`32 x 20`) in one compact base-R table.

```r
# Compare current 16 x 20 design against Option A and Option B
var_b <- 99.3175
var_w <- 310.3555
icc <- var_b / (var_b + var_w)
plans <- data.frame(
  plan = c("Current", "Option A", "Option B"),
  K = c(16, 16, 32),
  m = c(20, 40, 20)
)
plans$N <- plans$K * plans$m
deff_raw <- 1 + (plans$m - 1) * icc
plans$DEFF <- round(deff_raw, 2)
plans$n_eff <- round(plans$N / deff_raw, 1)
plans$exp_se <- round(sqrt((var_b + var_w / plans$m) / plans$K), 2)
plans
#>       plan  K  m   N  DEFF n_eff exp_se
#> 1  Current 16 20 320  5.61  57.1   2.68
#> 2 Option A 16 40 640 10.45  61.2   2.59
#> 3 Option B 32 20 640  5.61 114.2   1.89
```

Doubling students per school barely nudges the expected standard error (`2.68` to `2.59` WCPM). Doubling the schools cuts it from `2.68` to `1.89` WCPM, a 29% reduction.

=== step === tryit
## Try It: Compare Two Follow-Up Plans

A second district can afford **360 student tests** with expected `ICC = 0.25`. Plan A tests 12 schools with 30 students each (`DEFF = 8.25`, `n_eff = 43.6`). Compute `deff_b` and `neff_b` for **Plan B** (18 schools, 20 students each) using `K_b`, `m_b`, `icc`, and `deff_b`.

```r
# Compute the design effect and effective sample size for Plan B (18 schools x 20 students)
K_b <- 18
m_b <- 20
icc <- 0.25
deff_b <- ____
neff_b <- ____
round(c(DEFF = deff_b, n_eff = neff_b), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*K_b[ \\t]*(?:<-|=)[ \\t]*(?:18|[(][ \\t]*(?:18)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_b[ \\t]*(?:<-|=)[ \\t]*(?:20|[(][ \\t]*(?:20)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*icc[ \\t]*(?:<-|=)[ \\t]*(?:0?\\.25|[(][ \\t]*(?:0?\\.25)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*deff_b[ \\t]*(?:<-|=)[ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])[ \\t]*[)])|(?:(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])[ \\t]*[)])[ \\t]*\\+[ \\t]*1)|[(][ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])[ \\t]*[)])|(?:(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*\\*[ \\t]*icc|icc[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*-[ \\t]*1[ \\t]*[)])[ \\t]*[)])[ \\t]*\\+[ \\t]*1))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*neff_b[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:K_b[ \\t]*\\*[ \\t]*m_b|m_b[ \\t]*\\*[ \\t]*K_b)|[(][ \\t]*(?:K_b[ \\t]*\\*[ \\t]*m_b|m_b[ \\t]*\\*[ \\t]*K_b)[ \\t]*[)])[ \\t]*/[ \\t]*deff_b|K_b[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)]|m_b[ \\t]*\\*[ \\t]*[(][ \\t]*K_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)]|[(][ \\t]*K_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)][ \\t]*\\*[ \\t]*m_b|[(][ \\t]*m_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)][ \\t]*\\*[ \\t]*K_b)|[(][ \\t]*(?:(?:(?:(?:K_b[ \\t]*\\*[ \\t]*m_b|m_b[ \\t]*\\*[ \\t]*K_b)|[(][ \\t]*(?:K_b[ \\t]*\\*[ \\t]*m_b|m_b[ \\t]*\\*[ \\t]*K_b)[ \\t]*[)])[ \\t]*/[ \\t]*deff_b|K_b[ \\t]*\\*[ \\t]*[(][ \\t]*m_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)]|m_b[ \\t]*\\*[ \\t]*[(][ \\t]*K_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)]|[(][ \\t]*K_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)][ \\t]*\\*[ \\t]*m_b|[(][ \\t]*m_b[ \\t]*/[ \\t]*deff_b[ \\t]*[)][ \\t]*\\*[ \\t]*K_b))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:[ \\t]*(?:#[^\\n]*|(?!K_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*K_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!K_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!K_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!m_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*m_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!m_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!m_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*icc[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!icc[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!deff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*deff_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!deff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!deff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=(?:[ \\t]*(?:#[^\\n]*|(?!neff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?[;\\n])*(?:[ \\t]*neff_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*(?:#[^\\n]*)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!neff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*|[ \\t]*(?:#[^\\n]*|(?!neff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)$)(?=[ \\t]*deff_b[ \\t]*(?:<-|=)(?![=])|[ \\t]*(?:#[^\\n]*|(?!neff_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bdeff_b\\b)(?!deff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?(?:[;\\n][ \\t]*(?:#[^\\n]*|(?!neff_b[ \\t]*(?:<-|=)(?![=])[^;#\\n]*\\bdeff_b\\b)(?!deff_b[ \\t]*(?:<-|=)(?![=]))[^ \\t;#\\n][^;#\\n]*(?:#[^\\n]*)?)?)*(?:[;\\n][ \\t]*deff_b[ \\t]*(?:<-|=)(?![=])|$))[\\s\\S]*$","gate":true,"ok":"Well done. Plan B drops DEFF from 8.25 to 5.75 and lifts n_eff from 43.6 to 62.61 using the exact same 360 tests.","no":"Check both formulas: deff_b uses 1 + (m_b - 1) times icc, and neff_b divides total tests (K_b times m_b) by deff_b."}
::hint Remember DEFF uses cluster size m_b, not the number of schools K_b.
::hint Multiply K_b times m_b for total students N, then divide by deff_b.
::solution
```r
# Compute the design effect and effective sample size for Plan B (18 schools x 20 students)
K_b <- 18
m_b <- 20
icc <- 0.25
deff_b <- 1 + (m_b - 1) * icc
neff_b <- (K_b * m_b) / deff_b
round(c(DEFF = deff_b, n_eff = neff_b), 2)
#>  DEFF n_eff 
#>  5.75 62.61 
```

=== step === concept
## When Adding More Students Still Helps

Adding schools wins decisively when ICC is substantial, yet it is not a blind rule for every study. Recruiting extra students per school still buys real precision in three common cases:

- **Tiny ICC (near 0.01 to 0.05):** `DEFF` stays modest, and the `K / ICC` ceiling sits far away (`16 / 0.02 = 800` effective students).
- **Within-school comparisons:** if you compare students against classmates inside the same school, school-level shifts cancel out.
- **Extreme school recruitment costs:** if onboarding one new school costs thousands while testing one extra student costs pocket change, a larger `m` can still deliver more `n_eff` per dollar.

```r
# Compare n_eff across the same plans when ICC is 0.02 vs 0.2424
K <- c(16, 16, 32)
m <- c(20, 40, 20)
N <- K * m
data.frame(
  plan = c("16 x 20", "16 x 40", "32 x 20"),
  N = N,
  neff_low_icc = round(N / (1 + (m - 1) * 0.02), 1),
  neff_high_icc = round(N / (1 + (m - 1) * 0.2424), 1)
)
#>      plan   N neff_low_icc neff_high_icc
#> 1 16 x 20 320        231.9          57.1
#> 2 16 x 40 640        359.6          61.2
#> 3 32 x 20 640        463.8         114.2
```

At `ICC = 0.02`, doubling students per school pushes `n_eff` from `231.9` to `359.6` (still below `463.8` for doubling schools, yet far from a brick wall).

=== step === quiz
## Check: Apply the Full Picture

Select **all** statements that are true about clustered studies and variance components.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Adding schools multiplies n_eff without increasing DEFF, and negative raw ANOVA between-group variance clamps to 0.", "no":"Check each option against the formulas: DEFF depends on m (not K), doubling m stalls below K / ICC when ICC is 0.24, and an ICC near 0 means classmates vary just as much as strangers."}
- With m fixed, doubling the number of schools doubles n_eff while keeping DEFF unchanged.
- Doubling students per school when ICC is 0.24 doubles n_eff just like doubling schools.
- When MS_between falls below MS_within, the clamped variance estimate and ICC are 0.
- An ICC near 0 means two students in the same school score almost identically.
::hint For option 2, remember Option A moved n_eff from 57.1 to 61.2, nowhere near double.
::hint For option 4, recall which pole of 0 to 1 means classmates match closely.

=== step === concept
## Summary Cheatsheet

Keep these four linked formulas together whenever you inspect grouped data or size a clustered study.

| Quantity | Formula | District pilot (`16 x 20`) | Decision it guides |
|---|---|---|---|
| Between variance | `(MS_between - MS_within) / m` or `VarCorr(lme(...))` | `99.32` (`var_w = 310.36`) | How far apart groups sit vs. individuals inside them |
| ICC | `var_b / (var_b + var_w)` | `0.2424` (24.2%) | Share of total variance at the group level |
| Design effect | `1 + (m - 1) * ICC` | `5.61` | How strongly clustering inflates variance |
| Effective `n` | `N / DEFF` (ceiling `K / ICC`) | `57.1` (ceiling `66.0`) | Whether to recruit more groups (`K`) or larger `m` |

=== step === concept
## References

::prose-only the sources are text, not a visual

- [CRAN: nlme Package Reference Manual](https://cran.r-project.org/package=nlme) for `lme()` and `VarCorr()` documentation.
- [R Documentation: Fitting an Analysis of Variance Model (aov)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html) for balanced ANOVA tables and mean squares.
- [Pinheiro and Bates (2000), Mixed-Effects Models in S and S-PLUS](https://doi.org/10.1007/b98882) for linear mixed-effects theory and variance component estimation.
- [Snijders and Bosker (2012), Multilevel Analysis (SAGE)](https://www.sagepub.com/en-us/nam/multilevel-analysis/book234191) for the intraclass correlation, design effect, and clustered sample-size planning.

=== step === complete
## Complete

You split total variation into between-group and within-group variance, computed the ICC from both balanced ANOVA mean squares and `nlme::lme()` via `VarCorr()`, and clamped negative raw estimates to zero.

You then translated that ICC into `DEFF` and `n_eff`, proving why adding more schools beats packing extra students into the same few schools when clustering is substantial.
