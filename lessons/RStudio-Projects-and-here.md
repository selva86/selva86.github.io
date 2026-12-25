---
title: "R Foundations Lesson 1: RStudio Projects and here"
description: "Learn why setwd() and desktop paths break across computers, organize an .Rproj folder, and build portable paths with file.path() and here::here()."
post_type: "LESSON"
course_id: "nr-workflow"
course_title: "R Foundations: Reproducible Workflow"
course_lesson: "1"
course_total: "4"
course_landing: "R-Foundations-Workflow-Course.html"
course_prev: ""
course_next: "Reproducibility-with-renv-and-git.html"
curriculum_id: "1.8.1"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "13"
catalog_blurb: "Share R projects that run on every machine without broken paths."
---

=== step === cover
## RStudio Projects and here

<img src="www/lesson-scenes/RStudio-Projects-and-here.svg" alt="Broken path between a Windows laptop and a Mac laptop beneath an RStudio Project folder" class="lesson-scene-img">

Nora tracks Saturday sales at the Maple Street Farmers Market on a Windows laptop. Each week she logs stall sales (units and price) in `market_sales.csv`, checks it in R, and sends the folder to Devon, who uses a Mac.

On Nora's laptop, her script runs cleanly from top to bottom. On Devon's laptop, line 1 stops immediately with an error because Nora's script points to a folder on her own desktop, and his computer uses a different folder layout and slash direction.

How do you organize an R project and write its file paths so the exact same script runs cleanly on every teammate's laptop and from any subfolder?

=== step === concept
## Why Hardcoded Paths Break

Look at the first two lines of Nora's script:

```r-static
# Fragile Windows-only lines (shown as an example, do not run)
setwd("C:/Users/nora/Desktop/market")
sales <- read.csv("C:\\Users\\nora\\Desktop\\market\\market_sales.csv")
```

Those lines fail on Devon's Mac because they are hardcoded to one person's computer (a fixed desktop path typed directly into your script). There is no `C:/` drive or `nora` user folder on his Mac, so R stops immediately, and even Nora's next laptop breaks the same lines if her folder moves.

Line 2 also doubles each backslash (`\\`); we unpack why slashes behave that way on the next slide.

Calling `setwd()` (short for "set working directory") adds a second hidden trap. It silently changes R's active folder for every script run later in the same session, leaving the next script looking in the wrong folder.

A full address starting from a drive or root folder (like `C:/` on Windows or `/` on Mac; for example, `/Users/devon`) is called an **absolute path**. The single folder R looks inside when given a short filename is the **working directory**.

=== step === concept
## Why Windows Slashes Trip Up R

Notice how Nora's line 1 used `/` while line 2 used doubled `\\`: Windows, Mac, and Linux do not share the same folder slash. Windows File Explorer displays backslashes (`\`), while Mac and Linux use forward slashes (`/`).

If you paste a Windows folder snippet like `"Users\nora"` straight into R, things go wrong at `\n`. R reads `\` followed by `n` as a line break instead of a slash and the letter `n`, splitting `"Users\nora"` across two lines (`Users` then `ora`). Doubled `\\` and forward `/` stay intact.

```r-static
# Compare an escape code, doubled backslashes, and forward slashes
"Users\nora"     # \n starts a new line (Users, then ora)
"Users\\nora"    # \\ writes one literal backslash
"Users/nora"     # / works in R on Windows, Mac, and Linux
```

Codes like `\n` are called **escape characters**: a backslash tells R to combine `\` with the next character as a special code (such as `\n` for a new line) instead of plain text, so a literal backslash must be doubled as `\\`.

Even though Windows displays backslashes (`\`), R accepts forward slashes (`/`) on Windows too. Using `/` lets one path string work identically on Windows, Mac, and Linux.

=== step === concept
## Relative Paths and Your Working Directory

Forward slashes fix the slash mismatch; to drop Nora's personal desktop prefix too, write a **relative path** that starts inside a shared project folder, such as `"data/raw/market_sales.csv"` (where `data/raw/` holds untouched original files).

| Path type | Example | Works on Devon's Mac? |
| --- | --- | --- |
| Absolute path | `"C:/Users/nora/Desktop/market/market_sales.csv"` | No, tied to Nora's drive and username |
| Relative path | `"data/raw/market_sales.csv"` | Yes, once both teammates open the shared folder |

In RStudio, call `getwd()` (short for "get working directory") to check R's active folder on your own laptop. Printing your personal folder path with `getwd()` is normal and safe; just do not paste it into your script.

=== step === quiz
## Spot the Fragile Line

Which of these lines will break when Devon opens Nora's script on a Mac? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Right! Both lines hardcode Nora's Windows drive and username, and setwd() changes the session's folder.", "no":"Look for lines that name a personal Windows drive or user folder instead of a short path inside the shared folder."}
- `setwd("C:/Users/nora/Desktop/market")`
- `read.csv("C:\\Users\\nora\\Desktop\\market\\market_sales.csv")`
- `read.csv("data/raw/market_sales.csv")`
- `mean(sales$units)`
::hint Ask which lines mention a folder that only exists on Nora's Windows laptop.
::hint A relative path like `"data/raw/market_sales.csv"` works once both teammates share the same project folder.

=== step === concept
## Check a Path Without Opening It

Now test Nora's hardcoded path in R to see what Devon's Mac hits without opening any files. You can test whether a path exists on your computer with `file.exists()`, and peel off the final segment of any path (a filename or the last folder name) with `basename()`.

Throughout this lesson, we print `basename()` instead of full computer paths so output matches on every reader's screen:

```r
# Check whether a hardcoded desktop path exists on this machine
nora_path <- "C:/Users/nora/Desktop/market/market_sales.csv"
file.exists(nora_path)
#> [1] FALSE
basename(nora_path)
#> [1] "market_sales.csv"
```

`file.exists()` returns `FALSE` because this computer has no `C:/Users/nora/Desktop/market/` folder. `basename()` peels off `"market_sales.csv"` so you can verify the target filename without printing a personal folder prefix.

=== step === concept
## Anchor Everything in an RStudio Project

Instead of calling `setwd()`, put every file for one analysis inside a single self-contained folder and mark its top-level folder (called the **project root**) with an **RStudio Project** (`.Rproj`) file:

<img src="www/lesson-diagrams/RStudio-Projects-and-here/project-folder-tree.svg" alt="Folder tree of the farmers_market RStudio Project showing the .Rproj root marker and clean subfolders" class="lesson-diagram">

Nora organizes her shared project folder as `farmers_market/` (replacing her old `market` desktop folder) with four clean subfolders: untouched originals in `data/raw/`, scripts in `R/`, generated exports in `output/`, and summary report scripts in `reports/`.

=== step === concept
## Create and Open a Project in RStudio

Setting up and opening `farmers_market.Rproj` takes two quick steps:

- **Create the marker once:** In RStudio, open **File**, then **New Project**, then **New Directory**, then **New Project** (or pick **Existing Directory** if the folder already exists). RStudio drops a small plain-text `farmers_market.Rproj` file at the top of the folder.
- **Open from the marker:** Whenever you or Devon double-click `farmers_market.Rproj`, RStudio opens a clean window with `farmers_market/` already set as the working directory, keeping the whole folder portable across laptops.

=== step === quiz
## Match Each File to Its Home

Match each file from the Maple Street Farmers Market project to its right location inside `farmers_market/`.

::match {"gate":true, "prompt":"Connect each project file to its folder.", "pairs":[["farmers_market.Rproj","Project root folder"],["market_sales.csv (raw log)","data/raw/"],["summarize_sales.R","R/"],["weekend_totals.csv (export)","output/"]], "ok":"Clean layout! Originals stay safe in data/raw/, code stays in R/, exports land in output/, and .Rproj marks the root.", "no":"Check which file marks the top of the project, which one should never be overwritten, and which one is generated by your code."}
::hint The `.Rproj` file always sits directly at the top of the project folder so RStudio recognizes the root.
::hint Original logs live under `data/raw/`, scripts under `R/`, and computed results under `output/`.

=== step === concept
## Build OS-Safe Paths with file.path()

Once both teammates work inside `farmers_market/`, build relative paths by passing each folder name and the filename as separate quoted strings to `file.path()`:

```r
# Join folder names without typing slashes manually
raw_path <- file.path("data", "raw", "market_sales.csv")
out_path <- file.path("output", "weekend_totals.csv")
raw_path
#> [1] "data/raw/market_sales.csv"
out_path
#> [1] "output/weekend_totals.csv"
```

Both outputs print clean forward slashes: `"data/raw/market_sales.csv"` and `"output/weekend_totals.csv"`. In R on Windows, Mac, and Linux, forward slashes work identically, and `file.path()` inserts the separator for you so you never hardcode `\` or mistype a doubled backslash.

Unlike pasting strings manually with `"/"`, `file.path("data", "raw")` avoids missing slashes like `"dataraw"` or accidental double slashes like `"data//raw"`.

`file.path()` builds a text path; it does not create folders or check whether the file exists on disk. Before building a real folder on disk, predict what `file.path()` returns below.

=== step === quiz
## Predict What file.path() Returns

Without running R, predict the string returned by the call below on Windows, Mac, or Linux.

::predict {"correct":2, "gate":true, "code":"file.path(\"reports\", \"monthly\", \"totals.csv\")", "ok":"Spot on! R uses forward slashes by default across Windows, Mac, and Linux, so file.path() joins the pieces with /.", "no":"Remember how R represents path separators: file.path() inserts a single forward slash between each argument."}
- `"reports\\monthly\\totals.csv"`
- `"reports/monthly/totals.csv"`
- `"reports monthly totals.csv"`
::hint In R, the default separator used by `file.path()` is `"/"`, not a backslash or space.

=== step === concept
## Start file.path() From a Folder Variable

To practice safely without touching your desktop, R provides `tempdir()`, which returns a temporary folder available on any operating system. `file.path()` can start from a folder variable or `tempdir()`, not only plain quoted folder names like `"data"`.

```r
# Build nested folder paths inside R's temporary directory
proj <- file.path(tempdir(), "farmers_market")
raw_dir <- file.path(proj, "data", "raw")
basename(proj)
#> [1] "farmers_market"
basename(raw_dir)
#> [1] "raw"
```

Because `basename()` returns only the final segment of any path, `basename(proj)` prints `"farmers_market"` and `basename(raw_dir)` prints `"raw"` (dropping `data/` and the `tempdir()` prefix). Next, create those nested folders on disk and verify them with `dir.exists()`.

=== step === concept
## Create and Check Nested Folders

Now create those nested folders on disk with `dir.create()`: `recursive = TRUE` creates missing nested folders in one call, and `showWarnings = FALSE` stays quiet if they already exist. Then verify the folder exists with `dir.exists()`.

```r
# Create the nested data/raw folder on disk and verify it exists
proj <- file.path(tempdir(), "farmers_market")
raw_dir <- file.path(proj, "data", "raw")
dir.create(raw_dir, recursive = TRUE, showWarnings = FALSE)
dir.exists(raw_dir)
#> [1] TRUE
```

`dir.exists(raw_dir)` prints `TRUE`, confirming the full `farmers_market/data/raw/` folder now exists on disk.

=== step === concept
## Write and Read a CSV Inside Your Project

Now let us save and read back `market_sales.csv` inside that temporary `data/raw/` folder. To keep this block self-contained if you copy and run it on its own, the opening lines recreate `proj` and `raw_dir` on disk (safe even if they already exist).

Then `write.csv()` saves four rows of stall data into `market_sales.csv`, with `row.names = FALSE` preventing an extra row-number column from being saved inside the CSV file. Next, `read.csv()` loads the saved file right back into R:

```r
# Recreate the scratch folder, save market_sales.csv, and read it back
proj <- file.path(tempdir(), "farmers_market")
raw_dir <- file.path(proj, "data", "raw")
dir.create(raw_dir, recursive = TRUE, showWarnings = FALSE)
sales <- data.frame(
  stall = c("Bakery", "Honey", "Greens", "Flowers"),
  units = c(42, 18, 65, 27),
  price = c(5.5, 9.0, 4.0, 7.5)
)
csv_file <- file.path(raw_dir, "market_sales.csv")
write.csv(sales, csv_file, row.names = FALSE)
loaded <- read.csv(csv_file)
loaded
#>     stall units price
#> 1  Bakery    42   5.5
#> 2   Honey    18   9.0
#> 3  Greens    65   4.0
#> 4 Flowers    27   7.5
file.exists(csv_file)
#> [1] TRUE
```

All four stalls (`Bakery`, `Honey`, `Greens`, and `Flowers`) were saved and loaded back cleanly with their exact units and prices, and `file.exists(csv_file)` returned `TRUE` to confirm the file sits on disk inside `data/raw/`.

The `1` to `4` printed along the left of `loaded` are just R's normal console row labels, not a column saved in the CSV.

We never printed `proj` or `csv_file` itself because their prefixes differ on every computer; the `file.path()` pattern stays identical everywhere.

=== step === tryit
## Write a Portable Export Path

Your script needs a path to write `weekend_totals.csv` inside the `output` folder. Replace `____` so `out_path` is built with `file.path()` using separate quoted folder and file arguments, then keep the line that displays `out_path`.

```r
# Build the relative path to output/weekend_totals.csv and display it
out_path <- ____
out_path
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bout_path\\b[^#\\n]*;[^#\\n]*\\bout_path[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bout_path\\b[^\\n]*\\n(?:[^\\n]*\\n)*[^#\\n]*\\bout_path[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*out_path[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?file\\.path[ \\t]*[(][ \\t\\r\\n]*([\"'])output\\1[ \\t]*,[ \\t\\r\\n]*([\"'])weekend_totals\\.csv\\2(?:[ \\t]*,[ \\t\\r\\n]*fsep[ \\t]*=[ \\t]*([\"'])/\\3)?[ \\t\\r\\n]*[)]|[(][ \\t]*(?:base::)?file\\.path[ \\t]*[(][ \\t\\r\\n]*([\"'])output\\4[ \\t]*,[ \\t\\r\\n]*([\"'])weekend_totals\\.csv\\5(?:[ \\t]*,[ \\t\\r\\n]*fsep[ \\t]*=[ \\t]*([\"'])/\\6)?[ \\t\\r\\n]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*out_path[ \\t]*[)]|out_path)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Clean relative path! file.path() joins folder and filename with forward slashes on every OS.","no":"Use file.path() with the folder name and filename as two separate quoted arguments, assign the result to out_path, and keep the display line below it."}
::hint Pass `"output"` and `"weekend_totals.csv"` as two separate arguments to `file.path()`.
::hint Your finished line looks like `out_path <- file.path("output", "weekend_totals.csv")`.
::solution
```r
# Build the relative path to output/weekend_totals.csv and display it
out_path <- file.path("output", "weekend_totals.csv")
out_path
```

=== step === concept
## Where Plain Relative Paths Break

Now Devon puts a report script at `reports/monthly_brief.R` inside the `reports/` subfolder. When `reports/` is the active working directory instead of `farmers_market/` (for example, if a teammate opens `monthly_brief.R` directly instead of opening `farmers_market.Rproj` first), a plain relative path fails with an error:

```r-static
# Running inside farmers_market/reports/
read.csv(file.path("data", "raw", "market_sales.csv"))
# Looks for farmers_market/reports/data/raw/market_sales.csv -> ERROR!
```

Plain `file.path()` has no idea where the project root sits; it only trusts the current folder.

How do you make the exact same path resolve from `farmers_market/` no matter which subfolder runs it?

=== step === concept
## How here::here() Anchors to the Project Root

<img src="www/lesson-diagrams/RStudio-Projects-and-here/here-root-anchor.svg" alt="Comparison showing plain file.path failing from inside reports subfolder while here::here anchors to farmers_market.Rproj" class="lesson-diagram">

As the diagram shows, `here::here()` from the installable `here` package walks up parent folders to spot `farmers_market.Rproj` once per session and lock the project root. It then builds every path down from that root. The `::` syntax means "use the `here()` function from the `here` package" without loading the whole package first.

Even when run from `reports/`, `here::here("data", "raw", "market_sales.csv")` returns a full path anchored to each person's project folder:

- Nora's Windows laptop: `"C:/Users/nora/farmers_market/data/raw/market_sales.csv"`
- Devon's Mac: `"/Users/devon/farmers_market/data/raw/market_sales.csv"`

Both strings end in `"data/raw/market_sales.csv"`, even though the personal folder prefix differs on each machine.

=== step === quiz
## Quick Check: Where Does here::here() Start?

When Devon runs `here::here("data", "raw", "market_sales.csv")` inside `reports/monthly_brief.R`, which folder does `here::here()` start from?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! here::here() walks up to farmers_market.Rproj and builds the path down from that root folder.", "no":"Remember what marker file here::here() looks for: it ignores the active subfolder and personal folders outside the project."}
- The `reports/` subfolder where the script is saved
- The `farmers_market/` project root marked by `farmers_market.Rproj`
- The Desktop folder on the user's computer
::hint Look at the diagram on the previous step to see which file locks the starting folder.

=== step === concept
## Install here Once, Use It Anywhere

Before running `here::here()`, keep two simple rules in mind for your own computer:

- **Install once:** Run `install.packages("here")` once. After that, `here::here()` works standalone in your own scripts with no `library(here)` call needed.
- **Root marker outside RStudio:** If a project folder has no `.Rproj` file, `here::here()` also recognizes an empty marker file named `.here` placed at the top of the folder.

=== step === concept
## Anchor Paths with here::here()

In this interactive page, calling `library(here)` triggers an automatic install. Once this block runs, the later hands-on exercise needs no `library(here)` line.

Line 1 wraps `library(here)` in `suppressPackageStartupMessages()` only to hide `here`'s normal `"here() starts at ..."` startup message.

Because this page has no `.Rproj` file on disk, `here::here()` starts at the current session folder. Use `endsWith()` to check that the returned path ends with the exact folder-and-filename ending you expect:

```r
# Build a root-anchored path with here::here() and check its tail
suppressPackageStartupMessages(library(here))
csv_here <- here::here("data", "raw", "market_sales.csv")
endsWith(csv_here, "data/raw/market_sales.csv")
#> [1] TRUE
```

The call prints `TRUE`, confirming `csv_here` ends with `"data/raw/market_sales.csv"` without revealing any laptop-specific folder prefix.

Pass each folder name and filename as separate arguments so `here::here()` joins them cleanly across operating systems.

=== step === concept
## Verify the Path Silently with stopifnot()

To double-check a `here::here()` path without printing your personal folder prefix, pair `basename()` with `stopifnot()` (which stays silent when its check is `TRUE` and stops with an error otherwise):

```r
# Confirm the filename and full relative tail silently
suppressPackageStartupMessages(library(here))
csv_here <- here::here("data", "raw", "market_sales.csv")
basename(csv_here)
#> [1] "market_sales.csv"
stopifnot(endsWith(csv_here, file.path("data", "raw", "market_sales.csv")))
```

`basename(csv_here)` prints `"market_sales.csv"`, confirming the target file name, and `stopifnot()` prints nothing because `csv_here` ends with the exact folder-and-filename ending built by `file.path()`.

=== step === quiz
## Fill In the Root-Anchored Rule

Complete this rule for writing paths inside a nested report file.

::fill-blank {"gate":true, "prompt":"Inside reports/monthly_brief.R, call ___(\"data\", \"raw\", \"market_sales.csv\") to resolve from the ___ marker file instead of calling ___().", "blanks":["here::here",".Rproj","setwd"], "bank":["here::here",".Rproj","setwd","getwd",".csv","basename"], "ok":"Exactly right! here::here() anchors to the .Rproj root marker so you never need setwd().", "no":"Pick the function that walks up to the project root, the file that marks that root, and the function we avoid."}
::hint Start with the package-prefixed function used in the previous step.
::hint The marker file lives at the top of `farmers_market/`, and the avoided function changes R's global folder.

=== step === tryit
## Anchor an Export Path with here::here()

Devon's `reports/monthly_brief.R` must export `weekend_totals.csv` into `output/` at the project root. Replace `____` using `here::here()` with separate quoted arguments for the folder and filename, and keep the `endsWith()` check below it.

```r
# Build a root-anchored path to output/weekend_totals.csv and check its ending
export_path <- ____
endsWith(export_path, "output/weekend_totals.csv")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bexport_path\\b[^#\\n]*;[^#\\n]*\\bexport_path[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bexport_path\\b[^\\n]*\\n(?:[^\\n]*\\n)*[^#\\n]*\\bexport_path[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*export_path[ \\t]*(?:<-|=)[ \\t]*(?:here::here[ \\t]*[(][ \\t\\r\\n]*([\"'])output\\1[ \\t]*,[ \\t\\r\\n]*([\"'])weekend_totals\\.csv\\2[ \\t\\r\\n]*[)]|[(][ \\t]*here::here[ \\t]*[(][ \\t\\r\\n]*([\"'])output\\3[ \\t]*,[ \\t\\r\\n]*([\"'])weekend_totals\\.csv\\4[ \\t\\r\\n]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?(?:library|require)[ \\t]*[(][ \\t]*(?:here|(?:\"here\"|'here'))[ \\t]*[)]|(?:base::)?suppressPackageStartupMessages[ \\t]*[(][ \\t]*(?:base::)?(?:library|require)[ \\t]*[(][ \\t]*(?:here|(?:\"here\"|'here'))[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;(?:[^#\\n]*;)?|(?:;[^\\n]*\\n|(?:#[^\\n]*)?\\n)(?:[^\\n]*\\n)*(?:[^#\\n]*;)?)[ \\t]*export_path[ \\t]*(?:<-|=)[ \\t]*(?:here[ \\t]*[(][ \\t\\r\\n]*(?:\"output\"|'output')[ \\t]*,[ \\t\\r\\n]*(?:\"weekend_totals\\.csv\"|'weekend_totals\\.csv')[ \\t\\r\\n]*[)]|[(][ \\t]*here[ \\t]*[(][ \\t\\r\\n]*(?:\"output\"|'output')[ \\t]*,[ \\t\\r\\n]*(?:\"weekend_totals\\.csv\"|'weekend_totals\\.csv')[ \\t\\r\\n]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?(?:print|stopifnot)[ \\t]*[(][ \\t]*(?:base::)?endsWith[ \\t]*[(][ \\t]*export_path[ \\t]*,[ \\t]*(?:(?:\"output/weekend_totals\\.csv\"|'output/weekend_totals\\.csv')|(?:base::)?file\\.path[ \\t]*[(][ \\t\\r\\n]*(?:\"output\"|'output')[ \\t]*,[ \\t\\r\\n]*(?:\"weekend_totals\\.csv\"|'weekend_totals\\.csv')(?:[ \\t]*,[ \\t\\r\\n]*fsep[ \\t]*=[ \\t]*(?:\"/\"|'/'))?[ \\t\\r\\n]*[)])[ \\t]*[)][ \\t]*[)]|(?:base::)?endsWith[ \\t]*[(][ \\t]*export_path[ \\t]*,[ \\t]*(?:(?:\"output/weekend_totals\\.csv\"|'output/weekend_totals\\.csv')|(?:base::)?file\\.path[ \\t]*[(][ \\t\\r\\n]*(?:\"output\"|'output')[ \\t]*,[ \\t\\r\\n]*(?:\"weekend_totals\\.csv\"|'weekend_totals\\.csv')(?:[ \\t]*,[ \\t\\r\\n]*fsep[ \\t]*=[ \\t]*(?:\"/\"|'/'))?[ \\t\\r\\n]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Anchored to the project root! That exact line resolves to output/weekend_totals.csv even inside reports/.","no":"Use here::here() with the folder name and filename as two separate quoted arguments, assign to export_path, and keep the endsWith() check below it."}
::hint Call `here::here()` with two separate string arguments: `"output"` and `"weekend_totals.csv"`.
::hint You can also run `library(here)` above and call `here("output", "weekend_totals.csv")`, though `here::here()` works without loading the package first.
::solution
```r
# Build a root-anchored path to output/weekend_totals.csv and check its ending
export_path <- here::here("output", "weekend_totals.csv")
endsWith(export_path, "output/weekend_totals.csv")
```

=== step === widget
## Compare the Shared Stall Totals

Once both Nora's Windows laptop and Devon's Mac read `data/raw/market_sales.csv` with `here::here()`, both machines reproduce the exact same stall totals:

- Honey: 18 units at $9.00 = $162
- Flowers: 27 units at $7.50 = $202.50
- Bakery: 42 units at $5.50 = $231
- Greens: 65 units at $4.00 = $260

Switch between `point`, `line`, and `bar` below to compare units sold against total revenue and see which stall sells the most units and earns the most revenue.

You can ignore the code preview inside the chart for now; focus on comparing the stall points, line, and bars.

::widget chart-plotter {"data":[{"x":18,"y":162,"fill":"Honey"},{"x":27,"y":202.5,"fill":"Flowers"},{"x":42,"y":231,"fill":"Bakery"},{"x":65,"y":260,"fill":"Greens"}],"geoms":["point","line","bar"],"x":"units","y":"revenue","code":{"point":"ggplot(sales, aes(x = units, y = revenue, color = stall)) +\n  geom_point(size = 4)","line":"ggplot(sales, aes(x = units, y = revenue)) +\n  geom_line() +\n  geom_point(size = 3)","bar":"ggplot(sales, aes(x = factor(units), y = revenue, fill = stall)) +\n  geom_col()"}}

=== step === quiz
## Order Your Shareable Project Setup

Once both laptops reproduce the same numbers, lock in the setup steps from start to finish. Put these four actions in order from first to last when turning a messy script into a shareable project.

::reorder {"gate":true, "prompt":"Drag the steps into the order you should perform them.", "ok":"Solid workflow! Anchor the folder first, organize files inside it, switch to portable paths, then prove it runs from scratch.", "no":"Think about what must exist before subfolders or scripts can anchor to it, and which check comes last."}
- Create an RStudio Project folder containing a `.Rproj` marker file.
- Organize files into `data/raw/`, `R/`, `output/`, and `reports/`.
- Build file paths with `file.path()` or `here::here()` instead of `setwd()`.
- Reopen from the `.Rproj` file and run the script in a fresh session.
::hint Start by creating the root marker file that anchors every path.
::hint Testing in a fresh session is always the final proof before handing the folder to a teammate.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Project-oriented workflow (Jenny Bryan, Tidyverse Blog)](https://www.tidyverse.org/blog/2017/12/workflow-vs-script/)
- [here package documentation (Kirill Muller and Jenny Bryan)](https://here.r-lib.org/)
- [Posit User Guide: RStudio Projects](https://docs.posit.co/ide/user/ide/guide/code/projects.html)
- [R for Data Science (2e): Workflow, scripts and projects](https://r4ds.hadley.nz/workflow-scripts.html)

=== step === complete
## Lesson Complete

You can now explain why `setwd()` and hardcoded desktop paths break across teammates' laptops and organize a project around an `.Rproj` root with clean subfolders (`data/raw/`, `R/`, `output/`, `reports/`).

You can also build OS-safe relative paths with `file.path()` and root-anchored paths with `here::here()` that resolve identically from the project root or any subfolder.

Next up in Lesson 2: pinning package versions and tracking project history with `renv` and `git`.
