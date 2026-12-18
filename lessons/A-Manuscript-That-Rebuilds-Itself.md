---
title: "Meta-Analysis and Defensible Reporting Lesson 8: Reproducible Manuscripts (Quarto, targets, renv)"
catalog_blurb: "Turn a script that only ran once into one you can rerun and trust."
description: "See why a script that runs once with no error still is not reproducible, and the three tools, a literate document, a pipeline and a lockfile, that fix it."
keywords: "reproducibility, R Markdown, Quarto, literate programming, dependency aware pipeline, targets package, renv, environment lockfile, package versioning, set seed, hidden state, reproducible research"
post_type: "LESSON"
curriculum_id: "4.160.8"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "8"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Reporting-Standards-and-the-Checklist-That-Helps.html"
course_prev: "Pre-Registration-and-Open-Science-in-Practice.html"
---

=== step === cover
## Reproducible Manuscripts (Quarto, targets, renv)

Today let's understand how to make an analysis reproducible, starting with a script that worked once, on one laptop, and never again.

A researcher writes analysis.R to test whether a tutoring programme raised a group of students' follow-up test scores. They run it, and it finishes with a number and no error. They send it to a co-author. On the co-author's machine, it does not even start.

That script has four separate faults, each one hiding behind the line above it. Below is the whole file, loaded into a small repair tool, with nothing fixed yet. Click any line marked fault and read what it breaks.

::widget repro-repair {}

Each of the four faults is a separate reason why a script that finishes without an error can still fail the next person who runs it.

=== step === concept
## What it means for an analysis to actually reproduce

An analysis finishing without an error is not the same as an analysis reproducing. The analysis.R script ran all the way through once, on its author's machine, and it still is not reproducible. Reproducing means something more specific: the same code, started from a clean session that remembers nothing, gives the same numbers twice.

Here is an analysis that passes that test. A researcher wants to know whether a tutoring programme raised students' scores on a follow-up test. 300 students took part, split evenly: 150 went through the programme, 150 sat in a control group with no tutoring. Three of the students have no follow-up score, all three in the control group, so the code drops them before it computes anything.

Press Run.

```r
# Build the trial data, drop the missing scores, and bootstrap the programme's effect
set.seed(12345)
n <- 300
raw <- data.frame(
  id    = seq_len(n),
  arm   = rep(c("control", "programme"), each = n / 2),
  score = rnorm(n, mean = rep(c(50, 52.4), each = n / 2), sd = 6)
)
raw$score[c(7, 19, 88)] <- NA

trial <- raw[!is.na(raw$score), ]
keep  <- trial[, c("id", "arm", "score")]
nrow(keep)
#> [1] 297

round(tapply(keep$score, keep$arm, mean), 1)
#>   control programme 
#>      50.9      52.4 

boot <- replicate(2000, {
  i <- sample(nrow(keep), replace = TRUE)
  m <- tapply(keep$score[i], keep$arm[i], mean)
  unname(m["programme"] - m["control"])
})

cat("effect", round(mean(boot), 3),
    "  95% CI", round(quantile(boot, c(.025, .975)), 3), "\n")
#> effect 1.513   95% CI 0.141 2.895 
```

The line `raw$score[c(7, 19, 88)] <- NA` marks the scores in rows 7, 19 and 88 as missing on purpose, the same way three real students might never come back for the follow-up test. All three rows are in the control arm. Once the filter removes those rows, 297 students are left, 147 in the control group and 150 in the programme, and the group means already show a gap: 50.9 for control against 52.4 for the programme.

`boot` resamples those 297 rows 2000 times, with replacement, and recomputes the gap between the two group means each time. The spread of those 2000 gaps gives the 95% interval: 0.141 to 2.895. Run that whole block again, on a different machine, next year, and it gives back exactly 1.513 and exactly that interval, because `set.seed(12345)` fixes every random step the same way every time.

So reproducing does not mean that the script ran. It means that the script hands back the same answer from a cold start, as many times as anyone asks for it.

=== step === quiz
## Quick check: an error message is not the test

The analysis.R script ran clean the first time anyone tried it: no error, and a number came out at the end. Three of its four faults would stop it dead on a second machine as soon as the faulty line runs. Which fault would not?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The absolute path to a file that only exists on one laptop ::no
- The object called `cleaned`, built only in a console session and never saved into the script ::no
- No seed set before the bootstrap, so the random step starts from a different place each session ::ok Right. The other three each stop the script the moment their line runs, on any machine that does not belong to the author. A missing seed does not stop anything. It hands back a different number from the run before, and nothing on the screen says so.
- A function masked by a package attached too late in the script ::no Three of these four faults throw an error the instant the line runs: a path only one laptop has, an object nothing in the script builds, and a call to `select()` that goes to the wrong package. That happens because MASS is attached partway down the script and quietly takes the name over from dplyr. The fourth fault, no seed, is silent. The script still runs and still prints a number, and you find out that the number is wrong only when you run the script a second time and compare.

=== step === concept
## Literate documents: R Markdown and Quarto

Say the researcher now has to write this up: a short report stating the effect and showing a chart of the two group means. The ordinary way to do that is to run the analysis once, read the numbers off the console, and type 1.513 and 0.141 to 2.895 straight into a report by hand. That report is wrong the moment the data changes, because nothing connects the typed number back to the code that produced it. Suppose a fourth missing score turns up next week. The report still says 1.513, because somebody typed 1.513 into it and no code recomputes it.

A literate document fixes that problem. It is one file that holds the prose and the code. A build step, called rendering, runs the code and drops its real output back into the prose before anyone reads it. In R the two tools that do this are R Markdown, whose files end in .Rmd, and Quarto, its newer and more general successor, whose files end in .qmd. Both knit code and text together the same way.

Below is the anatomy of a short report built this way. Toggle between the source, which shows the prose and the code chunk as the author writes them, and the Rendered view, which shows what a reader sees once the code runs.

::widget doc-structure {"blocks":[{"type":"yaml","text":"title: Does the tutoring programme help?\nformat: html"},{"type":"prose","text":"## Result\n\nThe tutoring programme raised the follow-up score by **1.513** points on average, 95% CI 0.141 to 2.895."},{"type":"code","text":"keep |>\n  group_by(arm) |>\n  summarise(mean_score = mean(score)) |>\n  ggplot(aes(arm, mean_score)) +\n  geom_col()","chart":[{"x":"control","y":50.9},{"x":"programme","y":52.4}]}]}

Switch to Rendered. The headline sentence and the bar chart behind it are not typed in; they come out of the code chunk sitting right above them in the source. Change `keep` upstream, say a fourth score turns up missing, and the next render replaces 1.513 and that chart with whatever the new data gives. Nobody has to remember to update a sentence by hand.

[KEY INSIGHT]
A literate document cannot show a number the data disagrees with, because nobody types the number. The code computes it at render time, and it is the same code anyone else can run.

A literate document stops a report from drifting away from the data behind it. It does not fix a second failure, which shows up the moment an analysis has more than one file.

=== step === concept
## Dependency aware pipelines: rerunning only what changed

A rendered document takes care of one file, but a real analysis is rarely one file. This analysis already has three stages: a step that cleans the raw 300-student data, a step that bootstraps the effect from the cleaned data, and the manuscript that renders prose and a chart from the bootstrap result.

Change the raw data, say a fourth score turns up missing, and all three stages need to rerun, in that order: clean, then bootstrap, then render. If you forget to rerun the bootstrap, the manuscript renders a chart from a bootstrap result left on disk from last week. Nothing marks that result as stale, so the file sits there looking current.

You tell a dependency aware pipeline, once, what each stage reads and what it writes. The pipeline uses that information to build a map of what depends on what. When something changes, it reruns only the stages downstream of that change, in the right order, and leaves everything else alone. The R package built for this job is called targets.

Below is this analysis laid out as three stages in that pipeline. Each line under a stage says what makes that stage rerun.

::widget process-flow {"steps": [{"title": "Clean the trial data", "sub": "reruns whenever the raw 300-student file changes"}, {"title": "Bootstrap the effect", "sub": "reruns whenever the cleaned data changes, even if the raw file did not"}, {"title": "Render the manuscript", "sub": "reruns whenever the bootstrap result changes, or the prose changes"}]}

Change the raw data and all three boxes rerun, in order, because all three sit downstream of it. Fix a typo in the prose of the manuscript and only the manuscript reruns: the pipeline does not waste time rebootstrapping 2000 resamples that would come back identical.

A pipeline takes care of the step nobody remembered to rerun. One failure remains, and it has nothing to do with the code or the order the code runs in.

=== step === concept
## The same code, a different answer

Suppose you fix every fault in analysis.R, and the pipeline reruns the right stages in the right order. Run the script today and it gives 1.513. Will it still give 1.513 a year from now, on someone else's laptop?

Not necessarily. The script calls `sample()` and `tapply()`, and it uses whatever packages it attaches. The installed version of each package matters, because a different version can change a default argument, or change which of two same-named functions is in scope. That second problem is the load-order fault from analysis.R: dplyr and MASS both export a function called `select`, and an update to either package can quietly change which one a script calls.

The fix is an environment lockfile: a plain file that records the exact version of R and of every package you used to produce a result. In R, the renv package does this job. Running `renv::snapshot()` writes that record into a file called renv.lock.

```r-static
# Record the exact version of every package this analysis used (run this locally)
renv::snapshot()
```

renv.lock is plain JSON, one entry per package. The entry for dplyr looks like this:

```json
{
  "dplyr": {
    "Package": "dplyr",
    "Version": "1.2.1",
    "Source": "Repository"
  }
}
```

When you restore that file on another machine, or a year later on the same one, renv reinstalls exactly dplyr 1.2.1, not whatever version happens to be newest that week. The R session running on this page right now has one exact version of dplyr too, and you can read it off the same way renv would:

```r
# Check the exact version of dplyr the current session is running
library(dplyr)
packageVersion("dplyr")
#> [1] '1.2.1'
```

[NOTE]
A lockfile pins the packages and the R version. It does not pin the operating system or the hardware underneath, so two machines with an identical renv.lock can still differ at that lower layer. For most analyses, the packages are the layer that breaks.

That is the third failure: a result comes out right on one machine in one year and wrong on another, because nobody wrote down which exact versions it depended on.

=== step === widget
## Repairing the script that only worked once

Now go back to analysis.R and fix it. It has four faults, each with a different cause, and fixing three of them is not enough. The script counts as repaired only when all four are fixed, and the only way to prove that is to run it twice from scratch and check the second run against the first.

Click each flagged line, read why it breaks, and press the repair button underneath. The hidden state fault needs the script to build the data it uses, instead of asking for an object called `cleaned` that only ever existed in a console history. The absolute path fault needs a path inside the project instead of one laptop's desktop. The load order fault needs every package attached at the top of the file, before any line calls a function from those packages. And the seed fault needs one line, `set.seed()`, placed before the first random step.

Once you have repaired all four, press the "Run twice from a clean session" button.

::widget repro-repair {}

Watch what happens to the seed fault in particular. Repair the other three, and the script runs cleanly on the first pass every time, because a missing seed throws no error. Only the second pass exposes the missing seed: same script, same data, a different number. A normal code review never catches this fault, because nothing about the code looks wrong. The fault shows up only when you insist on running the script twice and comparing.

With all four repaired, both passes give the same effect and the same interval, from a session that started knowing nothing. When a reviewer says reproducible, they mean that agreement, not the absence of an error.

=== step === concept
## Choosing the tool for the failure in front of you
::prose-only recaps steps 4, 5, 6 and 7; no new visual earns its place here

Each of the three failures has a matching tool, and it helps to have the pairs written down in one place.

- A number in a report that no longer matches the data behind it: a literate document fixes that, because the code renders the number at build time and nobody types it by hand.
- A step nobody reran after something upstream changed: a dependency aware pipeline fixes that, because it reruns exactly the steps downstream of a change, in order.
- A result that comes out right on one machine or in one year and wrong on another: an environment lockfile fixes that, because it records the exact package versions a result depended on.
- Two clean runs of the same script giving two different answers: none of the three tools above fixes that. A seed set inside the script does, because you have to fix the randomness and not only the environment that runs it.

=== step === quiz
## Which tool stops which failure

A colleague reruns this project six months later. Since then, the raw data has picked up a new wave of students. They render the manuscript, and it still shows 1.513, the exact number from six months ago, because nothing told the bootstrap step to rerun on the new data before the manuscript rendered. Which of the three tools stops that?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- A literate document, since it ties every number in the text to the code that produced it ::no
- A dependency aware pipeline, since it reruns every step downstream of a change, in order, before anything renders ::ok Right. The manuscript rendered from an old bootstrap result sitting on disk, and nothing marked that result as stale. Of the three tools, only a dependency aware pipeline is built to notice an upstream change and rerun everything downstream of it, in order.
- An environment lockfile, since it fixes the exact versions of every package in use ::no
- A fixed seed inside the bootstrap step, since it makes that one step's randomness repeatable ::no A literate document ties a number to the code that renders it, but it does not check whether that code reran recently. A lockfile fixes which package versions are in use, not the order steps run in. And a fixed seed only fixes the randomness of one step; it says nothing about whether that step reran after the data changed. The one tool built to notice an upstream change and rerun everything downstream of it, in order, is a dependency aware pipeline.

=== step === tryit
## Your turn: fix the hidden-state fault

One line in this script still has the hidden-state fault: it depends on an object called `cleaned` that nothing on this page ever builds. `raw` is the 300-row data frame from earlier, with the same 300 students and the same three missing scores.

```r
# This line still filters cleaned, an object nothing on this page builds:
# trial <- cleaned[!is.na(cleaned$score), ]
# Rewrite it so it filters raw instead, the 300-row data frame already built
# earlier in this lesson, and still keeps only the rows with a real score.
# One line. Press Check when you have it.
```
::check {"regex": "raw[[]\\s*!is\\.na[(]raw\\$score[)]", "gate": true, "difficulty": "beginner", "ok": "Right: with cleaned swapped for raw in both places, the script no longer asks for an object it never built.", "no": "Use the same shape as the broken line above, and replace cleaned with raw in both places: raw[!is.na(raw$score), ]"}
::solution
```r
# Filter raw instead of cleaned, keeping only the rows with a real score
trial <- raw[!is.na(raw$score), ]
nrow(trial)
#> [1] 297
```

=== step === concept
## References

- [Reproducible research in computational science](https://doi.org/10.1126/science.1213847) - Peng (2011), Science 334(6060), 1226 to 1227. The paper that separates a script finishing without an error from a result someone else can regenerate.
- [R Markdown: The Definitive Guide](https://bookdown.org/yihui/rmarkdown/) - Xie, Allaire and Grolemund. The reference for the R Markdown literate document format.
- [The targets R package: a dynamic Make-like function-oriented pipeline toolkit for reproducibility and high-performance computing](https://doi.org/10.21105/joss.02959) - Landau (2021), Journal of Open Source Software 6(57), 2959. The paper behind targets, the dependency aware pipeline package.
- [renv: Project environments for R](https://rstudio.github.io/renv/articles/renv.html) - Ushey and Wickham. The documentation for renv, the package that writes the lockfile.
- [Reproducibility and Replicability in Science](https://doi.org/10.17226/25303) - National Academies of Sciences, Engineering, and Medicine (2019). The consensus report behind this definition of reproducibility: the same code and data give the same answer twice.

=== step === complete
## A result anyone, including its author, can get back

You have fixed four faults and learned three tools. analysis.R used to run once, on one laptop, and give an answer that nobody could get back, including its author six months later. It now runs cold, start to finish, and gives 1.513, 95% CI 0.141 to 2.895, the same two numbers every time.

A literate document renders that number and its chart from the data, so the text can never drift away from what the code computed. A dependency aware pipeline reruns only the stages downstream of whatever changed, in the right order, so no stage goes stale without anyone noticing. And a lockfile records the exact package versions behind the result, so the same code cannot quietly start answering differently a year from now.

None of that makes the finding more true. The three tools buy something narrower: a number that means the same thing to the next person who asks for it, including the researcher who ran it the first time.

Next, you will see the checklist a reviewer reads a report against, and which of this track's numbers each line of the checklist asks for.
