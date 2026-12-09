---
title: "Experiment Sensitivity Lesson 8: Interleaving"
catalog_blurb: "How one result list can test two rankers at once, without splitting users."
description: "Caldera tests two search rankers on one merged result list instead of splitting users, reaching a significant answer on 500 queries instead of about 16,786."
keywords: "interleaving, team-draft interleaving, click crediting, sign test, binomial test, A/B testing, search ranking, information retrieval, online experiments, click-through rate"
post_type: "LESSON"
curriculum_id: "3.50.8"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "8"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "Sensitivity-Quiz.html"
course_prev: "A-B-n-Tests-and-Multiple-Comparisons.html"
---

=== step === cover
## Interleaving

Today let's understand interleaving, a way to test two search rankers against each other without ever splitting users into separate groups.

Caldera is an online marketplace. Its search team has a candidate ranker, call it B, and wants to know whether B beats the ranker currently live, A. For the query wireless earbuds, A and B each return a ranked list of products, and the two lists disagree on the order.

Caldera ran 500 of these queries through a test that puts both rankers in front of the same user at once, one merged list per query, and counted which ranker's results got clicked more often. Here is how all 500 queries came out.

::widget styled-table {"cols":["outcome","count"],"rows":[["B wins",240],["A wins",160],["Tied",100]],"formats":{"count":"comma"},"title":"500 Caldera queries: who won each one"}

B came out ahead on 240 of the 500 queries, A on 160, and 100 ended tied with neither ranker favored. All 500 queries used one merged list built from both A and B, never two separate groups of users.

=== step === concept
## Splitting users, or showing them both at once

So how do you compare two rankers like A and B?

You already know the ordinary split test. You randomly assign each user to see only one version, so half your visitors see ranker A and the other half see ranker B. After enough visitors, you compare the two groups' click-through rate, the share of visits where someone clicked a result. If B's group clicks more often than A's group, B wins.

Interleaving does something different. Instead of splitting users into two groups, every user sees one merged list, built from both rankers' results at once. The user never sees A alone or B alone. They see one list, and the ranker whose items get the clicks wins that impression.

Here are the two designs side by side.

**The split test**

::widget process-flow {"steps":[{"title":"Randomize every user","sub":"show each visitor only ranker A or only ranker B, never both"},{"title":"Record the click-through rate for each group","sub":"track how often each group clicks a result, as two separate averages"},{"title":"Compare the two averages","sub":"check whether the B group clicked more often than the A group, across many users"}]}

**Interleaving**

::widget process-flow {"steps":[{"title":"Merge both rankers into one list","sub":"build one result list for the query, drawing items from A and B at once"},{"title":"Show it to one user","sub":"the user sees results from both rankers at once and cannot tell which item came from which"},{"title":"Compare the clicks inside that one list","sub":"check whether the clicks on that impression favor items from A or from B"}]}

A split test compares two separate groups of users against each other. Interleaving compares both rankers inside one user's visit, and that difference lets it reach a trustworthy answer on far less data.

=== step === concept
## What the user actually sees: one merged list, not two

Before you build one merged list from two rankers, look at what each ranker returned on its own.

Caldera's search team ran the query wireless earbuds through both rankers. Ranker A, the one currently live, returned this top 5, in order: EchoBuds, SoundWave, AirSnap, ClearTone, PulsePods. Ranker B, the candidate, returned a different order: AirSnap, EchoBuds, PulsePods, EchoFit, SoundWave.

Four products show up on both lists, just in a different order: EchoBuds, SoundWave, AirSnap and PulsePods. ClearTone shows up only on A's list. EchoFit shows up only on B's list.

::widget styled-table {"cols":["Rank","Ranker A","Ranker B"],"rows":[[1,"EchoBuds","AirSnap"],[2,"SoundWave","EchoBuds"],[3,"AirSnap","PulsePods"],[4,"ClearTone","EchoFit"],[5,"PulsePods","SoundWave"]],"title":"Two rankers on the query wireless earbuds, before any merging","note":"Four products appear on both lists in a different order. ClearTone appears only on list A, EchoFit only on list B."}

The user who runs this search never sees these two lists separately. Caldera merges them into one list first, and nothing on that list says which ranker contributed which item.

=== step === concept
## Team-draft interleaving: building the merged list, pick by pick

Caldera uses team-draft interleaving, and the name describes what it does. Think of A and B as two team captains taking turns drafting players onto one shared team, the merged list.

At every turn, the ranker that has placed fewer items into the merged list so far goes next. If both rankers have placed the same number of items so far, a coin flip decides which one goes. The ranker whose turn it is adds its next-ranked item, the highest one on its list that is not already in the merged list.

Watch it build, pick by pick, on Caldera's two lists for wireless earbuds.

1. Pick 1: both rankers have placed 0 items, so it is a tie. The coin flip sends it to A. A adds its top item, EchoBuds.
2. Pick 2: A has placed 1 item, B has placed 0, so B goes next outright, no coin flip needed. B adds its top unplaced item, AirSnap.
3. Pick 3: A has 1, B has 1, a tie again. The coin sends it to A. A's top item, EchoBuds, is already placed, so A adds its next one, SoundWave.
4. Pick 4: A has 2, B has 1, so B goes next outright. B's top two items, AirSnap and EchoBuds, are already placed, so B adds its next one, PulsePods.
5. Pick 5: A has 2, B has 2, a tie again. The coin sends it to B. B adds its next unplaced item, EchoFit.

The merged list stops at 5 items, the same length as each ranker's top 5: EchoBuds (A), AirSnap (B), SoundWave (A), PulsePods (B), EchoFit (B). A's fourth item, ClearTone, never makes it in, because A never gets a fourth turn. By the time the list fills up, B has had one more turn than A, purely because of how the coin landed on picks 1, 3 and 5.

That is a coincidence of this one set of coin flips. It does not mean B is the better ranker. A single query, settled by a couple of coin flips, cannot tell you that.

Here is that same process as code, with the coin flips fixed in advance so the result matches what you just walked through by hand.

```r
# Merge Caldera's two top-5 rankings into one list, using the team-draft rule
list_a <- c("EchoBuds", "SoundWave", "AirSnap", "ClearTone", "PulsePods")
list_b <- c("AirSnap", "EchoBuds", "PulsePods", "EchoFit", "SoundWave")

team_draft <- function(list_a, list_b, tie_breaks) {
  merged <- character(0)
  owner <- character(0)
  picks_a <- 0
  picks_b <- 0
  tie_used <- 0
  target_len <- length(list_a)

  while (length(merged) < target_len) {
    if (picks_a < picks_b) {
      turn <- "A"
    } else if (picks_b < picks_a) {
      turn <- "B"
    } else {
      tie_used <- tie_used + 1
      turn <- tie_breaks[tie_used]
    }
    source_list <- if (turn == "A") list_a else list_b
    next_item <- source_list[!(source_list %in% merged)][1]
    merged <- c(merged, next_item)
    owner <- c(owner, turn)
    if (turn == "A") picks_a <- picks_a + 1 else picks_b <- picks_b + 1
  }
  data.frame(position = seq_along(merged), item = merged, owner = owner)
}

# tie_breaks fixes every coin flip in advance, so the merge is repeatable
tie_breaks <- c("A", "A", "B")
merged_list <- team_draft(list_a, list_b, tie_breaks)
merged_list
#>   position      item owner
#> 1        1  EchoBuds     A
#> 2        2   AirSnap     B
#> 3        3 SoundWave     A
#> 4        4 PulsePods     B
#> 5        5   EchoFit     B
```

`team_draft()` runs that rule. It compares how many picks each ranker has made, sends a tie to the ranker that `tie_breaks` names next, and has that ranker add its next unplaced item. `tie_breaks` holds `"A", "A", "B"`, standing in for the three coin flips on picks 1, 3 and 5, so the code always returns the same five rows you worked out by hand.

The `owner` column confirms it: A placed 2 items and B placed 3. A's fourth item, ClearTone, never made it into the merged list, because the draft stops once the list reaches 5 items.

=== step === quiz
## Quick check: whose turn is it

Partway through a different merge between two rankers, A has placed 3 items into the merged list so far, and B has placed 2. Whose turn is it to add the next item?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- A goes next, since it has placed more items already. ::no Not quite. The team-draft rule sends the next pick to the ranker that has placed FEWER items so far, not more, and the position number never decides it. With A on 3 and B on 2, B is behind, so B goes next with no coin flip.
- B goes next, since it has placed fewer items so far, 2 against A's 3, and the counts are not tied so no coin flip is needed. ::ok Right. The rule compares only how many items each ranker has placed so far. B is behind at 2 against A's 3, so B adds its next unplaced item outright.
- It alternates by position number, so whichever ranker went on pick 5 goes again on pick 6. ::no Not quite. The team-draft rule sends the next pick to the ranker that has placed FEWER items so far, not more, and the position number never decides it. With A on 3 and B on 2, B is behind, so B goes next with no coin flip.

=== step === concept
## Crediting a click to the right ranker

The merged list hides which ranker contributed which item, but Caldera's system keeps track behind the scenes. When a real user runs this query and clicks a result, the click is credited to the ranker whose turn produced that slot, regardless of where that item ranked on either ranker's list.

Say the user who ran this search clicks two of the five results: AirSnap, in position 2, and PulsePods, in position 4.

::widget styled-table {"cols":["Position","Item","Ranker","Clicked","Credited to A","Credited to B"],"rows":[[1,"EchoBuds","A","No",0,0],[2,"AirSnap","B","Yes",0,1],[3,"SoundWave","A","No",0,1],[4,"PulsePods","B","Yes",0,2],[5,"EchoFit","B","No",0,2]],"title":"Crediting clicks on one Caldera impression","note":"Both clicks land on slots that a B turn produced, so the tally for this impression ends A 0, B 2."}

Positions 2 and 4 were both B's turns in that draft, so both clicks credit B. A placed two items in this list too, EchoBuds and SoundWave, but neither was clicked, so A earns zero credit. The tally ends A 0, B 2, so B wins this impression.

=== step === widget
## Caldera's raw tally: who won, who lost, who tied

Caldera does not stop at one query. It runs the same draft and click crediting on each of 500 wireless-earbuds-style queries. Each query has separate coin flips and a separate user who clicks or does not.

Each of those 500 impressions ends in one of three outcomes. If B is credited with more clicks than A, B wins that impression. If A is credited with more, A wins. If the credited clicks come out equal, the impression is tied and carries no preference either way.

Here is how all 500 of Caldera's queries landed.

::widget styled-table {"cols":["outcome","count"],"rows":[["B wins",240],["A wins",160],["Tied",100]],"formats":{"count":"comma"},"title":"500 Caldera queries: who won each one","note":"400 decisive impressions once ties are set aside"}

400 of the 500 impressions are decisive, meaning one ranker won. You set aside the 100 tied impressions, because a tie says nothing about which ranker is better. Of those 400 decisive impressions, B won 240 and A won 160.

=== step === concept
## Turning a win rate into a decision: the sign test

B won 240 of the 400 decisive impressions. Divide 240 by 400 and you get B's win proportion: 0.60, or 60%, of the impressions that had a winner.

But 60% alone does not tell you whether B is better. If neither ranker were truly preferred, you would still expect B to win roughly half of the decisive impressions, just from the ordinary mix of who happens to click what. So the question is whether the gap between 60% and the 50% you would expect under no preference is bigger than pure chance would produce.

A sign test answers that question. It compares an observed win proportion against a fixed baseline, here 50%, the same way you would test whether a coin is fair. It turns the gap between your proportion and the baseline into a z-score, the number of standard errors your result sits from the baseline. The z-score gives you a p-value, the chance of seeing a gap this big or bigger if there were truly no preference.

The z-score for a win proportion \(\hat{p}\) against a 50% baseline, over \(n\) decisive impressions, is:

\( z = \dfrac{\hat{p} - 0.5}{\sqrt{0.25 / n}} \)

That 0.25 is 0.5 times 0.5, the variance of a coin flip at the 50% baseline, and it stays fixed no matter what \(\hat{p}\) turns out to be.

For Caldera's tally, \(\hat{p}\) is 0.60 and \(n\) is 400 decisive impressions. Here are the z-score and the exact sign test, computed on Caldera's numbers.

```r
# Test whether B's decisive win rate beats a 50% no-preference baseline
b_wins <- 240
decisive_n <- 400

win_proportion <- b_wins / decisive_n
win_proportion
#> [1] 0.6

z <- (win_proportion - 0.5) / sqrt(0.25 / decisive_n)
z
#> [1] 4

binom.test(b_wins, decisive_n, p = 0.5)
#>
#> 	Exact binomial test
#>
#> data:  b_wins and decisive_n
#> number of successes = 240, number of trials = 400, p-value = 7.427e-05
#> alternative hypothesis: true probability of success is not equal to 0.5
#> 95 percent confidence interval:
#>  0.5501462 0.6483629
#> sample estimates:
#> probability of success 
#>                    0.6 
```

`z` is 4, meaning Caldera's 60% win rate sits 4 standard errors above the 50% baseline, a long way out. `binom.test()` runs the exact version of the same test and gives back p = 0.0000743, far under the usual 0.05 cutoff experimenters use to call a result real. 400 decisive impressions would not produce a gap this far from 50% by pure chance.

[KEY INSIGHT]
A sign test like this one looks only at which ranker won each decisive impression, not by how much. A narrow win and a landslide win count the same, a 1 or a 0 for each impression, which makes the test simple to run and easy to check.

=== step === concept
## Why one impression beats splitting users into two groups
::prose-only the comparison is stated in words against the two flows from a few steps back and the sign test result just computed, no new numbers needed

The split test puts different users into two separate groups. Interleaving puts both rankers in front of the same user at once.

A split test's two group averages carry extra noise that has nothing to do with which ranker a user saw. Some users click on almost everything they are shown, and some barely click, no matter which version of the page they land on. That noise sits inside each group's average, and the only way to see past it is to average over enough users for it to wash out, which takes a lot of users.

Interleaving sidesteps that noise. On a single merged-list impression, a user who clicks a lot, or barely clicks, produces a win, a loss, or a tie for that impression. The comparison plays out inside one user's behavior, not between that user's behavior and a different user's. There is no between-user noise to average away, because the comparison involves no second user.

That is why 400 decisive impressions were enough to reach p = 0.0000743. The signal, B winning more clicks than A, did not have to fight through the extra variation that a split test's two groups carry.

=== step === widget
## The same real difference, measured the slow way

Suppose the same improvement that Caldera found with interleaving had been measured the traditional way, by splitting users into two groups and comparing each group's click-through rate on the first result.

Say that improvement is a lift from a 30% click-through rate on A's top result to 32% on B's. That is a real, two-percentage-point gain, the kind of gap Caldera's interleaving test detected.

To catch a lift that size reliably, you decide upfront how confident you want to be. The usual choice is 80% power, which means catching a real effect like this 80% of the time it exists. The usual 0.05 significance level accepts a false alarm at most 5% of the time. R's `power.prop.test()` works out how many visitors per group that requires.

```r
# How many queries per arm would a traditional split test need for a 30% to 32% lift?
split_test_n <- power.prop.test(p1 = 0.30, p2 = 0.32, power = 0.80, sig.level = 0.05)
split_test_n
#>
#>      Two-sample comparison of proportions power calculation 
#>
#>               n = 8393.198
#>              p1 = 0.3
#>              p2 = 0.32
#>       sig.level = 0.05
#>           power = 0.8
#>     alternative = two.sided
#>
#> NOTE: n is number in *each* group
```

That is about 8,393 queries in EACH arm, roughly 16,786 in total, against interleaving's 500. Say Caldera sees about 2,000 of these wireless-earbuds-style searches a day. Interleaving's 500 queries finish in about a quarter of a day, 6 hours. The split test's roughly 16,786 queries need about 8.4 days of that same traffic.

Here is what that gap looks like side by side.

::widget chart-plotter {"data":[{"x":"Interleaving","y":500},{"x":"Split test","y":16786}],"geoms":["bar"],"x":"test design","y":"queries needed"}

The improvement is identical in both cases. Only the way you measured it changed, and that alone is the difference between a few hours and over a week of traffic.

=== step === quiz
## Closing quiz: reading an interleaving result right

A teammate on Caldera's team sees that interleaving needed only 500 queries where the split test needed about 16,786, and concludes that interleaving must have found a bigger improvement. Which reading is right?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Interleaving must have measured a bigger improvement than the split test would have, since it needed so much less data to reach a clear answer. ::no Not quite. The improvement was the same in both cases, a 30% to 32% lift, so interleaving did not measure something bigger. Interleaving also does not skip the statistical test: a real sign test ran on Caldera's tally, the exact binom.test() on 240 of 400 decisive impressions. Only the way the comparison was made changed.
- Interleaving skips running a real statistical test, so it simply needs less data to finish. ::no Not quite. The improvement was the same in both cases, a 30% to 32% lift, so interleaving did not measure something bigger. Interleaving also does not skip the statistical test: a real sign test ran on Caldera's tally, the exact binom.test() on 240 of 400 decisive impressions. Only the way the comparison was made changed.
- Interleaving compares both rankers inside the same user's one impression, which removes the between-user noise an ordinary split test has to average away, so the same real difference clears significance on far fewer impressions. ::ok Right. The 500 queries do not measure a bigger effect, and they do not skip a test. They need less data because each impression compares the rankers directly within one user, instead of averaging across two separate groups.

=== step === tryit
## Your turn: run the sign test on a new tally

A second interleaving test, run the same way as Caldera's, comes back with this tally: 320 total impressions, 20 of them tied.

`total_n`, `tied_n` and `b_wins` below hold that second test's numbers. Work out how many impressions were decisive, then B's win proportion among them, then run the same sign test you ran on Caldera's tally.

```r
# A second interleaving test's raw tally: 320 impressions, 20 tied
total_n <- 320
tied_n <- 20
b_wins <- 180

# Compute decisive_n <- total_n - tied_n, then win_proportion <- b_wins / decisive_n,
# then run binom.test(b_wins, decisive_n, p = 0.5).
# Three lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*decisive_n\\s*<-\\s*total_n\\s*-\\s*tied_n)(?=[\\s\\S]*binom[.]test[(]\\s*b_wins\\s*,\\s*decisive_n)", "gate": true, "difficulty": "intermediate", "ok": "Right: 300 decisive impressions, and B won 180 of them, a win proportion of 0.60, the same rate as in the Caldera test. The z-score is 3.46 and binom.test(180, 300, p = 0.5) gives p = 0.0006342. That margin is smaller than in the 400-impression Caldera test, because fewer decisive impressions leave the same win rate less room to rule out chance.", "no": "Compute decisive_n <- total_n - tied_n, then win_proportion <- b_wins / decisive_n, then run binom.test(b_wins, decisive_n, p = 0.5)."}
::solution
```r
# Find the decisive impressions, the win proportion, and run the sign test
decisive_n <- total_n - tied_n
decisive_n
#> [1] 300

win_proportion <- b_wins / decisive_n
win_proportion
#> [1] 0.6

binom.test(b_wins, decisive_n, p = 0.5)
#>
#> 	Exact binomial test
#>
#> data:  b_wins and decisive_n
#> number of successes = 180, number of trials = 300, p-value = 0.0006342
#> alternative hypothesis: true probability of success is not equal to 0.5
#> 95 percent confidence interval:
#>  0.5421336 0.6558710
#> sample estimates:
#> probability of success 
#>                    0.6 
```

180 of 300 decisive impressions is a win proportion of 0.60, the same rate Caldera's test found. The z-score is 3.46, and `binom.test(180, 300, p = 0.5)` gives p = 0.0006342. That p-value is comfortably under 0.05, so this test also finds a real preference. The margin is smaller than in Caldera's test, because 300 decisive impressions give the same 60% win rate less room to rule out chance than 400 did.

=== step === concept
## References

- Radlinski, F., Kurup, M., and Joachims, T. (2008). [How Does Clickthrough Data Reflect Retrieval Quality?](https://doi.org/10.1145/1458082.1458092) Proceedings of the 17th ACM Conference on Information and Knowledge Management (CIKM), 43-52. Introduces team-draft interleaving and its click-crediting rule.
- Chapelle, O., Joachims, T., Radlinski, F., and Yue, Y. (2012). [Large-Scale Validation and Analysis of Interleaved Search Evaluation](https://doi.org/10.1145/2094072.2094078). ACM Transactions on Information Systems, 30(1), Article 6. Shows interleaving reaches a significant result on far fewer impressions than a click-through-rate split test for the same ranking change.
- Radlinski, F., and Craswell, N. (2013). [Optimized Interleaving for Online Retrieval Evaluation](https://doi.org/10.1145/2433396.2433429). Proceedings of the 6th ACM International Conference on Web Search and Data Mining (WSDM), 245-254. Extends team-draft interleaving and analyzes its sensitivity against alternative interleaving schemes.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers interleaving as a within-user alternative to a split test for ranking changes, alongside the standard sample-size calculation for a split test.

=== step === complete
## What interleaving buys you, and when to reach for it

Team-draft interleaving merges two rankers' results into one list that a single user sees. The ranker that has placed fewer items adds its next one, and a coin flip breaks ties. A click on the merged list is credited to the ranker whose turn produced that slot, and summing the credited clicks across many impressions sorts the impressions into wins, losses and ties.

A sign test on the decisive tally turns that scoreboard into a real decision. Caldera's 400 decisive impressions gave p = 0.0000743, far past the usual 0.05 bar.

Comparing both rankers inside one user's impression makes that possible on so little data. It removes the between-user noise a split test has to average away, which is why interleaving reached its answer on 500 queries where a split test needed about 16,786 for a comparable lift.

Next time you want to compare two versions of anything that produces a ranked list, such as a search, a feed or a set of recommendations, interleaving is usually the faster way to get a trustworthy answer.
