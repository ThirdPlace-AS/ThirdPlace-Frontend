# Component pass (2026-12-25)

User: "go through every unique component we have yet to cover and make improvements so it is up to date with modern apps and layouts." 143 files no earlier review named; onboarding, sandbox, art, glyphs and non-drawing parts left out. Four areas reviewed against Airbnb, Instagram, Apple/Google Maps and iOS/Material conventions, fixed in ledger 1018-1021.

## Shared primitives and small components

- ui/Badge — `weight="semibold"` repeated micro's default 600 (tag kind); DEMO in the doc examples → weight only on `status` (caption); examples now Live/Ny/Åpent.
- ui/Segmented — picked label passed `semibold` = label's default → `undefined`; the rest stay `medium` muted. Look unchanged.
- ui/Skeleton — `SkeletonCard media` was a fixed 180 px block with md corners and gap-2; the only caller (map browse list) has a 1.05-aspect photo with lg corners and gap-3 → placeholder now has the card's shape (aspect 1.05, rounded-lg, 12 above the text, lines 16/12), so the list doesn't jump when cards arrive.
- ui/Loader — the map's "pill" floated with a flat `border-line` and no shadow → floating e2 shadow in light, `useRaisedEdge` hairline in dark, like the other map controls.
- GoingLine — `weight={onMedia ? undefined : "semibold"}` both resolved to label's 600 → removed.
- HintBanner — hand-built 31.5 px disc → `IconDisc` (the design-system disc).
- QuickAction — icon sits over a word but didn't grow with text → `followText`.
- CheckboxRow — scaled like a card (`press="card"`) while ListRow's sheet rows (same job) wash → `feedback="fill"`; leading icon `followText`; raw Ionicons type import replaced by `IconName`; stale "ember check" comment fixed.
- RatingStars — accessibility label said "4.5 av 5" → Norwegian comma via `formatThreshold`.
- Stepper — the value changed silently for screen readers and could jump width → live region with "3 Voksne" label, tabular digits, `min-w-6`.
- pickers/TimeSteppers — the time (the point of the control) was title 16 bold, the size of the row above → `display` (26/700) with tabular digits and `min-w-12` (Større tekst safe); colon matches.
- Toast — screen-reader label ended in ". " when there was no body → title alone.
- WhatsNewSheet — rows were label/caption 16 apart with Fortsett reading as a fourth row → title + label-regular muted, rows 24 apart, button in `SheetActions` 32 below (Apple What's New rhythm).
- AddToCalendarLink — dead `tone="ember"` branch (no caller since 0863 tiles) removed; one ink underlined link.
- Fine: Accordion, Chart, CheckboxMark/RadioMark, Divider, FadeSwap, FollowButton, HeartToggle, KeyboardDoneBar, LoadingImage, PopIcon, ScrollRow, CountdownChip, DirectionsButton, GuestLock, GuestPage/LockedState (matches StateView's title type), useGuestGate, ContextMenu, auth/CodeInput (56 px boxes per spec), states/Skeleton (re-export).
- left: TimeSteppers repeats the picked time that Legg til's «Annet tidspunkt» row already shows (StepBody, not in this set), and both use "18:15" where the design system writes times "12.00" — the stored value format, a wider change.
- left: RadioMark's off ring is ink while CheckboxMark's off box is `edge`; Icon has no `edge` tone, and changing it touches every radio list — worth a design call.
- left: RatingStars default tint stays ember: the filter chips turn ink when selected, so ink stars would vanish there.
- left: KeyboardDoneBar's «Ferdig» is pink text (iOS-only bar, tint convention); the "edit links are ink" rule could argue for ink.
- left: base/skeleton maps `rounded="lg"` to `rounded-md` (base/ is outside this set); SkeletonCard now clips with its own lg wrapper.
- left: Stepper's Hvem rows don't filter (controls review #17, founder/PDF call).

## Map, Sveip and detail pages

- MapFilterButton: its count badge was a 14 px circle holding 13 px bold text, so it looked cramped and didn't match the Varsler bell's badge right next to it → now the same badge as IconButton's (at least 20 dp, `micro` bold, a 2 dp ring in the bar's colour, the same offset from its glyph); both badges now sit at the same height in the search bar.
- content/ReviewsContent: reviews were hand-built cards with the review text in muted 13 px caption, the stars were pink, and an empty list still showed «0,0 · 0 vurderinger» → now the shared `ReviewCard variant="list"` with hairline dividers (as on the all-reviews page), an ink star with a `title`-size score, the score line only when there are reviews, and the empty line in body size.
- content/CheckinContent: the status panel was a hand-built `rounded-lg` shell and the headings were body semibold → now `Card`, with the experience title and the state headline in `title` (the title marked as a header) and a 4 px gap in the title/time pair.
- experience/ExperienceRailCard: the title and each detail line sat 8 apart, the same as the gap from the photo → title and details are one text block with 4 px between them (the design system's text-pair gap), 8 px from the photo.
- experience/JoinedCard: the action rows were hand-built (an icon disc per row, a scale press, a small chevron), so four discs competed with the header's tick → `ListRow variant="sheet"` (plain icon, 48 dp row, tint on press, standard chevron); «Du er med» moved up to `title`.
- place/MenuSection (also used by the menu page's MenuItemRow): the price was as heavy as the dish name, and the page section cut descriptions to 1 line → price in regular weight, descriptions up to 2 lines (as delivery apps show them).
- swipe/SwipeFilterBar: the header comment was out of date («For deg · Opplevelser · Steder», bell only) → comment now matches the six modes and both icons. No UI change.
- Fine: DiscoveryModeTabs (floating Google-Maps-style pills suit a map better than Airbnb's underline bar; tuned 0585/0589/0836), MapPinHint, TypeChip, PriceHistogram, RestingBackdrop, DetailContentRouter, content/ExperienceContent, content/PlaceContent, content/PageActionCard (floating card is a user decision 2026-11-09; its content lives in ExperienceJoinBar/PlaceChatBar), swipe/PhotoCarousel, swipe/SwipeDetails, ExperienceScreen, PlaceScreen, EntityPage, ShareButton, SearchScreen.
- left: PinPreview draws a pin (pins are off limits for this pass).
- left: PageActionCard vs Airbnb's docked reserve bar: changing it would go against the floating-card decision, and the price/button layout is in ExperienceJoinBar, which isn't in this set.
- left: the SwipeFilterBar and PhotoCarousel indicator sizes were measured on the user's reference (2026-11-20/21).
- left: ExperienceScreen/PlaceScreen's `px-6` (24) side padding matches Airbnb's listing pages; the place not-found state has no second line, and I didn't add new copy.
- left: PriceHistogram's in-range bars stay pink (from the Filtre video).

## Profile, people, stories, saved and chat lists

- src/features/people/PersonListRow.tsx — every person sat in its own bordered Card, so the follow lists and Venner looked like a stack of boxes, not Instagram's or X's plain list → plain row (`min-h-target flex-row items-center gap-3 py-1`), 40 px avatar, action kept as a sibling. The change also reaches FriendsScreen and FollowLists, which use this row.
- src/features/people/PersonFollowsScreen.tsx — YouRow drew a card shell by hand (`rounded-md border border-line bg-surface`) → the same plain row as the people under it.
- src/features/people/PersonProfileBody.tsx — «Felles interesser» used the `sparkles` glyph, which DESIGN_SYSTEM §3 bans → an ink `ellipse-outline`, the ring that shared pins wear. The «+N» interests pill was `bg-surface` on a white page, so no pill showed → `bg-surfaceMuted`.
- src/features/profile/ProfileLists.tsx — the Tidligere grid's role pill was `bg-ink/60` with white text. Ink turns white in dark mode, so the pill was white on white → `bg-scrim/60`.
- src/features/profile/ProfileCards.tsx — the «Neste plan» heading had no header role, unlike the tab headings → `accessibilityRole="header"`.
- src/components/stories/StoryRing.tsx — StoryCircle's «Ny historie» + is 21 px with `hitSlop` 8, so the target was 37 px → hitSlop 14, a 48 px target.
- src/components/stories/StoryRows.tsx — Høydepunkter had 8 px between its heading and the row, while Arrangerer under it has 12 → `gap-3` (the spacing role for a heading and its block).
- src/features/saved/PlansScreen.tsx — every tab's empty state said «Ingen planer her / Opplevelser du blir med på dukker opp her», which reads wrong under Avlyst and Venteliste → the title now names the tab (Ingen kommende / tidligere / avlyste planer, «Du står ikke på noen venteliste»); the line under it shows on Kommende only; the day-filter text is unchanged.
- src/features/saved/SavedScreen.tsx — the tile's title and meta had no gap (the text-pair role is gap-1) → `gap-1`. A comment said gap-2 for a 16 px gap → corrected.
- src/features/chat/ArchivedChatsScreen.tsx — the «Bare lesing» note showed above an empty state that was not centred (`fill={false}`), and each row's line started «Arkivert ·», repeating the page title → the note shows only over chats, the empty state is centred, and a row shows only `archivedNote` when one exists.
- src/features/stories/StoryComposerScreen.tsx — the empty 9:16 picker tile had a 20 px row-sized icon, and the «Velg et annet bilde» button touched the preview → icon `xl`, `gap-2` under the preview.
- fine: AccountHeader, ReviewsSection, StoryVideo, CoverTopBar, ProfileCounts, ProfileCover, SocialLinksRow, FollowersScreen, ProfileTabPager, ChatFilterPills, CommunityScreen.
- left: AccountHeader's about text is muted 14, while a person's bio is body ink. PlacePage's own title block uses the same muted 14 under the name, so changing one would split them.
- left: the name is `h2` bold in AccountHeader and PersonProfileBody, off the type scale (h1 is 22/600). Changing it would touch both profile kinds and the tests, so it needs one decision for both.
- left: CommunityScreen and EnterpriseScreen list groups and places with generic icons, where cover thumbnails would be more modern. Both screens need it together, and EnterpriseScreen is not in this set.
- left: FollowLists' tab strip (not in this set) uses a border-b-2 under each tab, while Profil's pager uses a sliding line. Both work.
- left: StoryComposer's preview frame and StoryVideo's fallback use `bg-scrim` with no modifier as a black frame; `media.base` would be the right token. Low value.
- test queries changed: none.

## Legg til, marketplace, creators, settings and system pages

- add/StartFrom.tsx: «Start fra en tidligere …» card and both pick sheets were hand-built copies of the card row (label 14 titles, own shells) → `ListRow variant="card"` (IconDisc / 48 pt photo as `leading`, no chevron on picks; the experience row keeps its accessibility label); «Bilde til steg N» label → `Field`.
- add/ReviewSteps.tsx: fine (the experience preview is the real page with «Endre» on each part; summary/success layouts were set by PR-07, critique 2026-12-16 and the layout review 2026-12-24).
- collab/CollabExtras.tsx: Betalingsstatus headings were loose texts with 8 px (`pb-2`/`gap-2`) under them → `Section` on Tidslinje/Transaksjon/Utbetaling/Knyttet til (steps kept in one block so the connector is unbroken); «Knyttet til» hand-built card → `ListRow variant="card"`, «· Se samarbeidet» dropped (the chevron says it; the name already shows at the top).
- creators/BecomeCreatorScreen.tsx: hand-built 31 px disc with an empty ring read as an unticked checklist (G-01 says no state) → `IconDisc` with what each asks for (experience, star, shield); the next-step link had `feedback="none"` → `dim`, as text links.
- creators/CreatorWelcomeScreen.tsx: «Hopp over for nå» was a small grey link → ghost `Button` (as Legg til's done page); the title gets `accessibilityRole="header"`.
- enterprise/EnterpriseScreen.tsx: fine.
- marketplace/ListingScreen.tsx: detail rows drew a hairline under the last row on top of the card border → hairlines between rows only; long values shrink and right-align; footer buttons 8 apart (buttons in a row).
- marketplace/ListingWaitlistScreen.tsx: an ink «#n» square on every row outweighed «Tilby» → quiet muted «#n» text; card on `padding="compact"`.
- marketplace/MarketplaceAnalyticsScreen.tsx: stat tiles `w-[48%]` → `min-w-[40%] flex-1` like Arbeidsflate's Analyse (reflows at Større tekst); chart and Topplistinger in `Section`; Topplistinger's hand shell → `Card padding="none"`; the rating card opens Samarbeidshistorikk but had no chevron → chevron.
- settings/AboutScreens.tsx: «Trykk på en pakke for lisensen.» dropped (filler; rows have chevrons).
- settings/FeedbackScreen.tsx: hand-made label + radio Chip row → `Field` + `ChipGroup` (controls review #112), second tap still clears.
- settings/PreferencesScreen.tsx: label 600 + gap-2 views → `Field` (14/500, matches the other forms).
- settings/PrivacyCheckScreen.tsx: footer buttons gap-3 → gap-2.
- settings/privacyRows.tsx: «Personalisert innhold» used `sparkles-outline`, banned by DESIGN_SYSTEM §3 → `options-outline` (shows on Personvern and Personvernsjekk).
- settings/AgeVerificationScreen.tsx, ExportSheet.tsx, PaymentsScreen.tsx, SupportFormScreen.tsx: fine (1012 audit + controls review already applied).
- system/CrashScreen.tsx, InviteCodeScreen.tsx, JoinLinkScreen.tsx, NotFoundScreen.tsx: fine.
- left: StartFrom/ExportSheet call the parent's `onClose` instead of the Sheet's `close`; both sheets are visible-controlled (always mounted), so the exit still runs, and switching risks the tests that expect the title gone at once.
- left: Waitlist capacity bar is hand-built (ProgressBar is ember with a flow-progress label; capacity is ink/warning).
- left: Listing tags (round pills) vs place review tags (`rounded-sm`) differ; no shared tag primitive to move both to.
- left: Crash/system copy «Prøv igjen om litt.» + «Prøv igjen» button — matches app/state's error page; audited in 1012 (P31).
