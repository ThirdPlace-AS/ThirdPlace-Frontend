import { router, useLocalSearchParams, type Href } from "expo-router";
import { ScrollView, View } from "react-native";

import { GuestLock } from "@/components/GuestLock";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { RouteHeader } from "@/components/RouteHeader";
import {
  Badge,
  Card,
  Icon,
  LINK_SLOP,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Section,
  Text,
} from "@/components/ui";
import { businessById } from "@/fixtures";
import { isCreatedBusiness, useCreatedVersion } from "@/fixtures/created";
import { useBusinessVerified } from "@/features/workspace/businessSteps";

// Verifisering, per the design (PDF p7): a three-step timeline —
// Innsendt → Under vurdering → Godkjent — and the submitted documents with
// their own status. It is the owner's own screen, so it lives in Arbeidsflate
// → Lokasjoner (user 2026-11-10: a business has one public profile, the place
// page; the business view that used to lead here from the map is gone). A
// verified business shows every step done; one waiting shows the PDF's
// "under vurdering" state. There is no claim/verification backend and nothing
// can be submitted or approved here (BLOCKED_CONTRACT_GAP). Left out from
// p7: the estimated review time and the push-notice line (a service level and
// a notification rule), and the org.nr (no fixture field).
export type StepState = "done" | "current" | "todo";
export type VerificationStep = {
  label: string;
  meta?: string;
  state: StepState;
};
export type VerificationDoc = { name: string; status: "Godkjent" | "Vurderes" };

// A business set up this session has sent nothing (whole-app review
// 2026-12-19, honesty): no submitted date, no documents, every step still to
// come, and no review time (none is set).
export function verificationSteps(
  verified: boolean,
  sent = true,
): VerificationStep[] {
  if (!sent)
    return [
      { label: "Innsendt", state: "todo" },
      { label: "Under vurdering", state: "todo" },
      { label: "Godkjent", state: "todo" },
    ];
  return [
    { label: "Innsendt", meta: "12. juli 14:32", state: "done" },
    { label: "Under vurdering", state: verified ? "done" : "current" },
    { label: "Godkjent", state: verified ? "done" : "todo" },
  ];
}

export function verificationDocs(
  verified: boolean,
  sent = true,
): VerificationDoc[] {
  if (!sent) return [];
  return [
    { name: "Firmaattest.pdf", status: "Godkjent" },
    { name: "Skjønnvilkår.pdf", status: verified ? "Godkjent" : "Vurderes" },
  ];
}

export default function VerificationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isGuest } = useGuestMode();
  const business = id ? businessById(id) : undefined;
  const verified = useBusinessVerified(business);
  useCreatedVersion();

  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Verifisering" />
      <ScrollView contentContainerClassName={pageBody.sections}>
        {isGuest ? (
          <GuestLock message="Logg inn som bedrift for å se og starte verifisering." />
        ) : !business ? (
          <Text variant="body" tone="muted">
            Fant ikke bedriften.
          </Text>
        ) : (
          <VerificationBody
            name={business.name}
            verified={verified}
            sent={!isCreatedBusiness(business.id)}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

function VerificationBody({
  name,
  verified,
  sent,
}: {
  name: string;
  verified: boolean;
  sent: boolean;
}) {
  const steps = verificationSteps(verified, sent);
  const docs = verificationDocs(verified, sent);
  return (
    <>
      <Text variant="label" weight="medium" tone="muted">
        {name}
      </Text>
      {sent ? null : (
        // Said plainly (controls review 2026-12-24, item 24): it told the
        // person to send documents with no way to do it. No upload is
        // invented (BLOCKED_CONTRACT_GAP: no verification contract).
        <Card accessible className="gap-1">
          <Text variant="label">Ikke sendt inn ennå</Text>
          <Text variant="caption" tone="muted">
            Dokumenter kan ikke sendes inn i appen ennå. Når det går, ser du dem
            og hvor langt vurderingen har kommet her.
          </Text>
        </Card>
      )}

      <View className="gap-0">
        {steps.map((s, i) => (
          <View
            key={s.label}
            className="flex-row gap-3"
            accessible
            accessibilityLabel={`${s.label}: ${
              s.state === "done"
                ? "fullført"
                : s.state === "current"
                  ? "pågår"
                  : "ikke ennå"
            }`}
          >
            <View className="items-center">
              <View
                className={`h-6 w-6 rounded-full ${
                  s.state === "done"
                    ? "bg-success"
                    : s.state === "current"
                      ? "bg-ink"
                      : "bg-line"
                }`}
              />
              {i < steps.length - 1 ? (
                <View
                  className="w-0.5 flex-1 bg-line"
                  style={{ minHeight: 28 }}
                />
              ) : null}
            </View>
            <View className="flex-1 pb-4">
              <Text
                variant="body"
                weight={s.state === "todo" ? "regular" : "semibold"}
                tone={s.state === "todo" ? "muted" : "ink"}
              >
                {s.label}
              </Text>
              {s.meta ? (
                <Text variant="caption" tone="muted">
                  {s.meta}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      <Section title="Dokumenter">
        {docs.length === 0 ? (
          <Text variant="caption" tone="muted">
            Ingen dokumenter er sendt inn ennå.
          </Text>
        ) : null}
        {docs.map((d) => (
          <Card
            key={d.name}
            className="flex-row items-center gap-3"
            padding="compact"
          >
            <Icon name="document-outline" size="md" tone="ink" />
            <Text variant="label" weight="regular" className="flex-1">
              {d.name}
            </Text>
            <Badge
              kind="status"
              label={d.status}
              tone={d.status === "Godkjent" ? "success" : "warning"}
            />
          </Card>
        ))}
      </Section>

      <UIPressable
        accessibilityRole="link"
        onPress={() => router.push("/settings/support" as Href)}
        hitSlop={LINK_SLOP}
        contentClassName="items-center py-2"
      >
        <Text variant="label" className="underline">
          Trenger du hjelp? Kontakt support
        </Text>
      </UIPressable>
    </>
  );
}
