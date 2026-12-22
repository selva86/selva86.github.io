# Daily Email Series & Free-to-Paid Conversion Playbook

**Status:** Frontend workspace built & Playwright-verified on branch `feat/daily-flagship-funnel`. Backend (`functions/_middleware.ts`, `functions/api/me/daily-windows.ts`, `functions/_lib/brain.ts`, `functions/_data/lifecycle-emails.json`) is specced in Section 6 below for Claude Code implementation (not yet wired).

---

## 1. Strategic Architecture (Unified Flagship Dripping)

Instead of maintaining a separate `*-Mini-*` shadow catalog disconnected from your Career Tracks, **every daily email drips directly into an existing flagship Career Track lesson** (`Applied Statistician`, `Forecaster`, `Data Scientist`, `Data Analyst`, `Product Data Scientist`).

### Core Access Rules
1. **Lesson 1 (`Day 1`): Always Open (No Clock).** Guarantees zero cold lockouts for weekend signups and ensures every new subscriber experiences interactive R, checks, confetti, and their Day 1 streak before ever seeing a clock.
2. **Lesson 2+: 48-Hour Access Window.** Creates healthy immediate urgency ("knock out this 10-minute lesson today or tomorrow") without inbox pileup.
3. **Completed Lessons Stay Unlocked Forever.** Rewards finishing, builds trust, and permanently checks off real progress inside the parent Course and Track.
4. **Expired 48-Hour Lessons Never 302-Redirect.** Retire the harsh redirect to `lesson-locked.html`. Expired uncompleted lessons serve the actual lesson page with **Steps 1 to 2 live and playable** (`data-daily-state="expired"` + `data-stripped="1"`), then open the tailored inline Deep Forest Upgrade Modal (`Your 48-hour daily window closed`) when the learner clicks Continue past Step 2.
5. **The 67% Certificate Pull.** Never give away 100% of a course via daily emails, and never scatter unrelated 1-offs. Drip **3 Pro lessons from a 6-to-8 lesson Course** (which, plus the free Lesson 1, brings the learner to **50% to 67% completion**). The remaining 2 to 3 lessons plus the verifiable **LinkedIn Course Certificate** sit right in front of them in the Deep Forest left rail and completion slide.

---

## 2. Ideal Cadence & Series Length (8-Week Core -> 1x/Week Taper)

**Locked Cadence:** Week 1 Daily Sprint (Mon to Fri + Sat Public Treat) -> Weeks 2 to 8 Mon / Wed / Fri (48h window each) + bi-weekly Saturday Public Treats (Sundays off) -> Week 9+ 1x/week Tuesday Evergreen Spotlight.

| Phase | Duration | Schedule | Totals |
|---|---|---|---|
| **Week 1 (Daily Sprint)** | Days 1 to 7 | **Mon to Fri:** 5 flagship lessons (Day 1 always open; Days 2 to 5 = 48h each) + **Sat:** Public Treat #1 (no clock) · **Sun off** | **6 emails** |
| **Weeks 2 to 8 (Core Arc)** | Days 8 to 56 (7 weeks) | **Mon, Wed, Fri:** 21 flagship lessons (48h window each) + **Bi-weekly Sat** (Wks 2, 4, 6, 8): 4 Public Treats (no clock) · **Sun off** | **25 emails** |
| **Core Series Total** | **8 weeks (56 days)** | **26 flagship interactive lessons + 5 public treats** | **31 emails** |
| **Week 9+ (Evergreen Taper)** | Day 57+ (engaged free subscribers only) | **1x/week (Tuesday morning):** 1 flagship lesson (48h window) drawn from remaining 540+ built track lessons | Ongoing, low-noise |

### Lifecycle Rules (Conversion, Quiet Sunset & Pro Suppression)
- **Signup-day alignment:** Sends 1 to 5 fire on the first 5 consecutive weekdays starting immediately upon signup; Send 6+ aligns automatically to **Mon / Wed / Fri** (+ bi-weekly **Sat** treats).
- **Behavioral conversion triggers:** Interleaved naturally (Section 5), capped at **max 1 conversion email per subscriber every 5 days**.
- **Unengaged auto-sunset:** After **5 consecutive unopened emails**, send `quiet-probe` ("Pause for 2 weeks or keep coming?"). If silent, stop sending automatically to protect Gmail Primary Inbox reputation.
- **Paid Pro suppression:** The instant a subscriber upgrades to Pro, **stop all 48-hour clocks and all conversion triggers immediately** (optionally switch them to a quiet weekly "New lessons & R tips" digest).

*(Why not 7 days/week? Technical/career R learners drop 35% to 50% in weekend opens; sending Sat + Sun causes Monday morning pileup of 2 expired lessons + Monday's new lesson, breaking streaks and triggering unsubscribes. Slowing to Mon/Wed/Fri in Week 2 also turns Week 1's daily momentum into healthy binge impatience right on the celebration slide.)*

---

## 3. Sender Identity & Gmail Primary Inbox Deliverability

1. **Unify ALL emails under ONE human sender (`Akshay`).**
   - Do **not** split lessons under `Akshay` and offers/billing under `Guyen`. Gmail scores Primary Tab placement per `(sender, recipient)` relationship. Splitting senders resets trust on the exact conversion emails you most need in the Primary Tab.
2. **Plain-text founder styling only.**
   - Short paragraphs, zero multi-column HTML wrappers, zero banner images, 1 primary link per email. Plain-text styled emails consistently outperform heavy HTML templates on both Primary Inbox placement and click-to-paid conversion.
3. **The Day-1 Reply-Loop (Primary Tab Engine).**
   - Every Day 1 email includes a 1-line P.S.: *"P.S. Hit reply with one word: are you using R for work, research, or a career move? I read every reply."*
   - A single human reply is Gmail's strongest positive signal that all future messages from `Akshay` (including your 23% founder offer) belong in the Primary Tab.
4. **Engagement Hygiene.**
   - Pause daily sends automatically after 5 consecutive unopened emails (`quiet-probe`), and never send discount offers to unengaged non-openers.

---

## 4. Greenfield Ideal Curriculum (Designed From Scratch for Max Engagement & Conversion)

If designing the series from scratch with zero legacy constraints, every early topic must satisfy **four criteria**:
1. **High-emotion real-world paradox or career stake** (a misconception people embarrass themselves on in interviews, meetings, or papers).
2. **Immediate visual/interactive payoff in R** within 2 minutes (simulate it and *watch* the intuition appear).
3. **Clusters 3 lessons inside one flagship Course** to trigger the **67% Course Certificate Pull**.
4. **Starts broad (Inference & Everyday Data Decisions -> Regression Pitfalls -> Forecasting -> Decision Tests -> Bayesian/Causal)** so analysts, researchers, and data scientists all feel hooked in Weeks 1 to 2 before branching into their specialty.

### Concrete Weeks 1 to 2 Schedule (Days 1 to 14) + Rewrite Queue
*(Subject lines preserve your proven existing `nurture-emails.json` subjects; preheaders and body copy are upgraded from `D:\14_MLPlus_cf\mlplus-site\functions\_data\nurture-emails.json`, adapted for R and the 48-hour / Day-1-open rule.)*

| Send | Cadence | Window | Existing Email Subject Line (Retained) | MLPlus Copy Source | Flagship Lesson Slug | Track & Course (Pos) | Rewrite Status (`milestone_B`) |
|---:|---|---|---|---|---|---|---|
| **1** | Wk 1 · Day 1 | **Always Open** | `What p-values mean (and what they never meant)` | MLPlus `seq:2` | `What-a-P-Value-Is-and-Is-Not` | Applied Stat · C3 (L2/6) | **Rewrite #1** (harvest `Inference-Mini-2`) |
| **2** | Wk 1 · Day 2 | 48h | `How statistical inference works, no formulas yet` | MLPlus `seq:1` | `Inference-by-Simulation-Instead-of-Formula` | Applied Stat · C3 (L3/6) | **Rewrite #2** (harvest `Inference-Mini-1` Priya cola test) |
| **3** | Wk 1 · Day 3 | 48h | `Confidence intervals: what they really mean` | MLPlus `seq:3` | `Checking-That-Your-Intervals-Actually-Cover` | Applied Stat · C3 (L4/6) | **Rewrite #3** (harvest `Inference-Mini-3` pizza delivery) -> **67% of C3** |
| **4** | Wk 1 · Day 4 | 48h | `Which distribution when: a field guide` | MLPlus `seq:44` | `Counting-Outcomes-Binomial-and-Poisson` | Applied Stat · C1 (L4/8) | **READY (`milestone_B` done)** |
| **5** | Wk 1 · Day 5 | 48h | `The Central Limit Theorem: watch it work in a simulation` | Existing `seq:55` | `Why-Averages-Go-Normal` | Applied Stat · C1 (L5/8) | **READY (`milestone_B` done)** -> **50% of C1** |
| **6** | Wk 1 · Sat | Public | `50 R interview questions and answers` | Existing `seq:6` | `R-Interview-Questions` | Public Treat #1 | **READY** |
| **7** | Wk 2 · Mon | 48h | `Linear regression assumptions: the 5 checks` | MLPlus `seq:22` | `The-Five-Assumptions-Ranked-by-What-They-Cost` | Applied Stat · C6 (L2/8) | **Rewrite #4** (harvest `Regression-Reading-Mini-2`) |
| **8** | Wk 2 · Wed | 48h | `Multicollinearity: why your coefficients look wrong, and the fix` | MLPlus `seq:11` | `Diagnosing-Collinearity-Without-Panicking` | Applied Stat · C6 (L3/8) | **Rewrite #5** (harvest `Regression-Health-Mini-1`) |
| **9** | Wk 2 · Fri | 48h | `Cook's distance: find the points that change your model` | MLPlus `seq:27` | `The-One-Point-Carrying-Your-Regression` | Applied Stat · C6 (L6/8) | **Rewrite #6** (harvest `Regression-Health-Mini-4`) -> **50% of C6** |
| **10** | Wk 2 · Sat | Public | `A survey analysis, end to end in R` | Existing `seq:14` | `Survey-Analysis-Capstone-in-R` | Public Treat #2 | **READY** |

### Weeks 3 to 8 Core Arc (Sends 11 to 31: Mon / Wed / Fri + Bi-Weekly Sat Public Treats)

| Send | Cadence | Window | Existing Email Subject Line (Retained) | MLPlus / Existing Copy Source | Flagship Lesson Slug | Track & Course (Pos) |
|---:|---|---|---|---|---|---|
| **11** | Wk 3 · Mon | 48h | `ACF and PACF: how to read the plots for ARIMA orders` | MLPlus `seq:10` | `Reading-the-ACF-and-PACF` | Forecaster · C6 (L3/7) |
| **12** | Wk 3 · Wed | 48h | `ARIMA: what AR, I, and MA actually mean` | MLPlus `seq:4` | `Non-Seasonal-ARIMA-Models` | Forecaster · C6 (L4/7) |
| **13** | Wk 3 · Fri | 48h | `auto.arima: how it works and when to override it` | MLPlus `seq:46` | `Automatic-and-Manual-ARIMA-Selection` | Forecaster · C6 (L7/7) -> **57% of ARIMA** |
| **14** | Wk 4 · Mon | 48h | `Mann-Whitney U test: when and how to run it` | MLPlus `seq:20` | `Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis` | Applied Stat · C4 (L3/6) |
| **15** | Wk 4 · Wed | 48h | `Permutation tests: exact p-values without formulas` | MLPlus `seq:31` | `Permutation-and-Randomization-Tests` | Applied Stat · C4 (L4/6) |
| **16** | Wk 4 · Fri | 48h | `Statistical vs practical significance: report both` | MLPlus `seq:40` | `Reporting-Effect-Size-Not-Just-Significance` | Applied Stat · C4 (L5/6) -> **67% of C4** |
| **17** | Wk 4 · Sat | Public | `Is R worth learning in 2026? The honest answer` | Existing `seq:21` | `Is-R-Worth-Learning-in-2026` | Public Treat #3 |
| **18** | Wk 5 · Mon | 48h | `Maximum likelihood estimation, from the curve up` | New (matches existing tone) | `Maximum-Likelihood-from-the-Curve-Up` | Applied Stat · C2 (L2/7) (**READY `milestone_B`**) |
| **19** | Wk 5 · Wed | 48h | `brms: Bayesian regression without writing Stan` | MLPlus `seq:51` | `Your-First-Bayesian-Regression` | Applied Stat · C11 (L3/8) |
| **20** | Wk 5 · Fri | 48h | `Bayesian hierarchical models, explained` | MLPlus `seq:53` | `Partial-Pooling-and-the-Shrinkage-It-Buys` | Applied Stat · C11 (L4/8) |
| **21** | Wk 6 · Mon | 48h | `Random intercepts and slopes with lme4` | Existing `seq:66` | `Random-Intercepts-and-Random-Slopes` | Applied Stat · C9 (L2/7) |
| **22** | Wk 6 · Wed | 48h | `Variance components and the ICC, explained` | New (matches existing tone) | `Reading-Variance-Components-and-the-ICC` | Applied Stat · C9 (L4/7) |
| **23** | Wk 6 · Fri | 48h | `GEE vs mixed models: how to choose` | Existing `seq:74` | `GEE-or-Mixed-Model-Two-Different-Questions` | Applied Stat · C9 (L5/7) -> **57% of C9** |
| **24** | Wk 6 · Sat | Public | `R for finance: 25 real practice problems` | Existing `seq:29` | `R-for-Finance-Exercises` | Public Treat #4 |
| **25** | Wk 7 · Mon | 48h | `Causal diagrams (DAGs): draw the assumptions you cannot test` | New (matches existing tone) | `Drawing-the-Assumptions-You-Cannot-Test` | Applied Stat · C13 (L2/8) |
| **26** | Wk 7 · Wed | 48h | `Propensity scores and inverse probability weights in R` | New (matches existing tone) | `Propensity-Scores-and-Inverse-Probability-Weights` | Applied Stat · C13 (L3/8) |
| **27** | Wk 7 · Fri | 48h | `Difference-in-differences and its one key assumption` | New (matches existing tone) | `Difference-in-Differences-and-Its-One-Assumption` | Applied Stat · C13 (L5/8) -> **50% of C13** |
| **28** | Wk 8 · Mon | 48h | `Kaplan-Meier curves and the log-rank test in R` | Existing `seq:42` | `Kaplan-Meier-Curves-and-the-Log-Rank-Test` | Applied Stat · C14 (L2/7) |
| **29** | Wk 8 · Wed | 48h | `The Cox model: what a hazard ratio actually means` | New (matches existing tone) | `The-Cox-Model-and-What-a-Hazard-Ratio-Means` | Applied Stat · C14 (L3/7) |
| **30** | Wk 8 · Fri | 48h | `Checking proportional hazards (and what to do when it fails)` | New (matches existing tone) | `Checking-Proportional-Hazards-and-What-to-Do-Instead` | Applied Stat · C14 (L4/7) -> **57% of C14** |
| **31** | Wk 8 · Sat | Public | `A clinical-style group comparison, end to end` | Existing `seq:69` | `Clinical-Comparison-Capstone-in-R` | Public Treat #5 |

*(After Send 31, still-engaged free subscribers automatically taper to **1x/week Tuesday morning** spotlights drawing from the remaining 540+ built flagship lessons.)*

### Section 4B: Upgraded Weeks 1 to 2 Email Copy (Existing Subjects + MLPlus Preheaders & Body Upgrades Adapted for R)

#### Send 1 (Day 1 · Always Open · MLPlus `seq:2` upgrade)
- **Subject:** `What p-values mean (and what they never meant)`
- **Preheader:** `The most misunderstood number in statistics, finally straight.`
```text
Hi {first_name},

Welcome to the daily lessons. For your first week you get one short interactive R lesson each weekday (and Mon/Wed/Fri after that), covering techniques seasoned statisticians and data scientists rely on every day.

This first lesson stays open for you forever. Starting with lesson two, each lesson stays open for 48 hours, and finishing it keeps it unlocked on your account permanently.

We begin with p-values.

Let's say you test a new checkout page on your website. Sales go up a little, and the test says p = 0.03. Does that mean there is a 3% chance the improvement was a fluke?

It does not.

And most people who use p-values every day read them exactly that wrong way. The real meaning is subtler: if the new page changed nothing at all, results this good would show up only 3% of the time by luck.

Little mind bending right? I know.

Today you will see through the matrix, I mean, you will truly grasp the intuition and never misread a p-value again.

[See what p-values actually mean -> {url}]

Open forever for you. About 15 minutes, running R right in your browser.

Akshay

P.S. Hit reply with one word: are you using R for work, research, or a career move? I read every reply.
```

#### Send 2 (Day 2 · 48h Window · MLPlus `seq:1` upgrade)
- **Subject:** `How statistical inference works, no formulas yet`
- **Preheader:** `A friend claims she can taste the difference. Nine out of ten. Believe her?`
```text
Hi {first_name},

Today, a step back to the idea underneath every test in this series. Start with a simple bet. A friend claims she can tell Coke from Pepsi by taste. You pour ten cups, she gets nine right. Is she skilled, or just lucky?

Whatever reasoning you just gave about that, you already did statistical inference. Every test you will ever run, t-tests, ANOVA, all of them, is that same idea made more structured: how surprising would this result be if it were just luck?

Today's lesson builds that idea up properly, with zero formulas and a few lines of R you run right in the page. Once it clicks, the tests you have already met make even more sense.

[Start the lesson -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 15 minutes.

Akshay
```

#### Send 3 (Day 3 · 48h Window · MLPlus `seq:3` upgrade)
- **Subject:** `Confidence intervals: what they really mean`
- **Preheader:** `What that 95% actually promises, shown with delivery times.`
```text
Hi {first_name},

Imagine your pizza place says this: "we are 95% confident the average delivery takes between 23 and 29 minutes."

Sounds precise. But what is the 95% actually promising?

That 95% of pizzas arrive in that window? Or that there is a 95% chance the true average is in there?

Strangely, neither of those is exactly right. And almost everyone who uses confidence intervals has quietly avoided asking.

Today you will build intervals yourself in R from repeated samples of delivery times and watch which intervals catch the true average and which miss. After that, you can explain the 95% to anyone. It happens to be a favorite interview question too. Don't miss this.

[Understand confidence intervals -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever.

Akshay
```

#### Send 4 (Day 4 · 48h Window · MLPlus `seq:44` upgrade)
- **Subject:** `Which distribution when: a field guide`
- **Preheader:** `Poisson, binomial, exponential, normal: the one question that identifies each.`
```text
Hi {first_name},

Counting customer arrivals per hour? Counting how many of ten trials succeed? Measuring how long until the next machine failure? Each of those questions has a distribution built for it, and picking the right one is half the modeling work.

Today's lesson puts the two count distributions side by side: binomial for successes out of a fixed number of tries, and Poisson for events arriving in a fixed window with no ceiling. You will see the everyday situation each was made for, simulate both in R, and learn the one question that separates them immediately.

By the end, "which count distribution is this?" becomes a quick check instead of a guess. It is also a quiet favorite in interviews.

[Match the distribution to the situation -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 15 minutes.

Akshay
```

#### Send 5 (Day 5 · 48h Window · Existing `seq:55` upgraded for 48h)
- **Subject:** `The Central Limit Theorem: watch it work in a simulation`
- **Preheader:** `Skewed data in, bell curve out. Watch the theorem behind every t-test work.`
```text
Hi {first_name},

Today, one of my favorite things in all of statistics.

Here is the claim, and it sounds too good to be true. Take almost any data, however skewed or lumpy: incomes, delivery times, dice rolls. Draw samples from it and compute the average of each sample. Those averages will pile up into a bell curve, even though the data itself looks nothing like one. This is the Central Limit Theorem, and it is the reason t-tests and confidence intervals keep working on data that is not normal.

Reading that claim is one thing. Watching it happen in front of you is another. Right?

Today you will simulate it in R. You will start from a wildly skewed distribution, take averages, and watch the bell curve assemble itself. After this, a whole family of methods stops feeling like magic and starts making sense.

[Watch the bell curve appear -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 15 minutes.

Akshay
```

#### Send 7 (Wk 2 · Mon · 48h Window · MLPlus `seq:22` upgrade)
- **Subject:** `Linear regression assumptions: the 5 checks`
- **Preheader:** `Five promises your regression makes behind your back.`
```text
Hi {first_name},

If you have fitted a few regressions before, it's time to learn or revise the diagnostic steps that go with them.

Did you know every regression makes five quiet promises about your data?

Things like: the relationship is actually a straight line, the errors do not grow with the prediction, no single point runs the show. When the promises hold, your conclusions are solid.

When one breaks, your p-values can become invalid while the output looks perfectly normal.

These five checks take minutes. Today you will run all of them in R on a real model and learn exactly what to do when one fails.

[Check your regression -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever.

Akshay
```

#### Send 8 (Wk 2 · Wed · 48h Window · MLPlus `seq:11` upgrade)
- **Subject:** `Multicollinearity: why your coefficients look wrong, and the fix`
- **Preheader:** `Square footage and room count tell the same story. Your model can't split the credit.`
```text
Hi {first_name},

Today, we have a small horror story from regression.

You are predicting house prices from square footage and number of rooms. Both obviously matter. But big houses have many rooms, so the two predictors move together, and the model cannot tell which one deserves the credit.

The result: coefficients flip signs, a variable you know matters looks useless, yet nothing is technically broken.

That is multicollinearity.

Detecting it takes one line (the VIF), and today you will learn that line in R, what it does and does not ruin, and the fixes that do not throw away good variables.

[Diagnose it -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever.

Akshay
```

#### Send 9 (Wk 2 · Fri · 48h Window · MLPlus `seq:27` upgrade)
- **Subject:** `Cook's distance: find the points that change your model`
- **Preheader:** `If deleting one customer changes your conclusions, you should know their name.`
```text
Hi {first_name},

A question worth asking of any model you care about: if I deleted one row of my data, would my conclusions change?

Say one corporate client places orders fifty times bigger than everyone else. Your "revenue grows with customer age" trend might exist only because of them. For most rows deletion changes nothing, but rows like that one are quietly steering the whole model, and you want their names.

Cook's distance finds them. Today you will compute it in R, read the plots, and learn what to actually do with an influential point, because quietly deleting it is usually the wrong move.

[Find your influential points -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever.

Akshay
```

*(For Sends 11 to 17, 19, 20, 24, and 28, port the corresponding preheader & body from the `MLPlus / Existing Copy Source` column in the table above, adapting `Python -> R` and `Open for 3 days -> Open for 48 hours. Finish it to keep it unlocked forever.`)*

### Section 4C: Complete Copy for the 10 New / Missing-Source Sends (18, 21, 22, 23, 25, 26, 27, 29, 30, 31)

*(All 10 sends below are written in the same short plain-text `Akshay` founder voice as Sends 1 to 17. Subjects match Section 4 verbatim; Sends 18 to 30 carry the 48-hour window rule, and Send 31 is a free public Saturday treat with no clock.)*

#### Send 18 (Wk 5 · Mon · 48h Window · `Maximum-Likelihood-from-the-Curve-Up`)
- **Subject:** `Maximum likelihood estimation, from the curve up`
- **Preheader:** `Most people treat MLE as a scary formula. It is really just walking uphill on one curve.`
```text
Hi {first_name},

If you have ever seen "fitted by maximum likelihood" in R output and nodded politely while moving on, today fixes that for good.

Strip away the calculus and the idea is dead simple. You have your data in hand, and you slide a candidate parameter across the possible values, asking one question at each spot: how likely would this exact data be if that number were the truth?

Plot those scores and you get a curve with a clear peak. The value sitting right under that peak is the maximum likelihood estimate.

Today you will build that likelihood curve and log-likelihood curve by hand in R, watch why taking the log keeps the peak in the exact same spot, and find the estimate yourself.

[Build the likelihood curve -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 21 (Wk 6 · Mon · 48h Window · `Random-Intercepts-and-Random-Slopes`)
- **Subject:** `Random intercepts and slopes with lme4`
- **Preheader:** `Giving every group its own baseline is only half the story. Sometimes the effect itself varies.`
```text
Hi {first_name},

When observations come in clusters (students inside schools, patients inside clinics, orders inside stores), you already know ordinary regression gets overconfident.

Most people reach for a random intercept in `lmer()` and stop there. That lets every group start at its own baseline, while still assuming the treatment or predictor has the exact same slope everywhere.

What if the effect actually differs from one group to the next?

If you force one shared slope when real slopes vary across groups, your confidence interval can look twice as tight as it has any right to be. Today you will fit both a random-intercept and a random-slope model in R and watch how quickly false certainty disappears.

[Fit random intercepts and slopes -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 22 (Wk 6 · Wed · 48h Window · `Reading-Variance-Components-and-the-ICC`)
- **Subject:** `Variance components and the ICC, explained`
- **Preheader:** `Adding 50 more rows inside the same group barely helps when groups differ a lot.`
```text
Hi {first_name},

Quick design puzzle before you run your next clustered analysis.

Suppose you want tighter estimates across clinics or classrooms. Should you measure 20 more people inside the groups you already have, or recruit 5 brand-new groups?

The answer lives in one number hiding inside every mixed-model summary: the intraclass correlation, or ICC. It splits total variation into two buckets, variation between groups and variation within groups, and tells you how much independent information each new row actually buys.

When the ICC is high, packing more rows into the same group hits a wall fast. Today you will compute both variance components and the ICC in R and see the effective sample size drop right in front of you.

[Read variance components and the ICC -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 23 (Wk 6 · Fri · 48h Window · `GEE-or-Mixed-Model-Two-Different-Questions`)
- **Subject:** `GEE vs mixed models: how to choose`
- **Preheader:** `Same clustered data, two respected models, two different numbers. Neither one is wrong.`
```text
Hi {first_name},

Here is a trap that catches even experienced analysts working with clustered yes/no outcomes.

You fit a mixed-effects logistic model to your data. A colleague fits a GEE (generalized estimating equations) model to the exact same dataset. Your coefficient is noticeably larger than theirs. Who made the mistake?

Neither of you.

A mixed model estimates a subject-specific effect (what changes for one typical person or cluster), while GEE estimates a population-averaged effect (what changes across the whole population at once). For binary outcomes those two targets are genuinely different numbers.

Today you will run both in R on the same data and learn the one question that decides which model belongs in your report.

[Compare GEE and mixed models -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 25 (Wk 7 · Mon · 48h Window · `Drawing-the-Assumptions-You-Cannot-Test`)
- **Subject:** `Causal diagrams (DAGs): draw the assumptions you cannot test`
- **Preheader:** `Throwing every column into your regression can make a causal estimate worse, not better.`
```text
Hi {first_name},

When analysts want to estimate whether a feature, policy, or campaign actually caused an outcome, the reflex is almost always the same: throw every available column into `lm()` as a control and hope for the best.

That reflex quietly breaks causal estimates all the time.

Some variables are confounders that you must control for. Others are mediators or colliders where controlling for them actively injects bias that was not even there before. And the catch is that no test on the dataset alone can tell those roles apart.

You have to draw the arrows first. Today you will read a causal diagram (DAG) and test in R how adding the wrong control flips an estimate on its head.

[Draw and read your first DAG -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 26 (Wk 7 · Wed · 48h Window · `Propensity-Scores-and-Inverse-Probability-Weights`)
- **Subject:** `Propensity scores and inverse probability weights in R`
- **Preheader:** `When the treated group was already different before day one, raw averages lie.`
```text
Hi {first_name},

In observational data, people rarely land in the treated group by coin flip.

The customers who join a loyalty program were often your heaviest buyers already. The patients who receive an aggressive treatment were often sicker at baseline. Compare treated versus untreated raw averages and you mix the true effect together with who chose to opt in.

Inverse probability weighting (IPW) fixes that imbalance without throwing rows away. You estimate each unit's chance of getting treated (its propensity score), then up-weight the underrepresented comparisons until both groups look balanced on baseline traits.

Today you will estimate propensity scores, compute IPW weights, and verify covariate balance yourself in R.

[Balance groups with IPW -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 27 (Wk 7 · Fri · 48h Window · `Difference-in-Differences-and-Its-One-Assumption`)
- **Subject:** `Difference-in-differences and its one key assumption`
- **Preheader:** `The two groups started apart. Subtracting each group's own change still leaves one thing to check.`
```text
Hi {first_name},

Suppose one region rolls out a new program while a neighboring region does not. You have measurements before and after for both.

You cannot just compare after versus before in the treated region (seasonal shifts or market trends could explain the jump). And you cannot just compare the two regions afterward (they started at different levels).

Difference-in-differences subtracts each group's own before-to-after change, then takes the difference between those two changes. It is clean, intuitive, and powers thousands of real-world policy and product evaluations.

Its entire credibility rests on one assumption: parallel trends. Today you will compute the double difference in R and see exactly how to check whether that assumption holds before you trust the number.

[Run difference-in-differences in R -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 29 (Wk 8 · Wed · 48h Window · `The-Cox-Model-and-What-a-Hazard-Ratio-Means`)
- **Subject:** `The Cox model: what a hazard ratio actually means`
- **Preheader:** `A hazard ratio of 0.50 does not mean half the people survive twice as long.`
```text
Hi {first_name},

Time-to-event data shows up everywhere: customer churn, machine failure, patient relapse, employee tenure. And when analysts model it in R, the Cox proportional hazards model (`coxph()`) is almost always the workhorse they reach for.

Yet the single number it outputs, the hazard ratio, gets misread in almost every meeting.

A hazard ratio of 0.50 does not mean median survival doubled, and it does not mean half as many events happened overall. It compares the instantaneous event rate among those still at risk at any moment in time.

Today you will see how the Cox model compares risk sets at each event time, fit `coxph()` in R, and separate the exact meaning of a hazard ratio from the two tempting wrong readings.

[Decode Cox hazard ratios -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 30 (Wk 8 · Fri · 48h Window · `Checking-Proportional-Hazards-and-What-to-Do-Instead`)
- **Subject:** `Checking proportional hazards (and what to do when it fails)`
- **Preheader:** `One pooled hazard ratio can hide an early win and a late reversal that cancel out.`
```text
Hi {first_name},

A Cox model hands you one neat hazard ratio for a predictor across the entire follow-up window.

That single number only makes sense if the ratio stays roughly constant over time. Imagine a new onboarding flow or treatment that cuts churn sharply in month one, then wears off completely by month six. One pooled hazard ratio averages those two periods together and tells a story that was never true at either point.

In R, one call to `cox.zph()` and a quick Schoenfeld residual plot expose a shifting hazard immediately.

Today you will test proportional hazards in R, spot when a single ratio is hiding a time-varying effect, and see what to report instead when the assumption breaks.

[Test proportional hazards in R -> {url}]

Open for 48 hours. Finish it to keep it unlocked forever. About 7 minutes.

Akshay
```

#### Send 31 (Wk 8 · Sat · Public Treat #5 · `Clinical-Comparison-Capstone-in-R`)
- **Subject:** `A clinical-style group comparison, end to end`
- **Preheader:** `From protocol and Table 1 balance checks to ANCOVA and honest reporting, in one R walkthrough.`
```text
Hi {first_name},

Saturday treat, no 48-hour clock and open to read anytime.

Most statistics lessons teach one tool at a time: power in one chapter, baseline balance in another, t-tests and ANCOVA somewhere else. In real work you have to wire all of them into one defensible workflow from start to finish.

Today's full walkthrough takes a two-arm clinical-style comparison end to end in R: setting the primary endpoint, checking baseline balance with standardized mean differences, running the primary test alongside ANCOVA adjustment, and writing up the result cleanly without overclaiming.

Bookmark it as a template the next time you need to defend a group comparison from top to bottom.

[Read the end-to-end walkthrough -> {url}]

Free and open anytime.

Akshay
```

### Wave 1B: Immediate "Binge Follow-On" Rewrites
Rewrite immediately after Sends 1 to 9 so every Week 1 to 2 upgrader clicking **Unlock next lesson** hits 100% `milestone_B` lessons all the way to their first Course Certificate:
1. `What-a-Confidence-Interval-Promises` (Applied Stat C3, L1 free opener)
2. `Standard-Errors-You-Can-Trust` (Applied Stat C3, L5 immediate binge target after Day 3)
3. `Reporting-Uncertainty-Without-Overclaiming` (Applied Stat C3, L6 -> Course 3 Certificate)
4. `The-Sampling-Distribution-of-a-Statistic` (Applied Stat C1, L6 immediate binge target after Day 5)
5. `Point-Estimates-and-the-Standard-Error` (Applied Stat C1, L7)
6. `Confidence-Intervals-by-Bootstrap` (Applied Stat C1, L8 -> Course 1 Certificate)
7. `Robust-Standard-Errors-and-When-They-Are-Not-Enough` (Applied Stat C6, L4 immediate binge target after Day 10)

---

## 5. Complete 7-Touchpoint Behavioral Conversion System

All 7 emails come from **Akshay**, use plain-text styling, and obey a **global conversion cooldown: max 1 conversion email per subscriber every 5 days** (except `daily-mid-rescue`, which is pure utility with zero sales pitch).

### Guardrail Matrix

| # | Template Key | Trigger Condition | Cooldown / Limit | Goal |
|---:|---|---|---|---|
| 1 | `daily-mid-rescue` | Started a daily lesson (`lesson_start`), reached Step >= 2, NOT completed 18 to 24h later while 48h window still open | Max 1 per 14d; pure helper (no pitch) | Recover 30 to 40% of half-finished lessons & save streaks |
| 2 | `daily-momentum` | Non-Pro completed >= 3 daily lessons in 7d OR reached >= 50% of a flagship Course | Once ever; 5d global cooldown | Convert peak-dopamine momentum into Course Certificate finish |
| 3 | `daily-reopen` | Non-Pro clicked expired 48h lesson (no checkout in 12h) OR missed 3+ windows after finishing >= 1 earlier lesson | Max 1 per 30d; 5d global cooldown | Zero-guilt self-paced framing (replaces `closed-shelf`) |
| 4 | `daily-founder-offer` | Day 10 to 14 since joining daily series, **ONLY if >= 2 lessons completed** | Once ever; personal 72h **23% off** annual code | Reward proven product love with clean 72h urgency |
| 5 | `daily-expense-kit` | Day 16 to 18 non-Pro subscriber with >= 2 completed lessons (or clicked pricing/upgrade modal without buying) | Once ever; 5d global cooldown | Capture **20 to 30% incremental full-price ($128/yr) conversions** via employer L&D budgets |
| 6 | `daily-track-match` | Day 21 non-Pro with >= 2 opens/completions; infers dominant track (`researcher` / `ts` / `ds` / `analyst`) | Once ever; 5d global cooldown | Reframe daily emails into a structured Career Track + Certificate |
| 7 | `daily-objection-check` | Day 28 non-Pro with >= 4 completed lessons and still free | Once ever; **ZERO links** | Pure reply email: converts fence-sitters in-thread + boosts Primary Tab reputation |

---

### Verbatim Email Copy (Ready for `functions/_data/lifecycle-emails.json`)

#### 1. `daily-mid-rescue` (Friction Rescue · 18 to 24h After Partial Start)
- **Subject:** `Still on Step {step_num} of {lesson_title}?`
- **Preheader:** `About {mins_left} minutes left, and your progress is saved.`
```text
Hi {first_name},

Quick nudge while your 48-hour window is still open: you left off at Step {step_num} of {lesson_title}.

Your R code and answers are right where you left them. Finish the remaining few steps before {closes_line} and this lesson stays unlocked on your account permanently, plus it counts toward your {course_title} certificate.

[Pick up at Step {step_num} -> {lesson_url}]

Stuck on one of the R checks? Just hit reply and tell me which step tripped you up.

Akshay
```

#### 2. `daily-momentum` (High-Momentum Engaged Reader)
- **Subject:** `You are {remaining_count} lessons from your first certificate`
- **Preheader:** `No need to wait for the next email if you want to finish this week.`
```text
Hi {first_name},

You have already finished {done_count} of {total_count} lessons in {course_title}. Most people never get past lesson one, so nice work keeping your streak alive.

Two things you might not have noticed in the sidebar:

1. Everything you finished is already saved permanently to your {track_name} track progress.
2. You are only {remaining_count} lessons away from completing {course_title} and earning your verifiable Course Certificate.

If you would rather finish the rest of the course this week instead of waiting for one email at a time, Pro unlocks the remaining lessons right now, along with all 6 career tracks and certificates.

[Finish {course_title} with Pro -> {offer_url}]

If you prefer the free email pace, nothing changes. Your next lesson arrives on schedule, and everything you completed stays yours forever.

Akshay
```

#### 3. `daily-reopen` (Busy Week / Expired 48h Re-Engagement)
- **Subject:** `Busy week? Take the 48-hour clock off`
- **Preheader:** `{closed_count} daily lessons closed while you were away. Reopen them anytime.`
```text
Hi {first_name},

Work weeks get busy, and 48-hour windows do not wait for deadlines.

{closed_count} lessons from your daily series have closed since your last session, including:

{lesson_list}

Everything you already finished stays unlocked on your account forever. And if you opened one of the closed links, you can still play the first two steps free anytime.

If you want to learn on your own schedule without watching a clock, Pro reopens every closed daily lesson right away, unlocks all 6 career tracks, and nothing closes again.

[Reopen your closed lessons -> {offer_url}]

Every plan includes a full 14-day refund, no questions asked.

Akshay
```

#### 4. `daily-founder-offer` (Day 10 to 14 Engaged Non-Buyer · 23% Off for 72h)
- **Subject:** `23% off Pro for your next 72 hours`
- **Preheader:** `A one-time thank you for sticking with the daily lessons.`
```text
Hi {first_name},

You have completed {completed_total} interactive lessons since joining the daily series. That tells me you are actually running the R code, not just skimming emails.

If you have been thinking about unlocking the full {track_name} track (and all 6 tracks plus verifiable certificates), here is a one-time 23% code off either annual plan:

{code}

It is tied to your account, applies automatically through the link below, and expires on {expires_line}. One code, 72 hours, no fake extensions afterward.

[Unlock Pro with 23% off -> {offer_url}]

As always, you have 14 full days to test everything and ask for a full refund if it is not worth every dollar.

And if you decide to stay on the free daily emails, I will see you on the next lesson.

Akshay
```

#### 5. `daily-expense-kit` (Day 16 to 18 Employer / L&D Reimbursement Kit)
- **Subject:** `Have your work training budget cover Pro`
- **Preheader:** `A 3-sentence note you can forward to your manager today.`
```text
Hi {first_name},

A lot of analysts, researchers, and data scientists on r-statistics.co do not pay for Pro out of pocket. At $65 for a single track or $128 for all 6 tracks for a full year, it fits easily inside most team L&D or training budgets, and every checkout includes a company-ready invoice with tax/VAT details.

If your workplace reimburses technical training, feel free to copy and send this note to your manager:

---
Hi [Manager],

I have been using r-statistics.co to sharpen my applied R and statistics workflow (live graded R exercises, regression diagnostics, forecasting, and inference). An annual All-Access license is $128/year and includes verifiable course and track certificates. Could I expense this under our team training budget?

Thanks,
[Your name]
---

[See plans and downloadable invoice info -> {pricing_url}]

If your finance team needs anything specific on the receipt, reply to this email and I will take care of it.

Akshay
```

#### 6. `daily-track-match` (Day 21 Personalized Career Track Pivot)
- **Subject:** `Your daily lessons are already building {track_name}`
- **Preheader:** `See the full syllabus and what comes after your next lesson.`
```text
Hi {first_name},

Looking at the lessons you have opened over the past three weeks, most of your work sits right inside the {track_name} track.

Instead of seeing each email as a standalone lesson, you can view the whole roadmap in one place, including the lessons you have already checked off and the course certificates along the way:

[See your {track_name} syllabus -> {overview_url}]

Every course in the track starts with a free lesson, so you can explore the syllabus freely. When you are ready to unlock every lesson, graded practice check, and verified certificate, Pro picks up right where your daily progress left off.

Reply anytime if you are not sure which track fits your role best. I read every reply.

Akshay
```

#### 7. `daily-objection-check` (Day 28 Plain-Text Zero-Link Check-In)
- **Subject:** `Quick question about your R lessons`
- **Preheader:** `Not a pitch, just curious what is holding you back.`
```text
Hi {first_name},

You have finished {completed_total} interactive lessons here, so I know the browser R format is working for you.

Pure curiosity, no sales link in this email: what stopped you from upgrading to Pro?

1. Price
2. Not enough time right now
3. Already have what I need at work
4. Missing a specific R topic you wanted

Just hit reply with a number or a quick sentence. I read every reply personally and it genuinely helps me make the tracks better.

Akshay
```

---

## 5B. Three Additional Sitewide Behavioral Triggers (New High-ROI Angles)

These three behavioral triggers close the biggest non-daily conversion leaks across `r-statistics.co` (all unified under **Akshay**, obeying the 5-day global conversion cooldown and instant Pro suppression).

| # | Template Key | Exact Behavioral Trigger | Timing & Cooldown | Goal |
|---:|---|---|---|---|
| 8 | `pricing-browse` | Signed-in free user (or email-identified reader) visits `/pricing.html` OR opens the inline Upgrade Modal **>= 2 times in 48h** without starting Paddle checkout | Send **3 to 4 hours** after 2nd view; max once per 30d; **no discount** | Convert the ~80% of high-intent visitors who hesitate before Paddle checkout |
| 9 | `track-expansion` | Paying **Single Track ($65/yr)** member hits a Pro gate in a **2nd track** OR reaches >= 80% completion on their paid track | Send **4 hours** after 2nd-track gate hit (or milestone); once per 60d | Zero-CAC expansion revenue (`$65 -> $128` All-Access prorated upgrade) |
| 10 | `free-track-grad` | Non-Pro user finishes **`New to R`** (or completes **>= 3 free Section-1 course openers** inside one Career Track) | Trigger within 1 hour of completion; once ever; personal 72h **23% graduate code** | Convert your warmest, highest-proof free learners right at peak pride |

### Verbatim Copy (New Sitewide Triggers)

#### 8. `pricing-browse` (Pricing / Upgrade-Modal Browse Abandonment · No Discount)
- **Subject:** `Single Track vs All-Access: quick way to decide`
- **Preheader:** `No sales pitch, just the honest breakdown.`
```text
Hi {first_name},

I noticed you looked at the Pro plans a couple of times recently, so here is the short version of how most learners pick between the two:

1. Pick Single Track ($65/yr) if you have one clear goal right now, like mastering Applied Statistics or Forecasting, and want every lesson plus the Course and Track Certificates for that path.
2. Pick All-Access ($128/yr) if your work crosses lines (for example, wrangling in Data Analyst, modeling in Applied Statistician, and forecasting in Forecaster). It unlocks all 6 tracks and every certificate for less than the cost of two single tracks.

Two quick details people often ask before joining:
- Every plan carries a full 14-day refund. Reply to any email from me and I refund 100%, no questions asked.
- Checkout generates a company-ready invoice with tax/VAT details if you want to expense it through a work training budget.

[Compare plans side by side -> {pricing_url}]

If something specific about the tracks or billing is unclear, just hit reply and ask me directly.

Akshay
```

#### 9. `track-expansion` (Single-Track -> All-Access Prorated Expansion)
- **Subject:** `Unlock all 6 tracks (pay only the difference)`
- **Preheader:** `You already unlocked {current_track_name}. Expand to {target_track_name} and everything else.`
```text
Hi {first_name},

First, thank you for being a {current_track_name} member. I noticed you checked out a lesson in {target_track_name} earlier.

Because you already have an active Single Track plan, you do not have to buy a second subscription. Upgrading to All-Access unlocks all 6 Career Tracks (including {target_track_name}, Data Scientist, Product Data Scientist, and Forecaster), unlimited graded practice, and every Course and Track Certificate, and Paddle automatically credits what you already paid toward the difference.

[Upgrade to All-Access -> {billing_url}]

If you prefer staying focused on {current_track_name} for now, nothing changes on your plan. Just wanted to make sure you knew you would never be double-charged.

Akshay
```

#### 10. `free-track-grad` (`New to R` / Free-Opener Graduate · 23% Off for 72h)
- **Subject:** `You finished {completed_milestone}. Here is your graduate code.`
- **Preheader:** `23% off Pro for the next 72 hours, earned by finishing the work.`
```text
Hi {first_name},

You just finished {completed_milestone}. Very few people actually sit down, write the R code, and pass every check all the way through, so genuine congrats.

Everything you completed is saved permanently on your profile. The natural next step from here is the {recommended_track_name} track, where every course builds toward verifiable LinkedIn Course Certificates and the full Track Certificate.

To reward finishing the free foundation, here is a personal 23% graduate code off either annual Pro plan:

{code}

It applies automatically through the link below and stays active for 72 hours (until {expires_line}):

[Start {recommended_track_name} with 23% off -> {offer_url}]

As always, every plan carries a full 14-day no-questions refund.

Akshay
```

---

## 5C. Upgraded Existing Trigger Emails (Replacing Stale Copy & Guyen/Akshay Split)

All existing conversion triggers in `functions/_lib/cartrecovery.ts` and `functions/_data/lifecycle-emails.json` should be unified under **Akshay** (protecting Gmail Primary Inbox sender reputation) and upgraded with sharper value framing (Course + Track Certificates, 14-day refund, company invoices).

### 1. Upgraded Abandoned Checkout Flow (`functions/_lib/cartrecovery.ts` · 3 Clean Touches)
*Key upgrade over today: stop giving 15% off immediately at 2 hours (which leaves full-price revenue on the table and trains cart abandonment). Rescue friction at full price first at 1 to 2h; offer the 15% code ONLY at 24h if still unpurchased; close cleanly at 44 to 46h.*

#### Touch 1: `cart-recovery-1` (1 to 2 Hours · Zero Discount · Friction & Expense Rescue)
- **Subject:** `Did checkout hit a snag?`
- **Preheader:** `Your plan selection is saved, plus a quick note on invoices and refunds.`
```text
Hi {first_name},

You started checking out for r-statistics.co Pro earlier and then stepped away. Usually that is just a distraction, a card hiccup, or a quick question before committing.

If you want to finish up, your link back to checkout is right here:

[Return to checkout -> {checkout_url}]

Two quick things in case either held you up:
- Every plan includes a full 14-day refund, no questions asked. Try the interactive tracks, graded R checks, and Course Certificates risk-free.
- If you are expensing Pro through work, Paddle emails a company-ready invoice with tax/VAT details immediately after checkout.

If something on the payment screen itself broke or felt confusing, reply and let me know. I read every reply.

Akshay
```

#### Touch 2: `cart-recovery-2` (22 to 24 Hours · Personal 15% Code · Expires in 24h)
- **Subject:** `15% off if price was the sticking point`
- **Preheader:** `One-time code valid for 24 hours, applied automatically.`
```text
Hi {first_name},

Quick follow-up from your checkout yesterday. If the timing was just off, no worries at all.

If the price was what made you pause, here is a personal one-time code for 15% off:

{code}

It applies automatically through the link below and expires in 24 hours:

[Complete checkout with 15% off -> {link}]

The moment checkout finishes, every locked lesson across the tracks, unlimited graded R practice, and your verifiable Course and Track Certificates unlock immediately. Backed by the full 14-day no-questions refund.

Akshay
```

#### Touch 3: `cart-recovery-3` (44 to 46 Hours · Final 2 to 4h Reminder)
- **Subject:** `Your 15% checkout code expires in {hours_left} hours`
- **Preheader:** `Last note, then I will leave you alone.`
```text
Hi {first_name},

Last quick note and then I will leave this alone: your 15% checkout code ({code}) expires in about {hours_left} hours.

[Finish checkout with 15% off -> {link}]

If Pro is not right for you right now, simply ignore this email. Everything free on r-statistics.co stays open as always.

Akshay
```

### 2. Upgraded `wall` (Pro Lesson Paywall Hit · `lifecycle-emails.json`)
*Upgrades today's defensive Guyen note into crisp, certificate-aware Akshay copy.*
- **Subject:** `What unlocks behind {lesson_title}`
- **Preheader:** `All {locked_count} lessons in {track_name}, graded R checks, and verified certificates.`
```text
Hi {first_name},

You opened {lesson_title} earlier and hit the Pro lock. Here is exactly what sits behind it so you can decide cleanly:

- All {locked_count} interactive lessons in {track_name} ({track_topics})
- Browser-based graded R code checks, simulations, and unlimited practice exercises
- Verifiable LinkedIn Course Certificates as you finish each course, plus the full {track_name} Track Certificate

You can unlock just {track_name} ($65/yr) or All-Access across all 6 career tracks ($128/yr):

[See {track_name} and All-Access plans -> {offer_url}]

Every plan carries a full 14-day refund with zero questions asked. Reply directly if you have any question about the syllabus.

Akshay
```

### 3. Upgraded `cap` (25 Free Practice Exercises Cap Hit · `lifecycle-emails.json`)
*Upgrades today's passive notice into a top-5% momentum celebration.*
- **Subject:** `25 graded R problems solved this month`
- **Preheader:** `You are in the top 5% of free learners. Keep your streak moving.`
```text
Hi {first_name},

You just solved your 25th graded R exercise this month. That puts you well ahead of almost everyone learning R online.

Your completed work, XP, and streak are completely safe, every hub you already started stays open until {reset_date}, and a fresh batch of 25 free exercises lands on {reset_date}.

If you do not want to wait until {reset_date} to keep practicing, Pro removes the monthly exercise cap completely and unlocks all 6 interactive Career Tracks plus verifiable Course and Track Certificates:

[Unlock unlimited practice and all tracks -> {pricing_url}]

Either way, serious work this month.

Akshay
```

### 4. Upgraded `pass-27` & `pass-30` (Data Analyst 30-Day Pass · Unified Under Akshay)
*Keep the proven 23% code + truthful zero-extension framing, unify sender from Guyen -> Akshay, and mention verifiable Course Certificates.*
- **`pass-27` Subject:** `23% off Pro before your Data Analyst pass ends ({coupon_expiry})`
```text
Hi {first_name},

Your 30-day Data Analyst pass ends on {pass_end_date}. Everything you completed stays saved on your profile permanently.

If you want to finish the remaining courses, earn your LinkedIn-verifiable Course and Track Certificates, and unlock all 6 Career Tracks without a break, here is a one-time 23% code off Pro:

{coupon_code}

It is tied to your account, applies automatically below, and stops working on {coupon_expiry}. One code, three days, no fake extensions afterward.

[Continue with 23% off -> {offer_url}]

Every plan includes a full 14-day refund. Reply anytime if you have a question.

Akshay
```
- **`pass-30` Subject:** `Last day of your Data Analyst pass`
```text
Hi {first_name},

Today is the final day of your 30-day Data Analyst pass. At midnight UTC the remaining Pro lessons on the track close, while everything you finished stays completed forever.

[Finish tonight's lesson -> {next_lesson_url}]

{coupon_line}

Whatever you choose, your XP, streak, completed lessons, New to R, and 25 monthly practice exercises remain free.

Akshay
```

### 5. Retired / Replaced Templates
- **`closed-shelf`:** Retire and replace completely with **`daily-reopen`** (Section 5, Email #3).
- **`alert-offer` / `alert-reminder` / `alert-last30` / `alert-closed`:** Keep existing crisp structure in `lifecycle-emails.json`, and switch sender signature from `Guyen` -> **`Akshay`** so 100% of non-receipt emails build one unified Primary Inbox sender reputation.

---

## 6. Backend Spec for Claude Code (`functions/`)

Once the frontend preview on `feat/daily-flagship-funnel` is approved, hand Claude Code this exact scope:

1. **`functions/_middleware.ts` (`serveProLesson`):**
   - Resolve `uid` from `rsc-id` / JWT cookie OR valid signed email link (`?u=&t=` verified via `hmacHexMw(EMAIL_UNSUB_SECRET, u)`).
   - Before stripping a `PRO_LESSONS` page for a non-entitled user, check daily-email access:
     - **Always open (`seq 1` flagship slug):** if `sent_emails` has `seq:1` for `uid`, serve unstripped HTML + stamp `body[data-daily-state="always"]`.
     - **Active 48h window:** if `sent_emails` has a matching flagship daily send for `(uid, slug)` within `48 * 3600` seconds, serve unstripped HTML + stamp `body[data-daily-state="open"]` and `body[data-daily-closes-at="<sent_at + 172800>"]`.
     - **Completed forever:** if D1 shows `uid` already completed `slug`, serve unstripped HTML.
     - **Expired 48h window:** if `sent_emails` has an older (`> 48h`) send for `(uid, slug)` and NOT completed, **do NOT 302-redirect**; let `serveProLesson()` strip Steps 3+ (`data-stripped="1"`) AND stamp `body[data-daily-state="expired"]`.
2. **`functions/api/me/daily-windows.ts` (New GET Endpoint):**
   - Authenticates via Bearer token, `rsc-id` cookie, or signed `?u=&t=` query params.
   - Returns `{ active: [{ slug, title, closes_at, always_open }], streak_days }` for the user's open flagship daily lessons (consumed automatically by `hydrateDailyWindows()` in `www/lesson-mode.js`).
3. **`functions/_data/lifecycle-emails.json`, `functions/_lib/cartrecovery.ts`, `functions/_lib/brain.ts`:**
   - Unify sender across all lifecycle, conversion, price-alert, and cart-recovery emails under **`Akshay`** (`email-templates.ts`).
   - Add all **7 daily-funnel triggers** (Section 5) + **3 new sitewide triggers** (`pricing-browse`, `track-expansion`, `free-track-grad` from Section 5B) + **upgraded existing triggers** (3-touch `cartrecovery.ts` + upgraded `wall`, `cap`, `pass-27/30` from Section 5C; retire `closed-shelf`).
   - Enforce global conversion cooldown: **max 1 conversion email per subscriber every 5 days** (excluding pure-helper `daily-mid-rescue` and transactional checkout recovery `cart-recovery-1..3`), **immediate Pro suppression** on upgrade (except `track-expansion` for Single-Track members), and **5-unopened `quiet-probe` sunset**.
   - Switch daily cadence in `email-brain.ts` to the locked **8-Week Core Series (31 emails: Wk 1 Daily Mon-Fri + Sat treat -> Wks 2 to 8 Mon/Wed/Fri 48h + bi-weekly Sat treats) -> Week 9+ 1x/week Tuesday evergreen taper**, pointing new sends to the flagship slugs in Section 4 while keeping legacy `*-Mini-*` links working for existing subscribers. Retain existing `nurture-emails.json` subject lines and apply the MLPlus preheader + body upgrades from Section 4B (and `D:\14_MLPlus_cf\mlplus-site\functions\_data\nurture-emails.json` for Sends 11 to 31, adapting Python -> R and 3 days -> 48 hours / Day 1 open forever).
4. **Asset Sweep on Merge of `feat/daily-flagship-funnel`:**
   - Re-minify & restamp `lesson-mode.min.js?h=...` and `lesson-mode.min.css?h=...` across all 620 built lesson pages on merge to `master` (same proven sweep pattern used on previous merges).
