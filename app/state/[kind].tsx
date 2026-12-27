import { router, useLocalSearchParams } from "expo-router";
import { Linking, ScrollView, View } from "react-native";
import {
  BACK_ICON,
  Button,
  Card,
  Icon,
  IconButton,
  IconDisc,
  type IconName,
  Screen,
  Text,
} from "@/components/ui";
import { SystemState } from "@/components/states/SystemState";
import { experienceById } from "@/fixtures";
import { useComplaintSent } from "@/features/system/complaint";
import NotFoundScreen from "@/features/system/NotFoundScreen";
import { goBackOr, resetTo } from "@/lib/navigation";
import { storeUrl } from "@/lib/storeLink";
import { signOut } from "@/lib/signOut";

// System screens, per the design (PDF p26–p27): offline, error,
// maintenance, suspended account, required update, and the invite landing
// page. In a real build the backend or app shell would route here; in the
// demo they are reachable by deep link (thirdplace://state/<kind>) so the
// designs can be reviewed. No status, version or account check is real
// (BLOCKED_CONTRACT_GAP).
type Kind =
  | "offline"
  | "error"
  | "maintenance"
  | "suspended"
  | "update"
  | "invite";

export default function SystemStateRoute() {
  const { kind } = useLocalSearchParams<{ kind: Kind }>();
  const complaintSent = useComplaintSent();

  // Review PR-05: one system page (SystemState). Suspended (copy waiting on
  // the founder, docs/decisions/COPY_DRAFT_SUPPORT_2026-11-23.md) and the
  // invite page keep their own layout.
  // PDF p26's «Prøv igjen» only went back (HIG review ACCOUNT-05, 0835):
  // there is no load here to retry, and the ← already goes back. The button
  // says where it goes until a real retry exists (BLOCKED_CONTRACT_GAP).
  if (kind === "offline")
    return (
      <SystemState
        art="offline"
        title="Du er offline"
        body="Du ser kartet slik det var sist du hadde nett. Prøv igjen når du er tilkoblet."
        action={{ label: "Til kartet", onPress: () => resetTo("/map") }}
      />
    );
  // The crash screen's line (fix-all 2026-12-25): what happened, with no
  // «Prøv igjen» that repeats a button or promises a time.
  if (kind === "error")
    return (
      <SystemState
        art="error"
        title="Noe gikk galt"
        body="Det oppsto en uventet feil i appen."
        action={{ label: "Til kartet", onPress: () => resetTo("/map") }}
      />
    );
  // No "snart tilbake": the app knows no time (no status page either; PDF
  // p27's "Sjekk status" is left out).
  if (kind === "maintenance")
    return (
      <SystemState
        art="maintenance"
        title="Vi pusser opp"
        body="ThirdPlace er nede for vedlikehold."
      />
    );
  if (kind === "update") {
    // This phone's store (HIG review ACCOUNT-07, 0842); none known yet on
    // an iPhone (BLOCKED: no App Store id), so no button that goes nowhere.
    const store = storeUrl();
    return (
      <SystemState
        art="update"
        title="Oppdatering kreves"
        body="Denne versjonen er for gammel. Oppdater appen for å fortsette."
        back={false}
        action={
          store
            ? {
                label: "Oppdater nå",
                onPress: () => void Linking.openURL(store),
              }
            : undefined
        }
      />
    );
  }
  if (kind === "suspended" || kind === "invite")
    return (
      <Screen>
        {kind === "invite" ? (
          // A way back, as on every page (controls review 2026-12-24,
          // item 110): where the link was opened from, else the map.
          <View className="flex-row px-2">
            <IconButton
              icon={BACK_ICON}
              label="Tilbake"
              onPress={() => goBackOr("/map")}
            />
          </View>
        ) : null}
        <ScrollView contentContainerClassName="flex-grow justify-center gap-6 p-gutter">
          {kind === "suspended" ? (
            <State
              icon="ban-outline"
              title="Kontoen er suspendert"
              body="Kontoen din er stengt midlertidig fordi du har brutt retningslinjene våre."
            >
              {/* No «Vi gjennomgår saken og svarer deg» (whole-app review
                  2026-12-19, honesty): the spec sets no review or reply for
                  a complaint yet. */}
              {/* The complaint is written on the support form, which
                  comes back here; once sent the button is off and says so,
                  so it cannot be sent twice (controls review 2026-12-24,
                  item 29). */}
              <View className="gap-2">
                <Button
                  label={complaintSent ? "Klage sendt" : "Send klage"}
                  variant="ink"
                  disabled={complaintSent}
                  onPress={() =>
                    router.push({
                      pathname: "/settings/support",
                      params: { complaint: "1" },
                    })
                  }
                />
                {/* A way out (HIG review ACCOUNT-04, 0835): help, and signing
                    out to the welcome screen. */}
                <Button
                  label="Få hjelp"
                  variant="secondary"
                  onPress={() => router.push("/settings/help")}
                />
                <Button label="Logg ut" variant="ghost" onPress={signOut} />
              </View>
            </State>
          ) : (
            <Invite />
          )}
        </ScrollView>
      </Screen>
    );
  return <NotFoundScreen />;
}

function State({
  icon,
  title,
  body,
  children,
}: {
  icon: IconName;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <View className="gap-6">
      <View className="items-center gap-4">
        <IconDisc size="xl">
          <Icon name={icon} size="2xl" tone="ink" />
        </IconDisc>
        <View className="items-center gap-2">
          <Text variant="h1" className="text-center" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" tone="muted" className="px-4 text-center">
            {body}
          </Text>
        </View>
      </View>
      {children}
    </View>
  );
}

// Invite landing (PDF p26): what a shared invite link opens.
function Invite() {
  const exp = experienceById("e1");
  return (
    <View className="gap-4">
      <Text variant="h1" className="text-center" accessibilityRole="header">
        {exp?.title ?? "Opplevelse"}
      </Text>
      {/* Body, the page's running text (design audit 2026-12-25). */}
      <Text variant="body" tone="muted" className="text-center">
        {exp?.when}
      </Text>
      <Card className="gap-1">
        <Text variant="body" weight="semibold" className="text-center">
          Du er invitert!
        </Text>
        <Text
          variant="label"
          weight="regular"
          tone="muted"
          className="text-center"
        >
          Vert: {exp?.host}
        </Text>
      </Card>
      <Button
        label="Åpne i ThirdPlace"
        variant="ember"
        onPress={() => {
          // Opens what the invite names, over the map, so back from it goes
          // to the map (review 2026-11-18 IJ25: it dropped the target).
          resetTo("/map");
          router.push(`/experience/${exp?.id ?? "e1"}`);
        }}
      />
    </View>
  );
}
