---
title: "Multivariate Measurement and Missing Data Lesson 5: Item response theory and the difficulty of a question"
catalog_blurb: "See why two equal test scores can carry very different amounts of precision."
description: "Item response theory measures ability, not a raw count. Read an item's difficulty and discrimination off its curve, and why equal scores aren't equally precise."
keywords: "item response theory, IRT, item characteristic curve, item difficulty parameter, item discrimination parameter, 1PL Rasch model, 2PL model, 3PL model, graded response model, test information function, ability estimation, standard error of ability"
post_type: "LESSON"
curriculum_id: "4.150.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "5"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_next: "MCAR-MAR-and-MNAR-Told-Apart.html"
course_prev: "Fitting-a-Model-of-How-Things-Relate.html"
---

=== step === cover
## Item response theory and the difficulty of a question

Today let's understand item response theory, the method testing companies use to score a test from the exact pattern of questions a person got right, not just how many of them.

A 5-item algebra diagnostic quiz is given to incoming students. The five items are numbered 1 through 5, and ordered from the easiest to the hardest. Student A answers only item 1 correctly, missing items 2 through 5. Student B answers only item 5 correctly, missing items 1 through 4. Both students get the same raw score: 1 out of 5.

The chart below marks which item each student got right (1) or missed (0), with the items placed left to right by difficulty, easiest to hardest.

::widget chart-plotter {"data":[{"x":-2.0,"y":1,"fill":"Student A"},{"x":-0.8,"y":0,"fill":"Student A"},{"x":0.0,"y":0,"fill":"Student A"},{"x":1.0,"y":0,"fill":"Student A"},{"x":2.2,"y":0,"fill":"Student A"},{"x":-2.0,"y":0,"fill":"Student B"},{"x":-0.8,"y":0,"fill":"Student B"},{"x":0.0,"y":0,"fill":"Student B"},{"x":1.0,"y":0,"fill":"Student B"},{"x":2.2,"y":1,"fill":"Student B"}],"geoms":["point"],"x":"item difficulty b","y":"correct (1) or wrong (0)","code":{"point":"ggplot(quiz, aes(x = item_b, y = correct, color = student)) +\n  geom_point(size = 4)"}}

Both students show the same score, 1 out of 5: one point sits at y = 1 in each color. But look at which item that point sits on. Student A's correct item is the easiest one in the bank, the leftmost point. Student B's is the hardest, the rightmost. Is a correct answer on the easiest item the same evidence about a person's ability as a correct answer on the hardest item? That is the question this lesson answers.

=== step === concept
## A raw score is a count; ability is a measurement

A raw score just counts how many items a person got right. It treats every item as interchangeable: one point for a right answer, no matter which question it was.

Item response theory, or IRT, works from something different: a person's **ability**, usually written theta (the Greek letter theta), a score on a standard scale centered at 0 with a standard deviation of 1. A theta of 0 is an average test-taker. A theta of 1 is about one standard deviation above average, and a theta of -1 is about one standard deviation below.

Student A and student B already show why this distinction matters. Both scored 1 out of 5. But a raw score of 1 can come from very different patterns of right and wrong answers, and IRT looks at the actual pattern, not just the count.

Every item in this quiz has two numbers attached to it, which IRT estimates from how a large group of test-takers actually answered it. The first is the item's **difficulty**, written b: the ability level where a test-taker has a 50/50 shot at getting it right. The second is its **discrimination**, written a: how sharply the item separates people just below that ability level from people just above it. Print the bank to see both numbers for the five items.

```r
# Build the item bank and print each item's difficulty b and discrimination a
b <- c(-2.0, -0.8, 0.0, 1.0, 2.2)
a <- c(0.8, 1.3, 1.5, 1.0, 1.8)
item_bank <- data.frame(item = 1:5, difficulty_b = b, discrimination_a = a)
print(item_bank)
#>   item difficulty_b discrimination_a
#> 1    1         -2.0              0.8
#> 2    2         -0.8              1.3
#> 3    3          0.0              1.5
#> 4    4          1.0              1.0
#> 5    5          2.2              1.8
```

Item 1's difficulty is -2.0, far below average ability, so it is the easiest item in the bank: most test-takers get it right. Item 5's difficulty is 2.2, far above average ability, so it is the hardest: only the strongest test-takers get it right. The five items are ordered from easiest to hardest, the same order the opening chart showed.

=== step === concept
## The item characteristic curve: the probability of a correct answer

Every item in the bank has its own **item characteristic curve**. The curve gives the probability of a correct answer for a test-taker of a given ability theta, and it is always the same shape: a logistic curve, an S that rises from near 0 up to near 1.

In R, the formula is one line. The probability of a correct answer equals `plogis(a * (theta - b))`, where `plogis()` is the logistic function R already has built in, turning any number into a value between 0 and 1.

Take item 3, difficulty b = 0 and discrimination a = 1.5, right in the middle of the bank. Evaluate its curve at five ability levels, from theta = -4, far below average, up to theta = 4, far above average.

```r
# Define the item characteristic curve and evaluate it for item 3 (b = 0, a = 1.5)
icc <- function(theta, a, b) plogis(a * (theta - b))

round(icc(c(-4, -2, 0, 2, 4), a[3], b[3]), 3)
#> [1] 0.002 0.047 0.500 0.953 0.998
```

At theta = -4, a very low ability, the probability of getting item 3 right is 0.002, next to impossible. At theta = 0, exactly average ability, it is 0.500, a coin flip. At theta = 4, a very high ability, it is 0.998, almost certain. The curve rises smoothly between those points, which is easier to see as a plot.

```r
# Plot item 3's curve across the same range of theta
curve(icc(x, a[3], b[3]), from = -4, to = 4, lwd = 2, col = "steelblue",
      xlab = "theta (ability)", ylab = "P(correct)",
      main = "Item 3's item characteristic curve")
```

The curve crosses the halfway mark, P(correct) = 0.5, exactly at theta = 0, item 3's own difficulty b. That is not a coincidence. It is what b means: the ability level where the item is exactly as likely to be answered right as wrong.

=== step === widget
## Reading an item's difficulty off its own curve

The widget below shows the same kind of S-shaped curve, for one illustrative item, with a slider you can move.

The widget labels its slider "decision threshold" and talks about false positives and false negatives, language built for a yes-or-no classifier. Ignore that part. For this lesson, read the slider as a probability cutoff you are sweeping up and down the curve, and read the vertical line it draws as the ability level where the curve crosses that cutoff.

::widget logistic-curve {}

Set the slider to 0.50 exactly. The vertical line now marks the ability level where this curve crosses a 50% chance of a correct answer, which is exactly what difficulty b means for this item. Now drag the slider away from 0.50, to 0.30 or to 0.70. The vertical line moves too, but the point it now marks is no longer the item's difficulty. It only marks b at the one cutoff where the curve is exactly half right, half wrong.

=== step === quiz
## Quick check: what the difficulty parameter means

On the widget you just used, difficulty b is best described as:

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- The ability level theta where the curve crosses P(correct) = 0.5. ::ok Right. That is exactly the crossing point the slider marked when you set it to 0.50: the ability level where the item is exactly as likely to be answered right as wrong.
- How steeply the curve rises at that point. ::no
- The fraction of students in the class who got the item right. ::no b is not about steepness, and it is not the share of students who got the item right. It is where the curve crosses P(correct) = 0.5 on the ability scale theta. The curve's steepness at that point is a separate parameter, the discrimination a.

=== step === concept
## Discrimination: how fast the curve rises near its difficulty

Difficulty, b, says where an item's curve is centered on the ability scale. Discrimination, a, says how fast the curve rises once it gets there. A high-a item is a sharp test: get just one notch above its difficulty and your odds of a correct answer jump quickly. A low-a item is a blunt one: your odds climb slowly even far past its difficulty.

Compare two items that share the same difficulty, b = 0, but differ in discrimination: one with a = 0.5, one with a = 2.0. At theta = 1, one notch above both items' shared difficulty, work out P(correct) for each.

```r
# Compare two items with the same difficulty (b = 0) but different discrimination
curve(icc(x, a = 0.5, b = 0), from = -4, to = 4, lwd = 2, col = "steelblue",
      xlab = "theta (ability)", ylab = "P(correct)",
      main = "Same difficulty, different discrimination")
curve(icc(x, a = 2.0, b = 0), from = -4, to = 4, lwd = 2, col = "firebrick", add = TRUE)
legend("topleft", legend = c("a = 0.5", "a = 2.0"), col = c("steelblue", "firebrick"), lwd = 2)

round(icc(1, a = c(0.5, 2.0), b = 0), 3)
#> [1] 0.622 0.881
```

At theta = 1, the low-discrimination item (a = 0.5) gives a 0.622 probability of a correct answer. The high-discrimination item (a = 2.0) gives 0.881, for the exact same ability. Look at the two curves on the plot: the a = 2.0 curve is nearly vertical right around theta = 0, while the a = 0.5 curve rises gently across the whole range. A high-discrimination item is much better at telling apart a person at theta = -0.5 from a person at theta = 0.5. A low-discrimination item barely tells them apart at all.

=== step === concept
## Several items plotted together: where the test's information lives

So far, every curve has been for one item in isolation. A whole test is five items plotted together, and the interesting question moves from any single curve to all five at once: across the full range of ability, where does this test actually tell people apart well, and where does it not?

```r
# Plot all 5 item curves together
curve(icc(x, a[1], b[1]), from = -4, to = 4, lwd = 2, col = 1,
      xlab = "theta (ability)", ylab = "P(correct)", main = "The 5-item bank's curves")
for (i in 2:5) curve(icc(x, a[i], b[i]), from = -4, to = 4, lwd = 2, col = i, add = TRUE)
legend("bottomright", legend = paste("item", 1:5), col = 1:5, lwd = 2, cex = 0.8)
```

The five curves are spread out across the ability scale, each one centered on its own difficulty b, from item 1's -2.0 up to item 5's 2.2. Between theta = -0.8 and theta = 1.0, three of the five curves are all climbing steeply at once. Out past theta = 3, or below theta = -3, every curve has already flattened out near 1 or near 0, so answering one more item right or wrong there changes very little.

Each item has an **information** value at a given ability level: a squared, times P(correct), times 1 minus P(correct). It is largest exactly at the item's own difficulty and falls off on both sides, and a higher discrimination a makes the peak taller and narrower. Add up the five items' information at a given theta and you get the test's **total information**: how precisely this whole test can pin down someone's ability at that point on the scale.

```r
# Add up every item's information to get the test's total information, then plot it
test_info <- function(theta, a, b) {
  p <- icc(theta, a, b)
  sum(a^2 * p * (1 - p))
}

curve(sapply(x, test_info, a = a, b = b), from = -4, to = 4, lwd = 2, col = "darkgreen",
      xlab = "theta (ability)", ylab = "test information",
      main = "Where the test's information is concentrated")

round(sapply(c(-3, 0, 3), test_info, a = a, b = b), 2)
#> [1] 0.27 1.23 0.65
```

At theta = -3, far below every item's difficulty, the test's total information is only 0.27. At theta = 0, right where three of the five difficulties cluster, it peaks at 1.23, more than four times as much. At theta = 3, past every item's difficulty, it drops back down to 0.65. The plot shows the same shape: a hump centered where the bank's difficulties cluster, thin at both ends.

[KEY INSIGHT]
This test is built to measure ability near the middle of the scale well, and it has much less to say about someone far below or far above it. That unevenness, not any single item's curve, is the reason two people can score the same and still be measured with very different precision.

=== step === concept
## Two equal raw scores, two different levels of precision

Student A answered only item 1 correctly, the easiest item in the bank. Student B answered only item 5 correctly, the hardest. Both scored 1 out of 5.

IRT does not stop at the raw score. It asks which ability level theta makes each student's exact pattern of right and wrong answers most probable, which is their ability estimate theta-hat. For a fixed theta, you can compute the probability of a student's whole pattern: for each item, use P(correct) from its curve if the student got it right, or 1 minus P(correct) if they got it wrong, then multiply all five together. Scanning that probability, as its logarithm (the log-likelihood, easier to compute and never underflows to 0), across a grid of theta values, and taking the theta where it peaks, gives the ability estimate.

```r
# Find each student's most likely ability, by scanning the log-likelihood over a grid of theta
xA <- c(1, 0, 0, 0, 0)
xB <- c(0, 0, 0, 0, 1)

loglik <- function(theta, x, a, b) {
  p <- icc(theta, a, b)
  sum(x * log(p) + (1 - x) * log(1 - p))
}

theta_grid <- seq(-4, 4, by = 0.01)
ll_A <- sapply(theta_grid, loglik, x = xA, a = a, b = b)
ll_B <- sapply(theta_grid, loglik, x = xB, a = a, b = b)

theta_hat_A <- theta_grid[which.max(ll_A)]
theta_hat_B <- theta_grid[which.max(ll_B)]

plot(theta_grid, ll_A, type = "l", lwd = 2, col = "steelblue",
     xlab = "theta (ability)", ylab = "log-likelihood",
     main = "Same raw score, two different peaks")
lines(theta_grid, ll_B, lwd = 2, col = "firebrick")
abline(v = theta_hat_A, col = "steelblue", lty = 2)
abline(v = theta_hat_B, col = "firebrick", lty = 2)
legend("bottomright", legend = c("Student A (right on item 1)", "Student B (right on item 5)"),
       col = c("steelblue", "firebrick"), lwd = 2)

c(theta_hat_A = round(theta_hat_A, 2), theta_hat_B = round(theta_hat_B, 2))
#> theta_hat_A theta_hat_B 
#>       -1.90       -0.73 
```

Both curves peak below average ability, consistent with both students getting only 1 of 5 items right. But they peak in different places. Student A's log-likelihood peaks at theta-hat = -1.90. Student B's peaks at theta-hat = -0.73, noticeably closer to average. The two peaks also sit at different heights on the plot, but that height is not something to compare between two different students: it only reflects how well each particular pattern of right and wrong answers fits its own best theta. What matters here is where each curve peaks, and how sharply.

So the raw score was identical, but the two ability estimates are not. Getting the hardest item right while missing the four easier ones points to higher ability than getting only the easiest item right while missing the four harder ones. Now ask the sharper question: how sure can you be about each of those two numbers? Test information, how precisely the test can pin down someone's ability at a given theta, answers it. Compute it at each student's own theta-hat, then convert it to an everyday scale: the standard error, the typical scatter you would see in theta-hat if you repeated this five-item test on students who truly sit at that ability.

```r
# Convert each student's test information at their own theta-hat into a standard error
round(c(info_A = test_info(theta_hat_A, a, b), info_B = test_info(theta_hat_B, a, b)), 2)
#> info_A info_B 
#>   0.59   1.11 

round(c(SE_A = 1 / sqrt(test_info(theta_hat_A, a, b)), SE_B = 1 / sqrt(test_info(theta_hat_B, a, b))), 2)
#> SE_A SE_B 
#> 1.30 0.95 
```

Student A's estimate carries an information of 0.59 and a standard error of 1.30. Student B's carries 1.11 and 0.95, close to a third smaller. Both students scored exactly the same 1 out of 5. But student B's estimate sits closer to where the test's information is richest, near theta = 0, so B's ability is measured with real precision, while A's sits out where the test has little to say, and A's estimate is correspondingly loose. Two equal raw scores. Two different levels of trust in what they tell you.

=== step === widget
## A partial-credit item: the graded response model

Every item so far has been right or wrong, worth 0 or 1 points. Not every test item works that way. A written-answer item might be graded 0 for no credit, 1 for partial credit, 2 for full credit. IRT extends to this case with the **graded response model**: instead of one curve crossing from 0 to 1, you get several cumulative curves, one shared discrimination, and a cutpoint ability level for each step up in credit.

The widget below plots this as three stacked bands that shift as ability rises. It is built for a three-level opinion item, labelled low, medium and high, with a slider labelled predictor value. For this lesson, read low, medium and high as 0, 1 and 2 points, and read the predictor value slider as this item's ability scale, theta.

::widget ordinal-cumlogit {}

Move the slider. At low theta, almost all of the mass sits in the 0-point band. As theta rises, mass flows out of the 0-point band, through the 1-point band, and into the 2-point band. The single slope driving that whole shift is this item's discrimination a, the same kind of number as before, now shared across every step of credit instead of belonging to just one curve. The two places where one band hands off to the next are this item's two cutpoints, the difficulty-like thresholds for earning partial credit and then full credit.

=== step === concept
## 1PL, 2PL and 3PL: what each extra parameter buys

The item bank you have used throughout this lesson, with its own difficulty b and discrimination a per item, is called a **2PL model**: 2 parameters per item. Two related models sit next to it, and each one trades simplicity for something the 2PL does not have.

The **1PL model**, also called the Rasch model, fixes discrimination a to exactly 1 for every item in the bank. Items can still differ in difficulty, but every item's curve rises at the same rate. That buys a strong property: the raw score alone is enough to rank test-takers by ability, at the cost of forcing every item to discriminate equally well, which is rarely true in practice.

The **3PL model** goes the other way. It keeps a per-item discrimination like the 2PL, and adds a third parameter, c, a guessing floor. Instead of the curve falling all the way to 0 at very low ability, it levels off at c, the probability that even someone with essentially no ability still answers correctly by guessing. This matters for multiple-choice items, where a guess has a real, nonzero chance of landing on the right option.

Take item 3 again, b = 0 and a = 1.5 under the 2PL. Fit it under all three models at theta = -2, well below its own difficulty, with a 3PL guessing floor of c = 0.20.

```r
# Compare the 1PL, 2PL and 3PL curves for item 3 at a fixed ability
b3 <- b[3]; a3 <- a[3]; c3 <- 0.2

curve(icc(x, 1, b3), from = -4, to = 4, lwd = 2, col = "grey40",
      xlab = "theta (ability)", ylab = "P(correct)", main = "The same item under three models")
curve(icc(x, a3, b3), from = -4, to = 4, lwd = 2, col = "steelblue", add = TRUE)
curve(c3 + (1 - c3) * icc(x, a3, b3), from = -4, to = 4, lwd = 2, col = "firebrick", add = TRUE)
legend("bottomright", legend = c("1PL (a fixed to 1)", "2PL (a = 1.5)", "3PL (a = 1.5, c = 0.2)"),
       col = c("grey40", "steelblue", "firebrick"), lwd = 2, cex = 0.8)

theta_check <- -2
round(c(p_1pl = icc(theta_check, 1, b3),
        p_2pl = icc(theta_check, a3, b3),
        p_3pl = c3 + (1 - c3) * icc(theta_check, a3, b3)), 2)
#> p_1pl p_2pl p_3pl 
#>  0.12  0.05  0.24 
```

Forcing a to 1 under the 1PL gives a higher probability here, 0.12, than the item's real discrimination of 1.5 under the 2PL, which gives 0.05: the steeper 2PL curve falls further below b before it flattens out. The 3PL adds the guessing floor on top of the 2PL curve, which lifts the probability nearly fivefold, back up to 0.24, because even a weak test-taker has a 20% chance of landing on the right option by chance. The three models agree closely near the item's own difficulty, and disagree most exactly where guessing matters most, far below it.

More parameters are not free. A 1PL bank can be estimated reliably from a few hundred responses. A 3PL bank, with three numbers to pin down per item instead of one, typically needs several thousand.

=== step === quiz
## Closing practice: difficulty, discrimination and the item models

An item's curve crosses P(correct) = 0.5 at theta = 1.2, and it never drops below 0.15 even at very low theta. Which statement about this item is correct?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The item's difficulty b is 1.2, and the floor at 0.15 means this is a 3PL item with a guessing parameter c of about 0.15, not a 2PL item with low discrimination. ::ok Right. 1.2 is where the curve crosses halfway, so that is b. A curve that never reaches 0 cannot be a plain 2PL curve at all, no matter how low its discrimination is: only the 3PL's guessing floor c explains a curve that levels off above 0.
- 1.2 is the item's discrimination a, since that is the ability level where the curve rises fastest. ::no
- The floor at 0.15 just means this item has a low discrimination a; it is still a 2PL item. ::no
- If this were a partial-credit item instead, the graded response model would need a separate discrimination parameter for each response category. ::no The first two readings swap difficulty and discrimination: the crossing point of P(correct) = 0.5 is always b, no matter how steep or flat the curve is there. A 2PL curve, however low its discrimination, still falls all the way to 0 at low enough ability; a floor above 0 is the 3PL's guessing parameter c, not a weak 2PL. And the graded response model keeps one shared discrimination across every cutpoint, not a separate one per response category.

=== step === tryit
## Closing practice: compare the precision of two response patterns

A third student, C, answers only item 2 correctly, missing the other four. Scanning her log-likelihood across the same grid of theta puts her ability estimate at theta-hat = -1.23.

```r
# Student C answered only item 2 correctly; her ability estimate works out to theta-hat = -1.23
xC <- c(0, 1, 0, 0, 0)
theta_hat_C <- -1.23
```

Compute the test's information at that theta-hat, the same way you read it off for students A and B.

```r
# Compute test information at student C's theta-hat
info_C <- ____________
round(info_C, 2)
# One line. Press Check when you have it.
```
::check {"regex": "test_info[(]\\s*theta_hat_C\\s*,\\s*a\\s*,\\s*b\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: an information of 0.90. That puts student C between A (0.59) and B (1.11): a more precise estimate than A's, because item 2's difficulty of -0.8 sits closer to where the test's information is richer, but still less precise than B's, whose correct item sat closest to where the bank's difficulties cluster.", "no": "Reuse the test_info() function the same way you read it off for students A and B: test_info(theta_hat_C, a, b)."}
::solution
```r
# Reuse test_info() at student C's own theta-hat
info_C <- test_info(theta_hat_C, a, b)
round(info_C, 2)
#> [1] 0.9
```

=== step === concept
## References

- [The Basics of Item Response Theory](https://www.rasch.org/rmt/rmt161o.htm) - Baker, F. B. (2001), ERIC Clearinghouse on Assessment and Evaluation, University of Maryland. A review of, and link to the full text of, the standard short introduction to IRT.
- [Fundamentals of Item Response Theory](https://us.sagepub.com/en-us/cab/book/fundamentals-item-response-theory) - Hambleton, R. K., Swaminathan, H., and Rogers, H. J. (1991), Sage Publications. The textbook that fixed the standard notation for the 1PL, 2PL and 3PL models.
- [The Theory and Practice of Item Response Theory](https://www.guilford.com/books/The-Theory-and-Practice-of-Item-Response-Theory/R-de-Ayala/9781462547753/prior-editions) - de Ayala, R. J. (2009), Guilford Press. A conceptual, graph-heavy treatment of the same models plus the graded response model.
- [Item Response Theory for Psychologists](https://www.routledge.com/Item-Response-Theory-for-Psychologists/Embretson-Reise/p/book/9780805828191) - Embretson, S. E., and Reise, S. P. (2000), Lawrence Erlbaum Associates. Covers IRT's extension to graded and partial-credit items.

=== step === complete
## What you can now do with a test score

Student A and student B both answered exactly 1 of 5 items correctly, the same raw score by any ordinary count. But A's correct answer came on the easiest item in the bank, and B's came on the hardest, and that difference alone separated their ability estimates: theta-hat -1.90 for A against -0.73 for B. It also separated how much you can trust each number: a standard error of 1.30 for A against 0.95 for B, because the test's information was richer where B's estimate landed than where A's did.

That is what item response theory adds that a raw score cannot. Every item carries its own difficulty b and discrimination a, read directly off its item characteristic curve. A test built from several items has an information curve of its own, concentrated where the items' difficulties cluster and thin at the extremes, and that shape sets how precisely any one person's score can be measured, no matter what the raw count says.

The same reasoning carries over to any test with a known item bank: a classroom quiz, a licensing exam, a standardized aptitude test. A raw score is a count. Ability, and how much to trust the number attached to it, is a measurement.
