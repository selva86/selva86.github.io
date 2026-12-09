---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "10"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Institutional-Memory-and-Meta-Analysis.html"
course_next: "Decision-Making-Quiz.html"
curriculum_id: "3.100.10"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 10: Research Ethics in Product Experimentation"
catalog_blurb: "The three tests that decide whether a product experiment should run at all."
description: "Northline drafted a push alert that passes every technical check but one. Learn the three tests, consent, risk, reversibility, that decide if it should run."
keywords: "informed consent, risk assessment, reversibility, deceptive experiment design, false positive rate, model precision, ethical review, institutional review board, Belmont Report, A/B testing ethics, product experimentation, decision rule"
mathjax: false
webr: true
---

=== step === cover
## Research Ethics in Product Experimentation

Today let's understand the three tests that decide whether a product experiment should run at all, before anyone even looks at its numbers.

Northline is a budgeting and bill-pay app that links to a user's bank account and flags anyone likely to overdraft. Its growth team has drafted a test: send a push notification to every flagged user, stating that an overdraft is coming and that upgrading to Northline Plus avoids the $35 fee.

Here is the brief exactly as it was drafted.

::widget doc-structure {"blocks":[{"type":"yaml","text":"population: 500,000 eligible users\ntreatment: push notification sent to every user the overdraft model flags\nmetric: premium upgrades within 24 hours of the notification"},{"type":"prose","text":"## Notification text\n\nYou are about to overdraft. Upgrade now to Northline Plus to avoid a $35 fee."}]}

On every technical count, this brief is ready to ship. It names a population, a treatment and a metric, the three things any product test needs, and all three are filled in.

But read it again. Nowhere does it ask whether this particular test should run at all, and that is the question this lesson answers.

=== step === concept
## Why an ordinary product test needs no special review
::prose-only the distinction is conceptual, between ordinary variation and the narrower set of tests this lesson covers; no diagram adds to that line

Northline runs dozens of small product tests every month: a different button colour, a reordered settings menu, a new ranking for the transaction list. None of those tests ask the user for permission first, and none of them should have to.

A product is allowed to change, and a user who opens an app already expects it might look slightly different tomorrow. Product teams call this kind of change ordinary variation: a change that sits inside what a user already expects a live product to make. A button-colour test is ordinary variation. So is almost every test a product team runs.

Northline's overdraft notification is a different kind of test. It steps outside ordinary variation, and the three tests ahead catch exactly that kind of test before it ships.

=== step === concept
## The first test: consent, and what it really asks
::prose-only the test is a question applied to one sentence of copy; no diagram adds to that

The first test is consent. But consent here does not mean a signature or a checkbox. It means asking one direct question: would a reasonable user feel misled, learning exactly how this message was produced?

Apply that question to Northline's notification. It states "you're about to overdraft" as a plain fact. But that is not a fact. It is a prediction from a model, delivered with no hedge at all.

A user who learned that the app does not actually know they are about to overdraft, but is guessing, would reasonably feel misled by the certainty in that wording. Exactly how good that guess is comes next.

=== step === concept
## How many people a flawed signal actually misleads

Model precision measures exactly how good a flagged guess is. It is the share of everyone the model flags who go on to do the thing it flagged them for, here, to actually overdraft. Northline's overdraft model runs at 61% precision at the flag rate it uses.

Run the numbers for Northline's 500,000 eligible users.

```r
# Compute how many of Northline's flagged users are false alarms
eligible <- 500000
flag_rate <- 0.08
precision <- 0.61

flagged <- eligible * flag_rate
false_positive <- flagged * (1 - precision)

flagged
#> [1] 40000
false_positive
#> [1] 15600
```

8% of 500,000 users get flagged, 40,000 people. At 61% precision, 39% of those flagged users are false alarms, which comes to 15,600 people told with total certainty that they are about to overdraft when they are not.

That is not a rounding error. That is 15,600 real people, told something false by a message with no hedge in it at all.

=== step === concept
## The second test: naming the realistic worst case
::prose-only the test compares two concrete worst cases already described in prose; no diagram adds to that

The second test is risk. It does not ask whether a user might feel annoyed. It asks what the realistic worst case actually is, and who it falls on.

Northline already ran a different test worth comparing this one against: a plain, factual email reminding a user that a bill is due soon. That email states no prediction and makes no claim beyond a date already on the user's account. Its worst case, if it lands at a bad time, is one ignored email.

Now apply the same question to the overdraft notification. Its worst case is one of the 15,600 falsely flagged users panicking: moving money out of savings, or taking a costly cash advance, to dodge a $35 fee that was never actually coming.

Those two worst cases are not in the same universe. One costs a user nothing. The other can cost a user real money, for a problem that did not exist.

=== step === concept
## The third test: what stopping the test cannot undo
::prose-only the test is a single question applied to two already-described worst cases; no diagram adds to that

The third test is reversibility. It asks one question: if you stopped this test right now, would everything go back to the way it was?

Stop a button-colour test, and the answer is yes. Both groups land back on one ordinary page, and nothing is left over from having run it.

Stop Northline's overdraft notification test, though, and the answer is no. A user who already took a cash advance to dodge a fee that was never coming keeps that fee. Ending the test does not hand the money back.

So reversibility is not about whether a test can be switched off. Every test can be switched off. It is about whether switching it off undoes the harm the test already caused.

=== step === concept
## Turning the three tests into one decision rule

Three separate tests are a lot to hold in your head for every proposed test a team reviews. So turn them into one function, with one plain verdict at the end.

The logic follows the order the three tests actually matter in. A risk that is both serious and cannot be undone blocks a test outright, regardless of consent. Short of that, a test that is deceptive still needs a closer look before it ships. Anything left over, honest, low risk, or easily undone, ships as an ordinary test.

Here is that logic as one function, applied to both of Northline's tests.

```r
# Turn the three tests into one ship / needs ethics review / do not run decision
review_test <- function(deceptive, serious_risk, reversible) {
  if (!reversible && serious_risk) {
    return("do not run")
  } else if (deceptive) {
    return("needs ethics review")
  } else {
    return("ship")
  }
}

# Northline's overdraft notification: deceptive, a serious risk, not reversible
review_test(deceptive = TRUE, serious_risk = TRUE, reversible = FALSE)
#> [1] "do not run"

# Northline's bill-due reminder email: honest, low risk, fully reversible
review_test(deceptive = FALSE, serious_risk = FALSE, reversible = TRUE)
#> [1] "ship"
```

Feed the overdraft notification's three answers in, deceptive, a serious risk, not reversible, and `review_test()` returns do not run. Feed in the bill-reminder email's three answers, honest, low risk, fully reversible, and it returns ship. Same function, same three questions, two very different Northline tests.

=== step === widget
## Reviewing five of Northline's tests against the three tests

One test at a time is useful, but a data team reviews many proposed tests a month. See what happens when `review_test()` runs across five of Northline's tests at once.

Here is Northline's test log: the bill-reminder email, the overdraft notification, an ordinary button-colour test, a delayed card-declined alert that only tells a user their card was declined several minutes after checkout, and a test of two different onboarding flows.

::widget styled-table {"cols":["test","deceptive","serious risk","reversible","verdict"],"rows":[["Bill-due reminder email","no","no","yes","ship"],["Overdraft risk notification","yes","yes","no","do not run"],["Button colour test","no","no","yes","ship"],["Delayed card declined alert","yes","yes","no","do not run"],["Onboarding flow test (two variants)","no","no","yes","ship"]],"title":"Five Northline tests against the three tests","note":"Ship means all three tests clear. Do not run means a risk serious enough, and permanent enough, to outweigh any result the test could show."}

Toggle to the formatted view and three of the five tests ship without a second look: the bill reminder, the button-colour test and the onboarding flow test are all honest, low risk and fully reversible. Two do not: the overdraft notification and the delayed decline alert both withhold the truth from a user who could be left without funds, and neither harm can be undone once it happens.

=== step === quiz
## Quick check: reading the review table

Why does the delayed card-declined alert get the same do not run verdict as the overdraft notification?

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- It protects a business metric, like the volume of support tickets a quick decline alert would create. ::no
- It is technically hard to build a real-time decline alert, so a delay is the practical choice. ::no
- Both withhold true information from a user who could be left without funds, and neither harm can be undone once it happens. ::ok Right. A delayed decline alert tells the user their card is fine for several minutes when it is not, the same kind of false certainty as the overdraft notification. If that user is stranded without funds in that window, stopping the test afterward does not undo it.
- It is basically a UI test, the same as the delay itself. ::no Both of these tests withhold true information from a user who could be stranded without funds, and once that happens, ending the test does not undo it. That is what makes them do not run, not a technical difficulty, a business metric, or an ordinary UI delay.

=== step === widget
## Assembling the review memo for Northline's notification test

A one-word verdict is not enough to stop a test on its own. Northline's review team needs one page that states the three answers and the reason together.

Here is that page. Toggle between its source and its rendered view.

::widget doc-structure {"blocks":[{"type":"yaml","text":"test: overdraft risk notification\ndeceptive: yes\nserious_risk: yes\nreversible: no"},{"type":"code","text":"review_test(deceptive = TRUE, serious_risk = TRUE, reversible = FALSE)\n#> [1] \"do not run\""},{"type":"prose","text":"## Decision\n\nDo not run. A serious risk that a panicked user cannot undo outweighs any result this test could show."}]}

The memo states the same three answers already worked out across this lesson: deceptive, a serious risk, and not reversible. Feeding those into `review_test()` returns do not run, and the memo's closing line names exactly why: a risk this serious, once it happens, cannot be taken back.

=== step === quiz
## Quick check: a new population, the same three tests

Northline is also testing a different idea: a default that automatically moves money into an emergency fund for any user its model flags as an overspender. 120,000 users are eligible, the model flags 15% of them (18,000), at 70% precision. The move happens automatically, and once it happens there is no built-in way to put that money back where it was.

Work out how many of the 18,000 flagged users are false positives, then pick the verdict the three tests give this test.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Ship. A default that nudges users toward saving is a reasonable product idea. ::no
- Do not run. 18,000 flagged at 70% precision leaves 5,400 false positives, users whose money moved on a guess, with no way back once it happens. ::ok Right. A serious risk that cannot be undone blocks a test outright, regardless of how good the idea sounds or how good its expected lift looks.
- Needs ethics review. The real issue is a user finding out their money moved without clearly being told why. ::no Needs ethics review undersells this one. That verdict fits a test that is deceptive but otherwise survivable, the overdraft notification's case. Here the risk is not just about disclosure: money has already moved for 5,400 users with no way back, which is the stronger, do not run case.

=== step === tryit
## Your turn: run the three tests on a new proposed test

One more proposed test, and this time you run the three tests yourself. Northline wants to show new sign-ups an inflated app-store rating, a few tenths of a star above its real average, to see whether it lifts day-1 retention.

Work out the three answers first. The rating itself is false, so this test is deceptive. The harm it could cause is reputational, a user feeling tricked, rather than financial, so it carries no serious risk by this lesson's second test. And nothing about a rating shown once is permanent, so it is reversible.

`review_test()` is already defined below. Call it with those three answers and press Check.

```r
# review_test() is already defined below.
review_test <- function(deceptive, serious_risk, reversible) {
  if (!reversible && serious_risk) {
    return("do not run")
  } else if (deceptive) {
    return("needs ethics review")
  } else {
    return("ship")
  }
}

# Call review_test() on Northline's proposed rating test.
# The rating itself is false. The harm it could cause is reputational,
# not financial. And nothing about it is permanent.

```

::check {"regex": "(?=[\\s\\S]*review_test[(])(?=[\\s\\S]*deceptive[\\s]*=[\\s]*TRUE)(?=[\\s\\S]*serious_risk[\\s]*=[\\s]*FALSE)(?=[\\s\\S]*reversible[\\s]*=[\\s]*TRUE)", "gate": true, "difficulty": "intermediate", "ok": "Right. deceptive is TRUE, since the rating itself is false. serious_risk is FALSE, since the harm here is reputational, not financial. reversible is TRUE, since nothing about a rating shown once is permanent. Feed those into review_test() and it returns needs ethics review, a deceptive test with no serious or lasting harm, not a clean ship and not a do not run.", "no": "Call review_test() with deceptive = TRUE (the rating is false), serious_risk = FALSE (the harm is reputational, not financial) and reversible = TRUE (nothing about it is permanent)."}
::solution
```r
# Call review_test() on Northline's proposed rating test
review_test <- function(deceptive, serious_risk, reversible) {
  if (!reversible && serious_risk) {
    return("do not run")
  } else if (deceptive) {
    return("needs ethics review")
  } else {
    return("ship")
  }
}

review_test(deceptive = TRUE, serious_risk = FALSE, reversible = TRUE)
#> [1] "needs ethics review"
```

`review_test()` returns needs ethics review. Deceptive, but with no serious or lasting harm attached, is exactly the middle case the first test alone cannot resolve by itself.

=== step === concept
## References

- Belmont Report (1979). [Ethical Principles and Guidelines for the Protection of Human Subjects of Research](https://www.hhs.gov/ohrp/regulations-and-policy/belmont-report/read-the-belmont-report/index.html). U.S. National Commission. The consent, risk and justice framework this lesson's three tests are built on.
- Kramer, A.D.I., Guillory, J.E., Hancock, J.T. (2014). [Experimental evidence of massive-scale emotional contagion through social networks](https://doi.org/10.1073/pnas.1320040111). PNAS, 111(24). A real industry experiment run on users with no individual notice, exactly the case the consent test is built to catch.
- Kohavi, R., Tang, D., Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Lays out when an online experiment needs an ethics review on top of the ordinary trustworthiness checks.
- Meyer, M.N. (2015). [Two Cheers for Corporate Experimentation: The A/B Illusion and the Virtues of Data-Driven Innovation](https://scholar.law.colorado.edu/ctlj/vol13/iss2/6). Colorado Technology Law Journal, 13(2). On why most everyday product experiments need none of the consent machinery of clinical research, and where that difference ends.

=== step === complete
## What the three tests protect

Three tests decided everything in this lesson, and all three are worth holding onto past Northline's examples.

Consent asks whether a user would feel misled learning exactly how a message was produced. Risk names the realistic worst case and who it falls on, not just whether someone is mildly annoyed. Reversibility asks what survives once the test is switched off.

A test that is both seriously risky and irreversible gets blocked outright, regardless of how good its expected lift looks. A test that is only deceptive still needs a closer look before it ships. Most ordinary product tests, a button colour, a reordered menu, a different onboarding flow, clear all three in an instant.

That is exactly why these three tests do not slow a product team down in practice. They exist for the rare test that would otherwise ship on its numbers alone, the way Northline's overdraft notification nearly did.
