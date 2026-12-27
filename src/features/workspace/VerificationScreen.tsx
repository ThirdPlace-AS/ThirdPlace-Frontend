import { router, useLocalSearchParams, type Href } from "expo-router";
import { Fragment } from "react";
import { View } from "react-native";

import { GuestLock } from "@/components/GuestLock";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import {
  Badge,
  Card,
  Divider,
  EmptyState,
  ListRow,
  Page,
  Section,
  Text,
} from "@/components/ui";
import { businessById } from "@/fixtures";
import { isCreatedBusiness, useCreatedVersion } from "@/fixtures/created";
import { useBusinessVerified } from "@/features/workspace/businessSteps";
import { goBackOr } from "@/lib/navigation";

import { Stepper, type StepState } from "./Stepper";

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
export type { StepState };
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
    { label: "Innsendt", meta: "12. juli 14.32", state: "done" },
    { label: "Under vurdering", state: verified ? "done" : "current" },
    { label: "Godkjent", state: verified ? "done" : "todo" },
  ];
}

/** Where the business stands, said first (business review 2026-12-25,
 *  B-22): the step under way, else the last one done, else that nothing is
 *  sent. No time estimate: none is set. */
export function verificationStatus(verified: boolean, sent = true): string {
  if (!sent) return "Ikke sendt inn ennå";
  return verified ? "Godkjent" : "Under vurdering";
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

  // Opened from Arbeidsflate (a hub), so the title sits in the bar.
  return (
    <Page title="Verifisering" density="sections">
      {isGuest ? (
        <GuestLock message="Logg inn som bedrift for å se og starte verifisering." />
      ) : !business ? (
        <EmptyState
          icon="storefront-outline"
          title="Fant ikke bedriften."
          actionLabel="Til Arbeidsflate"
          onAction={() => goBackOr("/workspace" as Href)}
        />
      ) : (
        <VerificationBody
          name={business.name}
          verified={verified}
          sent={!isCreatedBusiness(business.id)}
        />
      )}
    </Page>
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
      {/* The state leads, the business is the line under it (business
          review 2026-12-25, B-22), as status pages do. */}
      <View className="gap-1">
        <Text variant="h2" accessibilityRole="header">
          {verificationStatus(verified, sent)}
        </Text>
        <Text variant="label" weight="regular" tone="muted">
          {name}
        </Text>
        {sent ? null : (
          // Said plainly (controls review 2026-12-24, item 24): it told the
          // person to send documents with no way to do it. No upload is
          // invented (BLOCKED_CONTRACT_GAP: no verification contract).
          <Text variant="label" weight="regular" tone="muted" className="pt-2">
            Dokumenter kan ikke sendes inn i appen ennå. Når det går, ser du dem
            og hvor langt vurderingen har kommet her.
          </Text>
        )}
      </View>

      <Stepper steps={steps} />

      <Section title="Dokumenter">
        {docs.length === 0 ? (
          <Text variant="label" weight="regular" tone="muted">
            Ingen dokumenter er sendt inn ennå.
          </Text>
        ) : (
          // One grouped list, not a card per file (X-04).
          <Card padding="none" className="overflow-hidden">
            {docs.map((d, i) => (
              <Fragment key={d.name}>
                {i > 0 ? <Divider /> : null}
                <ListRow
                  icon="document-outline"
                  title={d.name}
                  trailing={
                    <Badge
                      kind="status"
                      label={d.status}
                      tone={d.status === "Godkjent" ? "success" : "warning"}
                    />
                  }
                />
              </Fragment>
            ))}
          </Card>
        )}
      </Section>

      {/* A help row, not an underlined link (B-23, X-03). */}
      <Card padding="none" className="overflow-hidden">
        <ListRow
          icon="help-circle-outline"
          title="Kontakt support"
          onPress={() => router.push("/settings/support" as Href)}
        />
      </Card>
    </>
  );
}
