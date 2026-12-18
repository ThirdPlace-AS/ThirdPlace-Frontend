# Fastic (intermittent fasting) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only. Fastic matters here as the **long quiz-funnel contrast**.

Screens: `../screens/fastic/A-pre-app/` (5) and `../screens/fastic/B-in-app/` (7: 2 real in-app frames, 5 App Store marketing shots). Source table: `fastic.sources.md`.

**Source caveats (read first).**

- **Mobbin: Fastic was not found.** Logged-in free-tier iOS search for "Fastic" returned no app (only "Text in Screenshot" and "Request app"). Android was not searched separately. Skipped, see sources file.
- The A frames and B-01/02 are **video stills from screensdesign.com's Fastic showcase** (iOS, "Fastic AI Food Calorie Scanner", 640x1384, watermarked "screensdesign"). The page shows **no recording date**. The quiz shows the persona "Julia", 57 kg to 50 kg, "Tailored for beginners". It is a recorded run, not a live run by me.
- Only **5 of 68** onboarding steps could be saved as images. The rest of the quiz (birthday, height, weight, activity, eating windows, education screens, paywall, spin-the-wheel) is described in text from the same page and a podcast, not seen by me. Rows marked "seen" come from the saved images; everything else is "text only".
- B 03 to 07 are **App Store marketing images** (listing version 1.273.0, updated 2026-11-08 per Apple's lookup API), not a recorded first session. They show real UI but are composed marketing frames.
- No Botsi, Superwall or Pageflows Fastic teardown was found in search. Reteno's gallery has a Fastic flow ("1 of 74", published 21.07.2025) but its screens are login-gated; skipped.

## WHAT (A, pre-app)

Seen on screen (5 images, iOS):

| #   | Screen                       | Copy and controls seen                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | Goals question               | Back arrow (circle), segmented progress bar at top (4 segments visible, the first just started). Title "What are your current goals?". Single-column cards with an icon, label and radio: Lose weight (selected, green tint, check), Get healthier, Look better, Reduce stress, Sleep better. Full-width green "Continue" at the bottom.                                                                                                                                                         |
| 02  | Pregnant or nursing question | Same chrome, first progress segment now full. "Are you pregnant or nursing?". Cards: Neither pregnant nor nursing (selected), Pregnant, Breastfeeding, Don't want to answer that. "Continue". A safety screen, not personalisation.                                                                                                                                                                                                                                                              |
| 03  | Goal affirmation             | Mascot bear with raised arms, full-screen confetti. "Losing **7.0 kg** is an achievable goal. You've got this!" plus "89% of users see noticeable results with Fastic's plan, and find it easy to sustain their progress". The 7.0 kg is the user's own earlier answer, echoed back. "Continue". Progress bar still visible.                                                                                                                                                                     |
| 04  | Plan reveal                  | No progress bar. "Julia, your personal plan is ready!" Four ticked bullets: Improve health and lose weight; Tailored for beginners; Lasting results, no yo-yo effect; Adapted to a fairly active lifestyle. "Reach your goal in **14 weeks**", "You'll see visible results in just 3 weeks". Card "Projected Progress": curve 57 kg today to 50 kg on Jul 15 with three dots (Current weight, Visible results, Goal). A "Summary of your plan" section starts under the fold. Sticky "Continue". |
| 05  | Code worked / offer          | Dark blue, gift box with confetti. "You're In!" and "Your code worked! Enjoy your exclusive offer!" Fastic power-icon logo in the box. No button visible in the frame. Position in the flow is **inference**: screensdesign says a spin-the-wheel discount follows a dismissed first paywall, and this reads as that reward screen.                                                                                                                                                              |

Text only (screensdesign timestamps, Appic podcast, Reteno tags), not seen by me:

- Live BMI calculator that updates while the user moves the weight control; animations explaining stages of fasting; a second block with nutrition, activity level and eating windows; a medical-board and studies trust section; a warning to see a doctor for possible eating-disorder risk; the push permission ask "with an explanation of why"; first paywall at the end of the quiz (framed as unlocking the personalised program); spin-the-wheel discount on dismissing it. Reteno tags the flow: long flow (30+ steps), money-back guarantee, testimonials, welcome gift/discount.

Counts:

- **Screens:** 68 onboarding steps (screensdesign); Reteno shows "1 of 74" and no definitive count. I saw 5.
- **Taps from launch to the main app:** unverified (no full recording seen). About one "Continue" tap per step, so tens of taps; that is inference. Podcast: a full run takes **at least 2 to 3 minutes** if every question is answered.
- **Questions asked:** exact number unverified. Known categories: goal, pregnancy/nursing, birthday, gender, height, weight, goal weight, nutrition, activity, eating windows (Appic).
- **Account creation:** the Reteno gallery lists sign-in screens that ask for a 6-digit e-mail code or Google, but I could not see where in the flow they sit. Position: unverified. The persona already has a name ("Julia") before the plan, so a name is collected inside the quiz.
- **Permissions:** push is asked **during onboarding with an explanation** (Appic, 2022). Exact screen unverified. A GDPR-style "Consent / Manage options" modal appears over the first Today screen (B-01).
- **Paywall:** at the **end of the quiz, after the plan reveal**, then a discount wheel if dismissed. The page labels it "No Free Trial - Soft Paywall": free users get the app with Plus features tagged or locked (screensdesign). One user review mentions a 3-day trial, so trial status varies (unverified).

## WHAT (B, in-app)

Seen: B-01 shows the **first Today screen**. A full-screen consent card ("Join the Fastic journey!" long marketing paragraph, green "Consent", "Manage options") sits over the home. Behind it: top stats row (star 0, flame 0, 0h) and a **six-item tab bar: Today, Fast, Meals, Score, Workout, Julia (profile)**, with red badges on Score and Profile. B-02 is a feature intro: "Introducing: Snap your Meal", photo of a bowl in a green viewfinder, "Effortless Meal Nutrients Analysis", buttons "Try it out" and "Got it".

Text only (screensdesign timestamps): the main dashboard centres on the fasting timer; contextual mini-tutorials appear the **first time a user starts a fast**; gamification rewards (flames, stars, "Frosties") show up later in the video; repeated purchase prompts and pop-ups appear after key actions (the page calls them potentially aggressive); free users see tagged or locked premium features.

- **Does the first home reflect the answers?** Only partly shown. Today header stats start at zero. The listing's timer shot shows "My plan 16:8" (B-03), which fits a plan picked in the quiz, but I did not see the plan carried onto Today in a recording. Unverified.
- **First core action:** start the first fast (timer is the centre of the dashboard; mini-tutorial on first start).
- **Checklist:** none seen or reported.
- **Push ask and reminders:** Fastic's help centre lists reminder types a user can set in Profile > Notifications: water, steps, fasting, sleep, habits, meal tracking, Academy, goals; if notifications are off the user is sent to phone settings. A review says the app reminds you when the fasting window starts and ends.
- **Day 1 to 3 return mechanics:** not shown in any source I could read. Reteno's push/e-mail gallery is login-gated. Unverified.
- B 03 to 07 (store images): fasting timer ring with "My plan 16:8" and 12:32:02 remaining; meal scanner; Fastic Score 96 of 100 with water, steps, meals; Healthy Habits "21 Day Weight Loss Challenge"; water logging sheet. They show what the product offers after onboarding, not a first session.

## WHY

- **Long quiz exists because personalisation needs input**, and the flow also educates and builds trust. **fact**: Tobias Boerner (Appic), Subscription League ep. 15, 2022-12-07. He also says long onboarding is not right for every app; it depends on whether the app needs the data.
- **Explain why each piece of data is asked** to reassure users. **fact**: same episode (Nicolas Tissier).
- **Paywall right after onboarding, once trust is built.** **fact**: same episode says it works best there; it does not confirm Fastic's own placement.
- **Medical-board/studies screens and doctor warnings** exist because a health product must be taken seriously. **fact**: same episode.
- **Push ask inside onboarding with a reason** helps conversion. **fact**: Boerner's claim in the same episode, no number.
- **Long, quiz-led health flows earn more per open, but not causally.** **fact**: Adapty State of Onboarding (benchmarks stated as Nov 2025 to Oct 2026): 21+ screens $1.39 per open vs $0.36 for 1 to 5; the report says it is not causal.
- **Affirmation and plan reveal turn the quiz into an investment, so the paywall feels like unlocking something already made.** **inference**: screens 03 and 04 return the user's 7.0 kg and a date. Screensdesign frames the paywall as unlocking the personalised program (**fact**).
- **Segmented progress bar and confetti keep a 68-step run feeling like short chapters.** **inference** (bar is segmented in 01 to 03; it disappears on the reveal).
- **Pregnant/nursing question and eating-disorder warning are risk-gating, not conversion tactics.** **inference** from the screen; Appic says the warning exists (**fact**).
- **Discount wheel after paywall dismissal** is a second chance at conversion. **fact** that it exists (screensdesign); the reason is **inference**.

## HOW (numbers only where a source states them)

- 68 onboarding steps (screensdesign.com showcase, no date). Reteno: "1 of 74", 56 variants, flow published 21.07.2025.
- Full run at least 2 to 3 minutes (Appic, 2022-12-07).
- Screensdesign video timestamps: quiz about 00:18 to 05:55; first paywall about 06:17; wheel about 07:36; dashboard about 08:00 (video time, not user time).
- Goal affirmation copy "89% of users see noticeable results" and the reveal "14 weeks / visible results in 3 weeks" are copy in a recording for one persona. Source of the 89%: **unverified**.
- Adapty benchmarks (not Fastic-specific): H&F median onboarding 12 screens; completion 65.1%; 2.38% of opens become paid; 14 of 20 top apps put the first paywall at the end of onboarding; only 2 of 20 show it directly after a "plan ready" screen; 39% of top apps use a notification "permission warm-up" screen.
- Appic rules of thumb (not Fastic-specific): 70 to 80% completion is strong; about 1,000 signups per day for reliable A/B tests.
- Fastic conversion, drop-off per step, trial length and price: **unverified**.

## Technique tags

- long quiz (68 steps)
- sectioned progress bar (segments, hidden on reveal)
- one question per screen, single-select icon cards
- answer echo (7.0 kg, name, date on the plan)
- confetti and mascot affirmation interstitial
- live BMI calculator
- fasting-stage education animations
- medical-board trust section
- risk gate (pregnancy, eating-disorder warning)
- plan reveal with projected-progress chart
- paywall after plan (end of quiz)
- discount wheel after paywall dismissal
- push ask in onboarding with reasons
- consent modal over first home
- timer-centred home (Today, Fast, Meals, Score, Workout)
- first-use mini-tutorial when the first fast starts
- feature intro sheet ("Snap your Meal")
- soft paywall, locked Plus tags in the free app

## What would NOT fit a social discovery app

- **68 steps and a 2 to 3 minute quiz.** Fastic can charge that cost because the product does not work without the plan and the payoff is a personal result. A discovery app's value is other people and places; a long quiz delays the first good result. (inference)
- **Body-weight data and goal-date projections.** Not our domain.
- **Paywall at the end of the funnel.** ThirdPlace has no payment surface in this phase (payments are structure only per CLAUDE.md).
- **Spin-the-wheel discounts, "89% of users" claims, repeat purchase pop-ups.** Conflict with our no-invented-counts and no-dark-pattern rules.
- **Plan reveal with promised outcomes** would be an invented promise for us; we can echo chosen interests, not predict results.
- **Quiz before account** suits a solo tool. For social features the account and 18+ gate come first.
- What might transfer: answer echo on the first home, segmented progress, one clear first action on home, a push ask with a stated reason.

## Sources

1. screensdesign.com, Fastic AI Food Calorie Scanner showcase (68 steps, timestamps, "No Free Trial - Soft Paywall"). Page date not shown. https://screensdesign.com/showcase/fastic-ai-food-calorie-scanner (read 2026-11-29)
2. Subscription League ep. 15, "Appic - All about subscription app onboarding with Tobias Boerner", published 2022-12-07 (older than 2023; cited as the origin of the "long onboarding for personalisation" argument, from Fastic's own growth partner). https://www.buzzsprout.com/1928263/episodes/11749382-appic-all-about-subscription-app-onboarding-with-tobias-boerner
3. Adapty, State of Onboarding 2026 (benchmarks stated as Nov 2025 to Oct 2026). https://adapty.io/state-of-onboarding/report/
4. Reteno gallery, Fastic AI onboarding flow, published 21.07.2025 (tags and step count only; screens gated). https://gallery.reteno.com/flows/app-screens-fastic-ai
5. Fastic help centre, Reminders: managing your notification settings (undated). https://fastic.freshdesk.com/support/solutions/articles/47001218654-reminders-managing-your-notification-settings
6. Apple App Store listing for Fastic (id 1459260306), version 1.273.0 released 2026-11-08. https://apps.apple.com/us/app/fastic-ai-food-scan-fasting/id1459260306

Full file-by-file table: `fastic.sources.md`.
