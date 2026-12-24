---
title: "R Foundations Lesson 5: Environments and Scope"
post_type: "LESSON"
curriculum_id: "1.3.5"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-programming"
course_title: "R Foundations: Programming"
course_lesson: "5"
course_total: "5"
course_landing: "R-Foundations-Programming-Course.html"
course_prev: "Arguments-Defaults-and-the-Pipe.html"
course_next: ""
catalog_blurb: "Trace how R finds variables inside functions and keep globals isolated."
description: "Learn how R looks up variable names inside functions (local first, then global), why assignment stays isolated, and how to pass inputs explicitly as arguments."
keywords: "R environments, R scope, lexical scoping, local environment, global environment, variable shadowing, self-contained functions"
target_minutes: "11"
---

=== step === cover
## Environments and Scope

<img src="www/lesson-scenes/Environments-and-Scope.webp" alt="A wooden dock with a slate boathouse slip enclosing an ochre kayak on the left and a separate emerald kayak resting untouched on the open dock beside it" class="lesson-scene-img">

Suppose you manage weekend rentals at a small kayak dock. At the top of your R script, you store the regular hourly price (`rate <- 20`) and a flat life-vest fee (`fee <- 5`), then write a function `holiday_total(hours)` that sets `rate <- 30` inside its body to price a peak-day trip.

Calling `holiday_total(3)` returns `95`, which is right for a 3-hour holiday paddle (`3 * 30 + 5`). Yet right afterward, typing `rate` in the console still prints `20`, not `30`.

Meanwhile, a second helper function that uses `rate` without listing it as an argument quietly gives a different price whenever someone edits `rate` elsewhere in the script. Where did the `30` go, and how do you keep a function from depending on whatever happens to sit outside it?

=== step === concept
## Your workspace is an environment

Every variable you create at the console or at the top level of an R script has to live somewhere. R stores each name-and-value pair in a container called an **environment**.

Think of an environment as a labeled drawer holding your active names. The main drawer you work in at the top level is the **global environment**.

Run this short snippet to put two dock prices into the global environment and calculate a 3-hour trip:

```r
# Store standard dock prices in the global environment
rate <- 20
fee <- 5
3 * rate + fee
#> [1] 65
```

That prints `65` for the regular 3-hour trip total, and both `rate` (`20`) and `fee` (`5`) now sit in the global environment until you overwrite them.

=== step === concept
## Every function call gets a local environment

Now watch what happens when you assign to a name inside a function. Before calling `trip_base(3)`, the global variable `base` holds `100`. Inside `trip_base`, a line assigns `base <- hours * 20` and returns it.

Run the code to compare the value returned by the function with `base` outside it:

```r
# Show that assigning inside a function leaves global base untouched
base <- 100

trip_base <- function(hours) {
  base <- hours * 20
  base
}

trip_base(3)
#> [1] 60
base
#> [1] 100
```

Each time you call a function, R opens a fresh, temporary drawer just for that call. That drawer is the function's **local environment** (the variables inside it are in local **scope**).

R places the function's arguments (like `hours`) into that local environment as soon as the call begins. Inside `trip_base(3)`, `base <- hours * 20` creates a local `base` equal to `60`, while the global `base` stays `100`.

=== step === quiz
## Predict the two printed values

Read the code carefully before running it mentally. Remember where `<-` writes when it runs inside a function body.

::predict {"correct":2, "gate":true, "code":"rate <- 20\nf <- function() {\n  rate <- 30\n  rate\n}\nc(inside = f(), outside = rate)", "ok":"Right. Assigning 30 to rate inside f() creates a local variable and returns 30, while the global rate stays 20.", "no":"Remember that assigning inside a function writes to the temporary local environment, not the global environment."}
- inside = 30, outside = 30
- inside = 30, outside = 20
- inside = 20, outside = 20
::hint Ask which drawer f() opens when it runs, and which drawer holds the global rate.

=== step === concept
## Looking up a name: local first, then global

You just saw what happens when a function writes a variable with `<-`. Now let's trace what happens when a function *reads* a variable inside `holiday_total(3)`.

In the diagram below, R checks the local environment first and walks outward to the global environment only when a name is missing locally:

<img src="www/lesson-diagrams/Environments-and-Scope/scope-lookup-chain.svg" alt="Diagram tracing variable lookup inside holiday_total(3): hours is 3 and rate is 30 are found locally while rate 20 in global stays untouched; fee is missing locally so R walks outward to the global environment and finds fee equals 5, giving 95" class="lesson-diagram">

That outward lookup rule is called **lexical scoping**: R walks outward from the local environment to where the function was defined (for top-level functions here, that means local first, then global). Confirm the exact result in R right here:

```r
# Combine local hours and rate with global fee
rate <- 20
fee <- 5

holiday_total <- function(hours) {
  rate <- 30
  hours * rate + fee
}

c(total = holiday_total(3), global_rate = rate)
#>       total global_rate 
#>          95          20
```

The output prints `95` for `holiday_total(3)` and `20` for `global_rate`. Because `hours` (`3`) and `rate` (`30`) live inside `holiday_total(3)`, R uses them right away. Only `fee` is missing locally, so R looks outward to the global environment and grabs `fee = 5`.

=== step === concept
## Try the lookup rule step by step

Before returning to the kayak dock, try that same two-step lookup on a minimal sandbox function `f()`. The global environment holds `x = 10` and `y = 20`, while `f()` creates its own local `y = 99`.

Click `x` and `y` in the lookup panel below to watch where R stops searching inside `f()`:

::widget scope-chain {"global":{"x":10,"y":20},"local":{"y":99}}

Notice that `x` misses locally and resolves globally at `10`, while `y` stops locally at `99` and leaves global `y = 20` untouched.

=== step === quiz
## Order the lookup steps

Suppose global `fee` is `5`, and you call `holiday_total(3)`, which defines `rate <- 30` and computes `hours * rate + fee`. Put the steps R takes to find `fee` in order from first to last.

::reorder {"gate":true, "prompt":"Drag the four steps into the exact order R runs them when looking up fee inside holiday_total(3).", "ok":"Exact match. R checks the local environment first, sees fee is missing there, walks outward to the global environment, and uses fee = 5.", "no":"Start inside holiday_total(3) itself. R only checks the global environment after a name is missing locally."}
- Check holiday_total's own local environment for fee
- See that fee is not defined inside holiday_total
- Look outward to the global environment
- Find fee = 5 globally and plug it into hours * rate + fee
::hint R never jumps straight to the global environment without checking the function's local drawer first.

=== step === concept
## Shadowing: when a local name hides a global one

Notice what happened to `rate` inside `holiday_total(3)`. Both the local environment (`30`) and the global environment (`20`) held a variable named `rate`.

Because R stops searching the moment it finds a match locally, the local `rate` **shadows** (temporarily hides) the global `rate` for that call. Function parameters work the exact same way because R places every argument into the local environment as soon as the call begins.

Compare a local assignment inside `promo_rate` with a parameter named `rate` in `rental_quote`:

```r
# Both a local assignment and a parameter shadow global rate
rate <- 20
fee <- 5

promo_rate <- function(hours) {
  rate <- 15
  hours * rate + fee
}

rental_quote <- function(hours, rate) {
  hours * rate + fee
}

c(promo = promo_rate(3), param = rental_quote(3, 25), global_rate = rate)
#>       promo       param global_rate 
#>          50          80          20
```

The output prints `50` for `promo_rate(3)` (with local `rate = 15`), `80` for `rental_quote(3, 25)` (with parameter `rate = 25`), and `20` for `global_rate`. Shadowing only hides the global variable inside that function call. It never rewrites or deletes `rate` in the global environment.

=== step === quiz
## Name the lookup behavior

Use what you just saw about matching names inside and outside a function to complete the sentence.

::fill-blank {"gate":true, "prompt":"When a function defines a local variable with the same name as a global variable, R uses the ___ value first. This behavior is called ___, and it leaves the ___ variable unchanged.", "blanks":["local","shadowing","global"], "bank":["local","global","shadowing","missing","deleted","overwritten"], "ok":"Spot on. The local value wins and shadows the global name for that call, while the global variable stays untouched.", "no":"Think about the lookup order: R checks inside the function first, hides the outer name, and never alters what sits outside."}
::hint Remember the three key ideas: which drawer wins, the term for hiding an outer name, and which drawer stays untouched.

=== step === concept
## When a name is missing everywhere

You have seen two outcomes of a name lookup: found locally, or missed locally and found globally. There is one more case: a name that exists in neither place.

Suppose `bad_quote` tries to subtract `discount`, even though `discount` was never passed as an argument and does not exist in the global environment. Here `tryCatch()` uses `error = function(e) conditionMessage(e)` to capture the error message text so R prints it cleanly without stopping the script:

```r
# Look up a variable that is missing both locally and globally
rate <- 20

bad_quote <- function(hours) {
  hours * rate - discount
}

tryCatch(bad_quote(3), error = function(e) conditionMessage(e))
#> [1] "object 'discount' not found"
```

R checked inside `bad_quote(3)`, found no `discount`, walked outward to the global environment, still found no `discount`, and stopped with `object 'discount' not found`.

=== step === quiz
## Match each lookup to its outcome

Consider calling `holiday_total(3)` where `holiday_total` takes `hours`, assigns `rate <- 30` locally, and global holds `rate = 20` and `fee = 5`. Match each variable name used in the body to what R finds.

::match {"gate":true, "prompt":"Match each name referenced inside holiday_total(3), plus a missing name discount, with how R resolves it.", "pairs":[["hours","Found locally as a function parameter"],["rate","Found locally, shadowing global rate = 20"],["fee","Not local, so found in the global environment"],["discount","Missing everywhere, raising an error"]], "ok":"Every single lookup matches the local-first, then-global rule.", "no":"Check whether each name is a parameter, assigned inside the function, defined only in global, or defined nowhere."}
::hint Parameters and variables assigned inside the function are both in the local environment.

=== step === concept
## Why assignment inside a function stays isolated

Now look closely at why your `rate <- 30` inside `holiday_total(3)` never changed the `20` waiting outside. In R, the `<-` operator always writes into the environment where it is currently running, and every function call starts with a brand-new local drawer that is thrown away the instant the function returns:

<img src="www/lesson-diagrams/Environments-and-Scope/isolated-assignment.svg" alt="Three-stage diagram showing global rate equals 20 and fee equals 5 before the call, a separate temporary local environment holding hours equals 3 and rate assigned 30 during holiday_total(3) with a barrier showing assignment does not cross out, and after returning 95 the local environment is discarded leaving global rate at 20" class="lesson-diagram">

That isolation protects your workspace: two functions can both use everyday names like `rate`, `total`, or `i` without overwriting each other or your global variables.

=== step === concept
## Watch a counter hit the isolation wall

You can see that fresh drawer in action with a counter function. Look at what happens when `count_trip()` tries to add `1` to `calls`:

```r
# Each call starts with a fresh local environment
calls <- 0

count_trip <- function() {
  calls <- calls + 1
  calls
}

c(first = count_trip(), second = count_trip(), global = calls)
#>  first second global 
#>      1      1      0
```

On the first call, the right-hand side `calls + 1` reads global `0`, computes `1`, and `<-` stores `1` in the local drawer. When the function returns, that drawer disappears, so the second call reads global `0` all over again and global `calls` stays `0`.

=== step === quiz
## Explain the stuck counter

Think back to the `count_trip()` snippet you just ran, whose body runs `calls <- calls + 1`, where calling it twice returned `1` both times and global `calls` stayed `0`.

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Every call creates a new local environment, so assigning calls + 1 to calls only stores 1 inside that temporary drawer and never updates global calls.", "no":"Look at the lifecycle of a function call: the temporary drawer is created fresh on every call and discarded on return, and assignment inside a function only writes locally."}
- R automatically resets every global variable to 0 when a function finishes.
- Each call gets a fresh local environment, and `<-` writes only inside it, leaving global `calls` at 0.
- Functions in R cannot add 1 to a variable that already exists outside the function.
::hint Ask which environment `<-` writes to on the first call, and whether that environment still exists when the second call begins.

=== step === concept
## The hidden danger of relying on global variables

Because reading a global variable works quietly without throwing an error, it is tempting to skip listing inputs like `rate` and `fee` as arguments. Here is what goes wrong on our dock script when a later line edits `rate` while pricing a kids kayak:

```r
# Fragile: rental_total depends silently on global rate and fee
rate <- 20
fee <- 5

rental_total <- function(hours) {
  hours * rate + fee
}

first_quote <- rental_total(3)

# Later in the script, global rate changes
rate <- 15
second_quote <- rental_total(3)

c(first = first_quote, second = second_quote)
#>  first second 
#>     65     50
```

Calling the exact same expression `rental_total(3)` gave `65` first and `50` second. Nobody touched `rental_total`, and R gave no warning at all. Moving that function into a fresh script where `rate` is missing or means something else breaks your quote immediately.

=== step === quiz
## Estimate the silent price change

Keep the fragile version `rental_total <- function(hours) { hours * rate + fee }` in mind, with global `fee` still equal to `5`. Suppose another line in the script changes global `rate` to `25`. Slide to what `rental_total(4)` returns.

::slider-guess {"gate":true, "min":60, "max":140, "step":5, "start":80, "answer":105, "tol":1, "label":"Value of rental_total(4) when global rate is 25 and fee is 5", "unit":" dollars", "ok":"Yes, 4 times 25 plus 5 equals 105. Because rental_total reads global rate and fee, changing rate outside silently shifts its answer.", "no":"Plug hours = 4, the new global rate = 25, and fee = 5 into hours times rate plus fee."}
::hint Multiply 4 hours by the updated global rate (25), then add the flat fee (5).

=== step === concept
## Pass every needed input as an argument

The clean fix is to make a function **self-contained**: put every input it depends on right inside `function(...)`, using sensible defaults when helpful.

Because `hours`, `rate`, and `fee` now enter as parameters, they live inside the local environment from the start of every call. R finds them locally and never looks out at the global workspace, no matter what globals exist:

```r
# Self-contained: every needed input arrives as a parameter
rental_total <- function(hours, rate = 20, fee = 5) {
  hours * rate + fee
}

# Changing global variables no longer affects default quotes
rate <- 15
fee <- 99

c(
  standard = rental_total(3),
  holiday = rental_total(3, rate = 30),
  kids = rental_total(3, rate = 15, fee = 0)
)
#> standard  holiday     kids 
#>       65       95       45
```

The output prints `65` for `standard`, `95` for `holiday`, and `45` for `kids`. Now `rental_total(3)` always returns `65`, whether global `rate` is `15`, global `fee` is `99`, or both are missing completely.

Base R functions like `sum()` or `mean()` are safe to call inside your functions; it is your own data and settings like `rate` and `fee` that belong in arguments.

=== step === quiz
## Check which claims hold

Suppose global `rate` is `15` and global `fee` is `99`, and you have the self-contained definition `rental_total <- function(hours, rate = 20, fee = 5) { hours * rate + fee }`. Select every statement that is true.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct. Parameter defaults live locally so global changes cannot leak in, and local values shadow globals without modifying them.", "no":"Check each claim against the two rules: parameters live in the local environment (shadowing globals), and assigning inside a function never changes globals."}
- Calling rental_total(3) returns 65 because the defaults live in the local environment.
- Changing global rate to 15 changes what rental_total(3) returns.
- Calling rental_total(3, rate = 30) leaves global rate equal to 15.
- Inside rental_total(3, rate = 30), local rate = 30 shadows global rate = 15.
- Assigning 0 to fee inside the function body would overwrite global fee to 0.
::hint Remember that parameter defaults win over globals, and nothing assigned inside the function leaks back out.

=== step === tryit
## Make a quote function self-contained

Even with `rate <- 999` and `fee <- 999` sitting in the global workspace, update `kayak_quote` so it takes `hours`, `rate`, and `fee` (with default `fee = 5`) as parameters, in that order. Then call `kayak_quote` for a 2-hour trip at `rate = 25` (using the default fee) and store the result in `quote_2hr`.

```r
# Give kayak_quote parameters hours, rate, and fee = 5
rate <- 999
fee <- 999

kayak_quote <- function(____) {
  hours * rate + fee
}

# Compute a 2-hour trip at rate = 25 (using default fee = 5)
quote_2hr <- kayak_quote(____)
quote_2hr
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bkayak_quote[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*kayak_quote\\b)(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bkayak_quote[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*kayak_quote\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bquote_2hr[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*quote_2hr\\b)(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bquote_2hr[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*quote_2hr\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*quote_2hr[ \\t]*(?:<-|=)[^\\n#;]*\\bkayak_quote\\b(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bkayak_quote[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*kayak_quote\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*\\bkayak_quote[ \\t]*(?:<-|=)[ \\t]*function[^{]*\\{(?:[^#{}]|#[^\\n]*(?:\\n|$)|\\{(?:[^#{}]|#[^\\n]*(?:\\n|$))*\\})*(?:\\b(?:rate|fee)[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*(?:rate|fee)\\b))(?=(?:[^#\\n]*(?:#[^\\n]*)?\\n)*(?:[^#\\n]*;)?[ \\t]*kayak_quote[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(]\\s*hours(?:[ \\t]*=[ \\t]*\\d+(?:\\.\\d+)?L?)?\\s*,\\s*rate(?:[ \\t]*=[ \\t]*\\d+(?:\\.\\d+)?L?)?\\s*,\\s*fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*[)]\\s*\\{(?:[ \\t]*(?:#[^\\n]*)?[\\n;])*[ \\t]*(?:return[ \\t]*[(][ \\t]*(?:[(][ \\t]*)?(?:(?:[(][ \\t]*)?(?:hours[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*hours)(?:[ \\t]*[)])?[ \\t]*\\+[ \\t]*fee|fee[ \\t]*\\+[ \\t]*(?:[(][ \\t]*)?(?:hours[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*hours)(?:[ \\t]*[)])?)(?:[ \\t]*[)])?[ \\t]*[)]|(?:[(][ \\t]*)?(?:(?:[(][ \\t]*)?(?:hours[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*hours)(?:[ \\t]*[)])?[ \\t]*\\+[ \\t]*fee|fee[ \\t]*\\+[ \\t]*(?:[(][ \\t]*)?(?:hours[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*hours)(?:[ \\t]*[)])?)(?:[ \\t]*[)])?)[ \\t]*;?[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*\\})(?=(?:[^#\\n]*(?:#[^\\n]*)?\\n)*(?:[^#\\n]*;)?[ \\t]*(?:[(][ \\t]*)?quote_2hr[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:kayak_quote[ \\t]*[(]\\s*(?:(?:hours[ \\t]*=[ \\t]*)?2(?:\\.0+)?L?\\s*,\\s*(?:(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?(?:\\s*,\\s*(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?)?|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?|5(?:\\.0+)?L?\\s*,\\s*rate[ \\t]*=[ \\t]*25(?:\\.0+)?L?)|rate[ \\t]*=[ \\t]*25(?:\\.0+)?L?\\s*,\\s*(?:(?:hours[ \\t]*=[ \\t]*)?2(?:\\.0+)?L?(?:\\s*,\\s*(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?)?|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*(?:hours[ \\t]*=[ \\t]*)?2(?:\\.0+)?L?)|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*(?:(?:hours[ \\t]*=[ \\t]*)?2(?:\\.0+)?L?\\s*,\\s*(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?|rate[ \\t]*=[ \\t]*25(?:\\.0+)?L?\\s*,\\s*(?:hours[ \\t]*=[ \\t]*)?2(?:\\.0+)?L?)|25(?:\\.0+)?L?\\s*,\\s*(?:hours[ \\t]*=[ \\t]*2(?:\\.0+)?L?(?:\\s*,\\s*(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?)?|5(?:\\.0+)?L?\\s*,\\s*hours[ \\t]*=[ \\t]*2(?:\\.0+)?L?))\\s*[)]|2(?:\\.0+)?L?[ \\t]*\\|>\\s*kayak_quote[ \\t]*[(]\\s*(?:(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?(?:\\s*,\\s*(?:(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?|hours[ \\t]*=[ \\t]*_))?|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*(?:(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?(?:\\s*,\\s*hours[ \\t]*=[ \\t]*_)?|hours[ \\t]*=[ \\t]*_\\s*,\\s*(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?)|hours[ \\t]*=[ \\t]*_\\s*,\\s*(?:(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?(?:\\s*,\\s*(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?)?|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*(?:rate[ \\t]*=[ \\t]*)?25(?:\\.0+)?L?)|rate[ \\t]*=[ \\t]*25(?:\\.0+)?L?\\s*,\\s*(?:hours[ \\t]*=[ \\t]*_(?:\\s*,\\s*(?:fee[ \\t]*=[ \\t]*)?5(?:\\.0+)?L?)?|fee[ \\t]*=[ \\t]*5(?:\\.0+)?L?\\s*,\\s*hours[ \\t]*=[ \\t]*_))\\s*[)])(?:[ \\t]*[)])?(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! kayak_quote now takes hours, rate, and fee = 5 explicitly, so the global 999 values are shadowed and quote_2hr equals 55.", "no":"Define function(hours, rate, fee = 5) without reassigning rate or fee inside the body, then call kayak_quote(2, rate = 25) or kayak_quote(2, 25)."}
::hint Replace the first blank with the three parameter names, giving fee a default of 5: hours, rate, fee = 5.
::hint Replace the second blank with 2 for hours and 25 for rate (you can write 2, rate = 25 or 2, 25) so the default fee = 5 is used.
::solution
```r
# Give kayak_quote parameters hours, rate, and fee = 5
rate <- 999
fee <- 999

kayak_quote <- function(hours, rate, fee = 5) {
  hours * rate + fee
}

# Compute a 2-hour trip at rate = 25 (using default fee = 5)
quote_2hr <- kayak_quote(2, rate = 25)
quote_2hr
```

=== step === concept
## Updating a value safely: return and reassign

After seeing that `<-` inside a function never changes global variables, a natural question follows: how *do* you update a variable in your workspace using a function?

You have the function return the new value, and then you explicitly assign that returned result back into your variable right where anyone reading the script can see it. Watch the difference between calling `apply_coupon()` alone versus capturing its return value:

```r
# Return the updated price, then reassign it in the global workspace
ticket_price <- 65

apply_coupon <- function(price, discount) {
  price <- price - discount
  price
}

apply_coupon(ticket_price, 10)
#> [1] 55
ticket_price
#> [1] 65

ticket_price <- apply_coupon(ticket_price, 10)
ticket_price
#> [1] 55
```

Calling `apply_coupon(ticket_price, 10)` on its own prints `55` and throws it away, leaving `ticket_price` at `65`. Assigning the return value (`ticket_price <- apply_coupon(ticket_price, 10)`, or with the pipe as `ticket_price <- ticket_price |> apply_coupon(10)`) updates `ticket_price` cleanly and visibly.

=== step === tryit
## Capture the returned value

`apply_coupon()` lowers its local copy of `price` and returns the discounted total. Complete the single blank so `ticket_price` in the global workspace is updated by subtracting `10` using `apply_coupon()`.

```r
# Update ticket_price by capturing the returned value of apply_coupon()
ticket_price <- 65

apply_coupon <- function(price, discount) {
  price <- price - discount
  price
}

# Subtract 10 and store the returned result back in ticket_price
ticket_price <- ____
ticket_price
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?:[^#]|#[^\\n]*(?:\\n|$))*ticket_price[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:apply_coupon[ \\t]*[(]|ticket_price[ \\t]*\\|>\\s*apply_coupon[ \\t]*[(])[^)]*[)](?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bticket_price[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*ticket_price\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bticket_price[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*ticket_price\\b)(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bticket_price[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*ticket_price\\b)(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bticket_price[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*ticket_price\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*->>?[ \\t]*ticket_price\\b)(?!(?:[^#]|#[^\\n]*(?:\\n|$))*\\bticket_price[ \\t]*(?:<<-|<-|=(?!=))(?![ \\t]*[(]?[ \\t]*(?:65(?:\\.0+)?L?(?![\\d.])|apply_coupon[ \\t]*[(]|ticket_price[ \\t]*\\|>)))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bapply_coupon[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*apply_coupon\\b)(?:[^#]|#[^\\n]*(?:\\n|$))*(?:\\bapply_coupon[ \\t]*(?:<<-|<-|=(?!=))|->>?[ \\t]*apply_coupon\\b))(?!(?:[^#]|#[^\\n]*(?:\\n|$))*->>?[ \\t]*apply_coupon\\b)(?!(?:[^#]|#[^\\n]*(?:\\n|$))*\\bapply_coupon[ \\t]*(?:<<-|<-|=(?!=))(?![ \\t]*function[ \\t]*[(]\\s*price\\s*,\\s*discount\\s*[)]\\s*\\{(?:[ \\t]*(?:#[^\\n]*)?[\\n;])*[ \\t]*(?:price[ \\t]*<-[ \\t]*price[ \\t]*-[ \\t]*discount(?:[ \\t]*(?:#[^\\n]*)?[\\n;])+[ \\t]*(?:return[ \\t]*[(][ \\t]*)?price[ \\t]*[)]?|(?:return[ \\t]*[(][ \\t]*)?price[ \\t]*-[ \\t]*discount[ \\t]*[)]?)[ \\t]*;?[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*\\}))(?=(?:[^#\\n]*(?:#[^\\n]*)?\\n)*(?:[^#\\n]*;)?[ \\t]*(?:[(][ \\t]*)?ticket_price[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:apply_coupon[ \\t]*[(]\\s*(?:(?:price[ \\t]*=[ \\t]*)?ticket_price\\s*,\\s*(?:discount[ \\t]*=[ \\t]*)?10(?:\\.0+)?L?|discount[ \\t]*=[ \\t]*10(?:\\.0+)?L?\\s*,\\s*(?:price[ \\t]*=[ \\t]*)?ticket_price|10(?:\\.0+)?L?\\s*,\\s*price[ \\t]*=[ \\t]*ticket_price)\\s*[)]|ticket_price[ \\t]*\\|>\\s*apply_coupon[ \\t]*[(]\\s*(?:(?:discount[ \\t]*=[ \\t]*)?10(?:\\.0+)?L?|price[ \\t]*=[ \\t]*_\\s*,\\s*(?:discount[ \\t]*=[ \\t]*)?10(?:\\.0+)?L?|discount[ \\t]*=[ \\t]*10(?:\\.0+)?L?\\s*,\\s*price[ \\t]*=[ \\t]*_|10(?:\\.0+)?L?\\s*,\\s*price[ \\t]*=[ \\t]*_)\\s*[)])(?:[ \\t]*[)])?(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean! Capturing the return value updates ticket_price from 65 to 55 explicitly, keeping apply_coupon self-contained.", "no":"Call apply_coupon(ticket_price, 10) (or pipe ticket_price into apply_coupon(10)) when assigning back to ticket_price, instead of hardcoding 55 or passing 65."}
::hint Pass ticket_price as the first argument and 10 as the second argument inside apply_coupon(____, ____).
::hint Both `apply_coupon(ticket_price, 10)` and `ticket_price |> apply_coupon(10)` return 55 and save it back into ticket_price.
::solution
```r
# Update ticket_price by capturing the returned value of apply_coupon()
ticket_price <- 65

apply_coupon <- function(price, discount) {
  price <- price - discount
  price
}

# Subtract 10 and store the returned result back in ticket_price
ticket_price <- apply_coupon(ticket_price, 10)
ticket_price
```

=== step === concept
## One rule to carry forward

Every lookup and assignment you saw in this lesson comes down to three short cases:

| Action inside a function | What R does | Effect on global environment |
| --- | --- | --- |
| Read a name present locally | Uses the local value (shadows any global) | None |
| Read a name missing locally | Searches outward to the global environment | None (fragile dependency) |
| Assign with `<-` | Writes into the temporary local environment | None (leaves global untouched) |

Keep your functions clean and predictable with one habit: **inputs go in as arguments, and updated values come out through return values.**

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Language Definition: Environment objects](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Environment-objects) - official specification of environment frames and enclosing environments in R.
- [R Language Definition: Scope of variables](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Scope-of-variables) - official rules for lexical scoping and variable lookup inside functions.
- [Hands-On Programming with R: Environments (Garrett Grolemund)](https://rstudio-education.github.io/hopr/environments.html) - beginner-friendly walkthrough of global versus function environments.
- [Advanced R: Functions (Hadley Wickham)](https://adv-r.hadley.nz/functions.html#lexical-scoping) - deeper look at lexical scoping, name masking, and fresh execution environments.

=== step === complete
You can now trace how R looks up variable names inside a function, checking the local environment first and then walking outward to the global environment. You can also spot when a local parameter or variable shadows a global one.

Finally, you know why assigning with `<-` inside a function leaves global variables untouched. Keep functions self-contained by passing needed inputs as arguments and capturing updates through return values.
