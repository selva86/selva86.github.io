---
title: "Long-Term Effects Lesson 3: Surrogate Metrics and the Surrogate Index"
catalog_blurb: "How a 30-day signal can estimate a 12-month business result, and where it fails."
description: "Northstar Fitness builds a surrogate index from a 30-day signal, estimates a $44.92 effect that misses the true $63.26, and fixes it with a second signal."
keywords: "surrogate metric, surrogate index, long-term outcome, short-term signal, treatment effect, A/B testing, linear regression, R-squared, surrogacy condition, comparability condition"
post_type: "LESSON"
curriculum_id: "3.90.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "3"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Long-Term-Holdouts.html"
course_prev: "Novelty-and-Primacy-Effects.html"
---

=== step === cover
## Surrogate Metrics and the Surrogate Index

Today let's understand how a result that is months away can be estimated from a signal you can already see in weeks.

Northstar Fitness, a subscription workout app, is redesigning how a new user first picks a workout. The new picker also nudges each new user to invite a friend to work out with them. Northstar wants to know if this change raises how much a user ends up paying over their first 12 months, but waiting 12 months to find out is too slow for a decision that has to be made now.

Here is what Northstar already has going for it. Out of 400 users who joined in the past, it knows two things about each one: how many workouts they logged in their first 30 days, and the actual revenue each one brought in over the following 12 months.

Plot each of those 400 users' 30-day workout count against their 12-month revenue, and the two numbers already move together closely.

::widget correlation-heatmap {"vars":["workouts_30d","revenue_12mo"],"data":{"workouts_30d":[14,8,11,12,11,9,14,9,16,9,14,17,5,14,13,12,11,13,7,9,4,15,11,10,8,12,12,6,11,12,13,8,11,19,19,12,7,8,14,10,10,7,14,12,10,10,12,10,13,9,10,9,15,11,10,14,10,6,6,12,12,15,6,12,11,7,11,10,7,9,6,9,9,6,12,14,8,12,14,6,12,17,13,13,6,9,7,8,9,10,10,9,10,8,8,4,15,22,9,6,8,8,15,10,6,10,13,14,6,6,8,9,9,7,15,8,12,6,9,8,14,6,6,5,8,14,9,6,14,13,12,14,10,12,9,12,4,8,14,10,6,11,9,10,8,11,10,9,5,6,7,13,9,8,12,15,5,11,11,15,10,3,9,6,15,11,6,9,6,12,5,11,10,9,14,9,5,14,13,9,12,5,11,9,7,13,19,8,14,9,10,7,10,6,13,5,9,9,7,6,7,6,6,6,8,8,8,10,14,6,4,8,7,9,21,7,11,8,14,11,6,8,12,7,8,12,10,11,17,14,9,17,11,13,18,9,8,9,8,8,9,6,9,11,13,6,8,10,11,11,9,9,7,10,6,11,6,10,9,15,7,11,9,5,12,8,7,9,8,12,9,6,8,9,12,8,6,10,6,4,15,9,10,11,11,8,10,13,12,11,8,11,11,8,12,9,10,15,14,9,11,13,10,14,9,12,9,5,6,6,17,6,11,9,10,5,11,14,12,11,9,11,8,9,13,11,10,9,12,14,7,6,8,6,10,10,5,7,4,7,4,3,10,11,22,10,8,12,10,8,11,10,9,16,8,8,5,8,13,12,11,9,10,12,12,6,13,8,11,9,9,11,5,2,8,10,8,15,12,19,7,16,6,6,9,15,14,5,7,10,8,9,11,5,8,9,10,11,9,15],"revenue_12mo":[263.41,226.43,258.36,255.44,213.13,289.19,339.74,194.8,308.58,252.29,287.53,398.06,156.85,312.35,201.37,275.41,197.5,298.92,157,240.75,171.47,321.48,225.98,256.33,183.7,295.03,266.16,216.54,320.56,248.14,314.54,277.86,275.41,410.94,445.37,263.92,160.5,228.22,329.63,281.3,298.75,211.06,300.4,325.97,169.67,214.88,304.7,188.09,296.35,219.8,222.37,228.96,339.52,251.52,224.63,316.05,325.57,191.52,175.56,379,306.77,324.1,175.34,274.15,276.32,157.84,324.37,319.36,223.19,215.02,163.06,164.24,183.1,135.34,256.55,378.44,201.55,295.6,301.22,271.98,291.3,408.16,303.23,344.65,166.66,246.89,240.66,199.63,269.42,245,255.75,256.89,267.36,222.58,191.71,155.13,436.41,419.07,247.93,279.78,211.87,279.97,263.89,265.74,183.29,188.15,274.9,293.36,154.56,149.25,199.57,258.97,232.69,198.22,263.77,234.96,274.56,172.63,254.09,312.65,294.32,200.02,264.25,212,235.08,356.28,292.76,142.61,314.4,297.15,263.94,262.83,165.74,308.4,184.74,325.51,180.79,160.11,267.63,307.72,191.62,188.4,336.9,290.18,220.36,326.33,299.63,261.81,128.91,156.16,235.95,272.94,221.43,193.08,176.08,388.61,217.26,223.44,267.88,267.93,273.15,113.35,289.26,234.66,237.51,244.06,144.88,221.15,180.32,220.97,203.66,284.32,308.55,189.31,300.5,256.52,179.7,263.94,283.8,266.07,211.3,193.72,186.75,217.56,250.89,246.3,344.8,189.01,257.19,249.67,216.89,226.21,257.65,151.41,277.54,156.66,198.48,184.67,246.84,177.38,243.98,176.36,218.39,165.66,239.93,195.83,150.12,232.95,330.66,198.16,185.8,244.71,207.38,163.45,364.74,161.9,262.08,284.39,321.66,210.72,225.34,208,294.87,199.38,146.36,344.33,282.7,230.12,283.05,263.97,267.43,376.5,241.61,311.73,375.66,303.59,258.31,312.64,228.75,236.17,270.04,207.27,339.17,270.42,328.95,211.55,265.22,239.91,282.14,264.84,288.21,231.27,211.27,231.12,146.48,262.93,230.14,203.12,246.86,324.25,240.83,305.12,191.79,149.76,257.29,163,239.96,245.32,270.47,284.94,294.33,176.91,198.78,206.64,355.33,212.8,253.02,240.63,241.74,205.73,300.13,209.51,273.71,248.19,255.7,226.78,217.93,253.09,236.35,200.72,239.31,295.8,316.02,205.84,294.46,186.71,230.99,358.4,258.1,274.4,240.13,258.91,229.41,300.16,247.27,307.07,198.22,142.53,177.58,201.97,366.91,274.49,280.42,203.12,214.02,213.19,259.58,362.76,301.92,280.22,222.8,204.7,225.71,244.57,320.08,333.32,232.32,195.86,286.98,312.93,231.25,180,233.2,135.84,184.8,189,113.08,239.41,206.73,190.49,154.7,142.41,289.41,269.37,435.23,246.88,173.83,266.3,285,205.91,300.7,258.09,241.45,359.76,300.75,222.88,160.36,244.49,284.63,273.61,198.38,245.79,225.82,325.16,273.54,189.71,289.07,211.08,236.45,270.36,235.41,343.99,256.31,164.89,187.32,248.23,224.16,356.92,318.37,377.06,203.47,291.81,229.87,189.71,268.97,296.36,302.83,136.94,237,295.77,180.64,249.09,236.83,174.19,171.79,331.26,329.24,286.24,213.02,368.18]}}

A correlation of 0.765 between a 30-day number and a 12-month number is strong enough that the 30-day number might be able to do the 12-month number's job, weeks instead of months after a user signs up.

=== step === concept
## Why a 12-month answer is too slow to act on
::prose-only the point is a plain timing argument, no visual needed beyond the cover's own correlation

Say Northstar ships the new picker to a small group of users and waits the full 12 months to see what it does to revenue. By the time that number comes back, one of two things has already happened.

Either the team got impatient and shipped the picker to everyone months ago, or they lost confidence and reverted it months ago. Either way, the 12-month number arrives after the decision it was supposed to inform.

So a measurement that only tells the truth a year from now is not useless, but it cannot drive a decision that has to be made in weeks. What Northstar needs is a number it can trust well before the 12 months are up.

=== step === concept
## A surrogate metric: a short-term stand-in for a long-term outcome
::prose-only the point is a definition and a naming of two channels, carried entirely in words

A **surrogate metric** is a quantity you can measure in weeks, used in place of a quantity that would otherwise take months or years to observe. Northstar's 30-day workout count is a candidate: it shows up fast, and the plot on the cover already showed it moves closely with 12-month revenue.

But here is a detail worth not skipping. Northstar's new picker does not just change how a user picks a workout. It also nudges every new user to invite a friend to work out with them. So the picker can raise revenue through two separate channels: a user who works out more, and a user who brings in a friend who also starts paying.

A surrogate metric built from workouts alone can only see the first channel. Whether that is good enough depends on two conditions: the surrogacy condition and the comparability condition.

=== step === concept
## The two conditions a surrogate index needs to be trustworthy
::prose-only the point is two named conditions, carried entirely in words, tested later against real numbers

Before trusting a short-term number to stand in for a long-term one, two conditions have to hold.

The first is the **surrogacy condition**: the treatment's entire effect on the long-term outcome has to flow through the signals the index actually uses. If the treatment moves revenue through a channel the index never measures, the index misses that part of the effect, no matter how strong the rest of it looks.

The second is the **comparability condition**: the relationship between the short-term signal and the long-term outcome, the one learned from historical users, has to hold for the population the experiment actually ran on. A relationship learned on one group of users does not automatically transfer to a different group.

Northstar's 400 historical users gave the relationship between 30-day signals and 12-month revenue. What still needs checking is whether that relationship can be trusted for a brand new experiment, and whether it covers every channel the new picker can move revenue through.

=== step === widget
## Measuring how well the surrogate predicts the real outcome

To turn workouts into an actual estimate of revenue, fit a straight line through Northstar's 400 historical users: 12-month revenue regressed on 30-day workouts.

Create the historical data and fit that line in R.

```r
# Simulate Northstar's historical cohort, then fit the single-surrogate index:
# 12-month revenue regressed on 30-day workouts alone
set.seed(42)
workouts_30d <- rpois(400, 10)
referrals_30d <- rpois(400, 2)
revenue_12mo <- 80 + 15 * workouts_30d + 10 * referrals_30d + rnorm(400, 0, 35)

fit1 <- lm(revenue_12mo ~ workouts_30d)
round(coef(fit1), 2)
#> (Intercept) workouts_30d 
#>      109.49        14.14 
round(summary(fit1)$r.squared, 3)
#> [1] 0.585
round(cor(workouts_30d, revenue_12mo), 3)
#> [1] 0.765
```

Northstar's 400 historical users carry three numbers each: 30-day workouts, 30-day referral invites, and the 12-month revenue that followed. This step's index uses just the first and the third.

Read `coef(fit1)` as the index's own equation: for any user, the single-surrogate index estimates their 12-month revenue as 109.49 plus 14.14 dollars for every workout they logged in their first 30 days.

The R-squared of 0.585 says this one signal alone accounts for close to 59% of how much 12-month revenue varies from user to user, a strong starting point for a number that only took 30 days to see.

Plot every historical user's workouts against their revenue, and switch to the line view to see this same fitted equation drawn through them.

::widget chart-plotter {"data":[{"x":2,"y":164.89},{"x":3,"y":113.35},{"x":3,"y":142.41},{"x":4,"y":171.47},{"x":4,"y":155.13},{"x":4,"y":180.79},{"x":4,"y":185.8},{"x":4,"y":205.73},{"x":4,"y":206.73},{"x":4,"y":154.7},{"x":5,"y":156.85},{"x":5,"y":212},{"x":5,"y":128.91},{"x":5,"y":217.26},{"x":5,"y":203.66},{"x":5,"y":179.7},{"x":5,"y":193.72},{"x":5,"y":156.66},{"x":5,"y":149.76},{"x":5,"y":142.53},{"x":5,"y":213.19},{"x":5,"y":113.08},{"x":5,"y":160.36},{"x":5,"y":256.31},{"x":5,"y":136.94},{"x":5,"y":174.19},{"x":6,"y":216.54},{"x":6,"y":191.52},{"x":6,"y":175.56},{"x":6,"y":175.34},{"x":6,"y":163.06},{"x":6,"y":135.34},{"x":6,"y":271.98},{"x":6,"y":166.66},{"x":6,"y":279.78},{"x":6,"y":183.29},{"x":6,"y":154.56},{"x":6,"y":149.25},{"x":6,"y":172.63},{"x":6,"y":200.02},{"x":6,"y":264.25},{"x":6,"y":142.61},{"x":6,"y":191.62},{"x":6,"y":156.16},{"x":6,"y":234.66},{"x":6,"y":144.88},{"x":6,"y":180.32},{"x":6,"y":151.41},{"x":6,"y":177.38},{"x":6,"y":176.36},{"x":6,"y":218.39},{"x":6,"y":165.66},{"x":6,"y":198.16},{"x":6,"y":225.34},{"x":6,"y":207.27},{"x":6,"y":211.55},{"x":6,"y":146.48},{"x":6,"y":230.14},{"x":6,"y":176.91},{"x":6,"y":253.02},{"x":6,"y":241.74},{"x":6,"y":177.58},{"x":6,"y":201.97},{"x":6,"y":274.49},{"x":6,"y":180},{"x":6,"y":135.84},{"x":6,"y":189.71},{"x":6,"y":229.87},{"x":6,"y":189.71},{"x":7,"y":157},{"x":7,"y":160.5},{"x":7,"y":211.06},{"x":7,"y":157.84},{"x":7,"y":223.19},{"x":7,"y":240.66},{"x":7,"y":198.22},{"x":7,"y":235.95},{"x":7,"y":250.89},{"x":7,"y":226.21},{"x":7,"y":246.84},{"x":7,"y":243.98},{"x":7,"y":207.38},{"x":7,"y":161.9},{"x":7,"y":199.38},{"x":7,"y":211.27},{"x":7,"y":240.83},{"x":7,"y":239.96},{"x":7,"y":231.25},{"x":7,"y":239.41},{"x":7,"y":190.49},{"x":7,"y":203.47},{"x":7,"y":237},{"x":8,"y":226.43},{"x":8,"y":183.7},{"x":8,"y":277.86},{"x":8,"y":228.22},{"x":8,"y":201.55},{"x":8,"y":199.63},{"x":8,"y":222.58},{"x":8,"y":191.71},{"x":8,"y":211.87},{"x":8,"y":279.97},{"x":8,"y":199.57},{"x":8,"y":234.96},{"x":8,"y":312.65},{"x":8,"y":235.08},{"x":8,"y":160.11},{"x":8,"y":220.36},{"x":8,"y":193.08},{"x":8,"y":189.01},{"x":8,"y":239.93},{"x":8,"y":195.83},{"x":8,"y":150.12},{"x":8,"y":244.71},{"x":8,"y":284.39},{"x":8,"y":208},{"x":8,"y":146.36},{"x":8,"y":258.31},{"x":8,"y":228.75},{"x":8,"y":236.17},{"x":8,"y":265.22},{"x":8,"y":163},{"x":8,"y":270.47},{"x":8,"y":198.78},{"x":8,"y":212.8},{"x":8,"y":226.78},{"x":8,"y":239.31},{"x":8,"y":205.84},{"x":8,"y":225.71},{"x":8,"y":233.2},{"x":8,"y":173.83},{"x":8,"y":205.91},{"x":8,"y":300.75},{"x":8,"y":222.88},{"x":8,"y":244.49},{"x":8,"y":211.08},{"x":8,"y":187.32},{"x":8,"y":224.16},{"x":8,"y":180.64},{"x":8,"y":171.79},{"x":9,"y":289.19},{"x":9,"y":194.8},{"x":9,"y":252.29},{"x":9,"y":240.75},{"x":9,"y":219.8},{"x":9,"y":228.96},{"x":9,"y":215.02},{"x":9,"y":164.24},{"x":9,"y":183.1},{"x":9,"y":246.89},{"x":9,"y":269.42},{"x":9,"y":256.89},{"x":9,"y":247.93},{"x":9,"y":258.97},{"x":9,"y":232.69},{"x":9,"y":254.09},{"x":9,"y":292.76},{"x":9,"y":184.74},{"x":9,"y":336.9},{"x":9,"y":261.81},{"x":9,"y":221.43},{"x":9,"y":289.26},{"x":9,"y":221.15},{"x":9,"y":189.31},{"x":9,"y":256.52},{"x":9,"y":266.07},{"x":9,"y":217.56},{"x":9,"y":249.67},{"x":9,"y":198.48},{"x":9,"y":184.67},{"x":9,"y":163.45},{"x":9,"y":267.43},{"x":9,"y":303.59},{"x":9,"y":312.64},{"x":9,"y":270.04},{"x":9,"y":339.17},{"x":9,"y":288.21},{"x":9,"y":231.27},{"x":9,"y":246.86},{"x":9,"y":191.79},{"x":9,"y":245.32},{"x":9,"y":294.33},{"x":9,"y":206.64},{"x":9,"y":209.51},{"x":9,"y":186.71},{"x":9,"y":274.4},{"x":9,"y":247.27},{"x":9,"y":198.22},{"x":9,"y":203.12},{"x":9,"y":222.8},{"x":9,"y":244.57},{"x":9,"y":195.86},{"x":9,"y":241.45},{"x":9,"y":245.79},{"x":9,"y":270.36},{"x":9,"y":235.41},{"x":9,"y":268.97},{"x":9,"y":249.09},{"x":9,"y":331.26},{"x":9,"y":213.02},{"x":10,"y":256.33},{"x":10,"y":281.3},{"x":10,"y":298.75},{"x":10,"y":169.67},{"x":10,"y":214.88},{"x":10,"y":188.09},{"x":10,"y":222.37},{"x":10,"y":224.63},{"x":10,"y":325.57},{"x":10,"y":319.36},{"x":10,"y":245},{"x":10,"y":255.75},{"x":10,"y":267.36},{"x":10,"y":265.74},{"x":10,"y":188.15},{"x":10,"y":165.74},{"x":10,"y":307.72},{"x":10,"y":290.18},{"x":10,"y":299.63},{"x":10,"y":273.15},{"x":10,"y":308.55},{"x":10,"y":216.89},{"x":10,"y":257.65},{"x":10,"y":232.95},{"x":10,"y":282.7},{"x":10,"y":239.91},{"x":10,"y":231.12},{"x":10,"y":203.12},{"x":10,"y":240.63},{"x":10,"y":273.71},{"x":10,"y":217.93},{"x":10,"y":230.99},{"x":10,"y":229.41},{"x":10,"y":214.02},{"x":10,"y":232.32},{"x":10,"y":184.8},{"x":10,"y":189},{"x":10,"y":289.41},{"x":10,"y":246.88},{"x":10,"y":285},{"x":10,"y":258.09},{"x":10,"y":225.82},{"x":10,"y":248.23},{"x":10,"y":295.77},{"x":10,"y":329.24},{"x":11,"y":258.36},{"x":11,"y":213.13},{"x":11,"y":197.5},{"x":11,"y":225.98},{"x":11,"y":320.56},{"x":11,"y":275.41},{"x":11,"y":251.52},{"x":11,"y":276.32},{"x":11,"y":324.37},{"x":11,"y":188.4},{"x":11,"y":326.33},{"x":11,"y":223.44},{"x":11,"y":267.88},{"x":11,"y":244.06},{"x":11,"y":284.32},{"x":11,"y":186.75},{"x":11,"y":262.08},{"x":11,"y":210.72},{"x":11,"y":230.12},{"x":11,"y":241.61},{"x":11,"y":270.42},{"x":11,"y":282.14},{"x":11,"y":264.84},{"x":11,"y":262.93},{"x":11,"y":305.12},{"x":11,"y":248.19},{"x":11,"y":255.7},{"x":11,"y":200.72},{"x":11,"y":295.8},{"x":11,"y":316.02},{"x":11,"y":240.13},{"x":11,"y":280.42},{"x":11,"y":259.58},{"x":11,"y":280.22},{"x":11,"y":204.7},{"x":11,"y":333.32},{"x":11,"y":269.37},{"x":11,"y":300.7},{"x":11,"y":198.38},{"x":11,"y":236.45},{"x":11,"y":343.99},{"x":11,"y":236.83},{"x":11,"y":286.24},{"x":12,"y":255.44},{"x":12,"y":275.41},{"x":12,"y":295.03},{"x":12,"y":266.16},{"x":12,"y":248.14},{"x":12,"y":263.92},{"x":12,"y":325.97},{"x":12,"y":304.7},{"x":12,"y":379},{"x":12,"y":306.77},{"x":12,"y":274.15},{"x":12,"y":256.55},{"x":12,"y":295.6},{"x":12,"y":291.3},{"x":12,"y":274.56},{"x":12,"y":263.94},{"x":12,"y":308.4},{"x":12,"y":325.51},{"x":12,"y":176.08},{"x":12,"y":220.97},{"x":12,"y":211.3},{"x":12,"y":294.87},{"x":12,"y":344.33},{"x":12,"y":257.29},{"x":12,"y":284.94},{"x":12,"y":355.33},{"x":12,"y":236.35},{"x":12,"y":294.46},{"x":12,"y":307.07},{"x":12,"y":301.92},{"x":12,"y":286.98},{"x":12,"y":266.3},{"x":12,"y":273.61},{"x":12,"y":325.16},{"x":12,"y":273.54},{"x":12,"y":318.37},{"x":13,"y":201.37},{"x":13,"y":298.92},{"x":13,"y":314.54},{"x":13,"y":296.35},{"x":13,"y":303.23},{"x":13,"y":344.65},{"x":13,"y":274.9},{"x":13,"y":297.15},{"x":13,"y":272.94},{"x":13,"y":283.8},{"x":13,"y":246.3},{"x":13,"y":277.54},{"x":13,"y":311.73},{"x":13,"y":328.95},{"x":13,"y":253.09},{"x":13,"y":258.91},{"x":13,"y":320.08},{"x":13,"y":284.63},{"x":13,"y":289.07},{"x":14,"y":263.41},{"x":14,"y":339.74},{"x":14,"y":287.53},{"x":14,"y":312.35},{"x":14,"y":329.63},{"x":14,"y":300.4},{"x":14,"y":316.05},{"x":14,"y":378.44},{"x":14,"y":301.22},{"x":14,"y":293.36},{"x":14,"y":294.32},{"x":14,"y":356.28},{"x":14,"y":314.4},{"x":14,"y":262.83},{"x":14,"y":267.63},{"x":14,"y":300.5},{"x":14,"y":263.94},{"x":14,"y":257.19},{"x":14,"y":330.66},{"x":14,"y":321.66},{"x":14,"y":263.97},{"x":14,"y":258.1},{"x":14,"y":300.16},{"x":14,"y":362.76},{"x":14,"y":312.93},{"x":14,"y":302.83},{"x":15,"y":321.48},{"x":15,"y":339.52},{"x":15,"y":324.1},{"x":15,"y":436.41},{"x":15,"y":263.89},{"x":15,"y":263.77},{"x":15,"y":388.61},{"x":15,"y":267.93},{"x":15,"y":237.51},{"x":15,"y":324.25},{"x":15,"y":300.13},{"x":15,"y":358.4},{"x":15,"y":356.92},{"x":15,"y":296.36},{"x":15,"y":368.18},{"x":16,"y":308.58},{"x":16,"y":359.76},{"x":16,"y":291.81},{"x":17,"y":398.06},{"x":17,"y":408.16},{"x":17,"y":283.05},{"x":17,"y":376.5},{"x":17,"y":366.91},{"x":18,"y":375.66},{"x":19,"y":410.94},{"x":19,"y":445.37},{"x":19,"y":344.8},{"x":19,"y":377.06},{"x":21,"y":364.74},{"x":22,"y":419.07},{"x":22,"y":435.23}],"geoms":["point","line"],"x":"workouts logged in 30 days","y":"12-month revenue (dollars)"}

Every point on this chart is one of the 400 historical users. The line view is the exact equation just fit: 109.49 plus 14.14 dollars per workout.

=== step === widget
## Scoring the experiment with the single-surrogate index

Northstar has already run its picker test: 2,000 new users, 1,000 shown the old picker, the control arm, and 1,000 shown the new one, the treatment arm. Thirty days in, it has every user's workout count, but the real 12-month revenue is still 11 months away.

Create the experiment's 30-day signals, score every user with the index from the last step, and average each arm.

```r
# Simulate Northstar's live experiment, 2,000 users split evenly between control
# and treatment, then score every user with fit1 and average each arm's index value
treat <- rep(c(0, 1), each = 1000)
arm <- rep(c("control", "treatment"), each = 1000)
workouts_exp <- rpois(2000, 10 + 3 * treat)
referrals_exp <- rpois(2000, 2 + 1.5 * treat)

round(tapply(workouts_exp, arm, mean), 2)
#>   control treatment 
#>      9.90     13.08 

single_index <- predict(fit1, newdata = data.frame(workouts_30d = workouts_exp))
single_means <- round(tapply(single_index, arm, mean), 2)
single_means
#>   control treatment 
#>    249.60    294.52 
single_effect <- single_means[["treatment"]] - single_means[["control"]]
single_effect
#> [1] 44.92
```

Workouts alone already separate the two arms: 9.90 a user in control, 13.08 in treatment. Running every one of those 2,000 users through fit1's equation and averaging each arm gives a single-surrogate index of $249.60 in control against $294.52 in treatment, an estimated effect of $44.92, weeks after the test started.

A 40-user sample from the experiment shows the same gap: each point is one user's own workout count against their own index value, grouped by arm.

::widget chart-plotter {"data":[{"x":11,"y":265.09,"fill":"Control"},{"x":11,"y":265.09,"fill":"Control"},{"x":13,"y":293.38,"fill":"Control"},{"x":8,"y":222.65,"fill":"Control"},{"x":9,"y":236.8,"fill":"Control"},{"x":7,"y":208.51,"fill":"Control"},{"x":12,"y":279.23,"fill":"Control"},{"x":9,"y":236.8,"fill":"Control"},{"x":8,"y":222.65,"fill":"Control"},{"x":6,"y":194.36,"fill":"Control"},{"x":10,"y":250.94,"fill":"Control"},{"x":11,"y":265.09,"fill":"Control"},{"x":8,"y":222.65,"fill":"Control"},{"x":7,"y":208.51,"fill":"Control"},{"x":9,"y":236.8,"fill":"Control"},{"x":12,"y":279.23,"fill":"Control"},{"x":12,"y":279.23,"fill":"Control"},{"x":8,"y":222.65,"fill":"Control"},{"x":10,"y":250.94,"fill":"Control"},{"x":11,"y":265.09,"fill":"Control"},{"x":15,"y":321.67,"fill":"Treatment"},{"x":17,"y":349.96,"fill":"Treatment"},{"x":10,"y":250.94,"fill":"Treatment"},{"x":6,"y":194.36,"fill":"Treatment"},{"x":14,"y":307.52,"fill":"Treatment"},{"x":9,"y":236.8,"fill":"Treatment"},{"x":12,"y":279.23,"fill":"Treatment"},{"x":16,"y":335.81,"fill":"Treatment"},{"x":18,"y":364.1,"fill":"Treatment"},{"x":13,"y":293.38,"fill":"Treatment"},{"x":18,"y":364.1,"fill":"Treatment"},{"x":14,"y":307.52,"fill":"Treatment"},{"x":8,"y":222.65,"fill":"Treatment"},{"x":20,"y":392.39,"fill":"Treatment"},{"x":17,"y":349.96,"fill":"Treatment"},{"x":13,"y":293.38,"fill":"Treatment"},{"x":14,"y":307.52,"fill":"Treatment"},{"x":12,"y":279.23,"fill":"Treatment"},{"x":12,"y":279.23,"fill":"Treatment"},{"x":8,"y":222.65,"fill":"Treatment"}],"geoms":["boxplot","point"],"x":"workouts logged in 30 days","y":"single-surrogate index (dollars)","code":{"boxplot":"ggplot(df, aes(arm, single_index, fill = arm)) +\n  geom_boxplot()","point":"ggplot(df, aes(workouts_exp, single_index, colour = arm)) +\n  geom_point()"}}

Switch to the boxplot view and the treatment arm's box sits above the control arm's, the same $44.92 gap just computed over the full 2,000 users, here on only 40 of them.

=== step === quiz
## Quick check: will this $44.92 estimate hold up?

Northstar's single-surrogate index says the new picker lifts 12-month revenue by $44.92. Given everything you now know about what the picker does and what the surrogacy condition requires, is that estimate likely to hold up once the real 12-month number comes in?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Exactly right, because the historical fit between workouts and revenue was strong. ::no
- Too low, because the index only uses workouts, and the picker also moves revenue through referral invites, a channel the index never measures. ::ok Right. The surrogacy condition needs the treatment's whole effect to flow through the signals the index uses, and this index uses only one of the picker's two channels.
- Too high, because new features usually disappoint once they launch broadly. ::no
- Impossible to say anything until the historical R-squared reaches 1.0. ::no Not quite. The surrogacy condition is about whether the treatment's whole effect flows through the signals the index uses, not about how high R-squared gets. The picker nudges referral invites as well as workouts, and the single-surrogate index never sees that second channel, so whatever it reports is missing a piece of the real effect.

=== step === concept
## What the full 12 months actually showed

Twelve months on, Northstar finally has the real number.

Reveal the true 12-month revenue for every experiment user, and compare its arm averages against the single-surrogate estimate from two steps back.

```r
# Reveal the true 12-month revenue, then compare the true effect against the
# single-surrogate estimate from the last widget
revenue_true <- 80 + 15 * workouts_exp + 10 * referrals_exp + rnorm(2000, 0, 35)
true_means <- round(tapply(revenue_true, arm, mean), 2)
true_means
#>   control treatment 
#>    248.12    311.38 
true_effect <- true_means[["treatment"]] - true_means[["control"]]
true_effect
#> [1] 63.26
gap_single <- round(true_effect - single_effect, 2)
gap_single
#> [1] 18.34
```

The true effect is $63.26, well above the single-surrogate index's $44.92. The gap is $18.34, close to 29 percent of the true effect.

[KEY INSIGHT]
That gap is not noise. It is the referral-invite channel the single-surrogate index never included. Northstar's picker nudges new users to invite a friend, and every dollar of revenue that channel brought in was invisible to an index built from workouts alone. That is the surrogacy condition failing, now visible in real dollars.

=== step === concept
## From one surrogate metric to a surrogate index: combining more than one signal

The fix is to give the index a second signal: referral invites sent in the first 30 days, the exact channel the single-surrogate index was missing.

Fit a second model that regresses 12-month revenue on both workouts and referrals, then score the experiment with it the same way as before.

```r
# Fit the combined index, 12-month revenue regressed on workouts and referrals
# together, then score the experiment with it and average each arm
fit2 <- lm(revenue_12mo ~ workouts_30d + referrals_30d)
round(coef(fit2), 2)
#>   (Intercept)  workouts_30d referrals_30d 
#>         91.93         14.22          8.81 
round(summary(fit2)$r.squared, 3)
#> [1] 0.626

round(tapply(referrals_exp, arm, mean), 2)
#>   control treatment 
#>      1.93      3.42 

combined_index <- predict(fit2, newdata = data.frame(workouts_30d = workouts_exp, referrals_30d = referrals_exp))
combined_means <- round(tapply(combined_index, arm, mean), 2)
combined_means
#>   control treatment 
#>    249.73    308.02 
combined_effect <- combined_means[["treatment"]] - combined_means[["control"]]
combined_effect
#> [1] 58.29
gap_combined <- round(true_effect - combined_effect, 2)
gap_combined
#> [1] 4.97
```

This combined index's equation is 91.93 plus 14.22 dollars a workout plus 8.81 dollars a referral invite, and its R-squared climbs from 0.585 to 0.626: both signals together explain more of how 12-month revenue varies than workouts alone ever could.

Referral invites also separate the two arms, 1.93 a user in control against 3.42 in treatment, on top of the workout gap already seen. Score every user with this combined equation and the estimated effect comes to $58.29, against the same true $63.26. The gap has shrunk from $18.34 down to $4.97, because this index now sees both channels the picker actually moves revenue through.

=== step === concept
## Why the historical sample itself has to match the experiment
::prose-only the point is a hypothetical about the comparability condition, carried entirely in words, grounded in the two equations already computed

The combined index closed most of the gap, but it still depends on something not yet checked: the comparability condition.

Both equations in this lesson, 109.49 plus 14.14 dollars a workout, and 91.93 plus 14.22 dollars a workout plus 8.81 dollars a referral, came from the same 400 historical users. Using the combined index this way only works if this exact relationship between 30-day signals and 12-month revenue also holds for the 2,000 users in the live experiment.

Suppose instead that Northstar's 400 historical users had all been long-tenured members on an old pricing plan, while the live experiment ran on brand new free-trial signups who monetize completely differently. The relationship a workout or a referral invite has to 12-month revenue would not be the same for the two groups. Applying the historical equation to the experiment's users would then give a biased estimate, even if the index already covered every channel the picker moves revenue through.

So surrogacy and comparability are two separate conditions, and a surrogate index needs both. Surrogacy asks whether the index sees every channel the treatment moves revenue through. Comparability asks whether the relationship the index learned on one group of users still holds for the group it gets applied to.

=== step === quiz
## Closing practice: reading the two indexes side by side

Northstar now has both numbers to look at: the single-surrogate index estimated $44.92 against a true effect of $63.26, and the combined index estimated $58.29 against that same $63.26.

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- It uses more historical users than the single-surrogate index did. ::no
- It is a different statistical test from the single-surrogate index. ::no
- It adds a signal, referral invites, that carries part of the treatment's effect the single-surrogate index missed. ::ok Right. Both indexes were fit on the same 400 historical users. What changed is the number of channels the index can see, and referral invites carry exactly the part of the picker's effect that workouts alone could not.
- It waited longer than the single-surrogate index did before producing a number. ::no Not quite. Both indexes were fit on the same 400 historical users and scored the moment the 30-day signals came in, nothing about sample size or waiting time changed between them. What changed is the number of channels the index can see: the combined index adds referral invites, so it captures part of the treatment's effect that the single-surrogate index, workouts alone, could not.

=== step === tryit
## Your turn: compute the combined index's estimated effect

`fit2` is still the combined model from two steps back, and `workouts_exp`, `referrals_exp` and `arm` still hold the experiment's 2,000 users.

```r
# fit2 is the combined index from two steps back. Apply it to each arm's own
# average workouts_exp and referrals_exp with predict(), once for arm ==
# "control" and once for arm == "treatment", and call the two results
# control_mean and treatment_mean.

# Then subtract control_mean from treatment_mean, call the result
# estimated_effect, and print it.

# Press Check when estimated_effect prints.
```
::check {"regex": "(?=[\\s\\S]*control_mean[\\s\\S]*<-[\\s\\S]*predict[(])(?=[\\s\\S]*treatment_mean[\\s\\S]*<-[\\s\\S]*predict[(])(?=[\\s\\S]*mean[(])(?=[\\s\\S]*estimated_effect[\\s\\S]*<-[\\s\\S]*treatment_mean[\\s\\S]*-[\\s\\S]*control_mean)", "gate": true, "difficulty": "intermediate", "ok": "Right: control comes to 249.73 and treatment to 308.02, an estimated effect of 58.29, the same number the combined index gave when it was averaged over every one of the 2,000 users. That is the payoff of a linear index: the index value of each arm's average signals equals the average of each user's own index value, so four numbers tell you what 2,000 rows already showed.", "no": "predict() needs fit2 and a one-row data frame with workouts_30d and referrals_30d set to that arm's own mean signal values, once for control and once for treatment. Then estimated_effect is treatment_mean minus control_mean."}
::solution
```r
# Rebuild each arm's combined index value from its own average signals, then subtract
control_mean <- predict(fit2, newdata = data.frame(
  workouts_30d = mean(workouts_exp[arm == "control"]),
  referrals_30d = mean(referrals_exp[arm == "control"])))
treatment_mean <- predict(fit2, newdata = data.frame(
  workouts_30d = mean(workouts_exp[arm == "treatment"]),
  referrals_30d = mean(referrals_exp[arm == "treatment"])))
control_mean <- round(control_mean, 2)
treatment_mean <- round(treatment_mean, 2)
estimated_effect <- treatment_mean - control_mean
estimated_effect
#> [1] 58.29
```

=== step === concept
## References

- [The Surrogate Index: Combining Short-Term Proxies to Estimate Long-Term Treatment Effects More Rapidly and Precisely](https://www.nber.org/papers/w26463) - Athey, Chetty, Imbens and Kang (2019), NBER Working Paper No. 26463. The paper this lesson's combined index comes from: combining more than one short-term signal into one index rather than trusting a single proxy.
- [Surrogate Endpoints in Clinical Trials: Definition and Operational Criteria](https://doi.org/10.1002/sim.4780080407) - Prentice, R. L. (1989), Statistics in Medicine, 8(4), 431 to 440. The original statistical definition of a valid surrogate, the source of the surrogacy condition taught in this lesson.
- [Focusing on the Long-Term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583) - Hohnhold, O'Brien and Tang (2015), KDD 2015. Tracks how a treatment effect moves with exposure time on real ad experiments, the gap a surrogate index is built to close.
- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., and Xu, Y. (2020), Cambridge University Press. The long-term-effects chapter covers surrogate metrics directly.

=== step === complete
## What building a surrogate index gets you, and what it costs
::prose-only the point is a restatement of three numbers and a rule, carried entirely in words

Northstar's picker test ended with three numbers worth holding onto. The true 12-month effect was $63.26. A single-surrogate index built from workouts alone estimated $44.92, missing the part of the effect that moved through referral invites. A combined index built from workouts and referral invites together estimated $58.29, within $4.97 of the truth.

The rule behind all three numbers is this: a surrogate index is only as trustworthy as the surrogacy and comparability conditions behind it. Surrogacy asks whether the index sees every channel the treatment moves the long-term outcome through. Comparability asks whether the relationship the index learned on one group of users still holds for the group it gets applied to. Combining more short-term signals into one index, rather than trusting a single surrogate metric, is the standard way to make the surrogacy condition more plausible.

The next lesson looks at the other way to get an early read on a long-term effect: holding a group back and actually waiting, a long-term holdout.
