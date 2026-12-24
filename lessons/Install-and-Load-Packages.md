---
title: "R Foundations Lesson 5: Install and Load Packages"
description: "Learn the difference between installing R packages once, loading them each session, calling pkg::fn() directly, and diagnosing missing-package errors."
keywords: "install.packages, library, R packages, namespace operator, CRAN, could not find function, there is no package called"
curriculum_id: "1.1.5"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-basics"
course_title: "R Foundations: The Basics"
course_lesson: "5"
course_total: "5"
course_landing: "R-Foundations-Basics-Course.html"
course_prev: "Missing-and-Special-Values.html"
course_next: ""
target_minutes: "10"
catalog_blurb: "Install packages once, load them each session, and diagnose package errors."
---

=== step === cover
## Install and Load Packages

<img src="www/lesson-scenes/Install-and-Load-Packages.svg" alt="Flat editorial illustration of a wooden seed-packet crate holding three seed envelopes, a closed emerald field-guide book, and a magnifying glass" class="lesson-scene-img">

You volunteer at a neighborhood seed library and need to print clean shelf cards before Saturday's spring swap. Your catalog holds messy lowercase titles such as `"wildflowers of the coast"`, and you want each card printed in neat Title Case (`"Wildflowers of the Coast"`).

Yesterday, another volunteer ran a single function on her laptop and cleaned every title in a second. Today, on your own laptop, you store three sample titles in `raw_titles` and run `toTitleCase(raw_titles)`, expecting the exact same clean labels. Instead, R stops with `Error in toTitleCase(raw_titles) : could not find function "toTitleCase"`.

Where do extra R tools like `toTitleCase()` live, how do you bring them into your current session, and how can you tell whether you forgot to load a tool into this session or whether its package is not installed yet?

=== step === concept
## R Starts With a Starter Kit

Functions you already use, like `c()`, `length()`, and `typeof()`, work the moment R opens. That is because every fresh R session automatically loads a compact starter kit of **base packages** (named bundles of related functions), including the package named `base`.

Beyond that starter kit, tens of thousands of community-built **add-on packages** exist online on CRAN (the Comprehensive R Archive Network), including text-cleaning packages like `stringr`. R leaves extra packages unloaded at startup for two practical reasons:

- **Fast startup:** loading thousands of packages into memory every time you open R would slow every launch to a crawl.
- **No name collisions:** two different packages can give two different functions the same name, so R lets you choose which packages to open for each job.

=== step === concept
## Checking What Is Loaded

The `toTitleCase()` function from Slide 1 lives inside a package named `tools`. Unlike CRAN add-on packages such as `stringr`, `tools` already ships on your computer with R, yet it still stays unloaded at startup for those exact same fast-launch and no-collision reasons.

The built-in `.packages()` function (the leading dot is just part of its name) returns a character vector of loaded package names such as `"base"` and `"utils"`. The `%in%` operator asks whether a value appears inside a vector (`TRUE` or `FALSE`). Run the check below to see that `base` is already loaded while `tools` is not.

```r
# Check whether base and tools are loaded when a fresh R session starts
"base" %in% .packages()
#> [1] TRUE

"tools" %in% .packages()
#> [1] FALSE
```

The `TRUE` result confirms `base` is already loaded when R starts, while `FALSE` explains why calling `toTitleCase()` on its own failed on Slide 1: `tools` is not loaded into this session yet.

=== step === concept
## What Add-On Packages Unlock

Before looking at how to load or install packages, it helps to see why R users rely on them. Suppose you also want to hand out a quick inventory of your seed library's 2,000 packets across three main shelves.

Base R prints a table as plain fixed-width text, whereas an add-on package like `gt` (from CRAN) turns those exact same numbers into a polished report table. Toggle between **Raw print** and **Report table** to compare the output without changing a single number (notice how `1000` becomes `1,000` and `0.5` becomes `50%`).

::widget styled-table {"cols":["Collection","Packets","Share"],"rows":[["Wildflowers of the Coast",1000,0.5],["Seed Saving for Beginners",600,0.3],["Mosses and Lichens of the North",400,0.2]],"formats":{"Packets":"comma","Share":"pct"},"title":"Seed-library collection summary","note":"Sample inventory: 2,000 packets across 3 shelves."}

Other CRAN packages specialize in text cleaning (like `stringr`), charting, mapping, and modeling. Every one of them follows the exact same install and load workflow.

=== step === quiz
## Why Not Load Every Package Automatically?

Why does R keep packages like `tools` and `stringr` unloaded when a new session starts?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Keeping only the starter kit loaded keeps R fast to open and prevents different packages from fighting over identical function names.", "no":"Think about what would happen if thousands of community packages all loaded into memory every time you opened R."}
- Because add-on packages can only run once per computer.
- To keep startup fast and avoid name collisions across thousands of packages.
- Because `c()` and `length()` stop working once extra packages are installed.
::hint Imagine two different add-on packages both defining a function with the same name.

=== step === concept
## One Package, Two Separate Steps

Since R leaves extra packages unloaded at startup, bringing one into your work takes two separate steps.

Think of R packages like reference books for the seed library. You **pick up a book once** and place it on your bookshelf (**install**). Each time you sit down at the desk to work, you **pull that book off the shelf and open it** (**load**).

<img src="www/lesson-diagrams/Install-and-Load-Packages/install-vs-load.svg" alt="Diagram comparing CRAN, your computer library shelf, and your active R session. install.packages downloads once from CRAN to the shelf, library loads from the shelf into each session, and pkg::fn reaches onto the shelf for a single function." class="lesson-diagram">

- **CRAN (online catalog):** where community add-on packages are published for download.
- **Library shelf (disk):** where installed packages stay saved between sessions.
- **This R session (memory):** starts clean with only the starter kit every time you open or restart R.

The dashed arrow at the bottom shows a handy shortcut for grabbing just one function with `::` without loading the whole package. You will try it right after practicing `library()`.

=== step === concept
## Install Once With Quotes

When a package like `stringr` is not on your computer yet, download it from CRAN with `install.packages()`. You run this once per computer (or when you intentionally update).

```r-static
# Run once in the console (downloads stringr from CRAN to your library shelf)
install.packages("stringr")
```

This example cannot run in the page; type it in your local R console (where you run one-off commands directly on your computer).

Notice the quotation marks around `"stringr"`. Right now, no object named `stringr` exists in your R session, so without quotes R tries to look up a missing variable and fails. Quotes tell R that `"stringr"` is simply the text name of a package to download.

Once installed, a package stays on your library shelf even after you close R or shut down your laptop.

=== step === concept
## Load Each Session Without Quotes

To use a package's functions directly by name, open it into your current session with `library()`. Unlike `install.packages()`, which follows R's usual lookup rule and needs quotes around text names, `library()` makes a special exception so you can omit quotes and pass the package name directly.

R already ships with `tools` sitting on your library shelf (just like `stringr` after you install it). Notice how `"tools" %in% .packages()` flips from `FALSE` to `TRUE` once `library(tools)` runs, making `toTitleCase()` work right away.

```r
# Store three messy lowercase shelf-card titles
raw_titles <- c(
  "wildflowers of the coast",
  "seed saving for beginners",
  "mosses and lichens of the north"
)

# Before loading: tools is not in this session yet
"tools" %in% .packages()
#> [1] FALSE

# Load tools for this session (no quotes needed)
library(tools)
"tools" %in% .packages()
#> [1] TRUE

# Now toTitleCase() formats every title directly
toTitleCase(raw_titles)
#> [1] "Wildflowers of the Coast"        "Seed Saving for Beginners"
#> [3] "Mosses and Lichens of the North"
```

In the output above, `"tools" %in% .packages()` flips from `FALSE` to `TRUE` after `library(tools)`, and the three cleaned Title Case shelf labels print right below it.

When you restart R tomorrow, `"tools" %in% .packages()` resets to `FALSE`. You do **not** reinstall the package; you simply call `library(tools)` again (or `library(stringr)` for a CRAN package).

=== step === quiz
## Check: Installing vs Loading

Fill in the two function names for downloading `stringr` once from CRAN and then loading it in every new R session.

::fill-blank {"gate":true, "prompt":"To download stringr from CRAN once, run ___(\"stringr\"). Each new session, run ___(stringr).", "blanks":["install.packages","library"], "bank":["install.packages","library",".packages","toTitleCase"], "ok":"Spot on! install.packages() takes a quoted name once to download to your shelf, and library() takes an unquoted name each session to load it.", "no":"Check the quotes in each slot: downloading from CRAN uses the quoted name, while loading into a session uses the unquoted name."}
::hint One function downloads from CRAN once; the other opens an installed package into your active session.

=== step === concept
## Reach In for One Function With ::

Sometimes your script only needs a single function from a package, and loading the entire package feels unnecessary. In that case, use the **double-colon operator** (`::`), written `package::function()`.

Read `tools::toTitleCase()` aloud as "go into `tools` and grab `toTitleCase()`." It reaches straight onto your library shelf, so it works even in a brand-new session where you never ran `library(tools)`.

```r
# Format titles directly using tools:: without calling library(tools)
raw_titles <- c(
  "wildflowers of the coast",
  "seed saving for beginners",
  "mosses and lichens of the north"
)

tools::toTitleCase(raw_titles)
#> [1] "Wildflowers of the Coast"        "Seed Saving for Beginners"
#> [3] "Mosses and Lichens of the North"
```

Notice `tools::toTitleCase(raw_titles)` printed the exact same three Title Case shelf titles without calling `library(tools)`.

Using `::` also protects you when two different packages share a function name, because it tells R exactly which package to pull from. Once a CRAN package like `stringr` is installed, `stringr::str_to_title(raw_titles)` (`stringr`'s Title Case function) works the exact same way.

=== step === quiz
## Predict: Calling Without Loading

Suppose you open a brand-new R session and have **not** run `library(tools)`. What does this expression print?

::predict {"correct":2, "gate":true, "code":"tools::toTitleCase(\"field guide to ferns\")", "ok":"Exactly! Because tools is already installed on your library shelf, tools:: reaches straight in and runs toTitleCase() without needing library(tools) first.", "no":"Look at the tools:: prefix. Double colons tell R which installed package to look inside even when the package is not loaded."}
- `Error: could not find function "toTitleCase"`
- `[1] "Field Guide to Ferns"`
- `[1] "field guide to ferns"` (unchanged because `library(tools)` was not called)
::hint The :: operator pulls one function directly from an installed package without calling library() first.

=== step === tryit
## Try It: Format One Card Title Directly

Replace the blank so `clean_title` formats `card_title` into Title Case by reaching directly into `tools` with `::`. Do **not** call `library()`.

```r
# Format this exhibit card title using tools:: without loading the package
card_title <- "native grasses of the meadow"
clean_title <- ____(card_title)
clean_title
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*____)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(?:(?:base::)?(?:library|require)[ \\t]*[(]|card_title[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*card_title[ \\t]*(?:<-|=)(?![=])|clean_title[ \\t]*(?:<-|=)(?![=])(?:[\\s\\S]*(?:^|\\n|;)[ \\t]*clean_title[ \\t]*(?:<-|=)(?![=])|[^\\n#;]*\\bcard_title\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*card_title[ \\t]*(?:<-|=)(?![=]))))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*card_title[ \\t]*(?:<-|=)[ \\t]*(?:[\"']native grasses of the meadow[\"']|[(][ \\t]*[\"']native grasses of the meadow[\"'][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*clean_title[ \\t]*(?:<-|=)[ \\t]*(?:tools::toTitleCase[ \\t]*[(][ \\t]*card_title[ \\t]*[)]|[(][ \\t]*tools::toTitleCase[ \\t]*[(][ \\t]*card_title[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean direct call! tools::toTitleCase(card_title) works right off your shelf without loading all of tools.", "no":"Keep card_title as given, leave library() out, and fill the blank with tools::toTitleCase before (card_title)."}
::hint Put the package name tools, two colons ::, and the function name toTitleCase directly before (card_title).
::solution
```r
# Format this exhibit card title using tools:: without loading the package
card_title <- "native grasses of the meadow"
clean_title <- tools::toTitleCase(card_title)
clean_title
#> [1] "Native Grasses of the Meadow"
```

=== step === concept
## Two Classic Errors, Two Different Fixes

That brings us right back to the surprise from Slide 1. Whenever R complains about a missing package or function, read the exact sentence carefully: two similar-looking errors point to two completely different places.

<img src="www/lesson-diagrams/Install-and-Load-Packages/error-diagnosis.svg" alt="Diagram comparing two R package error messages beside their diagnoses and fixes: could not find function means not loaded yet, while there is no package called means not installed or misspelled." class="lesson-diagram">

- **Not loaded yet:** Running `toTitleCase(raw_titles)` before loading `tools` produces `could not find function "toTitleCase"`. R checked your active session and missed it, so call `library(tools)` or check the function spelling.
- **Not on your shelf:** Running `library(botany_notes)` or `botany_notes::some_function()` (using a made-up package name) produces `there is no package called 'botany_notes'`.

For the second error, R checked your library shelf and found no folder with that name. Check spelling and capitalization first; if it is a real CRAN add-on, install it once in the console with `install.packages("pkg")` using its actual name.

=== step === concept
## Check Session Status and Package Version

When something still looks puzzling, two quick commands check what is loaded in your session and which version sits on your shelf:

- `.packages()` returns a character vector of every package currently **loaded** in this session, such as `"stats"`, `"graphics"`, `"utils"`, and `"base"`.
- `packageVersion("tools")` returns the installed version stored on your shelf (such as `4.4.1`, depending on your R release) using a quoted package name, just like `install.packages()`.

Because exact version numbers vary across computers, the block below runs `TRUE`/`FALSE` checks. Run `packageVersion("tools")` directly on your own machine anytime you want to see your exact version number.

```r
# Confirm base is loaded and tools is installed at version 1.0 or newer
"base" %in% .packages()
#> [1] TRUE

packageVersion("tools") >= "1.0"
#> [1] TRUE
```

Both `TRUE` outputs confirm `base` is loaded in this session and `tools` is installed at version `1.0` or newer (useful when a tutorial or collaborator needs a minimum version).

Note that `packageVersion()` returns a special version object rather than ordinary text, so `>=` compares dot-separated version numbers numerically (for example, `4.10.0` is newer than `4.2.0`) rather than as plain decimals or text.

=== step === concept
## Find Your Library Folder With .libPaths()

If you ever wonder where on your computer R stores those installed packages, `.libPaths()` returns one or more folder paths on disk (for example, a path ending in `R/win-library/4.4` on Windows).

Because the exact folder path depends on your operating system and username, the check below verifies that R has at least one active library folder configured. Run `.libPaths()` directly on your own laptop to inspect the full path text.

```r
# Confirm R has at least one library folder configured on disk
length(.libPaths()) >= 1
#> [1] TRUE
```

The `TRUE` output confirms R has a library shelf folder ready on disk to store packages you install from CRAN.

=== step === quiz
## Match Each Error or Check to Its Meaning

Pair each R message or command on the left with what it tells you on the right.

::match {"gate":true, "prompt":"Match each item to the exact diagnosis or check it performs.", "pairs":[["could not find function \"toTitleCase\"","Package not loaded yet (or typo in function name)"],["there is no package called 'stringr'","Not installed on your shelf (or typo in package name)"],["\"tools\" %in% .packages()","TRUE if tools is loaded in this session"],["packageVersion(\"tools\")","Checks the installed version on your shelf"]], "ok":"Every match is right! Reading whether R names a function or a package tells you instantly where to look.", "no":"Look at the key clue: function errors point to your active session, while no-package errors point to your library shelf."}
::hint Ask whether the message mentions a missing function in memory or a missing package on disk.

=== step === concept
## Keep Install Commands Out of Shared Scripts

Once you know how to check and load packages, the next habit is keeping your scripts clean for anyone else who runs them.

Suppose you save your seed-library script and email it to another volunteer before Saturday's swap. If line 1 contains `install.packages("stringr")`, R tries to re-download and reinstall the package every single time she runs the file, slowing her down and failing whenever her laptop is offline.

Keep `install.packages()` strictly as a one-time console step. At the top of any reusable script, use `library()` calls (or call single functions with `pkg::fn()`) rather than `install.packages()`, so the script runs cleanly without changing anyone's computer.

The example below shows that clean pattern with `tools`. The exact same rule holds for CRAN add-ons like `stringr`: put `library(stringr)` in your script, never `install.packages("stringr")`.

```r
# Reusable script: load packages at the top, never install inside the script
library(tools)

raw_titles <- c("wildflowers of the coast", "seed saving for beginners")
toTitleCase(raw_titles)
#> [1] "Wildflowers of the Coast"  "Seed Saving for Beginners"
```

Both seed-library titles print cleanly in Title Case using only `library(tools)` at the top, with nothing reinstalled.

=== step === quiz
## Order the Clean Package Workflow

Put these four actions in order for using a brand-new CRAN package (`stringr`) on your laptop and then returning to your work the next day.

::reorder {"gate":true, "prompt":"Drag the steps into the order you should perform them.", "ok":"That workflow keeps your script clean and avoids needless re-installs every time you restart R.", "no":"Start with the one-time download in the console, then load and use the package, and finish with what happens after a restart."}
- Run `install.packages("stringr")` once in the console
- Put `library(stringr)` at the top of your script
- Call `str_to_title()` to format your seed-library titles
- After restarting R tomorrow, run `library(stringr)` again (do not reinstall)
::hint Install happens once in the console before anything else; restarting R only repeats the load step.

=== step === concept
## Three Ways to Reach an R Package

Now that you have seen each command on its own, here is the whole picture side by side for quick comparison:

| Command | Quotes? | How often? | Where it belongs |
|---|---|---|---|
| `install.packages("pkg")` | Yes | Once per computer (or update) | Console |
| `library(pkg)` | No | Every new R session | Top of your script |
| `pkg::fn()` | No | On each single call | Anywhere you need one function |

Reach for `library(pkg)` when you will call several functions from a package across a script, and reach for `pkg::fn()` when you only need one function or want to be explicit about which package owns it.

=== step === tryit
## Try It: Load tools and Clean the Shelf Titles

Fill both blanks so the script loads `tools` without quotes, then formats `shelf_titles` using bare `toTitleCase()` (do **not** use `tools::` or `install.packages()`).

```r
# Load tools without quotes, then format shelf_titles with bare toTitleCase()
____(tools)

shelf_titles <- c("ferns of the valley", "winter garden notes")
formatted_titles <- ____(shelf_titles)
formatted_titles
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*____)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(?:(?:utils::)?install\\.packages[ \\t]*[(]|shelf_titles[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*shelf_titles[ \\t]*(?:<-|=)(?![=])|formatted_titles[ \\t]*(?:<-|=)(?![=])(?:[ \\t]*[(]?[ \\t]*tools::|[\\s\\S]*(?:^|\\n|;)[ \\t]*formatted_titles[ \\t]*(?:<-|=)(?![=])|[^\\n#;]*\\bshelf_titles\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*shelf_titles[ \\t]*(?:<-|=)(?![=])|[^\\n#;]*\\btoTitleCase\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?library[ \\t]*[(])))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?library[ \\t]*[(][ \\t]*tools(?:[ \\t]*,[^)\\n]*)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*shelf_titles[ \\t]*(?:<-|=)[ \\t]*(?:c[ \\t]*[(][ \\t]*[\"']ferns of the valley[\"'][ \\t]*,[ \\t]*[\"']winter garden notes[\"'][ \\t]*[)]|[(][ \\t]*c[ \\t]*[(][ \\t]*[\"']ferns of the valley[\"'][ \\t]*,[ \\t]*[\"']winter garden notes[\"'][ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*formatted_titles[ \\t]*(?:<-|=)[ \\t]*(?:toTitleCase[ \\t]*[(][ \\t]*shelf_titles[ \\t]*[)]|[(][ \\t]*toTitleCase[ \\t]*[(][ \\t]*shelf_titles[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Loading tools once at the top lets you call toTitleCase() cleanly by name without putting install.packages() in your script.", "no":"Use library(tools) on the first blank (unquoted) and bare toTitleCase on the second blank, leaving out tools:: and install.packages()."}
::hint Fill the first blank with library and the second blank with toTitleCase.
::solution
```r
# Load tools without quotes, then format shelf_titles with bare toTitleCase()
library(tools)

shelf_titles <- c("ferns of the valley", "winter garden notes")
formatted_titles <- toTitleCase(shelf_titles)
formatted_titles
#> [1] "Ferns of the Valley" "Winter Garden Notes"
```

=== step === quiz
## Quick Check: Spot the True Statements

Select **all** statements about R packages that are true.

::multi-select {"correct":[1,3], "gate":true, "ok":"You nailed it! Packages install once onto your shelf, and pkg::fn() reaches in directly whenever the package is installed.", "no":"Check which step repeats after restarting R, and remember which error means not installed versus not loaded."}
- `install.packages("stringr")` downloads a package once to your library shelf.
- You must re-run `install.packages("stringr")` every time you restart R.
- `tools::toTitleCase()` works without calling `library(tools)` first, as long as `tools` is installed.
- `Error: there is no package called 'stringr'` usually means you forgot `library(stringr)` on an installed package.
::hint Two of the four statements are true: one about installing once, and one about the double-colon shortcut.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Installation and Administration: Add-on Packages](https://cran.r-project.org/doc/manuals/r-release/R-admin.html#Add_002don-packages) - Official R manual on installing, updating, and storing packages.
- [R utils Manual: install.packages](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/install.packages.html) - Reference documentation for downloading packages from CRAN.
- [R base Manual: library and require](https://stat.ethz.ch/R-manual/R-devel/library/base/html/library.html) - Official documentation for loading installed packages into an R session.
- [CRAN: The Comprehensive R Archive Network](https://cran.r-project.org/) - The central online catalog of community R packages.

=== step === complete
## Lesson Complete

You can now tell installing a package once (`install.packages("pkg")`) apart from loading it each session (`library(pkg)`), and call a single function directly with `pkg::fn()`.

You also know how to diagnose `could not find function` versus `there is no package called` and keep `install.packages()` out of shared scripts. That completes R Foundations: The Basics.
