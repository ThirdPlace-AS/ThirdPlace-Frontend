# Duolingo (mobile) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only.

Screens: `../screens/duolingo/A-pre-app/` (20, flow order) and `../screens/duolingo/B-in-app/` (12). Source table: `duolingo.sources.md`.

**Source caveats.**

- **A** is Mobbin's "Duolingo iOS Onboarding Flow" (logged in, free tier; version label "Latest"; **recording date not shown**; Mobbin lists the flow as 20 screens, video length 1:25). Android was not offered. The recording is of a new English-speaker choosing French. The recording ends at "let's start at Score 10!" and does **not** include the first lesson, the sign-up/"create profile" step or any paywall, so those come from public sources.
- **B** is thin and mixed-age, because Mobbin's free tier only opens Onboarding flows. B-01, B-02 (Appcues teardown: the screenshots look about 2019 by their asset ids, page dated 2025-05-19; this is **inference**), B-03/B-04 (same article, older UI), B-11 (Duolingo blog, 2022-05-06, the path redesign), B-05..B-10 and B-12 (deconstructoroffun.com, page dated 2026-05-15, screenshots show Feb 2026). B-05 and B-06 are frames cut from a looping GIF. Older screens are marked as older. A reader should not assume B shows today's first session exactly.
- Botsi was not searched (no paywall in the recorded flow; see Sources). No account was created and no app was run.

## WHAT (A, pre-app)

20 screens, iOS 393x852 on Mobbin, as read from the saved images:

| #   | Screen              | Copy and controls seen                                                                                                                                                                                                                                      |
| --- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Splash              | Solid green, owl eyes logo, "duolingo" wordmark.                                                                                                                                                                                                            |
| 02  | Welcome             | Owl, "duolingo", "Learn for free. Forever." Buttons: "GET STARTED" (primary), "I ALREADY HAVE AN ACCOUNT" (secondary).                                                                                                                                      |
| 03  | Meet Duo            | Back arrow. Owl bubble: "Hi there! I'm Duo!" "CONTINUE".                                                                                                                                                                                                    |
| 04  | Seven questions     | Owl bubble: "Just **7 quick questions** before we start your first lesson!" "CONTINUE".                                                                                                                                                                     |
| 05  | Pick a language     | Thin progress bar starts. Owl: "What would you like to learn?" Section "For English speakers": Spanish, French, German, Italian, Intermediate English, Japanese ... (flags, list scrolls). "CONTINUE" disabled.                                             |
| 06  | Language chosen     | French highlighted blue, "CONTINUE" enabled.                                                                                                                                                                                                                |
| 07  | Course building     | Owl with books. "COURSE BUILDING...", "Get ready to join the **7 million people** currently learning French with Duolingo!" Auto-advances (no button).                                                                                                      |
| 08  | Level               | "How much French do you know?" Five rows with signal-bar icons: I'm new to French / I know some common words / I can have basic conversations / I can talk about various topics / I can discuss most topics in detail. "I know some common words" selected. |
| 09  | Reason              | "Why are you learning French?" Rows with icons and checkboxes: Just for fun, Boost my career, Spend time productively, Connect with people, Prepare for travel, Support my education, Other. "CONTINUE" disabled until one is ticked.                       |
| 10  | Reason chosen       | Multi-select: three ticked (fun, productively, connect).                                                                                                                                                                                                    |
| 11  | Routine intro       | Owl: "Let's set up a learning routine!" "CONTINUE". Progress bar about 1/3.                                                                                                                                                                                 |
| 12  | Daily goal          | "What's your daily learning goal?" 5 min/day Casual, 10 min/day Regular, 15 min/day Serious, 20 min/day Intense. 10 selected. Button "I'M COMMITTED".                                                                                                       |
| 13  | Payoff of the goal  | Owl: "That's **50 words** in your first week!" "CONTINUE".                                                                                                                                                                                                  |
| 14  | Notification primer | Owl: "I'll remind you to practice so it becomes a habit!" The iOS permission dialog ("Duolingo" Would Like to Send You Notifications, Don't Allow / Allow) is shown inside the screen with an arrow pointing at Allow. Button "REMIND ME TO PRACTICE".      |
| 15  | Widget primer       | Owl: "I'll cheer you on from your home screen!" Phone illustration with a widget showing a flame "1". "ADD WIDGET", text link "NOT NOW".                                                                                                                    |
| 16  | Outcomes            | Owl: "Here's what you can achieve in 3 months!" Three items: Converse with confidence; Build up your vocabulary; Develop a learning habit (each with one line). "CONTINUE". Progress bar about 3/4.                                                         |
| 17  | Plan choice         | Owl: "How do you want to get started?" Two cards: "Super Duolingo, Faster progress, no ads" (badge RECOMMENDED), "Learn for free, Core learning features, with ads".                                                                                        |
| 18  | Free chosen         | "Learn for free" selected; owl: "Awesome! You can upgrade anytime." "CONTINUE".                                                                                                                                                                             |
| 19  | Start point         | "Where would you like to start?" Two cards: "Start from scratch, Take the easiest lesson of the French course"; "Find my level, Let Duo recommend where you should start learning" (badge RECOMMENDED, selected).                                           |
| 20  | Starting score      | Owl: "Since you know a few words, let's start at **Score 10**!" "CONTINUE". Progress bar gone, back arrow only.                                                                                                                                             |

Counts and positions (from this recording unless said otherwise):

- **Screens from launch to the end of the recording:** 20. Roughly 23 taps (about 12 "CONTINUE"-style taps plus the picks).
- **Questions asked:** copy promises "7 quick questions" (04). I count **6 choice screens** (language, level, reason, daily goal, plan, start point) plus 2 permission-style asks (notifications, widget). The 7 vs 6 gap is **unexplained** (maybe the first lesson or the placement test counts).
- **Account creation:** not in this recording, so **after value**: no e-mail, name, age or password asked in A. Public sources agree that the "create a profile" step comes after the first lesson, with a "Later" option (B-02; Appcues, Product Breakdown).
- **Permissions:** push notifications asked at 14, **after** the goal and routine questions (after commitment), as a custom primer with the OS dialog shown in it. Widget asked at 15. No location, contacts or camera.
- **Paywall:** none as a screen. The plan choice (17) is a soft upsell with "Learn for free" available; "Super Duolingo" carries a RECOMMENDED badge. A hard paywall is **not seen**.
- **Progress bar:** appears at 05, grows with each step (about 1/3 at 11, 3/4 at 16), disappears at 20. Owl bubbles carry the questions in 05 to 19.
- **Personalisation payoff:** answers feed back at once: 07 uses the language, 13 uses the daily goal ("50 words in your first week"), 20 uses the level ("Score 10").

## WHAT (B, in-app)

12 screens; see the caveat above for their ages. Read from the saved images.

| #    | Screen                                   | What it shows                                                                                                                                                                                                                                                     |
| ---- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-01 | First lesson done (older, about 2019)    | "Lesson Complete! 10 XP", a 0-day ring, week dots, "You are 10 XP away from your daily goal." "CONTINUE".                                                                                                                                                         |
| B-02 | Create profile (older)                   | Owl with phone. "Time to create a profile!" "Create a profile to save your progress and continue learning for free." "CREATE PROFILE" and a text link "LATER".                                                                                                    |
| B-03 | Path home, first unit (older)            | Top bar with language flag, streak, hearts; a first lesson circle with the owl; the "START" bubble. Bottom tabs.                                                                                                                                                  |
| B-04 | Placement dialog (older)                 | "Take a test to jump ahead!" "It takes about 5 minutes, and adapts to your level..." "START" / "CANCEL".                                                                                                                                                          |
| B-05 | First streak, day 1 (variant, 2026 page) | "Can you practice every day?" Owl with flame, "1 day streak", Monday ticked, button "I'M COMMITTED". Per the source this comes before the sign-up screen; the Mobbin flow in A does not show it, so this is a **variant or a different cohort/time** (inference). |
| B-06 | Streak goal picker (variant)             | "Let's commit to learning with a Streak Goal!" 3 days earns 30 gems, 5 days 500 gems, 7 days 700 gems, "COMMIT TO MY GOAL".                                                                                                                                       |
| B-07 | Streak increment after a lesson          | Dark screen, flame, "21 day streak", week row with ticks, "Keep learning tomorrow to make it 22!" "CONTINUE". Returning-user view, Feb 2026.                                                                                                                      |
| B-08 | Streak calendar                          | Personal / Friends tabs, "28 day streak!", "Keep your Perfect Streak by doing a lesson every day!", month calendar, 20 days practiced, 3 freezes used.                                                                                                            |
| B-09 | Streak freeze refilled                   | "We refilled your Streak Freezes for hitting your streak milestone!" "PROTECT MY STREAK".                                                                                                                                                                         |
| B-10 | Streak goal and protection               | Streak Goal bar 14/30, Streak Protection "7-day Streak Shield", Streak Society "Special Milestone Chest, Reach a 30 day streak", locked.                                                                                                                          |
| B-11 | Path redesign (2022 blog)                | Before and after of the home screen: skill tree to a vertical path with Unit 1, "START" bubble, owl. Shows the first-session home layout of 2022.                                                                                                                 |
| B-12 | Widget                                   | Home-screen widget: flame "88", "Get started early!" with the owl peeking. One of about ten creatives that rotate during the day (source says; **not verified** by me).                                                                                           |

First-session moments:

- **First home screen:** after onboarding the learner lands on the path with a single highlighted "START" node (B-03, B-11). The first lesson is the first core action, run **inside** the onboarding journey, with the account step after it (Appcues; Product Breakdown).
- **Hints / coach marks:** the owl is the coach. Features are introduced with slide-out modals on the main page or full-screen modals between lessons (UX breakdown cited by search; **not seen in my screens**, treat as unverified).
- **Checklist / progress:** thin progress bar in onboarding (A); week dots and "10 XP away from your daily goal" after the first lesson (B-01).
- **First notification ask:** inside onboarding at A-14, not in-app. Later pushes: streak reminders, a "last chance" push before midnight if the streak is at risk (deconstructoroffun, 2026), and the widget.
- **Day 1-3 return mechanics:** streak (B-05..B-10), streak goal with gem rewards (B-06), push at roughly 23.5 hours after the last session (First Round 2017, an old test), e-mails that mention streaks near the top (one secondary source, unverified). I did not receive Duolingo's own e-mails or pushes, so there are **no screenshots of return mails/pushes**.

## WHY

Each point is marked **fact** (a source says it, cited) or **inference** (my reading).

- **fact:** Duolingo found that moving the sign-up screen back a few steps, so users try a lesson first, raised daily active users by about 20% (First Round Review, 2017-07-17).
- **fact:** The sign-up pages that can be skipped with "Later" are "soft walls"; a "hard wall" that requires sign-up after several lessons did much worse without soft walls first (First Round Review, 2017-07-17).
- **inference:** The long, friendly question run (A-05 to A-19) works as an investment before any ask: each answer is cheap, reversible (back arrow on every screen) and is used straight away (07, 13, 20), which makes the questions feel like setting up a plan, not a form.
- **inference:** The owl bubble puts every question in one voice, so 6 choice screens read as a conversation. Three of the questions (language, level, reason) look like they are about the product but also tell Duolingo the course and difficulty.
- **inference:** The notification ask (14) comes after the user has set a daily goal and said "I'm committed" (12), so the "remind me" ask is a consequence of what they just chose. The OS dialog is drawn inside the screen as a preview and the button says "REMIND ME TO PRACTICE", not "Allow".
- **inference:** The plan screen (17, 18) shows the paid plan as RECOMMENDED but makes free the easy second card and answers with "You can upgrade anytime", so it reads as a soft upsell, not a wall. This fits "Learn for free. Forever." on the welcome screen.
- **fact:** Users who reach a 10-day streak drop off much less, but the former CPO says this is likely correlation and selection bias (Lenny's Newsletter, 2023-02-28). The share of DAU with a 7+ day streak rose almost 3x to more than half of DAU (same source).
- **inference:** The day-1 streak screen and goal picker (B-05, B-06) in the 2026 variant make the habit loop the end of onboarding, before the account, so the first thing the user "owns" is a streak, not a profile.
- **fact:** The company protects the notification channel: more volume needs strong justification and CEO approval; the team optimises timing, templates and copy instead (Lenny's Newsletter, 2023-02-28).

## HOW

Numbers only where a source states them; everything else is **unverified**.

- Moving sign-up back a few steps: about +20% DAU (First Round Review, 2017-07-17; the original test was run before the author joined; this is the origin of the technique, older than 2023).
- Optimising soft and hard walls together: +8.2% DAU, about three years after the first test (same source).
- Red notification dot on the app icon: +6% DAU, a second version +1.6%; personalised "Hi, it's Duo" copy: +5% DAU; send time settled at 23.5 hours after the last session; in-app coach messages: +7.2% D14 retention (same source, 2017).
- Share of DAU with 7+ day streak: almost 3x, to over half of DAU (Lenny's Newsletter, 2023-02-28). Referral program for new users: "only 3%" more new users (same).
- Onboarding duration: Mobbin lists the recording as 1:25 long (so a fast tap-through is about 1.5 minutes); real users take longer. **Not a Duolingo statistic.**
- Conversion of the 20-screen question run, drop-off per screen, the lift from the 7-questions promise, the plan-choice mix: **unverified** (no source found).
- The screensdesign.com teardown says outright that its examples do not prove conversion, retention or revenue.

## Technique tags

- value before sign-up (first lesson, then "create profile", with "Later")
- deferred account (profile after the first lesson)
- soft wall vs hard wall
- mascot as the guide (owl speech bubbles for every question)
- "N quick questions" promise before a long question run
- progress bar from the first question
- goal question with an immediate payoff ("50 words in your first week")
- level self-assessment with a visible consequence ("Score 10")
- social-proof loading screen ("7 million people currently learning French")
- multi-select reason question
- commitment button ("I'M COMMITTED")
- notification primer after commitment (OS dialog previewed inside the screen)
- widget primer with a "Not now" link
- 3-month outcome preview
- soft upsell with free as default ("upgrade anytime")
- recommended badge (plan, "Find my level")
- day-1 streak and streak goal with gem rewards (variant)
- streak freeze refill and milestone rewards (retention)

## Sources

All pages read 2026-11-29. See `duolingo.sources.md` for the per-screenshot table and skipped sources.

1. Mobbin, Duolingo iOS Onboarding Flow, https://mobbin.com/flows/b0b4f93f-5637-46ec-9d77-49ecda6b991d (recording date not shown).
2. First Round Review, "The Tenets of A/B Testing from Duolingo's Master Growth Hacker", https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker/ (2017-07-17; origin of delayed sign-up and soft walls).
3. Lenny's Newsletter (Jorge Mazal), "How Duolingo reignited user growth", https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth (2023-02-28).
4. Appcues, "Duolingo's delightful user onboarding experience", https://goodux.appcues.com/blog/duolingo-user-onboarding (page dated 2025-05-19; screenshots older).
5. Duolingo Blog, "Introducing the new Duolingo learning path", https://blog.duolingo.com/new-duolingo-home-screen-design (2022-05-06, modified 2025-06-13).
6. Duolingo Deconstructor of Fun, streaks, https://duolingo.deconstructoroffun.com/mechanics/streaks (2026-05-15).
7. screensdesign.com, Duolingo onboarding design, https://screensdesign.com/articles/duolingo-onboarding-design/ (publish date not stated; text source only, no conversion data).
