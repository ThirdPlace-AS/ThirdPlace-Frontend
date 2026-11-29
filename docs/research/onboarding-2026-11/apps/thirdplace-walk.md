# ThirdPlace onboarding walk (2026-11-29: first run interrupted; retry covers sign-up and the new account's tabs)

Status: the first run stopped because another session drove the same emulator; it captured only the guest path. A retry in an agreed window walked sign-up and the new account's five tabs (section "Retry 2026-11-29" below). Still not walked: the guest's other tabs, login, a pin tap, a chat thread, the Legg til wizard.

## Interference (blocker)

- Foreign adb activity on emulator-5554 during this walk: force-stop + relaunch of com.thirdplace.app (log: "Killing ... stop com.thirdplace.app due to from pid ..." at 16:18, 16:24, 16:32, 16:40, 16:41 device time), taps at (541,2106) ("Fortsett som gjest" centre) at 16:22, 16:31, 16:36, 16:40, 16:41, and Metro on :8092 went down and came back around 16:30 (restarted with --clear).
- Result: the sign-up walk (A2), login walk (A3) and tab walks (B) were not started because the app was reset or sent to the map by the other actor mid-flow.

## A1 Guest path (captured)

| #   | screen                                                                                                                                   | route                  | taps                   | what user learns                                                                                     | friction                                                                                | screenshot                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------- |
| 1   | Splash (pink, mark + "ThirdPlace")                                                                                                       | app/index.tsx          | 0                      | -                                                                                                    | Single frame, hands over to Welcome on first frame; could not be captured               | none                       |
| 2   | Welcome: "Velkommen hjem" / "Finn ditt neste stamsted i nabolaget." Buttons: Kom i gang, Fortsett som gjest, "Allerede medlem? Logg inn" | app/(auth)/welcome.tsx | 1 (Fortsett som gjest) | One-line pitch only                                                                                  | F-A1: the pitch says nothing about what the app does beyond "stamsted"; no value slides | none (see note)            |
| 3   | Map (Kart), straight in, no OS permission dialog, no welcome/coach mark                                                                  | app/(tabs)/map.tsx     | -                      | Search bar, mode pills (For deg, Trending, Live, Utforsk, Lagret), Oslo "428 treff" sheet, five tabs | F-A2: mode pills unexplained; F-A3: nothing welcomes a new user                         | A-pre-app/01-guest-map.png |

Note (main session, 2026-11-29): the walk saved `02-welcome.png` and `10-guest-map.png`. The first showed the map loading, not Velkommen, so it was dropped. The second was renamed `01-guest-map.png` with the top 122 px (status bar, the dev "Refreshing…" banner and dev-menu button) cropped off. The friction ids in this log are the walk agent's own; report.md renumbers them (F-A1…F-A13, F-B1…F-B8).

Totals guest path: 2 product screens (splash, Welcome) before the map, 1 tap. After `pm clear` the dev client first shows a developer-menu intro (2 dev-only taps: Continue, close).
No OS permission dialog (location or notifications) appeared on launch.
Mapbox tile errors (ERR_QUIC_PROTOCOL_ERROR) show as a red dev toast on the emulator.

## Code notes (from app/onboarding.tsx, not walked)

8 steps: role, "Dette er deg" (birthday 18+ gate), social style, intents, interests (min 5), preferences, permissions ("Gi tillatelser"), feed preview ("Utforsk byen din"). Steps 2, 3, 5 are optional ("Hopp over" until something is picked). Business/Enterprise roles branch to /business-onboarding. Then register, then code, then map.

## Not done (first run; superseded by the retry below)

A2 sign-up, A3 login, all of B, wall-clock seconds.

---

## Retry 2026-11-29 (A2 sign-up as Utforsker, B first views as the new account)

No foreign activity seen during the retry. Screens are in screens/thirdplace/A-pre-app and B-in-app (dev "Refreshing" banner did not show, no crop needed).

### Table A2: full sign-up

| #   | screen               | file (route)           | purpose                                             | taps/inputs    | what the user learns                          | friction                           | screenshot               |
| --- | -------------------- | ---------------------- | --------------------------------------------------- | -------------- | --------------------------------------------- | ---------------------------------- | ------------------------ |
| 1   | Splash               | app/index.tsx          | hand-over                                           | 0              | brand only                                    | one frame, not capturable          | -                        |
| 2   | Velkommen hjem       | app/(auth)/welcome.tsx | entry                                               | 1 (Kom i gang) | pitch "Finn ditt neste stamsted i nabolaget." | F-A1 thin pitch                    | A-pre-app/02-welcome.png |
| 3   | Hvem er du? (1 av 8) | app/onboarding.tsx     | role: Utforsker, Skaper (LÅST), Bedrift, Enterprise | 1 (Fortsett)   | Skaper is locked ("Åpnes senere")             | F-A2 locked role shown as a choice | 03-role.png              |

Correction (main session, after viewing 03-role.png): Utforsker shows a check mark on arrival, so it is preselected (`useState("explorer")` in `app/onboarding.tsx`); "nothing picked" in the walker's note was wrong.
| 4 | Dette er deg (2 av 8) | same | photo, Navn, Fødselsdag (dd.mm.åååå, 18+ hint), Bio | 1 (Fortsett) + 2 typed fields (name, birthday; bio optional) | 18+ rule stated under the date field | F-A3 Fortsett is greyed until name and birthday are valid; birthday auto-formats from digits | 04-dette-er-deg.png, 05-dette-er-deg-utfylt.png |
| 5 | Slik er du sosialt (3 av 8) | same | optional chips: Personlighet, Planleggingsstil, Sosial komfort, Energinivå | 1 (Hopp over) | "Alt er valgfritt" | button reads Hopp over until a chip is picked | 06-slik-er-du-sosialt.png |
| 6 | Hva ser du etter? (4 av 8) | same | optional intents (9 chips) | 1 (Hopp over) | - | - | 07-hva-ser-du-etter.png |
| 7 | Hva liker du? (5 av 8) | same | search + FORSLAG chips, minimum 5 | 5 chips + 1 (Fortsett) = 6 | "Velg minst 5 interesser." | F-A4 only a text hint; picked chips show no counter | 08-hva-liker-du.png, 09-interesser-5-valgt.png |
| 8 | Dine preferanser (6 av 8) | same | optional budget, alcohol, diet, gender, nationality | 1 (Hopp over) | "Alt er valgfritt" | - | 10-dine-preferanser.png |
| 9 | Nesten i mål (7 av 8) | same | Posisjon, Varsler (ANBEFALT), Kontakter (VALGFRITT) switches | 1 (Gi tillatelser) | why each permission is wanted | F-A5 "Gi tillatelser" with all switches untouched raised no OS dialog (no permission is requested in this build) | 11-nesten-i-mal.png |
| 10 | Feed preview (8 av 8): three sample events, "Her er noen ting som skjer i byen din." | same | payoff | 1 (Utforsk byen din) | what events look like | - | 12-feed-forhandsvisning.png |
| 11 | Lag kontoen din | app/register.tsx | e-mail, password (min 8), Google, Apple | 1 (Opprett konto) + 2 typed fields | terms line | F-A6 sign-up is last, after all questions | 13-lag-kontoen-din.png |
| 12 | Sjekk innboksen | app/verify-code.tsx | 6-digit code, resend after 60 s | 1 (Bekreft) + 6 digits | - | F-A7 code field needs a tap to focus; Android back with no keyboard goes back a screen | 14-sjekk-innboksen.png |
| 13 | Map | app/(tabs)/map.tsx | landing | - | - | F-A8 nothing welcomes the new user (no hint, no tour) | 15-kart-etter-registrering.png |

### Totals (clean minimum path)

- Screens from Velkommen to map: 12 (Velkommen, 8 onboarding steps, Lag kontoen din, Sjekk innboksen, plus splash before) .
- Taps: 16 (Kom i gang 1, role Fortsett 1, Fortsett 1, Hopp over 2, five interests 5, Fortsett 1, Hopp over 1, Gi tillatelser 1, Utforsk byen din 1, Opprett konto 1, Bekreft 1). Plus 4 typed inputs (name, birthday, e-mail, password) and 1 code entry, and field-focus taps not counted.
- Wall clock Velkommen to map: 202 s as measured, including about 60 to 90 s of detours (a name typed twice, an accidental back, one repeated Opprett konto). A clean run is roughly 110 to 130 s.
- Guest path (from earlier): 1 tap, 2 screens.
- No OS permission dialog appeared anywhere in A. Nothing welcomes the user after landing.

### Table B: first views as the new account

| tab      | what shows                                                                                                                                                                                                                             | hint / coach mark / empty state          | friction                                                                                                                                                                | screenshot                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Kart     | Dark map (night), search bar, bell with 3 unread, pills For deg / Trending / Live / Utforsk / Lagret, Oslo "428 treff" sheet, Chat badge 2                                                                                             | none                                     | F-B1 pills and the Oslo sheet unexplained; dev tile-error toast on emulator                                                                                             | B-in-app/01-kart.png                         |
| Sveip    | Card deck (Oslo Kaffebar) under a "Slik sveiper du" card: right to like, left to skip, up to save, tap photo for more; button "Skjønner"                                                                                               | coach card shown on first open           | after a first right swipe a sheet "Bli med i samtalen" (Bli med i chatten / Avbryt) opens: a swipe equals a join prompt, which the coach card says nothing about (F-B2) | 02-sveip.png, 03-sveip-etter-sveip-hoyre.png |
| Legg til | "Hva vil du legge til?": Importer fra lenke, Sted, Opplevelse, Gruppe, each with a subtitle                                                                                                                                            | none, no empty state                     | F-B3 no guidance on which to pick first                                                                                                                                 | 04-legg-til.png                              |
| Chat     | Fixture chats already present: Morgenkaffe & prat (2 unread), Maria M., Morgenløp-gjengen, Grünerløkka Bokcafé (1), Oslo Kaffebar, Arkiverte chatter (1); search, filters Alle/Ulest/Personer/Grupper/Opplevelser                      | no "Her starter praten" empty state seen | F-B4 a brand-new account already has conversations and unread counts it did not create                                                                                  | 05-chat.png                                  |
| Profil   | "Test Bruker, 31", 6 følgere, 3 følger, 2 venner (fixture numbers), picked interests as chips, "Kom i gang 0 av 3" checklist (Lagre et sted, Bli med i en gruppe, Legg til et profilbilde), Neste plan "Morgenkaffe & prat Om 3 dager" | checklist is the only guidance           | F-B5 follower, friend and next-plan data on a new account come from fixtures                                                                                            | 06-profil.png                                |

### Verdicts

- Kart: a new user sees a dense map with pins, clusters and mode pills and a count sheet; is left to guess what For deg / Trending / Live / Utforsk / Lagret change.
- Sveip: a new user sees a clear "Slik sveiper du" card; is left to guess that a right swipe opens a chat-join sheet.
- Legg til: a new user sees three plain choices plus import; is left to guess nothing major, but gets no first-action nudge.
- Chat: a new user sees a populated inbox of fixture chats; is left to guess why they already have conversations.
- Profil: a new user sees their name, interests and a three-item Kom i gang checklist; is left to guess where the follower and plan numbers come from.

### Not done in the retry

Guest B walk (guest tab first views), login path, pin tap and opening a chat thread, Legg til wizard start.
