# Strava onboarding (research for ThirdPlace comparison)

Research date: 2026-11-29. Platform captured: iOS (Mobbin; no Android recording found). Mobbin flow "Onboarding on Strava", 18 screens, upload date shown by Mobbin: Jul 13, 2026 (More info panel; flow marked "Latest"). Screens are in `screens/strava/A-pre-app/01-splash.webp ... 18-good-company-lets-go.webp` (720x1680). B screens/emails: `screens/strava/B-in-app/01..08` (see below).

Limits of this research: Mobbin shows 188 Strava flows, but on this (free) account only the Onboarding flow opened; the in-app flows ("Completing account setup", "Home", "Groups", "You" ...) sit behind Mobbin Pro and were skipped. No in-app (B) screenshots were saved. Part B is therefore built from published text sources only and is mostly thinner and partly **[unverified]**.

## WHAT (A, pre-app) - from the 18 Mobbin screens

18 screens, in order:

1. 01 Splash: solid orange, white STRAVA wordmark.
2. 02 Welcome: lifestyle photo (people high-fiving), phone mockup showing "Choose a Sport" (Ride/Run/Hike/Ski, "Your Top Sports", Water Sports) over the photo. Line: "Track your active life in one place." 4-dot pager (carousel). Primary button "Join for free", text link "Log in".
3. 03 "Create an Account" (modal-style, X to close): "Continue with Google", "Continue with Apple", "or", Email field, disabled "Sign Up" button. Legal line: "By continuing, you are agreeing to our Terms of Service and Privacy Policy."
4. 04 Same screen, email typed, "Sign Up" active.
5. 05 Same screen, button shows spinner.
6. 06 "We sent you a code": "Please enter the 6-digit code we sent to <email>". 6 boxes, numeric keypad, "Get a new code" (disabled, "Try again in 00:09"), link "Open email app". (Passwordless email code, no password field.)
7. 07 Same, code entered; "Get a new code" button active.
8. 08 "What's your name?" "This is how your friends can find you on Strava." First name, Last name, hint "Your profile is public by default." Continue disabled until filled.
9. 09 Same, filled, Continue active.
10. 10 "Welcome, Sam! When's your birthday?" "We'll use this for performance analysis, filtering leaderboards, and to keep younger users safe." Hint: "Your birthday or age will not appear on your profile."
11. 11 Date picker dialog ("Choose Date of Birth", Cancel/OK).
12. 12 Picker scrolled (18 Feb 1995).
13. 13 Birthday filled, Continue active.
14. 14 "What's your gender?" "We'll use this to determine which leaderboards you appear on." Man / Woman / Non-binary / Prefer not to say. Hint: "Your gender will not appear on your profile." Continue disabled.
15. 15 Gender selected (black fill), Continue active.
16. 16 "What types of activities do you like to do?" "Here's a peek at what Strava has to offer. When you want to record an activity, you'll choose from over 30 sport types." 2-column grid: Run, Ride, Walk, Hike, Swim, Crossfit, Elliptical, Golf, Kayak, Rock Climb ... (scrolls). Multi-select, black when selected. Continue always active (skippable in effect).
17. 17 Same with Run, Walk, Hike selected.
18. 18 Full-bleed photo: "You're in good company" / "150+ million runners, walkers, and other active people on Strava are excited to move with you." Button "Let's go".

Counts and facts from the recording:

- Questions asked: name (2 fields), birthday, gender, activity types (multi-select). That is 4 question screens.
- Sign-up happens first (screen 3), before any questions. No account-less preview/trial. Auth = Google, Apple, or email + 6-digit code.
- Permission requests (location, notifications, contacts, Health): **none are shown in this recording.** Third-party summaries (Reteno, ScreensDesign) say location and contacts are requested around onboarding, but without screens or wording; treat as **[unverified]** for this version. Strava's support page says contacts can be synced "during account creation or at any time afterward".
- Paywall: none in the recorded flow. (The Strava subscription prompt is not shown.)
- Social framing inside the form: name screen says "This is how your friends can find you on Strava." No follow/contact step appears in the 18 screens.
- First meaningful action: not in the recording. The flow ends on "Let's go" (screen 18). Taps to that point on the happy path: Join for free (1) + email field/Sign Up (2) + code (typing, auto) + name Continue (3) + birthday picker OK + Continue (4-5) + gender + Continue (6-7) + sports + Continue (8) + Let's go (9) = about 9 taps plus typing email, code, names; first activity recording or first follow is after that **[unverified]**.
- Progress indicator: none visible on any screen (no bar, no "2 of 4").
- Sport-selection screen explicitly says it is "a peek at what Strava has to offer" (selection frames capability, with the claim that choices are made again at record time).

## WHAT (B, in-app) - 8 public images plus text sources

Saved in `screens/strava/B-in-app/` (all marketing/lifecycle material, not recorded first-run UI):

- 01 store-community-feed ("Get motivated by the community"): activity detail with kudos faces and comment thread, bottom tabs Home / Maps / Record / Groups / You (App Store listing, checked 2026-11-29).
- 02 store-share-with-friends ("Share with friends"): feed card with photo, "12 gave kudos", comment, share, header with search, chat, bell.
- 03 store-track-workouts ("Lift it. Log it. See your gains."): strength activity detail.
- 04 store-sync-with-devices ("Sync with your devices"): route plus Garmin watch.
- 05 store-progress-comparison ("Improve with personalized data"): You > Progress chart; card "Your progress at a glance: You've logged 12% more distance than in the previous time period."
- 06 email-day0-welcome: Reteno labels it +1h. Headline "Welcome to the squad, Strava." (shows the account name placeholder), "Let's get you recording, sweating, sharing - and celebrating it all." Button "Let's Get Started". Three blocks: Track It All (50 sports), Connect Your Devices and Apps, Keep Moving Together ("Add or invite friends ... Join a club to find your crew"). Social is the third item, with friend invite and clubs links.
- 07 email-day1-record-an-activity: Reteno labels it +1 day. "NO WATCH? NO PROBLEM." "Record activities right in the app" - "Just tap Record, pick your sport, and go." Buttons "Check it out", "Get started", "Let's go". Block "Finish. Share. Kudos." (after Finish and Save Activity the workout uploads and kudos arrive).
- 08 email-day7-year-in-sport: Reteno labels it +7 days. "Year In Sport is coming" - "You can unlock it with a Strava Subscription or free trial before it drops." Button "Subscribe now". Checklist graphic ("Check it all off": Get a new PR, Become Local Legend, Give more kudos, Up my streak, Show off). This is a paid-upsell email with streak/checklist motivation framing, not onboarding.

What the images add: day 0 mail pushes devices and friends/clubs; day 1 mail pushes the first activity with the phone only (the same first-upload goal the growth lead named); day 7 mail is a subscription upsell. Email copy and timings come from Reteno's labels (third-party gallery, copyright 2025 in the emails); the "+1h/+1d/+7d" timings are Reteno's, not Strava's. Still not shown anywhere: in-app empty states, coach marks, push copy, checklist UI **[unverified]**. The tabs in the store images (Home, Maps, Record, Groups, You) show the five-tab structure.

Text sources, continued:

Not captured visually (Mobbin Pro wall). Documented facts:

- Activation target (Strava growth lead, 2023): upload a first workout plus follow one other person. **[fact]** (RevenueCat, 2023-07-13)
- The biggest onboarding win: users dropped off on the recording screen because they did not know which button to tap; the team labelled buttons and tested wording and placement; "Go" worked across non-English-speaking users. Result described as "a huge increase in retention" (no number given). **[fact]**
- Strava growth built an internal service for pop-ups and tooltips (feature education), used first by growth, later by other teams. A team is now testing the removal of feature education because "too much of it" exists. **[fact]**
- Email sequence per Reteno gallery (third-party, extracted by a summarizer, dated 2026-02-27, copy not verified by me): "Welcome! Let's get started." at +1h; "Record an activity right in the app" at +1 day; "Year In Sport is coming!" at +7 days. Treat as **[unverified detail]**.
- Push: Reteno's Strava push page shows one entry whose copy is a French-lesson line; this appears to be a mislabelled item, so no push copy is recorded. Strava's push categories (upload, kudos, comments, challenge invites) are described only generally. **[unverified]**
- Streaks/checklists/coach marks/empty-state copy: no source found. **[unverified]**
- Strava's old SendGrid case study lists lifecycle email tests (daily digest opt-out; kudos emails capped to one after five Kudos) - these are not onboarding tests. **[fact, undated here]**
- GrowthX student teardown (Android+web, screenshots dated 2024-04-06) proposes hypotheses, not Strava data: record 2 activities in 7 days, follow 3 athletes in 14 days, join 1 challenge in 30 days. **[inference by third party]**

## WHY

- Sign-up first, then profile, then sport picker: ScreensDesign argues Strava has to set up a reliable activity recorder and a social network at once, with sport selection shaping defaults and metrics, and permissions/privacy kept separate with conservative defaults. **[fact: ScreensDesign opinion; inference that it describes Strava's intent]**
- Reasons printed on the screens: birthday used "for performance analysis, filtering leaderboards, and to keep younger users safe"; gender "to determine which leaderboards you appear on"; privacy lines under each field reduce data-asking friction. **[fact]**
- Social proof closing screen ("150+ million...") works as a reward/commitment beat before the main app. **[inference]**
- Passwordless email code plus Google/Apple removes password friction at the first step. **[inference]**
- Two-part activation metric (first upload + one follow) shows Strava treats the social graph as part of activation. **[fact]** (RevenueCat 2023)

## HOW (techniques)

- Auth first, personalise after (reverse of delayed-signup): account created before any questions.
- One question per screen, large touch targets, disabled Continue until valid.
- Per-field reassurance copy ("will not appear on your profile").
- Multi-select sport tiles as personalisation that is framed as a preview.
- Closing social-proof screen with number (150+ million).
- Labelled "Go" start button on the recorder: published A/B-tested change; result quoted as "a huge increase in retention" (RevenueCat), no figure published - number "unverified".
- Internal tooltip/pop-up service for feature education; a test now removing some of it (RevenueCat).
- Contact sync: see next section.
- Published numbers on onboarding conversion/retention: none found. All such figures are "unverified".

## Social / network notes (most relevant to ThirdPlace)

- Name screen is the only social copy in the recorded flow: "This is how your friends can find you on Strava." Profile is public by default (stated on the screen).
- No follow-suggestion or contact step in the 18 recorded screens. Follow/contacts is handled later via "Find Friends"; contacts sync is optional, can be done during account creation or later in Settings, uploads names, emails and phone numbers, and re-syncs about every seven days when the app opens (Strava support, article dated 2026-09-29). **[fact]**
- Matching: contacts already on Strava appear in a Contacts tab to follow; non-members appear in a Friends tab to invite (own message or Strava email). Suggested Follows appear in feed, a Suggested tab and emails, from contacts or mutual connections; even a user who did not sync can be suggested if their email/phone is in someone else's synced contacts, and that person may be notified. Individual suggestions dismissible with X for 28 days; no setting to turn suggestions off. **[fact]**
- Beacon (safety) contacts are separate and not used for suggestions. **[fact]**
- Takeaway for ThirdPlace: Strava defers the social graph out of onboarding and ties it to a stated activation goal (one follow) plus a deferred, opt-in contact sync. **[inference]**

## Sources

Full table of every saved file: `strava.sources.md`. Dated sources:

- Mobbin, Strava iOS Onboarding flow, https://mobbin.com/flows/4f843ca4-a7d4-4ace-a924-613b749fcefe, upload date Jul 13, 2026.
- Apple App Store listing (marketing screenshots), https://apps.apple.com/us/app/strava-run-bike-walk/id426826309, checked 2026-11-29 (version 491.0.0).
- Reteno email gallery, https://gallery.reteno.com/flows/emails-strava, 2026-02-27.
  Also:
- Mobbin, Strava iOS Onboarding flow, upload date Jul 13, 2026 (screens).
- RevenueCat blog, "Building an engineering growth team and encouraging them to test", 2023-07-13 (Strava Director of Growth Engineering).
- Strava Support, "Syncing your Contacts and Connections with Strava", dated 2026-09-29.
- Reteno gallery, Strava app screens (published 2025-10-15), Strava emails (2026-02-27).
- ScreensDesign, "Strava Onboarding Design: 10 Recorded Screens Explained" (no date on page; older dark-theme version).
- GrowthX, Strava onboarding project (screens dated 2024-04-06; third-party).

## Technique tags

auth-first-signup, passwordless-email-code, social-login, one-question-per-screen, personalization-after-signup, sport-picker, privacy-microcopy, social-proof-closer, activation-metric-first-upload-plus-follow, contact-sync-optional, follow-suggestions, contextual-labelled-cta, tooltip-service, email-lifecycle, no-progress-bar, no-paywall-in-onboarding

Links added by the main session (2026-11-29) for the dated sources above:

- RevenueCat blog, "Building an engineering growth team and encouraging them to test" (Jason van der Merwe, Strava), https://www.revenuecat.com/blog/growth/building-an-engineering-growth-team-and-encouraging-them-to-test, 2023-07-13.
- Strava Support, "How Does Strava Use My Synced Contacts and Connections?", https://support.strava.com/en-us/articles/15402047-how-does-strava-use-my-synced-contacts-and-connections (suggested follows and Find Friends from synced contacts; page date not shown in the excerpt read).
- Purchasely, "8 Best App Onboarding Examples 2026" (Nicolas Tissier), https://www.purchasely.com/blog/app-onboarding-examples, 2026 (year from the title; no day shown). Says Strava's real onboarding is progressive, after the first recorded activities.
