---
title: "Joining Data Lesson 1: Joining Tables"
post_type: "LESSON"
course_id: "da-joins"
course_title: "Joining and Reshaping Data in R"
course_lesson: "1"
course_total: "3"
course_landing: "Join-Reshape-Course.html"
course_prev: ""
course_next: "Pivoting-Long-and-Wide-in-R.html"
curriculum_id: "2.2.1"
lesson_access: "free"
track: "da"
difficulty: "beginner"
webr: true
mathjax: false
target_minutes: "14"
catalog_blurb: "Combine keyed tables, audit mismatches, and prevent duplicate row explosions."
description: "Learn dplyr mutating joins, filtering joins, join_by() range matching, and duplicate-key guards using neighborhood tool-rental tables in interactive R."
---

=== step === cover
## Joining Tables

<img src="www/lesson-scenes/Joining-Tables-in-R.webp" alt="Three emerald row cards with circle, triangle, and square keys on the left: the circle matches one tan card, the triangle forks into two stacked amber cards, and the square points to an empty dashed outline" class="lesson-scene-img">

A neighborhood tool-rental shop logged 4 checkouts this week totaling $100 in rental fees. The manager wants each borrower's name attached from the members list so everyone gets an accurate receipt.

After someone stitched the two lists together, the summary still had 4 rows, yet total fees jumped from $100 to $115. One borrower appeared twice in the members list and got billed twice for a $40 saw rental, while a $25 walk-in checkout vanished because that ID was missing from the members list.

How do you combine two tables in R so unmatched rows stay visible and duplicate IDs cannot silently inflate your totals?

=== step === concept
## Meet the Two Tables and Their Shared Key

In R, related data usually lives in separate tables instead of one giant spreadsheet. Here are the shop's weekly `loans` and `members` tables, linked by a shared **key** column (`member_id`) whose values identify matching rows across both tables.

Run the block below to build and print both tables. We start with clean unique IDs in `members` before adding the duplicate borrower back later to trace the $115 bug. Notice that `M104` appears only in `loans`, and `M105` appears only in `members`.

```r
# Build the tool-rental loans and members tables inline
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

loans
members
#> # A tibble: 4 × 4
#>   loan_id member_id tool     fee
#>     <int> <chr>     <chr>  <dbl>
#> 1       1 M101      Drill     20
#> 2       2 M102      Saw       40
#> 3       3 M103      Ladder    15
#> 4       4 M104      Sander    25
#> # A tibble: 4 × 3
#>   member_id name  tier
#>   <chr>     <chr> <chr>
#> 1 M101      Ana   Basic
#> 2 M102      Ben   Pro
#> 3 M103      Cleo  Basic
#> 4 M105      Dev   Pro
```

The four loans total `$20 + $40 + $15 + $25 = $100`. Keeping `M104` visible matters because someone still rented that sander for `$25`.

=== step === quiz
## Spot the Unmatched Keys

The `loans` table has IDs `M101`, `M102`, `M103`, and `M104`. The `members` table has IDs `M101`, `M102`, `M103`, and `M105`.

Which statement accurately describes the two unmatched IDs?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! M104 is only in loans (a borrower missing from the roster), and M105 is only in members (Dev had no checkout this week).", "no":"Compare the two lists directly: M101, M102, and M103 appear in both tables, leaving one unique ID on each side."}
- Both `M104` and `M105` appear in `loans`, and neither appears in `members`.
- `M104` appears only in `loans`, while `M105` appears only in `members`.
- `M105` appears only in `loans`, while `M104` appears only in `members`.
- Only `M104` is unmatched; `M105` matches Ben in `loans`.
::hint Check whether M104 shows up in the members ID list (`M101`, `M102`, `M103`, `M105`).
::hint Check whether M105 shows up in the loans ID list (`M101`, `M102`, `M103`, `M104`).

=== step === concept
## Keep Every Loan With left_join()

First, we want to attach `name` and `tier` from `members` onto `loans` without losing `M104`. A **mutating join** attaches new columns from a second (right) table onto a first (left) table wherever their keys match. Your safest everyday default is `left_join()`, which keeps every row from the left table and fills unmatched right-side cells with `NA`.

Inside `by = join_by(member_id)`, `join_by()` is `dplyr`'s helper that names which column connects the two tables. Run the join below to add `name` and `tier` onto every checkout.

```r
# Attach member details while keeping all 4 loan rows
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

left_join(loans, members, by = join_by(member_id))
#> # A tibble: 4 × 6
#>   loan_id member_id tool     fee name  tier
#>     <int> <chr>     <chr>  <dbl> <chr> <chr>
#> 1       1 M101      Drill     20 Ana   Basic
#> 2       2 M102      Saw       40 Ben   Pro
#> 3       3 M103      Ladder    15 Cleo  Basic
#> 4       4 M104      Sander    25 <NA>  <NA>
```

All 4 loans survive and the fees still add up to `$100`. Row 4 shows `<NA>` for `name` and `tier`, making the missing member record impossible to miss, while `M105` (Dev, who did not rent anything) stays out.

=== step === quiz
## Predict the Left Join Row Count

`loans` has 4 unique IDs (`M101`, `M102`, `M103`, `M104`). `members` has 4 unique IDs (`M101`, `M102`, `M103`, `M105`).

What number does this expression print?

::predict {"correct":2, "gate":true, "code":"left_join(loans, members, by = join_by(member_id)) |> nrow()", "ok":"Correct! left_join() keeps every row of the left table (loans), filling NA where M104 has no match and leaving out M105 from members.", "no":"Think about which table controls the rows in a left_join(): only rows from loans are kept, and none of the IDs repeat."}
- 3 (only matching IDs `M101` to `M103`)
- 4 (all rows from `loans`, including `M104`)
- 5 (all rows from `loans` plus `M105`)
::hint `left_join()` protects the left table (`loans`), never dropping `M104`.
::hint `M105` appears only on the right (`members`), so `left_join()` does not add a row for Dev.

=== step === concept
## Compare All Four Mutating Joins

`left_join()` keeps every loan, while three sibling joins handle cases where you want only matched rows or unmatched members like Dev too. Every mutating join adds columns from the right table onto the left table; the only difference is which unmatched rows survive:

<img src="www/lesson-diagrams/Joining-Tables-in-R/four-mutating-joins.svg" alt="Four side-by-side output tables showing left_join with 4 rows and NA for M104, inner_join with 3 matched rows, right_join with 4 rows and NA for M105, and full_join with 5 rows including both M104 and M105" class="lesson-diagram">

- `left_join(loans, members)`: keeps every row from `loans` (left).
- `inner_join(loans, members)`: keeps only rows whose key appears in both tables.
- `right_join(loans, members)`: keeps every row from `members` (right).
- `full_join(loans, members)`: keeps every row from both tables, filling gaps with `NA`.

=== step === concept
## See the Other Three Joins in R

Notice how switching only the join verb changes both the rows kept and the money in your report. Run the block below to compare `inner_join()`, `right_join()`, and `full_join()` on the exact same `loans` and `members` tables.

```r
# Compare inner, right, and full joins on the same two tables
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

inner_join(loans, members, by = join_by(member_id))
right_join(loans, members, by = join_by(member_id))
full_join(loans, members, by = join_by(member_id))
#> # A tibble: 3 × 6
#>   loan_id member_id tool     fee name  tier
#>     <int> <chr>     <chr>  <dbl> <chr> <chr>
#> 1       1 M101      Drill     20 Ana   Basic
#> 2       2 M102      Saw       40 Ben   Pro
#> 3       3 M103      Ladder    15 Cleo  Basic
#> # A tibble: 4 × 6
#>   loan_id member_id tool     fee name  tier
#>     <int> <chr>     <chr>  <dbl> <chr> <chr>
#> 1       1 M101      Drill     20 Ana   Basic
#> 2       2 M102      Saw       40 Ben   Pro
#> 3       3 M103      Ladder    15 Cleo  Basic
#> 4      NA M105      <NA>      NA Dev   Pro
#> # A tibble: 5 × 6
#>   loan_id member_id tool     fee name  tier
#>     <int> <chr>     <chr>  <dbl> <chr> <chr>
#> 1       1 M101      Drill     20 Ana   Basic
#> 2       2 M102      Saw       40 Ben   Pro
#> 3       3 M103      Ladder    15 Cleo  Basic
#> 4       4 M104      Sander    25 <NA>  <NA>
#> 5      NA M105      <NA>      NA Dev   Pro
```

Look closely at `inner_join()`: it quietly drops `M104`, shrinking total fees from `$100` to `$75` without printing any warning. In both `right_join()` and `full_join()`, Dev's `M105` row shows `NA` for `loan_id`, `tool`, and `fee`, while `right_join()` drops `M104` and `full_join()` keeps all 5 rows so you can inspect every gap at once.

=== step === quiz
## Match Each Mutating Join to Its Goal

Pair each `dplyr` mutating join with the exact question it answers for `loans` (left) and `members` (right).

::match {"gate":true, "prompt":"Match each mutating join to what it keeps.", "pairs":[["left_join(loans, members)","Keep all 4 loans and fill missing member info with NA"],["inner_join(loans, members)","Keep only the 3 IDs found in both tables"],["right_join(loans, members)","Keep all 4 members, even Dev with zero loans"],["full_join(loans, members)","Keep all 5 IDs across both tables so nothing disappears"]], "ok":"Spot on! You choose the mutating join based on which unmatched rows you cannot afford to lose.", "no":"Focus on the side name: left keeps loans, right keeps members, inner keeps only the overlap, and full keeps both sides."}
::hint "left" and "right" name the side whose unmatched rows stay in the result.
::hint `inner_join()` drops unmatched rows from both sides; `full_join()` keeps them from both sides.

=== step === concept
## Filter Without Adding Columns: semi_join() and anti_join()

Sometimes you do not want new columns at all. You just want to check which rows in `loans` have a match in `members`, or which ones are missing a match.

A **filtering join** keeps or removes rows from the left table based on whether their key exists in the right table, while leaving the columns completely unchanged:

- `semi_join(x, y)`: keeps rows in `x` (left table) that **have** a match in `y` (right table).
- `anti_join(x, y)`: keeps rows in `x` (left table) that have **no** match in `y` (right table).

Run both below to audit `loans` against `members`.

```r
# Filter loans by match status without adding member columns
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

semi_join(loans, members, by = join_by(member_id))
anti_join(loans, members, by = join_by(member_id))
#> # A tibble: 3 × 4
#>   loan_id member_id tool     fee
#>     <int> <chr>     <chr>  <dbl>
#> 1       1 M101      Drill     20
#> 2       2 M102      Saw       40
#> 3       3 M103      Ladder    15
#> # A tibble: 1 × 4
#>   loan_id member_id tool     fee
#>     <int> <chr>     <chr>  <dbl>
#> 1       4 M104      Sander    25
```

Notice there are still only 4 columns, never `name` or `tier`. `semi_join()` kept the 3 matched loans (`M101` to `M103`), while one line of `anti_join()` immediately hands the shop manager the exact missing-ID checkout (`M104`, Sander, `$25`).

=== step === widget
## Explore Every Join Type Live

Click through all six join modes on the tool-rental tables below. Start on `left`, switch to `inner` to watch `M104` disappear, try `right` and `full` to see `M105` arrive with `NA` loan fields, and then compare `semi` and `anti` to watch the extra right-side columns vanish.

::widget join-diagram {"left":{"cols":["member_id","tool","fee"],"rows":[["M101","Drill",20],["M102","Saw",40],["M103","Ladder",15],["M104","Sander",25]]},"right":{"cols":["member_id","name","tier"],"rows":[["M101","Ana","Basic"],["M102","Ben","Pro"],["M103","Cleo","Basic"],["M105","Dev","Pro"]]},"key":"member_id","op":"left"}

Notice that when you flip between `inner` and `semi`, both return 3 rows, yet `semi` never attaches `name` or `tier`.

=== step === quiz
## Check Your Filtering Join Intuition

Remember the keys: `loans` holds `M101` to `M104`, and `members` holds `M101`, `M102`, `M103`, and `M105`.

Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Nice work! Both semi_join() and anti_join() return only columns from the first (left) table, and flipping table order flips which unmatched ID appears.", "no":"Remember two rules: filtering joins never add columns from the right table, and they always keep rows from the FIRST table passed in."}
- `anti_join(loans, members, by = join_by(member_id))` returns only `M104` and keeps only the columns from `loans`.
- `semi_join(loans, members, by = join_by(member_id))` adds the `name` and `tier` columns to the 3 matching loans.
- `semi_join(loans, members, by = join_by(member_id))` keeps 3 rows from `loans` without adding any columns from `members`.
- `anti_join(members, loans, by = join_by(member_id))` returns `M104`.
::hint Check whether `semi_join()` is a mutating join (adds columns) or a filtering join (keeps only left columns).
::hint When `members` is the first argument, `anti_join()` returns rows in `members` that are missing from `loans` (that is `M105`, not `M104`).

=== step === tryit
## Audit Unmatched Loans in R

Use `anti_join()` and `join_by()` to save every loan whose `member_id` does not appear in `members` into `missing_members`. Fill in the two `____` blanks and run the code to verify you get 1 row (`M104`).

```r
# Find loans whose member_id is missing from members
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

missing_members <- ____(loans, members, by = join_by(____))
missing_members
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*missing_members[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*missing_members[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*missing_members[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?loans[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*[)][\\s]*[)]|loans[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*[)][\\s]*[)]|(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?loans[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*==[ \\t]*member_id[ \\t]*[)][\\s]*[)]|loans[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*==[ \\t]*member_id[ \\t]*[)][\\s]*[)])|[(][ \\t]*(?:(?:(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?loans[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*[)][\\s]*[)]|loans[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*[)][\\s]*[)]|(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?loans[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*==[ \\t]*member_id[ \\t]*[)][\\s]*[)]|loans[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?anti_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?members[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][ \\t]*member_id[ \\t]*==[ \\t]*member_id[ \\t]*[)][\\s]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean audit! anti_join() returns only M104 (Sander, $25) with the original 4 loan columns.", "no":"Use anti_join(loans, members, by = join_by(member_id)) so loans stays on the left and unmatched rows are returned."}
::hint The first blank is the filtering join verb that keeps rows with NO match in the second table.
::hint The second blank is the shared key column name found in both tables: `member_id`.
::solution
```r
# Find loans whose member_id is missing from members
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members <- tibble(
  member_id = c("M101", "M102", "M103", "M105"),
  name = c("Ana", "Ben", "Cleo", "Dev"),
  tier = c("Basic", "Pro", "Basic", "Pro")
)

missing_members <- anti_join(loans, members, by = join_by(member_id))
missing_members
#> # A tibble: 1 × 4
#>   loan_id member_id tool     fee
#>     <int> <chr>     <chr>  <dbl>
#> 1       4 M104      Sander    25
```

=== step === concept
## When Key Columns Have Different Names

So far both tables called the key column `member_id`. Exports from different systems rarely match names. Suppose the billing sheet `payers` stores the exact same member codes under `cust_id` instead of `member_id`.

Inside `join_by()`, write the left column first, then `==`, then the right column: `join_by(member_id == cust_id)`. Here `==` means "pair this left column with that right column," and the output keeps the left table's column name (`member_id`).

```r
# Match member_id in loans to cust_id in payers
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
payers <- tibble(
  cust_id = c("M101", "M102", "M103", "M105"),
  email_ok = c(TRUE, TRUE, FALSE, TRUE)
)

left_join(loans, payers, by = join_by(member_id == cust_id))
#> # A tibble: 4 × 5
#>   loan_id member_id tool     fee email_ok
#>     <int> <chr>     <chr>  <dbl> <lgl>
#> 1       1 M101      Drill     20 TRUE
#> 2       2 M102      Saw       40 TRUE
#> 3       3 M103      Ladder    15 FALSE
#> 4       4 M104      Sander    25 NA
```

In the output, `member_id` survives rather than `cust_id`, `email_ok` attaches `TRUE`, `TRUE`, and `FALSE` for `M101` to `M103`, and `M104` stays `NA` because it has no match in `payers`.

If two tables need more than one key column to make a unique match, separate them with commas inside the same call, such as `join_by(shop_id, member_id)`.

=== step === quiz
## Complete the Different-Name Key Rule

Pick the join verb and comparison symbol to keep every row of `loans` while linking its `member_id` column to `cust_id` in `payers`.

::fill-blank {"gate":true, "prompt":"To keep all rows of loans and match member_id to cust_id in payers, write ___(loans, payers, by = join_by(member_id ___ cust_id)).", "blanks":["left_join","=="], "bank":["left_join","inner_join","==","<-","anti_join","="], "ok":"Exactly right! left_join() keeps every loan row, and == links the left key name to the right key name inside join_by().", "no":"Use the join that preserves every row from the first table (loans), and use the double-equals pairing symbol inside join_by()."}
::hint Which mutating join keeps all rows of the first table (`loans`)?
::hint Inside `join_by()`, pairing two different column names uses `==`, not `=` or `<-`.

=== step === concept
## The Silent Bug: Duplicate-Key Row Explosion

Now let us solve the `$115` mystery from the opening page. Suppose Ben (`M102`) appears twice in `members`: once with his old `"Basic"` tier and once after renewing to `"Pro"`. That copies his `$40` saw rental into two rows.

When a key appears **more than once** in the right table, every matching row on the left gets copied once for each duplicate match, a **row explosion** (duplicate-key row multiplication).

<img src="www/lesson-diagrams/Joining-Tables-in-R/duplicate-key-explosion.svg" alt="Side-by-side comparison showing unique keys producing 4 rows totaling $100 on the left, while duplicate M102 in members_dup forks Ben's $40 loan into two rows so left_join gives 5 rows ($140) and inner_join hides at 4 rows ($115)" class="lesson-diagram">

In plain English, `left_join()` keeps `M104` (`$25`) and doubles `M102` (`$40`), hitting `5` rows (`$140`). Meanwhile, `inner_join()` drops `M104` (`-$25`) and doubles `M102` (`+$40`), so those two errors cancel in the row count and hide at `4` rows (`$115`).

=== step === concept
## Watch Duplicate Keys Inflate Fees in R

Run the block below with `members_dup` (where Ben's `M102` appears twice as `"Basic"` and `"Pro"`) to watch both `left_join()` and `inner_join()` double his `$40` saw rental.

```r
# Duplicate M102 inflates fees in both left_join and inner_join
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members_dup <- tibble(
  member_id = c("M101", "M102", "M102", "M103"),
  name = c("Ana", "Ben", "Ben", "Cleo"),
  tier = c("Basic", "Basic", "Pro", "Basic")
)

left_bad <- left_join(loans, members_dup, by = join_by(member_id))
inner_bad <- inner_join(loans, members_dup, by = join_by(member_id))
c(left_rows = nrow(left_bad), left_total = sum(left_bad$fee))
c(inner_rows = nrow(inner_bad), inner_total = sum(inner_bad$fee))
#>  left_rows left_total
#>          5        140
#>  inner_rows inner_total
#>           4         115
```

Neither call throws an error. The output prints `left_rows = 5` and `left_total = 140` (`$40` extra), alongside `inner_rows = 4` and `inner_total = 115` (`$15` of phantom revenue hidden inside the same 4-row count as `loans`).

=== step === quiz
## Estimate the Inflated Fee Total

Suppose `loans` still has its four checkouts: `M101` (`$20`), `M102` (`$40`), `M103` (`$15`), and `M104` (`$25`), totaling `$100`.

Now a messy export contains `M102` **3 times** (and `M101`, `M103`, `M104` once each). Slide to the exact value of `sum(fee)` after running `left_join()`.

::slider-guess {"gate":true, "min":100, "max":240, "step":5, "start":100, "answer":180, "tol":0, "label":"Total fee after left_join() when M102 repeats 3 times", "unit":" dollars", "ok":"Nailed it! M102's $40 loan is copied 3 times ($120), plus $20 + $15 + $25 = $180, adding $80 of phantom revenue.", "no":"Count how many EXTRA copies of M102 ($40) get added beyond the original $100 total."}
::hint The original 4 loans already sum to $100, which includes M102 once.
::hint Repeating M102 three times adds two extra copies of $40 (`+$80`) to $100.

=== step === concept
## Audit Duplicate Keys With count()

Before joining two tables, audit the right table's keys first with `count(member_id) |> filter(n > 1)`. Any row returned is a duplicate key waiting to multiply matches.

```r
# Audit duplicate member_id values before running a join
suppressPackageStartupMessages(library(dplyr))

members_dup <- tibble(
  member_id = c("M101", "M102", "M102", "M103"),
  name = c("Ana", "Ben", "Ben", "Cleo"),
  tier = c("Basic", "Basic", "Pro", "Basic")
)

members_dup |> count(member_id) |> filter(n > 1)
#> # A tibble: 1 × 2
#>   member_id     n
#>   <chr>     <int>
#> 1 M102          2
```

The single output row flags `M102` with `n = 2`, meaning Ben's ID appears twice in `members_dup` and would double his saw rental in a join. When a right table has unique keys, this audit returns 0 rows.

=== step === concept
## Block Duplicate Keys With relationship

An audit catches duplicates today, while `relationship = "many-to-one"` blocks duplicates that sneak in next week. Loans-to-members is `"many-to-one"` because one member can make many checkouts over time, while each member should appear once in `members`.

Below, `tryCatch(..., error = function(e) cat(conditionMessage(e), "\n", sep = ""))` is demo-only scaffolding so this block prints the error cleanly without halting. In your own scripts, omit `tryCatch(...)` and call `left_join(..., relationship = "many-to-one")` directly so R stops loudly on bad data.

```r
# Guard the join with relationship = "many-to-one"
suppressPackageStartupMessages(library(dplyr))

loans <- tibble(
  loan_id = 1:4,
  member_id = c("M101", "M102", "M103", "M104"),
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  fee = c(20, 40, 15, 25)
)
members_dup <- tibble(
  member_id = c("M101", "M102", "M102", "M103"),
  name = c("Ana", "Ben", "Ben", "Cleo"),
  tier = c("Basic", "Basic", "Pro", "Basic")
)

tryCatch(
  left_join(loans, members_dup, by = join_by(member_id), relationship = "many-to-one"),
  error = function(e) cat(conditionMessage(e), "\n", sep = "")
)
#> Each row in `x` must match at most 1 row in `y`.
#> ℹ Row 2 of `x` matches multiple rows in `y`.
```

Row 2 of `x` (`loans`) is Ben's `M102` saw rental. Passing `relationship = "many-to-one"` turns a silent `$40` double-count into an immediate alarm.

=== step === quiz
## Order Your Join Safety Workflow

Arrange these four actions from first to last when enriching `loans` with member details.

::reorder {"gate":true, "prompt":"Put these four steps in the safest order.", "ok":"Solid habit! Recording your baseline, checking key uniqueness, guarding the join, and verifying the output catches both dropped and multiplied rows.", "no":"Think before, during, and after: record your starting numbers and check keys before running the join, then confirm the result at the end."}
- Record the starting row count and fee total of `loans`
- Check `members` for duplicate `member_id` values with `count()`
- Run `left_join()` with `relationship = "many-to-one"`
- Confirm the joined row count and fee total still match, and inspect `NA` rows
::hint You need the starting total before you can compare the joined output against it.
::hint Auditing keys in `members` happens before calling `left_join()`.

=== step === concept
## Match Date Ranges With Non-Equi join_by()

Not every join links exact equals. Suppose the shop switches daily rates by season: Spring (Apr 1 to May 31) is `$12`, Summer (Jun 1 to Aug 31) is `$18`, and Fall (Sep 1 to Oct 31) is `$14`. Each checkout only stores a single `loan_date`, so there is no exact `==` key to match against `start_date` and `end_date`.

A **non-equi join** matches rows using inequalities such as `>=` and `<=` inside `join_by()`. Wrapping date text with `as.Date()` turns strings into real calendar dates so R compares them in true calendar order.

```r
# Match each checkout date into its inclusive seasonal rate window
suppressPackageStartupMessages(library(dplyr))

checkouts <- tibble(
  loan_id = 1:4,
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  loan_date = as.Date(c("2026-04-15", "2026-06-01", "2026-09-12", "2026-11-05"))
)
rates <- tibble(
  season = c("Spring", "Summer", "Fall"),
  start_date = as.Date(c("2026-04-01", "2026-06-01", "2026-09-01")),
  end_date = as.Date(c("2026-05-31", "2026-08-31", "2026-10-31")),
  daily_rate = c(12, 18, 14)
)

left_join(
  checkouts,
  rates,
  by = join_by(loan_date >= start_date, loan_date <= end_date)
)
#> # A tibble: 4 × 7
#>   loan_id tool   loan_date  season start_date end_date   daily_rate
#>     <int> <chr>  <date>     <chr>  <date>     <date>          <dbl>
#> 1       1 Drill  2026-04-15 Spring 2026-04-01 2026-05-31         12
#> 2       2 Saw    2026-06-01 Summer 2026-06-01 2026-08-31         18
#> 3       3 Ladder 2026-09-12 Fall   2026-09-01 2026-10-31         14
#> 4       4 Sander 2026-11-05 <NA>   NA         NA                 NA
```

Two details stand out: `2026-06-01` lands cleanly in `Summer` because `>=` and `<=` include boundary days, and `2026-11-05` stays visible with `NA` so the manager sees that Winter rates are missing from `rates`. Non-equi joins also keep `start_date` and `end_date` in the result so you can visually verify every matched window.

=== step === tryit
## Write a Range Join in R

Complete the two `____` conditions inside `join_by()` so each checkout date in `checkouts` matches the seasonal window in `rates` where `loan_date` falls on or after `start_date` and on or before `end_date`. Run the code to check all 4 rows.

```r
# Attach seasonal daily rates using an inclusive date-range join
suppressPackageStartupMessages(library(dplyr))

checkouts <- tibble(
  loan_id = 1:4,
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  loan_date = as.Date(c("2026-04-15", "2026-06-01", "2026-09-12", "2026-11-05"))
)
rates <- tibble(
  season = c("Spring", "Summer", "Fall"),
  start_date = as.Date(c("2026-04-01", "2026-06-01", "2026-09-01")),
  end_date = as.Date(c("2026-05-31", "2026-08-31", "2026-10-31")),
  daily_rate = c(12, 18, 14)
)

priced_loans <- left_join(
  checkouts,
  rates,
  by = join_by(____, ____)
)
priced_loans
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*priced_loans[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*priced_loans[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*priced_loans[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:dplyr::)?left_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?checkouts[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?rates[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][\\s]*(?:(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)|(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date))[\\s]*[)](?:[\\s]*,[\\s]*relationship[ \\t]*=[ \\t]*(?:\"many-to-one\"|'many-to-one'))?[\\s]*[)]|checkouts[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?left_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?rates[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][\\s]*(?:(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)|(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date))[\\s]*[)](?:[\\s]*,[\\s]*relationship[ \\t]*=[ \\t]*(?:\"many-to-one\"|'many-to-one'))?[\\s]*[)])|[(][ \\t]*(?:(?:(?:dplyr::)?left_join[ \\t]*[(][\\s]*(?:x[ \\t]*=[ \\t]*)?checkouts[\\s]*,[\\s]*(?:y[ \\t]*=[ \\t]*)?rates[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][\\s]*(?:(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)|(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date))[\\s]*[)](?:[\\s]*,[\\s]*relationship[ \\t]*=[ \\t]*(?:\"many-to-one\"|'many-to-one'))?[\\s]*[)]|checkouts[\\s]*(?:\\|>|%>%)[\\s]*(?:dplyr::)?left_join[ \\t]*[(][\\s]*(?:y[ \\t]*=[ \\t]*)?rates[\\s]*,[\\s]*(?:by[ \\t]*=[ \\t]*)?(?:dplyr::)?join_by[ \\t]*[(][\\s]*(?:(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)|(?:loan_date[ \\t]*<=[ \\t]*end_date|end_date[ \\t]*>=[ \\t]*loan_date)[\\s]*,[\\s]*(?:loan_date[ \\t]*>=[ \\t]*start_date|start_date[ \\t]*<=[ \\t]*loan_date))[\\s]*[)](?:[\\s]*,[\\s]*relationship[ \\t]*=[ \\t]*(?:\"many-to-one\"|'many-to-one'))?[\\s]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great range join! 2026-06-01 matches Summer inclusively, and 2026-11-05 stays visible with NA so no checkout disappears.", "no":"Use inclusive inequalities (on or after start_date, and on or before end_date) comparing loan_date to both boundaries."}
::hint Remember to include boundary days by using `>=` and `<=` rather than `>` and `<`.
::hint Put the two inequalities inside `join_by()`: `loan_date >= start_date` and `loan_date <= end_date`.
::solution
```r
# Attach seasonal daily rates using an inclusive date-range join
suppressPackageStartupMessages(library(dplyr))

checkouts <- tibble(
  loan_id = 1:4,
  tool = c("Drill", "Saw", "Ladder", "Sander"),
  loan_date = as.Date(c("2026-04-15", "2026-06-01", "2026-09-12", "2026-11-05"))
)
rates <- tibble(
  season = c("Spring", "Summer", "Fall"),
  start_date = as.Date(c("2026-04-01", "2026-06-01", "2026-09-01")),
  end_date = as.Date(c("2026-05-31", "2026-08-31", "2026-10-31")),
  daily_rate = c(12, 18, 14)
)

priced_loans <- left_join(
  checkouts,
  rates,
  by = join_by(loan_date >= start_date, loan_date <= end_date)
)
priced_loans
#> # A tibble: 4 × 7
#>   loan_id tool   loan_date  season start_date end_date   daily_rate
#>     <int> <chr>  <date>     <chr>  <date>     <date>          <dbl>
#> 1       1 Drill  2026-04-15 Spring 2026-04-01 2026-05-31         12
#> 2       2 Saw    2026-06-01 Summer 2026-06-01 2026-08-31         18
#> 3       3 Ladder 2026-09-12 Fall   2026-09-01 2026-10-31         14
#> 4       4 Sander 2026-11-05 <NA>   NA         NA                 NA
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [dplyr Two-Table Verbs Documentation](https://dplyr.tidyverse.org/articles/two-table.html): overview of mutating joins, filtering joins, and matching rules in R.
- [dplyr join_by Reference](https://dplyr.tidyverse.org/reference/join_by.html): syntax for equality keys, renamed keys, and inequality range matching.
- [dplyr mutate-joins Reference](https://dplyr.tidyverse.org/reference/mutate-joins.html): details on `left_join()`, `inner_join()`, `right_join()`, `full_join()`, and `relationship` checks.
- [R for Data Science (2e): Joins](https://r4ds.hadley.nz/joins.html): worked examples covering key validation, duplicate rows, and non-equi joins.

=== step === complete
## Lesson Complete

You combined keyed tables with `left_join()`, `inner_join()`, `right_join()`, and `full_join()`, and audited unmatched rows without adding extra columns using `semi_join()` and `anti_join()`.

You also linked differently named key columns with `join_by(member_id == cust_id)`, stopped silent duplicate-key row explosion using `count()` and `relationship = "many-to-one"`, and matched dates into seasonal windows with inclusive non-equi `join_by()` inequalities.
