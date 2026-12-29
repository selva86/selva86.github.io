---
title: "Additive and Nonparametric Models Lesson 4: Kernel Density Estimation"
catalog_blurb: "Build smooth density curves without arbitrary bins or boundary leaks."
description: "Learn why histogram bin edges hide peaks, build a Gaussian kernel density estimate by hand in base R, compare bandwidth selectors, and fix zero-boundary leakage with reflection."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.100.4"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "4"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: "Choosing-How-Wiggly-Is-Too-Wiggly"
course_next: "Modeling-the-Median-and-the-Tails"
webr: true
mathjax: false
target_minutes: "13"
date: "2026-12-29"
keywords: "kernel density estimation, bandwidth selection, bw.SJ, bw.nrd0, histogram bin width, boundary bias, reflection method, nonparametric density R"
---

=== step === cover
## Kernel Density Estimation

<img src="www/lesson-scenes/Estimating-a-Density-Without-Assuming-One.webp" alt="Two separated mounds of green and amber prescription capsules behind an off-center blocky kraft-tan frame that bridges the gap between them" class="lesson-scene-img">

A hospital pharmacy manager wants to staff the pickup window without guessing. She suspects prescriptions fall into two distinct groups: fast grab-and-go refills and slower custom fills that need checks or counseling.

Her first histogram shows a single downhill slope, suggesting one wide queue. Then she nudges the starting bar edge left by four minutes, and the exact same records suddenly split into two sharp peaks with a near-empty gap between them.

How can the same fill times tell two opposite stories, and how do you estimate a smooth distribution without picking arbitrary bins?

=== step === concept
## Why One Histogram Can Lie

Suppose we pull 24 prescription fill times (in minutes) from one busy shift. Every fill takes a positive amount of time, from 0.5 minutes up to 19.4 minutes.

When we group those 24 times into 8-minute bars, changing only the starting edge reshapes the entire story:

| Bars starting at 0 min | Count | Bars starting at -4 min | Count |
|---|---:|---|---:|
| `[0, 8]` | 12 | `[-4, 4]` | 11 |
| `(8, 16]` | 9 | `(4, 12]` | 2 |
| `(16, 24]` | 3 | `(12, 20]` | 11 |
| - | - | `(20, 28]` | 0 |

The left pair of columns declines smoothly: 12, then 9, then 3. The right pair of columns exposes two separate crowds of 11 fills separated by a quiet valley of just 2 (only the edge fills `4.1` and `11.8` land inside `(4, 12]`, leaving `4.1` to `11.8` empty).

=== step === concept
## Shifting Bin Origin in Base R

Let us reproduce both counts in base R using `hist()` with `plot = FALSE`, keeping the bar width locked at 8 minutes while shifting the starting point from `0` to `-4`.

```r
# Compare histogram counts when only the starting edge shifts
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
hist(fills, breaks = seq(0, 24, by = 8), plot = FALSE)$counts
#> [1] 12  9  3
hist(fills, breaks = seq(-4, 28, by = 8), plot = FALSE)$counts
#> [1] 11  2 11  0
```

Look at those two outputs: `12 9 3` hides the gap between the 12 fast refills (0.5 to 4.1 min) and the 12 custom fills (11.8 to 19.4 min), while `11 2 11 0` reveals it. Where the first bar begins is called the **bin origin**.

=== step === concept
## Changing Bin Width in Base R

Even with the starting edge locked at `0`, changing each bar's span, called the **bin width**, creates the same whiplash. Run `hist()` across widths of `2`, `6`, and `8` minutes:

```r
# Compare histogram counts when only the bar width changes at origin 0
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
hist(fills, breaks = seq(0, 24, by = 2), plot = FALSE)$counts
#>  [1] 6 5 1 0 0 1 4 4 2 1 0 0
hist(fills, breaks = seq(0, 24, by = 6), plot = FALSE)$counts
#> [1] 12  1 10  1
hist(fills, breaks = seq(0, 24, by = 8), plot = FALSE)$counts
#> [1] 12  9  3
```

With `by = 2`, the 24 fills splinter into 12 choppy bars (`6 5 1 0 0 1 4 4 2 1 0 0`); with `by = 6`, two groups stand out (`12 1 10 1`); with `by = 8` starting at `0`, the gap vanishes into `12 9 3`.

=== step === quiz
## Quick Check: Why Did the Gap Vanish?

In our two 8-minute calls earlier, `seq(0, 24, by = 8)` gave counts `12, 9, 3` while `seq(-4, 28, by = 8)` gave `11, 2, 11, 0` (using the exact same 24 fill times). Why did starting at `0` turn two peaks into one downhill slope?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Starting at 0 placed the boundary right through the middle of the gap (at 8 min), so the empty middle got absorbed into both neighboring bars.", "no":"Look at the bar intervals: every fill time and every bar width stayed identical. Only the starting edge moved, which lumped the gap together with the custom fills."}
- Because `hist()` dropped the values between 4 and 12 minutes
- Because shifting the bin origin put the empty gap inside bars that also held busy fills
- Because 8 minutes is too narrow for a dataset of 24 observations
::hint Compare the `(8, 16]` bar (which holds 9 fills) with `(4, 12]` (which holds only 2).

=== step === concept
## One Smooth Bump per Data Point

To escape arbitrary bin edges, start with just four fill times: `2`, `3`, `5`, and `12` minutes. Instead of dropping them into rigid boxes, center one smooth, equal-area normal (also called **Gaussian**) bell curve over each point and average their heights.

<img src="www/lesson-diagrams/Estimating-a-Density-Without-Assuming-One/kde-bumps-sum.svg" alt="Four scaled dashed Gaussian bumps centered at 2, 3, 5, and 12 minutes combining into one solid emerald density curve peaking at 0.1471 near 3, dipping to 0.0112 at 8, and rising to 0.0665 at 12" class="lesson-diagram">

Each dashed curve is drawn at 1/4 height so the four pieces add directly up to the solid average. Notice how the three nearby bumps overlap into a tall peak at `x = 3`, while the curve drops into a low gap at `x = 8`.

That averaged curve is a **kernel density estimate (KDE)**. The bell shape placed on each point is the **kernel**, and its horizontal spread `h` is the **bandwidth**.

Stretching each bell horizontally to width (spread) `h` multiplies its area by `h` (for example, at `h = 2` it is twice as wide), so dividing its height by `h` brings every bump's area back to `1`. Averaging all `n` unit-area bumps guarantees the final density curve also has total area `1`, with no bin origin to pick.

=== step === concept
## Building a Gaussian KDE by Hand

Here is that exact four-point calculation in base R. We set `h <- 1.5`, evaluate each point's scaled normal bump at `3` minutes (the crowded refill cluster) and `8` minutes (the quiet gap), and average them with `mean()`.

Because R is vectorized, `3 - sample4` subtracts all four data points at once. Dividing inside `dnorm()` expresses each distance in bandwidth units `h`, and dividing outside by `h` keeps every bump's area equal to `1`.

```r
# Evaluate four Gaussian bumps (h = 1.5) at x = 3 and x = 8 minutes
sample4 <- c(2, 3, 5, 12)
h <- 1.5
bumps_at_3 <- dnorm((3 - sample4) / h) / h
bumps_at_8 <- dnorm((8 - sample4) / h) / h
round(data.frame(fill = sample4, at_3 = bumps_at_3, at_8 = bumps_at_8), 4)
#>   fill   at_3   at_8
#> 1    2 0.2130 0.0001
#> 2    3 0.2660 0.0010
#> 3    5 0.1093 0.0360
#> 4   12 0.0000 0.0076
round(c(mean_3 = mean(bumps_at_3), mean_8 = mean(bumps_at_8)), 4)
#> mean_3 mean_8
#> 0.1471 0.0112
```

At `3` minutes, three nearby points (`2`, `3`, `5`) contribute tall bumps (`0.2130`, `0.2660`, `0.1093`) while `12` adds `0.0000`, averaging to `0.1471`. At `8` minutes, every observation is far away, so the average falls more than tenfold to `0.0112`.

=== step === quiz
## Quick Check: How a KDE Works

Fill in the two missing words describing how a Gaussian KDE replaces rigid histogram bars.

::fill-blank {"gate":true, "prompt":"Instead of binning data into boxes, a KDE places one smooth ___ over every observation (scaled by bandwidth h) and takes the ___ of all those curves.", "blanks":["bump","average"], "bank":["bump","average","maximum","histogram"], "ok":"Spot on! Each point contributes an equal-area smooth bump, and averaging them keeps the total area under the final curve equal to 1.", "no":"Think about the four-point chart: the curves at 2, 3, and 5 overlap smoothly and we called mean() to combine them."}
::hint Remember why the curve stayed at 0.1471 near 3 instead of climbing to the sum of the four bumps from the previous slide (0.5883).

=== step === concept
## Matching Base R `density()`

In practice, you do not have to compute each point by hand every time. Base R's `density()` uses the exact same recipe at `512` grid points by default. Let us check our manual formula against `density(fills, bw = 1.5, kernel = "gaussian")` at five fill times.

Because `density()` returns grid positions (`$x`) and curve heights (`$y`), `approx(d_fit$x, d_fit$y, xout = grid)$y` reads off the heights at our 5 `grid` points:

```r
# Compare manual Gaussian KDE against base R density() at h = 1.5
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
h <- 1.5
grid <- c(0, 2.5, 8, 14, 20)
manual <- sapply(grid, function(g) mean(dnorm((g - fills) / h) / h))
d_fit <- density(fills, bw = h, kernel = "gaussian")
builtin <- approx(d_fit$x, d_fit$y, xout = grid)$y
round(data.frame(grid, manual, builtin, diff = abs(manual - builtin)), 5)
#>   grid  manual builtin  diff
#> 1  0.0 0.05574 0.05575 0e+00
#> 2  2.5 0.10354 0.10352 2e-05
#> 3  8.0 0.00134 0.00135 1e-05
#> 4 14.0 0.07866 0.07863 2e-05
#> 5 20.0 0.01487 0.01486 0e+00
```

Every estimate matches `density()` to within `0.00002`. The tiny fifth-decimal gap appears only because `density()` interpolates across a fast 512-point grid (we read it at `grid` with `approx()`) rather than summing directly at every exact coordinate, and display rounding produces `0e+00` beside `0.05574` vs `0.05575` (and `0.01487` vs `0.01486`).

=== step === tryit
## Try It: Compute One Point of a Manual KDE

Compute the Gaussian kernel density estimate at `3` minutes for `sample4` with bandwidth `h <- 1.5` using `mean()` and `dnorm()`. Remember to divide the scaled bump by `h` so its area stays equal to `1`.

```r
# Compute the Gaussian KDE height at x = 3 minutes
sample4 <- c(2, 3, 5, 12)
h <- 1.5
kde_at_3 <- ____
round(kde_at_3, 4)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->>|[+\\-*/,:(\\x5B][ \\t]*(?:#[^\\n]*)?$|\\bround\\s*[(][^()\\n#;]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|\\b[A-Za-z.][A-Za-z0-9_.]*\\s*[(][^()\\n#;]*(?:;|(?:#[^\\n]*)?$)|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:round\\s*[(][^()\\n#;]*[)]\\s*[)]|(?:base::)?print\\s*[(]\\s*round\\s*[(][^()\\n#;]*[)]\\s*(?:;|(?:#[^\\n]*)?(?:$|\\n))|[^#\\n;]*\\x5B[^\\x5D\\n#;]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|\\x5D|[)])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(sample4|h|kde_at_3)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:h[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsample4\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sample4[ \\t]*(?:<-|=)(?![=])|kde_at_3[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h[ \\t]*(?:<-|=)(?![=])|kde_at_3[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsample4\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sample4[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sample4[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c\\s*[(]\\s*2\\s*,\\s*3\\s*,\\s*5\\s*,\\s*12\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*h[ \\t]*(?:<-|=)[ \\t]*1\\.50*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*kde_at_3[ \\t]*(?:<-|=)[ \\t]*(?!(?:base::)?mean\\s*[(][^\\n#;]*[)]\\s*/\\s*(?:4L?|(?:base::)?length\\s*[(]\\s*sample4\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?!(?:base::)?sum\\s*[(])|(?=(?:base::)?sum\\s*[(][^\\n#;]*[)]\\s*/\\s*(?:4L?|(?:base::)?length\\s*[(]\\s*sample4\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?:base::)?(?:mean|sum))\\s*[(]\\s*(?:(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]\\s*(?:/\\s*h|\\*\\s*(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h))|(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h)\\s*\\*\\s*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]|(?:stats::)?dnorm\\s*[(]\\s*(?:(?=[^();]*\\bx\\s*=\\s*3(?:\\.0+)?\\b)(?=[^();]*\\bmean\\s*=\\s*sample4\\b)(?=[^();]*\\bsd\\s*=\\s*h\\b)(?:x\\s*=\\s*3(?:\\.0+)?|mean\\s*=\\s*sample4|sd\\s*=\\s*h)(?:\\s*,\\s*(?:x\\s*=\\s*3(?:\\.0+)?|mean\\s*=\\s*sample4|sd\\s*=\\s*h)){2}|3(?:\\.0+)?\\s*,\\s*(?:(?:mean\\s*=\\s*)?sample4\\s*,\\s*(?:sd\\s*=\\s*)?h|sd\\s*=\\s*h\\s*,\\s*mean\\s*=\\s*sample4)|sample4\\s*,\\s*(?:mean\\s*=\\s*)?3(?:\\.0+)?\\s*,\\s*(?:sd\\s*=\\s*)?h|(?:x\\s*=\\s*)?(?:[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]|(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?))\\s*,\\s*(?:(?:mean\\s*=\\s*)?0(?:\\.0+)?\\s*,\\s*(?:sd\\s*=\\s*)?h|sd\\s*=\\s*h(?:\\s*,\\s*mean\\s*=\\s*0(?:\\.0+)?)?))\\s*[)])\\s*[)](?:\\s*/\\s*(?:4L?|(?:base::)?length\\s*[(]\\s*sample4\\s*[)]))?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*kde_at_3[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]\\s*[)]\\s*(?:/\\s*h|\\*\\s*(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h))|(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h)\\s*\\*\\s*(?:base::)?mean\\s*[(]\\s*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]\\s*[)]|(?:base::)?sum\\s*[(]\\s*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]\\s*[)]\\s*/(?:\\s*[(]\\s*(?:(?:4|length\\s*[(]\\s*sample4\\s*[)])\\s*\\*\\s*h|h\\s*\\*\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)]))\\s*[)]|\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)])\\s*/\\s*h|\\s*h\\s*/\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]\\s*(?:/\\s*h|\\*\\s*(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h))|(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h)\\s*\\*\\s*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)]|(?:stats::)?dnorm\\s*[(]\\s*(?:(?=[^();]*\\bx\\s*=\\s*3(?:\\.0+)?\\b)(?=[^();]*\\bmean\\s*=\\s*sample4\\b)(?=[^();]*\\bsd\\s*=\\s*h\\b)(?:x\\s*=\\s*3(?:\\.0+)?|mean\\s*=\\s*sample4|sd\\s*=\\s*h)(?:\\s*,\\s*(?:x\\s*=\\s*3(?:\\.0+)?|mean\\s*=\\s*sample4|sd\\s*=\\s*h)){2}|3(?:\\.0+)?\\s*,\\s*(?:(?:mean\\s*=\\s*)?sample4\\s*,\\s*(?:sd\\s*=\\s*)?h|sd\\s*=\\s*h\\s*,\\s*mean\\s*=\\s*sample4)|sample4\\s*,\\s*(?:mean\\s*=\\s*)?3(?:\\.0+)?\\s*,\\s*(?:sd\\s*=\\s*)?h|(?:x\\s*=\\s*)?(?:[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]|(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?))\\s*,\\s*(?:(?:mean\\s*=\\s*)?0(?:\\.0+)?\\s*,\\s*(?:sd\\s*=\\s*)?h|sd\\s*=\\s*h(?:\\s*,\\s*mean\\s*=\\s*0(?:\\.0+)?)?))\\s*[)])(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*(?:\\2|sample4|h)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*(?:\\2|sample4|h)[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kde_at_3[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*\\2\\s*[)]|(?:base::)?sum\\s*[(]\\s*\\2\\s*[)]\\s*/\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?dnorm\\s*[(]\\s*(?:x\\s*=\\s*)?[(]\\s*(?:3(?:\\.0+)?\\s*-\\s*sample4|sample4\\s*-\\s*3(?:\\.0+)?)\\s*[)]\\s*/\\s*h\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*(?:\\3|sample4|h)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*(?:\\3|sample4|h)[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)kde_at_3[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*\\3\\s*[)]\\s*(?:/\\s*h|\\*\\s*(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h))|(?:[(]\\s*1\\s*/\\s*h\\s*[)]|1\\s*/\\s*h)\\s*\\*\\s*(?:base::)?mean\\s*[(]\\s*\\3\\s*[)]|(?:base::)?sum\\s*[(]\\s*\\3\\s*[)]\\s*/(?:\\s*[(]\\s*(?:(?:4|length\\s*[(]\\s*sample4\\s*[)])\\s*\\*\\s*h|h\\s*\\*\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)]))\\s*[)]|\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)])\\s*/\\s*h|\\s*h\\s*/\\s*(?:4|length\\s*[(]\\s*sample4\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Nice work! You just built a Gaussian KDE by hand, matching 0.1471 at 3 minutes.","no":"Average the four scaled normal bumps with mean(): shift sample4 from 3, divide by h inside dnorm(), and divide the result by h once outside."}
::hint Wrap the bump expression in mean(), and keep parentheses around (3 - sample4) before dividing by h.
::hint Either dnorm((3 - sample4) / h) / h or dnorm(3, mean = sample4, sd = h) gives area 1 per bump.
::solution
```r
# Compute the Gaussian KDE height at x = 3 minutes
sample4 <- c(2, 3, 5, 12)
h <- 1.5
kde_at_3 <- mean(dnorm((3 - sample4) / h) / h)
round(kde_at_3, 4)
#> [1] 0.1471
```

=== step === concept
## Bandwidth Controls the Bias-Variance Tradeoff

Eliminating histogram bins leaves one big dial: **bandwidth** `h`, the width of every bump. Let us sweep `h` across `0.4`, `1.4`, and `4.5` minutes on a `0.1`-minute grid (`from = 0, to = 24, n = 241`), counting local peaks and the tallest curve height.

<img src="www/lesson-diagrams/Estimating-a-Density-Without-Assuming-One/bandwidth-tradeoff.webp" alt="Three stacked rows showing the same two clusters of white capsules beneath six tall amber spikes, two smooth emerald hills, and two low flattened tan humps" data-caption="Amber (h=0.4) undersmooths into spikes, emerald (h=1.4) separates both groups cleanly, and tan (h=4.5) oversmooths into low humps." class="lesson-intuition-img">

```r
# Sweep bandwidth h from very narrow to very wide
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
for (h in c(0.4, 1.4, 4.5)) {
  d <- density(fills, bw = h, from = 0, to = 24, n = 241)
  # Count rise-to-fall peaks: sign(+1/-1) drops by 2 whenever a rise turns into a fall
  peaks <- sum(diff(sign(diff(d$y))) == -2)
  cat(sprintf("h = %.1f | peaks = %d | max_density = %.4f\n", h, peaks, max(d$y)))
}
#> h = 0.4 | peaks = 6 | max_density = 0.1389
#> h = 1.4 | peaks = 2 | max_density = 0.1095
#> h = 4.5 | peaks = 2 | max_density = 0.0448
```

To trace the peak counter: `diff(d$y)` tracks step-by-step rises and falls, `sign()` maps them to `+1` and `-1`, a second `diff() == -2` flags every turn from rise (`+1`) to fall (`-1`), and `sum()` counts those `TRUE` peaks.

A tiny `h = 0.4` splits 24 observations into `6` jagged spikes (`0.1389` tall): low bias, high variance (**undersmoothed**). A wide `h = 4.5` still triggers `peaks = 2`, yet those are two faint humps squashed down to `0.0448`: high bias, low variance (**oversmoothed**). At `h = 1.4`, exactly `2` clean rushes emerge (`0.1095` tall).

=== step === quiz
## Quick Check: Match Each Bandwidth to Its Effect

Connect each bandwidth value from the sweep to the shape it produced on the pharmacy fill times.

::match {"gate":true, "prompt":"Match each bandwidth h to its bias-variance behavior:", "pairs":[["h = 0.4","6 jagged spikes (high variance, undersmoothed)"],["h = 1.4","2 clear peaks at balanced height (0.1095)"],["h = 4.5","Flattened bumps peaking at only 0.0448 (high bias)"]], "ok":"Exactly right! Smaller h follows individual points too closely; larger h smears peaks downward.", "no":"Small h makes narrow, spiky bumps; large h makes wide, flat bumps."}
::hint Remember which setting produced 6 peaks versus a peak height of only 0.0448.

=== step === concept
## Automatic Bandwidth: `bw.nrd0()` vs `bw.SJ()`

Base R offers two workhorse selectors so you do not have to guess `h` by eye: the default `bw.nrd0()` and the Sheather-Jones selector `bw.SJ()`. Let us compare their bandwidths, valleys, and peak locations and heights on `fills`.

```r
# Compare default bw.nrd0() against Sheather-Jones bw.SJ()
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
for (nm in c("nrd0", "SJ")) {
  h <- if (nm == "nrd0") bw.nrd0(fills) else bw.SJ(fills)
  d <- density(fills, bw = h)
  v <- min(d$y[d$x > 4 & d$x < 12])
  p1 <- d$x[d$x < 8][which.max(d$y[d$x < 8])]
  p2 <- which.max(ifelse(d$x > 8, d$y, -1))
  cat(sprintf("%s | h=%.3f | valley=%.4f | p1=%.1f | p2=%.1f (%.4f)\n",
              nm, h, v, p1, d$x[p2], d$y[p2]))
}
#> nrd0 | h=3.178 | valley=0.0238 | p1=2.2 | p2=14.4 (0.0520)
#> SJ | h=1.403 | valley=0.0008 | p1=2.1 | p2=14.0 (0.0807)
```

`bw.nrd0()` picks a wide `3.178` minutes and leaves the valley filled up to `0.0238`, nearly half as tall as its `0.0520` second peak (`p2`). It assumes data resembles one bell curve and estimates spread from `sd()` and `IQR()`, so the empty gap stretches that spread wider.

`bw.SJ()` measures how sharply the actual data curves and chooses `1.403` minutes. Its valley drops to `0.0008` around `8` minutes, cleanly revealing a **bimodal (two-peak)** distribution: refills peaking near `2.1` min (`p1`) and custom fills peaking near `14.0` min (`p2`, height `0.0807`).

=== step === quiz
## Predict the Bandwidth Comparison

Based on how both selectors handle two separated clusters, what does this R expression print?

::predict {"correct":1, "gate":true, "code":"bw.nrd0(fills) > bw.SJ(fills)", "ok":"Correct! On separated bimodal data, bw.nrd0() picks 3.178 while bw.SJ() picks 1.403, so the comparison is TRUE.", "no":"Remember which selector gets stretched wider by the empty gap between the two rushes."}
- `TRUE`
- `FALSE`
- `NA`
::hint Compare 3.178 minutes against 1.403 minutes.

=== step === concept
## Bandwidth Matters Far More Than Kernel Shape

Once you pick a bandwidth selector like `bw.nrd0()` or `bw.SJ()`, only one other knob remains on `density()`: the bump shape itself (`kernel`).

People often worry about picking `"gaussian"` (a smooth bell) versus `"epanechnikov"` (a rounded dome that drops cleanly to zero at its edges). Let us measure the largest vertical gap between those two shapes at fixed `h = 1.4`, and compare it with changing `h` from `0.4` to `4.5`.

```r
# Compare changing kernel shape vs changing bandwidth
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
d_g <- density(fills, bw = 1.4, kernel = "gaussian", from = 0, to = 24, n = 241)
d_e <- density(fills, bw = 1.4, kernel = "epanechnikov", from = 0, to = 24, n = 241)
d_lo <- density(fills, bw = 0.4, kernel = "gaussian", from = 0, to = 24, n = 241)
d_hi <- density(fills, bw = 4.5, kernel = "gaussian", from = 0, to = 24, n = 241)
round(c(kernel_gap = max(abs(d_g$y - d_e$y)), bw_gap = max(abs(d_lo$y - d_hi$y))), 4)
#> kernel_gap     bw_gap 
#>     0.0043     0.0950
```

Swapping Gaussian for Epanechnikov moves the curve by at most `0.0043`. Changing bandwidth moves it by `0.0950`, roughly `22` times larger. In real analysis, spend your attention on a defensible bandwidth (`bw.SJ()`, or visual checks across values) before worrying about the kernel name.

=== step === quiz
## Quick Check: What Drives a KDE?

Select every statement that is true based on the experiments so far.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Yes! Bandwidth drives bias-variance, kernel shape barely shifts the curve at fixed h, and bw.nrd0() can oversmooth bimodal data. KDE has no bin origin to shift.", "no":"Check each claim against our R outputs: KDE removes bin edges completely, while bandwidth dwarfs kernel shape."}
- Bandwidth `h` drives the bias-variance tradeoff in a KDE
- At a fixed bandwidth, `"gaussian"` and `"epanechnikov"` produce nearly identical curves
- Shifting a histogram bin origin still changes `density()`
- `bw.nrd0()` can oversmooth separated clusters into a shallower valley
::hint Three of these four statements are true; the false one mixes up histograms and KDEs.

=== step === concept
## The Zero-Minute Wall: Boundary Leakage

Even with a sharp bandwidth like `bw.SJ()`, smooth normal bumps have one blind spot: they ignore hard boundaries in your data. A prescription fill time can never be less than `0` minutes, yet normal bell bumps stretch smoothly forever in both directions, so points near the counter wall (`0.5`, `0.8`, `1.1` min) spill curve area into impossible negative fill times.

Let us sum thin rectangle slices below `0` (`height` times grid step `diff(d$x)[1]`) to measure how much total probability leaks past the zero wall under both bandwidth selectors.

```r
# Measure density area leaking below 0 minutes
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
for (h in c(bw.nrd0(fills), bw.SJ(fills))) {
  d <- density(fills, bw = h)
  leak <- sum(d$y[d$x < 0]) * diff(d$x)[1]
  f0 <- approx(d$x, d$y, xout = 0)$y
  cat(sprintf("bw = %.3f | area below 0 = %.4f | density at 0 = %.4f\n", h, leak, f0))
}
#> bw = 3.178 | area below 0 = 0.1287 | density at 0 = 0.0481
#> bw = 1.403 | area below 0 = 0.0558 | density at 0 = 0.0552
```

With default `bw.nrd0()`, `12.9%` of the curve claims prescriptions finished in negative minutes. Even with the sharper `bw.SJ()`, `5.6%` still leaks past `0`, and nearly half the bump from fills right next to `0` spills into negative time, pushing the height at `0` down to `0.0552`.

=== step === concept
## Mirroring Across Zero: Visual Intuition

To fold that leaked mass back across `0`, picture one near-wall point such as `0.5` min and its mirror twin at `-0.5` min. The twin's right tail on `[0, infinity)` has the exact same shape as the real bump's spilled left tail, so adding the twin folds the leaked mass right back onto the legal side of the wall.

<img src="www/lesson-diagrams/Estimating-a-Density-Without-Assuming-One/boundary-reflection.svg" alt="Dashed amber raw Gaussian KDE leaking 5.6 percent below the 0-minute wall next to a solid emerald reflected KDE starting at 0 with doubled height 0.110 at the wall" class="lesson-diagram">

Doing this for every record gives the mirrored dataset `c(-fills, fills)`. Keeping only `x >= 0` leaves zero negative fill times while folding the leaked tail mass back onto the valid side of `0` (at half height until we double it).

=== step === quiz
## Check: Why Double the Reflected Density?

After running `density()` on the mirrored dataset `c(-fills, fills)` and keeping only `x >= 0`, why do we multiply the returned `$y` density heights by `2`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right! Because mirroring creates symmetric halves below and above zero, each side holds area 0.5 until doubling restores total area to 1.00.", "no":"Remember a valid density curve must have total area equal to 1. Mirroring makes the curve symmetric around 0, so how much area lies on the non-negative side?"}
- Because `density()` ignores negative values unless heights are doubled
- Because mirroring cuts the bandwidth `bw.SJ(fills)` in half
- Because the mirrored curve splits total area `1` evenly (`0.5` below zero and `0.5` above zero), so doubling the `x >= 0` side restores area `1.00`
- Because `from = 0` drops the custom fills above `10` minutes
::hint A full symmetric density has total area 1.00, and keeping only the non-negative half throws away half of it.

=== step === concept
## Fixing the Wall in Base R

Now run the reflection recipe in base R, computing `d_ref` on a `0.05`-minute grid (`from = 0, to = 26, n = 521`) and doubling `d_ref$y`:

```r
# Fix boundary bias by reflecting fills across 0 with fixed original bw
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
h_sj <- bw.SJ(fills)
d_ref <- density(c(-fills, fills), bw = h_sj, from = 0, to = 26, n = 521)
d_ref$y <- d_ref$y * 2
round(c(bw_used = h_sj, density_at_0 = d_ref$y[1]), 4)
#>      bw_used density_at_0 
#>       1.4025       0.1104
```

Two details make this work. First, pass `bw = h_sj` from the original `fills`: without it, the mirrored data spans `-19.4` to `19.4` and `bw.SJ(c(-fills, fills))` widens to `1.861`.

Second, multiply `d_ref$y` by `2`. Mirroring doubled the sample to `48` points, so keeping only `x >= 0` holds half the area (`0.5`) until doubling restores `1.00`, lifting `0.0552` at `0` to `0.1104`.

=== step === widget
## Explore the Reflected Fill-Time Density

Here is the final reflected `bw.SJ()` estimate sampled every `2` minutes from `0` to `22`. Toggle between `bar` and `line` to see how discrete height snapshots trace the smooth twin-peak distribution.

::widget chart-plotter {"data":[{"x":0,"y":0.1104},{"x":2,"y":0.1156},{"x":4,"y":0.0673},{"x":6,"y":0.0115},{"x":8,"y":0.0008},{"x":10,"y":0.0106},{"x":12,"y":0.0526},{"x":14,"y":0.0807},{"x":16,"y":0.0581},{"x":18,"y":0.0305},{"x":20,"y":0.0148},{"x":22,"y":0.0023}],"geoms":["bar","line"],"x":"fill_min","y":"density"}

Notice the solid height at `0` minutes (`0.1104`) with zero leaked negative values, the quick-refill peak at `2` minutes (`0.1156`), the quiet valley at `8` minutes (`0.0008`), and the custom-fill peak at `14` minutes (`0.0807`).

=== step === quiz
## Quick Check: Order the Reflection Steps

Drag the four steps of boundary reflection into the order they must run.

::reorder {"gate":true, "prompt":"Put the reflection fix in the right order:", "ok":"Clean sequence! Computing bw from the original data first keeps mirroring from inflating the bandwidth, and doubling restores total area to 1.", "no":"Think about what happens to bandwidth if you mirror before calling bw.SJ(), and when you double y."}
- Compute bandwidth h from the original positive data with bw.SJ(fills)
- Mirror every value across zero with c(-fills, fills)
- Run density() using the original bw = h starting at from = 0
- Double the returned y heights so total area above zero returns to 1
::hint Bandwidth must be chosen before mirroring, and doubling comes last.

=== step === tryit
## Try It: Reflect the Pharmacy Density in Base R

Fill in the two blanks to build the boundary-reflected density `d_ref` on `fills`, reusing `h_sj`, evaluating `from = 0` to `26`, and doubling the density heights so the area above zero returns to `1`.

```r
# Reflect fills across 0 while keeping the original Sheather-Jones bandwidth
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
h_sj <- bw.SJ(fills)
d_ref <- density(____, bw = h_sj, from = 0, to = 26)
d_ref$y <- ____
round(d_ref$y[1], 4)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->>|[+\\-*/,:(\\x5B][ \\t]*(?:#[^\\n]*)?$|\\bround\\s*[(][^()\\n#;]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|\\b[A-Za-z.][A-Za-z0-9_.]*\\s*[(][^()\\n#;]*(?:;|(?:#[^\\n]*)?$)|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:round\\s*[(][^()\\n#;]*[)]\\s*[)]|(?:base::)?print\\s*[(]\\s*round\\s*[(][^()\\n#;]*[)]\\s*(?:;|(?:#[^\\n]*)?(?:$|\\n))|[^#\\n;]*\\x5B[^\\x5D\\n#;]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|\\x5D|d_ref\\s*\\x5B[^\\n#;]*[ \\t]*(?:<-|=)(?![=]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fills|h_sj|d_ref|d_ref\\$y)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:h_sj[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfills\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fills[ \\t]*(?:<-|=)(?![=])|d_ref[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bh_sj\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h_sj[ \\t]*(?:<-|=)(?![=])|d_ref[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfills\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fills[ \\t]*(?:<-|=)(?![=])|d_ref\\$y[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_ref\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_ref[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fills[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c\\s*[(]\\s*0\\.5\\s*,\\s*0\\.8\\s*,\\s*1\\.1\\s*,\\s*1\\.4\\s*,\\s*1\\.7\\s*,\\s*2\\.0\\s*,\\s*2\\.3\\s*,\\s*2\\.6\\s*,\\s*2\\.9\\s*,\\s*3\\.2\\s*,\\s*3\\.6\\s*,\\s*4\\.1\\s*,\\s*11\\.8\\s*,\\s*12\\.4\\s*,\\s*12\\.9\\s*,\\s*13\\.3\\s*,\\s*13\\.8\\s*,\\s*14\\.2\\s*,\\s*14\\.7\\s*,\\s*15\\.1\\s*,\\s*15\\.6\\s*,\\s*16\\.4\\s*,\\s*17\\.8\\s*,\\s*19\\.4\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*h_sj[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?bw\\.SJ\\s*[(]\\s*fills\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_ref[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?density\\s*[(]\\s*(?!(?:[(][^()]*[)]|[^();])*\\b(x|bw|from|to|n|kernel)\\s*=(?:[(][^()]*[)]|[^();])*\\b\\2\\s*=)(?:(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)]\\s*,\\s*(?=(?:[(][^()]*[)]|[^();])*\\bbw\\s*=\\s*h_sj\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bfrom\\s*=\\s*0(?:\\.0+)?\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bto\\s*=\\s*26(?:\\.0+)?\\s*[,)])(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27))(?:\\s*,\\s*(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27))){2,4}|(?=(?:[(][^()]*[)]|[^();])*\\bx\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)]\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bbw\\s*=\\s*h_sj\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bfrom\\s*=\\s*0(?:\\.0+)?\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bto\\s*=\\s*26(?:\\.0+)?\\s*[,)])(?:x\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)]|(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27)))(?:\\s*,\\s*(?:x\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)]|(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27)))){3,5})\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)]\\s*[)]|(?:base::)?c\\s*[(]\\s*(?:-\\s*fills\\s*,\\s*fills|fills\\s*,\\s*-\\s*fills)\\s*[)])(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*(?:\\3|fills)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*(?:\\3|fills)[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)d_ref[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?density\\s*[(]\\s*(?!(?:[(][^()]*[)]|[^();])*\\b(x|bw|from|to|n|kernel)\\s*=(?:[(][^()]*[)]|[^();])*\\b\\4\\s*=)(?:\\3\\s*,\\s*(?=(?:[(][^()]*[)]|[^();])*\\bbw\\s*=\\s*h_sj\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bfrom\\s*=\\s*0(?:\\.0+)?\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bto\\s*=\\s*26(?:\\.0+)?\\s*[,)])(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27))(?:\\s*,\\s*(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27))){2,4}|(?=(?:[(][^()]*[)]|[^();])*\\bx\\s*=\\s*\\3\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bbw\\s*=\\s*h_sj\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bfrom\\s*=\\s*0(?:\\.0+)?\\s*[,)])(?=(?:[(][^()]*[)]|[^();])*\\bto\\s*=\\s*26(?:\\.0+)?\\s*[,)])(?:x\\s*=\\s*\\3|(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27)))(?:\\s*,\\s*(?:x\\s*=\\s*\\3|(?:bw\\s*=\\s*h_sj|from\\s*=\\s*0(?:\\.0+)?|to\\s*=\\s*26(?:\\.0+)?|n\\s*=\\s*[1-9][0-9]*|kernel\\s*=\\s*(?:\"gaussian\"|\\x27gaussian\\x27)))){3,5})\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_ref\\$y[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:d_ref\\$y\\s*\\*\\s*2(?:\\.0+)?|2(?:\\.0+)?\\s*\\*\\s*d_ref\\$y|d_ref\\$y\\s*/\\s*0?\\.50*|d_ref\\$y\\s*\\+\\s*d_ref\\$y)\\s*[)]|(?:d_ref\\$y\\s*\\*\\s*2(?:\\.0+)?|2(?:\\.0+)?\\s*\\*\\s*d_ref\\$y|d_ref\\$y\\s*/\\s*0?\\.50*|d_ref\\$y\\s*\\+\\s*d_ref\\$y))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fills[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)\\s*h_sj[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)\\s*d_ref[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)\\s*d_ref\\$y[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$","gate":true,"ok":"Well done! Reflecting across 0 and doubling y keeps total area at 1 with zero negative leakage and density 0.1104 at the wall.","no":"First blank needs c(-fills, fills) (a mirror across 0). Second blank doubles d_ref$y by multiplying by 2."}
::hint Combine the negated vector -fills with fills inside c().
::hint Multiply d_ref$y by 2 so the half above zero integrates back to 1.
::solution
```r
# Reflect fills across 0 while keeping the original Sheather-Jones bandwidth
fills <- c(
  0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.3, 2.6, 2.9, 3.2, 3.6, 4.1,
  11.8, 12.4, 12.9, 13.3, 13.8, 14.2, 14.7, 15.1, 15.6, 16.4, 17.8, 19.4
)
h_sj <- bw.SJ(fills)
d_ref <- density(c(-fills, fills), bw = h_sj, from = 0, to = 26)
d_ref$y <- d_ref$y * 2
round(d_ref$y[1], 4)
#> [1] 0.1104
```

=== step === concept
## What the Pharmacy Manager Can Report

Comparing all four views side by side shows why each step mattered:

| Method | Key setting | Valley near 8 min | Area below 0 |
|---|---|---:|---:|
| Histogram (`start = 0`) | `by = 8` | Hidden (`12, 9, 3`) | 0% |
| Default `density()` | `bw.nrd0` = `3.178` | Shallow (`0.0238`) | 12.9% |
| `density()` with `bw.SJ()` | `bw.SJ` = `1.403` | Clear (`0.0008`) | 5.6% |
| Reflected `bw.SJ()` | `c(-fills, fills)`, `y` doubled | Clear (`0.0008`) | 0% |

With reflected Sheather-Jones KDE, the staffing story is unmistakable: one rush of quick refills peaks near `2` minutes, a second rush of custom fills peaks near `14` minutes, and a genuinely quiet lull sits around `8` minutes.

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team, [density: Kernel Density Estimation (stats manual)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/density.html)
- R Core Team, [bandwidth: Bandwidth Selectors for Kernel Density Estimation (stats manual)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/bandwidth.html)
- Sheather, S. J., and Jones, M. C. (1991), [A Reliable Data-Based Bandwidth Selection Method for Kernel Density Estimation](https://doi.org/10.1111/j.2517-6161.1991.tb01857.x), *Journal of the Royal Statistical Society: Series B*, 53(3), 683-690
- Silverman, B. W. (1986), *Density Estimation for Statistics and Data Analysis*, Chapman and Hall (classic treatment of kernel smoothing and reflection at boundaries)

=== step === complete
## You Can Estimate a Density Without Bins

You diagnosed how histogram bin origin and width erase real peaks, built a Gaussian KDE by hand with `dnorm()`, and matched base R's `density()`. You also saw why bandwidth drives bias-variance far more than kernel shape, compared `bw.nrd0()` against `bw.SJ()`, and eliminated negative-time leakage at `0` using reflection.
