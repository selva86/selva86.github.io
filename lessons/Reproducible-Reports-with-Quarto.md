---
title: "Communicate and Automate Lesson 1: Quarto Reports"
description: "Unite YAML settings, Markdown prose, R chunks, inline expressions, and params inside one Quarto file that renders cleanly without copy-paste drift."
catalog_blurb: "Turn R code and prose into single-source reports that rebuild cleanly."
post_type: "LESSON"
course_id: "da-communicate"
course_title: "Communicate and Automate with R"
course_lesson: "1"
course_total: "3"
course_landing: "Communicate-Automate-Course.html"
course_prev: ""
course_next: "Telling-a-Story-with-Data.html"
curriculum_id: "2.9.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Quarto Reports

<img src="www/lesson-scenes/Reproducible-Reports-with-Quarto.webp" alt="An arched botanical glasshouse dome holding an ochre-amber orchid atop a report folio, linked straight down to an aligned emerald summary sheet while a kraft-tan draft page slides sideways out of sync" class="lesson-scene-img">

Every month, Alderbrook Conservatory sends a visitor and energy brief to the managers of its four glasshouse domes: Alpine, Desert, Fern, and Orchid.

On Friday afternoon, a late utility adjustment raises Orchid's March heating from **590 kWh** to **710 kWh**. Total energy jumps from **1,800 kWh** to **1,920 kWh**, pushing Orchid **60 kWh** over its **650 kWh** target. You paste the fresh chart and table into the Word draft and hit send.

Ten minutes later a manager replies: the opening sentence still reads "1,800 kWh total, every dome under target." How do you build one report where the headline, table, and chart update together every time the numbers change?

=== step === concept
## Why copy-paste drifts

When your R code lives in one file and your written brief lives in another, every data fix triggers a manual treasure hunt. Miss one number in the opening paragraph and the report contradicts itself.

That mismatch has a name: **copy-paste drift**. It happens whenever tables or charts reflect a fresh run while numbers typed into prose stay frozen on an older version.

| Report element | After Friday's revision | Status |
| :--- | :--- | :--- |
| Opening sentence | 1,800 kWh, every dome under target | Stale (old run) |
| Revised table | 1,920 kWh, Orchid at 710 vs 650 target | Current |
| Revised chart | Orchid bar rises 60 kWh above target | Current |

The cure is keeping your **settings, prose, and R code inside one plain-text file** with a `.qmd` extension, called a **Quarto document**. Whenever data changes, Quarto reruns the code and rebuilds the entire brief from scratch.

=== step === widget
## Three parts of a .qmd file

Toggle between **Source (.qmd)** and **Rendered** below to watch settings (YAML) become the title, prose become text, and R become the bar chart in the revised March conservatory brief. Here `march_domes` is the four-row March dome data frame prepared elsewhere in the file (you will build and run it in R shortly).

::widget doc-structure {"blocks":[{"type":"yaml","text":"title: \"March Conservatory Brief\"\nauthor: \"Operations Team\"\nformat: html"},{"type":"prose","text":"## Monthly summary\n\nFour glasshouse domes used **1,920 kWh** in March."},{"type":"code","text":"ggplot(march_domes, aes(dome, kwh)) +\n  geom_col()","chart":[{"x":"Alpine","y":410},{"x":"Desert","y":320},{"x":"Fern","y":480},{"x":"Orchid","y":710}]}]}

Every `.qmd` file stacks three distinct building blocks:

- **YAML header:** document settings wrapped between two `---` lines at the top, controlling metadata like `title`, `author`, and output `format`.
- **Markdown prose:** ordinary text with lightweight syntax such as `##` for headings and `**bold**` for emphasis.
- **Executable R chunk:** R code placed between triple-backtick fences (three backticks in a row) starting with `{r}`, which produces fresh tables and charts on every build.

Notice the `1,920 kWh` in the prose block above is still plain typed text. You will replace that static number with a live R expression shortly so nothing can go stale.

=== step === quiz
## Match each part to its job

::match {"gate":true, "prompt":"Connect each piece of a Quarto workflow to the job it performs:", "pairs":[["YAML header (between ---)","Sets the title, author, and output format"],["Markdown prose","Holds the headings and narrative sentences"],["Executable {r} chunk","Runs R code to build tables and charts"],["Rendered output file","What a dome manager actually reads"]], "ok":"Every piece has one clear job: settings at the top, narrative in the middle, live code inside chunks, and a finished brief for readers.", "no":"Look back at which block uses --- lines, which holds plain sentences, which runs R, and which gets emailed to managers."}
::hint Start with the YAML header: it sits between --- lines at the very top of the file.
::hint The executable chunk runs R code, while the rendered file is the final document managers open.

=== step === concept
## How Quarto renders one source

Once your `.qmd` file is saved, a single terminal command turns it into a polished document. Run it from your computer's terminal (for example, the Terminal tab in RStudio, not inside an R console):

```text
quarto render report.qmd
```

<img src="www/lesson-diagrams/Reproducible-Reports-with-Quarto/qmd-render-pipeline.svg" alt="Diagram showing report.qmd containing YAML header, Markdown prose, and executable R chunks passing through quarto render to produce HTML, PDF, or Word outputs" class="lesson-diagram">

Here is a minimal `report.qmd` skeleton showing all three parts together (using the March kWh figures for Alpine `410`, Desert `320`, Fern `480`, and Orchid `710`):

<pre><code class="language-markdown">---&#10;title: "March Conservatory Brief"&#10;format: html&#10;---&#10;&#10;## Monthly energy&#10;&#10;&#96;&#96;&#96;{r}&#10;sum(c(410, 320, 480, 710))&#10;&#96;&#96;&#96;</code></pre>

That single R chunk runs `sum(c(410, 320, 480, 710))`, which evaluates to 1920. Change `format: html` to `format: docx` to export a Word document, or `format: pdf` for a PDF (PDF output requires a local typesetting tool called LaTeX, such as TinyTeX). The analysis and prose stay untouched.

=== step === quiz
## Trace the render order

::reorder {"gate":true, "prompt":"Drag or use arrows to order what happens when you run quarto render report.qmd:", "ok":"Exact order: Quarto reads your YAML settings, runs R code on fresh data, stitches the results into the prose, and writes the final file.", "no":"Quarto needs the YAML settings before building the output, and it must run R before it can stitch computed results into the document."}
- Read the YAML header for title and output format
- Execute each R chunk on fresh data
- Insert the computed numbers, tables, and plots into the prose
- Export the finished HTML, PDF, or Word document
::hint Step one always reads the settings at the top of the .qmd file.
::hint Export happens last, only after computed tables and numbers are stitched into the text.

=== step === concept
## Hiding code noise with #| options

By default, Quarto prints both your R code and its output. Dome managers want clear findings, not raw R code or startup messages.

Inside an `{r}` chunk, special lines starting with `#|` (called **hashpipe chunk options**) control what appears in the final brief. Because `#` starts a comment in R, R ignores those lines while Quarto reads them as chunk settings.

<pre><code class="language-markdown">&#96;&#96;&#96;{r}&#10;#| label: tbl-march&#10;#| echo: false&#10;#| warning: false&#10;#| message: false&#10;&#10;knitr::kable(march_domes)&#10;&#96;&#96;&#96;</code></pre>

Here `march_domes` is that four-row March dome data frame prepared in an earlier chunk.

| Chunk option | What it does | What the manager sees |
| :--- | :--- | :--- |
| <code>#&#124; label: tbl-march</code> | Names the chunk (`tbl-march` is just a chosen chunk name) for navigation and error tracking | Nothing (internal name) |
| <code>#&#124; echo: false</code> | Runs the code, hides the R source | Table or chart only |
| <code>#&#124; warning: false</code> | Silences R warning banners | Clean output without warning text |
| <code>#&#124; message: false</code> | Silences startup or progress notes | Clean output without package notes |

=== step === concept
## Setting defaults once in YAML

If you want `echo: false` across every chunk in a report, put it once under `execute:` in your YAML header instead of repeating `#| echo: false` on each chunk:

```yaml
execute:
  echo: false
```

Because `#|` lines and the header use YAML syntax, write colons, lowercase `true`/`false` (not `=` or `TRUE`/`FALSE`), with two-space indentation under a parent setting like `execute:`.

=== step === quiz
## Clean up the manager brief

::fill-blank {"gate":true, "prompt":"To run a chunk and show its table while hiding the R code, add #| ___: false. To silence R warning banners, add #| ___: false.", "blanks":["echo","warning"], "bank":["echo","warning","label","format"], "ok":"Exactly right: echo: false hides the source code while keeping output visible, and warning: false hides warning banners.", "no":"Remember: one option controls whether R code is echoed back to the reader, and the other controls warning banners."}
::hint Think of the word for repeating your code back into the document.
::hint label names a chunk and format sits in the YAML header, so neither hides warnings.

=== step === concept
## Live prose with inline R

Chunk options keep raw code out of tables and charts, yet numbers typed straight into sentences can still go stale. Compare a frozen sentence with one using plain variables (`total_kwh` is `1920`, and `orchid_gap` is `710 - 650`):

<pre><code class="language-markdown">Before (fragile):&#10;Total use was 1,800 kWh, and Orchid finished 60 kWh under target.&#10;&#10;After (live inline R):&#10;Total use was &#96;r total_kwh&#96; kWh, and Orchid finished &#96;r orchid_gap&#96; kWh vs target.&#10;&#10;Rendered result:&#10;Total use was 1920 kWh, and Orchid finished 60 kWh vs target.</code></pre>

**Inline R** embeds a short R expression straight inside a Markdown sentence using single backticks starting with lowercase `r` and a space, like <code>&#96;r total_kwh&#96;</code>. Keep two placement rules in mind:

- Precompute values like `total_kwh` and `orchid_gap` in an earlier `{r}` chunk.
- Inline R evaluates in body text and headings, not inside YAML header fields such as `title:`.

=== step === concept
## Formatting numbers for prose

Plain inline R works, yet `1920` lacks a comma and `60` lacks a `+` sign. Base R gives you two ways to format values before placing them in a sentence:

- `format(total_kwh, big.mark = ",")` adds the comma, returning `"1,920"`.
- `sprintf(template, value)` plugs values into `%` placeholders. For example, `sprintf("%+d", 60)` drops `60` into the signed whole-number placeholder `%+d` to return `"+60"`. Here are the five placeholders you will use most:

| Placeholder | Meaning | Example |
| :--- | :--- | :--- |
| `%d` | Whole number | `1920` becomes `"1920"` |
| `%+d` | Signed whole number (`+` or `-`) | `60` becomes `"+60"` |
| `%s` | Text string | `"1,920"` becomes `"1,920"` |
| `%.1f` | Decimal rounded to 1 place | `36.98` becomes `"37.0"` |
| `%%` | Literal `%` sign | `36.98` with `"%.1f%%"` becomes `"37.0%"` |

For Orchid's March share (`710 / 1920`, about `36.98%`), `sprintf("%.1f%%", 36.98)` rounds to one decimal place and adds a literal percent sign, returning `"37.0%"`.

<pre><code class="language-markdown">Polished inline R:&#10;Total use was &#96;r format(total_kwh, big.mark = ",")&#96; kWh, and Orchid finished &#96;r sprintf("%+d", orchid_gap)&#96; kWh vs target.&#10;&#10;Rendered result:&#10;Total use was 1,920 kWh, and Orchid finished +60 kWh vs target.</code></pre>

=== step === concept
## Simulating live numbers in R

Run the R code below to simulate what Quarto computes for the revised bill. Notice `%+d` in `sprintf()` prints an explicit `+` or `-` sign before the integer. Try changing `710` back to `590` and click **Run** to watch both the table and the headline update together:

```r
# Build the March table and compute live prose values together
suppressPackageStartupMessages(library(knitr))
march_domes <- data.frame(
  dome = c("Alpine", "Desert", "Fern", "Orchid"),
  visitors = c(1820, 1450, 2130, 2600),
  kwh = c(410, 320, 480, 710),
  target_kwh = c(450, 350, 500, 650)
)
total_kwh <- sum(march_domes$kwh)
orchid_gap <- march_domes$kwh[march_domes$dome == "Orchid"] -
  march_domes$target_kwh[march_domes$dome == "Orchid"]
cat(knitr::kable(march_domes), sep = "\n")
cat(sprintf("March total: %s kWh (Orchid: %+d kWh vs target).\n",
            format(total_kwh, big.mark = ","), orchid_gap))
#> |dome   | visitors| kwh| target_kwh|
#> |:------|--------:|---:|----------:|
#> |Alpine |     1820| 410|        450|
#> |Desert |     1450| 320|        350|
#> |Fern   |     2130| 480|        500|
#> |Orchid |     2600| 710|        650|
#> March total: 1,920 kWh (Orchid: +60 kWh vs target).
```

Here `suppressPackageStartupMessages(library(knitr))` quietly loads the `knitr` package for `knitr::kable()` without printing startup notes. Below it, `cat()` prints plain text without quotes so the Markdown table prints cleanly here, and `\n` starts a new line (`sep = "\n"` puts each table row on its own line).

In the headline, `%s` drops in the comma-formatted text `"1,920"` while `%+d` drops in the signed whole number `+60`.

With the revised bill, the table shows Orchid at **710 kWh** vs its **650 kWh** target, and the headline updates with it to **1,920 kWh** total and **+60 kWh** for Orchid. If you change `710` back to `590` and rerun, the table changes to **590 kWh** and the headline flips back to **1,800 kWh** total and **-60 kWh** for Orchid.

=== step === quiz
## Predict the rendered sentence

::predict {"correct":2, "gate":true, "code":"orchid_kwh <- 710\ntarget <- 650\ngap <- orchid_kwh - target\nsprintf(\"Orchid finished %d kWh over target.\", gap)", "ok":"Right: 710 - 650 equals 60, so the inline sentence flips immediately to 60 kWh over target with zero manual editing.", "no":"Subtract target (650) from the revised orchid_kwh (710) before substituting into %d."}
- Orchid finished -60 kWh over target.
- Orchid finished 60 kWh over target.
- Orchid finished 710 kWh over target.
::hint Start from the revised utility bill: orchid_kwh is 710 and target is 650.
::hint %d prints the value of gap, not orchid_kwh.

=== step === tryit
## Build a drift-free headline

Replace the two `____` blanks so the headline updates automatically whenever `march_domes$kwh` changes. Use `sum()` for `total_kwh`, then build `headline` referencing `total_kwh` and `orchid_share` with either `sprintf()` or `paste0()` (for example, `paste0("Total: ", total_kwh, " kWh")` glues pieces with no extra spaces into `"Total: 1920 kWh"`). Do not type `1920` or `37.0` directly.

```r
# Compute total kWh, Orchid share (%), and a live headline sentence
march_domes <- data.frame(
  dome = c("Alpine", "Desert", "Fern", "Orchid"),
  kwh = c(410, 320, 480, 710)
)

total_kwh <- ____
orchid_share <- round(100 * march_domes$kwh[march_domes$dome == "Orchid"] / total_kwh, 1)
headline <- ____
cat(headline, "\n")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total_kwh[ \\t]*(?:<-|=)[ \\t]*(?:sum\\s*[(]\\s*march_domes(?:\\$kwh|\\x5B\\x5B\\s*[\\\"']kwh[\\\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\\\"']kwh[\\\"']\\s*\\x5D)(?:\\s*,\\s*(?:na\\.rm\\s*=\\s*)?(?:TRUE|T|FALSE|F))?\\s*[)]|march_domes(?:\\$kwh|\\x5B\\x5B\\s*[\\\"']kwh[\\\"']\\s*\\x5D\\x5D|\\x5B\\s*,\\s*[\\\"']kwh[\\\"']\\s*\\x5D)\\s*(?:\\|>|%>%)\\s*sum\\s*[(]\\s*(?:(?:na\\.rm\\s*=\\s*)?(?:TRUE|T|FALSE|F)\\s*)?[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*headline[ \\t]*(?:<-|=)[ \\t]*(?:sprintf\\s*[(]\\s*(?:fmt\\s*=\\s*)?(?:\"(?:[^\"\\\\%13]|\\\\.|%%|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*%(?!%)[-+#0 ]*(?:[0-9]+|\\*)?(?:\\.(?:[0-9]+|\\*))?[diufFeEgGxXos](?:[^\"\\\\%13]|\\\\.|%%|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*%(?!%)[-+#0 ]*(?:[0-9]+|\\*)?(?:\\.(?:[0-9]+|\\*))?[diufFeEgGxXos](?:[^\"\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*\"|'(?:[^'\\\\%13]|\\\\.|%%|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*%(?!%)[-+#0 ]*(?:[0-9]+|\\*)?(?:\\.(?:[0-9]+|\\*))?[diufFeEgGxXos](?:[^'\\\\%13]|\\\\.|%%|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*%(?!%)[-+#0 ]*(?:[0-9]+|\\*)?(?:\\.(?:[0-9]+|\\*))?[diufFeEgGxXos](?:[^'\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*')\\s*,|paste0?\\s*[(])(?=(?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;]|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;]|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*[)])*[)])*(?:\\btotal_kwh\\b|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*(?:\\btotal_kwh\\b|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*\\btotal_kwh\\b)))(?=(?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;]|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;]|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*[)])*[)])*(?:\\borchid_share\\b|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*(?:\\borchid_share\\b|[(](?:\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*|[^\\\"'()#;])*\\borchid_share\\b)))(?:\"(?:[^\"\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*\"|'(?:[^'\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*'|#[^\\n]*|[^\\\"'()#;13]|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9]))|[(](?:\"(?:[^\"\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*\"|'(?:[^'\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*'|#[^\\n]*|[^\\\"'()#;13]|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9]))|[(](?:\"(?:[^\"\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*\"|'(?:[^'\\\\13]|\\\\.|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*'|#[^\\n]*|[^\\\"'()#;13]|1(?!,?920(?![0-9]))|3(?!7(?:\\.0+)?(?![0-9])))*[)])*[)])*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total_kwh[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)total_kwh[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*headline[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)headline[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*orchid_share[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btotal_kwh\\b(?:[^\\n#;]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)total_kwh[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*headline[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\borchid_share\\b(?:[^\\n#;]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)orchid_share[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$","gate":true,"ok":"Clean and drift-free: both total_kwh and orchid_share flow straight into the sentence, so revising any dome refreshes everything.","no":"Compute total_kwh with sum(march_domes$kwh), then build headline with sprintf() or paste0() using both total_kwh and orchid_share."}
::hint Sum the energy column with sum(march_domes$kwh).
::hint Format the sentence with sprintf("Total March use: %d kWh (Orchid: %.1f%%).", total_kwh, orchid_share) (%.1f prints 1 decimal place and %% prints a literal % sign).
::solution
```r
# Compute total kWh, Orchid share (%), and a live headline sentence
march_domes <- data.frame(
  dome = c("Alpine", "Desert", "Fern", "Orchid"),
  kwh = c(410, 320, 480, 710)
)

total_kwh <- sum(march_domes$kwh)
orchid_share <- round(100 * march_domes$kwh[march_domes$dome == "Orchid"] / total_kwh, 1)
headline <- sprintf("Total March use: %d kWh (Orchid: %.1f%%).", total_kwh, orchid_share)
cat(headline, "\n")
#> Total March use: 1920 kWh (Orchid: 37.0%).
```

=== step === concept
## One brief per dome using params

Each dome manager wants a separate brief focused strictly on their own glasshouse. Copying `report.qmd` into four files (`alpine.qmd`, `desert.qmd`, `fern.qmd`, `orchid.qmd`) solves nothing: the next formatting change or formula fix has to be pasted in four places.

Quarto avoids that duplication with **parameterized reports**. You declare a default value under `params:` in the YAML header (for example `wing: "Orchid"`). When Quarto runs R, it automatically bundles those defaults into a named list called `params`, so any chunk or inline expression can read `params$wing`.

<img src="www/lesson-diagrams/Reproducible-Reports-with-Quarto/parameterized-fanout.svg" alt="Diagram showing one dome-brief.qmd template with params wing fanning out through four -P override flags into brief-alpine.html, brief-desert.html, brief-fern.html, and brief-orchid.html" class="lesson-diagram">

One template stays on disk. Pass a different `-P` override (short for parameter, like `-P wing:Alpine`, shown next) at render time to build a custom brief for any dome.

=== step === concept
## Reading params$wing in R

Save this parameterized template as `dome-brief.qmd`, pairing a YAML `params:` entry (naming the parameter `wing:` with two-space indentation so it stays distinct from the `dome` column) with an R filter and inline prose. The filter reads a three-month `dome_log` data frame (Jan to Mar, shown in the R simulation shortly), and the comma before `]` keeps all columns.

<pre><code class="language-markdown">---&#10;title: "Monthly Glasshouse Brief"&#10;format: html&#10;params:&#10;  wing: "Orchid"&#10;---&#10;&#10;&#96;&#96;&#96;{r}&#10;#| echo: false&#10;one_dome &lt;- dome_log[dome_log$dome == params$wing, ]&#10;mar_row &lt;- one_dome[one_dome$month == "Mar", ]&#10;gap &lt;- mar_row$kwh - mar_row$target_kwh&#10;&#96;&#96;&#96;&#10;&#10;## Wing: &#96;r params$wing&#96;&#10;&#10;March use was &#96;r mar_row$kwh&#96; kWh (&#96;r gap&#96; vs target).</code></pre>

In a real standalone `.qmd` file you would load `dome_log` (for example from a CSV) in a chunk above the filter.

For the default `wing: "Orchid"`, the bottom lines render as `Wing: Orchid` and `March use was 710 kWh (60 vs target).` (where `60` is `710 - 650`). Unlike YAML `title:`, inline R does evaluate inside body headings such as <code>## Wing: &#96;r params$wing&#96;</code>.

=== step === concept
## Overriding params from the terminal

With `dome-brief.qmd` saved on disk, you can generate all four briefs without editing the file.

From your terminal, `-P` overrides one parameter for that run only using a colon (`wing:Alpine`, omitting the space and quotes seen in YAML's `wing: "Orchid"`), leaving `dome-brief.qmd` untouched on disk. Add `-o` to give each render its own output filename:

```text
quarto render dome-brief.qmd -P wing:Alpine -o brief-alpine.html
quarto render dome-brief.qmd -P wing:Desert -o brief-desert.html
quarto render dome-brief.qmd -P wing:Fern   -o brief-fern.html
quarto render dome-brief.qmd -P wing:Orchid -o brief-orchid.html
```

Without `-o`, every render writes to the same default filename, `dome-brief.html`, overwriting the previous dome.

=== step === quiz
## Spot true facts about params

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on: defaults sit under params: in YAML, R reads them via params$wing, and -P overrides apply only to that single render.", "no":"Check the two false claims: parameterized reports exist so you never duplicate the .qmd file, and -P never edits your source file on disk."}
- Default values live under params: in the YAML header
- You must duplicate the .qmd file once per dome to use -P
- Inside R chunks, you read the active wing with params$wing
- Running quarto render -P wing:Fern permanently overwrites the YAML default on disk
::hint Think about why parameterized reports replace alpine.qmd, desert.qmd, fern.qmd, and orchid.qmd.
::hint A command-line flag like -P overrides a value for one run without changing your source file.

=== step === concept
## Simulating params$wing in R

Run this R simulation using three months of dome logs (`Jan` to `Mar`). In a real `.qmd` file Quarto builds `params` from the YAML header automatically, so `params <- list(wing = "Orchid")` mimics that step here. Change `"Orchid"` to `"Alpine"` and run again to see the table and headline switch immediately.

Here `rep(..., each = 3)` repeats each dome three times in a row while `rep(..., times = 4)` cycles `Jan`, `Feb`, `Mar` four times (and the comma before `]` again keeps all columns):

```r
# Simulate params$wing filtering a 3-month conservatory log
suppressPackageStartupMessages(library(knitr))
dome_log <- data.frame(
  dome = rep(c("Alpine", "Desert", "Fern", "Orchid"), each = 3),
  month = rep(c("Jan", "Feb", "Mar"), times = 4),
  visitors = c(1500, 1640, 1820, 1200, 1310, 1450,
               1750, 1920, 2130, 2200, 2380, 2600),
  kwh = c(460, 435, 410, 360, 340, 320,
          520, 500, 480, 640, 670, 710),
  target_kwh = rep(c(450, 350, 500, 650), each = 3)
)
params <- list(wing = "Orchid")
one_dome <- dome_log[dome_log$dome == params$wing, ]
mar_row <- one_dome[one_dome$month == "Mar", ]
cat(knitr::kable(one_dome, row.names = FALSE), sep = "\n")
cat(sprintf("%s wing March: %d kWh (%+d vs %d target).\n",
            params$wing, mar_row$kwh, mar_row$kwh - mar_row$target_kwh,
            mar_row$target_kwh))
#> |dome   |month | visitors| kwh| target_kwh|
#> |:------|:-----|--------:|---:|----------:|
#> |Orchid |Jan   |     2200| 640|        650|
#> |Orchid |Feb   |     2380| 670|        650|
#> |Orchid |Mar   |     2600| 710|        650|
#> Orchid wing March: 710 kWh (+60 vs 650 target).
```

Orchid climbed each month: 640 kWh in Jan (10 under target), 670 kWh in Feb (20 over), and 710 kWh in Mar (+60 over its 650 kWh target). Switching `"Orchid"` to `"Alpine"` swaps in Alpine's three rows and a -40 kWh March gap.

=== step === concept
## Batching all four dome briefs

When you have four domes (or forty), typing render commands by hand gets old fast. A plain `for` loop in R can walk through every wing name, check each dome's March status, and build a distinct output filename every time.

Run the loop below to inspect the four briefs this template generates:

```r
# Loop across all four wings to print status lines and filenames
dome_log <- data.frame(
  dome = rep(c("Alpine", "Desert", "Fern", "Orchid"), each = 3),
  month = rep(c("Jan", "Feb", "Mar"), times = 4),
  kwh = c(460, 435, 410, 360, 340, 320, 520, 500, 480, 640, 670, 710),
  target_kwh = rep(c(450, 350, 500, 650), each = 3)
)
wings <- c("Alpine", "Desert", "Fern", "Orchid")
for (w in wings) {
  sub <- dome_log[dome_log$dome == w & dome_log$month == "Mar", ]
  gap <- sub$kwh - sub$target_kwh
  out_file <- paste0("brief-", tolower(w), ".html") # tolower() lowercases names for filenames
  cat(sprintf("%-6s | %d kWh | %+d (%s) -> %s\n",
              w, sub$kwh, gap, ifelse(gap > 0, "over target", "under target"), out_file))
}
#> Alpine | 410 kWh | -40 (under target) -> brief-alpine.html
#> Desert | 320 kWh | -30 (under target) -> brief-desert.html
#> Fern   | 480 kWh | -20 (under target) -> brief-fern.html
#> Orchid | 710 kWh | +60 (over target) -> brief-orchid.html
```

Here `%-6s` pads each dome name to 6 characters so the `|` bars align, and `paste0()` glues the filename pieces together with no spaces.

Alpine (-40), Desert (-30), and Fern (-20) all finished under target, while only Orchid (+60) exceeded target. Each dome receives its own file, from `brief-alpine.html` through `brief-orchid.html`.

=== step === concept
## Running the real render loop locally

On your own machine with Quarto and the `quarto` R package installed, run this local loop (using the `wings` vector from the previous step) to render all four HTML briefs in one pass (`execute_params` is the R equivalent of `-P`, and `output_file` is the R equivalent of `-o`):

<pre><code class="language-r"># Render one HTML brief per dome locally with Quarto&#10;wings &lt;- c("Alpine", "Desert", "Fern", "Orchid")&#10;for (w in wings) {&#10;  quarto::quarto_render("dome-brief.qmd", execute_params = list(wing = w),&#10;                        output_file = paste0("brief-", tolower(w), ".html"))&#10;}</code></pre>

=== step === quiz
## When -o is missing

You render `dome-brief.qmd` one after another for Alpine, Desert, Fern, and Orchid using `-P wing:...`, but forget to pass `-o` (a custom output filename). What happens?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct: without -o, every render writes to the default dome-brief.html, overwriting the previous wing so only Orchid remains.", "no":"Quarto happily overwrites the default output filename unless you give each parameter run its own filename with -o."}
- Quarto stops with an error on Desert until you rename Alpine's file.
- Each render overwrites dome-brief.html, so only the last wing survives.
- Quarto merges all four wings into a single tabbed HTML report.
::hint Without -o, all four renders target the exact same default filename: dome-brief.html.

=== step === tryit
## Parameterize a dome brief

Fill the two `____` blanks so the script works for whichever wing sits in `params$wing`. Filter `dome_log` using `params$wing` (not the literal word `"Alpine"`), and wrap `params$wing` in `tolower()` so `out_file` builds `brief-alpine.html`.

```r
# Filter March rows for params$wing and build a unique output filename
dome_log <- data.frame(
  dome = rep(c("Alpine", "Desert", "Fern", "Orchid"), each = 3),
  month = rep(c("Jan", "Feb", "Mar"), times = 4),
  kwh = c(460, 435, 410, 360, 340, 320, 520, 500, 480, 640, 670, 710),
  target_kwh = rep(c(450, 350, 500, 650), each = 3)
)
params <- list(wing = "Alpine")

one_dome <- dome_log[dome_log$dome == ____ & dome_log$month == "Mar", ]
gap <- one_dome$kwh - one_dome$target_kwh
out_file <- paste0("brief-", ____, ".html")
cat(sprintf("%s: %d kWh (%+d vs target) -> %s\n", params$wing, one_dome$kwh, gap, out_file))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*one_dome[ \\t]*(?:<-|=)[ \\t]*(?!dome_log\\s*\\x5B[^;\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?!subset[^;\\n]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?!dome_log\\s*(?:\\|>|%>%)[^;\\n]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?:(?=dome_log\\s*\\x5B\\s*(?:[^,;&\\x5D\\n]|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)*&)dome_log\\s*\\x5B)|(?=subset\\s*[(]\\s*dome_log\\s*,\\s*(?:[(][^,;&)\\n]*[)]|[^,;&)\\n])*&)subset\\s*[(]\\s*dome_log\\s*,|dome_log\\s*(?:\\|>|%>%)\\s*(?:dplyr::)?filter\\s*[(])\\s*(?:(?:(?:(?:dome_log\\$)?dome\\s*==\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)|params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*==\\s*(?:dome_log\\$)?dome)|[(]\\s*(?:(?:dome_log\\$)?dome\\s*==\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)|params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*==\\s*(?:dome_log\\$)?dome)\\s*[)])\\s*[&,]\\s*(?:(?:(?:dome_log\\$)?month\\s*==\\s*[\\\"']Mar[\\\"']|[\\\"']Mar[\\\"']\\s*==\\s*(?:dome_log\\$)?month)|[(]\\s*(?:(?:dome_log\\$)?month\\s*==\\s*[\\\"']Mar[\\\"']|[\\\"']Mar[\\\"']\\s*==\\s*(?:dome_log\\$)?month)\\s*[)])|(?:(?:(?:dome_log\\$)?month\\s*==\\s*[\\\"']Mar[\\\"']|[\\\"']Mar[\\\"']\\s*==\\s*(?:dome_log\\$)?month)|[(]\\s*(?:(?:dome_log\\$)?month\\s*==\\s*[\\\"']Mar[\\\"']|[\\\"']Mar[\\\"']\\s*==\\s*(?:dome_log\\$)?month)\\s*[)])\\s*[&,]\\s*(?:(?:(?:dome_log\\$)?dome\\s*==\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)|params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*==\\s*(?:dome_log\\$)?dome)|[(]\\s*(?:(?:dome_log\\$)?dome\\s*==\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)|params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*==\\s*(?:dome_log\\$)?dome)\\s*[)]))\\s*(?:,\\s*(?:,\\s*drop\\s*=\\s*(?:FALSE|F)\\s*)?\\x5D|[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*out_file[ \\t]*(?:<-|=)[ \\t]*(?:paste0\\s*[(]\\s*(?:\\\"brief-\\\"|'brief-')\\s*,\\s*tolower\\s*[(]\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*[)]\\s*,\\s*(?:\\\"\\.html\\\"|'\\.html')\\s*[)]|paste\\s*[(]\\s*(?:\\\"brief-\\\"|'brief-')\\s*,\\s*tolower\\s*[(]\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*[)]\\s*,\\s*(?:\\\"\\.html\\\"|'\\.html'),\\s*sep\\s*=\\s*(?:\\\"\\\"|'')\\s*[)]|sprintf\\s*[(]\\s*(?:fmt\\s*=\\s*)?(?:\\\"brief-%s\\.html\\\"|'brief-%s\\.html')\\s*,\\s*tolower\\s*[(]\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*[)]\\s*[)]|tolower\\s*[(]\\s*(?:paste0\\s*[(]\\s*(?:\\\"brief-\\\"|'brief-')\\s*,\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*,\\s*(?:\\\"\\.html\\\"|'\\.html')\\s*[)]|paste\\s*[(]\\s*(?:\\\"brief-\\\"|'brief-')\\s*,\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*,\\s*(?:\\\"\\.html\\\"|'\\.html'),\\s*sep\\s*=\\s*(?:\\\"\\\"|'')\\s*[)]|sprintf\\s*[(]\\s*(?:fmt\\s*=\\s*)?(?:\\\"brief-%s\\.html\\\"|'brief-%s\\.html')\\s*,\\s*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*one_dome[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)one_dome[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*out_file[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)out_file[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bone_dome\\b(?:[^\\n#;]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)one_dome[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*params(?:\\$wing|\\x5B\\x5B\\s*[\\\"']wing[\\\"']\\s*\\x5D\\x5D)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;[ \\t]*)?)out_file[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$","gate":true,"ok":"Parameterized and safe: change params$wing to Desert, Fern, or Orchid and both the filtered row and output filename follow automatically.","no":"Replace the first blank with params$wing and the second blank with tolower(params$wing)."}
::hint Read the active dome straight from the params list using params$wing.
::hint Lowercase the wing name for the filename with tolower(params$wing).
::solution
```r
# Filter March rows for params$wing and build a unique output filename
dome_log <- data.frame(
  dome = rep(c("Alpine", "Desert", "Fern", "Orchid"), each = 3),
  month = rep(c("Jan", "Feb", "Mar"), times = 4),
  kwh = c(460, 435, 410, 360, 340, 320, 520, 500, 480, 640, 670, 710),
  target_kwh = rep(c(450, 350, 500, 650), each = 3)
)
params <- list(wing = "Alpine")

one_dome <- dome_log[dome_log$dome == params$wing & dome_log$month == "Mar", ]
gap <- one_dome$kwh - one_dome$target_kwh
out_file <- paste0("brief-", tolower(params$wing), ".html")
cat(sprintf("%s: %d kWh (%+d vs target) -> %s\n", params$wing, one_dome$kwh, gap, out_file))
#> Alpine: 410 kWh (-40 vs target) -> brief-alpine.html
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Quarto Guide](https://quarto.org/docs/guide/): Official overview of `.qmd` authoring and rendering to HTML, PDF, and Word.
- [Quarto Execution Options](https://quarto.org/docs/computations/execution-options.html): Reference for `#|` chunk options and global YAML `execute:` defaults.
- [Quarto Inline Code](https://quarto.org/docs/computations/inline-code.html): Guide to embedding evaluated R values inside Markdown sentences.
- [Quarto Parameters](https://quarto.org/docs/computations/parameters.html): Documentation for YAML `params:`, `-P` command-line overrides, and parameter files.

=== step === complete
## Briefs that stay in sync

You can now structure a `.qmd` file from its YAML header, Markdown prose, `#|` chunks, and inline R expressions so numbers, tables, and charts never drift apart when late data arrives.

You also parameterized one template with YAML `params:` and `params$wing`, turning four copy-pasted files into a single source that builds fresh briefs for every dome with `-P` and `-o`.
