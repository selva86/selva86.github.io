---
title: "Data Wrangling Lesson 2: The dplyr Verbs"
description: "Transform tidy tables step by step with filter, select, mutate, arrange, distinct, count, and the base pipe using bare column names."
catalog_blurb: "Filter, select, mutate, sort, deduplicate, and count tidy tables with pipes."
post_type: "LESSON"
course_id: "da-dplyr"
course_title: "Data Wrangling with dplyr"
course_lesson: "2"
course_total: "4"
course_landing: "Data-Wrangling-dplyr-Course.html"
course_prev: "Importing-and-Tidy-Data-in-R.html"
course_next: "Group-Summarise-and-Clean-in-dplyr.html"
curriculum_id: "2.1.2"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## The dplyr Verbs

<img src="www/lesson-scenes/The-dplyr-Verbs.webp" alt="A crooked pile of kraft-tan and amber hardcover books with loose shipping tags flowing through a curved emerald sorting funnel into one neat, ordered vertical stack of emerald books" class="lesson-scene-img">

Friday morning at an independent regional bookstore, the manager pulls a **6-order** morning log spanning North, South, and West (4 shipped, 1 returned, and 1 still pending) and asks two quick questions: which shipped orders brought in the most money, and how many orders came from each region?

Someone tries answering in one line by nesting base R calls inside each other and repeating the table name with `$` for every column. The code reads inside out, mixes a `$100` returned order into revenue if one filter slips, and lets a duplicate row inflate a region count before anyone spots it.

How can you transform a tidy table one readable step at a time, using plain column names, so anyone reading your script gets accurate counts from top to bottom?

=== step === concept
## Meet the Bookstore Orders Table

The **dplyr** package gives you a small set of functions named like plain English **verbs**, each built for one table job. Because the table is always the first argument, you can write **bare column names** like `region` instead of repeating `orders$region`.

Run the block below to build the six-row `orders` tibble for the bookstore. The wrapper `suppressPackageStartupMessages()` only hides package startup chatter so the table prints cleanly.

```r
# Build the six-row bookstore orders table
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
orders
#> # A tibble: 6 × 6
#>   order_id region genre   copies price status  
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>   
#> 1      101 North  Fiction      4    15 shipped 
#> 2      102 South  Science      2    25 shipped 
#> 3      103 North  History      5    20 returned
#> 4      104 West   Fiction      3    15 shipped 
#> 5      105 South  Fiction      6    12 pending 
#> 6      106 North  Science      1    30 shipped 
```

Every row is one order, and every column describes one fact about that order, so the table is already tidy.

=== step === concept
## Keep Matching Rows with `filter()`

The manager's first question only cares about orders that actually shipped, not returned order `103` or pending order `105`. `filter()` keeps every row where your logical condition is `TRUE` and drops the rest.

Notice the double equals sign `==` inside `status == "shipped"`. Double equals tests whether two values match, while a single `=` sets an argument or column name.

Press **Show what changed** to highlight the two dropped rows, or press **Run this transform** to execute `filter()` in interactive R.

::widget table-transform {"code":"filter(orders, status == \"shipped\")", "caption":"filter() keeps only the rows where status is shipped.", "before":{"cols":["order_id","region","genre","copies","price","status"], "rows":[[101,"North","Fiction",4,15,"shipped"],[102,"South","Science",2,25,"shipped"],[103,"North","History",5,20,"returned"],[104,"West","Fiction",3,15,"shipped"],[105,"South","Fiction",6,12,"pending"],[106,"North","Science",1,30,"shipped"]]}, "after":{"cols":["order_id","region","genre","copies","price","status"], "rows":[[101,"North","Fiction",4,15,"shipped"],[102,"South","Science",2,25,"shipped"],[104,"West","Fiction",3,15,"shipped"],[106,"North","Science",1,30,"shipped"]]}}

=== step === quiz
## Quick Check: Does a Verb Change `orders`?

Suppose `orders` has 6 rows, and you run `filter(orders, status == "shipped")` without saving the result using `<-`. What is inside `orders` right afterward?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Every dplyr verb returns a new table and leaves the original object unchanged unless you assign it with <-.", "no":"Not quite. Calling a verb prints the new table, but it does not modify orders in place unless you explicitly assign the result with <-."}
- Only the 4 shipped rows, because the returned and pending rows were deleted
- All 6 original rows, because dplyr verbs return a new table without overwriting the input
- An empty table, because the rows were moved out of orders
::hint Without `<-`, dplyr verbs print a new table and leave the original object untouched.

=== step === concept
## Combine Conditions with a Comma (AND)

Often one rule is not enough, such as keeping orders that are shipped **and** have at least 2 copies. Separate conditions with a comma `,` inside `filter()` to require that **all** of them are `TRUE`.

```r
# Keep shipped orders with at least 2 copies
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
filter(orders, status == "shipped", copies >= 2)
#> # A tibble: 3 × 6
#>   order_id region genre   copies price status 
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>  
#> 1      101 North  Fiction      4    15 shipped
#> 2      102 South  Science      2    25 shipped
#> 3      104 West   Fiction      3    15 shipped
```

Only orders `101`, `102`, and `104` satisfy both rules, so the table shrinks to 3 rows. Order `106` shipped, yet it drops out because it has only `1` copy.

=== step === concept
## Match Any Value with `|` or `%in%`

For "either/or" checks, put `|` between conditions, such as `region == "North" | region == "West"`. When you are matching several values in the same column, `%in%` lets you pass a short list instead.

```r
# Keep orders from either North or West
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
# Same rows as: filter(orders, region == "North" | region == "West")
filter(orders, region %in% c("North", "West"))
#> # A tibble: 4 × 6
#>   order_id region genre   copies price status  
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>   
#> 1      101 North  Fiction      4    15 shipped 
#> 2      103 North  History      5    20 returned
#> 3      104 West   Fiction      3    15 shipped 
#> 4      106 North  Science      1    30 shipped 
```

Four orders survive: North orders `101`, `103`, and `106`, plus West order `104`. South orders `102` and `105` drop out because neither region is in the list.

=== step === quiz
## Predict the Filtered Row Count

In `orders`, the three North rows are order `101` (`shipped`), order `103` (`returned`), and order `106` (`shipped`). The remaining three rows are South (`102` shipped, `105` pending) and West (`104` shipped).

How many rows does this call return?

::predict {"correct":2, "gate":true, "code":"filter(orders, region == \"North\", status == \"shipped\")", "ok":"Spot on. The comma means AND, so only orders 101 and 106 satisfy both conditions.", "no":"Remember that a comma inside filter() means AND, not OR. Count only the rows that are both North and shipped."}
- 1 row (only order 101)
- 2 rows (orders 101 and 106)
- 3 rows (all North rows)
- 4 rows (all shipped rows)
::hint Check each North order (`101`, `103`, `106`) against `status == "shipped"`.

=== step === concept
## Choose or Drop Columns with `select()`

When sending a quick packing list to the stockroom, you do not need `region`, `price`, or `status`. `select()` picks the exact columns you want, in the order you list them, and keeps all 6 rows intact.

Run the block below to pull just `order_id`, `genre`, and `copies`.

```r
# Pick three columns for a packing list
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
select(orders, order_id, genre, copies)
#> # A tibble: 6 × 3
#>   order_id genre   copies
#>      <dbl> <chr>    <dbl>
#> 1      101 Fiction      4
#> 2      102 Science      2
#> 3      103 History      5
#> 4      104 Fiction      3
#> 5      105 Fiction      6
#> 6      106 Science      1
```

The output is a 6-by-3 packing list keeping all 6 rows while narrowing the columns to `order_id`, `genre`, and `copies`. To drop a single column instead of listing the ones to keep, put a minus sign in front of its name: `select(orders, -status)` returns the other 5 columns.

=== step === concept
## Add Computed Columns with `mutate()`

Right now, `orders` stores `copies` and `price` separately, not the total dollar value of each order. `mutate()` adds a new column (or replaces an existing one) using a formula built from bare column names.

Inside `mutate()`, use a single `=` to name the new column on the left and write the calculation on the right. Run the block below to append `revenue`.

```r
# Compute total revenue for every order
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
mutate(orders, revenue = copies * price)
#> # A tibble: 6 × 7
#>   order_id region genre   copies price status   revenue
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>      <dbl>
#> 1      101 North  Fiction      4    15 shipped       60
#> 2      102 South  Science      2    25 shipped       50
#> 3      103 North  History      5    20 returned     100
#> 4      104 West   Fiction      3    15 shipped       45
#> 5      105 South  Fiction      6    12 pending       72
#> 6      106 North  Science      1    30 shipped       30
```

All 6 rows and all 6 original columns remain, with `revenue` appended as the 7th column: order `101` computes `4 * 15 = 60`, and returned order `103` hits `5 * 20 = 100`.

=== step === quiz
## Fill in the Verb and Operator

One of the most common early bugs is mixing up `=` and `==`, or picking the wrong verb for rows versus columns. Fill in the four blanks below.

::fill-blank {"gate":true, "prompt":"To keep only Fiction orders, use ___ with ___. To add a revenue column, use ___ with a single ___.", "blanks":["filter()","==","mutate()","="], "bank":["filter()","mutate()","select()","==","=","<-"], "ok":"Nice work. filter() tests rows with double equals ==, while mutate() names a new column with a single =.", "no":"Match each job with its verb and operator: filter() tests a condition with ==, and mutate() defines a new column with =."}
::hint Remember which verb keeps matching rows and which verb computes a new column.
::hint Testing equality uses two equals signs, whereas naming a new column inside `mutate()` uses one.

=== step === concept
## Sort Rows with `arrange()` and `desc()`

In the table with revenue added, the biggest order (`103`, revenue `100`) is still sitting in row 3. `arrange()` sorts rows from smallest to largest by default.

Because a manager usually wants the biggest order at the top, wrap the column in `desc()` (short for descending) to sort from largest to smallest.

```r
# Compute revenue, then sort from highest to lowest
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
orders_rev <- mutate(orders, revenue = copies * price)
arrange(orders_rev, desc(revenue))
#> # A tibble: 6 × 7
#>   order_id region genre   copies price status   revenue
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>      <dbl>
#> 1      103 North  History      5    20 returned     100
#> 2      105 South  Fiction      6    12 pending       72
#> 3      101 North  Fiction      4    15 shipped       60
#> 4      102 South  Science      2    25 shipped       50
#> 5      104 West   Fiction      3    15 shipped       45
#> 6      106 North  Science      1    30 shipped       30
```

Returned order `103` (`100`) and pending order `105` (`72`) sit at the top ahead of the highest shipped order, `101` (`60`). You can also pass multiple columns to break ties, such as `arrange(orders, region, desc(copies))`, which sorts alphabetically by `region` and puts the largest `copies` first within each region.

=== step === tryit
## Try It: Filter Shipped Orders, Then Add Revenue

Fill in the two `____` blanks so `shipped` holds only the rows where `status` is `"shipped"`, and `shipped_rev` adds a `revenue` column equal to `copies * price`.

```r
# Step 1: keep shipped orders, then add revenue
suppressPackageStartupMessages(library(dplyr))
orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)

shipped <- ____(orders, status == "shipped")
shipped_rev <- ____(shipped, revenue = copies * price)
shipped_rev
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*shipped[ \\t]*(?:<-|=)(?![=])[ \\t]*[\\s\\S]*(?:^|\\n)[ \\t]*shipped[ \\t]*(?:<-|=)(?![=])[ \\t]*)(?![\\s\\S]*(?:^|\\n)[ \\t]*shipped_rev[ \\t]*(?:<-|=)(?![=])[ \\t]*[\\s\\S]*(?:^|\\n)[ \\t]*shipped_rev[ \\t]*(?:<-|=)(?![=])[ \\t]*)(?=[\\s\\S]*(?:^|\\n)[ \\t]*shipped[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:dplyr::)?filter[ \\t]*[(][ \\t]*orders[ \\t]*,[ \\t]*(?:status[ \\t]*==[ \\t]*(?:\"shipped\"|'shipped')|(?:\"shipped\"|'shipped')[ \\t]*==[ \\t]*status)[ \\t]*[)]|orders[ \\t]*\\|>[ \\t]*(?:dplyr::)?filter[ \\t]*[(][ \\t]*(?:status[ \\t]*==[ \\t]*(?:\"shipped\"|'shipped')|(?:\"shipped\"|'shipped')[ \\t]*==[ \\t]*status)[ \\t]*[)])[ \\t]*(?=;|(?:#[^\\n]*)?(?:$|\\n))[\\s\\S]*(?:^|\\n)[ \\t]*shipped_rev[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:dplyr::)?mutate[ \\t]*[(][ \\t]*shipped[ \\t]*,[ \\t]*revenue[ \\t]*=[ \\t]*(?:copies[ \\t]*\\*[ \\t]*price|price[ \\t]*\\*[ \\t]*copies)[ \\t]*[)]|shipped[ \\t]*\\|>[ \\t]*(?:dplyr::)?mutate[ \\t]*[(][ \\t]*revenue[ \\t]*=[ \\t]*(?:copies[ \\t]*\\*[ \\t]*price|price[ \\t]*\\*[ \\t]*copies)[ \\t]*[)])[ \\t]*(?=;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. You filtered down to the 4 shipped orders first and then computed revenue for each one.", "no":"Check both blanks: use the verb that keeps matching rows for shipped, and the verb that adds a computed column for shipped_rev."}
::hint The first blank line keeps only matching rows, so replace the first `____` with `filter`.
::hint The second blank line creates a new column named `revenue`, so replace the second `____` with `mutate`.
::solution
```r
# Step 1: keep shipped orders, then add revenue
suppressPackageStartupMessages(library(dplyr))
orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)

shipped <- filter(orders, status == "shipped")
shipped_rev <- mutate(shipped, revenue = copies * price)
shipped_rev
#> # A tibble: 4 × 7
#>   order_id region genre   copies price status  revenue
#>      <dbl> <chr>  <chr>    <dbl> <dbl> <chr>     <dbl>
#> 1      101 North  Fiction      4    15 shipped      60
#> 2      102 South  Science      2    25 shipped      50
#> 3      104 West   Fiction      3    15 shipped      45
#> 4      106 North  Science      1    30 shipped      30
```

=== step === concept
## Remove Duplicate Rows with `distinct()`

Now look at a second problem from the bookstore morning log: a register retry logged order `102` twice identically in `raw_orders`. `distinct()` removes exact duplicate rows so you never count the same sale twice.

```r
# Drop exact duplicate rows from the morning log
suppressPackageStartupMessages(library(dplyr))

raw_orders <- tibble(
  order_id = c(101, 102, 102, 103, 104),
  region   = c("North", "South", "South", "North", "West"),
  genre    = c("Fiction", "Science", "Science", "History", "Fiction"),
  copies   = c(4, 2, 2, 5, 3)
)
distinct(raw_orders)
#> # A tibble: 4 × 4
#>   order_id region genre   copies
#>      <dbl> <chr>  <chr>    <dbl>
#> 1      101 North  Fiction      4
#> 2      102 South  Science      2
#> 3      103 North  History      5
#> 4      104 West   Fiction      3
```

The table shrinks from 5 rows to 4 unique orders because the identical duplicate row for order `102` drops out. Orders `101`, `103`, and `104` stay intact.

=== step === concept
## Deduplicate by One Column with `.keep_all`

Pass a single column name like `distinct(raw_orders, region)` to list only the unique values in that column. If you want one row per region with the rest of its columns kept, add `.keep_all = TRUE`; the leading dot marks a helper argument so it never clashes with a data column name.

```r
# Compare unique regions alone vs keeping the first matching row
suppressPackageStartupMessages(library(dplyr))

raw_orders <- tibble(
  order_id = c(101, 102, 102, 103, 104),
  region   = c("North", "South", "South", "North", "West"),
  genre    = c("Fiction", "Science", "Science", "History", "Fiction"),
  copies   = c(4, 2, 2, 5, 3)
)
distinct(raw_orders, region)
#> # A tibble: 3 × 1
#>   region
#>   <chr> 
#> 1 North 
#> 2 South 
#> 3 West  

distinct(raw_orders, region, .keep_all = TRUE)
#> # A tibble: 3 × 4
#>   order_id region genre   copies
#>      <dbl> <chr>  <chr>    <dbl>
#> 1      101 North  Fiction      4
#> 2      102 South  Science      2
#> 3      104 West   Fiction      3
```

With `.keep_all = TRUE`, `distinct()` keeps the first matching row for each region, so `"North"` keeps order `101` rather than order `103`.

=== step === quiz
## Multi-Select: Which Calls Can Drop Rows?

Select every `dplyr` call below that can reduce the number of rows in a table.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. filter() drops rows that fail a condition and distinct() drops duplicate rows, while select() only touches columns and arrange() only reorders rows.", "no":"Focus on rows versus columns: select() drops columns, not rows, and arrange() keeps every row while changing their order."}
- filter(orders, status == "shipped")
- select(orders, order_id, price)
- distinct(raw_orders)
- arrange(orders, desc(copies))
::hint Ask which two calls remove rows rather than dropping columns or reordering rows.

=== step === concept
## Tally Values Fast with `count()`

The manager's second question was how many orders came from each region. `count()` scans a column, creates one row per unique value, and writes the tally into a new column named `n`.

Adding `sort = TRUE` puts the largest count at the top automatically, so you do not have to follow `count()` with `arrange(desc(n))`.

```r
# Count how many orders came from each region
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
count(orders, region, sort = TRUE)
#> # A tibble: 3 × 2
#>   region     n
#>   <chr>  <int>
#> 1 North      3
#> 2 South      2
#> 3 West       1
```

That answers the manager's second question: `North` has 3 orders, `South` has 2, and `West` has 1. You can also pass two columns, such as `count(orders, region, genre)`, to tally each combination.

=== step === quiz
## Match Each Verb to Its Table Change

Pair each `dplyr` call with the exact change it makes to the six-row `orders` table.

::match {"gate":true, "prompt":"Match each call on the left to its effect on the right.", "pairs":[["filter(orders, copies >= 3)","Keeps only rows matching a rule"],["select(orders, order_id, genre)","Keeps only chosen columns"],["mutate(orders, revenue = copies * price)","Adds a computed column"],["count(orders, region, sort = TRUE)","Tallies rows per value into column n"]], "ok":"Every pair matches cleanly. You now know which verb to reach for based on the change you want.", "no":"Look closely at what changes: rows kept, columns kept, a new calculated column, or a frequency tally named n."}
::hint Start with `count()`, which always produces a summary table with a column named `n`.

=== step === concept
## One Consistent Verb Contract

Now that you have practiced all six verbs, notice the single rule they all share: a tidy table goes in, one clear job happens using bare column names, and a new tidy table comes out.

<img src="www/lesson-diagrams/The-dplyr-Verbs/dplyr-verb-contract.svg" alt="Diagram showing a tidy table entering one dplyr verb with bare column names and returning a new tidy table while the original stays untouched, grouped into rows, columns, and tally verbs" class="lesson-diagram">

That shared shape is what makes `dplyr` easy to combine. Because every verb returns a table, you can send one verb's output directly into the next verb with the base pipe `|>`, and the original `orders` table stays untouched unless you overwrite it with `<-`.

=== step === concept
## Chain Verbs with the Base Pipe `|>`

Without the pipe, answering "which shipped orders earned the most revenue?" forces you to nest four calls inside one long line:

```text
select(arrange(mutate(filter(orders, status == "shipped"), revenue = copies * price), desc(revenue)), order_id, region, revenue)
```

You have to read that line inside out, and `desc(revenue)` ends up far away from `arrange()`. With the base pipe `|>` (read aloud as "and then"), each verb takes the table on the left as its hidden first argument, so the same answer reads cleanly from top to bottom.

```r
# Chain four verbs from top to bottom using the base pipe
suppressPackageStartupMessages(library(dplyr))

orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)
orders |>
  filter(status == "shipped") |>
  mutate(revenue = copies * price) |>
  arrange(desc(revenue)) |>
  select(order_id, region, revenue)
#> # A tibble: 4 × 3
#>   order_id region revenue
#>      <dbl> <chr>    <dbl>
#> 1      101 North       60
#> 2      102 South       50
#> 3      104 West        45
#> 4      106 North       30
```

That answers the manager's first question: shipped order `101` (North) leads at `$60`, followed by `102` (South) at `$50`, `104` (West) at `$45`, and `106` (North) at `$30`. Notice that you do not write `orders` inside `filter()`, `mutate()`, `arrange()`, or `select()`, because `|>` supplies it automatically.

=== step === concept
## Watch the Table Change Step by Step

Each pipe arrow hands a slightly different table to the next verb. Tracing row and column counts makes pipeline bugs easy to spot.

<img src="www/lesson-diagrams/The-dplyr-Verbs/pipeline-data-flow.svg" alt="Step-by-step diagram showing orders moving from 6 rows by 6 columns through filter to 4 by 6, mutate to 4 by 7, arrange to 4 by 7 sorted high to low, and select to 4 by 3" class="lesson-diagram">

Order matters whenever a later step depends on a column. If you ran `select(order_id, region)` *before* `filter(status == "shipped")` or `mutate(revenue = copies * price)`, R would stop with an error because `status`, `copies`, and `price` were already dropped.

=== step === quiz
## Reorder the Pipeline So It Runs

Only **one** order below runs without an error in R, because later steps depend on columns created or kept by earlier steps. Drag the four lines into working top-to-bottom order.

::reorder {"gate":true, "prompt":"Order these four lines into a working pipeline.", "ok":"Exact match. Start with orders, create revenue before filtering on it, and put select() last because it drops revenue, copies, and price.", "no":"Trace column dependencies: revenue does not exist until mutate() creates it, and select(order_id, region) removes revenue, copies, and price."}
- orders |>
- mutate(revenue = copies * price) |>
- filter(revenue >= 50) |>
- select(order_id, region)
::hint Which line supplies the starting table, and which line must come last because it throws away `revenue`?
::hint `filter(revenue >= 50)` needs `revenue` to exist first, so `mutate()` must run before `filter()`.

=== step === quiz
## Estimate the Top Shipped Order Revenue

Remember all six orders with their computed `revenue = copies * price`:

- Order `101`: North, shipped, `4 * 15 = 60`
- Order `102`: South, shipped, `2 * 25 = 50`
- Order `103`: North, returned, `5 * 20 = 100`
- Order `104`: West, shipped, `3 * 15 = 45`
- Order `105`: South, pending, `6 * 12 = 72`
- Order `106`: North, shipped, `1 * 30 = 30`

After running `orders |> filter(status == "shipped") |> mutate(revenue = copies * price) |> arrange(desc(revenue))`, move the slider to the `revenue` in the very first row.

::slider-guess {"gate":true, "min":0, "max":120, "step":1, "start":50, "answer":60, "tol":2, "label":"First-row revenue (dollars)", "unit":"", "ok":"Right on target. Returned order 103 (100) and pending order 105 (72) were filtered out, so shipped order 101 leads at 60.", "no":"Filter to shipped orders first (101, 102, 104, 106), then pick the highest revenue among those four."}
::hint Order `103` (`100`) is returned, and order `105` (`72`) is pending, so neither survives `filter(status == "shipped")`.

=== step === concept
## Clean First, Then Count

Now bring the bookstore's duplicate-row warning full circle. In `raw_orders`, order `102` (South) appears twice, so counting before deduplicating makes South look tied with North at 2 orders.

Piping into `distinct()` first removes the duplicate row and reveals the true count.

```r
# Deduplicate raw_orders first, then count orders per region
suppressPackageStartupMessages(library(dplyr))

raw_orders <- tibble(
  order_id = c(101, 102, 102, 103, 104),
  region   = c("North", "South", "South", "North", "West"),
  genre    = c("Fiction", "Science", "Science", "History", "Fiction"),
  copies   = c(4, 2, 2, 5, 3)
)
raw_orders |>
  distinct() |>
  count(region, sort = TRUE)
#> # A tibble: 3 × 2
#>   region     n
#>   <chr>  <int>
#> 1 North      2
#> 2 South      1
#> 3 West       1
```

Without `distinct()`, South would wrongly report `2` orders instead of `1`. Deduplicating at the top of a pipeline keeps every later step honest.

=== step === tryit
## Try It: Build a Top Fiction Pipeline

Complete the two `____` blanks to save `top_fiction` with **all** Fiction orders (any status), sorted from highest `copies` to lowest, keeping only `order_id`, `region`, and `copies`.

```r
# Find Fiction orders, highest copies first, keeping 3 columns
suppressPackageStartupMessages(library(dplyr))
orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)

top_fiction <- orders |>
  filter(____) |>
  ____(desc(copies)) |>
  select(order_id, region, copies)
top_fiction
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*top_fiction[ \\t]*(?:<-|=)(?![=])[ \\t]*[\\s\\S]*(?:^|\\n)[ \\t]*top_fiction[ \\t]*(?:<-|=)(?![=])[ \\t]*)(?=[\\s\\S]*(?:^|\\n)[ \\t]*top_fiction[ \\t]*(?:<-|=)(?![=])[ \\t]*orders\\s*\\|>\\s*(?:dplyr::)?filter[ \\t]*[(][ \\t]*(?:genre[ \\t]*==[ \\t]*(?:\"Fiction\"|'Fiction')|(?:\"Fiction\"|'Fiction')[ \\t]*==[ \\t]*genre)[ \\t]*[)]\\s*\\|>\\s*(?:dplyr::)?arrange[ \\t]*[(][ \\t]*(?:dplyr::)?desc[ \\t]*[(][ \\t]*copies[ \\t]*[)][ \\t]*[)]\\s*\\|>\\s*(?:dplyr::)?select[ \\t]*[(][ \\t]*order_id[ \\t]*,[ \\t]*region[ \\t]*,[ \\t]*copies[ \\t]*[)][ \\t]*(?=;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Excellent. Order 105 (6 copies), 101 (4 copies), and 104 (3 copies) appear in descending order with only the 3 requested columns.", "no":"Check both blanks: test genre with == \"Fiction\" inside filter(), and use the sorting verb paired with desc(copies)."}
::hint Use a bare column name and double equals inside `filter(...)`: `genre == "Fiction"`.
::hint Replace the second `____` with the verb that reorders rows: `arrange`.
::solution
```r
# Find Fiction orders, highest copies first, keeping 3 columns
suppressPackageStartupMessages(library(dplyr))
orders <- tibble(
  order_id = c(101, 102, 103, 104, 105, 106),
  region   = c("North", "South", "North", "West", "South", "North"),
  genre    = c("Fiction", "Science", "History", "Fiction", "Fiction", "Science"),
  copies   = c(4, 2, 5, 3, 6, 1),
  price    = c(15, 25, 20, 15, 12, 30),
  status   = c("shipped", "shipped", "returned", "shipped", "pending", "shipped")
)

top_fiction <- orders |>
  filter(genre == "Fiction") |>
  arrange(desc(copies)) |>
  select(order_id, region, copies)
top_fiction
#> # A tibble: 3 × 3
#>   order_id region copies
#>      <dbl> <chr>   <dbl>
#> 1      105 South       6
#> 2      101 North       4
#> 3      104 West        3
```

=== step === concept
## Six Verbs at a Glance

Every verb below expects a tidy table first, takes bare column names, and returns a new tidy table ready for the next `|>`.

| Verb | What it changes | Watch out for |
| --- | --- | --- |
| `filter()` | Keeps rows matching conditions | Use `==` to test equality, `,` for AND, vertical bar for OR |
| `select()` | Picks or drops columns (`-col`) | Do not drop a column before a later step uses it |
| `mutate()` | Adds or modifies columns | Use a single `=` to name the new column |
| `arrange()` | Reorders rows | Default is smallest first; wrap in `desc()` for highest first |
| `distinct()` | Removes duplicate rows | Naming a column keeps only that column unless `.keep_all = TRUE` |
| `count()` | Tallies rows per unique value | Creates a column named `n`; add `sort = TRUE` to rank top |

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R for Data Science (2e), Data Transformation](https://r4ds.hadley.nz/data-transform.html)
- [dplyr Reference Documentation](https://dplyr.tidyverse.org/reference/index.html)
- [Introduction to dplyr Vignette](https://dplyr.tidyverse.org/articles/dplyr.html)
- [Base R Pipe Operator Documentation](https://stat.ethz.ch/R-manual/R-devel/library/base/html/pipeOp.html)

=== step === complete
## Lesson Complete

You can now transform a tidy table one step at a time with `filter()`, `select()`, `mutate()`, `arrange()` and `desc()`, `distinct()`, and `count()`, using bare column names.

You also chained those verbs with `|>` into readable top-to-bottom pipelines, deduplicated before counting, and ordered steps so later verbs keep the columns they need. Next, you can build on simple counts with grouped summaries and missing-value cleanup.
