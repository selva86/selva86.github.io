---
title: "Experiment Sensitivity Lesson 5: Predictions as Covariates (CUPAC)"
catalog_blurb: "How a model's prediction can replace a pre-period number you never had."
description: "Priya's new-signup test has no pre-period data for CUPED, so a model trained on past signups predicts spend instead, shrinking the standard error at zero bias."
keywords: "CUPAC, predictions as covariates, variance reduction, A/B testing, regression adjustment, cross-fitting, out-of-sample prediction, standard error, controlled experiment"
post_type: "LESSON"
curriculum_id: "3.50.5"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "5"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "Sequential-Testing-and-Always-Valid-Inference.html"
course_prev: "CUPED-Pre-Period-Data-as-a-Covariate.html"
---

=== step === cover
## Predictions as Covariates (CUPAC)

Today let's understand CUPAC, a way to shrink an A/B test's standard error using a model's prediction, for users who have no history on file at all.

Priya is a data scientist at Larder, a grocery delivery app. Larder just redesigned its welcome offer for brand-new signups, and Priya is testing it on 4,000 of them: 2,000 shown the old offer, 2,000 shown the new one. The metric is each user's spend over their first 14 days on the app.

To make sure we know the real answer going in, this simulation plants a true lift of \$0.80 a user into the data ahead of time. Every method in this lesson is trying to recover that same \$0.80.

Here's the catch. Every one of these 4,000 users just signed up, so there is no last week of spend sitting on file for any of them. But that doesn't mean Larder knows nothing about them.

Here is how starter cart value, how much a user had sitting in their cart the moment they signed up, moves against their 14-day spend, for 3,000 users who joined Larder the month before.

::widget chart-plotter {"x":"starter_cart","y":"spend14","geoms":["point"],"data":[{"x":17.7,"y":21.9,"fill":"Organic"},{"x":16.3,"y":26.6,"fill":"Organic"},{"x":12.5,"y":-10,"fill":"Organic"},{"x":25.4,"y":50.1,"fill":"Organic"},{"x":13.4,"y":23.3,"fill":"Organic"},{"x":25.1,"y":67.8,"fill":"Organic"},{"x":13.6,"y":0.6,"fill":"Organic"},{"x":22.9,"y":33.1,"fill":"Organic"},{"x":7.6,"y":11.1,"fill":"Organic"},{"x":11.1,"y":62.4,"fill":"Organic"},{"x":8.5,"y":27.9,"fill":"Organic"},{"x":25.3,"y":32.4,"fill":"Organic"},{"x":14.8,"y":65.1,"fill":"Organic"},{"x":25,"y":18.2,"fill":"Organic"},{"x":17.6,"y":42.2,"fill":"Organic"},{"x":12.6,"y":48.8,"fill":"Organic"},{"x":28.6,"y":65.5,"fill":"Organic"},{"x":26.2,"y":70.3,"fill":"Organic"},{"x":10.7,"y":63.4,"fill":"Organic"},{"x":36.9,"y":70.2,"fill":"Organic"},{"x":8.4,"y":19.8,"fill":"Organic"},{"x":26.4,"y":21.3,"fill":"Organic"},{"x":6.5,"y":13.5,"fill":"Organic"},{"x":4.6,"y":31.5,"fill":"Organic"},{"x":15.1,"y":66.9,"fill":"Organic"},{"x":11,"y":52.2,"fill":"Organic"},{"x":34,"y":52.9,"fill":"Organic"},{"x":17.4,"y":4.6,"fill":"Organic"},{"x":7.2,"y":32.7,"fill":"Organic"},{"x":16.2,"y":10.3,"fill":"Organic"},{"x":25,"y":55.4,"fill":"Organic"},{"x":10.6,"y":27.1,"fill":"Organic"},{"x":6.6,"y":51.1,"fill":"Organic"},{"x":12.9,"y":29.3,"fill":"Organic"},{"x":10.5,"y":17.6,"fill":"Organic"},{"x":27.7,"y":18.9,"fill":"Organic"},{"x":8.3,"y":8.8,"fill":"Organic"},{"x":18.5,"y":13.6,"fill":"Organic"},{"x":20.7,"y":71.3,"fill":"Organic"},{"x":22.6,"y":50.9,"fill":"Organic"},{"x":16.9,"y":0.3,"fill":"Organic"},{"x":10.8,"y":23.7,"fill":"Organic"},{"x":21.8,"y":39.8,"fill":"Organic"},{"x":24.8,"y":49.3,"fill":"Organic"},{"x":19.1,"y":22.1,"fill":"Organic"},{"x":21.6,"y":22.9,"fill":"Organic"},{"x":-2.3,"y":31.9,"fill":"Organic"},{"x":12.9,"y":43.5,"fill":"Organic"},{"x":13.7,"y":36.3,"fill":"Organic"},{"x":28,"y":61.2,"fill":"Organic"},{"x":12.2,"y":26.3,"fill":"Organic"},{"x":3.4,"y":29.3,"fill":"Organic"},{"x":17.3,"y":69.3,"fill":"Organic"},{"x":17.9,"y":32.6,"fill":"Organic"},{"x":33.6,"y":36.5,"fill":"Organic"},{"x":15.1,"y":30.9,"fill":"Organic"},{"x":17.5,"y":23.4,"fill":"Organic"},{"x":14.3,"y":19.6,"fill":"Organic"},{"x":18.4,"y":65.7,"fill":"Organic"},{"x":37.2,"y":52.1,"fill":"Organic"},{"x":19.5,"y":54.6,"fill":"Organic"},{"x":22.2,"y":63.9,"fill":"Organic"},{"x":12.5,"y":9.2,"fill":"Organic"},{"x":6.7,"y":7,"fill":"Organic"},{"x":3.2,"y":36.8,"fill":"Organic"},{"x":21.9,"y":48.9,"fill":"Organic"},{"x":6.2,"y":34.6,"fill":"Organic"},{"x":20.5,"y":40,"fill":"Organic"},{"x":14.6,"y":54.4,"fill":"Organic"},{"x":28.9,"y":74.3,"fill":"Organic"},{"x":6.8,"y":31.7,"fill":"Organic"},{"x":-3.2,"y":54,"fill":"Organic"},{"x":6.5,"y":19.5,"fill":"Organic"},{"x":13.8,"y":44.4,"fill":"Organic"},{"x":24.1,"y":51.5,"fill":"Organic"},{"x":13.1,"y":47.2,"fill":"Organic"},{"x":24.3,"y":80.7,"fill":"Organic"},{"x":19,"y":-8.3,"fill":"Organic"},{"x":22.1,"y":24.3,"fill":"Organic"},{"x":14.7,"y":70.9,"fill":"Organic"},{"x":15,"y":41.6,"fill":"Organic"},{"x":17.8,"y":32.7,"fill":"Organic"},{"x":18.5,"y":34.7,"fill":"Organic"},{"x":23.3,"y":62.7,"fill":"Organic"},{"x":14.4,"y":23,"fill":"Organic"},{"x":13.4,"y":40.4,"fill":"Organic"},{"x":24.3,"y":24.3,"fill":"Organic"},{"x":21,"y":39.4,"fill":"Organic"},{"x":22.7,"y":16.4,"fill":"Organic"},{"x":5.9,"y":27.8,"fill":"Organic"},{"x":3.6,"y":37.8,"fill":"Organic"},{"x":12.3,"y":15.7,"fill":"Organic"},{"x":16,"y":18.3,"fill":"Organic"},{"x":25.4,"y":49.4,"fill":"Organic"},{"x":18.9,"y":7.5,"fill":"Organic"},{"x":17.1,"y":39.2,"fill":"Organic"},{"x":26.2,"y":36.1,"fill":"Organic"},{"x":14.2,"y":41.2,"fill":"Organic"},{"x":23.1,"y":41.8,"fill":"Organic"},{"x":18,"y":4.7,"fill":"Organic"},{"x":14.9,"y":31.8,"fill":"Organic"},{"x":12.3,"y":51.2,"fill":"Organic"},{"x":2.7,"y":33.4,"fill":"Organic"},{"x":16.1,"y":32.1,"fill":"Organic"},{"x":33.1,"y":12.3,"fill":"Organic"},{"x":18.1,"y":18.1,"fill":"Organic"},{"x":16.4,"y":29.1,"fill":"Organic"},{"x":20.3,"y":12.6,"fill":"Organic"},{"x":16.1,"y":43.7,"fill":"Organic"},{"x":25.9,"y":65.4,"fill":"Organic"},{"x":7,"y":34.5,"fill":"Organic"},{"x":3,"y":57,"fill":"Organic"},{"x":20.9,"y":39.8,"fill":"Organic"},{"x":35.6,"y":69.3,"fill":"Organic"},{"x":26,"y":67.9,"fill":"Organic"},{"x":7.5,"y":15.1,"fill":"Organic"},{"x":21.8,"y":57.2,"fill":"Organic"},{"x":17.7,"y":18.6,"fill":"Organic"},{"x":28.1,"y":56.9,"fill":"Organic"},{"x":12.3,"y":52.2,"fill":"Organic"},{"x":9.8,"y":7,"fill":"Organic"},{"x":9,"y":-1.8,"fill":"Organic"},{"x":27.5,"y":50.2,"fill":"Organic"},{"x":8.3,"y":58.5,"fill":"Organic"},{"x":17.1,"y":18.3,"fill":"Organic"},{"x":11.4,"y":45.2,"fill":"Organic"},{"x":7.1,"y":39.1,"fill":"Organic"},{"x":18.1,"y":27.5,"fill":"Organic"},{"x":20.6,"y":14.5,"fill":"Organic"},{"x":19.5,"y":73.1,"fill":"Organic"},{"x":-3.6,"y":24.6,"fill":"Organic"},{"x":12.8,"y":6.4,"fill":"Organic"},{"x":13.9,"y":48.9,"fill":"Organic"},{"x":17.8,"y":54.7,"fill":"Organic"},{"x":10.3,"y":42.5,"fill":"Organic"},{"x":12.8,"y":37.2,"fill":"Organic"},{"x":19.6,"y":55.5,"fill":"Organic"},{"x":37.1,"y":50.1,"fill":"Organic"},{"x":27.4,"y":14.5,"fill":"Organic"},{"x":13.3,"y":15.4,"fill":"Organic"},{"x":9.9,"y":19.2,"fill":"Organic"},{"x":7.4,"y":33,"fill":"Organic"},{"x":16.1,"y":28.7,"fill":"Organic"},{"x":22.6,"y":36,"fill":"Organic"},{"x":14.6,"y":52.9,"fill":"Organic"},{"x":14.4,"y":55.6,"fill":"Organic"},{"x":20.5,"y":60.4,"fill":"Organic"},{"x":16.1,"y":14,"fill":"Organic"},{"x":12.5,"y":26.4,"fill":"Organic"},{"x":20.5,"y":61.7,"fill":"Organic"},{"x":37.8,"y":64.4,"fill":"Paid"},{"x":17.5,"y":59.1,"fill":"Paid"},{"x":18,"y":39.5,"fill":"Paid"},{"x":24.9,"y":36.8,"fill":"Paid"},{"x":13.9,"y":24.2,"fill":"Paid"},{"x":16.9,"y":12.6,"fill":"Paid"},{"x":6.7,"y":36.4,"fill":"Paid"},{"x":27.4,"y":72.4,"fill":"Paid"},{"x":27.1,"y":28.6,"fill":"Paid"},{"x":34,"y":63.3,"fill":"Paid"},{"x":32.3,"y":42.7,"fill":"Paid"},{"x":23.2,"y":58.6,"fill":"Paid"},{"x":23.4,"y":49.2,"fill":"Paid"},{"x":16,"y":14,"fill":"Paid"},{"x":17.5,"y":28.5,"fill":"Paid"},{"x":26.2,"y":15.1,"fill":"Paid"},{"x":26.4,"y":45,"fill":"Paid"},{"x":26.2,"y":39.8,"fill":"Paid"},{"x":30.7,"y":29.7,"fill":"Paid"},{"x":22.4,"y":33.4,"fill":"Paid"},{"x":30.1,"y":68.3,"fill":"Paid"},{"x":26.6,"y":68.4,"fill":"Paid"},{"x":9,"y":57.4,"fill":"Paid"},{"x":22.6,"y":30,"fill":"Paid"},{"x":17.2,"y":26.1,"fill":"Paid"},{"x":21.3,"y":52.7,"fill":"Paid"},{"x":5.8,"y":3.5,"fill":"Paid"},{"x":6.7,"y":49.1,"fill":"Paid"},{"x":23,"y":75.8,"fill":"Paid"},{"x":35.9,"y":71.5,"fill":"Paid"},{"x":26.3,"y":61.2,"fill":"Paid"},{"x":26.5,"y":64.8,"fill":"Paid"},{"x":11.5,"y":31.9,"fill":"Paid"},{"x":35,"y":71.7,"fill":"Paid"},{"x":18.2,"y":18.2,"fill":"Paid"},{"x":26.2,"y":35.5,"fill":"Paid"},{"x":16.6,"y":21.5,"fill":"Paid"},{"x":22.8,"y":51.7,"fill":"Paid"},{"x":24.3,"y":56.2,"fill":"Paid"},{"x":11.8,"y":40.7,"fill":"Paid"},{"x":27.5,"y":33.3,"fill":"Paid"},{"x":9.4,"y":53.8,"fill":"Paid"},{"x":12.6,"y":38.2,"fill":"Paid"},{"x":29.1,"y":87.1,"fill":"Paid"},{"x":25,"y":21.5,"fill":"Paid"},{"x":20.6,"y":36,"fill":"Paid"},{"x":14.3,"y":78.3,"fill":"Paid"},{"x":33.3,"y":63.6,"fill":"Paid"},{"x":13.7,"y":37.5,"fill":"Paid"},{"x":7,"y":23.3,"fill":"Paid"},{"x":19,"y":68.4,"fill":"Paid"},{"x":17.4,"y":1.5,"fill":"Paid"},{"x":22.8,"y":45.7,"fill":"Paid"},{"x":9.8,"y":27.7,"fill":"Paid"},{"x":24.2,"y":34.4,"fill":"Paid"},{"x":22.2,"y":51.2,"fill":"Paid"},{"x":19.1,"y":62.9,"fill":"Paid"},{"x":16,"y":23,"fill":"Paid"},{"x":12.9,"y":34.9,"fill":"Paid"},{"x":20.9,"y":59.4,"fill":"Paid"},{"x":10.4,"y":16.3,"fill":"Paid"},{"x":25.7,"y":46.1,"fill":"Paid"},{"x":15.4,"y":61.9,"fill":"Paid"},{"x":28.4,"y":42.5,"fill":"Paid"},{"x":22.5,"y":52,"fill":"Paid"},{"x":16.2,"y":35.9,"fill":"Paid"},{"x":33.4,"y":43.1,"fill":"Paid"},{"x":29.3,"y":27.9,"fill":"Paid"},{"x":20.8,"y":36.5,"fill":"Paid"},{"x":32.6,"y":36,"fill":"Paid"},{"x":23.6,"y":57.2,"fill":"Paid"},{"x":22.1,"y":34.3,"fill":"Paid"},{"x":15.8,"y":32,"fill":"Paid"},{"x":18.3,"y":31,"fill":"Paid"},{"x":25.9,"y":7.4,"fill":"Paid"},{"x":10.1,"y":43.2,"fill":"Paid"},{"x":22.8,"y":40.2,"fill":"Paid"},{"x":24.2,"y":35.7,"fill":"Paid"},{"x":31.1,"y":64.4,"fill":"Paid"},{"x":24.1,"y":40.5,"fill":"Paid"},{"x":30.4,"y":26.9,"fill":"Paid"},{"x":33.4,"y":41,"fill":"Paid"},{"x":15.5,"y":19.5,"fill":"Paid"},{"x":25.7,"y":55.9,"fill":"Paid"},{"x":22.9,"y":61.1,"fill":"Paid"},{"x":8.7,"y":6.1,"fill":"Paid"},{"x":17.5,"y":51.8,"fill":"Paid"},{"x":14.3,"y":9.2,"fill":"Paid"},{"x":20.5,"y":68.8,"fill":"Paid"},{"x":33.1,"y":54,"fill":"Paid"},{"x":4.4,"y":27,"fill":"Paid"},{"x":38.6,"y":77.9,"fill":"Paid"},{"x":32.7,"y":98.2,"fill":"Paid"},{"x":28.1,"y":88,"fill":"Paid"},{"x":29.5,"y":68.4,"fill":"Paid"},{"x":24.2,"y":41.2,"fill":"Paid"},{"x":11,"y":14.8,"fill":"Paid"},{"x":23.1,"y":77.1,"fill":"Paid"},{"x":32.5,"y":52.3,"fill":"Paid"},{"x":30.8,"y":20.4,"fill":"Paid"},{"x":32.3,"y":64.2,"fill":"Paid"},{"x":14.9,"y":45.3,"fill":"Paid"},{"x":27.7,"y":67.6,"fill":"Paid"},{"x":28.6,"y":20.5,"fill":"Paid"},{"x":27.7,"y":99.6,"fill":"Paid"},{"x":27.2,"y":32,"fill":"Paid"},{"x":22.4,"y":42,"fill":"Paid"},{"x":29.9,"y":66.5,"fill":"Paid"},{"x":11.4,"y":24.5,"fill":"Paid"},{"x":14.6,"y":29.4,"fill":"Paid"},{"x":22.1,"y":38.4,"fill":"Paid"},{"x":14.7,"y":53,"fill":"Paid"},{"x":13.8,"y":14.4,"fill":"Paid"},{"x":18.9,"y":46.4,"fill":"Paid"},{"x":28.9,"y":63.1,"fill":"Paid"},{"x":11.4,"y":82,"fill":"Paid"},{"x":18.5,"y":52.7,"fill":"Paid"},{"x":26.4,"y":31.2,"fill":"Paid"},{"x":13.9,"y":6.7,"fill":"Paid"},{"x":6.6,"y":44.6,"fill":"Paid"},{"x":18,"y":79,"fill":"Paid"},{"x":8.7,"y":47.9,"fill":"Paid"},{"x":9.5,"y":44.9,"fill":"Paid"},{"x":27.2,"y":45.7,"fill":"Paid"},{"x":28.4,"y":35.1,"fill":"Paid"},{"x":20.8,"y":52.7,"fill":"Paid"},{"x":16.8,"y":42.2,"fill":"Paid"},{"x":28.1,"y":54,"fill":"Paid"},{"x":18,"y":34.9,"fill":"Paid"},{"x":21.6,"y":57.4,"fill":"Paid"},{"x":26,"y":65.7,"fill":"Paid"},{"x":20.8,"y":40.6,"fill":"Paid"},{"x":7.2,"y":77.4,"fill":"Paid"},{"x":20.2,"y":28.2,"fill":"Paid"},{"x":17.5,"y":30,"fill":"Paid"},{"x":15.7,"y":51.5,"fill":"Paid"},{"x":38.8,"y":57.2,"fill":"Paid"},{"x":23.4,"y":19.2,"fill":"Paid"},{"x":28.5,"y":55.8,"fill":"Paid"},{"x":18.9,"y":54.3,"fill":"Paid"},{"x":12,"y":32.6,"fill":"Paid"},{"x":20.2,"y":48.2,"fill":"Paid"},{"x":26.6,"y":45.1,"fill":"Paid"},{"x":4.1,"y":49.5,"fill":"Paid"},{"x":24.1,"y":67.1,"fill":"Paid"},{"x":10.7,"y":56.7,"fill":"Paid"},{"x":26.9,"y":36,"fill":"Paid"},{"x":21,"y":39.9,"fill":"Paid"},{"x":21.6,"y":29.4,"fill":"Paid"},{"x":34.3,"y":75.1,"fill":"Paid"}],"code":{"point":"ggplot(df, aes(starter_cart, spend14, color = channel)) +\n  geom_point(alpha = 0.6)"}}

Users with a bigger starter cart tend to spend more over their first 14 days, in both signup channels. That relationship was already sitting on file before anyone even saw a welcome offer.

=== step === concept
## Why a brand-new signup leaves CUPED with nothing to subtract

CUPED works by taking a number that was already true about a user before the test even started, something like last week's spend, and subtracting the part of this week's outcome that number already predicts. Whatever is left over still carries the same treatment effect, but with less noise around it, because a number fixed before assignment cannot carry any trace of which arm a user later landed in.

That is a powerful trick, but it needs one thing to exist: a pre-period number, measured before the test, for every single user. And that is exactly what Larder's new signups do not have.

Every one of the 4,000 users in Priya's test joined the app the day the test started. There is no last week of spend for them to look back on, no history of any kind. CUPED's covariate has to be some number recorded before assignment, and for a user who did not exist a day earlier, there is nothing to plug in.

Build both pieces of Larder's data: the historical cohort of users who already finished their 14 days, and the actual 4,000 signups in the live test. Then see what standard error that leaves Priya with.

```r
# Build Larder's historical cohort and its 4,000-user live test, then the ordinary standard error
set.seed(1)
n_hist <- 3000
channel_hist <- sample(c("Organic", "Paid"), size = n_hist, replace = TRUE, prob = c(0.6, 0.4))
starter_cart_hist <- 18 + 4 * (channel_hist == "Paid") + rnorm(n_hist, mean = 0, sd = 8)
spend14_hist <- 22 + 0.85 * starter_cart_hist + 5 * (channel_hist == "Paid") + rnorm(n_hist, mean = 0, sd = 19)

n <- 4000
channel <- sample(c("Organic", "Paid"), size = n, replace = TRUE, prob = c(0.6, 0.4))
starter_cart <- 18 + 4 * (channel == "Paid") + rnorm(n, mean = 0, sd = 8)
arm <- rep(0:1, each = 2000)
y <- 22 + 0.85 * starter_cart + 5 * (channel == "Paid") + rnorm(n, mean = 0, sd = 19) + 0.80 * arm

raw_se <- sqrt(var(y[arm == 1]) / 2000 + var(y[arm == 0]) / 2000)
round(raw_se, 3)
#> [1] 0.648
```

The raw standard error comes out to 0.648. That is how much the estimated lift would bounce around if Priya reran this same test on a fresh batch of 4,000 signups, and for now, it is the only number she has.

=== step === concept
## What a brand-new signup still leaves on file

A brand-new signup is not a blank slate, even without a single day of history. The moment someone signs up, Larder already has two facts about them, recorded before the welcome offer is even shown: how much they had already put in their cart, the starter cart value, and which channel brought them in, Organic or Paid.

Both of these are fixed before random assignment happens, the exact timing CUPED's own trick depends on. CUPED just has no template for turning either one into a usable covariate on its own. See how strongly each one, by itself, lines up with the 14-day spend these same users go on to produce.

```r
# Correlate each signup-time signal with the outcome these same users eventually produced
cor_starter <- cor(y, starter_cart)
cor_channel <- cor(y, as.numeric(channel == "Paid"))
round(c(starter_cart = cor_starter, channel = cor_channel), 3)
#> starter_cart      channel 
#>        0.377        0.172 
```

Starter cart value correlates with 14-day spend at 0.377, and signup channel at 0.172. Both are real relationships, but neither is strong enough on its own to buy much of a variance cut. The question is whether something can combine the two into one number worth subtracting.

=== step === concept
## Training a stand-in: a model fit on a separate, already-finished cohort

Larder already has a cohort of 3,000 users who signed up the month before. Their 14 days are long over, so their actual 14-day spend is already known and sitting in the data.

Fit a regression on that historical cohort, using the same two signup-time facts, channel and starter cart, as predictors. Its job is to answer one question: given only a user's channel and starter cart, what 14-day spend does a user like this typically go on to produce?

```r
# Fit a regression on the historical cohort, then predict 14-day spend for the current test's own users
hist_df <- data.frame(channel = factor(channel_hist), starter_cart = starter_cart_hist, spend14 = spend14_hist)
model <- lm(spend14 ~ channel + starter_cart, data = hist_df)
round(coef(model), 3)
#>  (Intercept)  channelPaid starter_cart 
#>       21.540        4.064        0.875 

test_df <- data.frame(channel = factor(channel), starter_cart = starter_cart)
yhat <- predict(model, newdata = test_df)
round(cor(y, yhat), 3)
#> [1] 0.386
```

Those coefficients show that every extra dollar sitting in a user's starter cart predicts about 88 cents more spend over the next 14 days, and coming in through the Paid channel adds roughly \$4.06 more on top of that. None of this historical model's fitting ever touched the current test's 4,000 users.

Apply that same relationship to the current test's own channel and starter cart values, people this model has never seen an outcome for, and you get a prediction, `yhat`, for every one of them. That prediction correlates with the real 14-day spend these users go on to produce at 0.386, stronger than either signup-time signal alone.

=== step === concept
## Running the CUPAC adjustment

Now put `yhat` exactly where CUPED would put a pre-period number. The slope that says how much of the outcome `yhat` already predicts has a name, theta, written \(\theta\), computed the same way any regression slope is: the covariance between the outcome and `yhat`, divided by the variance of `yhat`.

\[
\theta = \frac{\text{cov}(y, \hat{y})}{\text{var}(\hat{y})}
\]

Once you have theta, the CUPAC-adjusted outcome, call it `yc`, is the 14-day spend minus theta times how far a user's prediction sits from the average prediction.

\[
y_c = y - \theta(\hat{y} - \overline{\hat{y}})
\]

Compute theta on Larder's own numbers.

```r
# Regress the model's prediction out of the outcome, the way CUPED regresses out a pre-period number
theta <- cov(y, yhat) / var(yhat)
round(theta, 3)
#> [1] 1.015

yc <- y - theta * (yhat - mean(yhat))
cupac_se <- sqrt(var(yc[arm == 1]) / 2000 + var(yc[arm == 0]) / 2000)
round(cupac_se, 3)
#> [1] 0.598

ratio <- cupac_se / raw_se
round(ratio, 3)
#> [1] 0.922

equivalent_n <- n / ratio^2
round(equivalent_n)
#> [1] 4701
```

Theta comes out to 1.015, extremely close to 1. That is not a general property of CUPAC, it comes from how `yhat` itself was built. For the exact rows the historical model was trained on, OLS guarantees the covariance between the true outcome and the model's own fitted values equals the variance of those fitted values exactly, so theta would land on exactly 1 there. Here, `yhat` is predicted for a brand-new batch of users the historical model never saw, so theta only lands close to 1, because the relationship between channel, starter cart and spend carries over almost unchanged from last month's signups to this month's.

cupac_se comes out to 0.598, below the raw 0.648. The ratio between them, 0.922, means about 15% of the raw variance is gone, which converts into an equivalent sample size of about 4,701. From a population with zero pre-period spend history, nothing CUPED itself could use at all, a model's prediction just recovered the sensitivity of roughly 700 extra users. It did so without adding any bias, for the exact reason CUPED never adds bias: `yhat` was fixed before assignment, built entirely from facts that existed before any user saw either welcome offer.

=== step === widget
## Seeing the same shrink-factor math at a weaker correlation

The shrink-factor relationship you just watched is not special to a raw pre-period mean. It holds for any covariate correlated with the outcome, a model's prediction included. Set it to Weak (0.3), the closest preset to Larder's own 0.386.

::widget cuped-variance {}

At Weak, the shrink factor comes out to about 0.95, a 9% variance cut, smaller than the roughly 15% cut Larder's own 0.386 prediction just bought, since 0.386 sits a little above 0.3. The same formula the widget just showed, shrink factor equals the square root of 1 minus the correlation squared, gives exactly 1 at a correlation of zero: no shrink at all. That is what CUPED itself is stuck with for these particular users, since they have no pre-period number to correlate with anything.

=== step === quiz
## Quick check: why a constant number buys nothing

Suppose Priya considered using last month's company-wide average spend, one single number, the same for every user, as a CUPAC covariate instead of a model's prediction. What happens to the adjustment?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- It still works, just with a smaller variance cut, since a constant number is still some kind of signal. ::no
- theta cannot even be computed, because the covariate has to vary across units, and a constant has zero variance. ::ok Right. theta = cov(y, covariate) / var(covariate), and the variance of a constant is exactly zero, so theta is undefined, not small, not biased, undefined. There is nothing to regress out of a number that never moves.
- It introduces bias, because the same number sits inside every arm equally. ::no A constant covariate is not a bias problem, division by its variance is. theta = cov(y, covariate) / var(covariate), and a constant has zero variance, so theta cannot be computed at all. A covariate must vary from unit to unit before there is any variance left to remove.

=== step === concept
## When there is no separate cohort to train on

Larder Fresh is a tier Larder just launched, and it has nothing like the 3,000-user historical cohort the main test could lean on. All it has is 150 pre-test rows and 100 untested features recorded about each one, channel and starter cart among them, plus 100 others nobody has validated yet.

With no separate, already-finished cohort sitting around, the only rows available to fit a model on are the same 150 rows whose outcome the model is meant to stand in for later. Fit it anyway and see what that gives you.

```r
# Larder Fresh: 150 rows, 100 untested features, fit on the very rows it will predict
set.seed(4)
n_small <- 150
channel_small <- sample(c("Organic", "Paid"), size = n_small, replace = TRUE, prob = c(0.6, 0.4))
starter_cart_small <- 18 + 4 * (channel_small == "Paid") + rnorm(n_small, mean = 0, sd = 8)
y_small <- 22 + 0.85 * starter_cart_small + 5 * (channel_small == "Paid") + rnorm(n_small, mean = 0, sd = 19)
noise <- matrix(rnorm(n_small * 100), n_small, 100)
df_small <- data.frame(y = y_small, channel = factor(channel_small), starter_cart = starter_cart_small, noise)

in_sample_model <- lm(y ~ ., data = df_small)
round(cor(y_small, fitted(in_sample_model)), 3)
#> [1] 0.884
round(summary(in_sample_model)$r.squared, 3)
#> [1] 0.782
```

102 predictors, channel, starter cart, and 100 columns of pure random noise, fit on only 150 rows. That is close to one parameter for every row, which gives the model nearly enough room to fit any pattern sitting in the data, real signal and pure noise alike. Even though 100 of those 102 features have no true relationship with `y` whatsoever, by construction, the correlation between `y_small` and this model's own fitted values comes out at 0.884, stronger than channel and starter cart alone could ever produce.

=== step === widget
## Honest prediction: holding each row out of its own training

The fix is to never let a row's prediction come from a model that has already seen that row's own outcome. Split the 150 rows into 5 folds of 30. For each fold, fit the model on the other 4 folds, 120 rows, and predict only on the fold left out. Rotate through all 5 folds so every row eventually gets a prediction from a model that never saw its own true outcome.

```r
# Hold each row out of its own training: fit on 4 folds, predict the 5th, rotate through all 5
set.seed(5)
fold <- sample(rep(1:5, length.out = n_small))
yhat_cv <- numeric(n_small)
for (f in 1:5) {
  tr <- df_small[fold != f, ]
  va <- df_small[fold == f, ]
  fit <- lm(y ~ ., data = tr)
  yhat_cv[fold == f] <- predict(fit, newdata = va)
}
round(cor(y_small, yhat_cv), 3)
#> [1] 0.267

clean_model <- lm(y_small ~ channel_small + starter_cart_small)
round(cor(y_small, fitted(clean_model)), 3)
#> [1] 0.426
```

0.267 is the honest figure behind the 100-feature model's 0.884. Almost all of that seemingly impressive number was the model memorizing its own 150 rows rather than genuinely predicting anything.

Here is that same rotating holdout, shown in general, with any k-fold split you like.

::widget cv-folds {"k":5}

The widget above shows the same rotating holdout in general: 5 folds, each one taking its turn as the validation set while the other 4 train. That is exactly what the loop above just did on Larder Fresh's 150 rows, fold by fold, to build `yhat_cv`.

=== step === concept
## The rule: predict out-of-sample, always

There are two different ways a covariate like this can go wrong, and only one of them has anything to do with when something was measured.

- CUPED's timing leak: the covariate was measured during or after the test itself, so it could have already absorbed some of the treatment effect before anyone subtracted it.
- CUPAC's estimation leak: the covariate came from a model fit on the very rows it is now predicting for, so its reported strength is inflated by memorization, even though every feature feeding it was fixed before assignment.

Larder's main test avoided the estimation leak by training on a wholly separate, already-finished cohort. Larder Fresh had no such cohort available and needed cross-fitting instead. Either way, the rule is the same: a CUPAC prediction has to come from a model that never saw that particular unit's own outcome.

One more thing worth noticing. A model using only the two real signup-time features, channel and starter cart, with none of the 100 noise columns, scored 0.426 on these same 150 rows, without any cross-fitting at all, beating the honest, cross-fitted figure for the 100-feature model, 0.267. Three parameters have nowhere near enough room to memorize 150 rows the way 102 parameters did. Cross-fitting fixes the estimation leak directly, but keeping 98 features that were never going to help out of the model in the first place fixes a good part of the problem too.

=== step === quiz
## Closing quiz: spot the same-sample leak

A colleague on the Larder Fresh team wants to skip cross-fitting entirely. Their plan: fit the 100-feature model on the 150 rows, then use each row's own in-sample fitted value, the same ones that scored a correlation of 0.884, as the CUPAC covariate for an upcoming test on those same 150 users. Every one of the 102 features going into that model, channel, starter cart and the 100 others, was recorded before anyone saw a treatment.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Unsafe, because channel and starter cart were measured after the users were assigned to an arm. ::no
- Unsafe, not because of timing, every feature really was fixed before assignment, but because the model was trained on these same 150 rows' own outcomes, so its 0.884 correlation is inflated by memorization rather than being a genuine out-of-sample prediction. ::ok Right. Timing and training are two separate requirements, and this plan passes the first while failing the second.
- Safe, since every one of the 102 features existed before anyone saw a treatment. ::no Every one of those 102 features really was fixed before assignment, so this is not a timing leak. But timing is only half of what keeps a covariate honest. The model itself was fit on these same 150 rows, the exact rows whose outcome it is now predicting, so its fitted values partly reproduce the noise already sitting in that very row instead of genuinely predicting it. That is why the in-sample correlation read 0.884 while the honest, cross-fitted figure for this same model was only 0.267.

=== step === tryit
## Your turn: compute the CUPAC cut from a weaker model

Every example so far used Larder's own two-feature historical model, correlated with the outcome at 0.386. Rebuild the same adjustment with a weaker historical model, one that only knows a user's signup channel, and see how much smaller a cut that buys.

Run this first. It fits the weaker historical model on the same historical cohort, and predicts `yhat_weak` for the current test's own users.

```r
# A weaker historical model, using signup channel alone
model_weak <- lm(spend14 ~ channel, data = hist_df)
yhat_weak <- predict(model_weak, newdata = test_df)
```

Now compute the CUPAC adjustment yourself. Using `yhat_weak`, `y` and `arm`, already on this page from the top of the lesson, compute `theta_weak`, the adjusted outcome `yc_weak`, and the adjusted standard error `se_weak`.

```r
# model_weak and yhat_weak are ready.
# Compute theta_weak = cov(y, yhat_weak) / var(yhat_weak).
# Then compute yc_weak = y - theta_weak * (yhat_weak - mean(yhat_weak)), and se_weak,
# the same way cupac_se was computed from yc earlier. Three lines. Press Check when you have them.
```
::check {"regex": "cov[(]y,\\s*yhat_weak[)]\\s*/\\s*var[(]yhat_weak[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: theta_weak comes out to about 0.966, close to 1 again for the same reason, the fitted values of model_weak are what get regressed out. se_weak lands at about 0.639, barely below the raw 0.648, a ratio of 0.985. A model built from signup channel alone, correlated with the outcome at only 0.172, buys almost nothing.", "no": "theta_weak <- cov(y, yhat_weak) / var(yhat_weak), then yc_weak <- y - theta_weak * (yhat_weak - mean(yhat_weak)), and se_weak follows the same sqrt(var(...[arm == 1]) / 2000 + var(...[arm == 0]) / 2000) pattern as cupac_se did."}
::solution
```r
# Compute theta_weak, the adjusted outcome yc_weak, and the adjusted standard error
theta_weak <- cov(y, yhat_weak) / var(yhat_weak)
round(theta_weak, 3)
#> [1] 0.966

yc_weak <- y - theta_weak * (yhat_weak - mean(yhat_weak))
se_weak <- sqrt(var(yc_weak[arm == 1]) / 2000 + var(yc_weak[arm == 0]) / 2000)
round(se_weak, 3)
#> [1] 0.639

round(se_weak / raw_se, 3)
#> [1] 0.985
```

A weaker signal buys a smaller cut, but never a biased one, since `yhat_weak` was still built entirely from signup-time facts fixed before assignment, exactly like the stronger version.

=== step === concept
## References

- Deng, A., Xu, Y., Kohavi, R., and Walker, T. (2013). [Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data](https://doi.org/10.1145/2433396.2433413). WSDM 2013. The paper that introduced CUPED, the pre-period adjustment a CUPAC prediction stands in for.
- DoorDash Engineering (2020). [Improving Experimental Power through Control Using Predictions as Covariate (CUPAC)](https://doordash.engineering/2020/06/08/improving-experimental-power-through-control-using-predictions-as-covariate-cupac/). The post that named CUPAC and first used a model's own prediction as the covariate.
- Guo, Y., Coey, D., Konutgan, M., Li, W., Schoener, C., and Goldman, M. (2021). [Machine Learning for Variance Reduction in Online Experiments](https://arxiv.org/abs/2106.07263). NeurIPS 2021. The MLRATE estimator, the formal grounding for using a machine learning prediction as a regression-adjustment covariate.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers prediction-based variance reduction alongside CUPED.

=== step === complete
## What a prediction buys when there is nothing to subtract

Larder's 4,000 brand-new signups had zero pre-period spend, so CUPED's own adjustment had nothing to work with and left Priya stuck with a raw standard error of 0.648. A historical model, trained on a separate cohort of 3,000 already-finished users and predicting from nothing more than signup channel and starter cart value, correlated with the real outcome at only 0.386. Substituted into the same adjustment CUPED uses, that modest prediction still brought the standard error down to 0.598, a ratio of 0.922, the sensitivity of roughly 4,701 users instead of 4,000.

Two things have to hold for any of that to be trustworthy. Every feature feeding the prediction has to be fixed before assignment, exactly like a CUPED covariate. And the prediction itself has to come from a model that never saw that particular unit's own outcome, whether that means training on a wholly separate cohort, as Larder's main test did, or cross-fitting when no separate cohort exists, as Larder Fresh needed.

One thing worth keeping in mind for later: every variance-reduction trick in this lesson assumes the analysis is decided once, after the test has already finished collecting data, and watching a result unfold continuously, in real time, needs a different kind of honesty.
