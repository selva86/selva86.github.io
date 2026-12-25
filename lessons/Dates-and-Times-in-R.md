---
title: "Strings & Dates Lesson 3: Dates and Times in R"
description: "Parse regional date strings into Date and POSIXct objects with lubridate, compute elapsed days, extract calendar parts, and convert time zones safely."
post_type: LESSON
curriculum_id: "1.5.3"
course_id: "nr-strings"
course_title: "Strings, Dates and Factors in R"
course_lesson: "3"
course_total: "4"
course_landing: "R-Foundations-Strings-Course.html"
course_prev: "Regular-Expressions-in-R.html"
course_next: "Factors-with-forcats.html"
lesson_access: "free"
track: "foundations"
target_minutes: "13"
webr: true
mathjax: false
catalog_blurb: "Parse messy date strings, compute elapsed days, and convert time zones."
---

=== step === cover
## Dates and Times in R
<img src="www/lesson-scenes/Dates-and-Times-in-R.webp" alt="Minimalist pocket clock with plain tick marks and offset hands connected by a curved arrow to a tilted blank calendar grid with two highlighted day tiles" class="lesson-scene-img">

HarborLine manages container arrivals across three partner ports, and each port sends dates in its own text format. On March 14, 2026, Rotterdam logs `"14/03/2026"`, Boston logs `"03-14-2026"`, and Tokyo logs `"2026-03-14"`.

Left as plain text, R treats those three strings as unrelated words. Sorting puts April ahead of March, subtracting two dates fails, and a Tokyo handover stamped `15:00` looks seven hours later than a Rotterdam departure at `08:00`, even though Tokyo actually happened one hour earlier on the global clock.

How do you turn messy regional strings into real calendar and clock objects that R can sort, subtract, summarize, and align across time zones?

=== step === concept
## Why Plain Text Breaks Date Logic

When a date sits inside quotes, R stores it as a **character string**, not a calendar day. It compares strings letter by letter from left to right, just like words in a dictionary.

Run the block below with three versions of March 14 plus an April 2 Rotterdam arrival (`"02/04/2026"`).

```r
# Compare how R sorts and tests dates when they stay plain text
raw_dates <- c("14/03/2026", "03-14-2026", "2026-03-14", "02/04/2026")
sort(raw_dates)
"14/03/2026" == "2026-03-14"
#> [1] "02/04/2026" "03-14-2026" "14/03/2026" "2026-03-14"
#> [1] FALSE
```

April 2 jumps to the front because `"02"` comes before `"03"`, `"14"`, and `"20"`. And R says `"14/03/2026"` and `"2026-03-14"` are unequal. To fix both bugs, you need a true `Date` object.

=== step === concept
## Parse Letter Order with dmy(), mdy(), and ymd()

The `lubridate` package reads dates by matching the **order of day, month, and year** in your input text. Pick `dmy()`, `mdy()`, or `ymd()` to match the string you were handed.

<img src="www/lesson-diagrams/Dates-and-Times-in-R/parse-to-date.svg" alt="Diagram showing Rotterdam 14/03/2026 passing through dmy(), Boston 03-14-2026 passing through mdy(), and Tokyo 2026-03-14 passing through ymd(), all converging to one ISO 8601 Date object 2026-03-14" class="lesson-diagram">

Notice `suppressPackageStartupMessages()` around `library(lubridate)` below: it quiets routine package startup notes so only the R results print.

```r
# Parse three regional strings into the same ISO 8601 Date object
suppressPackageStartupMessages(library(lubridate))
rotterdam <- dmy("14/03/2026")
boston <- mdy("03-14-2026")
tokyo <- ymd("2026-03-14")
c(rotterdam = rotterdam, boston = boston, tokyo = tokyo)
rotterdam == tokyo
class(tokyo)
mdy("Mar 14, 2026")
#>    rotterdam       boston        tokyo
#> "2026-03-14" "2026-03-14" "2026-03-14"
#> [1] TRUE
#> [1] "Date"
#> [1] "2026-03-14"
```

All four inputs turn into `"2026-03-14"`, which is **ISO 8601** (`YYYY-MM-DD`), the standard layout R uses to display every `Date`. That gives `TRUE` for `rotterdam == tokyo` and `"Date"` from `class(tokyo)`. Separators like `/`, `-`, commas, and spelled month names all parse automatically (base R's `strptime()` uses `%Y`/`%m`/`%d` format codes for rigid custom layouts).

=== step === quiz
## Check: Match Format to Parser

Each partner port wrote March 14, 2026 in a different order. Pair each raw string with the `lubridate` helper that parses it cleanly.

::match {"gate":true, "prompt":"Match each port date string to the parser that reads its field order.", "pairs":[["14/03/2026 (Rotterdam)","dmy()"],["03-14-2026 (Boston)","mdy()"],["2026-03-14 (Tokyo)","ymd()"]], "ok":"Exact match. Match the letters d, m, and y to the order the day, month, and year appear in the text.", "no":"Look at where 2026, 03, and 14 sit in each string. Pick y first if year comes first, d first if day comes first, or m first if month comes first."}
::hint Find which slot holds 14 (the day, since there is no month 14) and which slot holds 2026 (the year).

=== step === concept
## Parse Timestamps into POSIXct with ymd_hms()

When a berth schedule adds a clock time like `"2026-03-14 08:30:00"`, append `_hms` to the same letter-order helpers (`ymd_hms()` or `dmy_hms()`).

```r
# Parse year-first and day-first timestamps into POSIXct objects
suppressPackageStartupMessages(library(lubridate))
depart_utc <- ymd_hms("2026-03-14 08:30:00")
depart_utc
class(depart_utc)
dmy_hms("14/03/2026 08:30:00")
#> [1] "2026-03-14 08:30:00 UTC"
#> [1] "POSIXct" "POSIXt"
#> [1] "2026-03-14 08:30:00 UTC"
```

Without a time zone argument, `lubridate` attaches **UTC** (Coordinated Universal Time, the shared global reference clock) by default. R stores a `POSIXct` date-time internally as seconds since `1970-01-01 00:00:00 UTC`, which makes comparing and subtracting timestamps fast. `"POSIXt"` is simply R's paired general date-time label that travels alongside `"POSIXct"`, which is why `class()` prints two names.

=== step === quiz
## Check: Predict the Parsed Output

Before moving on to date math, check one common parsing mistake: suppose someone accidentally passes a Rotterdam day-first date to the month-first helper `mdy()`.

::predict {"correct":2, "gate":true, "code":"mdy(\"14-03-2026\")", "ok":"Right. There is no 14th month, so mdy() refuses to guess, warns that the format failed to parse, and returns NA.", "no":"Remember what the m in mdy() promises: it expects the first number (14) to be a month between 1 and 12."}
- "2026-03-14"
- NA with a warning that the format failed to parse
- "2026-14-03"
::hint Look at the first letter of mdy(): it reads 14 as the month.

=== step === concept
## Compute Elapsed Days Between Dates

Once departure and arrival values are true `Date` objects, subtracting them gives the exact calendar gap.

```r
# Subtract arrival and departure dates, then convert to plain numbers
suppressPackageStartupMessages(library(lubridate))
depart <- dmy(c("14/03/2026", "18/03/2026"))
arrive <- mdy(c("03-25-2026", "04-01-2026"))
gap <- arrive - depart
gap
transit_days <- as.numeric(gap, units = "days")
transit_days
mean(transit_days)
#> Time differences in days
#> [1] 11 14
#> [1] 11 14
#> [1] 12.5
```

Subtraction returns a `difftime` object labeled with the `"Time differences in days"` header. Wrapping it in `as.numeric(..., units = "days")` converts it into plain numbers you can average or plot: the two voyages took 11 and 14 days, and `mean(transit_days)` gives an average of 12.5 days.

Pinning `units = "days"` also guarantees the unit stays days even if another pair of timestamps is hours or weeks apart. For `POSIXct` timestamps, you can swap in `units = "hours"` or `units = "mins"`.

=== step === concept
## Shift Dates Forward and Back with days() and weeks()

HarborLine adds a 3-day customs hold after every arrival and closes cargo bookings two weeks before departure. With `lubridate`, you can add or subtract human calendar units directly using `days()` and `weeks()`.

```r
# Add a 3-day customs hold and subtract a 2-week booking cutoff
suppressPackageStartupMessages(library(lubridate))
depart <- dmy(c("14/03/2026", "18/03/2026"))
arrive <- mdy(c("03-25-2026", "04-01-2026"))
arrive + days(3)
depart - weeks(2)
#> [1] "2026-03-28" "2026-04-04"
#> [1] "2026-02-28" "2026-03-04"
```

Adding `days(3)` puts the two customs-clearance dates at `"2026-03-28"` and `"2026-04-04"`. Subtracting `weeks(2)` keeps `2026-03-18` inside March (`"2026-03-04"`), whereas `2026-03-14` minus two weeks rolls cleanly across the month boundary into February (`"2026-02-28"`, since 2026 is not a leap year).

=== step === quiz
## Check: Estimate the Total Turnaround

A vessel leaves Boston on `2026-03-14`, sails for 11 days (arriving `2026-03-25`), and sits in a 3-day customs hold (clearing `2026-03-28`).

::slider-guess {"gate":true, "min":5, "max":25, "step":1, "start":10, "answer":14, "tol":0, "label":"Total days from March 14 departure until customs clears", "unit":" days", "ok":"Spot on: 11 days at sea plus 3 days in customs equals 14 days (March 14 to March 28).", "no":"Add the 11-day sailing gap and the 3-day customs hold together."}
::hint Count the gap from 2026-03-14 to 2026-03-25, then add days(3).

=== step === tryit
## Your Turn: Parse and Measure a Voyage

Complete the two blanks so R parses Rotterdam's departure date `"14/03/2026"` into a `Date` and computes `transit_days` as a plain positive number of days between `arrive` and `depart`.

```r
# Parse Rotterdam and Boston dates, then compute elapsed transit days
suppressPackageStartupMessages(library(lubridate))
depart <- ____("14/03/2026")
arrive <- mdy("03-26-2026")
transit_days <- as.numeric(____, units = "days")
transit_days
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*depart[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*depart[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*arrive[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*arrive[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*transit_days[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*transit_days[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*depart[ \\t]*(?:<-|=)[ \\t]*(?:lubridate::)?dmy[ \\t]*[(][ \\t]*(?:\"14/03/2026\"|'14/03/2026')[ \\t]*[)][ \\t]*(?:;(?![ \\t]*(?:#|\\r?(?:\\n|$)))|(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*arrive[ \\t]*(?:<-|=)[ \\t]*(?:lubridate::)?mdy[ \\t]*[(][ \\t]*(?:\"03-26-2026\"|'03-26-2026')[ \\t]*[)][ \\t]*(?:;(?![ \\t]*(?:#|\\r?(?:\\n|$)))|(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*transit_days[ \\t]*(?:<-|=)[ \\t]*(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*(?:arrive[ \\t]*-[ \\t]*depart[ \\t]*,[ \\t]*(?:units[ \\t]*=[ \\t]*)?(?:\"days\"|'days')|(?:base::)?difftime[ \\t]*[(][ \\t]*arrive[ \\t]*,[ \\t]*depart(?:[ \\t]*,[ \\t]*units[ \\t]*=[ \\t]*(?:\"days\"|'days')[ \\t]*[)](?:[ \\t]*,[ \\t]*units[ \\t]*=[ \\t]*(?:\"days\"|'days'))?|[ \\t]*[)][ \\t]*,[ \\t]*units[ \\t]*=[ \\t]*(?:\"days\"|'days')))[ \\t]*[)](?=[ \\t]*(?:;|#[^\\r\\n]*|$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean parse and subtraction. dmy() turns 14/03/2026 into 2026-03-14, and arrive - depart gives 12 days.", "no":"Check both blanks: match day-first order on depart, and subtract depart from arrive inside as.numeric(..., units = \"days\")."}
::hint First blank (depart): 14 is the day, 03 is the month, and 2026 is the year, so use dmy().
::hint Second blank (transit_days): write arrive - depart so the elapsed gap is positive (12), not negative (-12).
::solution
```r
# Parse Rotterdam and Boston dates, then compute elapsed transit days
suppressPackageStartupMessages(library(lubridate))
depart <- dmy("14/03/2026")
arrive <- mdy("03-26-2026")
transit_days <- as.numeric(arrive - depart, units = "days")
transit_days
#> [1] 12
```

=== step === concept
## Extract Calendar Parts with year(), month(), and wday()

Port supervisors often need to group arrivals by year, month, or weekday rather than exact calendar date. `year()`, `month()`, and `wday()` pull those parts straight out of a `Date` or `POSIXct` vector.

```r
# Pull year, month labels, and weekday labels from five arrival dates
suppressPackageStartupMessages(library(lubridate))
arrivals <- ymd(c("2026-03-14", "2026-03-18", "2026-03-20", "2026-03-25", "2026-04-02"))
year(arrivals)
month(arrivals, label = TRUE)
wday(arrivals, label = TRUE)
#> [1] 2026 2026 2026 2026 2026
#> [1] Mar Mar Mar Mar Apr
#> 12 Levels: Jan < Feb < Mar < Apr < May < Jun < Jul < Aug < Sep < ... < Dec
#> [1] Sat Wed Fri Wed Thu
#> Levels: Sun < Mon < Tue < Wed < Thu < Fri < Sat
```

`year(arrivals)` returns five `2026`s (one per ship). Passing `label = TRUE` to `month()` or `wday()` returns ordered text labels (`Mar`, `Sat`) instead of raw numbers, and the `Levels:` line shows true calendar order rather than alphabetical order.

=== step === concept
## Full Names and Monday-First Weeks

By default, `label = TRUE` abbreviates names to three letters, and numeric `wday()` uses the US convention where Sunday is `1`. Pass `abbr = FALSE` for full month or weekday names, and pass `week_start = 1` when you want Monday to be `1` (so Saturday becomes `6` instead of `7`).

```r
# Show full weekday names and Monday-first weekday numbers
suppressPackageStartupMessages(library(lubridate))
arrivals <- ymd(c("2026-03-14", "2026-03-18", "2026-03-20", "2026-03-25", "2026-04-02"))
wday(arrivals, label = TRUE, abbr = FALSE)
wday(arrivals, week_start = 1)
#> [1] Saturday  Wednesday Friday    Wednesday Thursday
#> 7 Levels: Sunday < Monday < Tuesday < Wednesday < Thursday < ... < Saturday
#> [1] 6 3 5 3 4
```

Both options work cleanly in reports: spelled-out names like `Saturday` read well in tables, and `week_start = 1` aligns weekday numbers with ISO Monday-through-Sunday shipping schedules.

=== step === widget
## Explore HarborLine Arrivals by Weekday

HarborLine logged 21 vessel arrivals in March 2026 and counted them with `table(wday(march_ships, label = TRUE, week_start = 1))`. Switch between `bar` and `line` below to inspect which days need full crane crews, then press Run to draw the same chart with `ggplot2`.

::widget chart-plotter {"data":[{"x":"Mon","y":4},{"x":"Tue","y":1},{"x":"Wed","y":6},{"x":"Thu","y":2},{"x":"Fri","y":5},{"x":"Sat","y":2},{"x":"Sun","y":1}],"geoms":["bar","line"],"x":"weekday","y":"arrivals","code":{"bar":"ggplot(df, aes(factor(weekday, levels = c(\"Mon\", \"Tue\", \"Wed\", \"Thu\", \"Fri\", \"Sat\", \"Sun\")), arrivals)) +\n  geom_col() +\n  labs(x = \"weekday\", y = \"arrivals\")","line":"ggplot(df, aes(factor(weekday, levels = c(\"Mon\", \"Tue\", \"Wed\", \"Thu\", \"Fri\", \"Sat\", \"Sun\")), arrivals, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"weekday\", y = \"arrivals\")"}}

The bar view makes peak demand obvious: Wednesday (6 ships) and Friday (5 ships) account for more than half of the 21 arrivals. Switching to `line` highlights those mid-week peaks on Wed (6) and Fri (5) against the quietest days on Tue (1) and Sun (1).

=== step === quiz
## Check: Fill in the Weekday Extraction

Fill both blank argument names to print full weekday names like `Saturday` instead of numbers or three-letter abbreviations.

::fill-blank {"gate":true, "prompt":"To print full weekday names like Saturday, call wday(arrivals, ___ = TRUE, ___ = FALSE).", "blanks":["label","abbr"], "bank":["label","abbr","units","week_start"], "ok":"Exactly right. label = TRUE asks for weekday names, and abbr = FALSE turns off abbreviations.", "no":"Look for the two arguments that turn numbers into text names and disable short abbreviations."}
::hint The first argument switches numeric output to ordered names (TRUE).
::hint The second argument turns off three-letter abbreviations (FALSE).

=== step === concept
## Map Ports to IANA Time Zones

So far every date sat on a single port's calendar; now let's line up HarborLine's ports on their real local clocks:

| Port | IANA Time Zone |
| --- | --- |
| Rotterdam | `"Europe/Amsterdam"` |
| Boston | `"America/New_York"` |
| Tokyo | `"Asia/Tokyo"` |
| Shared clock | `"UTC"` |

Each entry is an **IANA time zone** (from the global Internet Assigned Numbers Authority registry) in `"Region/City"` format. R avoids abbreviations like `"EST"` or `"CST"` for input because they collide across countries and ignore seasonal clock shifts. IANA assigns one anchor city per zone, so Rotterdam uses `"Europe/Amsterdam"` rather than `"Europe/Rotterdam"`, and Boston uses `"America/New_York"`.

=== step === concept
## Convert Clocks Safely with with_tz()

To view a valid `07:00 UTC` departure across Rotterdam, Boston, and Tokyo clocks, pass it to `with_tz()` with `tzone =` (positional order works too). Note that `ymd_hms()` names its zone argument `tz =`, while `with_tz()` names it `tzone =`.

```r
# Display 07:00 UTC on Rotterdam, Boston, and Tokyo clocks
suppressPackageStartupMessages(library(lubridate))
dep_utc <- ymd_hms("2026-03-14 07:00:00", tz = "UTC")
dep_rtm <- with_tz(dep_utc, tzone = "Europe/Amsterdam")
dep_bos <- with_tz(dep_utc, tzone = "America/New_York")
dep_tyo <- with_tz(dep_utc, tzone = "Asia/Tokyo")
dep_rtm
dep_bos
dep_tyo
dep_utc == dep_tyo
#> [1] "2026-03-14 08:00:00 CET"
#> [1] "2026-03-14 03:00:00 EDT"
#> [1] "2026-03-14 16:00:00 JST"
#> [1] TRUE
```

R accepts full IANA names as *input* and prints local abbreviations for *display* (`CET` in Rotterdam, `EDT` for daylight time in Boston on March 14, and `JST` in Tokyo), and `dep_utc == dep_tyo` returns `TRUE` because all three mark the exact same instant.

=== step === quiz
## Quick Check: Does with_tz() Change the Instant?

You call `dep_tyo <- with_tz(dep_utc, tzone = "Asia/Tokyo")` on a valid `07:00 UTC` departure. What changes?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. with_tz() keeps the exact same physical instant (so dep_utc == dep_tyo is TRUE) and only updates the displayed clock.", "no":"Look back at the equality test after converting 07:00 UTC to Tokyo time: dep_utc == dep_tyo returned TRUE."}
- Both the displayed clock and the underlying physical instant shift forward by 9 hours.
- The displayed clock stays at 07:00 while only the zone label changes to JST.
- The displayed clock changes to 16:00 JST, while the physical instant stays identical.
::hint Remember what dep_utc == dep_tyo printed right below the three port clocks.

=== step === concept
## Solve the Tokyo vs Rotterdam Handover

Now revisit the puzzle from the opening dispatch sheet: a Tokyo confirmation stamped `15:00` versus a Rotterdam departure at `08:00`. Parse Tokyo in `"Asia/Tokyo"`, convert Rotterdam's `07:00 UTC` departure to `"Europe/Amsterdam"` (which displays as `08:00 CET`), and subtract them.

```r
# Subtract Tokyo's 15:00 JST handover from Rotterdam's 08:00 CET departure
suppressPackageStartupMessages(library(lubridate))
tyo_confirm <- ymd_hms("2026-03-14 15:00:00", tz = "Asia/Tokyo")
dep_rtm <- with_tz(ymd_hms("2026-03-14 07:00:00", tz = "UTC"), tzone = "Europe/Amsterdam")
as.numeric(dep_rtm - tyo_confirm, units = "hours")
#> [1] 1
```

The result is `1` hour, confirming Tokyo happened **before** Rotterdam departed. R compares the underlying physical instants (`07:00 UTC` vs `06:00 UTC`, since Tokyo is 9 hours ahead of UTC) rather than the printed local clock hours (`08:00` vs `15:00`).

=== step === concept
## Fix a Wrong Zone Label with force_tz()

What if an import script forgot to set `tz`, so a Rotterdam dock clock reading `08:00` got stamped as `08:00 UTC` by mistake? Calling `with_tz()` would turn it into `09:00 CET`, locking in a one-hour error.

Use `force_tz()` (which also takes `tzone =`, just like `with_tz()`) to repair a wrong zone label. It keeps the written clock digits (`08:00:00`) and swaps the zone tag, which **shifts the underlying physical instant**.

<img src="www/lesson-diagrams/Dates-and-Times-in-R/with-vs-force-tz.svg" alt="Two horizontal UTC timelines comparing with_tz(), which keeps the marker pinned at 08:00 UTC while displaying 09:00 CET, against force_tz(), which keeps the clock digits 08:00 and shifts the physical marker one hour earlier to 07:00 UTC" class="lesson-diagram">

```r
# Compare with_tz() vs force_tz() on a Rotterdam timestamp mislabeled as UTC
suppressPackageStartupMessages(library(lubridate))
wrong_utc <- ymd_hms("2026-03-14 08:00:00", tz = "UTC")
with_tz(wrong_utc, "Europe/Amsterdam")
fixed_rtm <- force_tz(wrong_utc, "Europe/Amsterdam")
fixed_rtm
with_tz(fixed_rtm, "UTC")
as.numeric(with_tz(wrong_utc, "Europe/Amsterdam") - fixed_rtm, units = "hours")
#> [1] "2026-03-14 09:00:00 CET"
#> [1] "2026-03-14 08:00:00 CET"
#> [1] "2026-03-14 07:00:00 UTC"
#> [1] 1
```

Checking `with_tz(fixed_rtm, "UTC")` confirms the shift: the repaired Rotterdam departure really happened at `07:00:00 UTC`, one hour earlier than the mistaken `08:00:00 UTC` stamp.

=== step === quiz
## Check: Choose with_tz() or force_tz()

Select the **two** statements that accurately describe `with_tz()` and `force_tz()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. with_tz() preserves the physical instant and changes the displayed clock; force_tz() preserves the written clock digits and replaces a wrong zone tag.", "no":"Think about what stays pinned in each function: with_tz() pins the instant on the timeline, while force_tz() pins the digits on the wall clock."}
- with_tz() keeps the same physical instant and only changes the displayed clock.
- with_tz() shifts the physical instant whenever you pass a different city name.
- force_tz() keeps the written clock digits and attaches the true time zone label.
- force_tz() is the right tool for showing a valid UTC meeting time in Boston time.
::hint One function is for displaying a correct timestamp in a new zone; the other is for repairing a mislabeled timestamp.

=== step === concept
## Putting It Together: One Clean Dispatch Log

Here is HarborLine's four-vessel schedule built with four core steps from this lesson: region-specific parsing, UTC alignment with `with_tz()`, elapsed days with `as.numeric(..., units = "days")`, and weekday labels with `wday(..., label = TRUE)`. Notice `as_date()` converts each UTC `POSIXct` timestamp to its plain `Date` so subtracting it from `arrive` gives clean whole days.

```r
# Combine parsing, UTC alignment, elapsed days, and weekday labels in one table
suppressPackageStartupMessages(library(lubridate))
dispatch <- data.frame(
  vessel = c("North", "Baltic", "Pacific", "Harbor"),
  depart_utc = c(
    with_tz(ymd_hms("2026-03-14 08:00:00", tz = "Europe/Amsterdam"), "UTC"),
    with_tz(ymd_hms("2026-03-15 09:00:00", tz = "America/New_York"), "UTC"),
    with_tz(ymd_hms("2026-03-14 15:00:00", tz = "Asia/Tokyo"), "UTC"),
    with_tz(ymd_hms("2026-03-18 07:30:00", tz = "Europe/Amsterdam"), "UTC")
  ),
  arrive = c(mdy("03-25-2026"), mdy("03-26-2026"), ymd("2026-03-28"), mdy("04-01-2026"))
)
dispatch$transit_days <- as.numeric(dispatch$arrive - as_date(dispatch$depart_utc), units = "days")
dispatch$day <- wday(dispatch$arrive, label = TRUE)
dispatch[order(dispatch$depart_utc), ]
#>    vessel          depart_utc     arrive transit_days day
#> 3 Pacific 2026-03-14 06:00:00 2026-03-28           14 Sat
#> 1   North 2026-03-14 07:00:00 2026-03-25           11 Wed
#> 2  Baltic 2026-03-15 13:00:00 2026-03-26           11 Thu
#> 4  Harbor 2026-03-18 06:30:00 2026-04-01           14 Wed
```

Sorting by `depart_utc` puts `Pacific` first (`06:00 UTC`), ahead of `North` (`07:00 UTC`), even though `Pacific` started out as row 3 with the larger local hour (`15:00`).

=== step === quiz
## Check: Order the Dispatch Comparison

Put these four steps in order to compute how many hours earlier a Tokyo confirmation happened than a Rotterdam departure.

::reorder {"gate":true, "prompt":"Drag the steps into the order you should run them in R.", "ok":"Right order. Start with the raw text from both ports, parse each string with its true IANA zone, subtract the POSIXct instants, and convert the gap to numeric hours.", "no":"Begin with the raw strings from both ports, turn them into POSIXct timestamps with their true IANA zones, subtract, then convert to a plain number."}
- Start with the raw character timestamps from both ports.
- Parse each string with ymd_hms() using its true IANA zone ("Europe/Amsterdam" and "Asia/Tokyo").
- Subtract the two POSIXct timestamps to get their elapsed gap.
- Wrap the difference in as.numeric(..., units = "hours") to get a plain number.
::hint Raw character timestamps come first, then parsing into POSIXct in real zones, then subtraction, and finally converting the gap to hours.

=== step === tryit
## Your Turn: Fix a Missing Zone and Convert to Boston

A Rotterdam departure (`08:00` local time) was accidentally parsed as `UTC`. Fill both blanks: first repair the wrong label to `"Europe/Amsterdam"`, then display that repaired instant in Boston (`"America/New_York"`).

```r
# Fix the wrong UTC zone label, then display the instant in Boston time
suppressPackageStartupMessages(library(lubridate))
wrong_utc <- ymd_hms("2026-03-14 08:00:00", tz = "UTC")
true_rotterdam <- ____(wrong_utc, tzone = "Europe/Amsterdam")
boston_time <- ____(true_rotterdam, tzone = "America/New_York")
boston_time
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*wrong_utc[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*wrong_utc[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*true_rotterdam[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*true_rotterdam[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*boston_time[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*boston_time[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*wrong_utc[ \\t]*(?:<-|=)[ \\t]*(?:lubridate::)?ymd_hms[ \\t]*[(][ \\t]*(?:\"2026-03-14 08:00:00\"|'2026-03-14 08:00:00')(?:[ \\t]*,[ \\t]*tz[ \\t]*=[ \\t]*(?:\"UTC\"|'UTC'))?[ \\t]*[)][ \\t]*(?:;(?![ \\t]*(?:#|\\r?(?:\\n|$)))|(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*true_rotterdam[ \\t]*(?:<-|=)[ \\t]*(?:lubridate::)?force_tz[ \\t]*[(][ \\t]*wrong_utc[ \\t]*,[ \\t]*(?:tzone[ \\t]*=[ \\t]*)?(?:\"Europe/Amsterdam\"|'Europe/Amsterdam')[ \\t]*[)][ \\t]*(?:;(?![ \\t]*(?:#|\\r?(?:\\n|$)))|(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*boston_time[ \\t]*(?:<-|=)[ \\t]*(?:lubridate::)?with_tz[ \\t]*[(][ \\t]*true_rotterdam[ \\t]*,[ \\t]*(?:tzone[ \\t]*=[ \\t]*)?(?:\"America/New_York\"|'America/New_York')[ \\t]*[)](?=[ \\t]*(?:;|#[^\\r\\n]*|$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. force_tz() repairs the missing Rotterdam label without changing 08:00, and with_tz() converts that true instant to 03:00 EDT in Boston.", "no":"First fix the mislabeled digits with force_tz(), then convert the repaired instant to Boston time with with_tz()."}
::hint First blank (true_rotterdam): the clock digits 08:00 are right but the UTC label is wrong, so use force_tz().
::hint Second blank (boston_time): true_rotterdam now carries the right instant, so display it in Boston with with_tz().
::solution
```r
# Fix the wrong UTC zone label, then display the instant in Boston time
suppressPackageStartupMessages(library(lubridate))
wrong_utc <- ymd_hms("2026-03-14 08:00:00", tz = "UTC")
true_rotterdam <- force_tz(wrong_utc, tzone = "Europe/Amsterdam")
boston_time <- with_tz(true_rotterdam, tzone = "America/New_York")
boston_time
#> [1] "2026-03-14 03:00:00 EDT"
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R for Data Science (2e), Chapter 17: Dates and times](https://r4ds.hadley.nz/datetimes.html) - comprehensive walkthrough of parsing, components, and time zones with `lubridate`.
- [lubridate package documentation](https://lubridate.tidyverse.org/) - official overview and function index for `Date` and `POSIXct` workflows.
- [with_tz() reference](https://lubridate.tidyverse.org/reference/with_tz.html) - display an existing instant in a different IANA time zone.
- [force_tz() reference](https://lubridate.tidyverse.org/reference/force_tz.html) - replace a wrong time zone label while keeping the clock reading fixed.
- [IANA Time Zone Database](https://www.iana.org/time-zones) - canonical registry of city-based `"Region/City"` time-zone identifiers used by R.

=== step === complete
## You Can Now Work Safely with Dates and Times

You turned messy Rotterdam, Boston, and Tokyo text strings into true `Date` and `POSIXct` objects with `dmy()`, `mdy()`, `ymd()`, and `ymd_hms()`, computed elapsed gaps with `as.numeric(..., units = "days")`, shifted deadlines with `days()` and `weeks()`, and extracted readable labels with `year()`, `month()`, and `wday()`.

You also solved the cross-port clock problem: `with_tz()` keeps the physical instant pinned when converting to another city's clock, while `force_tz()` keeps the clock digits pinned when fixing a mislabeled time zone.
