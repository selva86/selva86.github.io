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

| Send | Cadence | Window | Email Subject Line (Greenfield Standard) | Flagship Lesson Slug | Track & Course (Pos) | Rewrite Status (`milestone_B`) |
|---:|---|---|---|---|---|---|
| **1** | Wk 1 · Day 1 | **Always Open** | `Why p = 0.03 does NOT mean a 3% fluke chance` | `What-a-P-Value-Is-and-Is-Not` | Applied Stat · C3 (L2/6) | **Rewrite #1** (harvest `Inference-Mini-2` + add Day-1 reply P.S.) |
| **2** | Wk 1 · Day 2 | 48h | `9 out of 10 right: real skill or pure luck?` | `Inference-by-Simulation-Instead-of-Formula` | Applied Stat · C3 (L3/6) | **Rewrite #2** (harvest `Inference-Mini-1` Priya cola test) |
| **3** | Wk 1 · Day 3 | 48h | `What a 95% confidence interval actually promises` | `Checking-That-Your-Intervals-Actually-Cover` | Applied Stat · C3 (L4/6) | **Rewrite #3** (harvest `Inference-Mini-3` pizza delivery) -> **67% of C3 done!** |
| **4** | Wk 1 · Day 4 | 48h | `Two counts, both average 2.4. Wrong model breaks everything.` | `Counting-Outcomes-Binomial-and-Poisson` | Applied Stat · C1 (L4/8) | **READY (`milestone_B` done)** |
| **5** | Wk 1 · Day 5 | 48h | `Skewed data in, bell curve out (watch it happen in R)` | `Why-Averages-Go-Normal` | Applied Stat · C1 (L5/8) | **READY (`milestone_B` done)** -> **50% of C1 done!** |
| **6** | Wk 1 · Sat | Public | `50 R interview questions that actually get asked` | `R-Interview-Questions` | Public Treat | **READY** |
| **7** | Wk 2 · Mon | 48h | `The 5 regression promises your output hides from you` | `The-Five-Assumptions-Ranked-by-What-They-Cost` | Applied Stat · C6 (L2/8) | **Rewrite #4** (harvest `Regression-Reading-Mini-2`) |
| **8** | Wk 2 · Wed | 48h | `Why a variable you know matters just flipped sign` | `Diagnosing-Collinearity-Without-Panicking` | Applied Stat · C6 (L3/8) | **Rewrite #5** (harvest `Regression-Health-Mini-1`) |
| **9** | Wk 2 · Fri | 48h | `If deleting one customer flips your model, name them` | `The-One-Point-Carrying-Your-Regression` | Applied Stat · C6 (L6/8) | **Rewrite #6** (harvest `Regression-Health-Mini-4`) -> **50% of C6 done!** |
| **10** | Wk 2 · Sat | Public | `Messy survey data to finished findings, end to end` | `Survey-Analysis-Capstone-in-R` | Public Treat | **READY** |

### Weeks 3 to 8 Core Arc (Sends 11 to 31: Mon / Wed / Fri + Bi-Weekly Sat Public Treats)

| Send | Cadence | Window | Email Subject Line | Flagship Lesson Slug | Track & Course (Pos) |
|---:|---|---|---|---|---|
| **11** | Wk 3 · Mon | 48h | `Does yesterday's rush echo today? Read ACF & PACF in 5 min` | `Reading-the-ACF-and-PACF` | Forecaster · C6 (L3/7) |
| **12** | Wk 3 · Wed | 48h | `ARIMA(2,1,1) decoded into plain English` | `Non-Seasonal-ARIMA-Models` | Forecaster · C6 (L4/7) |
| **13** | Wk 3 · Fri | 48h | `What auto.arima() hides (and when to overrule it)` | `Automatic-and-Manual-ARIMA-Selection` | Forecaster · C6 (L7/7) -> **57% of ARIMA** |
| **14** | Wk 4 · Mon | 48h | `One CEO walks into your salary survey (rank tests to the rescue)` | `Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis` | Applied Stat · C4 (L3/6) |
| **15** | Wk 4 · Wed | 48h | `Exact p-values with zero formulas: shuffle your data` | `Permutation-and-Randomization-Tests` | Applied Stat · C4 (L4/6) |
| **16** | Wk 4 · Fri | 48h | `p < 0.001, worthless effect: report both kinds of significance` | `Reporting-Effect-Size-Not-Just-Significance` | Applied Stat · C4 (L5/6) -> **67% of C4** |
| **17** | Wk 4 · Sat | Public | `Is R worth learning in 2026? The honest data` | `Is-R-Worth-Learning-in-2026` | Public Treat #3 |
| **18** | Wk 5 · Mon | 48h | `Maximum likelihood from the curve up (no scary calculus)` | `Maximum-Likelihood-from-the-Curve-Up` | Applied Stat · C2 (L2/7) (**READY `milestone_B`**) |
| **19** | Wk 5 · Wed | 48h | `Your first Bayesian regression in R (without writing Stan)` | `Your-First-Bayesian-Regression` | Applied Stat · C11 (L3/8) |
| **20** | Wk 5 · Fri | 48h | `20 stores, thin data: partial pooling beats averages` | `Partial-Pooling-and-the-Shrinkage-It-Buys` | Applied Stat · C11 (L4/8) |
| **21** | Wk 6 · Mon | 48h | `When grouped data breaks ordinary regression (random slopes)` | `Random-Intercepts-and-Random-Slopes` | Applied Stat · C9 (L2/7) |
| **22** | Wk 6 · Wed | 48h | `How much variation sits inside groups? Read the ICC` | `Reading-Variance-Components-and-the-ICC` | Applied Stat · C9 (L4/7) |
| **23** | Wk 6 · Fri | 48h | `GEE vs mixed models: two different questions` | `GEE-or-Mixed-Model-Two-Different-Questions` | Applied Stat · C9 (L5/7) -> **57% of C9** |
| **24** | Wk 6 · Sat | Public | `25 real finance problems, graded in your browser` | `R-for-Finance-Exercises` | Public Treat #4 |
| **25** | Wk 7 · Mon | 48h | `Draw the causal assumptions your regression cannot test` | `Drawing-the-Assumptions-You-Cannot-Test` | Applied Stat · C13 (L2/8) |
| **26** | Wk 7 · Wed | 48h | `Propensity scores and inverse probability weights in R` | `Propensity-Scores-and-Inverse-Probability-Weights` | Applied Stat · C13 (L3/8) |
| **27** | Wk 7 · Fri | 48h | `Difference-in-differences and the one assumption that makes or breaks it` | `Difference-in-Differences-and-Its-One-Assumption` | Applied Stat · C13 (L5/8) -> **50% of C13** |
| **28** | Wk 8 · Mon | 48h | `Kaplan-Meier curves when half your customers have not churned yet` | `Kaplan-Meier-Curves-and-the-Log-Rank-Test` | Applied Stat · C14 (L2/7) |
| **29** | Wk 8 · Wed | 48h | `The Cox model and what a hazard ratio actually means` | `The-Cox-Model-and-What-a-Hazard-Ratio-Means` | Applied Stat · C14 (L3/7) |
| **30** | Wk 8 · Fri | 48h | `Checking proportional hazards (and what to do when it fails)` | `Checking-Proportional-Hazards-and-What-to-Do-Instead` | Applied Stat · C14 (L4/7) -> **57% of C14** |
| **31** | Wk 8 · Sat | Public | `A clinical-style group comparison, end to end in R` | `Clinical-Comparison-Capstone-in-R` | Public Treat #5 |

*(After Send 31, still-engaged free subscribers automatically taper to **1x/week Tuesday morning** spotlights drawing from the remaining 540+ built flagship lessons.)*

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
3. **`functions/_data/lifecycle-emails.json` + `functions/_lib/brain.ts`:**
   - Add the 7 templates from Section 5 above (unified `Akshay` signature, 23% off 72h personal code for `daily-founder-offer`, 5-day global conversion cooldown).
   - Switch daily cadence in `email-brain.ts` to the locked **8-Week Core Series (31 emails: Wk 1 Daily Mon-Fri + Sat treat -> Wks 2 to 8 Mon/Wed/Fri 48h + bi-weekly Sat treats) -> Week 9+ 1x/week Tuesday evergreen taper**, with automatic **Pro suppression** (stop clocks & offers immediately on upgrade) and **5-unopened quiet-probe sunset**. Point new sends to the flagship slugs in Section 4 while keeping legacy `*-Mini-*` links working for existing subscribers.
4. **Asset Sweep on Merge of `feat/daily-flagship-funnel`:**
   - Re-minify & restamp `lesson-mode.min.js?h=...` and `lesson-mode.min.css?h=...` across all 620 built lesson pages on merge to `master` (same proven sweep pattern used on previous merges).
