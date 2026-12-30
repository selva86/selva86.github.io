---
title: "Generalized Linear Models Lesson 6: Ordinal and Multinomial Logistic Regression"
description: "Tell ordered from unordered categories, fit polr() and multinom() in R, check proportional odds with binary splits and AIC, and predict class probabilities."
catalog_blurb: "Model ordered and unordered categories using ordinal and multinomial regression."
curriculum_id: "4.80.6"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "6"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Rates-Offsets-and-Unequal-Exposure"
course_next: "Too-Many-Zeros-and-the-Two-Ways-to-Model-Them"
lesson_access: "pro"
post_type: "LESSON"
webr: true
mathjax: true
target_minutes: "14"
keywords: "ordinal logistic regression, multinomial logistic regression, proportional odds, polr, multinom, relative risk ratio, cumulative odds ratio"
---

=== step === cover
## Ordinal and Multinomial Logistic Regression

<img src="www/lesson-scenes/Outcomes-with-an-Order-and-Outcomes-Without.svg" alt="Split sorting tray showing three ascending unequal emerald blocks for ordered tiers on the left and three flat equal-height tan tokens with a crossed-out tilted ruler for unordered choices on the right" class="lesson-scene-img">

At Silverlake Physical Therapy, every knee-rehab patient finishes a **6**-week program with two recorded labels: a recovery tier (limited, moderate, or full) and a follow-up format (paper handouts, video guides, or group classes).

An analyst assigned the numbers **1**, **2**, and **3** to both sets of labels and ran a straight-line model. On recovery tiers, that assumed the jump from limited to moderate equals the jump from moderate to full.

On follow-up formats, it was even worse: simply relabeling group from **3** to **1** flipped the slope from positive to negative on the exact same patients.

When your outcome is a set of labels instead of a yes/no flip, how do you model categories that have a real order without inventing distances, and categories that have no order at all?

=== step === concept
## Two Kinds of Three-Level Outcomes

Start by looking at four Silverlake patient records side by side. Both `tier` and `format` hold three text labels, yet those labels behave very differently. Here `sessions` counts rehab visits completed and `miles` measures miles driven from the clinic.

| patient | sessions | miles | tier | format |
|---:|---:|---:|---|---|
| 1 | 3 | 12 | limited | video |
| 2 | 6 | 3 | moderate | group |
| 3 | 9 | 8 | moderate | paper |
| 4 | 13 | 2 | full | group |

Notice the split between the last two columns:

- `tier` is **ordinal**: `limited`, `moderate`, and `full` have a real ranking from worst to best, even though the gaps between steps need not be equal.
- `format` is **nominal**: `paper`, `video`, and `group` are peer options with no natural order, so numbering them 1, 2, 3 invents a fake ranking.

Treating either column as ordinary numbers breaks the story. Ordered categories deserve a model that respects rank without assuming equal spacing; unordered categories deserve a model that treats labels purely as distinct choices.

=== step === quiz
## Quick Check: Ordered or Unordered?

Which of these outcomes are **ordinal** (ranked categories without guaranteed equal spacing)? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Pain severity and recovery tier both follow a clear low-to-high ranking, while insurance carrier and exercise format are unordered peer labels.", "no":"Look for categories where one label is clearly more or better than another, not just different names."}
- Pain severity: mild, moderate, severe
- Insurance carrier: Aetna, BlueCross, Medicare
- Recovery tier: limited, moderate, full
- Follow-up format: paper, video, group
::hint Ask whether swapping two labels would scramble a real progression.
::hint Peer choices and brand names have no built-in low-to-high direction.

=== step === concept
## Turning an Order into Cumulative Splits

Start with ordered outcomes like `tier` before returning to unordered formats. Suppose **100** patients who complete the same number of sessions end up split as **20** `limited`, **50** `moderate`, and **30** `full`. That gives proportions **0.20**, **0.50**, and **0.30**.

With three ordered tiers, you do not need three separate models. You draw **two cumulative splits**, dividing "at or below tier $k$" from "above tier $k$."

<img src="www/lesson-diagrams/Outcomes-with-an-Order-and-Outcomes-Without/cumulative-splits.svg" alt="Top bar divided into limited 0.20, moderate 0.50, and full 0.30; two aligned cumulative split bars below show Split 1 at 0.20 and Split 2 at 0.70" class="lesson-diagram">

Read the single-tier probabilities right off the two cuts:

- **Split 1** (`limited` vs `moderate` or `full`): `P(tier <= limited) = 0.20`.
- **Split 2** (`limited` or `moderate` vs `full`): `P(tier <= moderate) = 0.20 + 0.50 = 0.70`.
- Recover the middle and top tiers by subtraction: `moderate` is `0.70 - 0.20 = 0.50`, and `full` is `1 - 0.70 = 0.30`.

Once you know the two cut probabilities, the third tier is fixed automatically because all three must sum to 1.

=== step === concept
## One Shared Slope: Proportional Odds

Now connect those two splits to a predictor $x$, such as `sessions`. Suppose each extra session adds **+0.5** to the log-odds of landing in a **higher** tier at *both* cuts.

At Split 1, the odds of `moderate or full` vs `limited` multiply by `exp(0.5) = 1.65`. At Split 2, the odds of `full` vs `limited or moderate` *also* multiply by **1.65**.

That single-slope shortcut is **proportional-odds ordinal logistic regression**. For every cut $k$:

$$\log\frac{P(Y \le k)}{P(Y \gt k)} = \zeta_k - \beta x$$

- Here $Y$ is the ordered outcome (`tier`), and $\zeta_k$ (pronounced "zeta") is the log-odds of $Y \le k$ for split $k$ when $x = 0$.
- Notice the **minus sign** in front of $\beta x$, which matches R's `polr()` function. Flipping the fraction upside down (putting $P(Y \le k)$ on top) turns `+0.5` into `-0.5`, so in `polr()`'s formula $\beta$ itself stays `+0.5`.
- Because of that sign, a positive $\beta$ makes $\zeta_k - \beta x$ *smaller* as $x$ grows, lowering $P(Y \le k)$ and pushing probability mass *upward* into higher tiers. The shared multiplier $e^{\beta}$ is the **cumulative odds ratio**.

Because both cuts share the same slope $\beta$, the cumulative log-odds lines stay parallel across $x$ and never cross.

=== step === widget
## Slide the Predictor, Watch the Tiers Shift

Before fitting Silverlake's clinic data, try this general three-level (`low`, `medium`, `high`) sandbox. It uses a fixed slope of **1.1** and cutoffs **-1.2** and **1.0** with the exact $\zeta_k - \beta x$ sign rule above.

::widget ordinal-cumlogit {}

Drag the slider from negative to positive and watch probability flow steadily out of `low`, through `medium`, and into `high`. Because one shared slope drives both boundaries, the stacked bands shift together without ever crossing.

=== step === quiz
## Check: Compute One Tier Probability

A clinic model predicts `P(tier <= limited) = 0.15` and `P(tier <= moderate) = 0.62`. Slide to the probability of landing in `moderate` specifically.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.3, "answer":0.47, "tol":0.01, "label":"Probability of moderate tier", "unit":"", "ok":"Exact. Subtracting the first cumulative probability from the second isolates the middle tier: 0.62 - 0.15 = 0.47.", "no":"Remember that 0.62 includes both limited and moderate. Subtract the limited share (0.15) to isolate moderate."}
::hint P(limited) + P(moderate) = 0.62.
::hint Compute 0.62 minus 0.15.

=== step === concept
## Fitting Silverlake's Ordered Tiers with polr()

Now let us simulate **360** Silverlake patients with `sessions` between 2 and 14 and fit a proportional-odds model in R. The `polr()` function lives in `MASS`, a recommended package shipped with R, so load it with `library(MASS)`.

Two arguments do the heavy lifting:

- `ordered = TRUE` inside `factor()` locks the exact ranking `"limited" < "moderate" < "full"`.
- `Hess = TRUE` tells `polr()` to save the curvature matrix so `summary()` can report standard errors and t-values.

In the simulation below, `0.45` is the true slope, `2.2` and `4.8` are the true cutoffs (which `polr()` recovers close to `0.390`, `1.667`, and `4.171`), and comparing one random draw `u` in `[0, 1]` against the two cumulative probabilities assigns each patient a tier.

```r
# Simulate 360 Silverlake patients and fit a proportional-odds model
library(MASS)
set.seed(52); sessions <- sample(2:14, 360, replace = TRUE)
eta <- 0.45 * sessions; u <- runif(360)
raw <- ifelse(u < plogis(2.2 - eta), "limited",
              ifelse(u < plogis(4.8 - eta), "moderate", "full"))
rehab <- data.frame(sessions = sessions,
                    tier = factor(raw, c("limited", "moderate", "full"), ordered = TRUE))

m_ord <- polr(tier ~ sessions, data = rehab, Hess = TRUE)
table(rehab$tier)
#>
#>  limited moderate     full
#>       98      147      115
round(coef(summary(m_ord)), 3)
#>                  Value Std. Error t value
#> sessions         0.390      0.035  11.028
#> limited|moderate 1.667      0.260   6.416
#> moderate|full    4.171      0.349  11.948
```

Read the printed rows directly:

- Out of 360 patients, **98** finished `limited`, **147** `moderate`, and **115** `full`.
- The shared slope for `sessions` is **0.390** (SE **0.035**, t = **11.028**), clearly positive; notice `polr()` prints `t value` rather than `z value` or a `p`-value column like `glm()`.
- The two cutoffs at `sessions = 0` are **1.667** (`limited|moderate`) and **4.171** (`moderate|full`). Notice they climb in order, matching the rising tier rank.

=== step === concept
## Reading Thresholds and Odds Ratios

Log-odds estimates become easier to read once you pull out the cutoffs and exponentiate the slope. Here `m_ord$zeta` extracts the two cutoffs, while `coef(m_ord)` returns only the predictor slope (dropping the cutoffs that appeared in `coef(summary(m_ord))`).

```r
# Extract cutoffs and the shared cumulative odds ratio
library(MASS)
set.seed(52)
sessions <- sample(2:14, 360, replace = TRUE)
eta <- 0.45 * sessions; u <- runif(360)
raw <- ifelse(u < plogis(2.2 - eta), "limited",
              ifelse(u < plogis(4.8 - eta), "moderate", "full"))
rehab <- data.frame(sessions = sessions,
                    tier = factor(raw, c("limited", "moderate", "full"), ordered = TRUE))
m_ord <- polr(tier ~ sessions, data = rehab, Hess = TRUE)

round(m_ord$zeta, 3)
#> limited|moderate    moderate|full
#>            1.667            4.171
round(exp(coef(m_ord)), 3)
#> sessions
#>    1.478
```

Read both outputs directly:

- `m_ord$zeta` gives the two baseline cutoffs at `sessions = 0`: **1.667** (`limited|moderate`) and **4.171** (`moderate|full`).
- `exp(coef(m_ord))` = **1.478** is the shared **cumulative odds ratio**: each extra session multiplies the odds of landing in a **higher** recovery tier (both `moderate or full` vs `limited`, and `full` vs `limited or moderate`) by **1.478**, a **47.8%** jump in odds.

=== step === concept
## Checking the Minus Sign With predict()

Verify `polr()`'s minus sign on a 6-session patient by comparing `predict(..., type = "probs")` against manual `plogis(z - b * 6)` arithmetic. Here `unname()` strips the old label so the output prints clean names.

```r
# Verify polr()'s minus sign with predict() and plogis()
library(MASS)
set.seed(52)
sessions <- sample(2:14, 360, replace = TRUE)
eta <- 0.45 * sessions; u <- runif(360)
raw <- ifelse(u < plogis(2.2 - eta), "limited",
              ifelse(u < plogis(4.8 - eta), "moderate", "full"))
rehab <- data.frame(sessions = sessions,
                    tier = factor(raw, c("limited", "moderate", "full"), ordered = TRUE))
m_ord <- polr(tier ~ sessions, data = rehab, Hess = TRUE)

round(predict(m_ord, data.frame(sessions = 6), type = "probs"), 3)
#>  limited moderate     full
#>    0.337    0.524    0.138
b <- unname(coef(m_ord)); z <- m_ord$zeta
c1 <- unname(plogis(z[1] - b * 6)); c2 <- unname(plogis(z[2] - b * 6))
round(c(limited = c1, moderate = c2 - c1, full = 1 - c2), 3)
#>  limited moderate     full
#>    0.337    0.524    0.138
```

Read both lines side by side:

- At `sessions = 6`, `predict()` gives **0.337** `limited`, **0.524** `moderate`, and **0.138** `full` (they add to 0.999 only from 3-decimal rounding).
- Subtracting `b * 6` from `z[1]` and `z[2]` reproduces the exact same three numbers, confirming `polr()`'s minus sign works the way we wrote it.

=== step === quiz
## Check: Reading a Negative polr() Slope

A separate clinic model `polr(tier ~ age_10, Hess = TRUE)` reports a slope of **-0.60** for `age_10` (age in 10-year steps), giving `exp(-0.60) = 0.55`. Which interpretation is right?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Because polr() subtracts beta times x from zeta, a negative slope raises the log-odds of staying at or below a cut, meaning 45 percent lower odds of reaching a higher tier.", "no":"Check polr()'s sign: positive beta pushes mass toward higher tiers, so negative beta pushes mass down toward lower tiers, and exp(beta) acts on odds rather than percentage points."}
- Each extra 10 years multiplies the odds of reaching a higher tier by 1.45.
- Each extra 10 years multiplies the odds of reaching a higher tier by 0.55 (45 percent lower odds).
- Each extra 10 years drops the probability of full recovery by 45 percentage points.
::hint In polr(), negative slopes reduce the odds of moving into higher tiers.
::hint An odds ratio of 0.55 multiplies odds, not raw probabilities.

=== step === tryit
## Your Turn: Fit a Proportional-Odds Model

Below is simulated morning knee-stiffness data for **180** patients (`mild < moderate < severe`) alongside weekly walking hours (`walk_hrs`). Fit a proportional-odds model into `fit_stiff` using `polr()` with `Hess = TRUE`, then store the shared odds ratio for `walk_hrs` in `or_walk` using `exp(coef(...))`.

```r
# Fit a proportional-odds model for stiffness and extract the odds ratio
library(MASS)
set.seed(19)
walk_hrs <- sample(1:8, 180, replace = TRUE)
e <- -0.45 * walk_hrs; u <- runif(180)
stiff_raw <- ifelse(u < plogis(-2.8 - e), "mild",
                    ifelse(u < plogis(-0.6 - e), "moderate", "severe"))
stiff_df <- data.frame(walk_hrs = walk_hrs,
                       stiffness = factor(stiff_raw, c("mild", "moderate", "severe"), ordered = TRUE))

fit_stiff <- ____
or_walk <- ____
round(or_walk, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_stiff|or_walk)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:or_walk[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_stiff\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_stiff[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:library|require)[ \\t]*[(][ \\t]*(?:\"MASS\"|\\x27MASS\\x27|MASS)[ \\t]*[)](?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)fit_stiff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:MASS::)?polr\\b|fit_stiff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?MASS::polr\\b))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_stiff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:MASS::)?polr\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*(?:data\\s*=\\s*)?stiff_df\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b|(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:data\\s*=\\s*)?stiff_df|Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*(?:data\\s*=\\s*)?stiff_df|data\\s*=\\s*stiff_df\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b|data\\s*=\\s*stiff_df\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs|Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*data\\s*=\\s*stiff_df\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs)\\s*[)])\\s*[)]|(?:(?:MASS::)?polr\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*(?:data\\s*=\\s*)?stiff_df\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b|(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:data\\s*=\\s*)?stiff_df|Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*(?:data\\s*=\\s*)?stiff_df|data\\s*=\\s*stiff_df\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b|data\\s*=\\s*stiff_df\\s*,\\s*Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs|Hess\\s*=\\s*(?:TRUE|T)\\b\\s*,\\s*data\\s*=\\s*stiff_df\\s*,\\s*(?:formula\\s*=\\s*)?stiffness\\s*~\\s*walk_hrs)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*or_walk[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?\\s*[)]|(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?)\\s*[)]\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?\\s*[)]|(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?)\\s*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?\\s*[)]|(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?)\\s*[)]\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:base::)?(?:unname|as\\.numeric)\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?\\s*[)]|(?:stats::)?coef\\s*[(]\\s*(?:object\\s*=\\s*)?fit_stiff\\s*[)](?:\\s*(?:\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D|\\x5B\\x5B\\s*(?:(?:\"walk_hrs\"|\\x27walk_hrs\\x27)|1L?)\\s*\\x5D\\x5D))?)\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You got an odds ratio near 0.666, meaning each extra hour of weekly walking multiplies the odds of a worse stiffness tier by about 0.67 (roughly 33 percent lower odds).", "no":"Fit fit_stiff with polr(stiffness ~ walk_hrs, data = stiff_df, Hess = TRUE), keep library(MASS), and compute or_walk with exp(coef(fit_stiff))."}
::hint Use polr(outcome ~ predictor, data = stiff_df, Hess = TRUE).
::hint Exponentiate the slope with exp(coef(fit_stiff)).
::solution
```r
# Fit a proportional-odds model for stiffness and extract the odds ratio
library(MASS)
set.seed(19)
walk_hrs <- sample(1:8, 180, replace = TRUE)
e <- -0.45 * walk_hrs; u <- runif(180)
stiff_raw <- ifelse(u < plogis(-2.8 - e), "mild",
                    ifelse(u < plogis(-0.6 - e), "moderate", "severe"))
stiff_df <- data.frame(walk_hrs = walk_hrs,
                       stiffness = factor(stiff_raw, c("mild", "moderate", "severe"), ordered = TRUE))

fit_stiff <- polr(stiffness ~ walk_hrs, data = stiff_df, Hess = TRUE)
or_walk <- exp(coef(fit_stiff))
round(or_walk, 3)
```

=== step === concept
## Checking Proportional Odds with Binary Splits

Fitting `polr()` *assumes* one slope fits every cut. How do you check whether the data agree?

Split the ordered outcome yourself and fit two ordinary binary `glm(..., family = binomial)` models. Here `I(...)` evaluates a TRUE/FALSE check right inside the formula:

- `I(tier >= "moderate")`: above `limited` vs `limited`
- `I(tier == "full")`: `full` vs `limited` or `moderate`

Because `tier` is an ordered factor, `>=` follows its rank order (`limited < moderate < full`) rather than alphabetical order. Writing both checks as "higher tier = TRUE" puts both binary slopes on the **same positive sign** as `polr()`'s slope, making them easy to compare side by side.

```r
# Compare polr()'s shared slope to two separate binary logistic splits
library(MASS)
set.seed(52); sessions <- sample(2:14, 360, replace = TRUE)
eta <- 0.45 * sessions; u <- runif(360)
raw <- ifelse(u < plogis(2.2 - eta), "limited",
              ifelse(u < plogis(4.8 - eta), "moderate", "full"))
rehab <- data.frame(sessions = sessions,
                    tier = factor(raw, c("limited", "moderate", "full"), ordered = TRUE))

m_ord <- polr(tier ~ sessions, data = rehab, Hess = TRUE)
s1 <- glm(I(tier >= "moderate") ~ sessions, data = rehab, family = binomial)
s2 <- glm(I(tier == "full") ~ sessions, data = rehab, family = binomial)
round(c(polr_slope = unname(coef(m_ord)), split1_ge_moderate = unname(coef(s1)[2]),
        split2_eq_full = unname(coef(s2)[2])), 3)
#>         polr_slope split1_ge_moderate     split2_eq_full
#>              0.390              0.386              0.397
round(rbind(split1_ge_moderate = coef(summary(s1))[2, 1:2],
            split2_eq_full = coef(summary(s2))[2, 1:2]), 3)
#>                    Estimate Std. Error
#> split1_ge_moderate    0.386      0.048
#> split2_eq_full        0.397      0.045
```

Look how closely all three agree: `polr()` estimates **0.390**, Split 1 estimates **0.386** (SE **0.048**), and Split 2 estimates **0.397** (SE **0.045**). That tiny **0.010** gap (from unrounded slopes) is well inside sampling noise, so one shared slope is completely honest on `rehab`.

=== step === quiz
## Check: Anatomy of polr()

Fill in the three terms that describe how `polr()` works.

::fill-blank {"gate":true, "prompt":"In polr(), setting ___ = TRUE saves curvature so summary() reports standard errors, the ___ vector stores cumulative cutoffs at x = 0, and one shared slope forces the ___ odds ratio to match across every split.", "blanks":["Hess","zeta","cumulative"], "bank":["Hess","zeta","cumulative","family","levels","intercept"], "ok":"Spot on. Hess enables standard errors, zeta holds the intercept cutoffs, and one slope produces a single shared cumulative odds ratio.", "no":"Check the three polr() pieces from earlier: the logical flag for SEs, the Greek-named cutoff vector, and the type of odds ratio shared across cuts."}
::hint One argument is capitalized and set to TRUE.
::hint The cutoffs live in m_ord$zeta.

=== step === concept
## When Proportional Odds Breaks

Now suppose a different clinic cohort (`rehab_nonpo`, **450** patients) behaves unevenly: extra therapy sessions strongly lift patients out of `limited` into `moderate`, yet barely help `moderate` patients reach `full` recovery.

<img src="www/lesson-diagrams/Outcomes-with-an-Order-and-Outcomes-Without/po-vs-nonpo.svg" alt="Two-panel plot comparing binary log-odds lines: nearly parallel slopes of 0.386 and 0.397 on rehab on the left, versus diverging slopes of 0.621 and 0.155 crossing near 2 sessions on rehab_nonpo on the right" class="lesson-diagram">

Run the exact same binary split check on `rehab_nonpo`:

```r
# Fit polr() and separate binary splits when the true effect differs by cut
library(MASS)
set.seed(77)
sess2 <- sample(2:14, 450, replace = TRUE)
p_mod <- plogis(-3.2 + 0.65 * sess2); p_full <- plogis(-0.5 + 0.02 * sess2)
raw2 <- ifelse(runif(450) > p_mod, "limited", ifelse(runif(450) < p_full, "full", "moderate"))
rehab_nonpo <- data.frame(sessions = sess2,
                          tier = factor(raw2, c("limited", "moderate", "full"), ordered = TRUE))

m_ord2 <- polr(tier ~ sessions, data = rehab_nonpo, Hess = TRUE)
s2_1 <- glm(I(tier >= "moderate") ~ sessions, data = rehab_nonpo, family = binomial)
s2_2 <- glm(I(tier == "full") ~ sessions, data = rehab_nonpo, family = binomial)
round(c(polr_slope = unname(coef(m_ord2)), split1_ge_moderate = unname(coef(s2_1)[2]),
        split2_eq_full = unname(coef(s2_2)[2])), 3)
#>         polr_slope split1_ge_moderate     split2_eq_full
#>              0.318              0.621              0.155
round(coef(summary(s2_1))[2, 1:2], 3)
#>   Estimate Std. Error
#>      0.621      0.060
round(coef(summary(s2_2))[2, 1:2], 3)
#>   Estimate Std. Error
#>      0.155      0.031
```

Here `polr()` reports a single compromise slope of **0.318** that fits *neither* transition: Split 1 is **0.621** (SE **0.060**), while Split 2 is only **0.155** (SE **0.031**), four times smaller!

When binary splits diverge this sharply, compare AIC against a multinomial model (coming up next) and let separate slopes capture the different cut effects.

=== step === quiz
## Check: Spot a Broken Assumption

An analyst checks proportional odds for `sleep_quality` (`poor < fair < good`) against nightly `caffeine` cups and prints the two separate binary splits below. Does a single shared `polr()` slope tell the full story?

::predict {"correct":2, "gate":true, "code":"split1_ge_fair: -0.12 (SE 0.09) | split2_eq_good: -0.85 (SE 0.11)", "ok":"Right. Matching signs are not enough. Caffeine barely changes clearing poor to fair, yet strongly hurts reaching good, so one shared slope hides the difference.", "no":"Look past the minus signs and compare the two sizes against their standard errors: -0.12 and -0.85 are far apart."}
- Yes, both slopes are negative, so proportional odds holds.
- No, caffeine barely separates poor from fair yet sharply lowers the odds of reaching good.
- No, two separate binary splits can never be compared against each other.
::hint Compare the gap (-0.85 minus -0.12 = -0.73) to the standard errors (~0.10).
::hint Proportional odds demands equal slopes, not merely matching signs.

=== step === concept
## Now Flip the Problem: Unordered Formats

Now leave recovery tiers aside and model Silverlake's other outcome: which follow-up format patients pick (`paper`, `video`, or `group`) based on `miles` driven from the clinic.

<img src="www/lesson-diagrams/Outcomes-with-an-Order-and-Outcomes-Without/reference-hub-tokens.webp" alt="A bottom kraft-tan circular token with a dot sits in an emerald cradle, sending a solid arrow up-left to a white square token and a dashed arrow up-right to an amber triangle token with no line between the two upper tokens" data-caption="The cradled token anchors the baseline reference, and each separate arrow compares one remaining unordered format with its own slope." class="lesson-intuition-img">

Cumulative splits like `<= video` make zero sense here because there is no ranking. Instead, **multinomial logistic regression** picks one **baseline (reference) category**, here `"paper"`, and models every other category against it simultaneously.

Suppose 100 patients pick 20 paper, 50 video, and 30 group: relative to paper, video is `50 / 20 = 2.5` and group is `30 / 20 = 1.5`.

On the log scale, each non-reference class gets its own line with a **plus sign** (`a + b x`, unlike `polr()`'s minus sign):

$$\log\frac{P(\text{video})}{P(\text{paper})} = a_{\text{video}} + b_{\text{video}} x, \qquad \log\frac{P(\text{group})}{P(\text{paper})} = a_{\text{group}} + b_{\text{group}} x$$

| Model | How categories compare | Slopes per predictor (3 classes) |
|---|---|---|
| `polr()` (ordinal) | Cumulative cuts (<= k vs > k) | 1 shared slope |
| `multinom()` (nominal, introduced next) | Each non-reference class vs reference | 2 separate slopes |

Switching the reference changes the printed intercepts and slopes, yet gives the exact same predicted probabilities for every patient.

=== step === concept
## Fitting Multinomial Regression with multinom()

The `multinom()` function lives in `nnet`, another recommended package shipped with R, so load it with `library(nnet)`.

Make sure the outcome is a regular **unordered** factor (no `ordered = TRUE`) with your chosen reference first via `levels = c("paper", "video", "group")`. If a factor already exists in a different order, call `relevel(x, ref = "paper")`. Pass `trace = FALSE` to silence the optimizer's per-iteration progress lines.

In the simulation below, `den <- 1 + exp(lv) + exp(lg)` turns the two log-ratio equations into three probabilities summing to 1 (giving reference class `paper` a baseline weight of `exp(0) = 1`, which we unpack as the softmax step shortly), and `apply(P, 1, ...)` samples one format per patient row.

```r
# Simulate 420 format choices and fit a multinomial model with paper as reference
library(nnet)
set.seed(123)
miles <- sample(1:14, 420, replace = TRUE)
lv <- -1.1 + 0.22 * miles; lg <- 1.4 - 0.26 * miles; den <- 1 + exp(lv) + exp(lg)
P <- cbind(1 / den, exp(lv) / den, exp(lg) / den)
pick <- apply(P, 1, function(pr) sample(c("paper", "video", "group"), 1, prob = pr))
formats <- data.frame(miles = miles, format = factor(pick, c("paper", "video", "group")))

m_nom <- multinom(format ~ miles, data = formats, trace = FALSE)
table(formats$format)
#>
#> paper video group
#>   110   222    88
round(coef(m_nom), 3)
#>       (Intercept)  miles
#> video      -0.980  0.202
#> group       1.238 -0.267
round(summary(m_nom)$standard.errors, 3)
#>       (Intercept) miles
#> video       0.307 0.035
#> group       0.297 0.049
```

Look at the two rows in `coef(m_nom)`, one equation per non-reference category:

- `video` vs `paper`: intercept **-0.980** (SE **0.307**), slope **+0.202** (SE **0.035**). Farther patients shift toward `video` over `paper`.
- `group` vs `paper`: intercept **+1.238** (SE **0.297**), slope **-0.267** (SE **0.049**). Farther patients shift away from in-clinic `group` classes relative to `paper`.

And notice: out of 420 patients, **110** chose `paper`, **222** `video`, and **88** `group`.

=== step === concept
## Reading Relative Risk Ratios

Exponentiating `coef(m_nom)` turns each log-odds slope into a **relative risk ratio (RRR)**, a multiplier on that category's probability divided by the reference category's probability:

```r
# Exponentiate multinomial coefficients to get relative risk ratios
library(nnet)
set.seed(123)
miles <- sample(1:14, 420, replace = TRUE)
lv <- -1.1 + 0.22 * miles; lg <- 1.4 - 0.26 * miles; den <- 1 + exp(lv) + exp(lg)
P <- cbind(1 / den, exp(lv) / den, exp(lg) / den)
pick <- apply(P, 1, function(pr) sample(c("paper", "video", "group"), 1, prob = pr))
formats <- data.frame(miles = miles, format = factor(pick, c("paper", "video", "group")))
m_nom <- multinom(format ~ miles, data = formats, trace = FALSE)

round(exp(coef(m_nom)), 3)
#>       (Intercept) miles
#> video       0.375 1.224
#> group       3.449 0.766
```

Read both printed columns:

- At `miles = 0`, the `(Intercept)` column gives baseline ratios relative to `paper`: **0.375** for `video` and **3.449** for `group`.
- `video` vs `paper`: **1.224**. Each extra mile multiplies `P(video) / P(paper)` by **1.224** (**22.4%** higher relative risk of `video` over `paper`).
- `group` vs `paper`: **0.766**. Each extra mile multiplies `P(group) / P(paper)` by **0.766** (**23.4%** lower relative risk of `group` over `paper`).

Watch out for a subtle trap: the positive slope for `video` vs `paper` compares only those two classes. It does *not* guarantee `P(video)` rises everywhere, or describe `paper`'s probability by itself, because all three classes compete for probability mass summing to 1.

=== step === quiz
## Check: Interpreting Relative Risk Ratios

A clinic fits `multinom(format ~ age_10, trace = FALSE)` with `"paper"` as reference. For `video` vs `paper`, the slope is **+0.35** (RRR = **1.42**). For `group` vs `paper`, the slope is **-0.50** (RRR = **0.61**). What happens when `age_10` increases by 1 (10 years older)?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exact. Each RRR multiplies that class probability divided by P(paper): video relative to paper rises 42 percent, while group relative to paper falls 39 percent.", "no":"Each RRR compares one class strictly against the reference (paper) as a ratio, never as percentage points or without intercepts."}
- P(video)/P(paper) rises by 42 percent, and P(group)/P(paper) drops by 39 percent.
- P(video) rises by 42 percentage points, and P(group) drops by 39 percentage points.
- P(video) is always larger than P(group) at every age, regardless of intercepts.
::hint An RRR of 1.42 multiplies a ratio by 1.42 (+42 percent); 0.61 multiplies it by 0.61 (-39 percent).
::hint Relative risk ratios act on ratios vs the reference, not raw percentage points.

=== step === concept
## Predicting Class Probabilities That Sum to 1

To turn relative risk ratios into actual patient forecasts, pass `type = "probs"` to `predict()` (by contrast, `type = "class"` returns only the single most likely label).

Below, we also verify `miles = 7` by hand: `paper` gets `exp(0) = 1` as the reference class, `video` and `group` get `exp(intercept + slope * 7)`, and dividing by the sum of all three (the **softmax formula**) forces them to total `1`.

```r
# Predict class probabilities and check miles = 7 by hand
library(nnet)
set.seed(123)
miles <- sample(1:14, 420, replace = TRUE)
lv <- -1.1 + 0.22 * miles; lg <- 1.4 - 0.26 * miles; den <- 1 + exp(lv) + exp(lg)
P <- cbind(1 / den, exp(lv) / den, exp(lg) / den)
pick <- apply(P, 1, function(pr) sample(c("paper", "video", "group"), 1, prob = pr))
formats <- data.frame(miles = miles, format = factor(pick, c("paper", "video", "group")))
m_nom <- multinom(format ~ miles, data = formats, trace = FALSE)

probs <- predict(m_nom, data.frame(miles = c(2, 7, 12)), type = "probs")
round(probs, 3)
#>   paper video group
#> 1 0.279 0.157 0.564
#> 2 0.325 0.502 0.173
#> 3 0.186 0.788 0.026
rowSums(probs)
#> 1 2 3
#> 1 1 1
raw7 <- c(paper = 1, exp(coef(m_nom)[, 1] + coef(m_nom)[, 2] * 7))
round(raw7 / sum(raw7), 3)
#> paper video group
#> 0.325 0.502 0.173
```

Read each row across distance:

- **2 miles** (row 1): `group` leads (**0.564**), `paper` is **0.279**, `video` is **0.157**.
- **7 miles** (row 2): `video` takes over (**0.502**), `paper` peaks at **0.325**, `group` drops to **0.173**.
- **12 miles** (row 3): `video` dominates (**0.788**), `paper` falls back to **0.186**, and `group` shrinks to **0.026**.

- `rowSums(probs)` prints `1 1 1`, confirming every patient row sums cleanly to 1.

Watch the reference class `paper`: it rises from **0.279** to **0.325** and then drops to **0.186**, proof that you should always inspect predicted probabilities rather than guessing direction from slopes alone. And `raw7 / sum(raw7)` matches row 2 identically!

=== step === quiz
## Check: Match Output to Meaning

Match each R object or call to what it actually represents.

::match {"gate":true, "prompt":"Pair each output with its meaning.", "pairs":[["polr() zeta","Cumulative log-odds cutoffs when predictors equal zero"],["polr() exp(coef)","Shared odds ratio across every higher-vs-lower split"],["multinom() exp(coef)","Relative risk ratio comparing one class to the reference"],["predict(..., type = probs)","Predicted probability for each category, summing to 1"]], "ok":"All four paired cleanly. Keeping those four meanings separate prevents the most common interpretation slips in categorical regression.", "no":"Separate polr() (cumulative cuts, shared odds ratio) from multinom() (class-vs-reference ratios), and remember type = probs returns category probabilities."}
::hint zeta is only produced by polr(), for the cutoffs at x = 0.
::hint Relative risk ratios compare one non-reference class against the baseline.

=== step === tryit
## Your Turn: Fit and Predict a Multinomial Model

Below is simulated follow-up channel data for **240** patients choosing `"email"` (reference), `"text"`, or `"phone"` by `age_10` (decades above 40). Fit a multinomial model into `fit_ch` using `multinom()` with `trace = FALSE`, then store predicted class probabilities for `data.frame(age_10 = c(0, 2))` in `pred_ch` using `predict()` with `type = "probs"`.

```r
# Fit a multinomial model for follow-up channel and predict probabilities
library(nnet)
set.seed(31)
age_10 <- sample(0:4, 240, replace = TRUE)
lt <- 0.8 - 0.55 * age_10; lp <- -1.2 + 0.60 * age_10; dn <- 1 + exp(lt) + exp(lp)
Pc <- cbind(1 / dn, exp(lt) / dn, exp(lp) / dn)
ch <- apply(Pc, 1, function(pr) sample(c("email", "text", "phone"), 1, prob = pr))
ch_df <- data.frame(age_10 = age_10, channel = factor(ch, c("email", "text", "phone")))

fit_ch <- ____
pred_ch <- ____
round(pred_ch, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_ch|pred_ch)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pred_ch[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_ch\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_ch[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:library|require)[ \\t]*[(][ \\t]*(?:\"nnet\"|\\x27nnet\\x27|nnet)[ \\t]*[)](?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)fit_ch[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:nnet::)?multinom\\b|fit_ch[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?nnet::multinom\\b))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ch[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:nnet::)?multinom\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*(?:data\\s*=\\s*)?ch_df\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b|(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:data\\s*=\\s*)?ch_df|trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*(?:data\\s*=\\s*)?ch_df|data\\s*=\\s*ch_df\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b|data\\s*=\\s*ch_df\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10|trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*data\\s*=\\s*ch_df\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10)\\s*[)])\\s*[)]|(?:(?:nnet::)?multinom\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*(?:data\\s*=\\s*)?ch_df\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b|(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:data\\s*=\\s*)?ch_df|trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*(?:data\\s*=\\s*)?ch_df|data\\s*=\\s*ch_df\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b|data\\s*=\\s*ch_df\\s*,\\s*trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10|trace\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*data\\s*=\\s*ch_df\\s*,\\s*(?:formula\\s*=\\s*)?channel\\s*~\\s*age_10)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_ch[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_ch\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?(?:\"probs\"|\\x27probs\\x27)|(?:object\\s*=\\s*)?fit_ch\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]|type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:object\\s*=\\s*)?fit_ch\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]|newdata\\s*=\\s*data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]\\s*,\\s*(?:object\\s*=\\s*)?fit_ch\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)|newdata\\s*=\\s*data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:object\\s*=\\s*)?fit_ch|type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*newdata\\s*=\\s*data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]\\s*,\\s*(?:object\\s*=\\s*)?fit_ch)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)])\\s*[)]|(?:data\\.frame\\s*[(]\\s*age_10\\s*=\\s*c\\s*[(]\\s*0L?\\s*,\\s*2L?\\s*[)]\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)pred_ch[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_ch\\s*,\\s*(?:newdata\\s*=\\s*)?\\2\\s*,\\s*(?:type\\s*=\\s*)?(?:\"probs\"|\\x27probs\\x27)|(?:object\\s*=\\s*)?fit_ch\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:newdata\\s*=\\s*)?\\2|type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:object\\s*=\\s*)?fit_ch\\s*,\\s*(?:newdata\\s*=\\s*)?\\2|newdata\\s*=\\s*\\2\\s*,\\s*(?:object\\s*=\\s*)?fit_ch\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)|newdata\\s*=\\s*\\2\\s*,\\s*type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*(?:object\\s*=\\s*)?fit_ch|type\\s*=\\s*(?:\"probs\"|\\x27probs\\x27)\\s*,\\s*newdata\\s*=\\s*\\2\\s*,\\s*(?:object\\s*=\\s*)?fit_ch)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Well done. At age_10 = 0 (age 40), text leads at 0.539; by age_10 = 2 (age 60), phone climbs from 0.124 to 0.371 while text drops to 0.310.", "no":"Fit fit_ch with multinom(channel ~ age_10, data = ch_df, trace = FALSE) and predict pred_ch with predict(fit_ch, data.frame(age_10 = c(0, 2)), type = 'probs')."}
::hint Keep library(nnet) and pass trace = FALSE to multinom().
::hint In predict(), set newdata to data.frame(age_10 = c(0, 2)) and type = "probs".
::solution
```r
# Fit a multinomial model for follow-up channel and predict probabilities
library(nnet)
set.seed(31)
age_10 <- sample(0:4, 240, replace = TRUE)
lt <- 0.8 - 0.55 * age_10; lp <- -1.2 + 0.60 * age_10; dn <- 1 + exp(lt) + exp(lp)
Pc <- cbind(1 / dn, exp(lt) / dn, exp(lp) / dn)
ch <- apply(Pc, 1, function(pr) sample(c("email", "text", "phone"), 1, prob = pr))
ch_df <- data.frame(age_10 = age_10, channel = factor(ch, c("email", "text", "phone")))

fit_ch <- multinom(channel ~ age_10, data = ch_df, trace = FALSE)
pred_ch <- predict(fit_ch, data.frame(age_10 = c(0, 2)), type = "probs")
round(pred_ch, 3)
```

=== step === concept
## Counting Parameters: Parsimony vs Flexibility

Why not use `multinom()` for every multi-category outcome, ordered or not? Start by comparing parameter counts, beginning with Silverlake's 3-category, 1-predictor design:

| Design | `polr()` params | `multinom()` params | Extra slopes |
|---|---:|---:|---:|
| 3 categories, 1 predictor | 3 | 4 | 1 |
| 4 categories, 3 predictors | 6 | 12 | 6 |
| 5 categories, 4 predictors | 8 | 20 | 12 |

In general, for $K$ categories and $p$ predictors:

- `polr()`: $(K - 1)$ cutoffs + $p$ shared slopes = $(K - 1) + p$ parameters.
- `multinom()`: $(K - 1)$ intercepts + $(K - 1)p$ separate slopes = $(K - 1)(p + 1)$ parameters.

With **5** ordered tiers and **4** predictors, `multinom()` estimates **12 extra slopes**. On modest clinic samples, unnecessary slopes add noise and wider standard errors, which is why **ordinal parsimony** wins whenever order is real and proportional odds holds.

=== step === concept
## AIC When Proportional Odds Holds

Because `multinom()` ignores ordering, you can fit it on the *same* ordered factor and compare both models apples-to-apples with `AIC()`. Start with `rehab`, where proportional odds holds:

```r
# Compare AIC and logLik on rehab (proportional odds holds)
library(MASS)
library(nnet)
set.seed(52)
sessions <- sample(2:14, 360, replace = TRUE)
eta <- 0.45 * sessions
u <- runif(360)
raw <- ifelse(u < plogis(2.2 - eta), "limited",
              ifelse(u < plogis(4.8 - eta), "moderate", "full"))
rehab <- data.frame(sessions = sessions,
                    tier = factor(raw, c("limited", "moderate", "full"), ordered = TRUE))
m_ord <- polr(tier ~ sessions, data = rehab, Hess = TRUE)
m_nom <- multinom(tier ~ sessions, data = rehab, trace = FALSE)
round(c(polr_AIC = AIC(m_ord), multinom_AIC = AIC(m_nom)), 2)
#>     polr_AIC multinom_AIC
#>       630.04       632.17
round(c(polr_logLik = as.numeric(logLik(m_ord)), multinom_logLik = as.numeric(logLik(m_nom))), 2)
#>     polr_logLik multinom_logLik
#>         -312.02         -312.09
```

`polr()` wins by **2.13** AIC points (**630.04** vs **632.17**). Notice the two non-nested model families achieve virtually the same log-likelihood (**-312.02** vs **-312.09**), so the extra slope adds no meaningful fit gain while paying the `+2` AIC complexity penalty for 1 extra parameter.

=== step === concept
## AIC When Proportional Odds Breaks

Now run the same apples-to-apples `AIC()` check on `rehab_nonpo`, where the true effect differs sharply across cuts:

```r
# Compare AIC on rehab_nonpo (proportional odds breaks)
library(MASS)
library(nnet)
set.seed(77)
sess2 <- sample(2:14, 450, replace = TRUE)
p_mod <- plogis(-3.2 + 0.65 * sess2)
p_full <- plogis(-0.5 + 0.02 * sess2)
raw2 <- ifelse(runif(450) > p_mod, "limited",
               ifelse(runif(450) < p_full, "full", "moderate"))
rehab_nonpo <- data.frame(sessions = sess2,
                          tier = factor(raw2, c("limited", "moderate", "full"), ordered = TRUE))
m_ord2 <- polr(tier ~ sessions, data = rehab_nonpo, Hess = TRUE)
m_nom2 <- multinom(tier ~ sessions, data = rehab_nonpo, trace = FALSE)
round(c(polr_AIC = AIC(m_ord2), multinom_AIC = AIC(m_nom2)), 2)
#>     polr_AIC multinom_AIC
#>       829.91       751.16
```

Here `multinom()` drops AIC from **829.91** to **751.16**, a **78.74**-point win (from unrounded AICs) that easily earns the extra slope.

For truly **unordered** outcomes like `format`, skip `polr()` altogether; no AIC value makes a fake ranking meaningful.

=== step === quiz
## Check: Order the Modeling Workflow

Put these four categorical modeling steps in the right order.

::reorder {"gate":true, "prompt":"Drag the steps into order from first check to final choice.", "ok":"Clean workflow. Always establish whether the outcome is truly ordered before fitting polr(), then verify proportional odds before keeping it.", "no":"Start with the meaning of the categories, then fit polr() only if they are ordered, verify proportional odds, and make the final model call."}
- Check whether the categories have a real, defensible order
- If ordered, fit polr() with Hess = TRUE and inspect zeta and exp(coef)
- Check proportional odds with separate binary glm() splits and AIC against multinom()
- Keep polr() when slopes agree and AIC wins; use multinom() for unordered or non-proportional data
::hint Never jump straight to fitting before checking if the labels have a real rank.
::hint Testing proportional odds comes after fitting polr() and before choosing the final model.

=== step === quiz
## Check: Pick the Better Model

A clinic models a 4-tier pain score (`none < mild < moderate < severe`) with 3 predictors on **180** patients. `polr()` uses **6** parameters and gives `AIC = 412`. `multinom()` uses **12** parameters and gives `AIC = 420`. Separate binary splits give closely matching slopes across cuts. Which model should you keep?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Yes. polr() wins by 8 AIC points with half as many parameters, and the matching binary splits back up the proportional-odds assumption.", "no":"Compare both AIC and parameter count alongside the binary split check: extra parameters only help when they match a real difference across cuts."}
- Keep polr(), because it beats multinom() by 8 AIC points with half the parameters and matching split slopes.
- Switch to multinom(), because more parameters always improve predictions on new patients.
- Code the four tiers as 1, 2, 3, 4 and fit ordinary lm().
::hint Lower AIC is better, and 6 fewer parameters reduces overfitting on n = 180.
::hint Treating ordered labels as numbers 1 to 4 assumes equal gaps between every pair of tiers.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [UCLA OARC: Ordinal Logistic Regression in R](https://stats.oarc.ucla.edu/r/dae/ordinal-logistic-regression/): worked walkthrough of `polr()`, cutoffs, and proportional odds checks.
- [UCLA OARC: Multinomial Logistic Regression in R](https://stats.oarc.ucla.edu/r/dae/multinomial-logistic-regression/): worked walkthrough of `multinom()`, relative risk ratios, and predicted probabilities.
- [CRAN MASS Reference Manual (PDF)](https://cran.r-project.org/web/packages/MASS/MASS.pdf): official documentation for `polr()`.
- [CRAN nnet Reference Manual (PDF)](https://cran.r-project.org/web/packages/nnet/nnet.pdf): official documentation for `multinom()`.

=== step === complete
## What You Can Now Do

You can now separate ordered categories from unordered ones before modeling, fit proportional-odds regression with `polr(..., Hess = TRUE)` using its exact $\zeta_k - \beta x$ sign rule, and check whether one shared slope actually holds via separate binary `glm()` splits and `AIC()`.

For unordered outcomes or broken proportional odds, you can fit `multinom(..., trace = FALSE)`, interpret relative risk ratios against a chosen reference, and turn predictions into class probabilities with `predict(..., type = "probs")` that always sum to 1.
