---
title: "Report-Ready Tables Lesson 1: Report-Ready Tables"
description: "Turn raw R data frames into clean report tables using scales, knitr::kable(), gt, and flextable, and pick the right table package for each output format."
catalog_blurb: "Turn raw data frames into clean, stakeholder-ready report tables."
post_type: "LESSON"
course_id: "da-tables"
course_title: "Report-Ready Tables in R"
course_lesson: "1"
course_total: "2"
course_landing: "Report-Tables-Course.html"
course_prev: ""
course_next: "Summary-Tables-and-Number-Formatting.html"
curriculum_id: "2.7.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Report-Ready Tables

<img src="www/lesson-scenes/Report-Tables-with-gt-and-flextable.webp" alt="A crumpled kraft-tan receipt slip peeling away to reveal a neatly ruled emerald-header ledger card with aligned charcoal data rows beside a small ochre-amber vault coin" class="lesson-scene-img">

Ten minutes before Oakridge Credit Union's quarterly board meeting, an analyst pastes the raw R printout of five branch loan totals into a slide deck. Harborview's `$4,622,500` appears as `4622500`, Midtown's `91.5%` on-time repayment rate appears as `0.915`, and the column headers read `branch_name` and `ontime_rate`.

There is no title stating which quarter the numbers cover and no note saying where they came from. Board members pause to count zeroes instead of discussing branch performance.

What four small fixes turn that raw printout into a table a board can read at a glance?

=== step === concept
## The Raw Printout Board Members Actually Saw

Here is the exact five-row `branches` data frame Oakridge's analyst printed in R. Click Run to inspect the raw console output yourself.

```r
# Build and print Oakridge Credit Union Q1 loan data as a raw data frame
branches <- data.frame(
  branch_name = c("Downtown", "Eastside", "Harborview", "Midtown", "Northgate"),
  loans_issued = c(142, 98, 215, 76, 164),
  portfolio_usd = c(2845000, 1764000, 4622500, 1292000, 3362000),
  ontime_rate = c(0.964, 0.942, 0.978, 0.915, 0.953)
)
print(branches)
#>   branch_name loans_issued portfolio_usd ontime_rate
#> 1    Downtown          142       2845000       0.964
#> 2    Eastside           98       1764000       0.942
#> 3  Harborview          215       4622500       0.978
#> 4     Midtown           76       1292000       0.915
#> 5   Northgate          164       3362000       0.953
```

That printout is great while you are checking data types or hunting for missing values. It breaks down the moment someone outside R has to read it quickly: every dollar figure like `4622500` is a wall of digits, every percentage like `0.915` looks like a raw decimal, and the row numbers `1` through `5` add clutter.

=== step === concept
## Four Fixes Between Raw Output and a Report Table

Compare Oakridge's raw console printout on the left with a finished **report table** on the right. Four targeted fixes solve every problem the board hit without changing a single underlying number.

<img src="www/lesson-diagrams/Report-Tables-with-gt-and-flextable/four-defects-anatomy.svg" alt="Comparison of Oakridge Credit Union raw console output against a styled report table with four numbered presentation fixes" class="lesson-diagram">

1. **Title and subtitle:** Name what the table measures and the reporting period (`Q1 Branch Loan Portfolio`, `Oakridge Credit Union, Jan to Mar 2026`).
2. **Human column labels:** Replace programmer variable names like `portfolio_usd` and `ontime_rate` with plain English headers such as `Portfolio Value` and `On-Time Rate`.
3. **Formatted, aligned numbers:** Add dollar signs, commas, and percent signs, and align text left while numbers align right so place values line up vertically.
4. **Source note:** Add a short footnote at the bottom crediting where the numbers came from and when they were pulled.

=== step === quiz
## Spot the Presentation Defects

Which of the items below are **presentation defects** in Oakridge's raw `branches` printout? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Unformatted numbers like 4622500 and raw variable names like ontime_rate slow readers down without changing the underlying data.", "no":"Look for things that make the numbers harder for a board member to read, not the size or sorting of the dataset itself."}
- Printing `portfolio_usd` as `4622500` with no dollar sign or commas
- Having only 5 rows instead of 500 rows
- Showing `ontime_rate` as `0.915` under an underscore-separated variable name
- Listing the branches in alphabetical order
::hint Ask which items force a reader to decode symbols, units, or programmer names.
::hint Row count and alphabetical order are data choices, not formatting defects.

=== step === widget
## Compare Raw Print and Report Table

Toggle between **Raw print** and **Report table** below to feel how quickly your eye finds Harborview's portfolio value and Midtown's repayment rate on the same five Oakridge rows.

This preview demonstrates three of the four fixes at once (title, formatted right-aligned numbers, and source note) while reusing short column labels across both views. Your R code will replace raw names like `portfolio_usd` with human headers too.

::widget styled-table {"cols":["Branch","Loans","Portfolio","On-Time"],"rows":[["Downtown",142,2845000,0.964],["Eastside",98,1764000,0.942],["Harborview",215,4622500,0.978],["Midtown",76,1292000,0.915],["Northgate",164,3362000,0.953]],"formats":{"Loans":"comma","Portfolio":"dollar","On-Time":"pct"},"title":"Q1 Branch Loan Portfolio","note":"Source: Oakridge core lending ledger, Q1 2026."}

Notice how right-aligning the formatted dollars puts the millions digit of `$4,622,500` directly above `$1,292,000`, so magnitude jumps out before you read a single word.

=== step === concept
## Format Dollars With scales::label_dollar()

Now that you have seen the finished preview, let us write the R code behind Fix 3 (number formatting), starting with Oakridge's dollar values. (Here `scales::` uses `package::function()` notation to name the package a function comes from, and `suppressPackageStartupMessages()` simply hides package startup notes.)

First save `label_dollar()` to a name and call it on one branch value, then use the chained shortcut across all five branches.

```r
# Save label_dollar() as a helper, then call it directly on all five branches
suppressPackageStartupMessages(library(scales))

fmt_usd <- label_dollar()
fmt_usd(2845000)

portfolio_usd <- c(2845000, 1764000, 4622500, 1292000, 3362000)
label_dollar()(portfolio_usd)
#> [1] "$2,845,000"
#> [1] "$2,845,000" "$1,764,000" "$4,622,500" "$1,292,000" "$3,362,000"
```

Downtown's single number prints as `"$2,845,000"`, and the second line formats all five branch balances in order from Downtown's `"$2,845,000"` through Northgate's `"$3,362,000"`. Across all five branches, balances range from Midtown's `"$1,292,000"` to Harborview's `"$4,622,500"`.

That works because `label_dollar()` is a **formatter factory**: calling it returns a reusable formatting function instead of formatting a number immediately. The double parentheses `label_dollar()(x)` pass `x` straight into that returned function, producing quoted character text rather than raw numbers.

=== step === concept
## Format Counts and Percents With scales

Two more `scales` formatter factories handle counts and repayment rates: `label_comma()` and `label_percent()`.

Oakridge's loan counts are all under 1,000, so we test `1250` beside `142` to make the comma visible, then compare default `label_percent()` against `accuracy = 0.1` on Midtown's `0.915` and all five branch rates.

```r
# Format counts with commas and proportions as percentages
suppressPackageStartupMessages(library(scales))

ontime_rate <- c(0.964, 0.942, 0.978, 0.915, 0.953)

label_comma()(c(142, 1250))
label_percent()(0.915)
label_percent(accuracy = 0.1)(ontime_rate)
#> [1] "142"   "1,250"
#> [1] "92%"
#> [1] "96.4%" "94.2%" "97.8%" "91.5%" "95.3%"
```

Notice how `142` stays `"142"` while `1250` gains a comma as `"1,250"`. Default `label_percent()` rounds `0.915` to `"92%"`, whereas `accuracy = 0.1` preserves tenths so Midtown prints `"91.5%"` and the five branches range from `"91.5%"` to `"97.8%"`.

=== step === quiz
## Predict What label_percent() Returns

Before running it, predict what this line prints for Eastside's `0.942` repayment rate. (The `scales::` prefix uses `package::function()` notation to call `label_percent()` directly from `scales`.)

::predict {"correct":2, "gate":true, "code":"scales::label_percent(accuracy = 0.1)(0.942)", "ok":"Correct! label_percent() multiplies 0.942 by 100 automatically, and accuracy = 0.1 keeps one decimal place so it prints \"94.2%\".", "no":"Remember two details: label_percent() multiplies a 0-to-1 proportion by 100, and accuracy = 0.1 fixes the precision at tenths of a percent rather than rounding to \"94%\"."}
- `"0.9%"`
- `"94.2%"`
- `"94%"`
- `"0.942%"`
::hint Multiply 0.942 by 100 first, then attach the percent sign.
::hint Setting accuracy = 0.1 prevents rounding down to the nearest whole percent.

=== step === concept
## Keep Raw Numbers Separate From Display Text

Because `scales` returns text strings, running `sum()` or `mean()` after formatting will fail. Always finish your math on the raw numeric `branches` frame first, then build a display copy such as `branches_fmt` for the report.

```r
# Total the raw numeric portfolio first, then create a formatted display copy
suppressPackageStartupMessages(library(scales))

branches <- data.frame(
  branch_name = c("Downtown", "Eastside", "Harborview", "Midtown", "Northgate"),
  loans_issued = c(142, 98, 215, 76, 164),
  portfolio_usd = c(2845000, 1764000, 4622500, 1292000, 3362000),
  ontime_rate = c(0.964, 0.942, 0.978, 0.915, 0.953)
)

total_portfolio <- sum(branches$portfolio_usd)
label_dollar()(total_portfolio)

branches_fmt <- data.frame(
  branch_name = branches$branch_name,
  loans_issued = label_comma()(branches$loans_issued),
  portfolio_usd = label_dollar()(branches$portfolio_usd),
  ontime_rate = label_percent(accuracy = 0.1)(branches$ontime_rate)
)
sapply(branches_fmt, class)
#> [1] "$13,885,500"
#>   branch_name  loans_issued portfolio_usd   ontime_rate 
#>   "character"   "character"   "character"   "character"
```

Oakridge's five branches total $13,885,500, calculated safely before formatting turned the columns into text. Next, `sapply(branches_fmt, class)` checks the data type of every column at once and confirms all four display columns are now `"character"`, while `branches` still holds clean numbers. (You can also run the same conversions inside a `dplyr` `mutate()` step.)

=== step === concept
## Print a Clean Markdown Table With knitr::kable()

When you need a quick, lightweight report table right in plain-text report tools like R Markdown and Quarto, or in the R console, pass `branches_fmt` to `knitr::kable()`. Three arguments handle labels, alignment, and a title in one call:

- `col.names` takes a character vector of human-readable headers matching the number of columns.
- `align` takes `"l"` (left), `"c"` (center), or `"r"` (right) for each column, written either as `c("l", "r", "r", "r")` or the shorthand `"lrrr"`.
- `caption` places a title line directly above the column headers.

```r
# Render Oakridge formatted loan data as a Markdown table with knitr::kable()
suppressPackageStartupMessages(library(scales))
suppressPackageStartupMessages(library(knitr))

branches <- data.frame(
  branch_name = c("Downtown", "Eastside", "Harborview", "Midtown", "Northgate"),
  loans_issued = c(142, 98, 215, 76, 164),
  portfolio_usd = c(2845000, 1764000, 4622500, 1292000, 3362000),
  ontime_rate = c(0.964, 0.942, 0.978, 0.915, 0.953)
)

branches_fmt <- data.frame(
  branch_name = branches$branch_name,
  loans_issued = label_comma()(branches$loans_issued),
  portfolio_usd = label_dollar()(branches$portfolio_usd),
  ontime_rate = label_percent(accuracy = 0.1)(branches$ontime_rate)
)

kable(branches_fmt,
  col.names = c("Branch", "Loans Issued", "Portfolio Value", "On-Time Rate"),
  align = c("l", "r", "r", "r"),
  caption = "Q1 Branch Loan Portfolio, Oakridge Credit Union")
#> 
#> 
#> Table: Q1 Branch Loan Portfolio, Oakridge Credit Union
#> 
#> |Branch     | Loans Issued| Portfolio Value| On-Time Rate|
#> |:----------|------------:|---------------:|------------:|
#> |Downtown   |          142|      $2,845,000|        96.4%|
#> |Eastside   |           98|      $1,764,000|        94.2%|
#> |Harborview |          215|      $4,622,500|        97.8%|
#> |Midtown    |           76|      $1,292,000|        91.5%|
#> |Northgate  |          164|      $3,362,000|        95.3%|
```

Look at the dashes under the header row: `:---` aligns `Branch` left, while `---:` aligns all three numeric columns right. It also drops the `1` through `5` row numbers automatically.

If you ever pass raw numeric columns straight into `kable()`, set `digits = 2` to round every numeric column at once. Plain Markdown `kable()` has no footnote argument, so add your source note as a short line right below the table in your document.

=== step === quiz
## Match Each Helper to Its Formatting Job

Pair each function or argument on the left with the exact change it makes to Oakridge's table.

::match {"gate":true, "prompt":"Match each R tool or argument to what it fixes.", "pairs":[["label_dollar()","Turns 2845000 into \"$2,845,000\""],["label_percent(accuracy = 0.1)","Turns 0.915 into \"91.5%\""],["col.names","Replaces portfolio_usd with \"Portfolio Value\""],["align = c(\"l\", \"r\", \"r\", \"r\")","Keeps text left and numbers right"]],"ok":"Clean match! scales formats the values inside each vector, and kable() handles human labels and column alignment.", "no":"Separate the job of formatting values (scales functions) from labeling and aligning columns (kable() arguments)."}
::hint Which two names come from scales and change raw numbers into strings?
::hint col.names renames headers, while align controls left or right placement.

=== step === tryit
## Try It: Finish the Oakridge kable() Table

Complete the two `____` blanks below to finish the board-ready Markdown table:

1. Format `branches$portfolio_usd` as whole dollars using the `scales` dollar formatter factory.
2. Align the branch name column left and all three numeric columns right inside `kable()`.

Press Run to inspect your formatted Markdown table, then click Check.

```r
# Format loan amounts as dollars and align the report table
suppressPackageStartupMessages(library(scales))
suppressPackageStartupMessages(library(knitr))

branches <- data.frame(
  branch_name = c("Downtown", "Eastside", "Harborview", "Midtown", "Northgate"),
  loans_issued = c(142, 98, 215, 76, 164),
  portfolio_usd = c(2845000, 1764000, 4622500, 1292000, 3362000),
  ontime_rate = c(0.964, 0.942, 0.978, 0.915, 0.953)
)

branches_fmt <- data.frame(
  branch_name = branches$branch_name,
  loans_issued = label_comma()(branches$loans_issued),
  portfolio_usd = ____,
  ontime_rate = label_percent(accuracy = 0.1)(branches$ontime_rate)
)

kable(branches_fmt,
  col.names = c("Branch", "Loans Issued", "Portfolio Value", "On-Time Rate"),
  align = ____,
  caption = "Q1 Branch Loan Portfolio, Oakridge Credit Union")
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*branches_fmt[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*branches_fmt[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*branches_fmt[ \\t]*(?:<-|=)[ \\t]*data\\.frame[ \\t]*[(](?:(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\bportfolio_usd[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*,)*(?:[ \\t\\n]|#[^\\n]*\\n)*\\bportfolio_usd[ \\t\\n]*=[ \\t\\n]*(?:scales::)?label_dollar[ \\t]*[(][ \\t\\n]*(?:(?:accuracy[ \\t]*=[ \\t]*1(?:L|\\.0+)?(?![.\\d])|prefix[ \\t]*=[ \\t]*(?:\"[\\$]\"|'\\$')|big\\.mark[ \\t]*=[ \\t]*(?:\",\"|','))(?:[ \\t\\n]*,[ \\t\\n]*(?:accuracy[ \\t]*=[ \\t]*1(?:L|\\.0+)?(?![.\\d])|prefix[ \\t]*=[ \\t]*(?:\"[\\$]\"|'\\$')|big\\.mark[ \\t]*=[ \\t]*(?:\",\"|','))){0,2}[ \\t\\n]*)?[)][ \\t]*[(][ \\t]*branches\\$portfolio_usd[ \\t]*[)](?:[ \\t\\n]|#[^\\n]*\\n)*(?:[)]|,(?:(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\bportfolio_usd[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*,)*(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\bportfolio_usd[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*[)]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:knitr::)?kable[ \\t]*[(](?:[ \\t\\n]|#[^\\n]*\\n)*(?:x[ \\t]*=[ \\t]*)?branches_fmt(?:[ \\t\\n]|#[^\\n]*\\n)*,(?:(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\balign[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*,)*(?:[ \\t\\n]|#[^\\n]*\\n)*\\balign[ \\t\\n]*=[ \\t\\n]*(?:c[ \\t\\n]*[(][ \\t\\n]*(?:\"l\"|'l')[ \\t\\n]*,[ \\t\\n]*(?:\"r\"|'r')[ \\t\\n]*,[ \\t\\n]*(?:\"r\"|'r')[ \\t\\n]*,[ \\t\\n]*(?:\"r\"|'r')[ \\t\\n]*[)]|(?:\"lrrr\"|'lrrr'))(?:[ \\t\\n]|#[^\\n]*\\n)*(?:[)]|,(?:(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\balign[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*,)*(?!(?:[ \\t\\n]|#[^\\n]*\\n)*\\balign[ \\t\\n]*=)(?:[^#\"'(),]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*|[(](?:[^#\"'()]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*)*[)])*[)]))[\\s\\S]*$", "gate": true, "ok": "Nice work! You formatted the dollar column with label_dollar() and right-aligned all three numeric columns so the table scans cleanly.", "no":"Double-check both blanks: use label_dollar()(branches$portfolio_usd) with both pairs of parentheses, and align text left and numbers right with c(\"l\", \"r\", \"r\", \"r\") or \"lrrr\"."}
::hint Remember label_dollar() returns a function, so pass (branches$portfolio_usd) immediately after the empty parentheses.
::hint In kable(), align takes one letter per column: "l" for Branch, then "r" for Loans Issued, Portfolio Value, and On-Time Rate.
::solution
```r
# Format loan amounts as dollars and align the report table
suppressPackageStartupMessages(library(scales))
suppressPackageStartupMessages(library(knitr))

branches <- data.frame(
  branch_name = c("Downtown", "Eastside", "Harborview", "Midtown", "Northgate"),
  loans_issued = c(142, 98, 215, 76, 164),
  portfolio_usd = c(2845000, 1764000, 4622500, 1292000, 3362000),
  ontime_rate = c(0.964, 0.942, 0.978, 0.915, 0.953)
)

branches_fmt <- data.frame(
  branch_name = branches$branch_name,
  loans_issued = label_comma()(branches$loans_issued),
  portfolio_usd = label_dollar()(branches$portfolio_usd),
  ontime_rate = label_percent(accuracy = 0.1)(branches$ontime_rate)
)

kable(branches_fmt,
  col.names = c("Branch", "Loans Issued", "Portfolio Value", "On-Time Rate"),
  align = c("l", "r", "r", "r"),
  caption = "Q1 Branch Loan Portfolio, Oakridge Credit Union")
#> 
#> 
#> Table: Q1 Branch Loan Portfolio, Oakridge Credit Union
#> 
#> |Branch     | Loans Issued| Portfolio Value| On-Time Rate|
#> |:----------|------------:|---------------:|------------:|
#> |Downtown   |          142|      $2,845,000|        96.4%|
#> |Eastside   |           98|      $1,764,000|        94.2%|
#> |Harborview |          215|      $4,622,500|        97.8%|
#> |Midtown    |           76|      $1,292,000|        91.5%|
#> |Northgate  |          164|      $3,362,000|        95.3%|
```

=== step === concept
## Build the Table Shell With gt

When a table goes into an HTML dashboard, Quarto report, or PDF board packet, plain Markdown runs out of styling tools: no subtitle, no built-in footnote, and converting numbers to text early blocks later calculations. The `gt` package ("grammar of tables") pipes styling layers directly onto your raw numeric `branches` frame.

Because `gt` outputs styled HTML instead of plain console text, run this snippet in RStudio or Quarto. It renders a bold title and subtitle bar at the top, clean horizontal rules, and a muted footnote below.

```r-static
# Build the gt table shell: title, human labels, and source note (run locally)
library(gt)

branches |>
  gt() |>
  tab_header(
    title = "Q1 Branch Loan Portfolio",
    subtitle = "Oakridge Credit Union, Jan to Mar 2026"
  ) |>
  cols_label(
    branch_name = "Branch",
    loans_issued = "Loans Issued",
    portfolio_usd = "Portfolio Value",
    ontime_rate = "On-Time Rate"
  ) |>
  tab_source_note("Source: Oakridge core lending ledger, Q1 2026.")
```

- `gt()` wraps `branches` in a table object without altering your numbers.
- `tab_header()` adds the bold `title` and smaller `subtitle` at the top (Fix 1).
- `cols_label()` swaps raw column names for plain English headers (Fix 2).
- `tab_source_note()` attaches the footnote below the bottom rule (Fix 4).

Numeric columns stay raw in this shell until the next slide adds `fmt_currency()` and `fmt_percent()`.

=== step === concept
## Format Numbers in gt Without Breaking Math

With the shell in place, add `fmt_currency()` and `fmt_percent()` for Fix 3. Run locally in RStudio or Quarto, the full pipeline renders the title and subtitle bar at top, clean horizontal rules, right-aligned `$2,845,000` and `96.4%`, and a muted footnote below.

```r-static
# Extend the gt pipeline with display-only number formatting (run locally)
library(gt)

branches |>
  gt() |>
  tab_header(
    title = "Q1 Branch Loan Portfolio",
    subtitle = "Oakridge Credit Union, Jan to Mar 2026"
  ) |>
  cols_label(
    branch_name = "Branch",
    loans_issued = "Loans Issued",
    portfolio_usd = "Portfolio Value",
    ontime_rate = "On-Time Rate"
  ) |>
  fmt_currency(columns = portfolio_usd, currency = "USD", decimals = 0) |>
  fmt_percent(columns = ontime_rate, decimals = 1) |>
  tab_source_note("Source: Oakridge core lending ledger, Q1 2026.")
```

- `fmt_currency()` adds `$` and commas (`currency = "USD"`, `decimals = 0`) using the unquoted column name `portfolio_usd`.
- `fmt_percent()` multiplies proportions by 100 and formats to `decimals = 1`.
- Underlying column values inside the `gt` object stay **numeric**, unlike `scales`, which turns them into character text. That avoids making a separate text copy like `branches_fmt`, though you still run `sum()` or `mean()` on `branches` itself rather than on the `gt` object.
- If loan counts ever climb past 999, add `fmt_number(columns = loans_issued, decimals = 0)` for thousands commas.

=== step === quiz
## Order the gt Table Pipeline

Put these four stages of Oakridge's `gt` pipeline in top-to-bottom reading order, starting with turning the raw data frame into a table object and ending with the footnote.

::reorder {"gate":true, "prompt":"Drag the stages into order from data input to bottom footnote.", "ok":"Spot on! gt() must come first to create the table object. After that, gt actually accepts independent styling layers in any order, though top-to-bottom makes your code easy to read.", "no":"Start by wrapping branches with gt(), then move down the finished table: title, headers and formatted numbers, and finally the source note."}
- Start with `branches |> gt()` to create the table object
- Add `tab_header()` for the title and subtitle
- Apply `cols_label()`, `fmt_currency()`, and `fmt_percent()` to the columns
- Close with `tab_source_note()` for the ledger and quarter
::hint Only one line turns the raw data frame into a gt table object, so it must come first.
::hint Follow the eye down the printed table: heading first, body next, footnote last.

=== step === concept
## Editable Word and PowerPoint Tables: flextable

Now imagine Oakridge's CFO asks for the same Q1 table inside an editable Word memo (`.docx`) or a PowerPoint slide deck (`.pptx`). While `gt` shines in HTML, Quarto, and PDF, `flextable` builds native Microsoft Office tables whose text and numbers stay editable after export.

Like `gt`, `flextable` outputs rich Office objects rather than console text, so run this snippet locally in RStudio or Quarto. This minimal snippet focuses on headers and `autofit()`, leaving numeric columns unformatted until the next slide. In Word or PowerPoint, teams add titles and source notes either in the document text or with `flextable`'s caption and footer helpers.

```r-static
# Build an editable Word or PowerPoint table shell with flextable (run locally)
library(flextable)

flextable(branches) |>
  set_header_labels(
    branch_name = "Branch",
    loans_issued = "Loans Issued",
    portfolio_usd = "Portfolio Value",
    ontime_rate = "On-Time Rate"
  ) |>
  autofit()
```

- `flextable()` wraps the raw data frame in a Word- and PowerPoint-ready table object.
- `set_header_labels()` maps each raw column name to a human header, just like `cols_label()` in `gt`.
- `autofit()` widens columns automatically so headers and numbers do not wrap awkwardly in Word or slides.

=== step === concept
## Formatting Dollars and Counts in flextable

Use `colformat_double()` to format numeric columns without converting them to character text. R stores plain numbers like `142` and `2845000` as decimal-capable `double` values by default, so Downtown's `portfolio_usd` stays numeric while displaying as `"$2,845,000"`.

```r-static
# Format dollar amounts with colformat_double() (run locally)
library(flextable)

flextable(branches) |>
  set_header_labels(
    branch_name = "Branch",
    loans_issued = "Loans Issued",
    portfolio_usd = "Portfolio Value",
    ontime_rate = "On-Time Rate"
  ) |>
  colformat_double(
    j = "portfolio_usd",
    prefix = "$",
    big.mark = ",",
    digits = 0
  ) |>
  autofit()
```

- `j = "portfolio_usd"` picks the column using a **quoted** name (unlike `gt`'s unquoted `portfolio_usd`).
- `prefix = "$"` puts a dollar sign before each number, `big.mark = ","` adds the thousands separator, and `digits = 0` rounds to whole dollars.
- For counts past `999` stored as plain `double` numbers (like `loans_issued`), pass `big.mark = ","` and `digits = 0` without `prefix = "$"`.
- For true R integer columns created with `L` (such as `142L` or `as.integer()`), use `colformat_int()`.

=== step === concept
## Formatting Percentages in flextable

Unlike `gt::fmt_percent()`, `flextable` does not auto-multiply decimal rates by `100`. Copy `branches` to `branches_pct` and multiply `ontime_rate` by `100` first to keep the raw frame intact.

```r-static
# Multiply decimal rates by 100, then format with colformat_double() (run locally)
library(flextable)

branches_pct <- branches
branches_pct$ontime_rate <- branches_pct$ontime_rate * 100

flextable(branches_pct) |>
  set_header_labels(
    branch_name = "Branch",
    loans_issued = "Loans Issued",
    portfolio_usd = "Portfolio Value",
    ontime_rate = "On-Time Rate"
  ) |>
  colformat_double(
    j = "ontime_rate",
    suffix = "%",
    digits = 1
  ) |>
  autofit()
```

- `suffix = "%"` places a percent sign after each number, and `digits = 1` keeps one decimal place.
- Downtown's scaled `96.4` renders as `"96.4%"` while `branches$ontime_rate` stays `0.964` in the raw data frame.

=== step === quiz
## Quick Check: gt vs flextable Formatting

You have a decimal column `ontime_rate` (`0.964`) in a data frame and want to format it as `96.4%` in `flextable`. Which step is different from `gt::fmt_percent()`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: flextable takes a quoted column name (j = \"ontime_rate\") and expects values already multiplied by 100 before adding suffix = \"%\".", "no":"Compare how gt::fmt_percent() handles unquoted column names and 0.964 decimals versus flextable::colformat_double()."}
- `flextable` automatically multiplies `0.964` by `100` for you
- You multiply by `100` first and pass a quoted column name to `j =`
- `flextable` turns `ontime_rate` into character text before displaying it
::hint Check both the value scale (0.964 vs 96.4) and whether the column name needs quotes.

=== step === concept
## Choose the Right Table Package for the Output

You do not need to force one package to do every job. Pick the tool that matches where your reader will actually open the table.

<img src="www/lesson-diagrams/Report-Tables-with-gt-and-flextable/table-tool-decision.svg" alt="Decision map matching HTML, Quarto, or PDF to gt; Word or PowerPoint to flextable; and Markdown or console output to knitr::kable()" class="lesson-diagram">

All three packages help you fix those four presentation defects. Start with `knitr::kable()` plus `scales` when plain text is enough, switch to `gt` for polished web or PDF reports, and switch to `flextable` whenever stakeholders ask for editable Word or PowerPoint files.

=== step === quiz
## Match Each Target to Its Table Package

Fill in the three blanks with the R table tool built for each destination.

::fill-blank {"gate":true, "prompt":"Use ___ for polished HTML, Quarto, or PDF reports, ___ for editable Word or PowerPoint decks, and ___ for lightweight Markdown notes.", "blanks":["gt","flextable","kable"], "bank":["gt","flextable","kable","scales","dplyr"], "ok":"Exactly right! Match the package to the file your reader opens, and keep scales for formatting standalone vectors or kable() columns.", "no":"Check the three delivery targets: web/PDF uses the grammar-of-tables package, Office documents use the editable Office package, and plain Markdown uses knitr's helper."}
::hint scales formats numbers and dplyr transforms rows; neither renders a report table by itself.
::hint Remember which package includes autofit() specifically for Word and PowerPoint slides.

=== step === quiz
## Board Memo Check: Order and Tool

Oakridge's board chair asks for an **editable Word memo** containing the Q1 loan table, and wants the total portfolio dollars double-checked before the memo goes out. Which workflow avoids both formatting errors and broken exports?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct! Summing raw numeric data first prevents text-type errors, and flextable produces a native editable table inside Word.", "no":"Two traps show up here: formatting numbers with scales turns them into character strings that sum() cannot add, and Word memos need editable Office tables from flextable."}
- Format `portfolio_usd` with `label_dollar()`, call `sum()` on the formatted column, then export with `gt`
- Compute `sum(branches$portfolio_usd)` on the raw numeric frame, then build the Word table with `flextable`
- Format the numbers with `scales`, then export with `knitr::kable()` to keep `autofit()` working in Word
::hint Check whether you can run sum() after converting numbers to "$2,845,000" strings.
::hint Which package targets editable .docx files with autofit()?

=== step === concept
## References

::prose-only the sources are text, not a visual

- [gt Package Documentation (Posit)](https://gt.rstudio.com/)
- [Using the flextable R package (David Gohel)](https://ardata-fr.github.io/flextable-book/)
- [scales: Scale Functions for Visualization](https://scales.r-lib.org/)
- [knitr: Elegant, Flexible, and Fast Dynamic Report Generation](https://yihui.org/knitr/)
- [R Markdown Cookbook: The function knitr::kable()](https://bookdown.org/yihui/rmarkdown-cookbook/kable.html)

=== step === complete
## Well Done

You turned Oakridge Credit Union's raw five-row printout into a readable report table by fixing all four presentation defects: title and subtitle, human column labels, formatted right-aligned numbers, and a source note. You can format columns live with `scales` and `knitr::kable()`, read layered `gt` and `flextable` pipelines, and pick the right table package for HTML/PDF, Word/PowerPoint, or lightweight Markdown.
