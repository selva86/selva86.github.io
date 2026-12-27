---
title: "Machine Learning in Production Lesson 1: Reproducible pipelines with targets"
catalog_blurb: "Trace dependency graphs and rerun only stale pipeline steps reliably"
description: "Learn why manual numbered R scripts go out of sync, how a dependency graph and content hashing keep forecasts reproducible, and how targets skips clean steps to rerun only invalidated work."
keywords: "targets R package, reproducible ML pipeline, dependency graph DAG, content hashing, tar_make, tar_outdated, tar_read, tar_target"
post_type: "LESSON"
curriculum_id: "6.120.1"
course_id: "ds-production"
course_title: "Machine Learning in Production"
course_lesson: "1"
course_total: "6"
course_landing: "R-ML-Production-Course.html"
course_prev: ""
course_next: "Versioning-Models-with-vetiver-and-pins.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## Reproducible pipelines with targets

<img src="www/lesson-scenes/Reproducible-Pipelines-with-targets.webp" alt="Curved bakery conveyor track connecting four locked green station tiles to one active amber stamp tile at the end" class="lesson-scene-img">

A regional bakery-supply distributor runs a weekly demand forecast split across five scripts: `load_data` (1 min), `clean_data` (2 min), `build_features` (14 min), `fit_model` (18 min), and `build_summary` (0.5 min). Together, a full run takes **35.5 minutes**.

On Thursday afternoon, a manager asks to change one rounding format inside `build_summary`, so rerunning everything wastes 35 minutes on four unchanged steps. Or, if you had edited `build_features` on Wednesday without rerunning Tuesday's `fit_model`, running only `build_summary` silently ships a summary built from Tuesday's stale model.

How do you rerun only the steps that genuinely need updating, without ever shipping a forecast built from stale inputs?

=== step === concept
## Why numbered scripts go out of sync

Numbered scripts rely on your memory to stay accurate. Whenever an upstream script changes, nothing stops a downstream script from reading an old saved file and producing numbers that no longer match your code.

Compare the top row of numbered scripts with the bottom row of connected targets. In the diagram, each numbered script maps to its step function and saved target: `01_load.R` (`load_data -> raw_orders`), `02_clean.R` (`clean_data -> clean_orders`), `03_features.R` (`build_features -> features`), `04_fit.R` (`fit_model -> model_fit`), and `05_summary.R` (`build_summary -> forecast_table`):

<img src="www/lesson-diagrams/Reproducible-Pipelines-with-targets/numbered-vs-dag.svg" alt="Top row shows manual numbered scripts where editing 03_features.R skips 04_fit.R and lets 05_summary.R read a stale Tuesday model. Bottom row shows a five-target dependency graph linking raw_orders to forecast_table." class="lesson-diagram">

A **dependency graph**, often called a **DAG** (directed acyclic graph), moves that bookkeeping out of your head and into R. Each box is a saved output called a **target**, each arrow points from an input target to the downstream target produced from it, and arrows never loop back (otherwise no step could run first).

=== step === quiz
## Spot the stale output

On Wednesday you edited `build_features` (`03_features.R`, 14 min) and saved the file, then stopped for the day before running `fit_model` (18 min), so Tuesday's fitted model is still saved. On Thursday afternoon you run only `build_summary` (`05_summary.R`, 0.5 min). What happens?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Numbered scripts do not track upstream changes, so 05_summary.R happily loads Tuesday's saved model and builds a mismatched forecast table.", "no":"Numbered scripts only know how to run top-to-bottom when you call them yourself. Nothing inside 05_summary.R inspects whether 03_features.R changed yesterday."}
- R detects the Wednesday feature edit and reruns `fit_model` automatically first.
- `05_summary.R` finishes in 0.5 minutes using Tuesday's saved model, silently mismatching your new feature code.
- `05_summary.R` refuses to run and deletes the outdated summary file.
::hint Ask yourself: does `05_summary.R` know when `03_features.R` was edited on Wednesday?
::hint Manual scripts read whatever file happens to sit on disk.

=== step === concept
## Write each step as a pure function

To let R track a dependency graph instead of relying on your memory, every step needs explicit inputs and outputs.

Compare an impure cleaning function that overwrites `orders.csv` on disk with a pure version that takes `raw_orders` as an argument and returns one filtered table:

```r-static
# Impure: hidden file overwrite
clean_bad <- function() {
  d <- read.csv("orders.csv")
  write.csv(d[!is.na(d$crates_sold) & d$crates_sold > 0, ],
            "orders.csv", row.names = FALSE)
}
# Pure: explicit input, one returned table
clean_data <- function(raw_orders)
  raw_orders[!is.na(raw_orders$crates_sold) & raw_orders$crates_sold > 0, ]
```

A **pure function** takes its upstream inputs as arguments and returns one finished R object without modifying files or global variables outside the function. R's dependency graph can inspect those explicit inputs and return values, but it cannot see hidden file overwrites or global writes inside a function body.

=== step === concept
## Five targets and our cache simulation

Apply that pattern to the bakery forecast to turn all five steps into five saved targets:

| Step function | Saved target | Direct input | Runtime |
|---|---|---|---|
| `load_data()` | `raw_orders` | none in simulation (a CSV file path in production) | 1 min |
| `clean_data()` | `clean_orders` | `raw_orders` | 2 min |
| `build_features()` | `features` | `clean_orders` | 14 min |
| `fit_model()` | `model_fit` | `features` | 18 min |
| `build_summary()` | `forecast_table` | `model_fit` | 0.5 min |

All five step functions use verb names for actions and distinct noun names for the saved targets they produce (for example, `clean_data()` produces `clean_orders`), which avoids confusing a function with its output object in R.

Because the `targets` R package runs on your local R installation rather than inside this browser page, you will run a small base-R **cache** simulation (a saved copy of each output that can be reused without rerunning), alongside the exact `targets` code for your laptop.

=== step === quiz
## Put the five targets in order

Drag the five bakery-supply targets into upstream-to-downstream order, starting with the first data load and ending with the final summary table.

::reorder {"gate":true, "prompt":"Order the five targets from first input to final output.", "ok":"Spot on. Every arrow flows forward from raw_orders through clean_orders, features, and model_fit to forecast_table.", "no":"Check which object each step needs before it can run: cleaning needs raw orders, features need clean orders, the model needs features, and the summary needs the fitted model."}
- `raw_orders`
- `clean_orders`
- `features`
- `model_fit`
- `forecast_table`
::hint Start with the data produced by `load_data()`.
::hint End with the table built by `build_summary()` from `model_fit`.

=== step === concept
## What a content fingerprint does

How can R tell whether `build_summary()` really changed? File-save timestamps mislead: saving a comment or copying a file updates the timestamp even though the logic did not change.

Instead, R computes a short fingerprint string directly from the code and inputs. Below, `fitted(fit)` returns a model's predicted values, and `fp()` is a short helper we will unpack on the next slide:

```r-static
# Three versions of build_summary() and their 8-character fingerprints
sum_v1 <- function(fit, digits = 1) { round(fitted(fit), digits) }
sum_comment <- function(fit, digits = 1) {
  # Only a comment changed
  round(fitted(fit), digits)
}
sum_v2 <- function(fit, digits = 0) { round(fitted(fit), digits) }

fp(sum_v1)       # 07cc6be6
fp(sum_comment)  # 07cc6be6
fp(sum_v2)       # 25041bc3
```

Both `sum_v1` and `sum_comment` produce `07cc6be6`, so adding a comment leaves the tag untouched. Changing `digits = 1` to `digits = 0` in `sum_v2` produces a new tag, `25041bc3`. A tag computed directly from code and inputs like this is called a **content hash**.

=== step === concept
## How our teaching helper fp() builds a tag

Real `targets` hashes every function and saved object with a fast 64-bit hash (`secretbase::siphash13()`). To keep our base-R simulation transparent with zero extra packages, we use a compact 5-line helper called `fp()`:

```r-static
# Pure base-R fingerprint helper used in our simulation
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
```

You do not need hash-function math to use `targets`; read `fp()` as three quick jobs:

- `paste(deparse(x), collapse = "")` turns an R function or object into one plain text string while dropping `#` comments.
- `as.numeric(charToRaw(...))` converts each character into a number, and the short loop mixes those numbers in order (`* 31` makes character order matter; `%% 1000000007` takes the remainder so the total stays compact).
- `sprintf("%08x", h)` formats that final number as a short 8-character lowercase label (such as `"07cc6be6"`).

=== step === concept
## Comparing fingerprints across code edits

Now run `fp()` live to print the tags for `sum_v1`, `sum_comment`, and `sum_v2` and compare them with `identical()`, which returns `TRUE` when two values match exactly and `FALSE` otherwise.

```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
sum_v1 <- function(fit, digits = 1) { round(fitted(fit), digits) }
sum_comment <- function(fit, digits = 1) {
  # Only a comment changed
  round(fitted(fit), digits)
}
sum_v2 <- function(fit, digits = 0) { round(fitted(fit), digits) }

# --- Run ---
cat("v1:           ", fp(sum_v1), "\n")
cat("comment:      ", fp(sum_comment), "\n")
cat("v2:           ", fp(sum_v2), "\n")
cat("v1 vs comment:", identical(fp(sum_v1), fp(sum_comment)), "\n")
cat("v1 vs v2:     ", identical(fp(sum_v1), fp(sum_v2)), "\n")
#> v1:            07cc6be6
#> comment:       07cc6be6
#> v2:            25041bc3
#> v1 vs comment: TRUE
#> v1 vs v2:      FALSE
```

`v1 vs comment: TRUE` means the comment-only edit keeps the cached summary valid, so R can safely skip rerunning `build_summary()`. `v1 vs v2: FALSE` means switching `digits` from `1` to `0` changed the behavior, so R flags `forecast_table` to rerun.

=== step === quiz
## Predict the fingerprint check

Suppose `fn_a` and `fn_b` share identical R code, except `fn_b` adds a comment line `# round to whole crates` inside the body. What does the expression below print?

::predict {"correct":1, "gate":true, "code":"identical(fp(fn_a), fp(fn_b))", "ok":"Correct. Because deparse() drops comments when turning a function into text, both functions produce the exact same fingerprint.", "no":"Remember what happened when sum_v1 was compared with sum_comment: deparse() strips comments before hashing, so the logic did not change."}
- `TRUE`
- `FALSE`
- An error because comments cannot be passed to `deparse()`
::hint Comments do not change what an R function computes.
::hint `deparse()` keeps the executable code and ignores `#` comment lines.

=== step === concept
## How invalidation ripples downstream

Comparing one function's fingerprint catches direct edits, but a pipeline also needs to catch changes arriving from upstream steps. To do that, each target computes a combined fingerprint from two ingredients: its own function code and the fingerprints of its direct upstream targets.

Suppose you edit `build_features()`. The `features` target gets a new fingerprint; `model_fit` includes the `features` fingerprint so it changes too; and `forecast_table` includes `model_fit`'s fingerprint so it changes as well. That gives you the **invalidation rule**: a target reruns if its own code changes or if any upstream target changes.

Compare the green skipped targets on the left with the amber rerun targets on the right:

<img src="www/lesson-diagrams/Reproducible-Pipelines-with-targets/invalidation-ripple.svg" alt="Three rows of the five-target pipeline comparing which targets skip in green and which rerun in amber when editing build_summary (0.5 min), fit_model (18.5 min), or build_features (32.5 min)." class="lesson-diagram">

Nothing upstream of an edit ever reruns, so changing `build_summary()` leaves all four earlier targets cached. In this simulation, everything downstream reruns, refreshing stale downstream targets automatically without wasting time on loading or cleaning. (Real `targets` goes one step further and can skip downstream targets when an upstream rerun produces the exact same output value.)

=== step === widget
## Compare rerun times across edits

Each bar below shows total rerun time when you edit only one step function (runtimes: `load_data` 1 min, `clean_data` 2 min, `build_features` 14 min, `fit_model` 18 min, `build_summary` 0.5 min).

Toggle between `bar` and `point` views, or press Run to render the chart in R. Watch how editing Load, Clean, or Features all stay above 32 minutes, while editing Model drops to 18.5 minutes and Summary plunges to 0.5 minutes.

::widget chart-plotter {"data":[{"x":"1. Load","y":35.5},{"x":"2. Clean","y":34.5},{"x":"3. Features","y":32.5},{"x":"4. Model","y":18.5},{"x":"5. Summary","y":0.5}],"geoms":["bar","point"],"x":"edited_step","y":"rerun_minutes","code":{"bar":"ggplot(runs, aes(x = edited_step, y = rerun_minutes)) +\n  geom_col(fill = \"#1f7a55\")","point":"ggplot(runs, aes(x = edited_step, y = rerun_minutes)) +\n  geom_point(size = 4, color = \"#d97706\")"}}

Editing `build_summary()` drops Thursday's wait from **35.5 minutes** down to **0.5 minutes**, a 71-fold speedup with zero risk of stale outputs.

=== step === quiz
## Which targets rerun after a feature edit?

All five targets are cached and up to date. Now you change a feature rule inside `build_features()` and leave the other four functions untouched. Select every target that must rerun.

::multi-select {"correct":[3,4,5], "gate":true, "ok":"Nice work. Both raw_orders and clean_orders sit upstream and skip, while features and its two downstream dependents (model_fit and forecast_table) all invalidate and rerun.", "no":"Follow the arrows from features: targets upstream of build_features() never see the edit, while features itself and every target downstream of it must rerun."}
- `raw_orders`
- `clean_orders`
- `features`
- `model_fit`
- `forecast_table`
::hint Upstream targets have unchanged code and unchanged inputs, so they stay cached.
::hint Once `features` gets a new fingerprint, every target that reads from it downstream is invalidated too.

=== step === quiz
## Estimate the model-only rerun time

All five targets are up to date (`load_data` 1 min, `clean_data` 2 min, `build_features` 14 min, `fit_model` 18 min, `build_summary` 0.5 min). You edit only `fit_model()`. Move the slider to the total rerun time in minutes.

::slider-guess {"gate":true, "min":0, "max":36, "step":0.5, "start":10, "answer":18.5, "tol":0.5, "label":"Total rerun time after editing fit_model()", "unit":" min", "ok":"Right on 18.5 minutes. You skip loading (1), cleaning (2), and features (14), then rerun model_fit (18) plus forecast_table (0.5).", "no":"Add only fit_model (18 min) and its downstream dependent forecast_table (0.5 min). The first three steps skip."}
::hint Editing `fit_model()` invalidates `model_fit` and everything downstream of it.
::hint Add 18 minutes for `model_fit` plus 0.5 minutes for `forecast_table`.

=== step === concept
## Writing the data-prep functions in live R

Now let us wire our dependency graph in base R. Start with the three data-prep functions and the 8-row sample order table they process (`prev_crates` is last week's order, `promo` is `1` for active promotion and `0` otherwise, and `crates_sold` is actual crates sold).

```r
# Define the 3 data-prep functions and run them together
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
build_features(clean_data(load_data()))
#>   region prev_crates promo crates_sold is_north high_volume
#> 1  North          18     0          20        1           0
#> 2  North          22     1          29        1           1
#> 3  South          14     0          15        0           0
#> 4  South          16     1          22        0           0
#> 6  South          25     1          32        0           1
#> 7  North          19     0          21        1           0
#> 8  South          21     1          27        0           1
```

Row 5 vanishes because `clean_data()` drops the cancelled `-4` order, leaving 7 rows (`1, 2, 3, 4, 6, 7, 8`).

- `transform()` adds new columns to a data frame without changing existing columns.
- `as.integer(region == "North")` and `as.integer(prev_crates >= 20)` turn `TRUE` and `FALSE` into `1` and `0`.

=== step === concept
## Adding the model and summary functions

Next, add the two modeling functions that consume `features` and produce the final forecast table:

```r-static
# Model and summary functions for the last two pipeline targets
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
```

- `fit_model()` fits a linear regression predicting `crates_sold` from `prev_crates`, `promo`, and `high_volume`.
- `m$model$crates_sold` pulls the actual outcome column stored inside the fitted `lm()` object.
- `round(fitted(m), digits)` takes the model's predicted values and rounds them to `digits` decimal places (`1` by default).

=== step === concept
## The plan list

Next, store the five bakery functions and their upstream links in a `plan` list, ordered upstream-to-downstream so every dependency is ready before the next step needs it.

```r-static
# Declare each target's function (fn) and direct upstream inputs (deps)
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)
```

- Each entry stores two items: `fn` (the pure R function to call) and `deps` (the names of direct upstream targets).
- `deps = character()` is an empty character vector, meaning a target has zero upstream dependencies.

=== step === quiz
## Which target starts the graph?

Inspect the `plan` list below:

```r-static
# Five bakery pipeline targets and their upstream dependencies
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)
```

Which target in `plan` has no upstream dependencies?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. raw_orders uses deps = character(), so it reads no upstream targets and runs first.", "no":"Check the deps entry on each line of plan. Look for the target whose deps value is character() rather than another target name."}
- `clean_orders`
- `features`
- `raw_orders`
- `forecast_table`
::hint Only the very first step in the pipeline has no earlier target to wait for.
::hint Look for `deps = character()` inside the `plan` list above.

=== step === concept
## Cache layout and upstream fingerprints

Now let us write `run_plan(steps, cache = list())`, a loop that walks through `plan` (passed as `steps`), skips unchanged targets, and recomputes stale ones.

Each finished target lives in `cache` under its target name as a pair holding the saved object and its combined fingerprint (with `nm` as the loop variable holding the current target name):

```r-static
# Upstream fingerprint lookup inside the loop
s <- steps[[nm]]
dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
# Shape of a saved entry
cache[[nm]] <- list(val = ..., fp = ...)
```

- Double brackets `[[nm]]` look up a list entry using a variable holding a string name such as `"clean_orders"`, whereas `$` works only with a literal name you type directly.
- Each cached entry stores `val` (the saved R object) and `fp` (its combined fingerprint).
- `lapply(x, fn)` runs `fn` on each element of `x` and returns the results as a list. Here, `lapply(s$deps, function(d) cache[[d]]$fp)` looks up each upstream target's fingerprint: `list(cache[["raw_orders"]]$fp)` for `clean_orders`, or an empty `list()` for `raw_orders` where `s$deps` is `character()`.

=== step === quiz
## What does cache[["clean_orders"]]$fp return?

Inside `run_plan()`, `cache` stores each finished target as `list(val = ..., fp = ...)`. What does `cache[["clean_orders"]]$fp` retrieve?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Each entry pairs val (the saved R object) with fp (its combined fingerprint), so $fp fetches the fingerprint for clean_orders.", "no":"Check the two named slots stored inside every cache entry: val holds the finished R object and fp holds its tag."}
- The saved data frame for `clean_orders`
- The saved combined fingerprint for `clean_orders`
- The list of upstream dependency names for `clean_orders`
::hint Check the two slot names stored in `cache[[nm]]`.
::hint `val` holds the output object, while `fp` holds the tag produced by `fp()`.

=== step === concept
## Checking the cache inside run_plan()

With `dep_fps` collected, the first half of `run_plan()` checks whether each target can skip:

```r-static
# First half of run_plan(): check the cache for each target
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    # ... run stale target (next slide) ...
  }
  cache
}
```

- `new_fp <- fp(list(s$fn, dep_fps))` hashes the step function together with its upstream fingerprints (`deparse()` turns that list into text).
- `!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)` checks that a cached entry already exists and that its saved fingerprint matches `new_fp`; `&&` requires both conditions to be `TRUE`.
- When both are `TRUE`, `cat("SKIP ", nm, "\n", sep = "")` logs the hit (`sep = ""` drops `cat()`'s default space), and `next` skips straight to the next target in the loop.

=== step === concept
## Running stale targets inside run_plan()

When a target is missing from `cache` or its `new_fp` changed, the loop continues past `next` into the second half of `run_plan()` to recompute and save it:

```r-static
# Second half of run_plan(): compute and save a stale target
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    # ... cache check above skips up-to-date targets ...
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
```

- `dep_vals` uses `lapply()` to pull each upstream target's saved R object (`$val`) into a list.
- `do.call(s$fn, dep_vals)` unpacks that list so each element becomes a separate argument to `s$fn`, rather than passing the list itself as one argument.
- Compare two targets: for `raw_orders` (`s$deps` is `character()`), `dep_vals` is `list()`, so `do.call()` calls `load_data()` with zero arguments. For `clean_orders` (`s$deps` is `"raw_orders"`), `dep_vals` is `list(df)`, so `do.call()` calls `clean_data(df)`.
- Finally, `cache[[nm]] <- list(val = ..., fp = new_fp)` saves the fresh object alongside its new fingerprint, and `cache` is returned after the loop ends.

=== step === concept
## Run the cache engine on live bakery data

Now watch `run_plan()` execute live twice: first with an empty cache (cold build), and then a second time with zero edits.

```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cat("--- Run 1 (cold) ---\n")
cache <- run_plan(plan)
cat("--- Run 2 (no edits) ---\n")
cache <- run_plan(plan, cache)
cache$forecast_table$val
#> --- Run 1 (cold) ---
#> RUN  raw_orders
#> RUN  clean_orders
#> RUN  features
#> RUN  model_fit
#> RUN  forecast_table
#> --- Run 2 (no edits) ---
#> SKIP raw_orders
#> SKIP clean_orders
#> SKIP features
#> SKIP model_fit
#> SKIP forecast_table
#>   actual forecast
#> 1     20     19.9
#> 2     29     28.5
#> 3     15     15.0
#> 4     22     22.0
#> 6     32     32.1
#> 7     21     21.1
#> 8     27     27.3
```

Run 1 starts empty, so all five targets print `RUN`. Run 2 passes the populated `cache` with zero edits, so all five print `SKIP` and immediately return the 7-row forecast table cached by Run 1 (`19.9`, `28.5`, ..., `27.3`).

=== step === tryit
## Change only the summary format

Recreate Thursday's request in live R: replace the `____` blank in the updated `plan$forecast_table$fn` definition so forecasts round to **whole crates**. Press Run and confirm that the first four targets print `SKIP` while only `forecast_table` prints `RUN`.

```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cache <- run_plan(plan)
plan$forecast_table$fn <- function(m, digits = ____) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
cat("--- Run 2 (summary edit) ---\n")
cache <- run_plan(plan, cache)
cache$forecast_table$val
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan\\$forecast_table\\$fn[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*plan\\$forecast_table\\$fn[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan\\$forecast_table\\$fn[ \\t\\n]*(?:<-|=)[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:function[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*,[ \\t\\n]*digits[ \\t\\n]*=[ \\t\\n]*0(?:\\.0+)?L?[ \\t\\n]*[)][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:\\{[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?(?:digits|0(?:\\.0+)?L?)[ \\t\\n]*[)][ \\t\\n]*[)]|(?:base::)?return[ \\t\\n]*[(][ \\t\\n]*(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?(?:digits|0(?:\\.0+)?L?)[ \\t\\n]*[)][ \\t\\n]*[)][ \\t\\n]*[)])[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*\\}|(?:(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?(?:digits|0(?:\\.0+)?L?)[ \\t\\n]*[)][ \\t\\n]*[)]|(?:base::)?return[ \\t\\n]*[(][ \\t\\n]*(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?(?:digits|0(?:\\.0+)?L?)[ \\t\\n]*[)][ \\t\\n]*[)][ \\t\\n]*[)]))|function[ \\t\\n]*[(][ \\t\\n]*m(?:[ \\t\\n]*,[ \\t\\n]*digits(?:[ \\t\\n]*=[ \\t\\n]*\\d+(?:\\.\\d+)?L?)?)?[ \\t\\n]*[)][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:\\{[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?0(?:\\.0+)?L?[ \\t\\n]*[)][ \\t\\n]*[)]|(?:base::)?return[ \\t\\n]*[(][ \\t\\n]*(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?0(?:\\.0+)?L?[ \\t\\n]*[)][ \\t\\n]*[)][ \\t\\n]*[)])[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*\\}|(?:(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?0(?:\\.0+)?L?[ \\t\\n]*[)][ \\t\\n]*[)]|(?:base::)?return[ \\t\\n]*[(][ \\t\\n]*(?:base::)?data\\.frame[ \\t\\n]*[(][ \\t\\n]*actual[ \\t\\n]*=[ \\t\\n]*m\\$model\\$crates_sold[ \\t\\n]*,[ \\t\\n]*forecast[ \\t\\n]*=[ \\t\\n]*(?:base::)?round[ \\t\\n]*[(][ \\t\\n]*(?:x[ \\t\\n]*=[ \\t\\n]*)?(?:stats::)?fitted[ \\t\\n]*[(][ \\t\\n]*m[ \\t\\n]*[)][ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t\\n]*=[ \\t\\n]*)?0(?:\\.0+)?L?[ \\t\\n]*[)][ \\t\\n]*[)][ \\t\\n]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"All four upstream targets skipped and only forecast_table reran, saving 35 minutes on a 35.5-minute workflow.", "no":"Replace ____ with 0 inside plan$forecast_table$fn so round() outputs whole crates."}
::hint Whole numbers have zero decimal places.
::hint Set `digits = 0` inside the updated `plan$forecast_table$fn` function header.
::solution
```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cache <- run_plan(plan)
plan$forecast_table$fn <- function(m, digits = 0) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
cat("--- Run 2 (summary edit) ---\n")
cache <- run_plan(plan, cache)
cache$forecast_table$val
```

=== step === concept
## Now edit an upstream feature step

Watch what happens when you instead lower the `high_volume` cutoff inside `build_features()` from `20` to `18`. The cache runner skips `raw_orders` and `clean_orders`, then automatically invalidates `features`, `model_fit`, and `forecast_table`.

```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cache <- run_plan(plan)
old_fc <- cache$forecast_table$val$forecast
plan$features$fn <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 18))
}
cat("--- Run 2 (cutoff 20 -> 18) ---\n")
cache <- run_plan(plan, cache)
data.frame(
  actual = cache$forecast_table$val$actual,
  old_fc = old_fc,
  new_fc = cache$forecast_table$val$forecast
)
#> RUN  raw_orders
#> RUN  clean_orders
#> RUN  features
#> RUN  model_fit
#> RUN  forecast_table
#> --- Run 2 (cutoff 20 -> 18) ---
#> SKIP raw_orders
#> SKIP clean_orders
#> RUN  features
#> RUN  model_fit
#> RUN  forecast_table
#>   actual old_fc new_fc
#> 1     20   19.9   19.8
#> 2     29   28.5   28.7
#> 3     15   15.0   15.2
#> 4     22   22.0   21.8
#> 5     32   32.1   32.0
#> 6     21   21.1   21.0
#> 7     27   27.3   27.5
```

Every forecast shifted (row 2 moved from `28.5` to `28.7`, row 7 from `27.3` to `27.5`). Had you run only `05_summary.R`, Tuesday's stale `old_fc` column would have shipped silently. (Because `data.frame(...)` builds a fresh table from the two forecast vectors, R renumbers those 7 filtered rows `1` to `7`.)

=== step === tryit
## Verify a model-only edit in live R

Now test an edit in the middle of the graph. In `plan$model_fit$fn`, replace `____` with the north-region indicator column created by `build_features()` where `high_volume` used to be. Run it and confirm three targets print `SKIP` while `model_fit` and `forecast_table` print `RUN`.

```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cache <- run_plan(plan)
plan$model_fit$fn <- function(features) {
  lm(crates_sold ~ prev_crates + promo + ____, data = features)
}
cat("--- Run 2 (model edit) ---\n")
cache <- run_plan(plan, cache)
cache$forecast_table$val
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan\\$model_fit\\$fn[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*plan\\$model_fit\\$fn[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*plan\\$model_fit\\$fn[ \\t\\n]*(?:<-|=)[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*function\\s*[(]\\s*features\\s*[)][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:\\{[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:features\\s*\\|>\\s*(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*data\\s*=\\s*_|data\\s*=\\s*_\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)]|(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*(?:data\\s*=\\s*)?features|data\\s*=\\s*features\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])|return\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:features\\s*\\|>\\s*(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*data\\s*=\\s*_|data\\s*=\\s*_\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)]|(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*(?:data\\s*=\\s*)?features|data\\s*=\\s*features\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*\\}|(?:features\\s*\\|>\\s*(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*data\\s*=\\s*_|data\\s*=\\s*_\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)]|(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*(?:data\\s*=\\s*)?features|data\\s*=\\s*features\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])|return\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:features\\s*\\|>\\s*(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*data\\s*=\\s*_|data\\s*=\\s*_\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)]|(?:stats::)?lm\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates))\\s*,\\s*(?:data\\s*=\\s*)?features|data\\s*=\\s*features\\s*,\\s*(?:formula\\s*=\\s*)?crates_sold\\s*~\\s*(?:1\\s*\\+\\s*)?(?:prev_crates\\s*\\+\\s*(?:promo\\s*\\+\\s*is_north|is_north\\s*\\+\\s*promo)|promo\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*is_north|is_north\\s*\\+\\s*prev_crates)|is_north\\s*\\+\\s*(?:prev_crates\\s*\\+\\s*promo|promo\\s*\\+\\s*prev_crates)))[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Three upstream targets skipped (17 minutes saved) while model_fit and forecast_table reran together so the summary matches the new model.", "no":"Replace ____ with is_north in plan$model_fit$fn, keeping prev_crates + promo + is_north and removing high_volume."}
::hint Check the exact column name created inside `build_features()`.
::hint The formula should read `crates_sold ~ prev_crates + promo + is_north`.
::solution
```r
# --- Setup ---
fp <- function(x) {
  b <- as.numeric(charToRaw(paste(deparse(x), collapse = "")))
  h <- 0
  for (v in b) h <- (h * 31 + v) %% 1000000007
  sprintf("%08x", h)
}
run_plan <- function(steps, cache = list()) {
  for (nm in names(steps)) {
    s <- steps[[nm]]
    dep_fps <- lapply(s$deps, function(d) cache[[d]]$fp)
    new_fp <- fp(list(s$fn, dep_fps))
    if (!is.null(cache[[nm]]) && identical(cache[[nm]]$fp, new_fp)) {
      cat("SKIP ", nm, "\n", sep = "")
      next
    }
    cat("RUN  ", nm, "\n", sep = "")
    dep_vals <- lapply(s$deps, function(d) cache[[d]]$val)
    cache[[nm]] <- list(val = do.call(s$fn, dep_vals), fp = new_fp)
  }
  cache
}
load_data <- function() {
  data.frame(
    region = c("North","North","South","South","North","South","North","South"),
    prev_crates = c(18, 22, 14, 16, 20, 25, 19, 21),
    promo = c(0, 1, 0, 1, 0, 1, 0, 1),
    crates_sold = c(20, 29, 15, 22, -4, 32, 21, 27)
  )
}
clean_data <- function(d) d[!is.na(d$crates_sold) & d$crates_sold > 0, ]
build_features <- function(d) {
  transform(d, is_north = as.integer(region == "North"),
            high_volume = as.integer(prev_crates >= 20))
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(m, digits = 1) {
  data.frame(actual = m$model$crates_sold, forecast = round(fitted(m), digits))
}
plan <- list(
  raw_orders     = list(fn = load_data,      deps = character()),
  clean_orders   = list(fn = clean_data,     deps = "raw_orders"),
  features       = list(fn = build_features, deps = "clean_orders"),
  model_fit      = list(fn = fit_model,      deps = "features"),
  forecast_table = list(fn = build_summary,  deps = "model_fit")
)

# --- Run ---
cache <- run_plan(plan)
plan$model_fit$fn <- function(features) {
  lm(crates_sold ~ prev_crates + promo + is_north, data = features)
}
cat("--- Run 2 (model edit) ---\n")
cache <- run_plan(plan, cache)
cache$forecast_table$val
```

=== step === concept
## Move the functions to R/functions.R

On your own computer, you do not have to write `fp()` or `run_plan()` yourself. Move your five pure functions into `R/functions.R` and switch `load_data()` to `read.csv(path)` so it reads real weekly order files instead of the 8-row sample table.

```r-static
# R/functions.R: five pure functions, one per pipeline target
load_data <- function(path) {
  read.csv(path)
}
clean_data <- function(raw_orders) {
  raw_orders[!is.na(raw_orders$crates_sold) & raw_orders$crates_sold > 0, ]
}
build_features <- function(clean_orders) {
  transform(
    clean_orders,
    is_north = as.integer(region == "North"),
    high_volume = as.integer(prev_crates >= 20)
  )
}
fit_model <- function(features) {
  lm(crates_sold ~ prev_crates + promo + high_volume, data = features)
}
build_summary <- function(model_fit, digits = 1) {
  data.frame(
    actual = model_fit$model$crates_sold,
    forecast = round(fitted(model_fit), digits)
  )
}
```

Each function still takes its input (a file path or upstream object) as an argument and returns one finished R object without hidden side effects.

=== step === concept
## Declare the graph in _targets.R

Next, declare the dependency graph once in a file named `_targets.R` at the root of your project using `tar_target()`.

```r-static
# _targets.R: track the CSV input plus the 5 pipeline targets
library(targets)
tar_source() # loads every script in R/

list(
  tar_target(raw_file, "data/weekly_orders.csv", format = "file"),
  tar_target(raw_orders, load_data(raw_file)),
  tar_target(clean_orders, clean_data(raw_orders)),
  tar_target(features, build_features(clean_orders)),
  tar_target(model_fit, fit_model(features)),
  tar_target(forecast_table, build_summary(model_fit, digits = 1))
)
```

`tar_source()` loads `R/functions.R` automatically, and ending `_targets.R` with `list(...)` returns the plan directly to `targets` (no `plan <-` assignment needed). Each `tar_target(name, command)` replaces our hand-written `deps = ...` strings: `targets` reads the command expression and sees that `clean_orders` mentions `raw_orders`, `features` mentions `clean_orders`, and so on.

Adding `format = "file"` on `raw_file` hashes the CSV file's contents too (without it, `targets` only hashes the filename text string, not the rows inside the CSV), so new weekly orders automatically invalidate all five downstream targets.

=== step === quiz
## Why add format = "file"?

Look at the first target in `_targets.R`: `tar_target(raw_file, "data/weekly_orders.csv", format = "file")`. Why is `format = "file"` needed on that line?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. With format set to file, targets hashes the contents inside the CSV file, so new weekly rows invalidate all five downstream targets.", "no":"Think about what the command expression itself is: just a quoted path string. Without format set to file, targets only checks whether that text string changed."}
- So `targets` hashes the CSV file contents instead of only the filename text string
- So `targets` automatically edits the CSV file to remove cancelled orders
- So `tar_source()` loads the CSV rows as R functions
::hint A quoted path like `"data/weekly_orders.csv"` looks identical even after new rows are saved inside the file.
::hint With `format = "file"`, `targets` watches the file on disk rather than only the text string naming it.

=== step === concept
## Checking and building with tar_outdated() and tar_make()

Once `_targets.R` is saved at the root of your project, check what is stale and run only invalidated steps from your R console:

```r-static
# Illustrative local console traces after _targets.R has already run once
library(targets)

# Thursday edit: change digits = 1 to digits = 0 in forecast_table
tar_outdated()
# [1] "forecast_table"
tar_make()
# skips raw_file + 4 upstream targets (raw_orders .. model_fit)
# + forecast_table dispatched
# forecast_table completed
# ended pipeline [1 completed, 5 skipped]

# Wednesday edit: change a rule inside build_features()
tar_outdated()
# [1] "features" "model_fit" "forecast_table"
```

- `tar_outdated()` returns the names of stale targets so you can tell whether a pending run faces a 0.5-minute wait (summary only) or a 32.5-minute wait (features, model, and summary) before running.
- `tar_make()` runs in a clean background R session so leftover objects in your console cannot sneak in.
- It saves every updated target inside a local storage folder named `_targets/`.
- It keeps code and outputs in sync when all inputs are tracked as targets, functions are deterministic (the same inputs always return the same output, with no unseeded randomness), and external files or databases are not mutated outside `targets`.

=== step === concept
## Reading outputs and visualizing the graph

After `tar_make()` finishes, two more commands let you inspect your results and graph status without recomputing a single step:

```r-static
# Inspect saved outputs and graph status from your R console
library(targets)
tar_read(forecast_table) # Load the saved forecast table from _targets/
tar_visnetwork()         # Draw the DAG colored by up-to-date vs outdated
```

- `tar_read(forecast_table)` retrieves the saved result from `_targets/` in milliseconds with zero rerunning.
- `tar_visnetwork()` (requires the `visNetwork` package) plots the dependency graph visually so you can spot stale downstream targets at a glance.

=== step === quiz
## Match each targets command to its job

Pair each command from your Thursday workflow with what it does.

::match {"gate":true, "prompt":"Match each command on the left with its job on the right.", "pairs":[["tar_outdated()","Lists stale targets before running anything"],["tar_make()","Skips clean targets and reruns only invalidated ones"],["tar_read(forecast_table)","Loads a saved result without rerunning the pipeline"],["tar_visnetwork()","Draws the dependency graph with current target status"]], "ok":"All four matched. Check with tar_outdated() or tar_visnetwork(), execute with tar_make(), and pull finished outputs with tar_read().", "no":"Read the function names literally: outdated previews stale work, make builds it, read fetches a stored object, and visnetwork draws the graph."}
::hint `make` executes the pipeline; `read` only loads an already-saved target.
::hint `visnetwork` builds a visual graph of target nodes and arrows.

=== step === quiz
## Fill in the targets workflow rule

Complete the summary sentence using the exact terms from this workflow.

::fill-blank {"gate":true, "prompt":"In a targets workflow, ___ compares fingerprints of code and inputs, ___ lists stale targets before a run, and ___ updates only invalidated steps and their dependents.","blanks":["content hashing","tar_outdated","tar_make"],"bank":["content hashing","tar_outdated","tar_make","file timestamps","tar_read"],"ok":"Exact match. Content hashing detects real changes, tar_outdated previews stale targets, and tar_make brings only the invalidated targets back in sync.","no":"Think about the order: first how changes are detected, second how you preview stale work, and third which command actually runs the pipeline."}
::hint `targets` does not rely on file-save timestamps to decide what changed.
::hint `tar_read` loads a finished output; it does not run stale targets.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [The targets R Package User Manual](https://books.ropensci.org/targets/)
- [targets Package Documentation (rOpenSci)](https://docs.ropensci.org/targets/)
- [targets on CRAN](https://cran.r-project.org/package=targets)
- [tar_make() Reference (rOpenSci)](https://docs.ropensci.org/targets/reference/tar_make.html)

=== step === complete
## You can now trace and build a reproducible pipeline

You can now trace a five-target dependency graph (`raw_orders -> clean_orders -> features -> model_fit -> forecast_table`) to predict which targets skip versus rerun after any upstream or downstream edit, and verify that exact invalidation behavior in live base R.

You can also structure a real `_targets.R` file with pure functions and `tar_target()`, using `tar_outdated()`, `tar_make()`, and `tar_read()` to keep code and outputs in sync when all inputs are tracked as targets, functions are deterministic, and external files or databases are not mutated outside `targets`.
