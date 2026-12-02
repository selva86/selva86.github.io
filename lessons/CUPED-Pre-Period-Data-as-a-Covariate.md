---
title: "Experiment Sensitivity Lesson 4: Pre-Period Data as a Covariate (CUPED)"
catalog_blurb: "How a pre-period covariate shrinks an A/B test's standard error, at zero added bias."
description: "Lily's A/B test uses each user's spend from before the test to shrink its standard error, the same precision gain as running it on 6,387 users instead of 4,000."
keywords: "CUPED, pre-period covariate, variance reduction, A/B testing sensitivity, regression adjustment, standard error, controlled experiment, treatment effect"
post_type: "LESSON"
curriculum_id: "3.50.4"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "4"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "CUPAC-Predictions-as-Covariates.html"
course_prev: "Heavy-Tailed-Metrics-Capping-and-Trimming.html"
---

=== step === cover
## Pre-Period Data as a Covariate (CUPED)

Today let's understand CUPED, a trick that lets you shrink an A/B test's standard error using data you already have, at zero added cost in bias.

Lily is a data scientist at a consumer app. She is A/B testing a new recommendation algorithm against the current one, and the metric she is tracking is checkout spend during the test week, how much each user spends while the test runs. 4,000 users took part, split evenly: 2,000 in Control, 2,000 in Treatment. To make sure we know the real answer going in, this simulation plants a true lift of \$1.20 a user into the data ahead of time. Every method in this lesson is trying to recover that same \$1.20.

But before Lily even looks at this week's numbers, she already has something sitting on file: how much each of these same users spent last week, before the test existed. Here is how that number, last week's spend, sits against this week's spend.

::widget chart-plotter {"x":"pre_spend","y":"during_spend","geoms":["point"],"data":[{"x":31.4,"y":24,"fill":"Control"},{"x":53.6,"y":45.8,"fill":"Control"},{"x":45.8,"y":35.5,"fill":"Control"},{"x":29.7,"y":34.7,"fill":"Control"},{"x":48.2,"y":40.9,"fill":"Control"},{"x":-11.5,"y":-11.4,"fill":"Control"},{"x":27.4,"y":20.5,"fill":"Control"},{"x":41.1,"y":37.4,"fill":"Control"},{"x":25.1,"y":11.4,"fill":"Control"},{"x":13.4,"y":9.1,"fill":"Control"},{"x":31.7,"y":23.8,"fill":"Control"},{"x":27.3,"y":36.1,"fill":"Control"},{"x":48.1,"y":24.9,"fill":"Control"},{"x":57.3,"y":45.4,"fill":"Control"},{"x":41,"y":65.8,"fill":"Control"},{"x":59.1,"y":49.1,"fill":"Control"},{"x":54.2,"y":44.8,"fill":"Control"},{"x":61.4,"y":69.7,"fill":"Control"},{"x":40.7,"y":32.8,"fill":"Control"},{"x":48.5,"y":52.9,"fill":"Control"},{"x":35.7,"y":42.8,"fill":"Control"},{"x":34.9,"y":35.5,"fill":"Control"},{"x":29.9,"y":41,"fill":"Control"},{"x":51,"y":66.6,"fill":"Control"},{"x":58.5,"y":60.3,"fill":"Control"},{"x":84.3,"y":73.1,"fill":"Control"},{"x":71.2,"y":54.7,"fill":"Control"},{"x":48.4,"y":15.3,"fill":"Control"},{"x":34.1,"y":45.4,"fill":"Control"},{"x":62,"y":62.3,"fill":"Control"},{"x":39.5,"y":55.3,"fill":"Control"},{"x":58.1,"y":44.7,"fill":"Control"},{"x":-11.9,"y":-5.3,"fill":"Control"},{"x":22.4,"y":13.8,"fill":"Control"},{"x":53.9,"y":48.3,"fill":"Control"},{"x":56.7,"y":30.3,"fill":"Control"},{"x":50.2,"y":37.8,"fill":"Control"},{"x":16.7,"y":34.6,"fill":"Control"},{"x":34.9,"y":57.9,"fill":"Control"},{"x":18.8,"y":24,"fill":"Control"},{"x":30.6,"y":22.9,"fill":"Control"},{"x":45.5,"y":34.2,"fill":"Control"},{"x":42.8,"y":37.1,"fill":"Control"},{"x":63,"y":58.9,"fill":"Control"},{"x":76.7,"y":48.9,"fill":"Control"},{"x":28.6,"y":40.2,"fill":"Control"},{"x":26.4,"y":24.3,"fill":"Control"},{"x":46.4,"y":42.5,"fill":"Control"},{"x":45,"y":48.4,"fill":"Control"},{"x":56.3,"y":46.8,"fill":"Control"},{"x":55.7,"y":52.9,"fill":"Control"},{"x":39.8,"y":38.7,"fill":"Control"},{"x":47.5,"y":33.2,"fill":"Control"},{"x":21,"y":32.6,"fill":"Control"},{"x":37.4,"y":72.1,"fill":"Control"},{"x":73.6,"y":47.6,"fill":"Control"},{"x":39.4,"y":44.5,"fill":"Control"},{"x":61.8,"y":52.9,"fill":"Control"},{"x":52.7,"y":41.9,"fill":"Control"},{"x":10.9,"y":26.8,"fill":"Control"},{"x":54.1,"y":42,"fill":"Control"},{"x":20.3,"y":30.1,"fill":"Control"},{"x":30.4,"y":56.7,"fill":"Control"},{"x":11.7,"y":-8.1,"fill":"Control"},{"x":35.9,"y":43.3,"fill":"Control"},{"x":27.3,"y":29.1,"fill":"Control"},{"x":38,"y":27.3,"fill":"Control"},{"x":56.1,"y":38.8,"fill":"Control"},{"x":59.6,"y":47.8,"fill":"Control"},{"x":37.8,"y":47,"fill":"Control"},{"x":28.8,"y":37.6,"fill":"Control"},{"x":40.5,"y":47.9,"fill":"Control"},{"x":48.3,"y":38.2,"fill":"Control"},{"x":-2.5,"y":8.5,"fill":"Control"},{"x":22.9,"y":24.8,"fill":"Control"},{"x":33.2,"y":24.1,"fill":"Control"},{"x":7,"y":8.9,"fill":"Control"},{"x":37.8,"y":57.3,"fill":"Control"},{"x":36.6,"y":47.7,"fill":"Control"},{"x":22.2,"y":54.6,"fill":"Control"},{"x":46.1,"y":33.8,"fill":"Control"},{"x":97,"y":51.6,"fill":"Control"},{"x":42.1,"y":45.7,"fill":"Control"},{"x":36.4,"y":41,"fill":"Control"},{"x":53.4,"y":44.4,"fill":"Control"},{"x":30.2,"y":22.4,"fill":"Control"},{"x":6.4,"y":35.6,"fill":"Control"},{"x":30.5,"y":26.6,"fill":"Control"},{"x":39.3,"y":39.7,"fill":"Control"},{"x":42.6,"y":38.6,"fill":"Control"},{"x":16.8,"y":44.4,"fill":"Control"},{"x":14.6,"y":13.9,"fill":"Control"},{"x":44.7,"y":71.1,"fill":"Control"},{"x":23.8,"y":12.9,"fill":"Control"},{"x":-15.8,"y":20.5,"fill":"Control"},{"x":49.3,"y":26,"fill":"Control"},{"x":22.9,"y":27,"fill":"Control"},{"x":37.5,"y":36.9,"fill":"Control"},{"x":27.1,"y":43,"fill":"Control"},{"x":60.9,"y":59,"fill":"Control"},{"x":0,"y":21,"fill":"Control"},{"x":45.2,"y":48.5,"fill":"Control"},{"x":30,"y":21.5,"fill":"Control"},{"x":16.8,"y":46,"fill":"Control"},{"x":20.3,"y":36.9,"fill":"Control"},{"x":26.4,"y":-2.1,"fill":"Control"},{"x":39,"y":36.2,"fill":"Control"},{"x":36.2,"y":41.8,"fill":"Control"},{"x":50.1,"y":31.9,"fill":"Control"},{"x":22.2,"y":52.1,"fill":"Control"},{"x":48.5,"y":35.4,"fill":"Control"},{"x":24.8,"y":53.4,"fill":"Control"},{"x":31.6,"y":26,"fill":"Control"},{"x":37.5,"y":56.9,"fill":"Control"},{"x":59.8,"y":27.4,"fill":"Control"},{"x":54.2,"y":39.9,"fill":"Control"},{"x":45.7,"y":40.2,"fill":"Control"},{"x":59.9,"y":73.2,"fill":"Control"},{"x":56.1,"y":70,"fill":"Control"},{"x":38.1,"y":55.9,"fill":"Control"},{"x":61.2,"y":38.6,"fill":"Control"},{"x":72.9,"y":64.5,"fill":"Control"},{"x":44.5,"y":-3,"fill":"Control"},{"x":45.5,"y":24.5,"fill":"Control"},{"x":37.4,"y":37.2,"fill":"Control"},{"x":60.6,"y":48.4,"fill":"Control"},{"x":48.4,"y":55.3,"fill":"Control"},{"x":39.6,"y":27.1,"fill":"Control"},{"x":34.7,"y":47,"fill":"Control"},{"x":55.7,"y":39.2,"fill":"Control"},{"x":75.7,"y":66.9,"fill":"Control"},{"x":31.5,"y":18.9,"fill":"Control"},{"x":32.9,"y":55.6,"fill":"Control"},{"x":27.2,"y":60.8,"fill":"Control"},{"x":43.4,"y":65.3,"fill":"Control"},{"x":62.5,"y":47.8,"fill":"Control"},{"x":-3.5,"y":24.3,"fill":"Control"},{"x":17.9,"y":19.7,"fill":"Control"},{"x":28.1,"y":28.2,"fill":"Control"},{"x":6.6,"y":39.9,"fill":"Control"},{"x":41.3,"y":41.1,"fill":"Control"},{"x":50.7,"y":56.5,"fill":"Control"},{"x":46.8,"y":44.8,"fill":"Control"},{"x":58.7,"y":75.5,"fill":"Control"},{"x":16.2,"y":11.3,"fill":"Control"},{"x":34.9,"y":27.1,"fill":"Control"},{"x":64,"y":61.4,"fill":"Control"},{"x":37.2,"y":54.5,"fill":"Control"},{"x":47.3,"y":41.6,"fill":"Control"},{"x":33.4,"y":13,"fill":"Control"},{"x":20.8,"y":27.1,"fill":"Treatment"},{"x":38.2,"y":33.6,"fill":"Treatment"},{"x":5,"y":24.1,"fill":"Treatment"},{"x":43.4,"y":44.9,"fill":"Treatment"},{"x":43.5,"y":31.6,"fill":"Treatment"},{"x":5.5,"y":20.9,"fill":"Treatment"},{"x":61.6,"y":71.5,"fill":"Treatment"},{"x":40.4,"y":42,"fill":"Treatment"},{"x":84.7,"y":72.1,"fill":"Treatment"},{"x":45.7,"y":37.2,"fill":"Treatment"},{"x":25.2,"y":37.2,"fill":"Treatment"},{"x":24.5,"y":30.3,"fill":"Treatment"},{"x":51.4,"y":65.1,"fill":"Treatment"},{"x":44.8,"y":64.6,"fill":"Treatment"},{"x":34.6,"y":41.5,"fill":"Treatment"},{"x":45,"y":56.7,"fill":"Treatment"},{"x":58.6,"y":33.7,"fill":"Treatment"},{"x":93.5,"y":83.1,"fill":"Treatment"},{"x":72.5,"y":67.3,"fill":"Treatment"},{"x":25,"y":30.8,"fill":"Treatment"},{"x":42.5,"y":17.4,"fill":"Treatment"},{"x":29.1,"y":45.8,"fill":"Treatment"},{"x":41.4,"y":56.7,"fill":"Treatment"},{"x":20.5,"y":32.6,"fill":"Treatment"},{"x":29.6,"y":35.8,"fill":"Treatment"},{"x":2.9,"y":44.1,"fill":"Treatment"},{"x":68.3,"y":53.3,"fill":"Treatment"},{"x":49.4,"y":49.5,"fill":"Treatment"},{"x":41.5,"y":46.8,"fill":"Treatment"},{"x":77.8,"y":66.7,"fill":"Treatment"},{"x":31.5,"y":19.5,"fill":"Treatment"},{"x":29.6,"y":-5.5,"fill":"Treatment"},{"x":33.9,"y":19.4,"fill":"Treatment"},{"x":51.3,"y":47.5,"fill":"Treatment"},{"x":49.4,"y":40.1,"fill":"Treatment"},{"x":12.2,"y":17.3,"fill":"Treatment"},{"x":9.6,"y":40.3,"fill":"Treatment"},{"x":24.3,"y":30.1,"fill":"Treatment"},{"x":22,"y":36.5,"fill":"Treatment"},{"x":68.4,"y":83.7,"fill":"Treatment"},{"x":43.8,"y":51.6,"fill":"Treatment"},{"x":58.5,"y":51.7,"fill":"Treatment"},{"x":60.2,"y":40.6,"fill":"Treatment"},{"x":29.2,"y":30.8,"fill":"Treatment"},{"x":45.3,"y":41.4,"fill":"Treatment"},{"x":45.8,"y":46,"fill":"Treatment"},{"x":47.7,"y":43.6,"fill":"Treatment"},{"x":25.9,"y":41.9,"fill":"Treatment"},{"x":43.9,"y":27.4,"fill":"Treatment"},{"x":17,"y":8.7,"fill":"Treatment"},{"x":44.6,"y":68.5,"fill":"Treatment"},{"x":21.7,"y":52,"fill":"Treatment"},{"x":35.6,"y":38.5,"fill":"Treatment"},{"x":54.2,"y":73.2,"fill":"Treatment"},{"x":58.8,"y":45.5,"fill":"Treatment"},{"x":49.6,"y":62.8,"fill":"Treatment"},{"x":33.3,"y":47,"fill":"Treatment"},{"x":43.8,"y":57.6,"fill":"Treatment"},{"x":65.3,"y":68.8,"fill":"Treatment"},{"x":41.9,"y":53.9,"fill":"Treatment"},{"x":70,"y":56.5,"fill":"Treatment"},{"x":22.6,"y":18.6,"fill":"Treatment"},{"x":28.9,"y":43.4,"fill":"Treatment"},{"x":23.6,"y":41.7,"fill":"Treatment"},{"x":42.6,"y":25,"fill":"Treatment"},{"x":30.3,"y":52,"fill":"Treatment"},{"x":0.5,"y":25.6,"fill":"Treatment"},{"x":47.9,"y":44.8,"fill":"Treatment"},{"x":18.8,"y":39.3,"fill":"Treatment"},{"x":18,"y":36.4,"fill":"Treatment"},{"x":37.9,"y":50.5,"fill":"Treatment"},{"x":71.5,"y":92.1,"fill":"Treatment"},{"x":38,"y":55.6,"fill":"Treatment"},{"x":40.1,"y":51.8,"fill":"Treatment"},{"x":11.4,"y":21.3,"fill":"Treatment"},{"x":44.2,"y":60,"fill":"Treatment"},{"x":35.3,"y":36.3,"fill":"Treatment"},{"x":13.7,"y":1.2,"fill":"Treatment"},{"x":42.9,"y":30.3,"fill":"Treatment"},{"x":64.1,"y":44.9,"fill":"Treatment"},{"x":61.5,"y":39.6,"fill":"Treatment"},{"x":71.3,"y":60.5,"fill":"Treatment"},{"x":39.4,"y":13.8,"fill":"Treatment"},{"x":39.7,"y":39.2,"fill":"Treatment"},{"x":2.2,"y":5.3,"fill":"Treatment"},{"x":27.5,"y":42.3,"fill":"Treatment"},{"x":28.8,"y":49.4,"fill":"Treatment"},{"x":52.9,"y":45.7,"fill":"Treatment"},{"x":24.2,"y":53.1,"fill":"Treatment"},{"x":60.5,"y":29.5,"fill":"Treatment"},{"x":50.1,"y":15.6,"fill":"Treatment"},{"x":46.1,"y":35.6,"fill":"Treatment"},{"x":41.9,"y":29.2,"fill":"Treatment"},{"x":30.9,"y":38.3,"fill":"Treatment"},{"x":33.8,"y":26.7,"fill":"Treatment"},{"x":47.4,"y":47.3,"fill":"Treatment"},{"x":45.5,"y":26.9,"fill":"Treatment"},{"x":54.9,"y":28.3,"fill":"Treatment"},{"x":61,"y":79.1,"fill":"Treatment"},{"x":60.6,"y":52.5,"fill":"Treatment"},{"x":33.1,"y":32.4,"fill":"Treatment"},{"x":51.5,"y":55.6,"fill":"Treatment"},{"x":66.6,"y":75.6,"fill":"Treatment"},{"x":18.9,"y":47.5,"fill":"Treatment"},{"x":75.5,"y":38.7,"fill":"Treatment"},{"x":35.3,"y":39.3,"fill":"Treatment"},{"x":15.3,"y":22.5,"fill":"Treatment"},{"x":36.7,"y":57.7,"fill":"Treatment"},{"x":52.8,"y":31.4,"fill":"Treatment"},{"x":52.4,"y":37.4,"fill":"Treatment"},{"x":49,"y":61.1,"fill":"Treatment"},{"x":27.1,"y":26.5,"fill":"Treatment"},{"x":19.3,"y":10.4,"fill":"Treatment"},{"x":81.2,"y":67.6,"fill":"Treatment"},{"x":58.5,"y":58.8,"fill":"Treatment"},{"x":16,"y":10.2,"fill":"Treatment"},{"x":40.4,"y":40.4,"fill":"Treatment"},{"x":47.6,"y":50.2,"fill":"Treatment"},{"x":11.6,"y":24.7,"fill":"Treatment"},{"x":61,"y":45.8,"fill":"Treatment"},{"x":43.4,"y":27.2,"fill":"Treatment"},{"x":71.4,"y":63.9,"fill":"Treatment"},{"x":-9.9,"y":0,"fill":"Treatment"},{"x":62.5,"y":63,"fill":"Treatment"},{"x":46.7,"y":37.5,"fill":"Treatment"},{"x":79.7,"y":33.6,"fill":"Treatment"},{"x":36.8,"y":59.9,"fill":"Treatment"},{"x":9.5,"y":36.5,"fill":"Treatment"},{"x":39.9,"y":49.6,"fill":"Treatment"},{"x":38.8,"y":56.8,"fill":"Treatment"},{"x":43.2,"y":23.6,"fill":"Treatment"},{"x":53.9,"y":21.7,"fill":"Treatment"},{"x":23.1,"y":49,"fill":"Treatment"},{"x":50.2,"y":40.4,"fill":"Treatment"},{"x":35.5,"y":30.3,"fill":"Treatment"},{"x":40.7,"y":20.8,"fill":"Treatment"},{"x":50.1,"y":48.6,"fill":"Treatment"},{"x":57.2,"y":49.7,"fill":"Treatment"},{"x":34.3,"y":48.8,"fill":"Treatment"},{"x":28.4,"y":29.3,"fill":"Treatment"},{"x":32.7,"y":17.2,"fill":"Treatment"},{"x":56.9,"y":56.1,"fill":"Treatment"},{"x":14.7,"y":46,"fill":"Treatment"},{"x":38.5,"y":33.3,"fill":"Treatment"},{"x":36,"y":35.2,"fill":"Treatment"},{"x":44.3,"y":37.6,"fill":"Treatment"},{"x":79.1,"y":88.5,"fill":"Treatment"},{"x":40.1,"y":64,"fill":"Treatment"},{"x":40.2,"y":34.2,"fill":"Treatment"},{"x":40.9,"y":36,"fill":"Treatment"}],"code":{"point":"ggplot(df, aes(pre_spend, during_spend, color = group)) +\n  geom_point(alpha = 0.6)"}}

Look at how tightly the two line up. A user who spent a lot last week tends to spend a lot this week too, days before the test ever started. That relationship, measured well before anyone was assigned to Control or Treatment, is exactly what this lesson is going to put to work.

=== step === concept
## Why the ordinary comparison leaves information unused

The most natural way to test Lily's algorithm is to take the 2,000 users in Treatment, take the 2,000 in Control, and compare their average spend during the test week. That is the ordinary difference-in-means test, and there is nothing wrong with it. But it is wasteful, and here is why.

Spend varies enormously from one user to the next. Some people spend \$10 a week, some spend \$80, and that difference has almost nothing to do with which recommendation algorithm they happened to see this week. It is a stable, person-level pattern that was already true last week, and the week before that. An ordinary difference-in-means test cannot tell that stable pattern apart from the treatment effect it is trying to measure. It throws all of it, person-level variation included, into one bucket called noise, and that inflates the standard error of the estimate.

Build Lily's 4,000 users and see how big that noise really is.

```r
# Build Lily's 4,000 users: last week's spend, this week's spend, and the arm each landed in
set.seed(1)
n <- 4000
pre <- rnorm(n, mean = 42, sd = 18)
this_week <- 42 + 0.6 * (pre - 42) + sqrt(1 - 0.6^2) * rnorm(n, 0, 18)
arm <- rep(0:1, each = 2000)
y <- this_week + 1.20 * arm

# The ordinary difference-in-means standard error
raw_se <- sqrt(var(y[arm == 1]) / 2000 + var(y[arm == 0]) / 2000)
round(raw_se, 3)
#> [1] 0.577
```

`pre` is last week's spend for each of the 4,000 users, and `y` is this week's spend, with the \$1.20 lift added only where `arm == 1`, Lily's 2,000 Treatment users. `raw_se` comes out to 0.577: that is how much the estimated lift would bounce around if this same test were rerun on a fresh batch of 4,000 users. A \$1.20 true lift against a standard error of 0.577 is detectable, but not by a wide margin. Anything that shrinks 0.577 without changing what the estimate is measuring is worth having.

=== step === concept
## What makes a covariate safe to subtract: timing, not strength
::prose-only reasons over the cover's pre-during relationship; no new picture needed, the timing argument is the point

Before going further, there is a question worth settling. Is it even safe to use last week's spend this way? Could mixing in a number that was not part of the experiment somehow bias the result?

The answer turns on one fact: last week's spend was fixed before Lily's test even started, and before any user was assigned to Control or Treatment. Random assignment happened this week. `pre` describes something that happened last week. So whatever value `pre` holds for a given user, it cannot be a consequence of which arm that user landed in. It came first.

That single fact, that `pre` was measured before assignment, is what makes it safe to subtract from the outcome. It does not matter how strongly `pre` correlates with this week's spend, strongly or weakly, as long as the treatment itself could not have reached back in time and changed it. A quantity assignment cannot influence can be removed from the outcome without adding any bias, only removing some of the noise sitting around the true effect. How much noise it removes is a separate question, and that is where the strength of the relationship you saw in the scatter plot starts to matter.

=== step === concept
## The CUPED adjustment: subtracting out the predictable part

So here is the idea behind CUPED, short for Controlled-experiment Using Pre-Experiment Data. Since `pre` predicts part of `y`, subtract that predictable part out of `y`, and run the comparison on what is left over.

The part of `y` that `pre` predicts is the slope of the straight line that best fits the two together. That slope has a name, theta, written \(\theta\), and it is computed the same way any regression slope is: the covariance between the two, divided by the variance of the one you are adjusting for.

\[
\theta = \frac{\text{cov}(y, \text{pre})}{\text{var}(\text{pre})}
\]

Once you have theta, the CUPED-adjusted outcome, call it `yc`, is this week's spend minus theta times how far a user's `pre` sits from the average `pre`.

\[
y_c = y - \theta \, (\text{pre} - \overline{\text{pre}})
\]

Look at the fitted line through Lily's own users below. Its slope is exactly theta.

::widget chart-plotter {"x":"pre_spend","y":"during_spend","geoms":["point"],"data":[{"x":31.4,"y":24,"fill":"Control"},{"x":53.6,"y":45.8,"fill":"Control"},{"x":45.8,"y":35.5,"fill":"Control"},{"x":29.7,"y":34.7,"fill":"Control"},{"x":48.2,"y":40.9,"fill":"Control"},{"x":-11.5,"y":-11.4,"fill":"Control"},{"x":27.4,"y":20.5,"fill":"Control"},{"x":41.1,"y":37.4,"fill":"Control"},{"x":25.1,"y":11.4,"fill":"Control"},{"x":13.4,"y":9.1,"fill":"Control"},{"x":31.7,"y":23.8,"fill":"Control"},{"x":27.3,"y":36.1,"fill":"Control"},{"x":48.1,"y":24.9,"fill":"Control"},{"x":57.3,"y":45.4,"fill":"Control"},{"x":41,"y":65.8,"fill":"Control"},{"x":59.1,"y":49.1,"fill":"Control"},{"x":54.2,"y":44.8,"fill":"Control"},{"x":61.4,"y":69.7,"fill":"Control"},{"x":40.7,"y":32.8,"fill":"Control"},{"x":48.5,"y":52.9,"fill":"Control"},{"x":35.7,"y":42.8,"fill":"Control"},{"x":34.9,"y":35.5,"fill":"Control"},{"x":29.9,"y":41,"fill":"Control"},{"x":51,"y":66.6,"fill":"Control"},{"x":58.5,"y":60.3,"fill":"Control"},{"x":84.3,"y":73.1,"fill":"Control"},{"x":71.2,"y":54.7,"fill":"Control"},{"x":48.4,"y":15.3,"fill":"Control"},{"x":34.1,"y":45.4,"fill":"Control"},{"x":62,"y":62.3,"fill":"Control"},{"x":39.5,"y":55.3,"fill":"Control"},{"x":58.1,"y":44.7,"fill":"Control"},{"x":-11.9,"y":-5.3,"fill":"Control"},{"x":22.4,"y":13.8,"fill":"Control"},{"x":53.9,"y":48.3,"fill":"Control"},{"x":56.7,"y":30.3,"fill":"Control"},{"x":50.2,"y":37.8,"fill":"Control"},{"x":16.7,"y":34.6,"fill":"Control"},{"x":34.9,"y":57.9,"fill":"Control"},{"x":18.8,"y":24,"fill":"Control"},{"x":30.6,"y":22.9,"fill":"Control"},{"x":45.5,"y":34.2,"fill":"Control"},{"x":42.8,"y":37.1,"fill":"Control"},{"x":63,"y":58.9,"fill":"Control"},{"x":76.7,"y":48.9,"fill":"Control"},{"x":28.6,"y":40.2,"fill":"Control"},{"x":26.4,"y":24.3,"fill":"Control"},{"x":46.4,"y":42.5,"fill":"Control"},{"x":45,"y":48.4,"fill":"Control"},{"x":56.3,"y":46.8,"fill":"Control"},{"x":55.7,"y":52.9,"fill":"Control"},{"x":39.8,"y":38.7,"fill":"Control"},{"x":47.5,"y":33.2,"fill":"Control"},{"x":21,"y":32.6,"fill":"Control"},{"x":37.4,"y":72.1,"fill":"Control"},{"x":73.6,"y":47.6,"fill":"Control"},{"x":39.4,"y":44.5,"fill":"Control"},{"x":61.8,"y":52.9,"fill":"Control"},{"x":52.7,"y":41.9,"fill":"Control"},{"x":10.9,"y":26.8,"fill":"Control"},{"x":54.1,"y":42,"fill":"Control"},{"x":20.3,"y":30.1,"fill":"Control"},{"x":30.4,"y":56.7,"fill":"Control"},{"x":11.7,"y":-8.1,"fill":"Control"},{"x":35.9,"y":43.3,"fill":"Control"},{"x":27.3,"y":29.1,"fill":"Control"},{"x":38,"y":27.3,"fill":"Control"},{"x":56.1,"y":38.8,"fill":"Control"},{"x":59.6,"y":47.8,"fill":"Control"},{"x":37.8,"y":47,"fill":"Control"},{"x":28.8,"y":37.6,"fill":"Control"},{"x":40.5,"y":47.9,"fill":"Control"},{"x":48.3,"y":38.2,"fill":"Control"},{"x":-2.5,"y":8.5,"fill":"Control"},{"x":22.9,"y":24.8,"fill":"Control"},{"x":33.2,"y":24.1,"fill":"Control"},{"x":7,"y":8.9,"fill":"Control"},{"x":37.8,"y":57.3,"fill":"Control"},{"x":36.6,"y":47.7,"fill":"Control"},{"x":22.2,"y":54.6,"fill":"Control"},{"x":46.1,"y":33.8,"fill":"Control"},{"x":97,"y":51.6,"fill":"Control"},{"x":42.1,"y":45.7,"fill":"Control"},{"x":36.4,"y":41,"fill":"Control"},{"x":53.4,"y":44.4,"fill":"Control"},{"x":30.2,"y":22.4,"fill":"Control"},{"x":6.4,"y":35.6,"fill":"Control"},{"x":30.5,"y":26.6,"fill":"Control"},{"x":39.3,"y":39.7,"fill":"Control"},{"x":42.6,"y":38.6,"fill":"Control"},{"x":16.8,"y":44.4,"fill":"Control"},{"x":14.6,"y":13.9,"fill":"Control"},{"x":44.7,"y":71.1,"fill":"Control"},{"x":23.8,"y":12.9,"fill":"Control"},{"x":-15.8,"y":20.5,"fill":"Control"},{"x":49.3,"y":26,"fill":"Control"},{"x":22.9,"y":27,"fill":"Control"},{"x":37.5,"y":36.9,"fill":"Control"},{"x":27.1,"y":43,"fill":"Control"},{"x":60.9,"y":59,"fill":"Control"},{"x":0,"y":21,"fill":"Control"},{"x":45.2,"y":48.5,"fill":"Control"},{"x":30,"y":21.5,"fill":"Control"},{"x":16.8,"y":46,"fill":"Control"},{"x":20.3,"y":36.9,"fill":"Control"},{"x":26.4,"y":-2.1,"fill":"Control"},{"x":39,"y":36.2,"fill":"Control"},{"x":36.2,"y":41.8,"fill":"Control"},{"x":50.1,"y":31.9,"fill":"Control"},{"x":22.2,"y":52.1,"fill":"Control"},{"x":48.5,"y":35.4,"fill":"Control"},{"x":24.8,"y":53.4,"fill":"Control"},{"x":31.6,"y":26,"fill":"Control"},{"x":37.5,"y":56.9,"fill":"Control"},{"x":59.8,"y":27.4,"fill":"Control"},{"x":54.2,"y":39.9,"fill":"Control"},{"x":45.7,"y":40.2,"fill":"Control"},{"x":59.9,"y":73.2,"fill":"Control"},{"x":56.1,"y":70,"fill":"Control"},{"x":38.1,"y":55.9,"fill":"Control"},{"x":61.2,"y":38.6,"fill":"Control"},{"x":72.9,"y":64.5,"fill":"Control"},{"x":44.5,"y":-3,"fill":"Control"},{"x":45.5,"y":24.5,"fill":"Control"},{"x":37.4,"y":37.2,"fill":"Control"},{"x":60.6,"y":48.4,"fill":"Control"},{"x":48.4,"y":55.3,"fill":"Control"},{"x":39.6,"y":27.1,"fill":"Control"},{"x":34.7,"y":47,"fill":"Control"},{"x":55.7,"y":39.2,"fill":"Control"},{"x":75.7,"y":66.9,"fill":"Control"},{"x":31.5,"y":18.9,"fill":"Control"},{"x":32.9,"y":55.6,"fill":"Control"},{"x":27.2,"y":60.8,"fill":"Control"},{"x":43.4,"y":65.3,"fill":"Control"},{"x":62.5,"y":47.8,"fill":"Control"},{"x":-3.5,"y":24.3,"fill":"Control"},{"x":17.9,"y":19.7,"fill":"Control"},{"x":28.1,"y":28.2,"fill":"Control"},{"x":6.6,"y":39.9,"fill":"Control"},{"x":41.3,"y":41.1,"fill":"Control"},{"x":50.7,"y":56.5,"fill":"Control"},{"x":46.8,"y":44.8,"fill":"Control"},{"x":58.7,"y":75.5,"fill":"Control"},{"x":16.2,"y":11.3,"fill":"Control"},{"x":34.9,"y":27.1,"fill":"Control"},{"x":64,"y":61.4,"fill":"Control"},{"x":37.2,"y":54.5,"fill":"Control"},{"x":47.3,"y":41.6,"fill":"Control"},{"x":33.4,"y":13,"fill":"Control"},{"x":20.8,"y":27.1,"fill":"Treatment"},{"x":38.2,"y":33.6,"fill":"Treatment"},{"x":5,"y":24.1,"fill":"Treatment"},{"x":43.4,"y":44.9,"fill":"Treatment"},{"x":43.5,"y":31.6,"fill":"Treatment"},{"x":5.5,"y":20.9,"fill":"Treatment"},{"x":61.6,"y":71.5,"fill":"Treatment"},{"x":40.4,"y":42,"fill":"Treatment"},{"x":84.7,"y":72.1,"fill":"Treatment"},{"x":45.7,"y":37.2,"fill":"Treatment"},{"x":25.2,"y":37.2,"fill":"Treatment"},{"x":24.5,"y":30.3,"fill":"Treatment"},{"x":51.4,"y":65.1,"fill":"Treatment"},{"x":44.8,"y":64.6,"fill":"Treatment"},{"x":34.6,"y":41.5,"fill":"Treatment"},{"x":45,"y":56.7,"fill":"Treatment"},{"x":58.6,"y":33.7,"fill":"Treatment"},{"x":93.5,"y":83.1,"fill":"Treatment"},{"x":72.5,"y":67.3,"fill":"Treatment"},{"x":25,"y":30.8,"fill":"Treatment"},{"x":42.5,"y":17.4,"fill":"Treatment"},{"x":29.1,"y":45.8,"fill":"Treatment"},{"x":41.4,"y":56.7,"fill":"Treatment"},{"x":20.5,"y":32.6,"fill":"Treatment"},{"x":29.6,"y":35.8,"fill":"Treatment"},{"x":2.9,"y":44.1,"fill":"Treatment"},{"x":68.3,"y":53.3,"fill":"Treatment"},{"x":49.4,"y":49.5,"fill":"Treatment"},{"x":41.5,"y":46.8,"fill":"Treatment"},{"x":77.8,"y":66.7,"fill":"Treatment"},{"x":31.5,"y":19.5,"fill":"Treatment"},{"x":29.6,"y":-5.5,"fill":"Treatment"},{"x":33.9,"y":19.4,"fill":"Treatment"},{"x":51.3,"y":47.5,"fill":"Treatment"},{"x":49.4,"y":40.1,"fill":"Treatment"},{"x":12.2,"y":17.3,"fill":"Treatment"},{"x":9.6,"y":40.3,"fill":"Treatment"},{"x":24.3,"y":30.1,"fill":"Treatment"},{"x":22,"y":36.5,"fill":"Treatment"},{"x":68.4,"y":83.7,"fill":"Treatment"},{"x":43.8,"y":51.6,"fill":"Treatment"},{"x":58.5,"y":51.7,"fill":"Treatment"},{"x":60.2,"y":40.6,"fill":"Treatment"},{"x":29.2,"y":30.8,"fill":"Treatment"},{"x":45.3,"y":41.4,"fill":"Treatment"},{"x":45.8,"y":46,"fill":"Treatment"},{"x":47.7,"y":43.6,"fill":"Treatment"},{"x":25.9,"y":41.9,"fill":"Treatment"},{"x":43.9,"y":27.4,"fill":"Treatment"},{"x":17,"y":8.7,"fill":"Treatment"},{"x":44.6,"y":68.5,"fill":"Treatment"},{"x":21.7,"y":52,"fill":"Treatment"},{"x":35.6,"y":38.5,"fill":"Treatment"},{"x":54.2,"y":73.2,"fill":"Treatment"},{"x":58.8,"y":45.5,"fill":"Treatment"},{"x":49.6,"y":62.8,"fill":"Treatment"},{"x":33.3,"y":47,"fill":"Treatment"},{"x":43.8,"y":57.6,"fill":"Treatment"},{"x":65.3,"y":68.8,"fill":"Treatment"},{"x":41.9,"y":53.9,"fill":"Treatment"},{"x":70,"y":56.5,"fill":"Treatment"},{"x":22.6,"y":18.6,"fill":"Treatment"},{"x":28.9,"y":43.4,"fill":"Treatment"},{"x":23.6,"y":41.7,"fill":"Treatment"},{"x":42.6,"y":25,"fill":"Treatment"},{"x":30.3,"y":52,"fill":"Treatment"},{"x":0.5,"y":25.6,"fill":"Treatment"},{"x":47.9,"y":44.8,"fill":"Treatment"},{"x":18.8,"y":39.3,"fill":"Treatment"},{"x":18,"y":36.4,"fill":"Treatment"},{"x":37.9,"y":50.5,"fill":"Treatment"},{"x":71.5,"y":92.1,"fill":"Treatment"},{"x":38,"y":55.6,"fill":"Treatment"},{"x":40.1,"y":51.8,"fill":"Treatment"},{"x":11.4,"y":21.3,"fill":"Treatment"},{"x":44.2,"y":60,"fill":"Treatment"},{"x":35.3,"y":36.3,"fill":"Treatment"},{"x":13.7,"y":1.2,"fill":"Treatment"},{"x":42.9,"y":30.3,"fill":"Treatment"},{"x":64.1,"y":44.9,"fill":"Treatment"},{"x":61.5,"y":39.6,"fill":"Treatment"},{"x":71.3,"y":60.5,"fill":"Treatment"},{"x":39.4,"y":13.8,"fill":"Treatment"},{"x":39.7,"y":39.2,"fill":"Treatment"},{"x":2.2,"y":5.3,"fill":"Treatment"},{"x":27.5,"y":42.3,"fill":"Treatment"},{"x":28.8,"y":49.4,"fill":"Treatment"},{"x":52.9,"y":45.7,"fill":"Treatment"},{"x":24.2,"y":53.1,"fill":"Treatment"},{"x":60.5,"y":29.5,"fill":"Treatment"},{"x":50.1,"y":15.6,"fill":"Treatment"},{"x":46.1,"y":35.6,"fill":"Treatment"},{"x":41.9,"y":29.2,"fill":"Treatment"},{"x":30.9,"y":38.3,"fill":"Treatment"},{"x":33.8,"y":26.7,"fill":"Treatment"},{"x":47.4,"y":47.3,"fill":"Treatment"},{"x":45.5,"y":26.9,"fill":"Treatment"},{"x":54.9,"y":28.3,"fill":"Treatment"},{"x":61,"y":79.1,"fill":"Treatment"},{"x":60.6,"y":52.5,"fill":"Treatment"},{"x":33.1,"y":32.4,"fill":"Treatment"},{"x":51.5,"y":55.6,"fill":"Treatment"},{"x":66.6,"y":75.6,"fill":"Treatment"},{"x":18.9,"y":47.5,"fill":"Treatment"},{"x":75.5,"y":38.7,"fill":"Treatment"},{"x":35.3,"y":39.3,"fill":"Treatment"},{"x":15.3,"y":22.5,"fill":"Treatment"},{"x":36.7,"y":57.7,"fill":"Treatment"},{"x":52.8,"y":31.4,"fill":"Treatment"},{"x":52.4,"y":37.4,"fill":"Treatment"},{"x":49,"y":61.1,"fill":"Treatment"},{"x":27.1,"y":26.5,"fill":"Treatment"},{"x":19.3,"y":10.4,"fill":"Treatment"},{"x":81.2,"y":67.6,"fill":"Treatment"},{"x":58.5,"y":58.8,"fill":"Treatment"},{"x":16,"y":10.2,"fill":"Treatment"},{"x":40.4,"y":40.4,"fill":"Treatment"},{"x":47.6,"y":50.2,"fill":"Treatment"},{"x":11.6,"y":24.7,"fill":"Treatment"},{"x":61,"y":45.8,"fill":"Treatment"},{"x":43.4,"y":27.2,"fill":"Treatment"},{"x":71.4,"y":63.9,"fill":"Treatment"},{"x":-9.9,"y":0,"fill":"Treatment"},{"x":62.5,"y":63,"fill":"Treatment"},{"x":46.7,"y":37.5,"fill":"Treatment"},{"x":79.7,"y":33.6,"fill":"Treatment"},{"x":36.8,"y":59.9,"fill":"Treatment"},{"x":9.5,"y":36.5,"fill":"Treatment"},{"x":39.9,"y":49.6,"fill":"Treatment"},{"x":38.8,"y":56.8,"fill":"Treatment"},{"x":43.2,"y":23.6,"fill":"Treatment"},{"x":53.9,"y":21.7,"fill":"Treatment"},{"x":23.1,"y":49,"fill":"Treatment"},{"x":50.2,"y":40.4,"fill":"Treatment"},{"x":35.5,"y":30.3,"fill":"Treatment"},{"x":40.7,"y":20.8,"fill":"Treatment"},{"x":50.1,"y":48.6,"fill":"Treatment"},{"x":57.2,"y":49.7,"fill":"Treatment"},{"x":34.3,"y":48.8,"fill":"Treatment"},{"x":28.4,"y":29.3,"fill":"Treatment"},{"x":32.7,"y":17.2,"fill":"Treatment"},{"x":56.9,"y":56.1,"fill":"Treatment"},{"x":14.7,"y":46,"fill":"Treatment"},{"x":38.5,"y":33.3,"fill":"Treatment"},{"x":36,"y":35.2,"fill":"Treatment"},{"x":44.3,"y":37.6,"fill":"Treatment"},{"x":79.1,"y":88.5,"fill":"Treatment"},{"x":40.1,"y":64,"fill":"Treatment"},{"x":40.2,"y":34.2,"fill":"Treatment"},{"x":40.9,"y":36,"fill":"Treatment"}],"code":{"point":"ggplot(df, aes(pre_spend, during_spend, color = group)) +\n  geom_point(alpha = 0.4) +\n  geom_smooth(aes(group = 1), method = \"lm\", se = FALSE, color = \"black\")"}}

Now compute theta and the adjusted outcome on Lily's actual numbers.

```r
# Regress last week's spend out of this week's: theta is the slope, yc is what is left over
theta <- cov(y, pre) / var(pre)
round(theta, 3)
#> [1] 0.598

yc <- y - theta * (pre - mean(pre))
cuped_se <- sqrt(var(yc[arm == 1]) / 2000 + var(yc[arm == 0]) / 2000)
round(cuped_se, 3)
#> [1] 0.456
```

Theta comes out to 0.598: for every extra dollar a user spent last week, this week's spend tends to run about 60 cents higher, all else equal. Subtracting theta times each user's distance from the average `pre` removes exactly that predictable part, leaving `yc` holding the treatment effect plus whatever this week's spend does that last week's number could not have told you.

`yc` keeps the same expected lift as `y`. Random assignment means `pre` has the same distribution in Control and in Treatment, so subtracting theta times a user's distance from the average `pre` shifts both arms' averages by the same amount, zero on average. The difference between the two arms, the thing you are actually trying to estimate, does not move. Only the spread around it shrinks. Notice the standard error on `yc`: 0.456, already well below the 0.577 the ordinary comparison gave you.

=== step === widget
## Watching the confidence interval shrink as the correlation rises

You just watched theta shrink the standard error from 0.577 to 0.456 at Lily's own correlation. Here is the same effect in general, with the correlation itself as the thing you move.

::widget cuped-variance {}

The widget starts on Moderate (0.6), almost exactly Lily's own correlation. At that setting, the raw 95% interval and the CUPED interval sit side by side, and the CUPED one is visibly the shorter of the two. Switch to Weak (0.3) and the shrink becomes barely noticeable. Switch to Strong (0.85) and the CUPED interval shrinks to about half the width of the raw one. The stronger the pre-period correlation, the more of the raw variance CUPED can regress away, and none of it comes at the cost of bias.

=== step === quiz
## Quick check: reading the CI-shrink factor

Suppose a pre-period covariate correlates with its outcome at 0.6, the same correlation the widget's Moderate setting just showed you. What is the CI-shrink factor, the number you multiply the raw standard error by to get the CUPED-adjusted one?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- 0.36, since that is 1 minus 0.6 squared ::no
- 0.8, since the square root of 1 minus 0.6 squared is the square root of 0.64 ::ok Right. That 0.8 is what you multiply the raw standard error by to get the CUPED-adjusted one.
- 0.6, the correlation itself ::no 0.6 is the correlation, not the shrink factor, and 0.36 is 1 minus the squared correlation, the fraction of variance CUPED removes, not what you multiply the standard error by. The shrink factor is the square root of what is left over: the square root of 1 minus 0.6 squared, which is the square root of 0.64, which is 0.8.

=== step === concept
## Reading the variance cut as sample size bought for free

A shrink factor of 0.8 means the CUPED standard error is 0.8 times the raw one. Squaring that tells you how much of the raw variance is left: 0.8 squared is 0.64, so 36% of the variance is gone. Removing variance is the same thing an ordinary test gets from collecting more data, so that 36% cut converts directly into an equivalent sample size. Divide 4,000 by what is left, 1 minus 0.36, and you get 6,250. A correlation of 0.6 buys a test the same precision an ordinary difference-in-means test would need 6,250 users to reach, with not one extra user recruited.

Check that against Lily's own real numbers.

```r
# The CUPED standard error relative to the raw one, and the equivalent sample size it buys
ratio <- cuped_se / raw_se
round(ratio, 3)
#> [1] 0.791

equivalent_n <- 4000 / (1 - cor(pre, y)^2)
round(equivalent_n)
#> [1] 6387
```

Lily's own correlation came out at 0.611, not exactly 0.6, so her real numbers land close to the formula's answer rather than exactly on it: a ratio of 0.791, and an equivalent sample size of about 6,387. Either way you look at it, one pre-period number bought Lily's test the sensitivity of a test about 60% larger, at no extra cost.

=== step === concept
## When CUPED buys nothing

CUPED's variance cut is not free in every test, and it is worth knowing exactly when it disappears or turns risky.

The first way it disappears: the pre-period covariate has no real relationship with the outcome. That happens, for instance, with a brand-new user who has no history before the test at all. There is simply nothing in last week to regress out. Rebuild Lily's test with a pre-period that carries no information and watch what happens to the two standard errors.

```r
# Rebuild Lily's test with a pre-period that carries no information at all
set.seed(1)
pre0 <- rnorm(4000, mean = 42, sd = 18)
y0 <- 42 + rnorm(4000, 0, 18) + 1.20 * arm

raw_se0 <- sqrt(var(y0[arm == 1]) / 2000 + var(y0[arm == 0]) / 2000)
round(raw_se0, 3)
#> [1] 0.57

theta0 <- cov(y0, pre0) / var(pre0)
yc0 <- y0 - theta0 * (pre0 - mean(pre0))
cuped_se0 <- sqrt(var(yc0[arm == 1]) / 2000 + var(yc0[arm == 0]) / 2000)
round(cuped_se0, 3)
#> [1] 0.57
```

`pre0` and `y0` do not correlate at all here, by construction. `raw_se0` and `cuped_se0` come out identical, 0.57 either way. Theta still gets computed, but since `pre0` has nothing to teach you about `y0`, subtracting theta times it removes nothing. The correlation did all the work in every earlier example. With none of it, CUPED costs you nothing extra, but it buys you nothing either.

The second way CUPED turns risky has nothing to do with the strength of the correlation and everything to do with timing. Go back to what made `pre` safe to subtract in the first place: it had to be fixed before random assignment happened. If the pre-period window creeps forward, so that part of it overlaps the test itself, or a period users could already react to, that covariate is no longer guaranteed independent of treatment. Subtracting it can then pull in some of the treatment effect itself, and the adjustment stops being unbiased. A correlation that looks strong is not, on its own, a reason to trust a covariate. It has to be measured before assignment first.

=== step === quiz
## Quick check: picking a safe, useful pre period covariate

Lily is choosing a pre-period covariate for her next test, this one on a brand-new feature. Three candidates are on the table. Which one is both safe to use in CUPED and actually useful?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Each user's total spend in the four weeks before the test started ::ok Right. Spend from before the test is both safe, since it was fixed long before assignment, and useful, since it correlates with the outcome, exactly like Lily's own pre-period number.
- Whether each user opened the in-app announcement that went out the day the feature launched ::no
- Each user's account ID number, assigned when they signed up ::no Account ID is measured before assignment, so it is safe, but it has no relationship with spend, so it buys nothing. The announcement went out the day the feature launched, around the same time users were assigned to an arm, so using it risks pulling treatment's own effect into the adjustment. Spend from the four weeks before the test is both safe and useful.

=== step === tryit
## Your turn: compute the CUPED cut for a new correlation

Every example so far used Lily's own pre-period number, correlated with this week's spend at about 0.6. Rebuild the same test with a weaker pre-period signal, correlated at 0.4 instead, and see how much smaller a cut that buys.

Run this first. It builds `pre2` and `y2`, the same construction as before, with the correlation brought down to 0.4.

```r
# Rebuild the test with a weaker pre-period signal, correlated at 0.4 instead of 0.6
set.seed(1)
pre2 <- rnorm(4000, mean = 42, sd = 18)
this_week2 <- 42 + 0.4 * (pre2 - 42) + sqrt(1 - 0.4^2) * rnorm(4000, 0, 18)
y2 <- this_week2 + 1.20 * arm
```

Now compute the CUPED adjustment yourself. Using `pre2`, `y2`, and `arm` (still 2,000 per arm, from the top of this lesson), compute `theta2`, the adjusted outcome `yc2`, and both standard errors, `raw_se2` and `cuped_se2`.

```r
# pre2, y2 and arm hold the weaker-signal test.
# Compute theta2 = cov(y2, pre2) / var(pre2), then yc2 = y2 - theta2 * (pre2 - mean(pre2)).
# Then compute raw_se2 from y2 and cuped_se2 from yc2, the same way raw_se
# and cuped_se were computed earlier. Four lines. Press Check when you have them.
```
::check {"regex": "cov[(]y2,\\s*pre2[)]\\s*/\\s*var[(]pre2[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: theta2 comes out to about 0.398, close to the 0.4 the correlation was set to. raw_se2 is about 0.573 and cuped_se2 about 0.523, a ratio of 0.912, close to the square root of 1 minus 0.4 squared, 0.917. A weaker signal still buys a cut, just a smaller one.", "no": "theta2 <- cov(y2, pre2) / var(pre2), then yc2 <- y2 - theta2 * (pre2 - mean(pre2)). raw_se2 and cuped_se2 follow the same sqrt(var(...[arm == 1]) / 2000 + var(...[arm == 0]) / 2000) pattern as raw_se and cuped_se."}
::solution
```r
# Compute theta2, the adjusted outcome yc2, and both standard errors
theta2 <- cov(y2, pre2) / var(pre2)
round(theta2, 3)
#> [1] 0.398

yc2 <- y2 - theta2 * (pre2 - mean(pre2))
raw_se2 <- sqrt(var(y2[arm == 1]) / 2000 + var(y2[arm == 0]) / 2000)
cuped_se2 <- sqrt(var(yc2[arm == 1]) / 2000 + var(yc2[arm == 0]) / 2000)
round(raw_se2, 3)
#> [1] 0.573
round(cuped_se2, 3)
#> [1] 0.523
```

A correlation of 0.4 instead of 0.6 buys a shrink factor of about 0.917 instead of 0.8, a smaller but still real cut. Converted to sample size, that is 4,000 divided by 1 minus 0.4 squared, about 4,762 users' worth of precision instead of 6,250. Weaker signal, smaller free lunch, but still a free lunch.

=== step === concept
## References

- Deng, A., Xu, Y., Kohavi, R., and Walker, T. (2013). [Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data](https://doi.org/10.1145/2433396.2433413). WSDM 2013. The paper that introduced CUPED.
- Xie, H. and Aurisset, J. (2016). [Improving the Sensitivity of Online Controlled Experiments: Case Studies at Netflix](https://doi.org/10.1145/2939672.2939733). KDD 2016. CUPED applied at scale, with real variance-reduction numbers.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers CUPED alongside other variance-reduction techniques.
- Lin, W. (2013). [Agnostic Notes on Regression Adjustments to Experimental Data: Reexamining Freedman's Critique](https://doi.org/10.1214/12-AOAS583). Annals of Applied Statistics, 7(1), 295-318. The general theory behind why a pre-period regression adjustment stays unbiased.

=== step === complete
## What pre period data buys an experiment, and what it does not

You now have the whole arc, start to finish. Lily's ordinary difference-in-means test on 4,000 users had a standard error of 0.577, mostly inflated by stable, person-level spending differences that had nothing to do with her recommendation algorithm. Last week's spend for those same users, measured before anyone was assigned to an arm, correlated with this week's spend at 0.611. CUPED turned that correlation into theta, 0.598, the slope predicting how much of this week's spend last week's number already explains. Subtracting theta times each user's distance from the average pre-period spend left a standard error of 0.456 instead, with no bias added, because random assignment guarantees last week's number cannot carry any trace of this week's treatment.

A correlation around 0.6 converts into a shrink factor around 0.8, a variance cut around 36%, the same precision gain as running the ordinary test on 6,250 users instead of 4,000. That cut shrinks as the correlation weakens, and vanishes entirely at a correlation of zero. And it only ever stays unbiased if the covariate was fixed before assignment; let it creep into the rollout window, and you risk pulling the treatment effect itself into the adjustment.

The next time someone hands you an A/B test result with a standard error that looks too wide to trust, the first question worth asking is not for more users. It is whether you already have a number, measured before the test began, that already predicts the outcome. One thing worth keeping in mind for later: when a user has no pre-period history to speak of, a model's own prediction can stand in for that missing pre-period number instead.
