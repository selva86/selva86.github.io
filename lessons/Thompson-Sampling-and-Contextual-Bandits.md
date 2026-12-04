---
title: "Heterogeneous Treatment Effects Lesson 6: Thompson Sampling and Contextual Bandits"
catalog_blurb: "Build a Thompson sampler from scratch, then see why context lowers its regret further."
description: "Quickpost tests three push lines with Thompson sampling built from scratch in base R, then adds context so iOS and Android each get their own best line."
keywords: "thompson sampling, contextual bandits, beta-bernoulli update, beta distribution, multi-armed bandits, epsilon-greedy, regret minimization, bayesian updating in r, context-aware policy, adaptive experimentation"
post_type: "LESSON"
curriculum_id: "3.70.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "6"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Heterogeneity-Quiz.html"
course_prev: "Multi-Armed-Bandits.html"
---

=== step === cover
## Thompson Sampling and Contextual Bandits

Today let's understand Thompson sampling, and how adding context to it makes it work even better, using one simple example.

Say you run Quickpost, a news app. Every time a story breaks, you send a push notification, and right now you are testing three different subject lines for it: Plain, which just states the headline; Question, which turns the headline into a question; and Urgent, which adds a word like "Breaking" in front of it.

Every reader either opens that notification or doesn't. In truth, Plain gets opened 30% of the time, Question 50% of the time, and Urgent 55% of the time. But you don't get to see those numbers up front. All you ever see, send after send, is whether that one send got opened, and you have to pick the next line before you know anything more.

Over the next 400 sends, you want as many opens as you can get. Thompson sampling is a rule for making that choice, one send at a time, using every open and non-open the moment it arrives instead of waiting until the end to decide.

The widget below runs exactly this test: 400 sends, three lines, under two different rules for choosing which line to show next. Toggle between them and watch each rule's own cumulative regret, the opens it gives up by not showing the best line every time, build up over the run.

::widget bandit-explore {}

Toggle it yourself, and watch how differently the two curves behave over the same 400 sends.

=== step === concept
## The bandit problem: arms, rounds, reward and regret

Quickpost's situation has a name. In the language of bandit problems, each of the three subject lines, Plain, Question and Urgent, is called an arm. The term comes from a slot machine with several arms to pull, where each arm pays out at its own hidden rate and you only learn that rate by actually pulling it.

Each one of the 400 sends is a round. On every round you pick one arm, that is, you choose one line and send it. If the notification gets opened, that round's reward is 1. If it doesn't, the reward is 0.

Now here's the idea that makes this different from an ordinary A/B test: regret. Suppose round 1 shows Plain, and Plain's true open rate is 30%. The best of the three arms by true rate is Urgent, at 55%. By showing Plain instead of Urgent, that one round gave up 0.55 - 0.30 = 0.25 of an open, on average, and that 0.25 is round 1's regret.

A round's regret is always the best arm's true rate minus whichever arm's true rate was actually shown that round. Add that gap up over all 400 rounds, and you get the test's total regret: every open the test gave up, across its whole run, by not showing the best line every single time.

=== step === widget
## A belief over a probability: the Bayesian update and the Beta distribution

Before you can pick the better arm, you need a way to turn send-by-send evidence into a belief about each line's true open rate. That belief is called a posterior, and building one is called a Bayesian update.

A Bayesian update works the same way no matter what you are measuring. You start with a prior, a belief before you've seen any of this round's data. You add the data itself, called the likelihood. The two combine into a posterior, a new belief that sits between the prior and the data, and narrows as more data comes in.

The widget below shows that update for a continuous number, like an average order value in dollars. Drag the sliders and watch the posterior curve sit between the prior and the data, tightening as the data points grow.

::widget bayes-update {}

An open rate isn't a continuous number though. It's a probability, somewhere between 0 and 1. So instead of the Normal distribution the widget above uses, the belief over an open rate uses the Beta distribution, written Beta(a, b), where a and b are just counts that together describe how much belief sits near each possible rate from 0 to 1.

Before any sends at all, there's no reason to favour one rate over another, so every line starts at Beta(1, 1), which spreads belief evenly across every rate from 0 to 1. From there, the update rule is simple: every open adds 1 to a, and every non-open adds 1 to b.

Say Question gets sent 10 times and opened 6 of those times. Starting from Beta(1, 1), its posterior becomes Beta(1 + 6, 1 + 4), that is Beta(7, 5). Let's compute that update, and its posterior mean.

```r
# Beta-Bernoulli update: Question pulled 10 times with 6 opens, starting from Beta(1,1)
pulls <- 10
opens <- 6
a <- 1 + opens              # add an open to the first parameter
b <- 1 + (pulls - opens)    # add a non-open to the second parameter
c(a = a, b = b)
#> a b
#> 7 5
posterior_mean <- round(a / (a + b), 3)
posterior_mean
#> [1] 0.583
```

A Beta(a, b) distribution's own mean works out to a / (a + b). Here that's 7 / 12, about 0.583, close to Question's true rate of 50% and already a long way from the flat Beta(1, 1) you started at. Every arm in Thompson sampling carries one of these Beta posteriors, one per line, each updated by nothing but that line's own opens and non-opens.

=== step === concept
## Thompson sampling: draw, compare, update

Here's the rule itself, round by round. On every round, draw one random value from each line's current Beta posterior, not just its mean, but an actual random draw from the whole distribution. Show whichever line's draw comes out highest. See whether that send gets opened, and fold that result straight into that line's own a and b.

That one word, draw, is what makes this different from always showing whichever line looks best on average. A line you've barely tried has a wide, flat posterior, so once in a while its random draw lands unusually high purely by chance, and that's exactly when Thompson sampling gives it a turn. A line you've tried a lot, whose posterior has narrowed tightly around a middling rate, almost never draws high enough to beat a genuinely better line. So the rule explores the arms worth exploring, and stops wasting rounds on the ones its own posterior already shows are weak.

Let's build it for all three of Quickpost's lines, over the full 400 sends.

```r
# Thompson sampling for Quickpost's three lines, over all 400 sends
true_rates <- c(Plain = 0.30, Question = 0.50, Urgent = 0.55)
set.seed(7)
n_rounds <- 400
succ <- c(Plain = 0, Question = 0, Urgent = 0)   # opens so far, per line
n    <- c(Plain = 0, Question = 0, Urgent = 0)   # sends so far, per line

for (round in 1:n_rounds) {
  draws <- rbeta(3, succ + 1, n - succ + 1)      # one draw from each line's Beta posterior
  pick <- which.max(draws)                        # show the line with the highest draw
  opened <- rbinom(1, 1, true_rates[pick])        # simulate whether this send got opened
  succ[pick] <- succ[pick] + opened
  n[pick] <- n[pick] + 1
}

data.frame(sends = n, opens = succ, posterior_mean = round(succ / n, 3))
#>          sends opens posterior_mean
#> Plain       18     5          0.278
#> Question    79    37          0.468
#> Urgent     303   178          0.587
```

`rbeta(3, succ + 1, n - succ + 1)` draws one value from each of the three lines' current Beta posteriors in a single call, using `succ + 1` as every a and `n - succ + 1` as every b, exactly the update rule from the last step. `rbinom(1, 1, true_rates[pick])` is the simulated reader: it opens the notification with probability equal to that line's real, hidden rate.

Look at where the 400 sends ended up. Urgent, the true best line at 55%, got shown 303 times, more than three in every four sends, and its posterior mean of 0.587 sits close to its real rate. Plain, the true worst line, only got 18 sends all run, since its posterior fell behind early and stayed there. Question sits in between: close enough to Urgent's own rate, 50% against 55%, that it still earned a real share of the draws, 79 sends, before Thompson sampling mostly settled on Urgent.

That's Thompson sampling, the whole rule, draw, compare, update, repeated 400 times over in one loop of base R.

=== step === widget
## Reading Thompson sampling's regret against epsilon-greedy

The widget's other option is epsilon-greedy, a much simpler rule. On 90% of rounds it shows whichever line has the best observed open rate so far. On the other 10% of rounds, no matter how clear the pattern already looks, it shows one of the three lines picked completely at random.

::widget bandit-explore {}

Toggle between the two strategies, and read off each one's own total regret after all 400 rounds. On this run, epsilon-greedy ends at a total regret of 4.2, and Thompson sampling ends higher, at 8.4.

Look at how the 400 sends split, though. Epsilon-greedy's run put 371 of its 400 sends on Urgent, the true best line, with only 14 on Plain and 15 on Question. Thompson sampling's run put 315 sends on Urgent, but gave Question, whose true rate of 50% sits close to Urgent's 55%, a real 64 sends before settling down. Epsilon-greedy's early rounds happened to favor Urgent, and its mostly-exploit 90% then rode that lead hard. Thompson sampling, drawing from a genuinely wide posterior on two close arms, kept sampling Question a while longer, exactly as designed, and that extra sampling is what cost it regret on this one run.

That's the catch with watching a single run. One run of 400 rounds is one draw from how either rule could have gone; run it again with different random sends and the two totals could easily swap. What never changes between runs is the shape of each rule's exploration. Epsilon-greedy's 10% random share is fixed, by design, for as long as the test runs. Thompson sampling's own exploration instead shrinks on its own, as each line's posterior narrows, which is the real, structural reason it tends to come out ahead once you average over many runs rather than trust any single one of them.

=== step === quiz
## Quick check: why epsilon-greedy keeps paying

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- It still spends a fixed 10% of every round on a uniformly random line, no matter how clearly Urgent and Question have already separated by then. ::ok That's it. The 10% is fixed by design, so epsilon-greedy pays it on round 400 exactly as it did on round 10, long after the best line is obvious.
- It stops updating its estimate for each line once one of them looks good, so it stops seeing the newest opens. ::no
- It only gets to run for fewer of the 400 rounds than Thompson sampling does. ::no
- Its first guess for each line's open rate starts out worse than Thompson sampling's first guess. ::no Epsilon-greedy keeps updating every line's observed rate for the whole run, and it runs the same 400 rounds Thompson sampling does. What never changes is the fixed 10% of rounds it hands to a uniformly random line, by design, for as long as the test runs.

=== step === concept
## Introducing context: iOS and Android don't share a best arm

So far, every one of Quickpost's 400 sends has been treated as the same kind of round. But they aren't. 200 of those sends went to readers on iOS, and the other 200 went to readers on Android, and each operating system's readers open these three lines at different rates.

Here are the true rates split by platform, alongside the pooled rate used so far, which is just the average of the two:

| Line | iOS | Android | Pooled |
|---|---|---|---|
| Plain | 20% | 40% | 30% |
| Question | 62% | 38% | 50% |
| Urgent | 45% | 65% | 55% |

Look at iOS's own column. Its best line isn't Urgent, the line every round so far has leaned on. It's Question, at 62%, a full 17 points ahead of Urgent's 45% on iOS alone. Android's best line really is Urgent, at 65%, so the pooled rate's answer happens to agree with Android but not with iOS.

A piece of information you know before choosing which line to show, that changes which line is actually best, is called context. Here, context is simply which operating system a send is going to. A policy that ignores it, and treats all 400 sends as one pooled test, is a context-blind policy. One that uses it is context-aware.

=== step === concept
## Contextual Thompson sampling, and its regret against a context-blind policy

A context-blind policy runs exactly the loop from a few steps back: one shared Beta posterior per line, fed every send's outcome no matter which platform it came from. A context-aware policy instead keeps two separate sets of three posteriors, one set updated only by iOS sends, the other updated only by Android sends, and each set draws and updates completely on its own.

Let's run both versions on the same 400 sends, iOS and Android alternating one after another, and compare their regret. This time, a round's regret is measured against that round's own context: for an iOS round, regret is iOS's best rate minus the shown line's iOS rate, and likewise for Android.

```r
# Same 400 sends, now split into 200 iOS and 200 Android sends, interleaved one after another
ios_rates     <- c(Plain = 0.20, Question = 0.62, Urgent = 0.45)
android_rates <- c(Plain = 0.40, Question = 0.38, Urgent = 0.65)
n_rounds <- 400

context_of <- function(round) if (round %% 2 == 1) "iOS" else "Android"
rate_for   <- function(context) if (context == "iOS") ios_rates else android_rates
best_for   <- function(context) unname(max(rate_for(context)))

# Context-blind: one shared posterior per line, blind to which platform sent it
succ_blind <- c(Plain = 0, Question = 0, Urgent = 0)
n_blind    <- c(Plain = 0, Question = 0, Urgent = 0)
regret_blind <- 0

set.seed(11)
for (round in 1:n_rounds) {
  context <- context_of(round)
  rates <- rate_for(context)
  pick <- which.max(rbeta(3, succ_blind + 1, n_blind - succ_blind + 1))
  opened <- rbinom(1, 1, rates[pick])
  succ_blind[pick] <- succ_blind[pick] + opened
  n_blind[pick] <- n_blind[pick] + 1
  regret_blind <- regret_blind + (best_for(context) - unname(rates[pick]))
}

# Context-aware: a separate posterior per line for iOS sends and for Android sends
succ_ios <- c(Plain = 0, Question = 0, Urgent = 0); n_ios <- c(Plain = 0, Question = 0, Urgent = 0)
succ_android <- c(Plain = 0, Question = 0, Urgent = 0); n_android <- c(Plain = 0, Question = 0, Urgent = 0)
regret_aware <- 0

set.seed(11)
for (round in 1:n_rounds) {
  context <- context_of(round)
  rates <- rate_for(context)
  if (context == "iOS") { s <- succ_ios; m <- n_ios } else { s <- succ_android; m <- n_android }
  pick <- which.max(rbeta(3, s + 1, m - s + 1))
  opened <- rbinom(1, 1, rates[pick])
  s[pick] <- s[pick] + opened; m[pick] <- m[pick] + 1
  if (context == "iOS") { succ_ios <- s; n_ios <- m } else { succ_android <- s; n_android <- m }
  regret_aware <- regret_aware + (best_for(context) - unname(rates[pick]))
}

round(c(context_blind = regret_blind, context_aware = regret_aware), 1)
#> context_blind context_aware
#>          45.7          20.2

data.frame(ios_sends = n_ios, ios_opens = succ_ios,
           android_sends = n_android, android_opens = succ_android)
#>          ios_sends ios_opens android_sends android_opens
#> Plain           21         7            21             8
#> Question       159        93            10             2
#> Urgent          20         8           169           106
```

Context-blind ends the 400 sends with 45.7 total regret. Context-aware ends with 20.2, less than half as much. The table shows why. On iOS sends, context-aware's own posterior settled on Question, the real iOS best, 159 times out of 200, and barely touched Urgent, only 20 times. The context-blind policy has no iOS-only posterior to settle on. It can only learn one pooled belief for all 400 sends, the same kind of belief that settled on Urgent 303 times out of 400 a few steps back, and that belief keeps favoring Urgent even on iOS rounds, paying iOS's 62% minus 45%, a 17-point gap, against Question every time it does.

=== step === quiz
## Quick check: closing quiz

Two steps back, iOS's own context-aware posterior for Question ended at 93 opens out of 159 sends.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Its posterior mean is (93 + 1) / (159 + 2) = 94 / 161, about 0.584, and keeping it separate from Android's own posterior is what lets iOS's choice be judged against iOS's real best line, Question, instead of being pulled toward Urgent, which only looks best once Android's data gets mixed in. ::ok Exactly right. The two +1's in the formula are the Beta(1, 1) prior from a few steps back, still doing its job on every update. And keeping iOS's posterior separate from Android's is exactly what stops Urgent, Android's own best line, from dragging down iOS's own choice.
- Its posterior mean is 93 / 159, about 0.585, and keeping it separate from Android's own posterior doesn't matter, since both platforms show the same three lines anyway. ::no
- Its posterior mean is (93 + 1) / (159 + 2), about 0.584, but a context-blind policy would still score it fairly anyway, since 0.584 is still close to iOS's real 62% rate. ::no
- Its posterior mean is (93 + 1) / (159 + 1), about 0.588, and context only matters when the two platforms get different numbers of sends. ::no Two mistakes show up across these options. A Beta posterior's mean needs both +1's from the prior in its denominator, a + b, which here is (93 + 1) + (159 - 93 + 1) = 161, not 159 or 160. And a context-blind policy really does get iOS wrong, because its one shared posterior keeps leaning toward Urgent, the line Android's data favors, even on iOS's own rounds.

=== step === tryit
## Your turn: one more iOS round

`succ_ios` and `n_ios` still hold iOS's own context-aware counts from two steps back: Plain at 7 opens out of 21 sends, Question at 93 out of 159, Urgent at 8 out of 20. `ios_rates` still holds iOS's three true rates.

Draw one more iOS round: draw from each line's current Beta posterior with `rbeta()`, pick the line with the highest draw using `which.max()`, simulate whether it gets opened with `rbinom()` and `ios_rates`, then add that round into `succ_ios` and `n_ios` for the line you picked. Report the new posterior mean for that line.

```r
# succ_ios, n_ios and ios_rates already exist on this page.
# Draw one more iOS round: rbeta() from each line's posterior, which.max()
# to pick, rbinom() with ios_rates to simulate the open, then update
# succ_ios and n_ios for the line you picked.
set.seed(99)

```
::check {"regex": "(?=[\\s\\S]*rbeta[(])(?=[\\s\\S]*succ_ios[[])(?=[\\s\\S]*n_ios[[])", "gate": true, "difficulty": "intermediate", "ok": "Right: this round's highest draw lands on Question again, and it isn't opened, so its posterior mean barely moves, to 93 / 160, about 0.581.", "no": "Draw with rbeta(3, succ_ios + 1, n_ios - succ_ios + 1), pick the line with which.max(), simulate the open with rbinom(1, 1, ios_rates[pick]), then add it into succ_ios[pick] and n_ios[pick]."}
::solution
```r
# succ_ios and n_ios already hold the counts above; draw one more iOS round
set.seed(99)
draws <- rbeta(3, succ_ios + 1, n_ios - succ_ios + 1)
pick <- which.max(draws)                      # the line this round's highest draw favors
opened <- rbinom(1, 1, ios_rates[pick])        # simulate whether this send got opened
succ_ios[pick] <- succ_ios[pick] + opened
n_ios[pick] <- n_ios[pick] + 1
round(succ_ios[pick] / n_ios[pick], 3)
#> Question
#>    0.581
```

One more round out of 160 barely moves a posterior that's already seen that much data. That's the shrinking exploration from a few steps back: the more a line has been pulled, the less any single new round can move its posterior, and the less often Thompson sampling bothers drawing it against a clearly better line.

=== step === concept
## References

- [Thompson (1933), On the Likelihood That One Unknown Probability Exceeds Another in View of the Evidence of Two Samples](https://doi.org/10.1093/biomet/25.3-4.285) - Biometrika. The original paper behind the draw-compare-update rule this lesson builds from scratch.
- [Chapelle and Li (2011), An Empirical Evaluation of Thompson Sampling](https://proceedings.neurips.cc/paper/2011/hash/e53a0a2978c28872a4505bdb51db06dc-Abstract.html) - NeurIPS 24. Head-to-head regret comparisons against epsilon-greedy and other rules on real ad and news data.
- [Russo, Van Roy, Kazerouni, Osband and Wen (2018), A Tutorial on Thompson Sampling](https://arxiv.org/abs/1707.02038) - Foundations and Trends in Machine Learning. A fuller treatment of the Beta-Bernoulli update worked through by hand in this lesson.
- [Li, Chu, Langford and Schapire (2010), A Contextual-Bandit Approach to Personalized News Article Recommendation](https://arxiv.org/abs/1003.0146) - WWW 2010. The paper that made context, like Quickpost's iOS and Android split, part of the bandit itself.
- [Sutton and Barto, Reinforcement Learning: An Introduction, 2nd edition, chapter 2 (free HTML)](http://incompleteideas.net/book/the-book-2nd.html) - the textbook chapter on bandits as the simplest case of reinforcement learning.

=== step === complete
## What you can do now with Thompson sampling and context

You built a Beta posterior from nothing but a prior and a count of opens and non-opens, and you watched it move: Beta(1, 1) to Beta(7, 5) from ten pulls, then on to whatever Beta ended up behind Plain, Question and Urgent after 400 real sends. You built the Thompson sampling rule itself, draw, compare, update, in one loop of base R, and watched it put more than three in every four sends on the true best line by the end.

You also learned to read a cumulative-regret curve for what it actually is: not a verdict on one single run, but the running cost of everything a policy's posteriors still haven't resolved. Epsilon-greedy's fixed 10% keeps paying that cost long after Thompson sampling's own exploration has shrunk away, which is why Thompson sampling tends to win once you average over many runs.

Then you added context. The same three lines, the same 400 sends, but now split across iOS and Android readers who don't agree on which line is best. A policy that pools everything together kept paying for that disagreement, 45.7 points of regret by the end. One that kept a separate posterior per platform cut that to 20.2, because it could finally tell iOS's best line from Android's.

You can now build a Thompson sampler from nothing but `rbeta()`, `rbinom()` and a running count, and explain, in plain terms, why giving it context lowers regret that a single shared posterior never could.
