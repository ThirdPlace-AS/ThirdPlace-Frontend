# Apple-design pass 2026-12-20: baseline look/feel capture

Branch `feat/apple-design-pass` (from `feat/hig-fixes` 6af9445e). This is the emulator capture taken before the pass's fixes, by surface, with severities. It sits beside the code-only [whole-app review 2026-12-19](WHOLE_APP_REVIEW_2026-12-19.md); each slice of the pass folds in that review's findings for its surface and the items below. Status per item is recorded in «Pass results» at the end once the pass is done.

Screenshots are not committed (scratch only).

---

Method: emulator-5554, 1080x2400 @420 dpi (1 dp = 2.625 px; 44 dp = 115 px, 48 dp = 126 px). Light theme first, then dark (via `_sandbox/theme`) and font_scale 1.3 (+ «Større tekst» on) on a subset. Screenshots in `scratchpad/shots/`. Restored afterwards: theme = system, font_scale 1.0, Større tekst off.

Caveats

- Deep links land slowly (10–20 s) on this RAM-constrained emulator, and the JS bundle reloaded itself 3 times mid-run (Fast Refresh banner «Refreshing…», probably from concurrent edits). Dev-client gear button (top right, ~y 320) is a dev overlay, not an app problem.
- Several screenshot files are named for the route I asked for but show the previous screen (navigation lag). Names below are what they actually show.
- Not reached: onboarding beyond step 2 (didn't complete on purpose), account/notification settings sub-pages (viewed only via dump), stories composer, `place` sheet over the map (only the full-screen route), Add wizard step 2 (tap didn't register in time), group page lower half.
- Map tiles were blank for the first ~60 s and then loaded; basemap went to night style on its own at 17:00 while app chrome stayed light (by design).

---

## 1. Welcome — `thirdplace://welcome` (s2, w_d, theme_back)

- [Low] Looks good: one primary gradient button, ink text link, pink link. No findings beyond the dev gear.
- [Low] «Logg inn» hit area is fine (146x115), «Fortsett som gjest» 116 px high ok.

## 2. Login / Register / Glemt passord (login, register, forgot)

- [High] Primary button colour differs by screen: Login/Register use the pink gradient, «Send tilbakestillingslenke» on Glemt passord is flat ink. Same role (the page's one CTA), two looks — pick the gradient for auth CTAs (`src/features/auth/*`, `Button variant`).
- [Med] Gutters differ: Login/Glemt passord content sits at 16 dp, Register at ~24 dp (fields 32 px in at 540 wide vs 21 px). Register's title is 32 bold, Login/Glemt are ~28 semibold. Back button sits at y=62 on Register vs y=84 on Login; logo size differs. Make all three one `AuthPage` layout.
- [Med] Back arrow hit area is 101x105 px = 38 dp on every page (design system says 48). Applies app-wide: `Header`/`IconButton` ghost back (`src/components/ui/Header.tsx`, `IconButton.tsx`) → add hitSlop to reach 48 dp.
- [Med] Login: «Glemt passord?» floats right with ~50 px dead space above and below; four social buttons of equal weight take 60 % of the page and push the primary CTA into the middle (Register shows the better pattern: Apple/Google full, Facebook/TikTok half-width pair + pinned CTA). Align Login to Register.
- [Low] Register: «Opprett konto» pinned footer plus helper text in grey 12 sp over white: ok. Empty 200 px gap between «Logg inn» link and footer is fine.
- [Low] Glemt passord has no logo, other two have it; large empty lower half.

## 3. Onboarding intro + «Hva heter du?» (ob1, ob2, ob3)

- [Med] Intro: illustration card floats in a ~270 px empty band above and ~170 px below; chapter chips «Byen din / Litt mer om deg» are faded to ~25 % (reads as disabled, contrast < 2:1). Show them at normal contrast with the first one marked, or drop the grey.
- [Med] Replay button on the illustration is 84 px = 32 dp. Progress bar is 9 px (3.5 dp) — fine visually but not exposed as text.
- [Med] «Fortsett» disabled state (ob2): fill #F5F5F5 on white with grey label — near invisible, no cue what's required. Tapping the disabled button focuses the field and shows the error "Skriv inn navnet ditt." before typing — ok behaviour, but the button should look inactive-but-visible (≥3:1 outline or tint).
- [Low] Title/subtitle/illustration spacing differs between intro (title 32, gap 24 to body) and question page (title 32, subtitle 20 tight): fine, but check rhythm against other pages.

## 4. Map tab — `thirdplace://map` (map, filtre, map_d)

- [Med] Mode chips (For deg/Trending/Live/Utforsk/Lagret) are 95 px high = 36 dp; Filtre and bell are 110x120 / 95x94 (36–42 dp). Raise chip height or hitSlop to 44 dp. (`src/components/map/…` chips)
- [Med] First-run hint card «Trykk på en nål…» + chips + search bar stack up to y≈275 (23 % of screen) before any map; the card's «Skjønner» is a bordered pill 105 px tall. Acceptable once, but it never dismissed itself and overlays pins; dark map labels (street names) run under the chips and are hard to separate from the chip row in dark (map_d).
- [Med] Peek sheet is only ~100 px tall and the "428 treff" second line is 6 px above the tab bar border (reads clipped at y 2135–2177 vs bar 2209). Add ~8 dp bottom padding to peek content.
- [Low] Mapbox attribution info glyph is 55 px (21 dp) — library default, ignore.
- [Low] First paint of map: blank grey canvas for a long time with the controls drawn (no skeleton/loader); looks broken on slow devices.

## 5. Filtre sheet (filtre)

- [Med] Header is a lone ✕ with a hairline under it, then another empty band before the bold «Filtre» title (≈100 px of blank). Merge: put title on the ✕ row or drop the rule.
- [Med] The three search-style cards (Hvor/Når/Hvem) have shadowed 14 px cards while the Kategori rows are flat with bold 18 sp labels and chevrons — two different row languages inside one sheet. Pick one.
- [Low] «Fjern alt» disabled is very faint (~1.6:1) next to the ink CTA. Last category row clips under the footer divider («Kreativt og verksted», «Velvære» report negative heights in uiautomator) — add bottom inset to the scroll content.

## 6. Søk — `thirdplace://search` (filtre2)

- [Low] Empty state is a lone magnifier + one grey line at y≈260 with the rest of the screen blank; add recents/suggestions or centre vertically. Back arrow 95 px (36 dp).

## 7. Place page — `/place/p1` (place1, place2, place3, p_l)

- [High] Floating «Samtalen» card is permanently pinned over the last ~125 px of content and its bottom edge touches the gesture bar; at font_scale 1.3 it grows to ~210 px, stacks the button under the text and hides two rows of tags (p_l). Add matching bottom padding to the scroll content, 8 dp gap above the nav bar, and cap the card at one line of preview. (`src/components/map/content/PlaceChatBar.tsx`)
- [Med] Header centre caption («Kafé · Grünerløkka», 14 sp grey) is the only title in the bar while the place name is down at y≈660 — differs from group/community/enterprise pages, which put a bold title in the bar (see cross-screen).
- [Med] Section rhythm: 56–70 px gaps between hairline and section title vs 24 px between rows; «Øyeblikk herfra» and «Meny» headings are 24 sp semibold while the rows under them are 16/14 — the headings dominate. Align with DESIGN_SYSTEM type ramp (title/section).
- [Med] Info rows use bare icon+text (adresse, åpent, pris) while «Del av Løkka-gruppen AS» row is the only one with chevron and no divider between rows → hard to tell which rows are tappable.
- [Low] Story ring on the logo avatar and story rings in «Øyeblikk herfra» use the same pink ring, so ring = "has story" and ring = "brand avatar" are indistinguishable.

## 8. Menu — `/place/p1/menu` (exp1 = menu)

- [High] Three stacked filter groups before any food: Kaffe og bakst/Frokost/Lunsj chips, «Hele dagen» label, «Vis bare» label + Vegansk/Vegetar chips, then a Kaffe|Bakst tab row — the top ~470 px (40 % of screen) is controls. Merge section tabs and offering chips, move diet filters behind one «Filter» chip. (`src/features/place/MenuScreen.tsx`)
- [Med] Item rows: price sits top-right at x=418 when there is a thumbnail but at x=518 for rows without one (Havrekjeks med sjokolade) → ragged price column. Reserve the thumbnail slot or right-align prices to one edge.
- [Med] Rows without description have a ~50 px blank under the name (Flat white, Chai latte). Vertically centre against the thumbnail.
- [Med] Chips are 84 px high = 32 dp; tab labels «Kaffe/Bakst» ok. Raise to 40+ dp.
- [Low] Sticky header only holds the title once scrolled (good); the sticky tab row is not visible when scrolled → can't jump sections.

## 9. Experience page — `/experience/e1` (exp1–exp3, e_d)

- [Med] Title is centred and large (28) with centred subtitle/tags while place page left-aligns name+avatar and every following section is left-aligned → the page switches alignment at the first rows. Left-align (or centre only on the hero).
- [Med] Review block uses a horizontal carousel separated by a vertical hairline instead of cards; the second review is cut at the right edge with no peek affordance, and the initial-circle avatars are pale grey (≈1.2:1). «Ledige tider» cards: 2nd card is shorter than the 1st (height not equalised), clipped on the right without a snap indicator.
- [Med] Text links («Se alle tider», «Legg til i kalender», «Slik fungerer vurderinger») are small underlined 14 sp text, ≈36 dp tall; elsewhere navigation is a chevron row. Use ListRow/Button ghost.
- [Low] «Hva dere skal gjøre» uses 80 px thumbnails with a hairline connector that is barely visible (1 px #EEE); steps list is fine otherwise.
- [Low] Dark mode: fine; tags chips low contrast (#2A2A2A on #121212 ≈1.3:1 container, label ok).

## 10. Group / Community / Enterprise pages (comm = group g1, ent = community cm1, reviews = enterprise en1)

- [Med] Group hero image is 260 px tall full-bleed rounded with member avatars below: the avatar stack «MM TT ÅK +31» is white initials on white/very light discs with overlaps clipping letters («MM» clipped) — contrast ≈1.1:1. Use photo avatars or a tinted disc and no overlap clipping.
- [Med] Cards use bordered 14 px boxes (Neste møte, Del av …, Grupper, Steder) with 8–16 px gaps and bold 16 titles — but on place/experience pages the same kind of rows are borderless with a chevron. Two list languages.
- [Med] Community/Enterprise: 130 px logo with pink ring + 4:3 hero duplicate the same CAFE stock photo for both pages (fixtures) — ring around a flat-colour monogram looks like a story ring.
- [Low] Group page: «Bli medlem» full-width gradient button immediately under the avatar stack with only 12 px gap; section heading «Historier» cut at bottom in the shot (fine, scroll).
- [Low] Header: bold left title + «⋯» works, but «Mer» touch target 105 px (40 dp).

## 11. Reviews page — `/place/p1/reviews` (reviews.png shows it)

- [Low] Name/stars/date layout differs from the review snippet on the place page (there: name + «Sagene» sub-line + stars + text; here: name only). Same data, two layouts. Large empty page below 2 reviews – ok but add a «Skriv anmeldelse» CTA or footer.
- [Low] «Sorter: Nyeste» pill is 91 px (35 dp) high.

## 12. Swipe tab (swipe)

- [High] Card is letterboxed: a landscape photo sits in the middle of a near-black card with ~180 px of flat black above and ~160 px below; no card edge visible, so it looks like the image failed to fill. Fill the card with `cover` or give it a visible rounded frame (`src/components/swipe/SwipeCard.tsx`).
- [High] Top bar overflows: tabs «For deg / Populært / Live / U…» — the 4th tab is clipped to «U» between the Live label and the group icon (x≈410). Make the tab strip scroll with a fade, or drop a tab.
- [Med] Muddy brown gradient scrim behind the header (the photo bleeds up) while the card below is black; header icons sit on mixed backgrounds.
- [Med] Action row: 4 circular buttons in three sizes, all unlabeled; undo is grey on grey (~1.5:1, looks disabled). Pager dots are 4 px high, centered above the card.
- [Low] Info «i» button 40 dp; title/meta lines fine.

## 13. Lagret (saved) and group-swipe (saved.png, gswipe.png)

- [Med] Lagret empty state: chips row at y≈180, illustration at y≈600, 400 px of nothing between; illustration is small (160 px) and thin-lined in a screen that otherwise is heavy. Centre vertically or enlarge. Chips 84 px high (32 dp).
- [Med] Group-swipe: title is 32 bold with the 14 sp subtitle 4 px below (tight), while Lagret/Planer title is 28 semibold — headings vary in size/weight per page (see cross-screen). Friend row shows names under 40 px avatars; selected = ink ring + tiny check badge (readable). Chip filter groups have no selected example, helper box is grey on grey (#F5F5F5 on white).

## 14. Add tab (add1, add2, add_d)

- [Med] Three equal giant cards (Sted/Opplevelse/Gruppe) 280 px tall each with 60 % empty left half; descriptions wrap to 2 lines at 45 % width. An arrow-in-circle ink button sits in each card though design rule says "no arrows on buttons" (only the arrow glyph in a decoration, but it reads as a button, and the whole card is the target). Compact cards (≈160 px) so all fit with the heading.
- [Low] Heading «Hva vil du legge til?» is clipped under the status bar when page is scrolled by the Refresh banner (transient). Dark mode works nicely (illustrations recoloured).

## 15. Chat tab, thread, info (chat, thread, info, chat_d, t_l)

- [Med] List rows: person chat «Maria M.» uses an «MM» initials disc although Maria has a portrait (shown in stories row and in chat info); group/experience rows use icon discs. Photos where a portrait exists.
- [Med] Thread: incoming bubbles are white boxes with a 1 px border and 16 px padding, text ~18 sp, no tail, avatar initials «SO/JO» in grey discs instead of portraits; outgoing bubble is a solid ink block. Sender name inside bubble is grey ≈3.5:1. Bubbles feel like cards; reduce padding, use surfaceMuted fill without border, show portraits.
- [Med] Large text: bubble max width ≈ 65 % so text wraps to 3-word lines («Hei! Gleder meg / til morgenkaffen i / morgen»), header subtitle wraps to 3 lines and shoves the pinned «Morgenkaffe & prat» bar down. Widen bubbles to 80 % and truncate header subtitle to 1 line.
- [Low] Send button is a grey disc with grey plane when empty (≈1.6:1) — fine as disabled but looks permanently disabled; first ~250 px of thread is blank (initial scroll offset).
- [Low] Chat info: section headings (Medlemmer, Delte bilder) are 20 sp vs 24 on place pages; «Se alle (7)» underlined 12-dp tall link (48 px high, SMALL); the four action buttons (Demp/Inviter/Forlat/Rapporter) are the only 4-up grid in the app.

## 16. Story viewer (profile.png = story)

- [Low] Looks right: progress bars, Pause/Close 40 dp (105 px = 40 dp, slightly small). Photo is soft/blurry (low-res source). No reply field.

## 17. Profile tab and person page (prof, profile2, person)

- [Med] Own profile: cover is an empty flat pink (light) / maroon (dark) 300 px block — reads as a missing image. Use a default photo/gradient or collapse the cover. Social icons (74 px, 28 dp) float at the cover/body seam; stats «6 følgere / 3 følger / 2 venner» hit areas 117x101 (38 dp).
- [Med] Interest chips are 79 px (30 dp) unlabeled coloured squares/discs; no names → meaning unknown. (`Felles interesser` label exists only on the person page.)
- [Med] Person page: back arrow and «@maria»/«⋯» are white text directly on a busy cover photo with no top scrim (arrow is on white shelf tiles, ≈1.5:1). Add a gradient scrim (`src/features/people/*`). Meta line under the name shows two icons with no/empty text (a bulb icon and a pin + «Grünerløkka»): the bulb has no label.
- [Med] Heading sizes: «Høydepunkter / Arrangerer / Kommende / Tidligere» are 16 sp semibold, bigger section titles elsewhere are 24 → section-title role has at least 3 sizes (16/20/24).
- [Low] Sticky icon tabs (ticket, flag, map, star) are icon-only with an underline; no labels/a11y text visible.

## 18. Notifications, Plans (notif, plans, n_l)

- [Med] Varsler has no unread indicator (dot/bold) even though the bell badge says 3 and rows are split «Nye / I dag / Siste 7 dager». Group row: «Morgenløp-gjengen Ny melding i gruppa.» runs name and text together with no separator.
- [Med] Header patterns differ: Varsler puts the title in the app bar; Mine planer puts it as a big 28 sp title under the back arrow. Same in Settings vs Tilgjengelighet.
- [Low] Plans: cards 14 px radius with photo, three equal grey action buttons (Samtale/Kalender/Hjelp) 44 dp – good. Tab chips (Kommende/Venteliste/Tidligere/Avlyst) are 84 px = 32 dp and overflow the right edge only just (Avlyst touches gutter).
- [Low] At 1.3× the notification rows get 3 lines and thumbnails stay 56 px; layout holds.

## 19. Settings index / Tilgjengelighet / system state (set, acc, state, s_l)

- [Med] Settings index: group captions («Profil», «Konto», «App») are indented 26 px while the cards start at 21 px and the page title at 21 px — three left edges. Align captions to the card edge.
- [Med] Switch (light): off state is a pale grey track with a white thumb (≈1.3:1 against the card) and the switch is 71 px high (27 dp); Tilgjengelighet rows dividers extend beyond the switch hit zone. Strengthen off track (≥3:1) (`src/components/ui/Switch.tsx`).
- [Med] Settings rows 64 px per row vs 74 px with a subtitle (Accessibility) — different row heights inside the same list family; Tilgjengelighet rows have 12 dp icon-to-text gap vs 16 on index.
- [Low] State page (maintenance): good — illustration, one title, one line; but no action (retry/status) and back arrow only; large empty page. Settings/Account: `Logg ut Chrome · Windows` and `Logg ut alle andre enheter` links report 48 px (18 dp) heights — text-only tap targets.
- [Low] Dark mode and 1.3× text hold up on these pages (rows grow, no clipping); bottom row sits under the gesture bar because list has no bottom inset (Personvern row overlaps the nav pill in s_l).

---

## Dark mode summary (map_d, add_d, chat_d, prof_d, e_d, w_d)

- Works well: surfaces layered #121212/#1E1E1E/#262626, pink text lifts to #FF6B85, illustrations recoloured, switch/chips legible.
- [Low] «For deg» selected chip on the map is white on dark with the other chips dark-grey: OK, but chip outlines vanish over map labels.
- [Low] Profile cover turns dark maroon flat block (same "missing image" read as light).
- [Low] Outgoing chat bubble is white in dark / ink in light — correct inversion but very bright against #121212; consider surfaceRaised + ember accent.

## Large text summary (acc_l, p_l, t_l, n_l, s_l; font_scale 1.3 + Større tekst on)

- Floating bottom cards (place «Samtalen», experience «Bli med») are the main casualty: they grow 70 % and cover content; add bottom content padding equal to the card height.
- Chat bubbles/headers wrap too narrowly (see §15). Settings/notifications reflow correctly.

---

## Cross-screen inconsistencies

1. **Page header pattern (3 variants):** (a) bold left title in the app bar (Varsler, Tilgjengelighet, Group, Community, Enterprise, Reviews, Chat info); (b) big 28–32 title under a bare back arrow (Innstillinger, Lagret, Mine planer, Meny, Start gruppe-sveip, onboarding, Glemt passord); (c) small centred grey caption in the bar with name in the body (Place, Experience). Pick one for pages and one for hero-detail pages.
2. **Section titles:** 24 sp semibold (place/experience: Øyeblikk herfra, Meny, Ledige tider), 20 (chat info), 16 semibold (profile, notifications, add forms). Define one `section` role in the type ramp and use `Section`.
3. **Row/list containers:** bordered 14 px cards (group, community, enterprise, chat list, chat info, Filtre top) vs flat divider rows (place info, settings groups vs settings cards in their own borders) vs borderless rows (Varsler). Settings uses bordered grouped cards while Notifications is flat.
4. **Primary CTA colour:** gradient (Login/Register/Kom i gang/Bli med/Bli medlem) vs ink (Glemt passord, Start gruppe-sveip, Fortsett in onboarding, Vis N resultater, Utforsk kartet). Rule unclear; auth flow especially mixed.
5. **Avatars:** portraits (stories, info, notifications) vs initials discs for the same people (chat list/thread, group stack, review authors).
6. **Chips:** heights 84–105 px (32–40 dp) across map mode chips, saved tabs, menu chips, plans tabs, group-swipe filters (all 40–44 dp: 105 px) — three sizes of the same chip, several under 44 dp.
7. **Text links:** underlined 14 sp (experience, chat info, settings account) vs pink bold (login, Importer fra lenke, Alle planer) vs chevron rows.
8. **Back button hit area:** 101–105 px (38–40 dp) everywhere; design system and a11y target say 48 dp.
9. **Disabled states:** onboarding Fortsett, Fjern alt, send button, undo in swipe all drop to ~1.3–1.6:1 — they disappear rather than read as inactive.
10. **Story ring semantics:** pink ring on story avatars, brand avatars (place logo, community monogram) and profile highlights (grey ring) — three ring meanings.
11. **Hairline use:** header rule under every app bar, plus section hairlines, plus card borders in the same view (place, group) — borders at 3 different greys (#DDD, #EEE, #8A8A8A for inputs).

---

## Pass results

One local commit and one ledger line per slice, on `feat/apple-design-pass`. Each slice folds in the 2026-12-19 review's findings for its surface plus the baseline items above; what each slice left is in its ledger line's `not_done`.

| Ledger | Surface                           | What changed (short)                                                                                                                                                                                                                                                                                                                               |
| ------ | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0904   | Baseline                          | This document (capture above).                                                                                                                                                                                                                                                                                                                     |
| 0905   | Auth                              | One address check for all sign-in forms; `/verify-code` only with a code waiting; Logg inn ↔ Opprett konto replace each other; Glemt passord says where the link went, no demo shortcut; Lag nytt passord over the keyboard.                                                                                                                      |
| 0906   | Account                           | A new account starts with no photo, cover, bio, links, handle or blocked list; the top bar shows the name until a handle exists; guest `/people/me` locked.                                                                                                                                                                                        |
| 0907   | Kart, Filtre, Søk                 | Hvor has its own recents, folding and label; a shared minute clock for Live and Åpent nå; Fjern alt keeps step-free; clearing Hvor flies back; Søk headings are headers.                                                                                                                                                                           |
| 0908   | Detail pages                      | One host path («Send melding»); plural count labels; WriteReview leave guard, labelled field and unknown-id state; group join confirms; Community/Enterprise share.                                                                                                                                                                                |
| 0909   | Sveip, group swipe, Lagret        | «Angre siste sveip» at the deck end; group swipe starts with nobody invited and needs a saved item; deck frozen at start; Lagret per-type empty states.                                                                                                                                                                                            |
| 0910   | Legg til                          | A link or edit asks before replacing a draft; no start in the past; folded matching in pickers; MoreOptions opens when filled.                                                                                                                                                                                                                     |
| 0911   | Chat, stories                     | Scroll to the end only on a new message; «Opprett chat» makes the chat; sends carry your name and the time; no fake invite link/QR; stories pause for a screen reader.                                                                                                                                                                             |
| 0912   | Profil, people, Varsler, settings | Nærheten from the origin; hidden «+N» pins take no taps; Profil's pages mount when first in reach, keep their page on a width change and a swipe announces the tab; «Du er helt oppdatert» stays out of an empty filter; Planer drops a picked day on a tab or month change; block copy promises nothing; settings and honesty fixes (see ledger). |
| 0913   | System, shared                    | Crash screen follows the phone's dark setting; clock bands moved to `src/theme/timeOfDay.ts` (no require cycle); a disabled filled button keeps an outline; «Fjern alt» not dimmed twice; Card radius md.                                                                                                                                          |
| 0914   | Walk fixes                        | System back on Logg inn / Registrer deg with nothing behind it goes where ← goes instead of closing the app; a new chat tops the Chat list; Navn's return key moves on to Beskrivelse; collision-free keys on the Add review and Innleveringer; Innleveringer photos through expo-image.                                                           |
| 0915   | Phone walk fix                    | Back from Logg inn during sign-up returns to Lag kontoen din instead of the last onboarding question.                                                                                                                                                                                                                                              |
| 0916   | Phone walk fix                    | Profil's photo without a picture takes its initials from the name, not «Name, age» («T3» → «TW»).                                                                                                                                                                                                                                                  |
| 0917   | Phone walk fix                    | A photo circle's initials keep the circle's size at larger text (the tab bar's «TW» broke onto two lines at the phone's 1.3).                                                                                                                                                                                                                      |
| 0918   | Phone walk test                   | Varsler's filtered-empty state gets a test (a filter that leaves nothing, then «Fjern filteret»); no code change.                                                                                                                                                                                                                                  |
| 0919   | Phone walk fix                    | Sveip's like toast («Bli med i praten») starts below the tab row, so a tap on a tab no longer opens the chat.                                                                                                                                                                                                                                      |
| 0920   | Phone walk fix                    | No tab bar under Legg til's steps (the chooser and the success page keep it); the wizard's footer takes the bottom inset. «Ny chat» is a root page and never had the bar.                                                                                                                                                                          |
| 0921   | Phone walk fix                    | A story circle's name shrinks to fit before it is cut («Din hist…» at 1.3).                                                                                                                                                                                                                                                                        |
| 0922   | Cross-screen #1, #2               | The four page tops and two section-title sizes written into DESIGN_SYSTEM.md; Varsler, a hub, takes the large title.                                                                                                                                                                                                                               |
| 0923   | Onboarding walk fix               | Search pages (Område, Nasjonalitet, Interesser) and Tilrettelegging's folds scroll without the measureLayout warning; «Du må være minst 18 år» steps aside once «Du er N år» shows; the calendar's date keeps the drawing's size at larger text; Velvære tile is the sauna.                                                                        |
| 0924   | Follow-up                         | AddWizard.tsx split into six modules (3,166 → 486 lines), the profile tab moved to src/features/profile, one FollowLists view for both follow screens. No visible change.                                                                                                                                                                          |
| 0925   | Emulator re-check fix             | The birthday calendar's year sits inside its page (its foot was cut at 1.0 and 1.3).                                                                                                                                                                                                                                                               |

### Baseline items closed as measuring artefacts

- **Back arrow 38 dp (cross-screen #8)** and **chips 32–40 dp (#6, map mode chips):** `uiautomator` reports the view's own bounds, not its `hitSlop`. `IconButton` tops every glyph up to 48 dp (`MIN_TARGET`), `Chip` sm 32 + 6 + 6 and md 40 + 2 + 2 reach 44 dp. Nothing to change.
- **ESLint and `docs/`:** `eslint.config.js` already ignores `docs/`.

### Left on purpose

- User decisions kept: Sveip card letterbox and scrolling tab strip, «Merk alle lest» inside Filtrer, interest pins icon-only, thread header subtitle on two lines.
- Founder-blocked: join vs `exp.access`; what blocking does; interest names icon-only; paid cancellation default; «Vibes»/«Hands-on»; BecomeCreator criteria; which group-swipe match rule may be stated. Group-swipe «Filtre for gruppen»/«Tid tilgjengelig» chips still do not filter: they need a mapping from the chips to experience fields, which is a product call.
- Cross-screen #1 and #2 closed by 0922 (the rule, one page moved).
- Onboarding walk items, all fixed 2026-12-23 (0941–0945, phone checked unless noted): Område and Nasjonalitet find names typed without accents (0941, the device's normalize left «ü» whole); the stack's end cards keep their whole kind, at the name's size (0942); the globe leads with the first pick, «Norge +1» (0943); Språk's waiting bubbles keep text contrast (0943); «Du er inne» tags start at 240 ms (0944; seen on the phone after a sign-up with Apple: page up and tags in flight at 1.25 s from the tap, landed by 1.7 s); intro pills keep the drawing's size at text 1.3, part labels one line at 1.3, Tid and Forbruk rounded, the picnic's trees inside the panel (0945). «Fikk ikke åpnet bildene» is fine Norwegian and stays. The Sopptur spelling and the Sveip photo credits went in as 0946.
- Phone round 2026-12-23 (user asks): «Hva liker du?» cards show kind · area · distance, a one-line name, up to three vibe chips and tap-through photos with Sveip's pills (0947); Kom i gang's sheet ends 31 dp under «Logg inn», not 71 (0948); signing up with Apple, Google, Facebook or TikTok after onboarding now writes the answers and opens «Du er inne» as the e-mail code does (0949, found on the walk); map pins are the basemap icons' size, 15 dp across (0950).
- Big file splits done in 0924. #3–#5, #7, #9–#11 stay as they are: each is a visual call with no rule behind it yet.
- Theme require cycle (index → elevation → scheme → mapStyles): already gone since 0913; the Metro warning came from before it.

### Device walk

Emulator (Pixel AVD, dev client, cold start), 2026-12-20: light theme through the whole journey, then dark (forced in `_sandbox/theme`), then phone text at 1.3×. The host was short of RAM (taps lagged 5–20 s); no ANR.

| Surface             | Light         | Notes                                                                                                                                                                                                                                                                                                                           |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth                | fixed in 0914 | Logg inn ↔ Registrer deg replace each other; Glemt passord validates and says where the link went. System back on Registrer deg closed the app: fixed (0914), re-checked on a cold start. «Åpne e-post» did not show: the installed dev client (2026-11-17) lacks expo-intent-launcher, so it hides by design until a rebuild. |
| Kart, Filtre        | pass          | Hvor placeholder and own recents; «Fjern alt» muted but readable, dark once a filter is set. Low: the placeholder truncates to «…kommun» while the clear button shows.                                                                                                                                                          |
| Detail pages        | pass          | Plurals right («2/3 vurderinger»; no fixture has one review). The host card and «Har du spørsmål?» both open the same direct message (two ways in, one path).                                                                                                                                                                   |
| Sveip               | pass          | «Angre siste sveip» under the end state. The tab row cuts the next tab at its edge fade (scrolling strip, user decision).                                                                                                                                                                                                       |
| Legg til            | pass          | Disabled «Neste» grey with an outline and readable text, hint under it.                                                                                                                                                                                                                                                         |
| Chat                | fixed in 0914 | Sends show the time and stay at the bottom. «Opprett chat» made the chat but sorted it second: fixed (0914, checked in jest). Keyboard layout not checked (emulator hardware keyboard).                                                                                                                                         |
| Profil              | pass          | All four tabs by tap and swipe; Steder and Anmeldelser fill in.                                                                                                                                                                                                                                                                 |
| Oppdag folk         | pass          | Nærheten lists people nearest first.                                                                                                                                                                                                                                                                                            |
| Varsler             | pass          | An empty filter shows only «Ingen varsler passer filteret».                                                                                                                                                                                                                                                                     |
| Innstillinger       | pass          | Phone check after Lagre, discard sheet on back, «Logg ut alle andre enheter» asks first, search «bytt konto» finds Koblede kontoer.                                                                                                                                                                                             |
| Mine planer, Lagret | pass          | —                                                                                                                                                                                                                                                                                                                               |

Dark: map, Profil, a chat thread, Innstillinger and a place page legible, no contrast problems. Larger text (1.3×): no clipping or overlap; «Språk og region» wraps, the chat header subtitle takes three lines, story labels truncate (Low, left).

### Phone walk

Huawei VOG-L29 (Android 10), dev client, the phone's own dark theme and text size 0.85, 2026-12-20. It stopped at Legg til when an Android «Bruk USB til å» dialog took the screen. Not walked on the phone: Legg til, Opprett chat, Profil, Varsler, Innstillinger, a light pass and larger text (all passed on the emulator). Taps took 1–3 s, with no jank and no crash.

| Surface                                             | Result        | Notes                                                                                                                                                                                                      |
| --------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onboarding end, Lag kontoen din, code, «Du er inne» | fixed in 0915 | The keyboard leaves «Opprett konto» in view. Back from Logg inn landed on the last question, not Lag kontoen din: fixed (0915, checked in jest).                                                           |
| Kart, browse list, Filtre                           | pass          | Pin → peek → page; list pulls up; «Fjern alt» readable.                                                                                                                                                    |
| Place and experience pages                          | pass          | «3 vurderinger»; the host's Melding opens the direct message.                                                                                                                                              |
| Chat                                                | pass          | «Hei» sent with its time, composer above the keyboard.                                                                                                                                                     |
| Sveip                                               | pass          | Tab fade and letterboxed photos are user decisions. A like's toast sits at the top over the tab row: a tap meant for a tab while it shows opens that chat (left as is). End state not reached (long deck). |
| Person page                                         | pass          | No cover shows the ember/10 band (0861), maroon in dark.                                                                                                                                                   |

Second phone walk, same day. It stopped in Profil when Android Settings took the screen, so swiping between Profil tabs, Varsler, Innstillinger, a light pass and larger text are still only checked on the emulator.

| Surface                                   | Result        | Notes                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Back from Logg inn during sign-up         | pass          | System back and ← both return to the account page (0915).                                                                                                                                                                                                                                                                               |
| Onboarding with skips, account, code, map | pass          | No clipping.                                                                                                                                                                                                                                                                                                                            |
| Legg til, Opplevelse                      | pass          | Disabled «Neste» readable with an outline and the hint «Navnet trenger minst 3 tegn.»; the field stays above the keyboard; back asks «Lagre som utkast?». The next key moved the caret to Beskrivelse, but the keyboard closed: the key came from adb, which Android treats as a hardware keyboard, so this is unverified, not changed. |
| Chat                                      | pass          | «Ny chat» keeps its field and button above the keyboard; a new chat is first in the list (0914).                                                                                                                                                                                                                                        |
| Profil                                    | fixed in 0916 | The four tabs switch by tap. The photo read «T3» for «Test Walk, 31»: fixed.                                                                                                                                                                                                                                                            |

Third phone walk, same day. Changing the phone's font size restarts the app, which signs out (the account lives in memory), so a large-text walk sets the size before signing in.

| Surface                    | Result        | Notes                                                                                                                                                                           |
| -------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profil photo initials      | pass          | «TW» for «Test Walk, 31» (0916).                                                                                                                                                |
| Legg til, next key on Navn | pass          | Tapped on the real keyboard: the caret moves to Beskrivelse and the keyboard stays up. The earlier drop came from adb's hardware key.                                           |
| Profil tabs by swipe       | pass          | The tab follows the swipe both ways.                                                                                                                                            |
| Varsler                    | pass          | «Ingen varsler ennå» with nothing at all. A filter that matches nothing in a full list was not reached.                                                                         |
| Innstillinger              | pass          | Kontoinformasjon opens and backs out; «bytt konto» finds Koblede kontoer.                                                                                                       |
| Light theme                | pass          | Profil, a place page and a chat thread read well. The basemap stays dark at night: the map style follows the time of day.                                                       |
| Larger text (1.3)          | fixed in 0917 | Map, place page and Innstillinger hold. The tab bar's photo drew «T» over «W» out of its circle; after the fix it reads «TW» inside it. The chat thread at 1.3 was not reached. |
| Logcat                     | pass          | No crash or JS error.                                                                                                                                                           |

Fourth phone walk, same day, at the phone's font size 1.3.

| Surface                           | Result      | Notes                                                                                                                                     |
| --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Chat list                         | pass        | Rows wrap cleanly. The label under your story circle shortens to «Din hist…», as story labels do.                                         |
| Chat thread and composer          | pass        | Bubbles wrap; with the keyboard up the field and send button stay above it.                                                               |
| Varsler, filter with nothing left | test (0918) | Not reachable on the phone (a new account has no notices); the test shows «Ingen varsler passer filteret» and «Fjern filteret» clears it. |
| Logcat                            | pass        | No crash or JS error.                                                                                                                     |

Every surface in the plan has now been walked on the phone or, for Varsler's filtered-empty state, covered by a test.
