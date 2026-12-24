import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import {
  Badge,
  Button,
  Card,
  CheckboxMark,
  ChipGroup,
  Field,
  FormPage,
  Icon,
  type IconName,
  Input,
  KeyboardAvoider,
  LINK_SLOP,
  pageBody,
  Pressable as UIPressable,
  Screen,
  Sheet,
  StickyFooter,
  Text,
} from "@/components/ui";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import { confirmToast } from "@/copy";
import { RouteHeader } from "@/components/RouteHeader";
import { listingById, listings } from "@/fixtures";
import {
  answerOffer,
  isFullName,
  signContract,
  useCollabDeal,
} from "@/lib/collabDeal";
import { goBackOr } from "@/lib/navigation";
import { useStepBack } from "@/lib/useStepBack";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { GuestPage } from "@/components/GuestPage";
import { presentation } from "@/theme";

// Collaboration flow, per the design (PDF p16–p18): Nytt samarbeid →
// Innkommende tilbud (Godta / Avslå / Mottilbud) → Samarbeid (parter,
// vilkår, tidslinje) → Kontrakt → Signer kontrakt. BLOCKED_CONTRACT_GAP: no
// offer, negotiation, contract, signature, revenue-split or payout model.
// Review 2026-11-18 #9 (H-02/H-03, founder: deal state + typed sign): the
// answer to the offer and the signature live in the session's deal
// (src/lib/collabDeal.ts) and show on the offer, Samarbeid and Kontrakt; no
// fixed "70 % / 30 %" split is stated as agreed (H-05).
const TYPES = ["Co-hosting", "Sponsing", "Brand"];
const HOSTING = ["Likeverdig 50/50", "Primær / sekundær"];
const SPLITS = ["50 / 50", "60 / 40", "70 / 30"];

function NewCollabScreenContent() {
  // From a listing's Venteliste, "Tilby" passes the partner (PDF p18).
  const { listing: listingId, partner } = useLocalSearchParams<{
    listing?: string;
    partner?: string;
  }>();
  const listing = listingById(listingId ?? "") ?? listings[0];
  const [type, setType] = useState("Co-hosting");
  // Defaults agree with each other and with the design example (PDF p16:
  // primær/sekundær co-hosting, 70 / 30).
  const [hosting, setHosting] = useState(HOSTING[1] ?? "");
  const [split, setSplit] = useState("70 / 30");
  const [msg, setMsg] = useState("");
  // Leaving with unsaved input asks first (review 2026-11-18 H-12).
  const leave = useConfirmLeave(
    msg.trim().length > 0 ||
      type !== "Co-hosting" ||
      hosting !== (HOSTING[1] ?? "") ||
      split !== "70 / 30",
  );
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Nytt samarbeid" />
      <KeyboardAvoider>
        <ScrollView
          contentContainerClassName={pageBody.blocks}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="caption" tone="muted">
            Foreslå et samarbeid basert på en listing.
          </Text>
          <Field label="Knyttet listing">
            <Card className="gap-1" padding="compact">
              <Text variant="label">{listing?.title}</Text>
              <Text variant="caption" tone="muted">
                {listing?.owner} · {listing?.type}
              </Text>
            </Card>
          </Field>
          {partner ? (
            <>
              <Field label="Partner">
                <Card padding="compact">
                  <Text variant="label">{partner}</Text>
                </Card>
              </Field>
            </>
          ) : null}
          <Field label="Samarbeidstype">
            <ChipRow options={TYPES} value={type} onChange={setType} />
          </Field>
          <Field label="Hosting-type">
            <ChipRow options={HOSTING} value={hosting} onChange={setHosting} />
          </Field>
          <Field label="Inntektsdeling (du / partner)">
            <ChipRow options={SPLITS} value={split} onChange={setSplit} />
          </Field>

          <Input
            label="Melding"
            placeholder="Fortell kort hva du foreslår …"
            value={msg}
            onChangeText={setMsg}
            multiline
            maxLength={400}
          />
          <Button
            label="Se pågående samarbeid"
            variant="secondary"
            onPress={() => router.push("/collab" as Href)}
          />
        </ScrollView>
        <StickyFooter safeBottom>
          <Button
            label="Send forespørsel"
            variant="ink"
            disabled={msg.trim().length === 0}
            onPress={() => {
              leave.allowLeave();
              router.back();
              showToast(confirmToast.requestSent);
            }}
          />
          {msg.trim().length === 0 ? (
            <Text variant="caption" tone="muted" className="text-center">
              Skriv en melding først.
            </Text>
          ) : null}
        </StickyFooter>
      </KeyboardAvoider>
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </Screen>
  );
}

function CollabDetailScreenContent() {
  const deal = useCollabDeal();
  const timeline: { label: string; meta: string; done: boolean }[] = [
    { label: "Foreslått", meta: "12. juli", done: true },
    { label: "Godtatt", meta: "14. juli", done: true },
    {
      label: "Kontrakt signert",
      meta: deal.signedBy ? "Signert" : "Venter",
      done: deal.signedBy !== null,
    },
    { label: "Opplevelse gjennomført", meta: "Planlagt 1. aug", done: false },
  ];
  return (
    <Screen edges={["top"]}>
      <RouteHeader title="Jazz-samarbeid" />
      <ScrollView contentContainerClassName={pageBody.blocks}>
        <Field label="Parter">
          <View className="flex-row gap-3">
            <Party name="Maria Movik" role="Skaper · Primærvert" />
            <Party
              name="Oslo Kaffebar"
              role="Venue · Co-vert"
              icon="tp-business"
            />
          </View>
        </Field>
        <Card className="overflow-hidden" padding="none">
          {[
            ["Type", "Co-hosting (primær/sekundær)"],
            ["Opplevelse", "Jazzkveld"],
            ["Startdato", "1. august"],
            ["Betaling", "Gratis mot eksponering"],
            ...(deal.answer
              ? [["Innkommende tilbud", offerAnswerLabel(deal)]]
              : []),
          ].map(([k, v]) => (
            <View
              key={k}
              className="flex-row justify-between border-b border-line px-4 py-3"
            >
              <Text variant="caption" tone="muted">
                {k}
              </Text>
              <Text variant="label" weight="medium">
                {v}
              </Text>
            </View>
          ))}
        </Card>
        <Label>Tidslinje</Label>
        {timeline.map((t) => (
          <View key={t.label} className="flex-row items-center gap-3">
            <View
              className={`h-4 w-4 rounded-full ${t.done ? "bg-success" : "bg-line"}`}
            />
            <Text
              variant="label"
              weight={t.done ? "semibold" : "regular"}
              tone={t.done ? "ink" : "muted"}
              className="flex-1"
            >
              {t.label}
            </Text>
            <Text variant="caption" tone="muted">
              {t.meta}
            </Text>
          </View>
        ))}
        {/* Primary action full width; "Innkommende tilbud" gets its own row
            (it wrapped to two left-aligned lines in a half-width cell). */}
        <View className="gap-3 pt-2">
          <Button
            label="Kontrakt"
            variant="ink"
            onPress={() => router.push("/collab/contract" as Href)}
          />
          <Button
            label="Innkommende tilbud"
            variant="secondary"
            onPress={() => router.push("/collab/offer" as Href)}
          />
        </View>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              label="Betalingsstatus"
              variant="secondary"
              onPress={() => router.push("/collab/payment-status" as Href)}
            />
          </View>
          <View className="flex-1">
            <Button
              label="Historikk"
              variant="secondary"
              onPress={() => router.push("/collab/history" as Href)}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

// Innkommende tilbud + Mottilbud (p17), a page since Phase 12 H4c.
function CollabOfferScreenContent() {
  const deal = useCollabDeal();
  const [counter, setCounter] = useState(false);
  // Avslå asks first (controls review 2026-12-24, item 74): it answered at
  // once, with no way back.
  const [askDecline, setAskDecline] = useState(false);
  // System back leaves the counter-offer form for the offer (0454).
  useStepBack(counter, () => setCounter(false));
  const [split, setSplit] = useState("50 / 50");
  // An answered offer shows its answer instead of the buttons (#9).
  const answered = deal.answer !== null && !counter;
  return (
    <FormPage
      title={counter ? "Mottilbud" : "Innkommende tilbud"}
      onBack={counter ? () => setCounter(false) : undefined}
      footer={
        answered ? null : counter ? (
          <Button
            label="Send mottilbud"
            variant="ink"
            onPress={() => {
              answerOffer("Mottilbud sendt", split);
              goBackOr("/collab" as Href);
              showToast(confirmToast.counterSent);
            }}
          />
        ) : (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label="Avslå"
                variant="secondary"
                onPress={() => setAskDecline(true)}
              />
            </View>
            <View className="flex-1">
              <Button
                label="Godta tilbud"
                variant="ink"
                onPress={() => {
                  answerOffer("Godtatt");
                  goBackOr("/collab" as Href);
                  showToast(confirmToast.offerAccepted);
                }}
              />
            </View>
          </View>
        )
      }
    >
      <Card className="gap-1" padding="compact">
        <Text variant="label">Maria Movik</Text>
        <Text variant="caption" tone="muted">
          Co-hosting · Primær/sekundær
        </Text>
      </Card>
      {answered ? (
        <View className="flex-row items-center gap-2">
          <Text variant="label" weight="medium">
            Ditt svar:
          </Text>
          <Badge kind="status" label={offerAnswerLabel(deal)} />
        </View>
      ) : counter ? (
        <>
          {/* What the offer says, so the counter-offer is made against it
              (item 74: the terms were hidden here). */}
          <OfferTerms />
          <Field label="Din inntektsdeling">
            <ChipRow options={SPLITS} value={split} onChange={setSplit} />
          </Field>
        </>
      ) : (
        <UIPressable
          accessibilityRole="button"
          onPress={() => setCounter(true)}
          hitSlop={LINK_SLOP}
        >
          <Text variant="label" className="text-center underline">
            Send mottilbud
          </Text>
        </UIPressable>
      )}
      <Sheet
        visible={askDecline}
        onClose={() => setAskDecline(false)}
        title="Avslå tilbudet?"
      >
        <Text variant="label" weight="regular">
          Maria Movik får svaret ditt. Du kan ikke angre det etterpå.
        </Text>
        <View className="mt-1 gap-2">
          <Button
            label="Avslå tilbudet"
            variant="danger"
            onPress={() => {
              setAskDecline(false);
              answerOffer("Avslått");
              // After the sheet's exit: the page leaves and the toast
              // shows over it (Toast renders under Modals).
              setTimeout(
                () => goBackOr("/collab" as Href),
                presentation.afterExit,
              );
              showToastAfterSheet(confirmToast.offerDeclined);
            }}
          />
          <Button
            label="Behold tilbudet"
            variant="secondary"
            onPress={() => setAskDecline(false)}
          />
        </View>
      </Sheet>
    </FormPage>
  );
}

// The offer's terms as the collab page lists them.
function OfferTerms() {
  return (
    <Card className="overflow-hidden" padding="none">
      {[
        ["Type", "Co-hosting (primær/sekundær)"],
        ["Opplevelse", "Jazzkveld"],
        ["Startdato", "1. august"],
        ["Betaling", "Gratis mot eksponering"],
      ].map(([k, v]) => (
        <View
          key={k}
          className="flex-row justify-between border-b border-line px-4 py-3"
        >
          <Text variant="caption" tone="muted">
            {k}
          </Text>
          <Text variant="label" weight="medium">
            {v}
          </Text>
        </View>
      ))}
    </Card>
  );
}

// Kontrakt + Signer kontrakt (p17–p18), a page since Phase 12 H4c.
function CollabContractScreenContent() {
  const deal = useCollabDeal();
  const [name, setName] = useState("");
  const [read, setRead] = useState(false);
  // Signer stays pressable and says what is missing (controls review
  // 2026-12-24, item 74: it was greyed out with no reason).
  const [tried, setTried] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const nameOk = isFullName(name);
  const canSign = nameOk && read;
  const nameError =
    (tried || nameTouched) && !nameOk
      ? "Skriv fornavn og etternavn"
      : undefined;
  return (
    <FormPage
      title="Kontrakt"
      footer={
        deal.signedBy ? null : (
          <>
            <Button
              label="Signer"
              variant="ink"
              softDisabled={!canSign}
              accessibilityHint={
                canSign
                  ? undefined
                  : "Skriv fullt navn og bekreft at du har lest avtalen"
              }
              onPress={() => {
                if (!canSign) return setTried(true);
                signContract(name.trim());
                showToast(confirmToast.contractSigned);
              }}
            />
            {tried && !read ? (
              <Text variant="caption" tone="danger" className="text-center">
                Bekreft at du har lest avtalen.
              </Text>
            ) : null}
          </>
        )
      }
    >
      <Card className="gap-2">
        <Text variant="title" accessibilityRole="header">
          Samarbeidsavtale
        </Text>
        <Text variant="label" weight="regular">
          Mellom Maria Movik og Oslo Kaffebar
        </Text>
        {[
          "1. Samarbeidstype: Co-hosting (primær/sekundær)",
          "2. Opplevelse: Jazzkveld, 1. august",
          "3. Ansvar: lokale + utstyr / innhold og promotering",
          "4. Varighet: engangshendelse",
        ].map((c) => (
          <Text key={c} variant="caption">
            {c}
          </Text>
        ))}
      </Card>
      {deal.signedBy ? (
        <Card className="flex-row items-center gap-3">
          <Icon name="checkmark-circle" size="lg" tone="success" />
          <Text variant="label" weight="medium" className="flex-1">
            Signert av {deal.signedBy}
          </Text>
        </Card>
      ) : (
        <>
          <Input
            label="Fullt navn"
            placeholder="Fornavn Etternavn"
            value={name}
            onChangeText={setName}
            onBlur={() => setNameTouched(name.trim().length > 0)}
            error={nameError}
            autoCapitalize="words"
            autoComplete="name"
            autoCorrect={false}
            returnKeyType="done"
          />
          <UIPressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: read }}
            accessibilityLabel="Jeg har lest avtalen"
            onPress={() => setRead((v) => !v)}
            contentClassName="min-h-14 flex-row items-center gap-3 py-2"
            press="card"
          >
            <CheckboxMark checked={read} />
            <Text variant="body" className="flex-1">
              Jeg har lest avtalen
            </Text>
          </UIPressable>
        </>
      )}
    </FormPage>
  );
}

function offerAnswerLabel(deal: {
  answer: string | null;
  counterSplit: string | null;
}): string {
  return deal.answer === "Mottilbud sendt" && deal.counterSplit
    ? `Mottilbud sendt · ${deal.counterSplit}`
    : (deal.answer ?? "");
}

function Party({
  name,
  role,
  icon = "person-circle-outline",
}: {
  name: string;
  role: string;
  icon?: IconName;
}) {
  return (
    <Card className="flex-1 gap-1" padding="compact">
      <Icon name={icon} size="lg" tone="ink" />
      <Text variant="label">{name}</Text>
      <Text variant="caption" tone="muted">
        {role}
      </Text>
    </Card>
  );
}

function Label({ children }: { children: string }) {
  return <Text variant="label">{children}</Text>;
}

function ChipRow({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return <ChipGroup options={options} value={value} onChange={onChange} />;
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function NewCollabScreen() {
  return (
    <GuestPage
      title="Nytt samarbeid"
      illustration="guestShop"
      message="Logg inn for å starte et samarbeid."
      action="starte et samarbeid"
    >
      <NewCollabScreenContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function CollabDetailScreen() {
  return (
    <GuestPage
      title="Samarbeid"
      illustration="guestShop"
      message="Logg inn for å se samarbeidet."
      action="se samarbeidet"
    >
      <CollabDetailScreenContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function CollabOfferScreen() {
  return (
    <GuestPage
      title="Tilbud"
      illustration="guestShop"
      message="Logg inn for å se tilbudet."
      action="se tilbudet"
    >
      <CollabOfferScreenContent />
    </GuestPage>
  );
}

// Account-only (review 2026-11-18, IJ2): a guest sees the lock.
export function CollabContractScreen() {
  return (
    <GuestPage
      title="Kontrakt"
      illustration="guestShop"
      message="Logg inn for å se kontrakten."
      action="se kontrakten"
    >
      <CollabContractScreenContent />
    </GuestPage>
  );
}
