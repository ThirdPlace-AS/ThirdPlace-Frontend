# Notion (mobile) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only.

Screens: `../screens/notion/A-pre-app/` (12: 11 Mobbin iOS, 1 web) and `../screens/notion/B-in-app/` (13: 5 Mobbin iOS, 8 web/desktop). Source table: `notion.sources.md`.

**Source caveats.**

- Mobbin (logged in, free tier) offered Notion on **iOS and Web only, no Android**. The one Onboarding flow is "Notion iOS", version label "Latest", **no recording date shown** (screens show "© 2026 Notion Labs" and a note dated May 24, 2026, so after May 2026). It is a **new-account, e-mail sign-up** path with Mobbin's demo user.
- The recording contains **no use-case question, no template pick, no permission prompt and no paywall**. Those exist on desktop/web (Candu, 2026-11-02) and are shown only as `web-` files; do not read them as mobile behaviour.
- Mobbin's last five screens in this flow are search/filter sheets, not first-session moments; they are in B only to show what the mobile home/search looks like.
- The Appcues 2018 files are the origin of the getting-started-page and template-suggestion techniques, not current UI.
- Mobbin images were captured as screenshots (about 224x560 px with Mobbin footer); signed URLs blocked direct download.

## WHAT (A, pre-app)

iOS, Mobbin flow, in order (read from the saved images):

| #   | Screen                        | Copy and controls seen                                                                                                                                                                                                                                                                                                            |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Splash                        | White screen, black Notion cube logo, no controls.                                                                                                                                                                                                                                                                                |
| 02  | Create account                | Notion mark. "Your AI workspace." / grey "Create your Notion account". Six full-width buttons: Google, Apple, Microsoft, Passkey, SSO, Email. "Existing user? Log in". Legal line (Terms & Conditions, Privacy Policy). Footer "Privacy & terms", "Need help?", "© 2026 Notion Labs, Inc."                                       |
| 03  | Email field                   | Email button tapped; the form scrolls up. Field "Enter your email address...", hint "Use an organization email to easily collaborate with teammates", blue "Continue".                                                                                                                                                            |
| 04  | Email typed                   | Address filled, clear (x) button, Continue active.                                                                                                                                                                                                                                                                                |
| 05  | Loading                       | Continue turns pale (sending).                                                                                                                                                                                                                                                                                                    |
| 06  | Error                         | Red "Offline." under Continue (a network error state caught in the recording).                                                                                                                                                                                                                                                    |
| 07  | Verification code             | New "Verification code" field "Enter code", "We sent a code to your inbox", Continue, "Resend in 25s". A typed **code**, not a link.                                                                                                                                                                                              |
| 08  | Code typed                    | Code entered, "Resend in 3s".                                                                                                                                                                                                                                                                                                     |
| 09  | Create your profile           | Back arrow (pale), "Upload photo (optional)" circle, "Enter your name" field, red "Name must not be empty" (validation shown), **pre-ticked** checkbox "I agree to Notion marketing communications" with unsubscribe note, pale "Next".                                                                                           |
| 10  | Home, first landing           | Top pills: avatar "A", Home (selected), chat, pages, inbox. Card "Introducing AI Meeting Notes: Transcribe and summarize meetings on the go, now with background recording" with x and blue "Create new meeting note". Section "Private": "Welcome to Notion!", "To Do List". Bottom bar: search, "Ask AI" field, compose button. |
| 11  | Home (same)                   | Same screen, second capture.                                                                                                                                                                                                                                                                                                      |
| 12  | (web, 2025) Use-case question | "How do you want to use Notion? This helps customize your experience": For work / For personal life / For school, each with a one-line sub-copy, Continue. Candu's slide with its own annotations (not Notion copy).                                                                                                              |

**Counts (iOS recording).**

- Screens launch to main app: 11 captured (10 distinct; 10/11 are the same home).
- Taps: about 4 deliberate taps to home (Email; Continue after email; Continue after code; Next after name), plus typing e-mail, code and name. Splash is automatic.
- Questions asked: **0** use-case questions in this recording; one profile field (name), optional photo. (A use-case question existed on web in 2025; whether it still exists is not stated by the source.)
- Account created: at the first interactive screen (screen 02), verified by e-mail code (07), named at 09.
- Permissions asked: none seen in the recording (notification primer unverified: not in Mobbin flow).
- Paywall position: none in A. On web, a "Try Business trial" offer appears in the first session (B, 06).

## WHAT (B, in-app)

Mobile first-session evidence is thin (Mobbin free tier only). What the sources show:

- **First home (mobile):** a seeded workspace with two pre-made pages ("Welcome to Notion!", "To Do List") under Private, and a dismissible announcement card (AI Meeting Notes) with one primary action. No coach marks or checklist visible. Search/Ask AI sits in a bottom bar (B 01-05: recents list, results for "Meeting", Sort sheet, Filters with "Title only" toggle, "Created by").
- **Empty states:** none shown on mobile (the workspace is never empty: seeded pages).
- **First core action (web 2026):** a trial checklist "Welcome to your trial: Create your ideal Notion step by step. Complete the steps to unlock a rare accessory" with four steps (capture meeting notes automatically, meet your agent, create a Morning Brief agent, get free setup help from a Notion expert) and a locked reward at the bottom; the header changes to "Keep going!" as steps complete (B 07-08). Personalising the AI (name, face) is shown in B 10; one-click template agent in B 11.
- **Templates (web 2018):** a "Get Started" page with a checkable list (slash command, drag, delete) plus a tip "One last thing! We added a few templates we think you might like" and a template picker with category tree and "Use This Template" (B 12-13).
- **Push/permission ask and day 1-3 return mechanics:** not shown in any source. Unverified. Only fact found: Notion's mobile settings offer email and mobile push notification options (notion.com help, mobile page, undated).
- **Trial timeline (web, Business trial):** reminder on Day 10, upgrade on Day 14 (Candu).

## WHY

- **fact:** Notion's iOS sign-up puts all providers (Google, Apple, Microsoft, Passkey, SSO, Email) on one screen and verifies e-mail by a typed code; the field hint pushes work e-mail for collaboration (screens 02-07).
- **fact:** The web 2025 flow asked one use-case question (work, personal, school) and previewed a UI that changed with the answer, then named the workspace and ran a guided tour (Candu, 2026-11-02). Appcues (2018 footage) says signup answers drive five suggested templates and that templates teach by using the interface with demo data.
- **fact:** The Getting Started page teaches by doing (checklist of core actions such as slash commands); Appcues praises it as learn-by-doing.
- **fact:** The 2026 trial checklist uses a locked reward ("rare accessory") and a changing header ("Keep going!") as completion motivation (Candu).
- **fact:** On mobile the home is seeded and shows an announcement card, so the user is never in an empty state (screens 10-11).
- **inference:** The seeded "Welcome to Notion!" and "To Do List" pages are the mobile stand-in for the older Getting Started checklist: value is visible before any input.
- **inference:** Asking only a name (and not a use-case question) on mobile keeps time-to-home short; segmentation is deferred to web/desktop, where setup is richer. Not confirmed by any source.
- **inference:** The pre-ticked marketing consent next to the name field trades consent quality for list growth.
- **inference:** Offline error captured at the first network step shows the e-mail-code design depends on connectivity at screen 05.

## HOW (numbers)

- No conversion, retention or A/B numbers for Notion onboarding were found in any source: **unverified**.
- Stated by Candu (2026-11-02, web trial, not onboarding performance): Business trial auto-renews at $24/seat/month unless cancelled; reminder Day 10, upgrade Day 14; a first agent run costs about 2.09 credits; an agent drafted a weekly recap in about 40 seconds.
- Notion's 2025 web onboarding had six steps (profile, check for team workspace, use-case question, answer-driven UI preview, name workspace, guided tour) (Candu).
- Recorded iOS flow: 4 deliberate taps and 3 text entries to home (counted from screens, this research).

## Technique tags

- all-providers sign-in screen (Google, Apple, Microsoft, Passkey, SSO, Email)
- e-mail verification code with resend timer
- work-email hint under the field
- optional profile photo
- pre-ticked marketing consent
- inline validation error ("Name must not be empty")
- seeded home pages (Welcome to Notion!, To Do List)
- dismissible feature announcement card with one primary action
- Ask AI in the bottom bar from the first session
- use-case question (web 2025: work / personal / school)
- answer-driven UI preview (web 2025)
- getting-started checklist page (2018 origin) and trial checklist with locked reward (2026 web)
- template suggestions after signup (2018 origin)
- trial offer with day-10 reminder (web)
- no permission prompt and no paywall in the mobile flow

## Sources

- Mobbin, Notion iOS Onboarding flow: https://mobbin.com/flows/5ed77200-e4f1-4053-b071-aa716a704569 (recording date not shown; viewed 2026-11-29)
- Candu, "How Notion crafts a personalized onboarding experience": https://candu.ai/blog/how-notion-crafts-a-personalized-onboarding-experience-6-lessons-to-guide-new-users (2026-11-02; web/desktop)
- Appcues GoodUX, "Notion's lightweight onboarding": https://goodux.appcues.com/blog/notions-lightweight-onboarding (article date not shown; footage from 2018; origin of getting-started page and template-suggestion techniques)
- Notion Help, Notion for mobile: https://www.notion.com/help/notion-for-mobile (no date shown; © 2026)
- aiuxplayground, Notion AI first-value comparison: https://aiuxplayground.com/teardowns/compare/ai-onboarding-first-value (updated 2026-07-11; Notion AI starts inside the doc, no wizard)
- Not fetched, search snippet only: Cultural Daily (April 2026, says Notion branched onboarding by user type): https://www.culturaldaily.com/how-notion-and-stripe-redesigned-their-ux-flows-as-they-scaled-and-what-growing-teams-can-take-from-it/ (claim unverified)
