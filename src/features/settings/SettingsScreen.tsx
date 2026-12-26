import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Avatar,
  type IconName,
  ListRow,
  pageBody,
  Screen,
  SearchBar,
  Text,
  Button,
  Sheet,
  SheetActions,
} from "@/components/ui";
import { RouteHeader } from "@/components/RouteHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import { useViewer } from "@/lib/newAccount";
import { pushSummary, useNotificationPrefs } from "@/lib/notificationPrefs";
import { signOut } from "@/lib/signOut";
import { useNotificationPermission } from "@/lib/useNotificationPermission";
import { useSchemePreference } from "@/theme";
import { useStepBack } from "@/lib/useStepBack";

import { ExportSheet } from "./ExportSheet";
import { PAGE_KEYWORDS, PAGE_ROWS, searchSettings } from "./settingsIndex";
import { NavRow, SettingsSection } from "./settingsUi";
import { SCHEME_LABEL, ThemeSheet } from "./ThemeSheet";

type Row = {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
  /** What the page this row opens holds (search finds it). */
  inside?: readonly string[];
  /** Other words search finds the row by (settingsIndex.ts). */
  keywords?: readonly string[];
  /** Gated for guests: their search skips what the page holds. */
  accountOnly?: boolean;
};

// Innstillinger, grouped as in the design (PDF p19), after PROFIL (Rediger
// profil, Mine planer, Lagret; user 2026-12-18, 0870): KONTO
// (Kontoinformasjon, Koblede kontoer, plus Preferanser: PDF p13 draws that
// page without an entry, so it sits with the account rows) · APP (Varsler,
// Personvern, Språk og region, Tilgjengelighet, plus Utseende: user request
// 2026-11-24, not in the PDF) · DATA (Last ned dataene dine, Hjelp og støtte) ·
// Logg ut.
// Each row opens its PDF sub-screen (p19–p20, p28) as a page (Phase 12 H4c);
// Last ned dataene dine and Logg ut are short confirmations and stay sheets. Every
// toggle is local and persists nothing; nothing is exported, sent or deleted
// (BLOCKED_CONTRACT_GAP — no account, session, preference or support backend).
// Phase 18 (founder, screen benchmark): a search field at the top; the same
// rows are the results, plus what each one's page holds (settingsIndex.ts).
export default function SettingsScreen() {
  const guest = useGuestMode();
  const { memberSince } = useViewer();
  const me = useMyProfile();
  const notificationPrefs = useNotificationPrefs();
  const { permission } = useNotificationPermission();
  const scheme = useSchemePreference();
  const [exportOpen, setExportOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signIn, setSignIn] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Account pages are account-only: guests get the sign-in prompt.
  const gated = (action: string, open: () => void) => () =>
    guest.isGuest ? setSignIn(action) : open();
  const go = (href: string) => () => router.push(href as Href);

  const sections: { title: string; rows: Row[] }[] = [
    // Rediger profil, Mine planer and Lagret live here (user 2026-12-18,
    // 0870: «Put edit, plans, saved inside settings»), so Profil's top keeps
    // one button, the gear that opens this page.
    {
      title: "Profil",
      rows: [
        {
          icon: "create-outline",
          label: "Rediger profil",
          accountOnly: true,
          onPress: gated("redigere profilen", go("/profile/edit")),
        },
        {
          icon: "calendar-outline",
          label: "Mine planer",
          onPress: go("/plans"),
        },
        {
          icon: "bookmark-outline",
          label: "Lagret",
          onPress: go("/saved"),
        },
      ],
    },
    {
      title: "Konto",
      rows: [
        {
          icon: "person-outline",
          label: "Kontoinformasjon",
          inside: PAGE_ROWS.Kontoinformasjon,
          accountOnly: true,
          onPress: gated("se kontoinformasjon", go("/settings/account")),
        },
        {
          icon: "link-outline",
          label: "Koblede kontoer",
          keywords: PAGE_KEYWORDS["Koblede kontoer"],
          accountOnly: true,
          onPress: gated("koble kontoer", go("/settings/linked")),
        },
        {
          icon: "options-outline",
          label: "Preferanser",
          inside: PAGE_ROWS.Preferanser,
          accountOnly: true,
          onPress: gated("endre preferanser", go("/settings/preferences")),
        },
        {
          icon: "card-outline",
          label: "Betaling",
          accountOnly: true,
          onPress: gated("se betaling", go("/payments")),
        },
      ],
    },
    {
      title: "App",
      rows: [
        {
          icon: "notifications-outline",
          label: "Varsler",
          // The phone turned them off: «Av», whatever the switches say
          // (emulator walk 2026-12-26: «På» here, «slått av» on the page).
          value:
            permission === "blocked" ? "Av" : pushSummary(notificationPrefs),
          inside: PAGE_ROWS.Varsler,
          onPress: go("/settings/notifications"),
        },
        {
          icon: "lock-closed-outline",
          label: "Personvern",
          inside: PAGE_ROWS.Personvern,
          onPress: go("/privacy"),
        },
        {
          icon: "globe-outline",
          label: "Språk og region",
          // The language page's own label (whole-app review 2026-12-19,
          // Profil #20: «Norsk» here, «Norsk (bokmål)» there).
          value: "Norsk (bokmål)",
          inside: PAGE_ROWS["Språk og region"],
          onPress: go("/settings/language"),
        },
        {
          icon: "accessibility-outline",
          label: "Tilgjengelighet",
          inside: PAGE_ROWS.Tilgjengelighet,
          onPress: go("/settings/accessibility"),
        },
        // A short choice, so a sheet rather than a page (CLAUDE.md "Pages,
        // not modals"); search finds its three options.
        {
          icon: "contrast-outline",
          label: "Utseende",
          value: SCHEME_LABEL[scheme],
          inside: Object.values(SCHEME_LABEL),
          keywords: PAGE_KEYWORDS.Utseende,
          onPress: () => setThemeOpen(true),
        },
      ],
    },
    {
      title: "Data",
      rows: [
        {
          icon: "download-outline",
          label: "Last ned dataene dine",
          accountOnly: true,
          onPress: gated("eksportere data", () => setExportOpen(true)),
        },
        {
          icon: "help-buoy-outline",
          label: "Hjelp og støtte",
          inside: PAGE_ROWS["Hjelp og støtte"],
          onPress: go("/settings/help"),
        },
      ],
    },
    // Om (Phase 15): version and licences. Vilkår, Personvernerklæring and
    // Retningslinjer join this section when their texts exist.
    {
      title: "Om",
      rows: [
        {
          icon: "information-circle-outline",
          label: "Om ThirdPlace",
          inside: PAGE_ROWS["Om ThirdPlace"],
          onPress: go("/settings/about"),
        },
      ],
    },
  ];

  const searching = query.trim().length > 0;
  // System back clears a typed search before it leaves the page (0454).
  useStepBack(query.length > 0, () => setQuery(""));
  const hits = searchSettings(sections, query, { guest: guest.isGuest });

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Innstillinger" />
      <ScrollView
        contentContainerClassName={pageBody.sections}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <SearchBar
          placeholder="Søk i innstillinger"
          accessibilityLabel="Søk i innstillinger"
          value={query}
          onChangeText={setQuery}
        />

        {searching ? (
          hits.length > 0 ? (
            <SettingsSection>
              {hits.map((h) => (
                <View key={h.key} className="border-b border-line">
                  <ListRow
                    icon={h.row.icon}
                    title={h.title}
                    subtitle={h.where}
                    onPress={h.row.onPress}
                  />
                </View>
              ))}
            </SettingsSection>
          ) : (
            <Text variant="body" tone="muted" className="py-6 text-center">
              Fant ingen innstillinger for «{query.trim()}».
            </Text>
          )
        ) : (
          <>
            {/* Who is signed in, on top (user 2026-12-18, 0865: as iOS
                Settings' Apple Account card and Airbnb's account page);
                it opens Kontoinformasjon, so that row leaves the list. */}
            {guest.isGuest ? null : (
              <ListRow
                variant="card"
                leading={
                  <Avatar
                    name={me.name}
                    source={photoSource(me.avatar)}
                    size="lg"
                    decorative
                  />
                }
                title={me.name}
                subtitle="Kontoinformasjon"
                onPress={go("/settings/account")}
              />
            )}
            {sections.map((s) => (
              <SettingsSection key={s.title} title={s.title}>
                {s.rows
                  .filter(
                    (r) => guest.isGuest || r.label !== "Kontoinformasjon",
                  )
                  .map((r) => (
                    <NavRow
                      key={r.label}
                      icon={r.icon}
                      label={r.label}
                      value={r.value}
                      onPress={r.onPress}
                      locked={guest.isGuest && r.accountOnly}
                    />
                  ))}
              </SettingsSection>
            ))}

            <Button
              label={guest.isGuest ? "Logg inn" : "Logg ut"}
              variant="secondary"
              onPress={() =>
                guest.isGuest ? setSignIn("logge inn") : setLogoutOpen(true)
              }
            />

            {/* A guest is no member yet. */}
            {guest.isGuest ? null : (
              <Text variant="caption" tone="muted" className="px-1 text-center">
                {memberSince}
              </Text>
            )}
          </>
        )}
      </ScrollView>

      <ExportSheet visible={exportOpen} onClose={() => setExportOpen(false)} />
      <ThemeSheet visible={themeOpen} onClose={() => setThemeOpen(false)} />

      <Sheet
        visible={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Logg ut"
        description="Vil du logge ut av ThirdPlace?"
      >
        <SheetActions>
          <Button
            variant="ink"
            label="Logg ut"
            onPress={() => {
              setLogoutOpen(false);
              signOut();
            }}
          />
          <Button
            variant="secondary"
            label="Avbryt"
            onPress={() => setLogoutOpen(false)}
          />
        </SheetActions>
      </Sheet>

      <SignInPrompt
        visible={signIn !== null}
        onClose={() => setSignIn(null)}
        action={signIn ?? ""}
      />
    </Screen>
  );
}
