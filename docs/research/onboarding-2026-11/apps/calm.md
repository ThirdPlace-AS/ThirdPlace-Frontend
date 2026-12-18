# Calm (mobile) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only.

Screens: `../screens/calm/A-pre-app/` (18: 10 from Mobbin, 8 from a second recording at screensdesign.com) and `../screens/calm/B-in-app/` (11: 9 from an old-version teardown, 2 from a 2016 Amplitude case study). Source table: `calm.sources.md`.

**Source caveats (read first).**

- Mobbin's Calm page is **iOS only** ("Calm iOS", rating "3.08 (4)", 187 screens). The free tier opens only the Onboarding flow (10 screens). No recording date is shown.
- The Mobbin flow is a **static screen recording**: the first screen is the words "take a deep breath" on a gradient; no breathing animation or guided breath was captured. I cannot say from these sources how long that screen stays up or whether it animates.
- The screensdesign.com recording (A 11-18) is a **different version** of the flow: system dialogs first, account before paywall. Its App Store sheet reads "Starting Apr 17, 2025" for a 1-week trial, so it was recorded about 2025-04-10 (inference). Prices differ ($69.99/yr there, $91.98/yr in Mobbin), so the Mobbin recording looks newer (inference). Calm runs variants, so treat both as samples.
- **B is thin and old.** The only first-session screens are from a Good UX by Appcues teardown whose UI is an old version (inferred about 2019; the article is undated, the site was published 2025-05-19) and two 2016 screens from Amplitude. Both are older than 2023 and kept because they are the origin of the techniques. No current in-app first session, empty state, push or e-mail screenshots were obtainable without Pro or login.

## WHAT (A, pre-app)

### Flow 1: Mobbin recording (newer version, iOS 393x852)

| #   | Screen                    | Copy and controls seen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | Splash                    | Blue-to-violet gradient, one line, lowercase: "take a deep breath". No controls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 02  | Goal question             | "What brings you to Calm ?" (logo script in the title). Sub: "We'll personalize recommendations based on your goals." Seven pill options with icons, in this order: Develop Gratitude, Reduce Anxiety, Reduce Stress, Build Self Esteem, Better Sleep, Improve Performance, Increase Happiness. White "Continue" button. Round X top left.                                                                                                                                                                                                                                                             |
| 03  | Goal, one picked          | "Reduce Stress" has a white outline. Same layout. (Single-select here; the old version allowed several.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 04  | Paywall, plans open       | Top: "Your plan is ready." / "Unlock Calm for free". Sheet "View Fewer Plans": under "7-Day Free Trial" Individual Yearly $91.98/yr ($7.67/mo.) "Save 56%", Family Yearly - 6 members $137.98/yr "Save up to 90%"; under "No Free Trial" Monthly $19.98/mo. ($239.76/yr). White "Try Free & Subscribe". Toggle "Remind me 2 days before renewal" (off) with a hint row "Enable notifications in Settings to receive your reminder before renewal" and an "Open Settings" link. Fine print: "Totally free for 7 days, then $7.67/month, billed annually at $91.98/year. Cancel anytime." X still shown. |
| 05  | Paywall, collapsed        | Benefit list: "Unlimited free access for 7 days", "50,000+ minutes of audio designed to relieve anxiety, stress, and more", "Soothing Sleep Stories narrated by familiar voices"; plan sheet shows only the Individual yearly card ("View More Plans").                                                                                                                                                                                                                                                                                                                                                |
| 06  | Paywall, scrolled         | Adds "Exclusive music for sleep and relaxation" and "Life-changing Calm Masterclasses taught by world-renowned experts".                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 07  | Source survey             | "How did you hear about Calm?" Ten radio rows: My employer, Friend or family, Article or blog, TV Ad, YouTube Influencer, Podcast Ad, Social media or online Ad, Therapist or health professional, App Store or Google, Other. No button visible.                                                                                                                                                                                                                                                                                                                                                      |
| 08  | Source survey, one picked | "App Store or Google" filled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 09  | Create account            | Calm logo, "Create an account to save your progress". Three white buttons: Continue with Email, Continue with Apple, Continue with Google. Legal line (Terms, Privacy Policy "which explains how to opt out of offers and promos"). "Have an account? Log In".                                                                                                                                                                                                                                                                                                                                         |
| 10  | Home, first landing       | Mountain-lake photo, Calm logo. Banner "Subscribe to Family Plan: Feel better together with 5 other members on a Calm Family Plan". "Good Afternoon". "Popular on Calm" row with a card "One-Minute Reset, Meditation - Chibs Okereke" (lock icon) and a second locked card. Start of "Today's Dailies". Bottom tabs: Home, Sleep, Discover, Profile, Premium. A lock on the cards says this recording is a non-subscriber state (inference: the paywall was dismissed).                                                                                                                               |

Counts for flow 1: 10 captured screens, 8 distinct states. Minimum taps from launch to the main app (inference from the screens: goal pick, Continue, dismiss or buy on the paywall, one source pick, one sign-in button): about 5 to 6, and the splash needs none. Questions asked: **2** (goal, source). Account created at screen 9, **after** the paywall and the survey. Permissions: **none shown** in this recording. Paywall at screen 4 of 10 (3rd interaction), before the account.

### Flow 2: screensdesign.com recording (about April 2025)

| #   | Screen               | Copy and controls seen                                                                                                                                                                                                                                                       |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11  | System dialog        | Over the gradient right after the "take a deep breath" splash: iOS alert "'Calm' Would Like to Send You Notifications. Notifications may include alerts, sounds, and icon badges. These can be configured in Settings." Don't Allow / Allow. **No primer screen before it.** |
| 12  | Tracking dialog      | Big "Welcome!" on dark blue, iOS App Tracking Transparency alert ("Allow 'Calm' to track your activity across other companies' apps and websites? This allows Calm to deliver personalized content recommendations and advertising.") Ask App Not to Track / Allow.          |
| 13  | Goal question        | Same question and sub-copy, **options in a different order** (Reduce Stress, Improve Performance, Increase Happiness, Build Self Esteem, Reduce Anxiety, Better Sleep, Develop Gratitude). Reduce Stress highlighted.                                                        |
| 14  | Create account       | "Create an account to save your progress", Email / Apple / Google.                                                                                                                                                                                                           |
| 15  | Account, e-mail form | Back arrow; three filled fields (name, e-mail, password with lock icon), "Continue".                                                                                                                                                                                         |
| 16  | Paywall              | "Your plan is ready. / Unlock Calm for free". Same benefit list. Yearly $69.99/yr (struck-through $179.88, $5.84/mo) with a "7-Day Free Trial" tag, Monthly $14.99/mo. "Try Free & Subscribe".                                                                               |
| 17  | App Store sheet      | "Calm Premium - 1-week free trial, Starting today; $69.99 per year, Starting Apr 17, 2025", "Confirm with Side Button".                                                                                                                                                      |
| 18  | Purchase confirm     | Alert "You're all set. Your purchase was successful."                                                                                                                                                                                                                        |

Counts for flow 2: about 8 screens to a purchase, **1** question (goal), account created at screen 14 (before the paywall), notification permission asked at screen 11 as a **bare system dialog, no primer, before any value or goal**, paywall at screen 16.

## WHAT (B, in-app)

Only old-version material (see caveats), so these are patterns, not the current app.

- **Goal answer changes the first recommendation.** After the goal and an "Are you interested in meditation?" question (Yes / Maybe / No / I don't know, "1 of 2"), a full-screen modal says "Recommended for you based on your responses" and offers the "Daily Calm: Your Journey Begins" card; swipeable modals then say "Recommended for your goal to reduce anxiety / reduce stress / improve focus", each with a "Day 1" card ("7 Days of Calming Anxiety", "7 Days of Managing Stress", "7 Days of Focus") and a play button. (B 02-05)
- **Home reflects it only lightly:** home shows Daily Calm and a featured session, with a tooltip "Start your journey here" on the first card. (B 06)
- **Tooltips for the first use of each area:** Meditate tab "Start your first meditation session here"; Home "Sleep better tonight" pointing at the Sleep tab; Sleep tab "Try your first sleep story here" (B 07-09).
- **First core action:** play a 7-day program's Day 1 or a Sleep Story (not shown to completion; a story player with a progress bar exists in the Appcues article).
- **First reminder ask (2016):** after the first meditation session, a screen titled "Mindfulness Reminder": alarm-clock icon, "Improve sleep, enhance focus, and boost your quality of life by practicing mindfulness daily", toggle "Reminder Enabled?", "Reminder Time 9:39 am", green "Set a Reminder" button, X to close; the resulting push says "It's time to meditate" (B 10-11).
- **Notification/permission ask in the newer app:** in flow 2 it comes first, as a bare system dialog; in the Mobbin flow the only notification-related control is the "Remind me 2 days before renewal" toggle on the paywall, with a link to Settings if notifications are off.
- **Day 1-3 return mechanics:** not observed. Calm's help text says Daily Calm is a new daily session and reminders live under Profile > Settings > Mindful Reminders (via search summaries; the support pages themselves blocked the fetch tool). The 2017 Amplitude article says the app shows longest streak, total sessions and total time, and a calendar. Empty states: not observed.

## WHY

- **Fact (Amplitude 2016-07-14):** Calm's reminder setting was buried in Settings and fewer than 1% of users found it; those who set a Daily Reminder showed almost 3x the retention of those who did not. The comparison alone was correlational, so Calm showed the prompt to a portion of new users after their first meditation session. Reminders set from that prompt gave the same lift as reminders set by users who found the setting on their own, which the article reads as the reminder causing the lift.
- **Fact (Amplitude 2017-04-12, Animalz author):** letting users choose their own reminder time makes notifications less likely to feel intrusive (author's own experience, stated as anecdote).
- **Fact (Good UX by Appcues, undated):** it frames the goal question as "declared data" that lets the app personalize without behaviour history, and says the home screen is personalised at once. **Inference:** the cost is one tap-and-Continue before the paywall; the payoff is "Your plan is ready" language on the paywall (both Calm flows use it), which presents the paywall as the result of the answers.
- **Fact (screensdesign.com):** its reviewer notes the 2025 flow asks for system permissions immediately, before value is shown, and suggests a warm-up screen first. **Inference:** Calm's own old Amplitude result suggests the strongest reminder moment is after a first session, not at launch, so the launch-time dialog is a weaker pattern than their own history.
- **Inference:** the "take a deep breath" opener is a mood-setting line, not a breathing exercise: nothing in the captured screens shows a guided breath or a timer. Its value is tone (one line, no form, no logo), not measured time-to-value.
- **Inference:** the paywall carries a "Remind me 2 days before renewal" toggle plus a Settings link, which both lowers trial-start anxiety and gets a notification opt-in with a stated reason. No source states Calm's intent or results for this.
- **Inference:** the source survey ("How did you hear about Calm?") is a marketing-attribution question, not personalisation; it gives the user nothing back. It sits after the paywall and before the account in the Mobbin recording, where drop-off cost is lowest.
- **Inference:** account creation framed as "save your progress" is a deferred, benefit-led account.

## HOW

Numbers only where a source states them.

| Item                                                                | Value                                                                                     | Source                         |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------ |
| Users who found the reminder setting before the change              | fewer than 1%                                                                             | Amplitude 2016-07-14           |
| Retention of users who set a daily reminder vs not                  | almost 3x                                                                                 | Amplitude 2016-07-14           |
| Share who set a reminder after seeing the post-first-session prompt | 40%                                                                                       | Amplitude 2016-07-14           |
| Lift still seen later                                               | "12+ weeks" (stated in the article's comment section)                                     | Amplitude 2016-07-14           |
| Prompt trigger                                                      | after first meditation session, shown to a portion of new users                           | Amplitude 2016-07-14           |
| Trial and prices seen on screen (Mobbin recording)                  | 7-day free trial; Individual $91.98/yr ($7.67/mo.), Family $137.98/yr, Monthly $19.98/mo. | Mobbin screens 04-05           |
| Trial and prices seen on screen (about April 2025)                  | 7-day free trial; $69.99/yr (shown struck-through from $179.88), $14.99/mo.               | screensdesign.com recording    |
| Renewal reminder control                                            | "Remind me 2 days before renewal"                                                         | Mobbin screen 04               |
| Goal options                                                        | 7 (Mobbin and 2025 recording)                                                             | screens                        |
| Questions before the home                                           | Mobbin: 2; 2025 recording: 1                                                              | screens                        |
| Sample sizes, significance, current retention or conversion effects | unverified                                                                                | none of the sources state them |
| Whether the goal changes the current home or first session          | unverified (only seen in the old version)                                                 | Appcues                        |
| Duration of the "take a deep breath" screen                         | unverified                                                                                | none                           |

## Technique tags

- value before form (one calming line, no form first; weak: no breathing exercise captured)
- goal question
- goal answer changes first recommendation (old version: "Recommended for your goal to ...")
- "Your plan is ready" paywall framing after the goal
- paywall before account
- account after commitment, "save your progress"
- deferred account
- renewal-reminder toggle on the paywall
- reminder prompt after first session (origin: Amplitude 2016)
- reminder with user-chosen time
- contextual first-use tooltips ("Start your first meditation session here")
- 7-day Day-1 program as recommended first session
- source-attribution survey (no user benefit)
- bare notification system dialog at launch (counter-example, 2025 recording)
- ATT dialog before value (counter-example)
- locked content with a plan banner on first home (non-subscriber state)

## Sources

- Mobbin, Calm iOS Onboarding flow, no recording date shown, viewed 2026-11-29: https://mobbin.com/flows/38549b00-2fe8-4fd1-914b-13c4905db245
- screensdesign.com, "Calm onboarding design", page undated, recording about 2025-04-10 (inferred from the App Store sheet): https://screensdesign.com/articles/calm-onboarding-design/
- Good UX by Appcues, "Calm app new user experience", undated (site published 2025-05-19), UI about 2019 (inferred; older than 2023, kept as the only source for goal-driven recommendations and tooltips): https://goodux.appcues.com/blog/calm-app-new-user-experience
- Amplitude, Alicia Shiu, "How Calm Increased Retention 3X With Amplitude", 2016-07-14 (older than 2023, kept as the origin of the post-first-session reminder prompt): https://amplitude.com/blog/2016/07/14/calm-increased-retention-amplitude/
- Amplitude, Jan-Erik Asplund, "Meditate every day", 2017-04-12 (older than 2023, same reason): https://amplitude.com/blog/2017/04/12/meditate-every-day
- Calm support, "How to Set Reminders" and "Daily Calm" (read through search summaries only; fetch blocked with 403; no date shown): https://support.calm.com/hc/en-us/articles/360008620774-How-to-Set-Reminders , https://support.calm.com/hc/en-us/articles/115005140414-Daily-Calm
