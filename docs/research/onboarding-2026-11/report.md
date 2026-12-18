# Onboarding research, November 2026: ThirdPlace against eleven apps

Researched 2026-11-29. Research and design only: no app code changed, no dependency added.

Files in this folder:

- `report.md` (this file): §1 our flow, §2 the eleven apps, §3 synthesis.
- `mockup.html`: §4, current against proposed flow at 390×844.
- `sources.md`: every source and screenshot with its URL and date.
- `apps/<app>.md`: one research note per app (WHAT A, WHAT B, WHY, HOW, technique tags, sources).
- `apps/thirdplace-walk.md`: the emulator walk log (guest path, sign-up and the new account's five tabs on the emulator; the guest's tabs, login, a chat thread and the Sted wizard on the phone; see §1.6).
- `screens/thirdplace/`: our own screens (committed).
- `screens/<app>/A-pre-app` and `B-in-app`: third-party screenshots, kept **local only** (gitignored, the repo is public). `sources.md` lists each file with its source and date; this report does not link or embed them.

How to read the evidence:

- **fact**: a source shows or says it (the app note cites it).
- **inference**: our reading of a screen or source.
- **unverified**: no source found; the claim is not relied on.
- Source depth, against the brief's bar (dated 2023 or later; earlier only as a technique's origin): ten of the eleven apps meet it. **Calm does not:** its 2023+ sources carry inferred dates only (a screensdesign teardown recorded about 2025-04, an Appcues page on a site published 2025 that shows about-2019 UI); its two Amplitude posts (2016, 2017) are kept as the origin of the reminder technique. **DoorDash just meets it:** TechCrunch 2025-09-30, its App Store release 2026-11-28 and one 2026 article dated by year only. Fastic's 2022 podcast is pre-2023 and not a technique origin; its three 2023+ sources (Adapty 2026, Reteno 2025-07-21, App Store 2026-11-08) meet the bar without it.
- Most A (pre-app) material is one Mobbin recording per app (free tier: onboarding flows only, often no recording date). Most B (in-app) material is store art, help-centre images, e-mails and teardowns, not a recorded first session. §3's tables therefore have a fourth mark, "not observed", for points the material does not cover.

---

## 1. Our flow today

### 1.1 Goal (confirmed by the user, 2026-11-29)

> Onboarding must take a new person from first launch through sign-up (their preferences first, then the account with the 18+ check) to a first meaningful discovery: real places, experiences or groups near them that they can save, join or chat about, giving only the answers they choose; browsing as a guest stays available as the secondary path. What they answer (skipped means unknown, not no) must visibly shape For deg and Sveip, permissions are asked in context when a feature needs them, and every new user ends with one clear next step instead of having to guess.

Every finding in §3 is ranked by how much it moves the app toward this goal.

### 1.2 Constraints a redesign must respect

- CLAUDE.md: no invented rules, counts or copy; no demo markers; pages, not modals; system back steps back; payments structure only.
- Founder answers 2026-11-19 (`docs/decisions/FOUNDER_ANSWERS_2026-11-19.md`):
  - #1 guests browse only, and sign-in returns to the same spot
  - #3 18+ is checked at account creation
  - #4 onboarding answers order For deg and Sveip by matching interest, hiding nothing
  - #5 honest empty states with one next step, plus Kom i gang on Profil
  - #6 permissions asked in context: location when the map needs it, notifications after the first join or message, with the reason
  - #19 discovery modes stay non-personalised until a ranking contract exists
- SCREEN_INVENTORY:
  - Founder decision 2026-11-06: onboarding comes first and the account last. Its text says the 18+ birthday stays early, in "Dette er deg".
  - Founder decision 2026-11-17, "Keep 8, regroup": eight steps, one topic each, "Hopp over" on the optional steps, and **no "why we ask" line** ("it would state a rule the spec does not have").
- Earlier work this repeats or touches:
  - Review proposal PR-02 «Start som ender i forslag» (2026-11-18, `docs/reviews/FULL_REVIEW_2026-11-18.md` §5d) proposed four steps ending on matched items. It was not built.
  - PR-11 (map card strip) was declined on 2026-11-25 and is not proposed again here.

### 1.3 Part A inventory: first launch to the main app

Each row is a screen in the order a new Utforsker meets it. Rows A1 to A12 and G1 were walked on the emulator on 2026-11-29 (screenshots `screens/thirdplace/A-pre-app/01` to `15`); the splash is a single frame and was not captured. Times come from the 2026-11-18 phone review (JR1, O.md) unless stated.

| #   | Screen                                                                                                                                       | File                        | Purpose                                                              | Taps and inputs  | What the user learns                               | Friction   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------- | ---------------- | -------------------------------------------------- | ---------- |
| A0  | Splash: pink, mark, "ThirdPlace", "Finn folk og steder i byen din"                                                                           | `app/index.tsx`             | Brand while the app loads                                            | 0 (auto)         | The name                                           | none       |
| A1  | Velkommen hjem: photo, "Finn ditt neste stamsted i nabolaget.", **Kom i gang**, **Fortsett som gjest**, "Allerede medlem? Logg inn" (walked) | `app/(auth)/welcome.tsx`    | Choose a path                                                        | 1                | One line of pitch                                  | F-A1       |
| A2  | Hvem er du? (Utforsker, Skaper "Åpnes senere", Bedrift, Enterprise), "Du kan endre dette senere."                                            | `app/onboarding.tsx` step 0 | Role; Bedrift and Enterprise branch to `app/business-onboarding.tsx` | 1 + Fortsett     | That roles exist                                   | F-A2       |
| A3  | Dette er deg: photo, Navn, Fødselsdag (18+ gate, `UnderageScreen.tsx`), Bio                                                                  | step 1                      | Profile basics and the age check                                     | typing + 1       | "Slik vil andre se deg på ThirdPlace."             | F-A3, F-A4 |
| A4  | Slik er du sosialt: Personlighet, Planleggingsstil, Sosial komfort, Energinivå (optional)                                                    | step 2                      | Social style                                                         | 0 to 4 picks + 1 | Nothing comes back                                 | F-A5       |
| A5  | Hva ser du etter? (Møte folk, Utforske, Arrangementer …, optional)                                                                           | step 3                      | Intents                                                              | 0+ picks + 1     | Nothing comes back                                 | F-A5       |
| A6  | Hva liker du? (84 interests, `InterestPicker`, minimum 5)                                                                                    | step 4                      | Interests                                                            | ≥ 5 picks + 1    | "Velg minst 5 interesser."                         | F-A6       |
| A7  | Dine preferanser: Forbruksstil, Alkohol, Matrestriksjoner, "Om deg (valgfritt)" Kjønn, Nasjonalitet                                          | step 5                      | Preferences                                                          | 0+ picks + 1     | Nothing comes back                                 | F-A5, F-A7 |
| A8  | Nesten i mål: switches Posisjon / Varsler (ANBEFALT), Kontakter (VALGFRITT), "Gi tillatelser"                                                | step 6                      | Permissions                                                          | 1                | "ThirdPlace fungerer best med disse tillatelsene." | F-A8       |
| A9  | Preview: three experience rows, "Her er noen ting som skjer i byen din.", **Utforsk byen din**                                               | step 7                      | First taste of content                                               | 1                | Three items, the same for everyone                 | F-A9       |
| A10 | Lag kontoen din: E-postadresse, Passord, Opprett konto, Fortsett med Google/Apple; "Siste steg. Så er du klar til å utforske."               | `app/register.tsx`          | Account                                                              | typing + 1       | That the account comes last                        | F-A10      |
| A11 | Sjekk innboksen: 6-digit code, Bekreft                                                                                                       | `app/verify-code.tsx`       | Verify                                                               | typing + 1       | none                                               | F-A10      |
| A12 | Kart (map), signed in                                                                                                                        | `app/(tabs)/map.tsx`        | Main app                                                             | none             | Pins, pills, list                                  | F-A11      |
| G1  | Guest: Velkommen → Fortsett som gjest → Kart (walked)                                                                                        | `welcome.tsx` → map         | Browse without an account                                            | 1                | Map straight away, no OS dialog                    | F-A12      |

**Totals.**

- Guest (walked 2026-11-29 on the emulator and the phone): 2 screens before the map (splash, Velkommen), 1 tap.
- Sign-up (code count, confirmed by the 2026-11-29 walk): 12 screens (A0 to A11) before the map, 8 of them onboarding steps. They hold 19 inputs: role; photo, name, birthday, bio; four social rows; intents; interests; five preference rows; three permission switches. Required: role, name, birthday, 5 interests, e-mail and password (or Google/Apple), the code.
- Minimum path today (code count, typing and field taps left out): **16 taps**: Kom i gang; Fortsett (Utforsker is already preselected); Fortsett; Hopp over twice; 5 interests and Fortsett; Hopp over; Gi tillatelser; Utforsk byen din; Opprett konto; Bekreft.
- Walked on the emulator 2026-11-29: the same **16 taps** and 12 screens, no OS permission dialog. 202 s from Velkommen to the map, including about 60 to 90 s of the walker's own detours (the walker's estimate for a clean run, 110 to 130 s, was not measured).
- Login (walked on the phone 2026-11-29): **3 taps** from the guest's Profil (Logg inn on the lock page, Logg inn in the sheet, Logg inn on the form) plus e-mail and password, and no code step. From Velkommen's «Logg inn» link it would be 2 (not walked). It lands back where sign-in was asked, as the fixture user «Ola Nordmann, 29», whatever e-mail was typed (F-A14, F-A15).
- Measured on the phone in the 2026-11-18 review (JR1): Welcome to map was **32 taps and about 191 s**, 44 s of it with the keyboard over Fødselsdag. Onboarding time before anything of value was about 100 s (O15).

### 1.4 Part B: first view of each tab

Sources:

- Guest: all five tabs walked on the phone 2026-11-29 (Huawei P30 Pro, `B-in-app/07` to `13`); Kart also on the emulator.
- New account: all five tabs walked 2026-11-29 (`screens/thirdplace/B-in-app`).

| Tab          | Guest sees                                                                                                                                                                                                                                                                                                                  | New account sees                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Teaching in place today                                                                                                                                                  | What a new user is left to guess                                                                                  | Verdict                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Kart**     | Map at once, search bar, mode pills (For deg, Trending, Live, Utforsk, Lagret …), browse sheet with a hit count, five tabs; no OS dialog (walked)                                                                                                                                                                           | The same map. For deg is the same as for a guest: answers change nothing (O5; checked in code 2026-11-29: `orderItems` sorts by distance, rating or review count only)                                                                                                                                                                                                                                                                                                                                                        | None: no hint, no welcome, no next step. Location is asked only when the user taps the location button (`useMapLocation.ts` `request`), which already matches founder #6 | What the pills mean; that a pin opens a page; why these items; that Posisjon and Filtre exist                     | **Weak first use.** The map is rich but silent. The new account gets no sign that its answers counted. F-B1, F-B2 |
| **Sveip**    | Deck with "Slik sveiper du" overlay (`SwipeDeck.tsx` `SwipeHint`, one hint per session, `src/lib/hints.ts`); a like opens sign-in (founder #1). On the phone the card blocks the deck until «Skjønner», and a first right swipe opens a «Logg inn» sheet («Du må ha en konto for å bli med. Utforsking er åpent for alle.») | Same deck; interests show only as pills on a photo (`deckItems.ts`), not in the order (O5; checked in code 2026-11-29). Walked: a first right swipe opens a «Bli med i samtalen» sheet (Bli med i chatten / Avbryt)                                                                                                                                                                                                                                                                                                           | SwipeHint once per device                                                                                                                                                | Why this card; that the answers did nothing; that a right swipe offers to join the chat                           | **Gesture taught, relevance not.** F-B2, F-B3, F-B9                                                               |
| **Legg til** | GuestPage lock with illustration, "Logg inn for å legge til en opplevelse, en gruppe eller et sted." (walked on the phone 2026-11-29)                                                                                                                                                                                       | "Hva vil du legge til?" with Importer fra lenke, Sted, Opplevelse and Gruppe (walked), then the wizard (`src/features/add/AddWizard.tsx`)                                                                                                                                                                                                                                                                                                                                                                                     | None needed beyond the first question                                                                                                                                    | Whether a new Utforsker should create anything yet                                                                | **Fine.** The lock is honest and the wizard starts with one question. F-B4 (minor)                                |
| **Chat**     | GuestPage lock: «Logg inn for å se chattene dine.» (walked on the phone 2026-11-29)                                                                                                                                                                                                                                         | The chat list; the honest empty state "Her starter praten / Bli med på noe som skjer, så møter du folk som er der. / Finn en opplevelse" exists (`app/(tabs)/chat.tsx:300`) but only shows when the list is empty, and every fixture chat not marked `member: false` counts as the user's own (`src/lib/joinedChats.ts` `isMember`), so a new account never sees it (checked in code and walked 2026-11-29: Morgenkaffe & prat with 2 unread, Maria M., Morgenløp-gjengen, Grünerløkka Bokcafé, Oslo Kaffebar and 1 archived) | `chatLongPress` hint inside a thread, not shown at the first thread open on the phone (F-B11)                                                                            | Whether the chats are theirs (fixture identity)                                                                   | **Good copy, unreachable.** F-B5                                                                                  |
| **Profil**   | GuestPage lock: «Du utforsker som gjest.» and one Logg inn button; the calendar, Lagret and settings icons still show (walked on the phone 2026-11-29)                                                                                                                                                                      | Profil with «Kom i gang» (Lagre et sted, Bli med i en gruppe, Legg til et profilbilde, "N av 3 er på plass"; 0524). Walked: «0 av 3 er på plass», and the new account already shows 6 følgere, 3 følger, 2 venner and a Neste plan from the fixtures                                                                                                                                                                                                                                                                          | Kom i gang checklist                                                                                                                                                     | That it exists: it sits on the fifth tab, not where the user lands; where the follower and plan numbers come from | **Right idea, wrong place to be found.** F-B6, F-B10                                                              |

Across the first session there is **no notification ask anywhere** (founder #6 wants one after the first join or message, F-B7). `expo-notifications` is not installed, so a real OS prompt would need a new dependency, which is out of scope here.

### 1.5 Where a first-time user is shown nothing

1. After sign-up the user lands on the map with no welcome, no "this is for you" and no next step. Kom i gang is on Profil.
2. Steps A4, A5 and A7 (social style, intents, preferences) feed nothing a user can see (O5).
3. Interests (A6) are kept but do not change For deg, Sveip or the map (O5). This conflicts with founder #4.
4. The permission step (A8) asks the OS for nothing (O2). This conflicts with founder #6.
5. The preview (A9) shows the same three items to everyone, with no tap target (`experiences.slice(0, 3)`).
6. No Kart first-use hint. The map's controls are unexplained.
7. No notification ask anywhere.
8. The new account's chat list holds the fixture chats, so the honest empty state never shows (`isMember`, checked in code).
9. A guest goes from Velkommen to the map with nothing about what an account adds until an action is locked.
10. "Du kan endre dette senere" on the role step: no screen changes the role.
11. The `profileSwitch` hint is marked seen without ever being shown.
12. A new account's Profil shows followers, friends and a next plan it never made (walked; F-B10).

### 1.6 Emulator walk status

- Done 2026-11-29, first run: the guest path (Velkommen → Fortsett som gjest → Kart: 2 screens, 1 tap, no OS dialog). Screenshot [`01-guest-map.png`](screens/thirdplace/A-pre-app/01-guest-map.png), with the dev client's "Refreshing…" banner and dev-menu button cropped off the top. The run stopped when another session drove the same emulator (logcat 16:18 to 16:41 device time; see `apps/thirdplace-walk.md`).
- Done 2026-11-29, retry in an agreed window: sign-up as Utforsker on the minimum path (Velkommen to the map; screenshots `A-pre-app/02` to `15`) and the new account's first view of all five tabs (`B-in-app/01` to `06`). No interference. The dev client's settings button shows in the top right corner of these screenshots; it is not part of the app.
- Done 2026-11-29 on the phone (Huawei P30 Pro, dev build over USB, after `pm clear`): the guest's five tabs, a pin tap and a guest's first right swipe in Sveip (`B-in-app/07` to `13`); login from the guest's Profil (`A-pre-app/16` to `18`); signed in, the Chat list, a chat thread, Legg til and the first step of the Sted wizard (`B-in-app/14` to `18`). The phone's status bar is cropped off; the dark theme is the phone's own setting. The peek after a pin tap shows the place's kind («Hundekafé») at its top left and the pin label its name, as designed.
- Not done: logging in from Velkommen's link; waiting longer in a thread for the long-press hint; dragging a pin's sheet up; the Sted wizard past step 1.

### 1.7 Friction list

Part A:

- **F-A1** Velkommen gives one line ("Finn ditt neste stamsted i nabolaget.") and three choices. Nothing says what is inside (places, experiences, groups, people), and the guest path has the same weight as sign-up.
- **F-A2** The first question is a role choice. Utforsker is already preselected, so it costs one tap, but Skaper is shown locked ("Åpnes senere") and "Du kan endre dette senere" has no screen behind it. Dropping that PDF line until a screen can change the role is decision D7.
- **F-A3** The birthday sits in "Dette er deg", but founder #3 puts the 18+ check at account creation. The keyboard covered Fødselsdag for 44 s in JR1 (O1). Input types changed in 0489; not re-checked.
- **F-A4** "Legg til profilbilde" sets a bundled portrait (no media contract, O3). Minor.
- **F-A5** Three of eight steps (A4, A5, A7) produce nothing the user sees (O5). The founder kept them on 2026-11-17.
- **F-A6** Interests need 5 picks. The button is disabled with no count shown until then (O7, O8).
- **F-A7** Alkohol, Kjønn and Nasjonalitet are asked before the user has seen any value.
- **F-A8** On "Nesten i mål" the Posisjon and Varsler switches start on (Kontakter starts off); the switches ask the OS for nothing and change nothing (O2). It contradicts founder #6.
- **F-A9** The preview, the one moment that could prove the answers worked, is generic.
- **F-A10** Account and code come after eight steps. The register form had no validation (A4), and any 6 digits pass the code step (A8).
- **F-A11** Landing gives no next step.
- **F-A12** The guest lands on the map with no hint of what an account would add.
- **F-A13** Total: 12 screens, 32 taps measured (16 on the minimum path) and about 191 s before the map; about 100 s before anything of value.
- **F-A14** On the phone the keyboard covers Logg inn's submit button, so the user must close it first. From the guest's Profil, «Logg inn» on the page opens a sheet that asks «Logg inn» again (walked on the phone 2026-11-29).
- **F-A15** Logging in ignores the typed e-mail and lands as the fixture user «Ola Nordmann, 29» (walked on the phone 2026-11-29). Same cause as F-B5 and F-B10.

Part B:

- **F-B1** Kart has no first-use hint, so its pills and controls are unexplained.
- **F-B2** For deg and Sveip ignore the answers (founder #4 not built).
- **F-B3** Sveip teaches the gesture but not why a card is shown.
- **F-B4** Legg til is fine, but a new Utforsker gets no cue whether to use it yet. Minor.
- **F-B5** Chat's honest empty state is unreachable for a new account while fixture chats show.
- **F-B6** Kom i gang is on Profil only.
- **F-B7** There is no notification ask, and push is not wired (no `expo-notifications`).
- **F-B8** The `profileSwitch` hint is dead, and the account switch is a hidden long-press.
- **F-B9** In Sveip a right swipe opens «Bli med i samtalen»; the «Slik sveiper du» card says only that right means like (walked). As a guest the same swipe opens a «Logg inn» sheet instead (walked on the phone 2026-11-29). Observed only; no recommendation in §3.3.
- **F-B10** A new account's Profil shows 6 følgere, 3 følger, 2 venner and a Neste plan from the fixtures (walked). Like F-B5, this is the demo persona's data, not the new user's.
- **F-B11** A chat thread showed no long-press hint (`chatLongPress`) on its first open (walked on the phone 2026-11-29). Likely cause, not checked: the app shows one hint per session (`src/lib/hints.ts`), and Sveip's card had used it that session.

---

## 2. The eleven apps

Per-app notes, with screen-by-screen tables, are in `apps/<app>.md`. Counts below are normalised: distinct screens a user passes, not saved files (typed-state duplicates removed where the note says so).

| App           | Recording (A)                                              | Screens to main app                                                 | Taps                                | Questions                                                     | Account                                                           | Permissions                                                                                                            | Paywall                               | B evidence                                                                         |
| ------------- | ---------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| **Strava**    | Mobbin iOS, uploaded 2026-07-13                            | about 12 (18 captures)                                              | about 9 + typing                    | 4 (name, birthday, gender, sports)                            | **first** (e-mail code)                                           | none in the recording                                                                                                  | none                                  | store art, Reteno e-mails day 0/1/7, growth-lead interview (RevenueCat 2023-07-13) |
| **Spotify**   | Mobbin iOS (16 screens) + screensdesign                    | about 12                                                            | about 8 to the account, then picker | 4 to 5 (e-mail, password, DOB, name; then artists, minimum 3) | **first**                                                         | push primer with "Not now" right after the account                                                                     | none                                  | newsroom and research posts (2025-09-18), Messages (2025-08-26)                    |
| **Slack**     | Mobbin iOS (16)                                            | about 10 + mailbox                                                  | about 9                             | 4 (name, team, invite, project)                               | **first** (magic link)                                            | push primer at the **end**, skippable                                                                                  | none                                  | Mobbin home, Slack Engineering 2026 notification screens                           |
| **Duolingo**  | Mobbin iOS (20)                                            | 20 (recording ends before lesson)                                   | about 23                            | 6                                                             | **after** the first lesson ("Later")                              | notification primer **after** "I'M COMMITTED"; widget primer                                                           | soft upsell, free default             | First Round 2017 (origin), Lenny's 2023-02-28                                      |
| **Notion**    | Mobbin iOS (12)                                            | about 6                                                             | about 4 + typing                    | 0 (name only)                                                 | **first**                                                         | none                                                                                                                   | none (web trial later)                | Candu 2026-11-02 (web), Appcues 2018 (origin)                                      |
| **DoorDash**  | Mobbin iOS (18 captures)                                   | about 10                                                            | about 10                            | phone, name, e-mail; 1 optional cuisine pick; address         | **first** (SMS code) in 2026; guest browse in older flow          | notification primer with two toggles after the account; **typed address, no GPS dialog**                               | none (first-order offer)              | TechCrunch 2025-09-30, store art                                                   |
| **Photoroom** | Mobbin iOS (13) + screensdesign                            | 13                                                                  | about 12                            | 3                                                             | **none** before home (Mobbin); sign-up first in the other variant | none seen; sample image avoids the photo prompt                                                                        | **after** the first result            | help centre 2026-08-19, blog                                                       |
| **Blinkist**  | Mobbin iOS (17), last screen uploaded 2026-05-18           | 17                                                                  | about 11 to 13                      | 3 (goals, categories, rate titles)                            | **after** the trial starts                                        | reminder primer at trial start                                                                                         | after personalisation, trial timeline | help centre 2026-03-24, Braze, Herbert 2021 (secondary)                            |
| **Calm**      | Mobbin iOS (8 distinct) + screensdesign (about April 2025) | 8                                                                   | about 5 to 6                        | 1 to 2                                                        | after the paywall (Mobbin) or before it (2025)                    | 2025: **bare system dialog at launch** (counter-example); reminder prompt after first session (Amplitude 2016, origin) | early, "Your plan is ready"           | Appcues teardown (about 2019), Amplitude 2016                                      |
| **Noom**      | four recordings, 2022 to 2026-08                           | 77 to 113 steps, 10 to 15 min (RevenueCat 2026-04; screensdesign)   | very many                           | dozens, health data                                           | in-app: first; web: e-mail gate at about one third                | not observed                                                                                                           | after the plan reveal, countdown      | store art; Kelley Drye on the 2022 settlement                                      |
| **Fastic**    | screensdesign only (not on Mobbin)                         | 68 steps (screensdesign), 2 to 3 min (podcast 2022-12-07, pre-2023) | not observed                        | dozens, body data                                             | not observed                                                      | push asked in onboarding with a reason (podcast, 2022, pre-2023)                                                       | after the plan, discount wheel        | store art, Purchasely 2026                                                         |

**What the three social apps have in common (Strava, Spotify, Slack, weighted highest):**

- The account comes first, by e-mail code, magic link or social sign-in.
- At most about 5 questions, one per screen.
- One personalisation pick that visibly seeds the first content: sports, artists, a project that becomes the first channel.
- Push is asked on a custom primer with a skip, after the account or at the very end.
- The social graph is not forced in onboarding:
  - Slack offers invites with a visible Skip, link first.
  - Strava treats contacts as optional and syncable later (Strava Support).
  - Spotify builds friends from shared activity: Messages, Jam, Blend (newsroom 2025-08-26).
- Strava's activation target is "first upload plus follow one person" (RevenueCat, 2023-07-13).
- Strava's biggest onboarding win was labelling the record button "Go" (result described, no figure published).

---

## 3. Synthesis

### 3.1 Technique table, part A (pre-app)

Marks: ✔ used · ◐ partly or in one variant · ✖ not used (the material covers that point) · · not observed (the material does not cover it).

| Technique                                         | Strava                                 | Spotify                 | Slack                        | Duolingo            | Notion | DoorDash                          | Photoroom                  | Blinkist                     | Calm                             | Noom      | Fastic    | **ThirdPlace**                                     |
| ------------------------------------------------- | -------------------------------------- | ----------------------- | ---------------------------- | ------------------- | ------ | --------------------------------- | -------------------------- | ---------------------------- | -------------------------------- | --------- | --------- | -------------------------------------------------- |
| Value or content before any form                  | ✖                                     | ✖                      | ✖                           | ✔ (lesson)         | ✖     | ◐ (older guest browse)            | ✔ (sample result)         | ✖                           | ◐ (one calm line)                | ✖        | ✖        | ✖                                                 |
| Guest or deferred account                         | ✖                                     | ✖                      | ✖                           | ✔                  | ✖     | ◐ (older flow)                    | ◐ (one variant)            | ✔ (after trial)             | ◐ (one variant)                  | ◐ (web)   | ·         | ◐ (guest browse; account after questions)          |
| Account first                                     | ✔                                     | ✔                      | ✔                           | ✖                  | ✔     | ✔                                | ◐                          | ✖                           | ◐                                | ◐         | ·         | ✖                                                 |
| Passwordless code or link                         | ✔                                     | ✖ (password)           | ✔                           | ·                   | ✔     | ✔ (SMS)                          | ✔ (help)                  | ✖ (password)                | ·                                | ·         | ·         | ◐ (password plus code)                             |
| Social sign-in offered                            | ✔                                     | ✔                      | ✔                           | ·                   | ✔     | ✔                                | ·                          | ✔                           | ·                                | ·         | ·         | ✔ (Google/Apple buttons)                          |
| One question per screen                           | ✔                                     | ✔                      | ✔                           | ✔                  | ✔     | ✔                                | ✔                         | ✔                           | ✔                               | ✔        | ✔        | ✖ (up to five rows per step)                      |
| Progress indicator                                | ✖                                     | ✖                      | ✔                           | ✔                  | ·      | ✔ (reward-framed)                | ✔                         | ✔                           | ·                                | ✔        | ✔        | ✔                                                 |
| Interest or taste pick with a minimum             | ✔ (sports)                            | ✔ (artists, minimum 3) | ✖                           | ✔ (language, goal) | ✖     | ✔ (cuisines, optional)           | ✔ (goals)                 | ✔ (goals, categories)       | ✔ (goal)                        | ✔        | ✔        | ✔ (minimum 5)                                     |
| Counter or reason on a disabled button            | ·                                      | ✔ (minimum count)      | ✔ (grey until valid)        | ·                   | ·      | ✔ (disabled until a pick)        | ·                          | ✔                           | ·                                | ·         | ·         | ✖                                                 |
| Answers visibly shape first content               | ✔ (sport defaults)                    | ✔ (home)               | ✔ (project becomes channel) | ✔ (payoff lines)   | ✖     | ◐ (cuisines seed feed, inference) | ✔ (home from first image) | ✔ ("Picked for you")        | ◐ (old version only)             | ✔ (plan) | ✔ (plan) | ✖ (O5)                                            |
| Answer echo or plan reveal                        | ✖                                     | ✖                      | ✖                           | ✔                  | ✖     | ✖                                | ✖                         | ◐ ("Preparing your content") | ◐ ("Your plan is ready")         | ✔        | ✔        | ✖                                                 |
| Why-we-ask or reassurance copy                    | ✔ ("will not appear on your profile") | ✖                      | ✖                           | ✖                  | ✖     | ✖                                | ✖                         | ✖                           | ✖                               | ✔        | ✔        | ✖ (founder: no why-we-ask line)                   |
| Social-proof count                                | ✔ (150+ million)                      | ✖                      | ✖                           | ✔                  | ✖     | ✖                                | ✔ (300M)                  | ✔ (87%)                     | ✖                               | ✔        | ✔        | ✖ (excluded, §3.4)                                |
| Notification primer with a skip, after commitment | ·                                      | ✔                      | ✔ (at the end)              | ✔                  | ✖     | ✔ (two toggles)                  | ·                          | ✔ (trial reminder)          | ✖ (2025: bare dialog at launch) | ·         | ◐         | ✖ (cosmetic switch)                               |
| Location in context or by address                 | ·                                      | ✖ (none needed)        | ✖                           | ✖                  | ✖     | ✔ (typed address, no GPS dialog) | ✖                         | ✖                           | ✖                               | ✖        | ✖        | ◐ (map asks on tap; onboarding switch is cosmetic) |
| Invite or social step in onboarding               | ◐ (contacts optional)                  | ✖                      | ✔ (skippable)               | ✖                  | ✖     | ✖                                | ✖                         | ✖                           | ✖                               | ✖        | ✖        | ◐ (cosmetic Kontakter switch)                      |
| Paywall in onboarding                             | ✖                                     | ✖                      | ✖                           | ◐ (soft)            | ✖     | ✖                                | ✔                         | ✔                           | ✔                               | ✔        | ✔        | ✖ (n/a)                                           |
| Mascot or system voice                            | ✖                                     | ✖                      | ✔ (Slackbot)                | ✔ (owl)            | ✖     | ✖                                | ✖                         | ✖                           | ✖                               | ✖        | ✔        | ✖                                                 |
| Celebration on landing                            | ·                                      | ·                       | ✔ (confetti)                | ·                   | ✖     | ·                                 | ✔ ("Background removed!") | ·                            | ·                                | ·         | ✔        | ✖                                                 |

### 3.2 Technique table, part B (first session)

| Technique                                     | Strava                                    | Spotify                   | Slack                                     | Duolingo              | Notion                        | DoorDash                      | Photoroom                     | Blinkist                      | Calm                                    | Noom             | Fastic               | **ThirdPlace**                            |
| --------------------------------------------- | ----------------------------------------- | ------------------------- | ----------------------------------------- | --------------------- | ----------------------------- | ----------------------------- | ----------------------------- | ----------------------------- | --------------------------------------- | ---------------- | -------------------- | ----------------------------------------- |
| Seeded, never-blank first screen              | ·                                         | ✔ (home from picks)      | ✔ (#general, #random, own channel)       | ·                     | ✔ (Welcome page, To Do list) | ✔ (personalised home, 2025)  | ✔                            | ✔                            | ◐ (Day 1 program, old)                  | ✔ (Today tasks) | ✔ (Today and timer) | ✔ (map full of real fixture items)       |
| Item shown with why it is there               | ·                                         | ·                         | ·                                         | ·                     | ·                             | ·                             | ·                             | ✔ ("based on what you like") | ✔ ("Recommended for your goal", old)   | ·                | ·                    | ✖                                        |
| One clear first action                        | ✔ (record, "Go")                         | ◐ (play)                  | ◐                                         | ✔ (lesson)           | ◐ (dismissible card)          | ✔ (order, first-order offer) | ✔ (recommended edits)        | ✔ (Blink of the day)         | ✔ ("Start your first session here")    | ✔               | ✔ (first fast)      | ✖ (lands on map with nothing)            |
| Contextual tooltip or coach mark, few         | ✔ (tooltip service, now trimmed)         | ·                         | ✔ (dismissible tip)                      | ·                     | ✔ (one card)                 | ·                             | ·                             | ·                             | ✔                                      | ·                | ◐                    | ◐ (Sveip and chat hints; one per session) |
| Checklist or getting-started list             | ·                                         | ·                         | ◐ (persistent invite row)                 | ·                     | ✔ (origin 2018; web 2026)    | ·                             | ·                             | ✔ (weekly goal, paid)        | ·                                       | ✔ (Today tasks) | ·                    | ✔ (Kom i gang, on Profil)                |
| Honest empty states                           | ·                                         | ·                         | ✔ ("0 items", self-DM "(you)")           | ·                     | ·                             | ·                             | ·                             | ·                             | ·                                       | ·                | ·                    | ◐ (copy exists, may be unreachable)       |
| Permission asked after the first win          | ·                                         | ·                         | ·                                         | ✔ (after commitment) | ·                             | ·                             | ◐ (photo at "Select a photo") | ✔ (at trial start)           | ✔ (reminder after first session, 2016) | ·                | ·                    | ✖ (none asked)                           |
| Social graph from shared activity, not forced | ✔ (suggested follows, contacts optional) | ✔ (Messages, Jam, Blend) | ✔ (invite link)                          | ·                     | ·                             | ·                             | ·                             | ·                             | ·                                       | ·                | ·                    | ◐ (join, then the experience chat)        |
| Day 1 to 3 return e-mail or push              | ✔ (Reteno e-mails, day 0/1/7)            | ·                         | ✔ (DM and mention e-mails when inactive) | ✔ (2017 push tests)  | ✔ (web trial day 10)         | ·                             | ✔ (day-1 referral e-mail)    | ✔ (Daily Pick campaign)      | ✔ (reminders)                          | ·                | ·                    | ✖ (no backend)                           |
| Streaks or rewards                            | ◐ (day-7 e-mail mentions a streak)        | ·                         | ·                                         | ✔                    | ·                             | ·                             | ·                             | ✔ (weekly, paid)             | ·                                       | ·                | ·                    | ✖ (excluded, §3.4)                       |

### 3.3 Ranked findings

Ranked by impact on the confirmed goal. Strava, Spotify and Slack weigh most because they are the closest to a social app with a network. "Fix" fits inside the founder decisions already made. "Decision" needs the founder first (see §3.6).

**R1. Show that the answers counted: «Valgt for deg» and interest order in For deg and Sveip.** (A + B, effort M, **decision D3**)

- **Problem:** A9's preview shows three generic items (F-A9). For deg and Sveip ignore the interests (F-B2, O5). Founder #4 asks for interest order; it is not built (checked in code 2026-11-29: `orderItems` in `mapFixtureAdapter.ts` sorts by distance, rating or review count, and the Sveip deck shows interests only as pills).
- **Technique:**
  - Replace the preview with «Valgt for deg»: up to three real nearby items that share an interest the user picked. Each card says which interest ("Du valgte Klatring") and opens its page.
  - Order For deg and Sveip by matching interest, hiding nothing (founder #4).
- **Source apps:**
  - Spotify: the artist picker shapes Home; cold-start signals help ranking (Spotify Research 2025-09-18).
  - Slack: the project answer becomes the first channel.
  - Blinkist: "Picked for you, based on what you like".
  - Photoroom: the home is built from the user's first image.
- **Risk of copying blindly:**
  - Founder #19 and CLAUDE.md keep For deg non-personalised until a ranking contract exists. "Matching interest first" must stay a plain filter-sort, not a score.
  - Show the interest the item matches, not a "match %" (no invented numbers).
  - Skipped interests mean unknown, not "not interested", so nothing is hidden.
- **Changes:** A9 (`app/onboarding.tsx` step 7), For deg (`mapFixtureAdapter.ts` `orderItems`), Sveip deck order (`deckItems.ts`).

**R2. Remove the cosmetic permission step; ask in context.** (A, effort S, fix aligned with founder #6; changes the step count, see D1)

- **Problem:** A8's Posisjon and Varsler switches start on; the switches ask the OS for nothing and change nothing (F-A8, O2). They contradict founder #6.
- **Technique:**
  - Drop A8.
  - Location stays where it already is: the map asks on the location button (`useMapLocation.ts`). Add a reason line where the map shows distances from the default origin.
  - Notifications move to R3.
  - The Kontakter switch goes with A8. A contacts step is not re-proposed here (see 3.4).
- **Source apps:**
  - Slack: push primer at the end, after the user has something to be notified about, skippable.
  - Spotify: primer with a benefit line and "Not now".
  - DoorDash: no GPS dialog; a typed address instead.
  - Counter-example: Calm's 2025 recording asks with a bare system dialog right after the splash. screensdesign's reviewer flags it, and Calm's own 2016 result favoured after-first-session.
- **Risk:** removing a founder-kept PDF step. Founder #6 (2026-11-19) came after the 2026-11-17 decision to keep 8, so this is listed under D1.
- **Changes:** A8; `app/onboarding.tsx` STEP_COUNT.

**R3. Ask for notifications after the first join or first message, with the reason.** (B, effort M, fix within founder #6; the OS prompt is blocked)

- **Problem:** there is no notification ask at all (F-B7).
- **Technique:**
  - After «Du er med» (`JoinedSheet`) or the first sent message, a short `Sheet` (a short choice, allowed by CLAUDE.md).
  - It offers the reminders founder #6 names: a day before and an hour before a joined experience. Buttons: «Ja, minn meg på det» / «Senere».
- **Source apps:**
  - Calm: a reminder prompt after the first session. Amplitude reports under 1% found the setting before, 40% set one from the prompt, and about 3× retention for reminder-setters (Amplitude 2016-07-14, origin, pre-2023).
  - Duolingo: notification primer after the "I'M COMMITTED" step (First Round 2017, origin).
  - Slack and Spotify: primer with a skip.
- **Risk:**
  - The Calm and Duolingo numbers are pre-2023 and come from other kinds of app.
  - The OS dialog needs `expo-notifications`, which is not installed (no new dependency in this research). Until then the sheet would be structure only, which risks "fake success". It must not claim reminders are set.
- **Changes:** `JoinedSheet`, the chat composer's first send.

**R4. Shorter path before value: move Sosialt and Preferanser to Profil.** (A, effort M, **decision D1**)

- **Problem:**
  - 12 screens, 32 taps measured (16 on the minimum path) and about 191 s before the map (F-A13).
  - Three steps feed nothing the user sees (F-A5).
  - Alkohol, Kjønn and Nasjonalitet are asked before any value (F-A7).
- **Technique:**
  - Keep Hvem er du, Dette er deg, Hva liker du and Hva ser du etter (optional) before the account.
  - Move Slik er du sosialt and Dine preferanser to Profil as a Kom i gang item, «Fortell mer om deg», which opens Preferanser and an «Om deg» page.
- **Source apps:**
  - Slack: 4 questions, name the only required personal field.
  - Strava: 4 question screens.
  - Spotify: 4 to 5 form screens plus one pick.
  - Notion: name only.
  - Contrast: Noom (77 to 113 steps) and Fastic (68) run long quizzes, but they sell a paid plan to cold web traffic.
- **Risk:**
  - It reverses the founder's 2026-11-17 "Keep 8". The answers are currently dropped anyway (O5), so they are lost today either way.
  - It repeats review PR-02, which was not built.
- **Changes:** A4, A7 → Profil (`profile.tsx` Kom i gang, `/settings/preferences`).

**R5. 18+ at account creation.** (A, effort S, **decision D2**)

- **Problem:** the birthday sits in "Dette er deg" (F-A3). Founder #3 says the age check belongs to Lag kontoen din, while the 2026-11-06 note keeps it early.
- **Technique:** Fødselsdag moves to Lag kontoen din (A10). "Dette er deg" keeps photo and name, and bio moves to Profil.
- **Source apps:**
  - Spotify: date of birth sits in the account form.
  - Strava: birthday with "will not appear on your profile".
- **Risk:**
  - An under-18 user now answers interests before being stopped. That is acceptable only if nothing is stored (true today: in memory only).
  - Check the A1 stale-flag bug (`UnderageScreen.tsx`).
- **Changes:** A3, A10, `src/features/onboarding/age.ts`.

**R6. Interests: a counter on the button.** (A, effort S, fix)

- **Problem:** Fortsett is disabled without saying why until 5 interests are picked (F-A6).
- **Technique:** the button reads «Velg 3 til» / «Fortsett» and the subtitle stays.
- **Source apps:** Spotify (minimum count), Blinkist and DoorDash (disabled until a pick), Slack (grey until valid).
- **Risk:** none of note. The minimum of 5 is the founder's existing rule, not a new one.
- **Changes:** A6.

**R7. One clear next step on arrival.** (B, effort S to M, fix within founder #5)

- **Problem:** the user lands on the map with nothing (F-A11, F-B1). Kom i gang is on the fifth tab (F-B6).
- **Technique:**
  - «Valgt for deg» (R1) ends with one primary action: «Se det på kartet» opens the map focused on the first item (`/map?focus=`).
  - On the first map visit, one dismissible hint names the next step: «Trykk på en nål for å se hva som skjer».
  - It uses the existing one-hint-per-session slot (`claimHint`), so it never stacks on the Sveip hint.
- **Source apps:**
  - Calm: "Start your first meditation session here" tooltip.
  - Strava: the "Go" label as the biggest activation win (RevenueCat 2023-07-13). Strava's tooltip service is now being trimmed because there was too much feature education.
  - Notion: one dismissible card.
- **Risk:** tooltips pile up (Strava's own lesson). Keep one per session and no coach-mark tour. No map card strip (PR-11 declined).
- **Changes:** `app/(tabs)/map.tsx`, `src/lib/hints.ts` (a new key).

**R8. Chat's empty state for a new account.** (B, effort S to M, fix within founder #5)

- **Problem:** "Her starter praten" exists, but a new account owns every fixture chat not marked `member: false` (`src/lib/joinedChats.ts` `isMember`), so it never shows (F-B5; checked in code and walked 2026-11-29). The same fixture identity fills the rest of a new account: followers, friends and a Neste plan on Profil (F-B10), 3 unread on the bell and 2 on the Chat tab (walked). The fix is the same: a new account starts with none of the demo persona's data. Logging in lands as the same fixture user (F-A15).
- **Technique:** a new account owns no chats until it joins or messages, so the honest empty state and «Finn en opplevelse» show.
- **Source apps:** Slack (quiet empty states, self-DM "(you)"), Notion (seeded but owned content).
- **Risk:** the Chat tab looks empty in demos. That is the founder's choice (#5).
- **Changes:** `app/(tabs)/chat.tsx`, the chat fixtures' membership.

**R9. Velkommen: say what is inside; guest as the secondary path.** (A, effort S, **decision D6**)

- **Problem:** one pitch line (F-A1), and the guest path has the same weight as sign-up, while the goal makes it secondary.
- **Technique:**
  - One more line naming the three things («Steder, opplevelser og grupper nær deg»).
  - Kom i gang stays primary. «Fortsett som gjest» becomes a text link under it, and Logg inn stays.
- **Source apps:**
  - Spotify: one line plus sign-up buttons.
  - Strava and Slack: one primary "Get Started".
  - DoorDash: the older guest browse stays available but is not the main action.
- **Risk:**
  - No counts or claims ("Tusenvis av …" is out).
  - Demoting guest may lower browsing. It fits the confirmed account-first goal.
- **Changes:** A1.

### 3.4 Left out, and why

| Technique                                                           | Seen in                                                                                                        | Why it does not fit ThirdPlace                                                                                                                                                                            |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paywall or trial timeline in onboarding                             | Photoroom, Blinkist, Calm, Noom, Fastic, Duolingo (soft)                                                       | Payments are structure only; nothing is sold to a new Utforsker                                                                                                                                           |
| Discount wheel or countdown paywall                                 | Fastic, Noom                                                                                                   | Same, and Noom's countdown is tied to a 2022 auto-renewal settlement (Kelley Drye)                                                                                                                        |
| Social-proof counts ("150+ million", "300M", "87%")                 | Strava, Photoroom, Blinkist, Duolingo, Noom, Fastic                                                            | No real counts exist; invented counts are banned                                                                                                                                                          |
| Long quiz (68 to 113 steps) and answer-echo plan reveal             | Noom, Fastic                                                                                                   | Built for paid plans from cold web traffic; a social app gains nothing from a 10-minute intake                                                                                                            |
| Why-we-ask interstitials                                            | Noom, Fastic, Strava's microcopy                                                                               | The founder ruled out a "why we ask" line (2026-11-17): it would state a rule the spec does not have                                                                                                      |
| Health or sensitive intake                                          | Noom, Fastic                                                                                                   | Not our domain; Alkohol, Kjønn and Nasjonalitet already move later (R4)                                                                                                                                   |
| Streaks, gems and streak freezes                                    | Duolingo, Blinkist                                                                                             | No spec for streaks; inventing rewards is banned                                                                                                                                                          |
| Mascot voice                                                        | Duolingo, Fastic                                                                                               | Off-brand for the Airbnb-style system; no design basis                                                                                                                                                    |
| Confetti on landing                                                 | Slack, Fastic                                                                                                  | Motion rules allow celebration only at chosen moments (`success` haptic on join and publish); landing is not one                                                                                          |
| Deferred account with value first (lesson or result before sign-up) | Duolingo, Photoroom                                                                                            | The confirmed goal is account-first. Guests already browse, and any action asks to sign in (founder #1). Kept as the guest path, not the main flow                                                        |
| Phone-number-first sign-up                                          | DoorDash                                                                                                       | Founder #26 sets e-mail with code plus Google and Apple                                                                                                                                                   |
| Acquisition-source survey ("How did you hear about us?")            | Calm, Photoroom                                                                                                | Gives the user nothing back; not in the PDF                                                                                                                                                               |
| Friend invite and contacts import in the first session              | Slack (link-first invite), Strava (optional contacts, suggested follows), Spotify (graph from shared activity) | Touches the dropped follow-up slice 5 (contacts import, founder #22; dropped by the user on 2026-11-25), so it is not re-proposed. The three apps' patterns stay here as notes for when that work returns |

### 3.5 Screen-count verdict

**Part A (launch to the main app).**

- **Today:** 12 screens (splash, Velkommen, 8 onboarding steps, Lag kontoen din, Sjekk innboksen), 32 taps measured, about 191 s (JR1, phone, 2026-11-18); 16 taps on the minimum path (walked 2026-11-29, typing left out).
- **Range across the eleven:**
  - Notion is the shortest: about 6 screens and 4 taps.
  - Noom and Fastic are the longest, at 68 to 113 steps, but they are paid quiz funnels.
  - Without those two: 6 to 20 screens.
  - The three social apps: about 10 to 12 screens and about 8 to 9 taps, plus typing.
- **Recommended: 9 screens** (8 that need a tap), about 13 taps on the same minimum path (against 16 today; typing left out; to be measured):
  1. Splash (auto).
  2. Velkommen.
  3. Hvem er du? (Utforsker preselected, as today).
  4. Dette er deg (photo, name).
  5. Hva liker du? (with a counter).
  6. Hva ser du etter? (optional, «Hopp over»).
  7. Lag kontoen din (with Fødselsdag and 18+).
  8. Sjekk innboksen.
  9. «Valgt for deg».
- **Removed:** Nesten i mål (R2).
- **Moved to Profil:** Slik er du sosialt and Dine preferanser (R4).
- **Replaced:** the preview, by «Valgt for deg» (R1).
- **Reasoning:**
  - The social apps that build a network get the account plus one seeding pick done in about 10 screens.
  - Our extra steps feed nothing visible today.
  - The permission step contradicts founder #6.
  - Moving the birthday follows founder #3.
  - This is a founder decision (D1, D2), because it reverses "Keep 8".
- **Fallback if the founder keeps 8:** fix within the 8. Make A8 honest (remove it or turn it into a plain explanation with no switches), make A9 «Valgt for deg», and add the counter on A6. The count stays at 12 screens, but the end proves the answers counted.

**Part B (first session).**

- **Today:** 3 teaching moments:
  - the Sveip gesture hint
  - the chat long-press hint (inside a thread)
  - Kom i gang on Profil
- Plus 1 permission ask in context (location, only from the map's location button), no notification ask, and no next-step cue on arrival.
- **Range across the eleven:** 1 to 3 contextual moments in Strava, Slack and Notion; more in Duolingo and Noom. Strava is cutting back on its own feature education.
- **Recommended: 5 moments, at most one per session** (the existing rule):
  1. «Valgt for deg» → map focus on arrival (R1, R7).
  2. One map hint (R7).
  3. The Sveip gesture hint (kept).
  4. The reminder ask after the first join or message (R3).
  5. Kom i gang on Profil (kept, with «Fortell mer om deg» if R4).
- The chat long-press hint stays as it is, inside a thread.

### 3.6 Decisions for the founder

- **D1. Fewer steps before the account.** Founder #6 already removes the permission step. Beyond that: move Slik er du sosialt and Dine preferanser to Profil (R4, R2). This reverses the 2026-11-17 "Keep 8" and repeats review PR-02. It also puts Hva liker du? before Hva ser du etter?, so «Valgt for deg» follows straight from the interests.
- **D2. Where the 18+ check lives.** The 2026-11-06 note keeps it in "Dette er deg"; founder #3 (2026-11-19) says account creation. Which wins? (R5)
- **D3. Interest order versus non-personalised modes.** #4 says order For deg and Sveip by matching interest; #19 and CLAUDE.md say the modes stay non-personalised until a ranking contract exists. Confirm that a plain "matching interest first" sort, with a line naming the matched interest, is allowed. (R1)
- **D4. Reminder copy and timing.** #6 names a day before and an hour before. The OS prompt needs `expo-notifications` (a new dependency), so approve that dependency or keep the ask out until push exists. (R3)
- **D5. Map first-visit hint copy.** «Trykk på en nål for å se hva som skjer» is new copy. (R7)
- **D6. Guest weight on Velkommen.** Demote «Fortsett som gjest» to a text link, per the account-first goal? (R9)
- **D7. «Du kan endre dette senere» on Hvem er du?** The PDF line promises a role change that no screen offers. Drop it until one does? (F-A2)
