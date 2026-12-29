---
title: "ANOVA and Multiple Comparisons Lesson 7: False Discovery Rate (Benjamini-Hochberg)"
description: "Learn when False Discovery Rate beats Bonferroni in large screening studies, run Benjamini-Hochberg by hand and with p.adjust() in base R, and weigh power against false leads."
catalog_blurb: "Keep discovery power high while bounding false leads with Benjamini-Hochberg."
post_type: "LESSON"
curriculum_id: "4.50.7"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "7"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: "Controlling-the-Family-Wise-Error-Rate.html"
course_next: "Marginal-Means-You-Can-Actually-Report.html"
target_minutes: "13"
---

=== step === cover
## False Discovery Rate (Benjamini-Hochberg)

<img src="www/lesson-scenes/When-False-Discovery-Rate-Beats-Bonferroni.webp" alt="A tilted wooden seed sieve with a fine wire mesh trapping a cluster of amber wheat kernels and two pale empty husks while only two single kernels slip down into an almost empty emerald green tray" class="lesson-scene-img">

A seed-breeding station tests 1,000 experimental wheat lines against its standard variety under drought stress. Next year's multi-site field trials only have room for promising candidates.

Using the strict Bonferroni rule protects against even a single false alarm across all 1,000 tests. Yet that rule sets the bar so high that almost every genuinely drought-tolerant line gets passed over and discarded.

Going back to a plain 0.05 cutoff catches far more winners, but floods next year's plots with dozens of ordinary duds that only looked lucky in one dry season.

How do you advance most of the real winners while keeping the share of false leads small enough to live with?

=== step === concept
## Why Bonferroni Breaks at Large Scale

The **family-wise error rate (FWER)** is the probability of making at least one false alarm across all \(m\) tests in your study. Bonferroni keeps FWER at or below 0.05 by demanding each individual test clear \(0.05 / m\).

That works well for 5 tests. Look at what happens as \(m\) climbs to 1,000 wheat lines:

| Tests (\(m\)) | Uncorrected FWER at 0.05 | Bonferroni cutoff (\(0.05 / m\)) |
|---|---|---|
| 1 | 5.00% | 0.050000 |
| 5 | 22.62% | 0.010000 |
| 20 | 64.15% | 0.002500 |
| 100 | 99.41% | 0.000500 |
| 1,000 | 100.00% (exact: 1 - 0.95^1000, or 1 - 5.3e-23) | 0.000050 |

At 1,000 tests, running each test at 0.05 almost guarantees false alarms. Yet forcing every wheat line below 0.00005 discards most real winners too, because genuine effects rarely look that extreme in a single dry season.

=== step === widget
## Watch the Strict Cutoff Shrink as Tests Grow

Drag `k` (the widget's label for `m`, the number of tests) from 1 up to 100 under **No correction**, then switch to **Bonferroni** and **Holm**. Notice this simulation assumes every single test is a dud (nothing is real), so you can watch how tiny the shaded red cutoff becomes to hold false alarms at 5%.

::widget multiplicity-sim {"kMax":100,"kStart":20,"alpha":0.05,"nStudies":2000,"corrections":["none","bonferroni","holm"],"seed":42}

Notice that when nothing is real, Holm and Bonferroni behave identically because both block every rejection unless the smallest p-value clears \(0.05 / k\). Once real effects enter the trial at large \(k\) (many tests \(m\)), that tiny cutoff costs most of your discovery power (the share of real winners caught).

=== step === quiz
## Check: What Does FWER Cost You?

At \(m = 1{,}000\) tests with \(\alpha = 0.05\), Bonferroni flags a wheat line only if its p-value falls below `0.00005`. What is the main cost when 100 of those lines genuinely resist drought?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Requiring p at or below 0.00005 collapses statistical power, so most genuinely drought-tolerant lines are wrongly discarded.", "no":"Look at how strict 0.00005 is: it almost eliminates false alarms, not creates more. The heavy price is missing real drought-tolerant lines."}
- It lets too many false leads into next year's field trial.
- It throws away most genuinely drought-tolerant lines because the cutoff is too extreme.
- It makes the p-values from each wheat line depend on one another.
::hint Ask whether a strict cutoff risks false alarms or missed real effects.

=== step === concept
## A Smarter Question: Score Your Shortlist

Instead of asking whether even one dud slipped in, ask how clean your shortlist is. Suppose the breeding station advances 79 wheat lines from a 1,000-line trial where 100 lines are truly drought-tolerant and 900 are duds. Here is how one realistic shortlist breaks down:

| Truth | Flagged for next season | Not flagged | Row total |
|---|---|---|---|
| **Truly drought-tolerant** | \(S = 76\) (real hits) | 24 (missed winners) | 100 |
| **Ordinary dud** | \(V = 3\) (false leads) | 897 (correctly skipped) | 900 |
| **Column total** | \(R = 79\) (shortlist) | 921 | 1,000 |

In this single trial, 3 out of 79 shortlisted lines are duds: a **false discovery proportion (FDP)** of \(V / R = 3 / 79 = 3.8\%\). Wasting 3 plots to recover 76 real drought-tolerant lines is an easy trade to accept.

The **False Discovery Rate (FDR)** formalizes that shortlist quality:

\[\text{FDR} = E\!\left[\frac{V}{\max(R,\, 1)}\right]\]

In plain terms, `E[...]` stands for expected value (the long-run average across repeated trials), so FDR is the expected proportion of false leads among the lines you flag. Writing \(\max(R, 1)\) in the denominator prevents dividing by zero when nothing is flagged, keeping that trial's ratio at 0.

=== step === concept
## What FDR Does and Does Not Promise

To distinguish an FDR target from a single-test or FWER cutoff (\(\alpha\)), statisticians usually label the target FDR with \(q\) (for example, \(q = 0.05\) or \(q = 0.10\)).

Compare the two guarantees side by side on a 1,000-line screen:

- **FWER at 0.05 asks:** across all 1,000 tests, what is the chance that *even one* dud sneaks into the shortlist?
- **FDR at \(q = 0.05\) asks:** across repeated screens, what is the *average* fraction of duds inside the shortlist?

Notice two things `q = 0.05` does **not** promise. It does not guarantee zero duds in your shortlist, and it does not cap every single dataset at 5% false leads. One unlucky season might hit 9% or 10% duds while another hits 2%, averaging at or below 5% over the long run.

=== step === quiz
## Check: Reading a Target FDR

::fill-blank {"gate":true, "prompt":"False Discovery Rate controls the expected share of ___ among the lines you ___. Putting max(R, 1) in the denominator avoids dividing by ___ when no lines are flagged.", "blanks":["false leads","flag","zero"], "bank":["false leads","flag","zero","all lines","real hits","one"], "ok":"Spot on! FDR tracks the expected proportion of false leads inside your flagged shortlist, and max(R, 1) safely returns 0 when R is 0.", "no":"Think about the numerator (V, the duds you wrongly picked), the denominator (R, the lines you shortlisted), and what happens if R equals 0."}
::hint Check the 2x2 table: V counts duds inside the flagged column R.
::hint When R is 0, dividing V by 0 would be undefined.

=== step === concept
## Eight Wheat Lines: Why One Flat Bar Fails

Now, how do you pick which wheat lines make the shortlist to hit target \(q\)? The **Benjamini-Hochberg (BH)** procedure compares each sorted p-value \(p_{(i)}\) (the \(i\)-th smallest p-value) against a cutoff that rises with its rank.

Before running 1,000 lines, shrink the problem to 8 wheat lines (`W1` through `W8`) with target \(q = 0.10\). Here they are, sorted from smallest p-value to largest:

| Rank (\(i\)) | Line | p-value \(p_{(i)}\) | Bonferroni cutoff (\(0.10 / 8\)) | Rising BH cutoff (\((i / 8) \times 0.10\)) |
|---|---|---|---|---|
| 1 | W3 | 0.004 | 0.0125 | 0.0125 |
| 2 | W2 | 0.031 | 0.0125 | 0.0250 |
| 3 | W5 | 0.042 | 0.0125 | 0.0375 |
| 4 | W7 | 0.048 | 0.0125 | 0.0500 |
| 5 | W4 | 0.068 | 0.0125 | 0.0625 |
| 6 | W8 | 0.180 | 0.0125 | 0.0750 |
| 7 | W1 | 0.240 | 0.0125 | 0.0875 |
| 8 | W6 | 0.390 | 0.0125 | 0.1000 |

Bonferroni applies the same flat bar (`0.0125`) to every line, so it flags only `W3`.

Look at why a rising bar makes sense for FDR. Across 8 tests, a cutoff \(c\) allows up to \(8 \times c\) expected duds under the null. So to hit \(q = 0.10\), budgeting `0.1` expected duds for 1 line gives `0.1 / 8 = 0.0125`, and budgeting `0.4` expected duds for 4 lines gives `0.4 / 8 = 0.0500`. That lets the 4th-smallest line face a gentler bar (`0.0500`) than the 1st (`0.0125`).

=== step === concept
## The Benjamini-Hochberg Step-Up Rule

The **Benjamini-Hochberg (BH)** procedure is a **step-up** rule: instead of stopping at the first miss from rank 1 like Holm's step-down rule, you scan from the largest rank \(m\) backward toward rank 1 until the first pass. It turns that rising budget into four steps:

1. Sort all \(m\) p-values from smallest to largest: \(p_{(1)} \le p_{(2)} \le \dots \le p_{(m)}\).
2. Compute each rank's rising cutoff: \((i / m) \times q\).
3. Find the **largest** rank \(k^{\ast}\) where \(p_{(i)} \le (i / m) \times q\).
4. Flag every line from rank 1 through \(k^{\ast}\). (If no line clears its cutoff, flag none.)

<img src="www/lesson-diagrams/When-False-Discovery-Rate-Beats-Bonferroni/bh-step-up-8-lines.svg" alt="Scatter plot of eight sorted wheat-line p-values against the flat Bonferroni line at 0.0125 and the rising Benjamini-Hochberg line at q = 0.10, highlighting W7 at rank 4 as the largest point below the BH line and W2 and W5 as rescued points above their own cutoffs" class="lesson-diagram">

Look closely at ranks 2, 3, and 4. Both `W2` (`0.031`) and `W5` (`0.042`) sit slightly *above* their own cutoffs (`0.0250` and `0.0375`), so stopping at the first miss would throw them away. Because **rank 4 dips back below the line** (`W7`: `0.048 <= 0.0500`), BH sets \(k^{\ast} = 4\) and flags all four lines: `W3`, `W2`, `W5`, and `W7`. Rescuing `W2` and `W5` makes sense because both carry stronger evidence below the 4-line cutoff (`0.0500`) than `W7` (`0.048`).

=== step === reorder
## Check: Order the BH Step-Up Steps

::reorder {"gate":true, "prompt":"Put the four steps of the Benjamini-Hochberg step-up procedure in the order you run them.", "ok":"Exact! Sort first, compute each rising cutoff, locate the largest rank at or below its cutoff, then flag ranks 1 through that rank.", "no":"Think about what depends on rank i: you need sorted p-values before you can compare rank i against (i / m) times q, and you find the largest passing rank before deciding the shortlist."}
- Sort all m p-values from smallest to largest.
- Calculate the rising cutoff (i / m) times q for each rank i.
- Find the largest rank k* whose p-value is at or below its rising cutoff.
- Flag every test from rank 1 through rank k*.
::hint You cannot know which test is rank i until the p-values are sorted.
::hint Remember BH is a step-up rule: find the largest passing rank, then keep everything from 1 through k*.

=== step === quiz
## Check: Rescued Lines Above the Line

In the 8-line table (`q = 0.10`), `W3` (rank 1, `p = 0.004`) sits below its cutoff (`0.0125`), `W2` (rank 2, `p = 0.031`) sits above its cutoff (`0.0250`), `W5` (rank 3, `p = 0.042`) sits above its cutoff (`0.0375`), `W7` (rank 4, `p = 0.048`) sits below its cutoff (`0.0500`), and `W4` (rank 5, `p = 0.068`) sits above its cutoff (`0.0625`). Ranks 6 through 8 are also above their cutoffs. Which lines does Benjamini-Hochberg flag?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Yes! BH finds the largest rank at or below the line (rank 4, W7) and flags every line from rank 1 through 4, rescuing W2 and W5.", "no":"Remember BH does not stop at the first failure and does not skip gaps. Find the largest rank passing its cutoff, then keep ranks 1 through that rank."}
- Only W3, because W2 misses its cutoff.
- Only W3 and W7, skipping W2 and W5.
- W3, W2, W5, and W7 (all ranks 1 through 4).
- W3, W2, W5, W7, and W4 (ranks 1 through 5).
::hint Look up rank 4 (W7) in the table: it is the largest rank below the rising line.

=== step === concept
## Run the Step-Up Rule in Base R

Four small base-R helpers let you write BH step-up cleanly from scratch: `order()` returns the positions that sort a vector, `seq_len(m)` builds `1, 2, ..., m`, `which()` returns the positions holding `TRUE`, and `max()` picks the largest one.

```r
# Run the Benjamini-Hochberg step-up rule on eight wheat lines (q = 0.10)
p8 <- c(W1 = 0.240, W2 = 0.031, W3 = 0.004, W4 = 0.068,
        W5 = 0.042, W6 = 0.390, W7 = 0.048, W8 = 0.180)
q <- 0.10
m <- length(p8)
ord <- order(p8)
p_s <- p8[ord]
i <- seq_len(m)
bh_cut <- (i / m) * q
below <- p_s <= bh_cut
data.frame(rank = i, line = names(p_s), p = p_s, bh_cut = bh_cut, below = below)
#>    rank line     p bh_cut below
#> W3    1   W3 0.004 0.0125  TRUE
#> W2    2   W2 0.031 0.0250 FALSE
#> W5    3   W5 0.042 0.0375 FALSE
#> W7    4   W7 0.048 0.0500  TRUE
#> W4    5   W4 0.068 0.0625 FALSE
#> W8    6   W8 0.180 0.0750 FALSE
#> W1    7   W1 0.240 0.0875 FALSE
#> W6    8   W6 0.390 0.1000 FALSE
k_star <- max(which(below))
names(p_s)[seq_len(k_star)]
#> [1] "W3" "W2" "W5" "W7"
```

Read the `below` column from bottom to top: the first `TRUE` you hit is rank 4 (`W7`, where `0.048` beats `0.0500`). So `k_star` becomes `4`, and `names(p_s)[seq_len(k_star)]` pulls out all four shortlisted lines: `"W3"`, `"W2"`, `"W5"`, and `"W7"`. (On real data where `below` could be all `FALSE`, guard with `if (any(below))` before calling `max(which(below))`.)

=== step === predict
## Check: Why sum() Is a Trap Here

What do these two R expressions print when run on the `below` vector from the 8-line example?

::predict {"correct":2, "gate":true, "code":"below <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE, FALSE, FALSE)\nc(sum(below), max(which(below)))", "ok":"Exactly! sum() only counts how many TRUE values exist (2), whereas max(which()) finds the position of the last TRUE (4), which is the step-up cutoff.", "no":"Count the TRUE entries for sum(below), then find the 1-based position of the rightmost TRUE for max(which(below))."}
- 2 and 2
- 2 and 4
- 4 and 4
- 1 and 4
::hint In R, TRUE behaves like 1 and FALSE behaves like 0 inside sum().
::hint which(below) returns c(1, 4).

=== step === concept
## Flipping the Cutoff Into Adjusted p-Values

Comparing against \((i / m) \times q\) works for one fixed \(q\). If you rearrange that inequality by moving \(i / m\) to the left, you get an equivalent rule that works for **any** \(q\):

\[p_{(i)} \le \frac{i}{m}\, q \iff \frac{m}{i}\, p_{(i)} \le q\]

Try \((m / i) \times p_{(i)}\) on the first four sorted wheat lines (`m = 8`):

| Rank (\(i\)) | Line | \(p_{(i)}\) | Raw \((m / i) \times p_{(i)}\) |
|---|---|---|---|
| 1 | W3 | 0.004 | 0.032 |
| 2 | W2 | 0.031 | **0.124** |
| 3 | W5 | 0.042 | **0.112** |
| 4 | W7 | 0.048 | 0.096 |

Notice the raw ratios **dip downward** at rank 4 (`0.124`, `0.112`, `0.096`). Ranks 5 through 8 all exceed `0.10` (`0.1088`, `0.2400`, `0.2743`, and `0.3900`), so none of them pulls rank 4 down.

=== step === concept
## Enforcing Monotonicity With rev() and cummin()

To match the step-up rule automatically for any `q`, save those ratios as `raw_adj <- (m / i) * p_sorted` and walk **backward** from the largest rank, carrying down any smaller value already seen.

In base R, `rev()` reverses a vector and `cummin()` takes the running minimum from left to right. Trace `c(0.032, 0.124, 0.112, 0.096)` step by step:

| Step | Expression | Values |
|---|---|---|
| Start | `raw_adj` | `0.032, 0.124, 0.112, 0.096` |
| 1 | `rev(raw_adj)` | `0.096, 0.112, 0.124, 0.032` |
| 2 | `cummin(rev(raw_adj))` | `0.096, 0.096, 0.096, 0.032` |
| 3 | `rev(cummin(rev(raw_adj)))` | `0.032, 0.096, 0.096, 0.096` |

Because `(m / i) * p` can exceed 1 (for example, `1.20` for a large p-value at a small rank), finish with element-wise `pmin(1, ...)`. That compares each entry individually to `1` (unlike `min()`), capping `1.20` at `1.00` while leaving `0.032` and `0.096` untouched.

=== step === concept
## Verify Your Hand Formula Against p.adjust()

Now put the adjusted values back into the original `W1..W8` order using `bh_hand[ord] <- ...` (since `ord[1]` is `3`, the first adjusted value lands in slot 3, `W3`; `numeric(m)` creates a blank vector of 8 zeros) and compare directly against base R's `p.adjust(p8, method = "BH")`. In R, `method = "fdr"` is an exact alias for `"BH"`.

```r
# Verify the hand-coded BH adjusted p-values against p.adjust()
p8 <- c(W1 = 0.240, W2 = 0.031, W3 = 0.004, W4 = 0.068,
        W5 = 0.042, W6 = 0.390, W7 = 0.048, W8 = 0.180)
ord <- order(p8)
m <- length(p8)
raw_adj <- p8[ord] * m / seq_len(m)
bh_hand <- numeric(m); names(bh_hand) <- names(p8)
bh_hand[ord] <- pmin(1, rev(cummin(rev(raw_adj))))
data.frame(line = names(p8), p = p8,
           bon = round(p.adjust(p8, "bonferroni"), 4), holm = round(p.adjust(p8, "holm"), 4),
           bh_hand = round(bh_hand, 4), bh_r = round(p.adjust(p8, "BH"), 4))
#>    line     p   bon  holm bh_hand   bh_r
#> W1   W1 0.240 1.000 0.540  0.2743 0.2743
#> W2   W2 0.031 0.248 0.217  0.0960 0.0960
#> W3   W3 0.004 0.032 0.032  0.0320 0.0320
#> W4   W4 0.068 0.544 0.272  0.1088 0.1088
#> W5   W5 0.042 0.336 0.252  0.0960 0.0960
#> W6   W6 0.390 1.000 0.540  0.3900 0.3900
#> W7   W7 0.048 0.384 0.252  0.0960 0.0960
#> W8   W8 0.180 1.000 0.540  0.2400 0.2400
all.equal(unname(bh_hand), unname(p.adjust(p8, method = "BH")))
#> [1] TRUE
```

Look across each row: `bh_hand` matches `bh_r` to every digit, and `all.equal()` confirms `TRUE` (using `unname()` so comparing plain numeric values never stumbles on vector names). Compare `W2`, `W5`, and `W7`: Bonferroni puts them between `0.248` and `0.384`, Holm puts them between `0.217` and `0.252`, and BH pulls `W2` and `W5` down to match `W7` at `0.0960`, clearing `q = 0.10` together.

=== step === tryit
## Try It: Compute BH Adjusted p-Values

Finish the two blanks below for a new 6-line wheat subset (`p6`). Pass `raw_adj` into the reverse running minimum to build `bh_sorted`, then verify your result with `p.adjust()` using the Benjamini-Hochberg method name (`"BH"` or its alias `"fdr"`).

```r
# Compute Benjamini-Hochberg adjusted p-values by hand for six wheat lines
p6 <- c(L1 = 0.015, L2 = 0.080, L3 = 0.003, L4 = 0.042, L5 = 0.300, L6 = 0.038)
p_s <- sort(p6)
m <- length(p_s)
ranks <- seq_len(m)
raw_adj <- p_s * m / ranks
bh_sorted <- pmin(1, rev(cummin(rev(____))))
bh_check <- p.adjust(p_s, method = ____)
print(round(bh_sorted, 3))
all.equal(unname(bh_sorted), unname(bh_check))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p6|p_s|m|ranks|raw_adj|bh_sorted|bh_check)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:raw_adj[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_s\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_s[ \\t]*(?:<-|=)(?![=])|bh_sorted[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\braw_adj\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*raw_adj[ \\t]*(?:<-|=)(?![=])|bh_check[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_s\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_s[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p6[ \\t]*(?:<-|=)[ \\t]*(?:c[(][^\\n;]+[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_s[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sort[(][ \\t]*p6[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?length[(][ \\t]*p_s[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ranks[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?seq_len[(][ \\t]*m[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*raw_adj[ \\t]*(?:<-|=)[ \\t]*(?:p_s[ \\t]*\\*[ \\t]*m[ \\t]*/[ \\t]*ranks)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bh_sorted[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?pmin[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*(?:base::)?rev[ \\t]*[(][ \\t]*(?:base::)?cummin[ \\t]*[(][ \\t]*(?:base::)?rev[ \\t]*[(][ \\t]*(?:raw_adj|(?:p_s[ \\t]*\\*[ \\t]*m[ \\t]*/[ \\t]*ranks|m[ \\t]*/[ \\t]*ranks[ \\t]*\\*[ \\t]*p_s|p_s[ \\t]*\\*[ \\t]*[(][ \\t]*m[ \\t]*/[ \\t]*ranks[ \\t]*[)]|[(][ \\t]*m[ \\t]*/[ \\t]*ranks[ \\t]*[)][ \\t]*\\*[ \\t]*p_s))[ \\t]*[)][ \\t]*[)][ \\t]*[)][ \\t]*[)])\\s*[)]|(?:(?:base::)?pmin[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*(?:base::)?rev[ \\t]*[(][ \\t]*(?:base::)?cummin[ \\t]*[(][ \\t]*(?:base::)?rev[ \\t]*[(][ \\t]*(?:raw_adj|(?:p_s[ \\t]*\\*[ \\t]*m[ \\t]*/[ \\t]*ranks|m[ \\t]*/[ \\t]*ranks[ \\t]*\\*[ \\t]*p_s|p_s[ \\t]*\\*[ \\t]*[(][ \\t]*m[ \\t]*/[ \\t]*ranks[ \\t]*[)]|[(][ \\t]*m[ \\t]*/[ \\t]*ranks[ \\t]*[)][ \\t]*\\*[ \\t]*p_s))[ \\t]*[)][ \\t]*[)][ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bh_check[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?p_s[ \\t]*,[ \\t]*(?:method[ \\t]*=[ \\t]*)?(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')|method[ \\t]*=[ \\t]*(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*p_s)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?p_s[ \\t]*,[ \\t]*(?:method[ \\t]*=[ \\t]*)?(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')|method[ \\t]*=[ \\t]*(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*p_s)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Your hand-computed values (0.018, 0.045, 0.063, 0.063, 0.096, 0.300) match p.adjust(p_s, method = \"BH\") identically, and notice L6's raw ratio (0.076, from p = 0.038) got pulled down to match L4's (0.063).", "no":"Double-check both blanks: pass raw_adj (already multiplied by m / ranks) into rev(), and quote \"BH\" (or \"fdr\", uppercase BH) as the method argument."}
::hint The first blank holds the vector of raw ratios computed on the line right above it.
::hint Remember R's method name for Benjamini-Hochberg is uppercase "BH" (or lowercase "fdr").
::solution
```r
# Compute Benjamini-Hochberg adjusted p-values by hand for six wheat lines
p6 <- c(L1 = 0.015, L2 = 0.080, L3 = 0.003, L4 = 0.042, L5 = 0.300, L6 = 0.038)
p_s <- sort(p6)
m <- length(p_s)
ranks <- seq_len(m)
raw_adj <- p_s * m / ranks
bh_sorted <- pmin(1, rev(cummin(rev(raw_adj))))
bh_check <- p.adjust(p_s, method = "BH")
print(round(bh_sorted, 3))
#> [1] 0.018 0.045 0.063 0.063 0.096 0.300
all.equal(unname(bh_sorted), unname(bh_check))
#> [1] TRUE
```

=== step === concept
## Back to 1,000 Wheat Lines: Run the Full Screen

Now return to the station's full 1,000-line dry-field trial: 100 lines truly beat the control (simulated with a mean yield z-score of `3.2`) and 900 lines are duds (mean `0`).

Three base-R helpers simulate the trial: `ifelse()` picks `3.2` for real lines and `0` for duds, `rnorm()` draws one bell-curve z-score per line, and `pnorm(..., lower.tail = FALSE)` converts each z-score into a one-sided upper-tail p-value (we only flag lines yielding higher than control). Inside `count_hits()`, R treats `TRUE` as `1` and `FALSE` as `0`, so `sum(flag & is_real)` counts flagged real lines and `sum(flag & !is_real)` counts flagged duds.

```r
# Simulate a 1,000-line drought screen and compare four decision rules at 0.05
set.seed(123)
is_real <- c(rep(TRUE, 100), rep(FALSE, 900))
z_vals <- rnorm(1000, mean = ifelse(is_real, 3.2, 0), sd = 1)
p_vals <- pnorm(z_vals, lower.tail = FALSE)
count_hits <- function(flag) {
  r <- sum(flag)
  s <- sum(flag & is_real)
  v <- sum(flag & !is_real)
  c(Flagged = r, Real_S = s, False_V = v, FDP_pct = round(100 * v / max(r, 1), 1))
}
rbind(Unadjusted = count_hits(p_vals <= 0.05),
      Bonferroni = count_hits(p.adjust(p_vals, "bonferroni") <= 0.05),
      Holm = count_hits(p.adjust(p_vals, "holm") <= 0.05),
      BH = count_hits(p.adjust(p_vals, "BH") <= 0.05))
#>            Flagged Real_S False_V FDP_pct
#> Unadjusted     148     97      51    34.5
#> Bonferroni      25     25       0     0.0
#> Holm            26     26       0     0.0
#> BH              79     76       3     3.8
```

Read each column: `Flagged` is total lines sent to next year's trial (`R`), `Real_S` counts genuine drought-tolerant winners caught (`S`), `False_V` counts ordinary duds (`V`), and `FDP_pct` is the false-discovery percentage (`100 * V / max(R, 1)`).

At 0.05, unadjusted testing catches 97 winners but buries them alongside 51 duds (34.5% wasted plots). Bonferroni and Holm keep duds at 0, yet throw away 75 and 74 of the 100 real winners. BH catches 76 winners (more than triple Bonferroni) with just 3 duds (3.8% false), matching the `(79, 76, 3)` shortlist table from Slide 5.

=== step === concept
## Seeing the Power vs. False-Lead Trade-Off

<img src="www/lesson-diagrams/When-False-Discovery-Rate-Beats-Bonferroni/wheat-screen-1000-bars.svg" alt="Horizontal stacked bar chart comparing real drought-tolerant wheat lines caught and false leads flagged on a 1,000-line trial (seed 123): Unadjusted 97 real and 51 false, BH 76 real and 3 false, Holm 26 real and 0 false, Bonferroni 25 real and 0 false" class="lesson-diagram">

Look at what each step buys and costs. Moving from **Unadjusted** to **BH** strips out 48 of the 51 duds while keeping 76 of the 97 winners. Moving all the way to **Bonferroni** or **Holm** clears those last 3 duds, but wipes out 50 to 51 real winners to do it.

=== step === quiz
## Check: Estimate the Real Winners in a Shortlist

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":30, "answer":54, "tol":2, "label":"On another field trial, BH at q = 0.10 flags 60 wheat lines. If the shortlist hits 10% false leads, roughly how many real winners are inside?", "unit":" lines", "ok":"Right! Ten percent of 60 is 6 false leads, leaving roughly 54 real drought-tolerant winners.", "no":"Compute 10% of 60 to find the expected number of duds, then subtract from 60."}
::hint Start by finding how many of the 60 lines are expected to be duds at 10%.
::hint Real winners = total flagged minus expected false leads.

=== step === concept
## One Season Is Noisy: Check 200 Simulated Screens

In our single season (`seed = 123`), BH landed at 3.8% false leads. Does BH guarantee 5% or less on *every* single season? Let us repeat that 1,000-line trial 200 times using `numeric(200)` and `logical(200)` to hold results from a `for` loop.

```r
# Repeat the 1,000-line screen 200 times to inspect average FDR and power
set.seed(314)
is_real <- c(rep(TRUE, 100), rep(FALSE, 900))
fdp_raw <- numeric(200)
fdp_bh <- numeric(200)
pow_bh <- numeric(200)
pow_bon <- numeric(200)
any_false_bh <- logical(200)
for (s in seq_len(200)) {
  p <- pnorm(rnorm(1000, mean = ifelse(is_real, 3.2, 0)), lower.tail = FALSE)
  r_raw <- p <= 0.05
  r_bh <- p.adjust(p, "BH") <= 0.05
  r_bon <- p.adjust(p, "bonferroni") <= 0.05
  fdp_raw[s] <- sum(r_raw & !is_real) / max(sum(r_raw), 1)
  fdp_bh[s] <- sum(r_bh & !is_real) / max(sum(r_bh), 1)
  pow_bh[s] <- sum(r_bh & is_real) / 100
  pow_bon[s] <- sum(r_bon & is_real) / 100
  any_false_bh[s] <- sum(r_bh & !is_real) > 0
}
round(c(mean_fdr_raw = mean(fdp_raw), mean_fdr_bh = mean(fdp_bh),
        max_fdp_bh = max(fdp_bh), pct_any_false_bh = 100 * mean(any_false_bh),
        mean_power_bh = mean(pow_bh), mean_power_bon = mean(pow_bon)), 3)
#>     mean_fdr_raw      mean_fdr_bh       max_fdp_bh pct_any_false_bh 
#>            0.318            0.042            0.108           94.500 
#>    mean_power_bh   mean_power_bon 
#>            0.697            0.245
```

Every output number tells part of the story:

- `mean_fdr_raw = 0.318`: without correction, nearly 1 in 3 shortlisted lines is a dud on average.
- `mean_fdr_bh = 0.042`: BH averages 4.2% false leads, safely below `q = 0.05`.
- `max_fdp_bh = 0.108` and `pct_any_false_bh = 94.500`: `100 * mean(any_false_bh)` averages `TRUE`/`FALSE` as `1`/`0` to turn them into a percentage, showing that 94.5% of seasons let in at least one dud, and the unluckiest season hit a 10.8% single-trial false discovery proportion (`FDP`).
- `mean_power_bh = 0.697` vs `mean_power_bon = 0.245`: dividing each trial's real hits by `100` (the 100 real lines) computes power, so BH finds nearly 70% of real winners on average, compared to under 25% for Bonferroni.

=== step === quiz
## Check: What Does FDR Guarantee?

Select every statement that accurately describes running Benjamini-Hochberg at \(q = 0.05\) on a 1,000-test screen.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! BH controls the expected proportion of false leads across repeated screens and delivers far higher power than Bonferroni at large m.", "no":"Look back at the 200-season output: 94.5% of seasons had at least one dud, and one season hit 10.8%. Pick only the long-run average and power statements."}
- It controls the expected proportion of false discoveries among the flagged tests at or below 0.05.
- It guarantees that no single dataset can ever have more than 5% false leads.
- It typically recovers far more real effects than Bonferroni or Holm when m is large.
- It keeps the chance of making even one false alarm across all 1,000 tests below 5%.
::hint Compare the wording of option 1 ("expected proportion") with option 2 ("no single dataset").
::hint Option 4 is the definition of FWER, not FDR.

=== step === tryit
## Try It: Compare BH and Bonferroni on a New Trial

The code below simulates a fresh 500-line wheat screen (`50` real lines, `450` duds) and counts Bonferroni rejections at `0.10`. Fill in the two blanks to adjust `p_vals` using Benjamini-Hochberg and count how many lines clear `0.10`.

```r
# Compare BH against Bonferroni on a 500-line wheat trial at target 0.10
set.seed(88)
is_real <- c(rep(TRUE, 50), rep(FALSE, 450))
z_vals <- rnorm(500, mean = ifelse(is_real, 3.0, 0), sd = 1)
p_vals <- pnorm(z_vals, lower.tail = FALSE)
bon_hits <- sum(p.adjust(p_vals, method = "bonferroni") <= 0.10)
bh_adj <- p.adjust(p_vals, method = ____)
bh_hits <- sum(bh_adj <= ____)
c(bon_hits = bon_hits, bh_hits = bh_hits)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(is_real|z_vals|p_vals|bon_hits|bh_adj|bh_hits)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:bh_hits[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bbh_adj\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bh_adj[ \\t]*(?:<-|=)(?![=])|bh_adj[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_vals\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_vals[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*set\\.seed[(][ \\t]*88[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bon_hits[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[(][ \\t]*(?:stats::)?p\\.adjust[(][ \\t]*p_vals[ \\t]*,[ \\t]*method[ \\t]*=[ \\t]*\"bonferroni\"[ \\t]*[)][ \\t]*<=[ \\t]*0\\.10[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bh_adj[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?p_vals[ \\t]*,[ \\t]*(?:method[ \\t]*=[ \\t]*)?(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')|method[ \\t]*=[ \\t]*(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*p_vals)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?p\\.adjust[ \\t]*[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?p_vals[ \\t]*,[ \\t]*(?:method[ \\t]*=[ \\t]*)?(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')|method[ \\t]*=[ \\t]*(?:\"(?:BH|fdr)\"|'(?:BH|fdr)')[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*p_vals)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bh_hits[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:bh_adj\\s*<=\\s*(?:0?\\.10*(?!\\d))|(?:0?\\.10*(?!\\d))\\s*>=\\s*bh_adj)[ \\t]*[)])\\s*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:bh_adj\\s*<=\\s*(?:0?\\.10*(?!\\d))|(?:0?\\.10*(?!\\d))\\s*>=\\s*bh_adj)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! BH flags 38 lines against Bonferroni's 15 (specifically 32 real winners and 6 duds, a 15.8% single-trial share: another reminder that q = 0.10 bounds the long-run average, not every single draw).", "no":"Use method = \"BH\" (or \"fdr\") inside p.adjust(), and compare bh_adj at or below 0.10."}
::hint Match the quoted method style used in the Bonferroni line above it.
::hint The target q written in the opening comment is 0.10.
::solution
```r
# Compare BH against Bonferroni on a 500-line wheat trial at target 0.10
set.seed(88)
is_real <- c(rep(TRUE, 50), rep(FALSE, 450))
z_vals <- rnorm(500, mean = ifelse(is_real, 3.0, 0), sd = 1)
p_vals <- pnorm(z_vals, lower.tail = FALSE)
bon_hits <- sum(p.adjust(p_vals, method = "bonferroni") <= 0.10)
bh_adj <- p.adjust(p_vals, method = "BH")
bh_hits <- sum(bh_adj <= 0.10)
c(bon_hits = bon_hits, bh_hits = bh_hits)
#> bon_hits  bh_hits 
#>       15       38
```

=== step === concept
## Choosing Between FWER and FDR

Neither rule is universally better. Choose the error rate that matches the cost of a mistake in your decision:

| Decision type | Typical number of tests | Cost of one false alarm | Recommended rule |
|---|---|---|---|
| **Confirmatory claim** (drug label approval, safety sign-off, headline findings) | Small (a handful of planned tests) | High: one false claim triggers harm or retraction | **FWER** (Holm, or Bonferroni) |
| **Exploratory screen** (1,000 crop lines, sensor wear alerts, candidate follow-up) | Large (dozens to thousands) | Low: a few duds get filtered out in the next stage | **FDR** (Benjamini-Hochberg) |

Keep one assumption in mind: standard BH works cleanly when tests are independent (or positively dependent, as often happens when related traits move together). Under unusual negative or arbitrary dependence, stricter FDR adjustments exist, though they are beyond what we cover here.

=== step === match
## Check: Match Each Symbol to Its Meaning

::match {"gate":true, "prompt":"Match each symbol or rule on the left to its exact meaning on the right.", "pairs":[["V / R","False discovery proportion in one shortlist"],["E[V / max(R, 1)]","False discovery rate across repeated screens"],["(i / m) x q","Rising BH cutoff for the i-th smallest p-value"],["Holm or Bonferroni","FWER rule for small confirmatory claims"]], "ok":"Clean match! Knowing each piece separately keeps FWER and FDR straight in practice.", "no":"Recheck which term describes a single trial (V / R), a long-run expectation (E[...]), the step-up line, and confirmatory control."}
::hint E[...] stands for expected value (long-run average across repeated trials).
::hint Look for the term that scales linearly with rank i.

=== step === quiz
## Check: Which Rule Fits This Decision?

A food-safety team evaluates 4 final packaging treatments before signing off on a commercial shelf-life claim, where a single false approval would ship spoiled food. Meanwhile, an R&D team screens 1,200 natural preservatives to pick roughly 40 worth running in follow-up lab trials next month. Which pairing fits best?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! High-stakes confirmatory claims use FWER (Holm or Bonferroni), while large exploratory screens use FDR (Benjamini-Hochberg) to keep power high.", "no":"Match each team to the cost of a false alarm: shipping spoiled food cannot tolerate even one false approval, while a follow-up shortlist can easily weed out a few duds."}
- FDR for both teams, because it always has higher power.
- FWER (Holm) for the 4 shelf-life claims; FDR (Benjamini-Hochberg) for the 1,200-preservative screen.
- FWER (Bonferroni) for both teams, because any false lead ruins exploratory screening.
::hint Ask which team faces catastrophic harm from even one false positive.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Benjamini, Y., & Hochberg, Y. (1995). [Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x). *Journal of the Royal Statistical Society, Series B*, 57(1), 289-300.
- Benjamini, Y. (2010). [Discovering the false discovery rate](https://doi.org/10.1111/j.1467-9868.2010.00746.x). *Journal of the Royal Statistical Society, Series B*, 72(4), 405-416.
- R Core Team. [Adjust P-values for Multiple Comparisons (stats::p.adjust)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html). Base R `stats` manual.
- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021). [An Introduction to Statistical Learning (2nd ed.), Chapter 13: Multiple Testing](https://www.statlearning.com/). Springer.

=== step === complete
## You Can Screen at Scale Without Going Blind

You defined False Discovery Rate (`E[V / max(R, 1)]`) as the expected proportion of false leads inside your shortlist, distinct from FWER's cap on the chance of even one false alarm.

You computed Benjamini-Hochberg rejections and adjusted p-values both by hand (`order()`, `rev()`, `cummin()`, `pmin()`) and with `p.adjust(p, method = "BH")`. Across 200 simulated wheat screens, you saw how BH recovers far more winners at large `m` and when to choose FWER vs. FDR.
