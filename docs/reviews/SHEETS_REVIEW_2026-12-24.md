# Sheets & modals review — 2026-12-24

Scope: every `<Sheet>`, `<Overlay>` and gorhom map sheet (42 files) except onboarding art. Method: three code reads against DESIGN_SYSTEM.md §Spacing / §Sheets and the `Text` scale, plus an emulator pass (light theme, 360 px shots) over 17 sheets. Findings from code are marked (code); from screen (emu); both (both).

## Cross-cutting (fix once, fixes most findings)

| #   | Problem                                                                                      | Today                                                                                                                                                                                                                                 | Proposal                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X1  | **Body line has no single role** (both)                                                      | `body muted` (6 sheets), `label regular muted` (ActionSheets ×3, HighlightSheet, KindMenu ×2), `caption muted` (MapLocationSheet, ExperienceSections:315, GroupSwipe:263, Report, Rate), ink `label` (CollabScreens:347, RatingsInfo) | `Sheet` gets a `description` prop rendered `body muted` under the title; all confirm/explain lines move to it                                                        |
| X2  | **Button stacks spaced 8 / 12 / 16** (both)                                                  | `mt-1 gap-2`, `gap-3`, bare children in the body's `gap-4` (SignInPrompt)                                                                                                                                                             | `SheetActions` wrapper: `gap-2`, primary first, destructive last and apart; Avbryt always `secondary` (EditProfile uses `ghost`)                                     |
| X3  | **Option / action rows drawn 4 ways** (both)                                                 | bordered cards (Report, Velg sted, Velg kategori, sessions), hairline rows (Utseende, Søk brukere), IconDisc rows (ItemActions), plain `ListRow` with a doubled gutter (PersonScreen, GroupScreen)                                    | one `SheetRow` (inset-free, `min-h-target py-3`, `body` title, `caption muted` subtitle, trailing radio/check/chevron). Cards only for rich items (sessions, places) |
| X4  | **Section headings in sheets: `title`, `body semibold`, `label`, `caption`, `micro`** (code) | Filtre `body semibold` = same as its rows; Filter folk / Marketplace `label`; Report «Hva er galt?» `caption`; pickers `micro` caps                                                                                                   | `title` for sections in every sheet; Filtre's sections one step up (`h2`) so they sit above their rows; `micro` only for tiny in-component labels                    |
| X5  | **Headers differ** (emu)                                                                     | left title + ✕ (Filtre, Velg tidspunkt), left title no ✕ (most), centred (Kartlag), Filtre has an empty ✕ row + divider above its title at rest                                                                                       | left title everywhere; ✕ only on tall/fullHeight sheets; Filtre's header one row from the start (divider only with a title)                                          |
| X6  | **Long pickers scroll their search away** (code+emu)                                         | Velg kategori, Velg interesse, Velg område: content-height, 84 rows; Velg kategori stacks «Noe annet?» above the search                                                                                                               | one template: `fullHeight`, pinned `SearchBar size="sm"`, scrolling list, pinned «Ferdig (n)», custom entry last                                                     |
| X7  | **Footers sit 16 px high / differ** (code+emu)                                               | `pb-4` inside fullHeight bodies (Pickers:91, :235, ActionSheets:154, EditProfile ×4) on top of the Sheet's own bottom pad; footers mix rect/pill, bordered pairs, grey-only Ferdig                                                    | drop `pb-4`; DS sticky footer (`border-t`, `pt-3`) on all fullHeight sheets; one primary style                                                                       |
| X8  | **Empty-result lines in 5 styles** (code)                                                    | caption centred, caption left, `label medium`, `body muted py-2`                                                                                                                                                                      | `body muted py-6 text-center`                                                                                                                                        |

## Per sheet

**High**

- MapDetailSheet:760 vs :788 — header inset 16, body `px-6` (24): name and ✕ don't line up with content. One inset (code).
- PersonScreen:286–309, GroupScreen:58–80 — `ListRow` adds `px-gutter` inside the sheet's gutter (rows at 32, title at 16) and `gap-4` between rows; Blokker not `danger`. Use ItemActions rows (code, verified).
- Filtre — dead ✕ row above «Filtre» at rest (X5); section headings same weight as rows (X4); Hvor/Når/Hvem three shadowed cards heavier than the rest (emu+code).
- Velg kategori (controls.tsx:718/:755) — two text fields before any choice (X6) (both, verified).
- KindMenu «Lagre som utkast?» — three filled buttons; Forkast in the middle; body `label regular` (both).

**Med**

- Filtre:462 open Hvor/Når/Hvem title `h2 bold` heavier than the sheet's `h1`; :394 «Vis mer» `py-1` (< 44 pt) vs :1331 `py-3`; :1351/:1384 accordion sections 16 above vs 24 elsewhere; :1268 «Sorter etter» floats.
- Map peek / middle snap — photo crowds out title, meta and price; header shows only the category (emu).
- Velg tidspunkt — 50 px boxed week rows push times below the footer; selected day only bold, today's ring reads as selected (emu); day heading `label` under `body semibold` rows (ExperienceSections:548).
- Rapporter — five 50 px bordered radio cards (X3) (both).
- ActionSheets — ItemActions destructive rows flush with the rest (add a divider); Betal «Billett» row `px-1` with a 14 pt price.
- JoinedSheet:92 — experience title 14 pt, smaller than the rows below; «Ferdig» pale grey, reads disabled (both).
- NotificationFilterSheet — «Merk alle lest» full-width button above the filters; headings `body semibold`; footer two bordered buttons vs Filtre's link + pill (both).
- ChatPeek:148 — icon-only pink actions vs PersonPeek's labelled ink buttons; radius md vs lg.
- AllReviews sort:234 — `pt-4` on top of `gap-4` = 32 above Lagre.
- Filter folk / Marketplace Filtre — `label` headings (X4), everything `gap-3`.
- Logg ut / confirm sheets — bottom button ~4 px over the gesture area on screen (check `padBottom` with stacked buttons) (emu).
- Chat message long-press — three floating pill rows at the top of the thread, away from the message; Rapporter wraps alone (emu).

**Low**

- Kartlag centred title; grid edges 14 / 16 px. MapLocationSheet notice boxes `rounded-sm` + two text roles. MapBrowseSheet hand-made empty state.
- Filtre Kategori chips `sm`, others `md`; footer links `px-2` inside the gutter; Type chips wrap 2/2/1.
- Utseende rows `py-4` (others `py-3`), stray divider under the last row; only the picked row bold.
- PersonPeek:139 `h2 bold`; Følg 600 vs Melding 500.
- PhotoViewer:331 spacer 35 px vs ✕ 40 px (counter off centre).
- Språk / Nasjonalitet «Ferdig» without count; EditProfile «Fjern bildet» not `danger`.
- Session rows repeat the price on every row; HostContent:95 28 above / 16 below the line; AttendeesContent «Du» rows shorter.
- Under-18 overlay: empty line while `bday` is null on exit; text inset 32 vs buttons 16.
- Chat list long-press: square Android popup, no icons.

## Behaviour seen on the way (not layout)

- e2: «Meld av venteliste» left the waitlist at once with no confirm, while ActionSheets has a Waitlist confirm sheet. Check which path is wired.
- `CategoryPicker` (Pickers.tsx:146) seems to have no caller.

## Not covered

Del (Android's own share sheet), the wizard's date/time pickers (inline, not sheets), chat info, Filtre sub-steps, dark theme, Større tekst, the phone.
