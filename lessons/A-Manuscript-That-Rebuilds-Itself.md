---
title: "Meta-Analysis and Defensible Reporting Lesson 8: Reproducible Manuscripts (Quarto, targets, renv)"
description: "Fix hidden workspace state, unseeded randomness, and stale prose in pure R, then trace Quarto documents, targets DAGs, and renv lockfiles."
catalog_blurb: "Build self-contained scripts, dynamic reports, cached pipelines, and locked environments."
post_type: "LESSON"
curriculum_id: "4.160.8"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "8"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Pre-Registration-and-Open-Science-in-Practice.html"
course_next: "Reporting-Standards-and-the-Checklist-That-Helps.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "11"
---

=== step === cover
## Reproducible Manuscripts (Quarto, targets, renv)

<img src="www/lesson-scenes/A-Manuscript-That-Rebuilds-Itself.webp" alt="Circular emerald tubing connecting a sealed river-water sample bottle to a folded report sheet, broken by a cracked amber pipe elbow leaking a droplet" class="lesson-scene-img">

Mei runs her watershed lab's script on her laptop in April to prepare the quarterly river-nitrate brief. The draft reports that Harbor station averages **4.6 mg/L**, above the town's advisory line, so she sends it to her co-author Dan.

When Dan runs the same script on his machine, it breaks halfway down because one cleaned table only existed in Mei's open R window. After he patches around that gap, his simulated safety bound comes out different from hers.

On Friday, a lab recount corrects one Harbor bottle and drops the average to **3.9 mg/L**, yet the draft paragraph still reads **4.6 mg/L** because someone typed it in by hand.

How do you turn a fragile one-laptop script into a manuscript that rebuilds cleanly from raw data to final prose?

=== step === concept
## When a Script Borrows From Memory

Start with the first breakage Dan hit: a function that reads values sitting outside its own inputs. Suppose Mei tested a temporary calibration bump earlier in her R session and forgot that `leftover_offset` was still defined in her workspace.

Here, `function()` creates a reusable command, `mean()` computes the average, and `round(..., 2)` keeps two decimal places. Notice that `harbor_mean()` takes zero inputs inside its parentheses.

```r
# Demonstrate hidden global values changing a function's answer
harbor_raw <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
leftover_offset <- 0.5
harbor_mean <- function() {
  mean(harbor_raw) + leftover_offset
}
print(round(harbor_mean(), 2))
leftover_offset <- 0.0
print(round(harbor_mean(), 2))
#> [1] 5.1
#> [1] 4.6
```

The first line prints `5.1` mg/L because R silently pulled the leftover `0.5` offset from the global workspace. After resetting `leftover_offset` to `0.0`, the exact same call `harbor_mean()` drops to `4.6` mg/L.

When code depends on objects left behind in an interactive console, that trap is **hidden workspace state**. On Dan's fresh laptop, `harbor_raw` or `leftover_offset` does not exist at all, so the script crashes or gives a different result.

=== step === concept
## Make Every Function Self-Contained

The fix is direct: pass every number a calculation needs straight into its parentheses. Giving `offset = 0` sets a clear default when no calibration adjustment is required.

```r
# Replace global lookups with explicit function arguments
station_mean <- function(readings, offset = 0) {
  round(mean(readings) + offset, 2)
}
harbor_old <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
print(station_mean(harbor_old))
print(station_mean(harbor_new))
#> [1] 4.6
#> [1] 3.9
```

Both outputs match the raw data every time: `4.6` mg/L for the original Harbor sample and `3.9` mg/L after replacing bottle 6 (`5.2`) with its recounted value (`1.0`). Nothing outside the function can nudge the answer silently.

A **pure function** depends only on the arguments you pass in and returns a value without reaching into the global workspace. Running your script in a fresh R session catches hidden state immediately.

=== step === quiz
## Quick Check: Hidden State

Trace this short snippet and predict what the final call prints.

::predict {"correct":3, "gate":true, "code":"bias <- 0.2\nadjust_reading <- function(x) {\n  x + bias\n}\nbias <- 0.8\nadjust_reading(4.0)", "ok":"Right. Because adjust_reading() reads bias from the global workspace when called, it picks up 0.8 and returns 4.8.", "no":"Look at when R looks up bias: the function reads whatever value bias holds at the moment adjust_reading(4.0) runs."}
- `4.0`
- `4.2`
- `4.8`
::hint Does `adjust_reading()` save `0.2` when it is created, or read `bias` when it is called?
::hint Check the line right before `adjust_reading(4.0)`.

=== step === concept
## One Random Resample Can Shift

Hidden memory is only the first trap; Dan also saw Mei's simulated safety bound shift every time he ran the script. With only six Harbor bottles, Mei tests uncertainty by drawing a random resample with `sample(harbor, replace = TRUE)`.

Here `size` defaults to all `6` bottles in `harbor`, and sampling "with replacement" lets the same bottle be picked more than once in one draw.

```r
# Draw two unseeded resamples and compare their averages
harbor <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
draw_1 <- mean(sample(harbor, replace = TRUE))
draw_2 <- mean(sample(harbor, replace = TRUE))
print(round(c(draw_1 = draw_1, draw_2 = draw_2), 3))
```

Press Run twice and watch `draw_1` and `draw_2` jump from run to run. Each call pulls a fresh mix of six bottles from the same vector.

=== step === concept
## Why Random Results Shift Between Runs

To turn one resample into a **bootstrap** upper bound, repeat `mean(sample(harbor, replace = TRUE))` 200 times with `replicate()`. Then `quantile(..., 0.975)` pulls the 97.5th percentile of those 200 resampled means, and `unname()` drops the `"97.5%"` label for clean printing.

```r
# Run the same bootstrap twice without fixing the random generator
harbor <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
boot_1 <- replicate(200, mean(sample(harbor, replace = TRUE)))
boot_2 <- replicate(200, mean(sample(harbor, replace = TRUE)))
upper_1 <- unname(quantile(boot_1, 0.975))
upper_2 <- unname(quantile(boot_2, 0.975))
print(round(c(upper_1 = upper_1, upper_2 = upper_2), 3))
```

Even across 200 resampled means, `upper_1` and `upper_2` shift from run to run. Because nothing fixes where R's random number generator starts, two clean runs on identical data rarely agree.

That is **unseeded randomness**: the script produces no error message, yet Dan gets a slightly different safety bound than Mei published.

=== step === concept
## Pin Randomness With set.seed()

To lock the starting point of R's random number generator, call `set.seed()` with a fixed whole number right before each random step. Below, `identical(boot_1, boot_2)` checks whether all 200 resampled means match exactly.

```r
# Pin both bootstrap runs to the same starting seed
harbor <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
set.seed(104)
boot_1 <- replicate(200, mean(sample(harbor, replace = TRUE)))
set.seed(104)
boot_2 <- replicate(200, mean(sample(harbor, replace = TRUE)))
upper_1 <- unname(quantile(boot_1, 0.975))
upper_2 <- unname(quantile(boot_2, 0.975))
print(round(c(upper_1 = upper_1, upper_2 = upper_2), 3))
print(identical(boot_1, boot_2))
#> upper_1 upper_2 
#>   4.851   4.851 
#> [1] TRUE
```

Both runs now report `4.851` mg/L, and `identical(boot_1, boot_2)` returns `TRUE`. Anyone running the script on the same R version reproduces all 200 draws in order.

Pick one seed once, place `set.seed()` immediately above the random step, and document it. Never try several seeds looking for a lower or more dramatic result.

=== step === quiz
## Quick Check: Silent Drift

Dan runs Mei's script from a clean R session. It finishes with zero errors, yet his bootstrap upper bound disagrees with Mei's draft. Which single mistake explains that?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Random sampling finishes with zero errors even when no seed is set, so each session draws a different set of resamples.", "no":"Focus on the fault that lets R finish without crashing while still changing numbers between runs."}
- Missing `round()` on the printed summary
- Calling `sample()` without `set.seed()` first
- Referencing an undefined global object
- Hardcoding a single decimal place in text
::hint An undefined object would stop R with an error message rather than returning a different bound.
::hint Which step in the bootstrap changes its output each time it starts fresh?

=== step === concept
## Stale Numbers Copied Into Prose

Even after Mei fixes hidden state and sets a seed, a third silent failure remains: numbers typed manually into report sentences. On Friday, the lab corrects bottle 6 at Harbor from `5.2` down to `1.0` mg/L, tested against the town's 4.0 mg/L advisory line.

Here, `cat()` prints plain text without quotes, and `"\n"` adds a line break at the end.

```r
# Compare a hand-typed sentence against the updated sample mean
harbor_old <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
old_mean <- mean(harbor_old)
new_mean <- mean(harbor_new)
typed_note <- "Harbor averaged 4.6 mg/L (above 4.0)."
cat("Typed note:", typed_note, "\n")
cat("Updated mean:", round(new_mean, 1), "mg/L\n")
cat("Difference:", round(old_mean - new_mean, 1), "mg/L\n")
#> Typed note: Harbor averaged 4.6 mg/L (above 4.0). 
#> Updated mean: 3.9 mg/L
#> Difference: 0.7 mg/L
```

The typed note still warns that Harbor is `4.6` mg/L (above the `4.0` advisory line), even though the real average fell by `0.7` mg/L to `3.9` mg/L. Hand-copying results separates the manuscript from the calculation that created it.

That mismatch is **stale prose**: the numbers and the advisory verdict no longer match the data sitting beside them.

=== step === concept
## Build Prose Directly From Results

R can assemble the sentence directly from computed values so both the number and the wording update together. Two base R functions do the work:

- `ifelse(test, yes, no)` picks the first label when `test` is `TRUE` and the second when `FALSE`.
- `sprintf(template, ...)` fills placeholders inside text: `%.1f` formats a number to one decimal place, and `%s` inserts a word.

```r
# Generate the advisory sentence directly from the station readings
harbor_old <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
write_brief <- function(readings, limit = 4.0) {
  avg <- mean(readings)
  status <- ifelse(avg > limit, "above", "below")
  sprintf("Harbor averaged %.1f mg/L (%s %.1f).", avg, status, limit)
}
cat(write_brief(harbor_old), "\n")
cat(write_brief(harbor_new), "\n")
#> Harbor averaged 4.6 mg/L (above 4.0). 
#> Harbor averaged 3.9 mg/L (below 4.0). 
```

Passing `harbor_old` outputs `4.6 mg/L (above 4.0)`. Passing `harbor_new` flips both the figure and the decision automatically to `3.9 mg/L (below 4.0)`.

Generating text from live objects turns your summary into **dynamic prose** that cannot drift away from the numbers behind it.

=== step === tryit
## Practice: Self-Updating Prose

Fill in the two blanks so `avg` computes the mean of `harbor_new` and `verdict` becomes `"above"` only when `avg` is strictly greater than `4.0`, otherwise `"below"`. Then run your code to verify the printed line.

```r
# Build a self-updating summary sentence for Harbor
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
avg <- ____
verdict <- ifelse(____, "above", "below")
msg <- sprintf("Harbor mean: %.1f mg/L (%s 4.0)", avg, verdict)
cat(msg, "\n")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(avg|verdict|msg)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:verdict[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bavg\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg[ \\t]*(?:<-|=)(?![=])|msg[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bavg\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg[ \\t]*(?:<-|=)(?![=])|msg[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bverdict\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*verdict[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])\\s*[)]|(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*verdict[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:test[ \\t]*=[ \\t]*)?(?:(?:[(]\\s*(?:(?:avg\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*avg))\\s*[)]|(?:(?:avg\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*avg)))|(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))))[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?[\"']above[\"'][ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?[\"']below[\"'][ \\t]*[)])\\s*[)]|(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:test[ \\t]*=[ \\t]*)?(?:(?:[(]\\s*(?:(?:avg\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*avg))\\s*[)]|(?:(?:avg\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*avg)))|(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]\\s*>\\s*4(?:\\.0+)?|4(?:\\.0+)?\\s*<\\s*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?harbor_new(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))))[ \\t]*,[ \\t]*(?:yes[ \\t]*=[ \\t]*)?[\"']above[\"'][ \\t]*,[ \\t]*(?:no[ \\t]*=[ \\t]*)?[\"']below[\"'][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*msg[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?sprintf[ \\t]*[(][ \\t]*[\"']Harbor mean: %\\.1f mg/L [(]%s 4\\.0[)][\"'][ \\t]*,[ \\t]*avg[ \\t]*,[ \\t]*verdict[ \\t]*[)])\\s*[)]|(?:(?:base::)?sprintf[ \\t]*[(][ \\t]*[\"']Harbor mean: %\\.1f mg/L [(]%s 4\\.0[)][\"'][ \\t]*,[ \\t]*avg[ \\t]*,[ \\t]*verdict[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Your sentence now computes 3.9 mg/L and flips to below 4.0 straight from harbor_new.", "no":"Compute avg with mean(harbor_new), and test avg strictly greater than 4.0 inside ifelse()."}
::hint For the first blank, call `mean()` on `harbor_new` instead of typing `3.9`.
::hint For the second blank, compare `avg` strictly above `4.0` using the greater-than operator.
::solution
```r
# Build a self-updating summary sentence for Harbor
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
avg <- mean(harbor_new)
verdict <- ifelse(avg > 4.0, "above", "below")
msg <- sprintf("Harbor mean: %.1f mg/L (%s 4.0)", avg, verdict)
cat(msg, "\n")
```

=== step === widget
## Inside a Quarto Manuscript

Writing `sprintf()` for every paragraph of a full paper gets tedious fast. A **literate document** solves this cleanly by keeping document settings, prose, and R code chunks inside one plain-text file (`.qmd` in **Quarto**).

Toggle between **Source (.qmd)** and **Rendered** below to see how Mei's three-station nitrate summary (`North = 1.4`, `Bend = 2.8`, `Harbor = 3.9` mg/L) turns from plain text and code into a finished brief.

::widget doc-structure {"blocks":[{"type":"yaml","text":"title: \"Coastal River Nitrate Report\"\nformat: html\nexecute:\n  echo: false"},{"type":"prose","text":"## Key Finding\n\nAfter the Friday recount, station means are **1.4** (North), **2.8** (Bend), and **3.9 mg/L** (Harbor), all below the 4.0 line."},{"type":"code","text":"barplot(\n  c(North = 1.4, Bend = 2.8, Harbor = 3.9),\n  ylab = \"Nitrate (mg/L)\"\n)","chart":[{"x":"North","y":1.4},{"x":"Bend","y":2.8},{"x":"Harbor","y":3.9}]}]}

The top block between `---` lines is the YAML header (title, output format, and `echo: false` to hide raw code in the final brief). Below it sit ordinary headings, prose, and `{r}` chunks that execute whenever Quarto renders the file.

This layout preview shows static numbers so you can inspect the three `.qmd` sections first; the next slide replaces them with live inline R code.

=== step === concept
## Inline Code Replaces Hand-Copied Numbers

That preview showed plain numbers so you could inspect the layout; inside a real Quarto `.qmd` source file, never type `3.9` or `below` by hand inside the paragraph.

Instead, place a short inline R expression wrapped in backticks starting with `r` right inside the sentence. Here `avg` and `verdict` come from an `{r}` code chunk earlier in the same `.qmd` file (just like the Harbor calculation in **Practice: Self-Updating Prose**):

```markdown
Harbor averaged `r round(avg, 1)` mg/L (`r verdict` 4.0).
```

| Version | What appears in the sentence |
|---|---|
| `.qmd` source | Harbor averaged <code>&#96;r round(avg, 1)&#96;</code> mg/L (<code>&#96;r verdict&#96;</code> 4.0). |
| Rendered HTML (after recount) | Harbor averaged 3.9 mg/L (below 4.0). |

Even better, Quarto renders inside a **fresh R session** by default, separate from your open console. That means hidden workspace objects cannot sneak into your published brief, and every figure matches the code that just ran.

=== step === quiz
## Quick Check: Single-Script Fixes

Fill in the three blanks to summarize how single-script failures are prevented.

::fill-blank {"gate":true, "prompt":"A reproducible manuscript pins ___ before random draws, uses ___ functions without hidden globals, and pulls computed values straight into prose with ___ .", "blanks":["a seed","pure","Quarto"], "bank":["a seed","pure","Quarto","manual copy","global","screenshots"], "ok":"Spot on. A seed fixes random draws, pure functions eliminate hidden state, and Quarto automates inline computed prose.", "no":"Match each slot to the fix you just learned: randomness needs a seed, functions need explicit inputs, and prose needs a literate document."}
::hint The first blank stops `sample()` from shifting between clean runs.
::hint The third blank names the literate document tool that renders `.qmd` files.

=== step === concept
## When Steps Run Out of Order

So far, every calculation fit in one short file. Real monitoring briefs run in stages: load raw samples, drop invalid blank-bottle checks, compute station summaries, and render the manuscript.

Without tracking how those stages connect, two headaches appear: updating raw data without re-running middle steps leaves stale plots, while re-running everything from scratch wastes time after a tiny typo fix.

<img src="www/lesson-diagrams/A-Manuscript-That-Rebuilds-Itself/dag-invalidation.svg" alt="Comparison of two edits in a four-step river nitrate pipeline DAG: updating raw Harbor data forces all four steps to rerun, while fixing a wording typo in the brief reruns only nitrate_brief." class="lesson-diagram">

Compare the two edits in the diagram: updating raw Harbor data forces all four steps to rerun in amber, while fixing a wording typo reruns only `nitrate_brief` while leaving the earlier green steps untouched.

That arrow map is a **directed acyclic graph (DAG)**. *Directed* means arrows flow one way from inputs to outputs; *acyclic* means no step loops back to depend on itself.

=== step === concept
## Branching Graphs Skip Unrelated Work

A real watershed brief often pulls from more than one source file. Suppose Mei adds a separate rainfall branch that joins the nitrate summary only inside the final brief.

<img src="www/lesson-diagrams/A-Manuscript-That-Rebuilds-Itself/dag-branch-cache.svg" alt="Branching river-monitoring DAG showing that when raw_nitrate changes, clean_nitrate, nitrate_summary, and nitrate_brief rerun while raw_rainfall and rain_totals remain cached." class="lesson-diagram">

When only `raw_nitrate` changes, every step downstream of it turns amber and reruns (`clean_nitrate`, `nitrate_summary`, and `nitrate_brief`). The untouched rainfall branch (`raw_rainfall` and `rain_totals`) stays green and cached (saved from the last run and reused).

Skipping independent branches keeps slow analyses fast while still guaranteeing that stale downstream outputs are never left behind.

=== step === quiz
## Quick Check: Reading a Branching DAG

In the two-branch watershed graph: `raw_nitrate` feeds `clean_nitrate`, then `nitrate_summary`, then `nitrate_brief`; separately, `raw_rainfall` feeds `rain_totals`, then `nitrate_brief`. Suppose a corrected `raw_rainfall` file arrives while `raw_nitrate` is unchanged. Select **every** step that must rerun.

::multi-select {"correct":[1,3,5], "gate":true, "ok":"Correct. Only raw_rainfall and the steps downstream of it (rain_totals and nitrate_brief) rerun; the nitrate branch stays cached.", "no":"Trace forward from raw_rainfall along the arrows. Unconnected steps on the nitrate branch do not need to rerun."}
- `raw_rainfall`
- `clean_nitrate`
- `rain_totals`
- `nitrate_summary`
- `nitrate_brief`
::hint Start at `raw_rainfall` and follow every outgoing arrow until you reach the final brief.
::hint Does `clean_nitrate` or `nitrate_summary` take rainfall as an input?

=== step === concept
## How targets Tracks Dependencies

In R, the `targets` package turns that DAG into an executable plan saved in a file called `_targets.R`. Each `tar_target(name, command)` line gives a saved result a name and the pure R expression that builds it.

```r-static
# Illustrative _targets.R pipeline (not run inside this page)
library(targets)
list(
  tar_target(raw_nitrate, load_nitrate()),
  tar_target(clean_nitrate, drop_blanks(raw_nitrate)),
  tar_target(nitrate_summary, summarize_sites(clean_nitrate)),
  tar_target(nitrate_brief, render_brief(nitrate_summary))
)
```

Notice that `targets` does not ask you to draw arrows by hand. It inspects each command for upstream target names (`raw_nitrate` inside `drop_blanks()`, and so on), builds the DAG automatically, and rebuilds only invalidated targets when you run `tar_make()`.

That is also why pure functions mattered earlier: they declare every input visibly, so `targets` never misses a hidden global dependency.

=== step === concept
## Test Dependency Tracking in Base R

How does a tool like `targets` know whether an upstream input changed? At its core, it stores a short fingerprint (a hash) of each input and compares it against the next run.

In pure base R, you can imitate that fingerprint by joining the readings into one comma-separated string with `paste(..., collapse = ",")` (producing `"4.1,4.4,4.5,4.6,4.8,5.2"` for `harbor_old`), then testing inequality with `!=`.

```r
# Compare input fingerprints to decide cache reuse vs rerun
harbor_old <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
old_fp <- paste(harbor_old, collapse = ",")
same_fp <- paste(harbor_old, collapse = ",")
new_fp <- paste(harbor_new, collapse = ",")
print(c(same_run = same_fp != old_fp, updated_run = new_fp != old_fp))
#>    same_run updated_run 
#>       FALSE        TRUE 
```

`same_run` is `FALSE`, meaning the readings match the cache and downstream steps can be skipped. `updated_run` is `TRUE` as soon as bottle 6 changes from `5.2` to `1.0`, signaling a required rebuild.

=== step === tryit
## Practice: Detect a Stale Cache Entry

Complete the two blanks to build a comma-separated fingerprint `new_fp` from `harbor_new` using `paste()`, and compute `must_rerun` as a logical check (`TRUE` if `new_fp` differs from `old_fp`).

```r
# Check whether Harbor readings changed since the last cached run
old_fp <- "4.1,4.4,4.5,4.6,4.8,5.2"
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
new_fp <- paste(____, collapse = ",")
must_rerun <- ____
print(must_rerun)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(new_fp|must_rerun)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:must_rerun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnew_fp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*new_fp[ \\t]*(?:<-|=)(?![=])|must_rerun[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bold_fp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*old_fp[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*new_fp[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?paste[ \\t]*[(][ \\t]*harbor_new[ \\t]*,[ \\t]*collapse[ \\t]*=[ \\t]*[\"'],[\"'][ \\t]*[)])\\s*[)]|(?:(?:base::)?paste[ \\t]*[(][ \\t]*harbor_new[ \\t]*,[ \\t]*collapse[ \\t]*=[ \\t]*[\"'],[\"'][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*must_rerun[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:[(]\\s*(?:(?:new_fp\\s*!=\\s*old_fp|old_fp\\s*!=\\s*new_fp))\\s*[)]|(?:(?:new_fp\\s*!=\\s*old_fp|old_fp\\s*!=\\s*new_fp)))|![ \\t]*(?:base::)?identical[ \\t]*[(][ \\t]*(?:new_fp[ \\t]*,[ \\t]*old_fp|old_fp[ \\t]*,[ \\t]*new_fp)[ \\t]*[)]|![ \\t]*[(][ \\t]*(?:new_fp\\s*==\\s*old_fp|old_fp\\s*==\\s*new_fp)[ \\t]*[)]))\\s*[)]|(?:(?:(?:[(]\\s*(?:(?:new_fp\\s*!=\\s*old_fp|old_fp\\s*!=\\s*new_fp))\\s*[)]|(?:(?:new_fp\\s*!=\\s*old_fp|old_fp\\s*!=\\s*new_fp)))|![ \\t]*(?:base::)?identical[ \\t]*[(][ \\t]*(?:new_fp[ \\t]*,[ \\t]*old_fp|old_fp[ \\t]*,[ \\t]*new_fp)[ \\t]*[)]|![ \\t]*[(][ \\t]*(?:new_fp\\s*==\\s*old_fp|old_fp\\s*==\\s*new_fp)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exactly. Comparing new_fp != old_fp returns TRUE and flags the downstream targets as stale.", "no":"Pass harbor_new to paste(), then compare new_fp and old_fp for inequality using !=."}
::hint The first blank takes the vector of updated Harbor readings (`harbor_new`).
::hint Use `!=` to return `TRUE` when the two fingerprint strings do not match.
::solution
```r
# Check whether Harbor readings changed since the last cached run
old_fp <- "4.1,4.4,4.5,4.6,4.8,5.2"
harbor_new <- c(4.1, 4.4, 4.5, 4.6, 4.8, 1.0)
new_fp <- paste(harbor_new, collapse = ",")
must_rerun <- new_fp != old_fp
print(must_rerun)
```

=== step === quiz
## Quick Check: Pipeline Order

Put these four river-nitrate steps in the order a clean DAG executes them, from first input to final output.

::reorder {"gate":true, "prompt":"Drag or move the four steps into execution order.", "ok":"Right. A DAG always runs raw input first, then cleaning, then summaries, and finally the rendered brief.", "no":"Think about what each step needs before it can run: can you summarize readings before dropping invalid blanks?"}
- Load the raw water-sample table
- Drop invalid blank-bottle readings
- Compute station means and bootstrap bounds
- Render the final advisory brief
::hint Which step has no upstream dependency on any other step?
::hint Which step consumes the summary statistics to produce prose for readers?

=== step === concept
## When Package Versions Drift

Even with pure functions, `set.seed()`, Quarto, and a clean `targets` DAG, Dan's laptop might run a different version of R or a package whose default behavior changed.

Two real changes in R history show how quietly that happens. In R 4.0.0, `data.frame()` changed its default `stringsAsFactors` (whether text columns automatically convert to categorical factors) from `TRUE` to `FALSE`. Even earlier, in R 3.6.0, R changed how `sample()` picks random integers (`"Rounding"` to `"Rejection"`). Watch what happens to the exact same `set.seed(104)`:

```r
# Compare sample() under R pre-3.6 Rounding vs modern Rejection
harbor <- c(4.1, 4.4, 4.5, 4.6, 4.8, 5.2)
suppressWarnings(RNGkind(sample.kind = "Rounding"))
set.seed(104)
print(sample(harbor, replace = TRUE))
RNGkind(sample.kind = "Rejection")
set.seed(104)
print(sample(harbor, replace = TRUE))
#> [1] 4.5 4.8 4.8 5.2 4.8 4.4
#> [1] 4.8 4.5 4.4 4.4 4.4 4.8
```

`RNGkind(sample.kind = "Rounding")` tells modern R to mimic the older sampler for one check, wrapped in `suppressWarnings()` to silence R's expected compatibility warning. Even with identical data and identical `set.seed(104)`, every drawn bottle shifted (`4.5 4.8 4.8...` became `4.8 4.5 4.4...`). That is **version drift**.

=== step === concept
## Freezing Environments With renv

To keep Dan's laptop aligned with Mei's, the `renv` package gives each project its own private package library and records every exact version in a small plain-text JSON receipt called `renv.lock` (a **lockfile**).

```r-static
# Illustrative renv workflow (not run inside this page)
renv::init()      # Create a private library for this project folder
renv::snapshot()  # Write installed package versions into renv.lock
renv::restore()   # Install those exact versions on another machine
```

Here is what an abbreviated entry inside `renv.lock` looks like:

```json
{
  "R": { "Version": "4.6.0" },
  "Packages": {
    "targets": { "Package": "targets", "Version": "1.8.0", "Source": "Repository" }
  }
}
```

Because `renv.lock` is tiny plain text, you store it right beside `_targets.R` and `report.qmd`. Upgrading a package for another project will never silently break last quarter's brief.

=== step === quiz
## Quick Check: Restoring a Co-Author's Folder

Dan receives Mei's watershed project containing `_targets.R`, `report.qmd`, and `renv.lock`. Last month Dan installed a newer package version globally on his laptop. Which command should he run **first** to reproduce Mei's exact package environment?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. renv::restore() installs the versions recorded in renv.lock into Dan's private project library without overwriting Mei's lockfile.", "no":"Be careful not to overwrite renv.lock with Dan's newer global versions: pick the command that reads the lockfile and installs those pinned versions."}
- `renv::snapshot()`
- `renv::restore()`
- `set.seed(104)`
- `tar_target()`
::hint `renv::snapshot()` writes your current versions out to `renv.lock`. You want the opposite direction.
::hint Look for the command that brings Dan's project library back to Mei's recorded versions.

=== step === quiz
## Quick Check: Match the Failure to the Fix

Match each reproducibility tool or habit to the exact problem it prevents.

::match {"gate":true, "prompt":"Pair each tool or file with the failure mode it closes.", "pairs":[["set.seed()","Unrepeatable random resamples"],["Quarto (.qmd)","Hand-copied stale numbers in prose"],["targets (_targets.R)","Out-of-order steps and wasted reruns"],["renv.lock","Drifting package versions across laptops"]], "ok":"All four paired cleanly. Each layer closes a different gap in the reproducibility loop.", "no":"Look at the clue in each name: seed pins randomness, .qmd binds prose to code, _targets.R tracks a DAG, and .lock pins versions."}
::hint Which file stores package versions as a plain-text JSON receipt?
::hint Which tool replaces manually pasted numbers inside paragraphs?

=== step === concept
## Putting All Three Layers Together

Now each tool's role in Mei and Dan's watershed project fits together cleanly. Built on self-contained R habits, none of the three tools replaces the others; together they close every gap from raw bottle reading to finished advisory brief.

| Failure on Dan's laptop | Symptom | Layer that fixes it | Key habit or command |
|---|---|---|---|
| Hidden state / unseeded draws | Crashes or shifting bounds | Self-contained R | Pure functions + `set.seed()` |
| Stale hand-copied numbers | Prose contradicts data | Literate document (Quarto) | `.qmd` chunks + inline R |
| Out-of-order or slow reruns | Stale plots or wasted waits | Pipeline DAG (`targets`) | `tar_target()` + `tar_make()` |
| Package or R version drift | Same seed or code behaves differently | Lockfile (`renv`) | `renv::snapshot()` + `renv::restore()` |

When Mei shares the project folder containing her `.qmd` report, `_targets.R` plan, pure helper functions, and `renv.lock`, Dan can rebuild the exact same manuscript on his own machine.

=== step === concept
## References

::prose-only the sources are text, not a visual

1. [Quarto Guide](https://quarto.org/docs/guide/) for authoring `.qmd` literate documents, YAML options, and inline R expressions.
2. [R for Data Science (2e), Quarto chapter](https://r4ds.hadley.nz/quarto) for a beginner-friendly walkthrough of rendering reports in fresh sessions.
3. [The targets R Package User Manual](https://books.ropensci.org/targets/) for defining `tar_target()` pipelines, DAG dependency tracking, and caching with `tar_make()`.
4. [renv Documentation](https://rstudio.github.io/renv/) for project-local libraries, `renv.lock`, `renv::snapshot()`, and `renv::restore()`.

=== step === complete
## Manuscript Reproducibility Unlocked

You reproduced and fixed hidden workspace state, unseeded randomness, and stale prose using pure base R functions, `set.seed()`, `ifelse()`, and `sprintf()`. You also saw how Quarto `.qmd` files bind prose directly to code inside a fresh session.

Next, you mapped how a directed acyclic graph (DAG) separates cached branches from stale downstream steps (`targets`), tested fingerprint invalidation in base R, and learned how `renv.lock` with `renv::restore()` stops package version drift across machines.
