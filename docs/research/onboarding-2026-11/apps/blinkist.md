# Blinkist (mobile) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only.

Screens: `../screens/blinkist/A-pre-app/` (17, flow order) and `../screens/blinkist/B-in-app/` (6). Source table: `blinkist.sources.md`.

**Source caveats.**

- A = Mobbin free tier, "Blinkist iOS", flow "Onboarding" (the only flow for the app), 17 screens, version label "Latest". No recording date on the flow page; Mobbin's "More info" shows an upload date of May 18, 2026 on the last screen. The paywall timeline reads "Today / Mar 31 / Apr 2", so the session was recorded around a March start. Prices on the paywall are USD ($199.98 per year, $16.66 per month). Images are low resolution (242x524) because Mobbin's signed image URLs could not be read; they were saved as zoomed browser screenshots. One duplicate "10%" frame was dropped.
- Mobbin Home/library/summary screens are Pro-locked, so B is NOT a recorded first session. The 6 B images are App Store marketing screenshots (listing version 11.37.3, 2026-11-05): they show what the app advertises, not what a brand-new user sees. B text below comes from those images plus Blinkist's help center and secondary sources.
- The recorded flow is a new-user path with the account created after the trial start. The OS notification permission dialog is not in the recording.
- The origin write-up (Blinkist's own post on the trial timeline) is behind a Cloudflare challenge and was not read; its figures are cited from secondary sources and marked as such.

## WHAT (A, pre-app)

| #   | Screen           | Copy and controls seen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Splash           | White screen, green Blinkist mark. No controls.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 02  | Welcome          | Wall of non-fiction book covers. "Understand powerful ideas in 15 mins". "Key insights from nonfiction bestsellers and podcasts, curated just for you." Buttons "Get started" and "Log in".                                                                                                                                                                                                                                                                                                                 |
| 03  | Value slide 1    | Illustration of a runner with a dog. "Invest in your personal growth while running". "Get the knowledge and insight you need to be a better you, anytime, anywhere." Carousel dots (first of four). Button "Tell us your interests", "Log in".                                                                                                                                                                                                                                                              |
| 04  | Value slide 4    | Traveller with luggage. "...while waiting". Dots at the fourth position. Same buttons.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 05  | Goals question   | Green progress bar, "STEP 1 OF 4". "Welcome to Blinkist! What are your biggest goals right now?" "You can always update your answers." Six multi-select rows: Boost my career, Lead and manage better, Build better habits, Understand the world, Grow as a person, Get inspired by new ideas. "Next" (grey until a row is picked).                                                                                                                                                                         |
| 06  | Goals selected   | Same, several rows outlined; "Next" now green.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 07  | Social proof     | "Big results ahead!" "87% of people using the Blinkist app have made positive changes in their lives." Five-star quote card (Paul C.) about learning instead of browsing social media. "Continue". No step label.                                                                                                                                                                                                                                                                                           |
| 08  | Category picker  | "STEP 3 OF 4". "Follow categories you're interested in to get recommendations." Multi-select rows with icons: Personal Development, Nature & Environment, Motivation & Inspiration, Management & Leadership, Career & Success, Science, Productivity, Communication Skills, Health & Nutrition (list scrolls). "Continue".                                                                                                                                                                                  |
| 09  | Rate a title     | "STEP 4 OF 4", "Skip" top right. "Does this title look interesting to you?" "Titles you like will be saved to your library to enjoy later." Card: The Let Them Theory, Mel Robbins, "Blinks" tag, category label (Motivation & Inspiration). Round thumbs-down and thumbs-up buttons.                                                                                                                                                                                                                       |
| 10  | Rate a title     | Same, second card: The 5 AM Club, Robin Sharma, category Career & Success.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 11  | Preparing (10%)  | Progress ring 10%. "Preparing your content". One tick: "Saving titles to your Library". Illustration of a person stacking books.                                                                                                                                                                                                                                                                                                                                                                            |
| 12  | Preparing (100%) | Ring 100%. Three ticks: Saving titles to your Library, Selecting titles recommendations, Creating collections you might like.                                                                                                                                                                                                                                                                                                                                                                               |
| 13  | Trial paywall    | Close (X). "Try Blinkist PRO free for 7 days." "How your free trial works:" three-step vertical timeline: "Today - Free trial starts / Enjoy full access free for 7 days"; "Mar 31 - Email reminder / We'll let you know when your trial is ending"; "Apr 2 - Become a member / Your trial ends unless canceled! Enjoy!". "7 days free, then $199.98 per year. Only $16.66 / month". Button "Start your free 7-day trial". "Cancel anytime. Secure with App Store." Legal line (TOS, GenAI terms, privacy). |
| 14  | Account (empty)  | "Save your purchase". "Create an account to avoid losing your purchase or library when switching devices." Email, Password (with Show), "Create account" (disabled). Continue with Apple, Google, Facebook. "Already have an account? Login".                                                                                                                                                                                                                                                               |
| 15  | Account (filled) | Email typed, "Create account" enabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 16  | Trial started    | Modal over the account screen: welcome-banner illustration. "Your 7-day trial has started!" "We'll remind you that your trial is ending with a push notification." Button "Let's go".                                                                                                                                                                                                                                                                                                                       |
| 17  | Home             | "Home". Top-right icons: gift, bell, settings, blue plus. Card "Set a weekly learning goal / Make personal growth a habit". "Smarter in 5 minutes" (short cards that "disappear at midnight"). "Your Blink of the day" with a bell icon, "Picked for you, based on what you like" (Think and Grow Rich). Tab bar: Home, Shorts, Search, My Library.                                                                                                                                                         |

**Counts (from this recording).**

- 17 screens from launch to the main app (16 before Home). Taps in the happy path: about 11 to 13 (Get started or Tell us your interests, goals: 1+ picks and Next, Continue, categories: 1+ picks and Continue, rate 1 or 2 titles or Skip, Start free trial, typing email and password then Create account, Let's go). The preparing screens advance on their own.
- Questions asked: 3 content questions (goals multi-select, categories multi-select, like or dislike on title cards); the step label reads "1 of 4", "3 of 4", "4 of 4" and the testimonial sits where step 2 would be (inference: it counts as step 2).
- Account created: after the paywall "Start free trial" and before the app ("Save your purchase"). No account to see the questions or the trial offer. Apple, Google, Facebook or e-mail with password.
- Permissions: the only mention is the pre-prompt on screen 16 (push for the trial-end reminder). The system dialog is not in the recording (unverified). ScreensDesign says the app asks for notification permission "very early, before showing any value" (video at 00:23); that conflicts with this recording's order and may be an older or different variant.
- Paywall position: after all personalisation steps and the "Preparing your content" wait, before the account. Close X present. Yearly plan shown first.

## WHAT (B, in-app)

Images in B are marketing, not a recording. What is known:

- **First home.** Screen A17 (Mobbin, recorded) shows Home with: a weekly-goal prompt card, "Smarter in 5 minutes" shorts, and "Your Blink of the day, picked for you, based on what you like". The store image (B-01) shows Home with "Blink of the Day" (with a bell icon) and "Recommended for you". Whether the first feed reflects the three answers is stated by the app copy ("based on what you like") and by the rated titles being saved to the library; the exact ranking is unverified.
- **Interests and library.** Rated titles go into the library ("Titles you like will be saved to your library", A09) and "Creating collections you might like" (A12). The Explore screen (B-02) lists the same style of category chips (Psychology, Productivity, Personal Development, Philosophy, Career & Success, Management & Leadership).
- **First core action.** Open a title (B-06: bookmark, "..." menu, Play, "27 min, 11 chapters", audio or text). A 2022 teardown says the last onboarding screen suggests titles to bookmark and read right away and that finishing the first summary is acknowledged with a prompt to pick another (Inside Startups, 2022-10-25; origin-era, may have changed).
- **Goal and streak.** Weekly goal: in the For You section, tap "Set a weekly learning goal", choose target days with + and -, "Save your goal"; the streak counts consecutive weeks the goal was met; paid subscribers only (Blinkist help center, article dated 2026-03-24). Statistics screen (B-03) shows a weekly goal ring "2 /7 titles" with a flame and totals.
- **Hints and tooltips, empty library, day 1 to 3 pushes and emails.** Not captured. A Braze case study describes an onboarding Canvas and a "Daily Pick" campaign but gives no copy or timing for day 1 to 3 (unverified).
- **Day-based challenge.** The store image B-04 shows a "Challenge yourself every day" grid, Day 1 to Day 12, one book per day with its minutes; B-05 a guided collection "Become a Better Manager in 7 Days". Marketing only; whether a new user is placed in it is unverified.

## WHY

- **Fact:** The trial timeline came out of work to reduce customer complaints about being charged after a trial. Secondary coverage of Blinkist's write-up: the screen tells users that the trial runs 7 days with a push reminder on day 5, and Blinkist reported a 23% increase in trial sign-ups and a 4% reduction in cancellations during the trial (Curtis Herbert blog, 2021-04-05, citing the uxplanet post; Marketing Examined, ~2023, repeats the 23% sign-up figure; the original post itself was not readable).
- **Fact:** A RevenueCat guide (2025-06-20) describes the timeline paywall as reducing fear through clearer communication instead of listing features, with a trial end and billing date stated up front. It attributes no metrics to Blinkist.
- **Fact:** The paywall comes after personalisation (ScreensDesign, undated, 2026 copyright; confirmed by the recorded order). **Inference:** the answers and the "Preparing your content" screens make the offer feel like unlocking a built library, and the library already holds titles the user liked (endowment effect, which Marketing Examined also names).
- **Fact:** Titles liked during onboarding are saved to the library and the interest screens run as a short quiz with statistics between questions (Marketing Examined; ScreensDesign: "Tinder for books" swipe). **Inference:** the swipe step is the only place where the feed shaping is visible to the user.
- **Fact:** The reminder is optional and is asked at trial start (Metacast summary of the Sub Club talk with Jaycee Day; this recording's screen 16 shows the pre-prompt wording). Secondary reports say notification opt-in rose sharply as a side effect; the figure "6% to 74%" (B2B Pricing Insights, 2024-02-08) has no cited source, and "about 75% asked to be reminded" comes from a Slopes case study via a search summary. Treat both as **unverified**.
- **Inference:** The account is created after payment and framed as "Save your purchase", so account friction is moved behind the point of highest intent.
- **Inference:** Goal-gradient and progress cues are used: the "STEP n OF 4" bar and the "Preparing your content" progress ring. The weekly goal card on Home is the habit hook; it is paywalled per the help center.

## HOW

Only numbers a source states:

- Trial length 7 days; reminder on day 5; billing day 7 (this recording: Today / Mar 31 / Apr 2; Blinkist partner pages quote "Day 5 reminder email, Day 7 trial ends" per a search summary, page undated).
- Paywall price in this recording: $199.98 per year, shown as $16.66 per month (Mobbin, recorded 2026). A 2025 article shows EUR 109.99 per year (EUR 9.16 per month) with the same timeline (Onboard Me, 2025-01-10).
- Step count in the quiz: 4 labelled steps (A05, A08, A09). Categories shown: at least 9 visible, list scrolls (total unverified).
- 23% more trial sign-ups and 4% fewer trial cancellations (Curtis Herbert 2021-04-05, secondary).
- Braze case study: 64% increase in subscription purchases and 50% lift in sessions from the Daily Pick campaign, 21 million users (Braze, undated).
- Social proof: "87% of people using the Blinkist app have made positive changes" (on A07 and the store image; a Blinkist claim, no method stated).
- Reminder opt-in lift, complaint reduction (55%), notification opt-in: unverified (single blog, no source).
- Time per screen, drop-off per step, experiment sample sizes: unverified.

## Technique tags

- interest picks shape feed (goals, categories, rated titles, "Picked for you, based on what you like")
- goal question first ("What are your biggest goals right now?")
- multi-select with disabled Next until a pick
- "Step n of 4" progress bar
- swipe-style title rating that fills the library
- "Preparing your content" progress ring (curation wait)
- testimonial interstitial ("Big results ahead!")
- trial timeline paywall (Today / reminder / bill date)
- reminder primer at trial start (push for trial end)
- paywall after personalisation, before account
- account after purchase ("Save your purchase")
- weekly goal and streak (paid)
- Blink of the day with bell (reminder per daily pick)
- ephemeral "Smarter in 5 minutes" shorts

## Sources

1. Mobbin, Blinkist iOS Onboarding flow (recording date not shown; last screen uploaded 2026-05-18; viewed 2026-11-29): https://mobbin.com/flows/a9e95e3d-961b-422b-b217-d3fe6fe34e0f
2. Blinkist help center, "Build a learning habit with weekly goals" (2026-03-24): https://support.blinkist.com/en/articles/13764488-build-a-learning-habit-with-weekly-goals
3. App Store listing, Blinkist: Book Summaries Daily, version 11.37.3 (2026-11-05): https://apps.apple.com/us/app/id568839295
4. RevenueCat, "How to build a Blinkist-style paywall..." (2025-06-20): https://www.revenuecat.com/blog/engineering/how-to-build-a-blinkist-style-paywall-using-revenuecat-webhooks-and-zapier
5. Onboard Me (Substack), "Why Most Free Trials Fail (And How Blinkist Gets It Right)" (2025-01-10): https://onboardme.substack.com/p/why-most-free-trials-fail-and-how-blinkist-gets-it-right
6. Curtis Herbert, Slopes Diaries #39 (2021-04-05; cites the original Blinkist post; 2021 is older than 2023 but used as the secondary pointer to the technique's origin): https://blog.curtisherbert.com/slopes-diaries-39-risky-business/
7. Origin (not read, blocked by Cloudflare): Jaycee Day, "How solving our biggest customer complaint at Blinkist led to a 23% increase in conversion", uxplanet.org (date not seen; pre-2021): https://uxplanet.org/how-solving-our-biggest-customer-complaint-at-blinkist-led-to-a-23-increase-in-conversion-b60ad514134b
8. ScreensDesign showcase, Blinkist (undated, 2026 copyright): https://screensdesign.com/showcase/blinkist-book-summaries-daily
9. Marketing Examined, "Blinkist: onboard and convert users with one quiz flow" (undated, about Aug 2023): https://marketing-examined.beehiiv.com/p/blinkist-onboard-convert-users-one-quiz-flow
10. Braze customer story, Blinkist (undated): https://www.braze.com/customers/blinkist-case-study
11. B2B Pricing Insights (Substack), "How Blinkist's new paywall drove a 1,200% increase in notification opt-in rate" (2024-02-08; figures uncited): https://b2bpricinginsights.substack.com/p/4-min-read-how-blinkists-new-paywall
12. Inside Startups, Blinkist onboarding teardown (2022-10-25; older than 2023, used for the first-summary moment only): https://insidestartups.substack.com/p/blinkistuser-onboarding-teardown
13. Metacast summary of Sub Club (RevenueCat) episode with Jaycee Day (undated): https://metacast.app/podcast/sub-club-by-revenuecat/DlWjuiPD/how-ethical-design-at-blinkist-led-to-23-growth---jaycee-day/IiL4Mf8f
