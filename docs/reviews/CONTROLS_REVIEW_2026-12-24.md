# Controls review — every component except onboarding (2026-12-24)

User request: "go through every component except the onboarding and look for improvements or better UI controls to do each job."

Method: six read-only code reviews by area (UI primitives + pickers/actions/auth; map + search; Sveip, group swipe, stories, experience/place/group pages; Legg til + business/marketplace/workspace/collab; chat, people, profile, saved, notifications, reviews; settings, system, auth, tab bar). Each finding was judged against Google/Apple Maps, Airbnb, Instagram, WhatsApp, Tinder, Eventbrite/Meetup, Material 3 and Apple HIG, within the governance rules (no invented rules, counts, prices or backend behaviour; payments structure only; no demo markers). Top claims spot-checked in code: DM members, compass, 2FA method line, SLETT field, listing photos, story Mer menu, business draft. Nothing here was run on a device: screen-reader points marked (TB) need a TalkBack check.

Paths are relative to the repo root. Size S/M/L, impact H/M/L.

## Tier 1 — wrong behaviour (a control does the wrong thing or shows wrong data)

| #   | Where                                                                 | Problem                                                                                                          | Fix                                                                          | Size |
| --- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---- |
| 1   | src/features/chat/ChatInfoScreens.tsx:84 `membersOf`                  | A DM lists the first N of all `people` with "Vert · Admin" roles; the partner may be missing, you are not listed | DM: partner + you, no roles; info page shows the partner's profile row       | S    |
| 2   | src/fixtures/created.ts:319 + marketplace/ListingEditorScreen.tsx     | A new listing publishes another listing's photos                                                                 | Photo step (reuse wizard picker) or neutral placeholder                      | M    |
| 3   | app/business-onboarding.tsx:225                                       | Steps 5–6 ask for e-mail, socials, menu URL, goals, tags, web, phone, then drop them; preview omits them         | Keep them in the business + preview, or remove the fields                    | M    |
| 4   | src/components/experience/ExperienceSections.tsx:250/321              | After joining, picking another time card silently moves the booking (even to a full time)                        | Lock times once joined or ask «Bytte tid?»; mark the joined card «Du er med» | M    |
| 5   | src/features/groupswipe/GroupSwipeScreen.tsx:61/122/320               | «Filtre for gruppen» and «Tid tilgjengelig» never filter the deck; time radio can't clear                        | Run through `applyExperienceFilters` or remove                               | M    |
| 6   | app/verify-code.tsx:201                                               | 2FA always says «fra SMS eller appen din»; app method still shows countdown + «Send på nytt»                     | Branch on `method`: app = no timer/resend; SMS = masked number + resend      | S    |
| 7   | app/two-factor.tsx:36/98                                              | SMS preselected for an account with no phone; no number shown                                                    | Show masked number; none → «Legg til telefonnummer»                          | S/M  |
| 8   | app/two-factor.tsx:144                                                | Promises backup codes that never appear (backend rule)                                                           | Remove line until a codes step exists                                        | S    |
| 9   | src/features/settings/SettingsPages.tsx:750                           | «Skriv SLETT»: default sentence caps turn "slett" into "Slett", button stays off silently                        | `autoCapitalize="characters"`, autocorrect off, compare upper-cased          | S    |
| 10  | src/features/marketplace/MarketplaceScreen.tsx:144                    | «Nullstill søk» leaves `freeOnly`, list can stay empty                                                           | Clear all three                                                              | S    |
| 11  | src/features/notifications/NotificationsScreen.tsx:463/606            | Slett / Flere valg actions sit on a non-accessible wrapper; `peek` replaces long-press on person rows (TB)       | Move actions to the focused Pressable, merge with peek                       | S    |
| 12  | src/features/chat/ChatInfoScreens.tsx:342                             | Invite: «Invitert» re-pressable (duplicates), results cut to 4, members offered again, no «Ingen treff»          | Disable invited, hide members, empty line                                    | S    |
| 13  | src/features/swipe/SwipeActions.tsx:337                               | Heart button is spoken «Bli med» but joins nothing                                                               | «Lik» (group: «Stem ja»)                                                     | S    |
| 14  | src/components/swipe/SwipeActions.tsx:318                             | Bookmark in «Lagret» state looks like a toggle but swipes the card away                                          | Unsave in place, or drop toggle state                                        | S    |
| 15  | src/components/experience/ExperiencePage.tsx:211                      | «x av y plasser tatt» from `exp.going`, join card from chosen session — can disagree                             | Derive from the selected session                                             | S    |
| 16  | src/components/experience/ExperienceSections.tsx:290 vs 441/484       | Full time selectable on card, disabled in sheet list                                                             | One rule: selectable, «Fullt · venteliste»                                   | S    |
| 17  | src/components/map/MapFilterSheet.tsx:907 + services/mapFilters.ts:97 | Hvem steppers "does NOT filter"; «1 gjester»                                                                     | Filter by places left, or remove (founder/PDF); fix singular                 | S–M  |
| 18  | src/components/map/services/mapFixtureAdapter.ts:352                  | Lagret mode ignores query + Filtre while badge stays lit                                                         | Apply within saved, or say so and dim badge                                  | S–M  |
| 19  | src/components/map/MapFilterSheet.tsx:363/1259                        | «Vis mer» hides picks beyond the first 8; accordions show no «n valgt»                                           | Always show selected; add meta count                                         | S    |
| 20  | src/features/people/PersonScreen.tsx:247                              | Blocked person: Følg/Melding still work, menu still «Blokker»                                                    | «Blokkert» state + «Opphev blokkering»                                       | M    |
| 21  | src/features/stories/StoryTagPicker.tsx:36                            | Lists cut at 8 silently, cancelled experiences included, not nearest first                                       | Filter, sort by distance, scroll all                                         | S    |
| 22  | src/components/pickers/Pickers.tsx:85                                 | PlacePicker cuts at 8, current pick not marked                                                                   | All matches + selected mark                                                  | S    |
| 23  | src/components/map/services/mapSearch.ts:391                          | Groups capped at 5, no way to the 6th                                                                            | «Vis alle N grupper» row                                                     | S    |
| 24  | src/features/workspace/VerificationScreen.tsx:118                     | Tells the user to send documents with no way to send                                                             | Say plainly it can't be sent yet                                             | S    |
| 25  | src/features/marketplace/MyListingsScreen.tsx:54                      | Utkast/Avsluttede tabs nothing can reach; empty text points at an unlabelled FAB                                 | «Lagre utkast» + empty-state button                                          | M    |

## Tier 2 — safety and user content (store rules)

| #   | Where                                          | Problem                                                                    | Fix                                                      | Size |
| --- | ---------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------- | ---- |
| 26  | src/features/stories/StoryViewerScreen.tsx:407 | «Mer» only on your own stories: no report/block on others'                 | Always show; Rapporter (+ Blokker for people)            | S    |
| 27  | app/chat/[id]/index.tsx:750                    | Message long-press has no «Rapporter»                                      | Add, opens ReportSheet                                   | S    |
| 28  | src/components/actions/ActionSheets.tsx:68     | Share → DM sends on one tap (mis-tap posts into a group)                   | Select then «Send», or «Angre» toast; search             | S/M  |
| 29  | app/state/[kind].tsx:111                       | «Send klage» toasts sent with no text, repeatable                          | Open prefilled support form; then «Klage sendt» disabled | M    |
| 30  | src/components/actions/ActionSheets.tsx:244    | ReportSheet: no radiogroup, «Annet» has no text field, no subject in title | Radiogroup, optional text on Annet, name in title        | S    |

## Tier 3 — better control for the job

**Map**

- 31 MapboxMap.tsx:782 — rotate/tilt on, no compass. Enable compass (shown only while bearing ≠ 0), tap resets heading + pitch. S·H
- 32 MapFilterSheet.tsx:1133 — Varighet default stop reads «Over 5 t» but means "no limit". Label «Alle» + subtitle like Avstand. S·H
- 33 MapFilterSheet.tsx:1368 — «Åpent nå» / «Ledige plasser» buried last under a heading that clashes with accessibility «Tilgjengelighet». Move to top. S·H
- 34 MapStateCard.tsx:41 — zero results offers only «Nullstill» (wipes all). Targeted «Fjern «Gratis»» / «Fjern søket» inside the empty state only. M·M-H
- 35 app/(tabs)/map.tsx:790 — Posisjon icon follows permission, not "camera on me". Filled only while centred. M·M
- 36 MapBrowseSheet.tsx:300 — peek header not tappable; area line looks tappable. Tap → mid; area line opens Posisjon sheet. S·M
- 37 MapBrowseSheet.tsx:334 — list keeps scroll offset across mode/filter/query change. Scroll to top. S·M
- 38 MapFilterSheet.tsx:1209 — Vurdering uses three looks for one radio; sort hidden in Filtre and counted in the badge. One radio group; sort in list header. M·M
- 39 MapSearch.tsx:81 — picked items land in «Nylige søk» as text and duplicate «Nylig sett». Record typed queries only. S·M
- 40 services/mapSearch.ts:359 — suggestions have no distance. Add `distanceLabelFor`. S·M
- 41 WhereField.tsx:120 — return key "search" does nothing. Submit picks first match. S·L
- 42 MapDetailSheet.tsx:497 — mid snap dims the map (documented decision). Non-modal mid like Google/Apple. Needs sign-off. M·M-H

**Pages, Sveip, stories**

- 43 PageTopBar.tsx:69 + MapDetailSheet.tsx:991 — pages save with a heart; Sveip/browse cards use bookmark, heart = like. One icon per job. S·H
- 44 ExperienceJoinBar.tsx:138 — time on join card is plain text. Tappable → SessionSheet (Airbnb reserve bar). S·H
- 45 ExperiencePage.tsx — cancelled experience still offers times/calendar. «Avlyst» banner, hide times. S·H
- 46 SwipeDeck.tsx:1066 — only ⓘ opens details; tap on info block steps photos. Info block → details. S·M
- 47 useSwipeDeck.ts:73 — save gives no feedback. «Lagret» toast with link. S·M
- 48 GroupSwipeScreen.tsx:150 — one back drops the session. Confirm or resume. S·M
- 49 ExperiencePage.tsx:439 + AttendeesContent.tsx:59 — attendees inert, generic icon. FaceStack + rows open profiles. M·M
- 50 ExperiencePage.tsx:426 — «Siste anmeldelse» repeats the rail. Remove. S·M
- 51 PlacePage.tsx:599 / AllReviewsScreen.tsx — «Skriv en anmeldelse» far from reviews, absent on empty state and all-reviews. Put in Vurderinger. S·M
- 52 GroupContent.tsx:171 — «Bli medlem» scrolls away on /group. Sticky card like experiences. M·M
- 53 StoryViewerScreen.tsx:116 — no sideways swipe between people. Add. M·M
- 54 PhotoViewer.tsx:150 — no pinch/double-tap zoom (menus, venue photos). M·H
- 55 ReviewCard.tsx:89 — rail clamps 4 lines, no «Vis mer». S·M
- 56 PhotoPager.tsx:144 — dots stop at 5. Sliding dots or «n / N». S·L
- 57 GroupSwipeScreen.tsx:269 — empty network → impossible «Velg minst én venn». Empty state. S·M
- 58 GroupSwipeScreen.tsx:517 — every face always ticked. Tick only after vote. S·L
- 59 lib/stories.ts:518 — highlights can't be unpinned. «Fjern fra høydepunkt». S·L
- 60 Gallery.tsx:18 — group photos: no viewer, TalkBack reaches only the first. M·L-M
- 61 HostContent.tsx:94 — «Avlys» styled like «Rediger». Danger tone. S·L

**Legg til, business, marketplace**

- 62 AddWizard.tsx:311 — «Neste» on an unfinished step scrolls to top. Scroll to first invalid field + field errors. M·H
- 63 AddWizard.tsx:235 — draft save only from step 1. «Lagre og lukk» in the header on every step. S·H
- 64 StepBody.tsx:541 — one photo per picker trip. Multi-select. S·H
- 65 PayoutsAndSubmissions.tsx:205 + creators/requirements.ts:17 — links go to plain /add. `kind` param opens the right flow. S·M
- 66 MarketplaceScreen.tsx:127/171 — Type filter twice; «Vis 1 resultater». One place; singular. S·M
- 67 business-onboarding.tsx:148/424 — autofill skips Område; area is a plain Input over all chips. `areaFor` + AreaField. S·M
- 68 business-onboarding.tsx:505 — preview has no «Endre» links. M·M
- 69 StepBody.tsx:642 — past times today stay enabled then refuse. Disable. S·M
- 70 StepBody.tsx:399 — three controls for "where". One «Sted eller område» picker. M·M
- 71 wizardFields.tsx:122 — photo order by up/down list. `SortableList` drag. M·M
- 72 WorkspaceScreens.tsx:385 — calendar rows don't open the experience; empty state has no action. S·M
- 73 PayoutsAndSubmissions.tsx:90 — «Se stedet» not tappable. S·M
- 74 CollabScreens.tsx:345/260 — «Signer» disabled with no reason; Avslå no confirm; counter-offer hides terms. S·M
- 75 ImportAndContacts.tsx:29 — error from first character, no paste button, no https:// fix. S·M
- 76 StepBody.tsx:453 — two looks for many-of questions. One control. S·L

**Chat, people, profile**

- 77 app/chat/[id]/index.tsx:252 — header avatar/name inert; DM has no way to the profile. Header = one button. S·H
- 78 NewChatScreen.tsx:47 — no way to message one person from Chat (PDF p10 differs: founder). M·H
- 79 app/chat/[id]/index.tsx:646 — links in messages are dead text (shares arrive as text). Tappable links / share cards. M·H
- 80 PeopleScreen.tsx:94 — Oppdag folk has no text search. S·H
- 81 Pickers.tsx:165 — UserSearch closes after one pick. Multi-select + «Ferdig (n)». M·H
- 82 ChatRow.tsx:131 — muted state invisible; mute not in row actions. S·M-H
- 83 ChatRow.tsx:119 — drafts not shown in list. «Utkast: …». S·M
- 84 app/(tabs)/chat.tsx:126 — placeholder promises "personer", finds none. Add people section or fix wording. S/M·M
- 85 app/chat/[id]/index.tsx:117 — no jump-to-latest button. S·M
- 86 app/chat/[id]/index.tsx:722 — reply quote not tappable. M·M
- 87 app/chat/[id]/index.tsx:656 — every bubble repeats avatar/name, DMs too. Group runs. S·M
- 88 FollowLists.tsx:97 — «Fjern følger» only in a notification swipe. S·M
- 89 EditProfileScreen.tsx:214 — interest chips remove on tap with no ✕. S·M
- 90 EditProfileScreen.tsx:441 — Interesser sheet scrolls search and Ferdig away; siblings are fullHeight. S·H
- 91 InviteScreen.tsx:54 — «Inviter kontakter» = same Share as «Del via». Remove row. S·M
- 92 FriendsScreen.tsx:85 — «DM» vs «Melding» elsewhere. S·L
- 93 ActionSheets.tsx:123 — «Send til» initials only, no search. S·M
- 94 Search matching `toLowerCase` vs `foldNb` in ChatInfo/Friends/chat search. S·L

**Settings, auth, system**

- 95 Feedback/SupportForm/Preferences — no `useConfirmLeave`; back drops typed text. S·H
- 96 settingsUi.tsx:79 ToggleRow — switch announced without its hint (TB). One switch node. S·M
- 97 ThemeSheet.tsx:48 — label hides «Følger telefonen» hints. S·M
- 98 SettingsPages.tsx:665 — Blokkerte brukere has no empty state. S·M
- 99 login.tsx:119 — «Glemt passord?» drops the typed e-mail. Prefill (in memory). S·M
- 100 app/(tabs)/\_layout.tsx — re-tap on the open tab does nothing. Scroll to top. S·M
- 101 SettingsPages.tsx:335 — Endre passord: hand-rolled errors, no next/done, mismatch from first char, no «Glemt passord?». Copy reset-password. S·M
- 102 SettingsPages.tsx:423 — active account is "disabled", not "selected"; differs from AccountSwitcher. S·M
- 103 SettingsPages.tsx:316/708 — «Avbryt» as heavy as delete; reason chips not radios/optional. S·M
- 104 SettingsPages.tsx:258 — single-device «Logg ut» with no confirm (all-devices asks). S·M
- 105 forgot-password.tsx:80 — no «Send på nytt»; failed openMail ignored. S·L
- 106 two-factor.tsx:128 — QR only (phone can't scan itself); add open-in-app / copy key when a real secret exists. M·M (later)
- 107 SettingsPages.tsx:643 — FAQ rows look tappable, do nothing. Hide or open support form. S·L-M
- 108 SettingsPages.tsx:600 — «Reduser bevegelse» off while the phone already reduces. S·L
- 109 SettingsPages.tsx:564 — one-option language radio. Read-only row. S·L
- 110 app/state/[kind].tsx:161 — invite landing has no back. S·L
- 111 PrivacyScreen.tsx:66 — «GDPR: Last ned dine data» vs «Eksporter data» (founder copy call). S·L

## Tier 4 — primitives and consistency

- 112 One-of chips with button role: NewChat type, Listing type, delete reasons, Marketplace, business Kategori; RateSheet praise chips, Mål/Stikkord many-of. Use `ChipGroup` radio/multiple everywhere. S·M
- 113 Two star inputs (WriteReviewScreen ink «n stjerner», RateSheet ember «n av 5»). One `StarInput`. S·M
- 114 SearchBar.tsx:115 — no `autoCorrect={false}` / `autoCapitalize="none"` default. S·M
- 115 Sheet.tsx:474 — drag-to-dismiss only on handle/header, not body at scroll 0. M·M
- 116 login.tsx:101 — `autoComplete="username"` for password-manager pairing. S·M
- 117 Name fields (Rediger profil, collab signature, business «Ditt navn»): `autoComplete="name"`, `autoCapitalize="words"`; business fields: next/done chaining, street-address. S·M
- 118 AllReviewsScreen.tsx:178 — sort sheet with «Lagre» (founder's reference video): apply on tap. S·L (founder)
- 119 FilterPills.tsx:66 — no radio role; selected pill not scrolled into view. S·L
- 120 EditProfileScreen.tsx:395/417 — doubled `px-gutter` in fullHeight sheets. S·L
- 121 RangeSlider.tsx:372 — price thumbs likely unreachable for TalkBack (same class as SteppedSlider). S·M (TB)
- 122 Calendar.tsx:172 — day cells read "15, button". Full date + range role. S·M
- 123 sheetA11y.tsx:32 — handle actions jump end-to-end, no state value. Step one snap, value «liten/halv/full». S·M
- 124 radio cards without `radiogroup` (two-factor, AgeVerification). S·L
- 125 Profil tab long-press (account switch) has no hint/action for screen readers. S·L
- 126 NotificationsScreen.tsx:315 — swipe → Slett → confirm → Angre toast (founder asked for confirm, 0561). Founder call. S·L

## Founder decisions (answered 2026-12-25, all built)

- Hvem steppers (#17): filter by places left; a party counts as one filter and shows a «N gjester» chip. Done 1043.
- Mid-snap scrim on the map (#42): the map stays live at the middle snap; the scrim and its tap-to-close only at the top. Done 1044.
- «Ny melding» to one person from Chat (#78, PDF p10): one person opens your direct chat («Skriv til …»); two or more make a group chat. Done 1045.
- Notification delete confirm (#126, 0561): Slett deletes at once with Angre in the toast. Reviews sort (#118): applies on tap, no «Lagre». Done 1046.
- GDPR export wording (#111): «Last ned dataene dine». Done 1042.
- Personvern for guests: locked like the other privacy pages. Done 1042.
- Two ways to message the host: the host card's button stays, «Har du spørsmål?» goes. Host name one step smaller (display → h1). Done 1047 (guard follow-up 1048).
- A place's chat twice at full screen: the Samtalen section stays, the floating chat card goes (map sheet and /place). Done 1047.

## Suggested order

1. Tier 1 + Tier 2 (#1–#30): wrong data, controls that lie, store-required report/block. Mostly S.
2. Map quick wins (#31–#33, #36–#41) and Sveip/page icon + label fixes (#43–#47).
3. Form behaviour (#62–#64, #95, #99, #101) and primitives (#112–#117, #121–#123).
4. M-sized upgrades (photo zoom, multi-select pickers, chat links, sortable photos) after.
