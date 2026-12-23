# Dormant discount and lifetime interest: who is reachable, and what to send

Written 2026-12-23. Every number here is a SELECT against `r-stats-prod`,
run that day. Nothing has been sent. Nothing is scheduled.

## 1. What the database actually holds

Two separate tables captured "I am interested but not at this price", and
they were built eighteen months apart for different launches.

### price_alerts, 38 rows, 2026-08-29 to 2026-12-18

This is the live flow: the band on `pricing.html` and `lesson-locked.html`
writes a row, `sweepPriceAlerts` mints a single use 23% Paddle code, sends
it, reminds at T minus 24h, then closes the row.

| segment | n | oldest | newest |
|---|---|---|---|
| closed, code expired unused | 25 | 2026-08-29 | 2026-12-12 |
| offer open right now | 1 | 2026-12-18 | 2026-12-18 |
| never reached an offer | 2 | 2026-10-29 | 2026-12-07 |
| purchased | 8 | 2026-09-09 | 2026-11-24 |
| unsubscribed | 2 | 2026-09-08 | 2026-09-10 |

**8 of the 31 people who were sent a code bought, which is 26%.** That is
the number that should decide how much effort this flow is worth. It is a
good number for a discount list.

Reachable today: 25 + 2 = 27, less **1 who has since become a paying
member by another route**, so **26**. The `purchased_at` column only
records a purchase attributed to this flow, so it cannot be trusted alone
as an exclusion; join `users.pro_until` as well.

### waitlist, 20 rows, 2026-06-15 to 2026-07-19, none ever contacted

This is the pre launch "tell me when Pro opens" capture, from before
Paddle was approved on 2026-07-21.

| plan_interest | n | notified |
|---|---|---|
| allaccess | 7 | 0 |
| single | 5 | 0 |
| lifetime | 4 | 0 |
| (none given) | 3 | 0 |
| annual | 1 | 0 |

**`notified_at` is NULL on all 20.** Pro opened, the conversion stack went
live on 2026-09-17, and nobody on this list was ever told. 15 of the 20
went on to create an account anyway. 2 are now paying.

Reachable: 20, less 2 now paying, less 2 who are also in `price_alerts`
and would otherwise get two emails, so **16**.

**Combined unique reachable population: 42.**

## 2. What the chips measured before they were removed

`intent_signals`, signal `objection`, 90 taps:

| answer | taps |
|---|---|
| The price | 44 |
| Not sure it is for me | 27 |
| No time right now | 13 |
| Nothing, just looking | 6 |

Half of everyone who engaged said price. That is what justified replacing
the four chip survey with one discount box.

One more result worth keeping, because it contradicts the design it came
from. The confirmation email asks when the reader wants to start, and the
answer sets how long the code waits: today means the next hourly run, week
means plus 24h, month plus 21 days, someday plus 45 days.

| answer | n | bought |
|---|---|---|
| never answered | 23 | 7 |
| week | 7 | 1 |
| today | 3 | 0 |
| month | 3 | 0 |
| renew | 2 | 0 |

**The people who ignored the question converted best.** The question is
not predictive, and answering it delays the code by up to 45 days. It
should be dropped, and the code sent on a fixed short delay for everyone.

## 3. The two emails

Both go from `akshay@r-statistics.co`. `senderFor()` now returns the same
sender for every category, so the Akshay and Guyen split described in
CLAUDE.md section 10 no longer applies.

Neither email quotes a price. Lifetime shows $278 in `pricing.html` and
$449 in CLAUDE.md, and Paddle overwrites both at runtime with the
localized figure, so any number written into an email is a number
checkout may not charge. The emails link instead.

### Email A, for the 26 whose code expired

Subject: **The code I sent you expired. Here is another one.**
Preheader: One code, {expires_line}, and then I stop.

```
Hi {first_name},

A while back you asked me to tell you if the price on r-statistics.co ever
came down. I sent you a code, it ran out, and you did not use it. That is a
fair answer and this is not a chase.

I am writing because the site is not the one you looked at. {tracks_line}

So, one more code, {percent}% off either annual plan:

  {code}

It is yours alone, it works once, and it runs until {expires_line}.

  {offer_url}

If the answer is still no, that is a complete answer. This is the last code
I will send you.

Akshay
r-statistics.co
```

`{tracks_line}` is filled from `courses.json` at send time, naming what
shipped after that person's `created_at`. For a row from August that is
the Applied Statistician and Product Data Scientist tracks. Do not write
it by hand, and do not send the email to anyone for whom it resolves
empty: with nothing new to point at, the email has no reason to exist.

### Email B, for the 16 who were never told Pro opened

Subject: **You asked to hear when this opened. I am late.**
Preheader: Five months late, and here is what you asked about.

```
Hi {first_name},

In {month_asked} you left your email on r-statistics.co to hear when the
paid plans opened. They opened in September. I never wrote to you, and
there is no good reason for that.

{what_exists_line}

You asked about {plan_label}. It is on the pricing page, and so is
everything else:

  https://r-statistics.co/pricing.html

If you want it, here is {percent}% off, yours alone, good until
{expires_line}:

  {code}
  {offer_url}

If you have moved on, no reply is needed and I will not write again.

Akshay
r-statistics.co
```

`{plan_label}` reads from `waitlist.plan_interest`: "Lifetime" for the 4
who named it, "All-Access" for 7, "a single track" for 5, and for the 4
with no answer drop that whole sentence rather than guess.

The apology is the point of this email. These people did exactly what was
asked of them and got nothing for five months. An email that opens with an
offer instead of the admission reads as a list being worked, which is what
it would be.

## 4. Sending it

Do NOT write a script that loops over addresses. The machinery exists:

- `price_alerts` rows already drive `sweepPriceAlerts`. Reopening a closed
  row is one UPDATE, and the existing sweep then mints the code, sends it,
  reminds, and closes, with the ledger preventing a double send.
- `waitlist` has no sender at all. It needs either 16 `price_alerts` rows
  inserted with `surface = 'waitlist-2026'`, which reuses every piece of
  the existing flow, or its own one-off path. The first is less code and
  less to get wrong.

Either way the send is the owner's to authorize, row by row or in one go,
and both emails need `flag:email-live` to be on for anyone outside
`EMAIL_TEST_ALLOWLIST`.

## 5. The biweekly job, and why not as asked

The request was a biweekly job sending a 23% code with a 24 hour link to
everyone who ever showed interest. As literally specified that is three
problems:

1. **A code every fortnight is not a discount, it is the price.** Anyone
   who waits two weeks gets 23% off permanently. This is the most common
   way a course business erodes its own pricing, and it is hard to undo,
   because the list learns the rule within two cycles.
2. **Fortnightly urgency stops being urgency.** A 24 hour window works
   because it is rare. Repeated on a schedule it reads as theatre, and the
   open rate goes with it.
3. **Deliverability.** This domain also carries magic links and receipts.
   Mailing people who have not engaged in months is what generates spam
   complaints, and the cost does not land on the discount email, it lands
   on sign in.

What to build instead, same job, different trigger:

- Keep it a biweekly **sweep**, not a biweekly **send**. The job runs every
  two weeks and only picks a row that has had no offer for 90 days.
- **Cap re-offers at two per person, ever.** 26% bought on the first offer.
  The second will convert far less and the third close to nothing, and the
  cap is what keeps this from becoming a standing discount.
- **24 hours is right for a re-offer and wrong for a first one.** Keep
  `OFFER_DAYS = 7` for someone's first code. Use 24 hours only on a second
  or third, where "last call" is true.
- **The unique per person link already exists.** `offer_url` is
  `/pricing.html?code=<single-use code>&src=alert&exp=<ts>`. The only change
  needed for a 24 hour link is the `hours` argument to `offerExpiry`.

Estimated work: one new branch in `sweepPriceAlerts` plus two columns on
`price_alerts` (`reoffer_count`, `last_offer_at`), and a schema.sql entry.
No new table, no new template, no new cron: the hourly worker already runs.
