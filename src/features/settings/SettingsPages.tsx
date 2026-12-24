// Settings sub-pages (PDF p19–p21, p27–p28), pages since Phase 12 H4c
// (founder 2026-11-06: settings you read or fill in are pages, not sheets):
// /settings/account, /linked, /notifications, /language, /accessibility,
// /help, /blocked and /delete. Every toggle is local and persists nothing;
// nothing is exported, sent or deleted (BLOCKED_CONTRACT_GAP — no account,
// session, preference, consent or support backend). Confirmations go back,
// then toast in product voice.
import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Linking,
  View,
  type TextInputInstance,
} from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast, showToastAfterSheet } from "@/components/Toast";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  FormPage,
  Icon,
  type IconName,
  Input,
  LINK_SLOP,
  LINK_TARGET,
  Page,
  Pressable as UIPressable,
  Section,
  Sheet,
  Text,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import { useBusinessAccount } from "@/lib/ownedBusinesses";
import {
  switchToBusiness,
  switchToPersonal,
  useActiveBusinessId,
} from "@/lib/activeAccount";
import {
  phoneError,
  setAccountContact,
  signInEmail,
  useAccountContact,
} from "@/lib/accountContact";
import { emailError } from "@/lib/emailShape";
import { useMyProfile } from "@/lib/myProfile";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { setA11yPrefs, useA11yPrefs } from "@/lib/a11yPrefs";
import { setBlocked, useBlocked } from "@/lib/blocked";
import { goBackOr } from "@/lib/navigation";
import { useTwoFactor } from "@/lib/twoFactor";
import { askNotificationPermission } from "@/lib/reminders";
import { useNotificationPermission } from "@/lib/useNotificationPermission";
import {
  setNotificationPref,
  useNotificationPrefs,
} from "@/lib/notificationPrefs";
import { signOut } from "@/lib/signOut";

import { setForgotEmail } from "./forgotEmail";
import {
  NavRow,
  SettingsCard,
  SettingsSection,
  ToggleList,
  ToggleRow,
} from "./settingsUi";

function Session({
  icon,
  name,
  meta,
  onSignOut,
}: {
  icon: IconName;
  name: string;
  meta: string;
  /** Other devices (PDF p19): "Logg ut". This device has none. */
  onSignOut?: () => void;
}) {
  return (
    <Card className="flex-row items-center gap-3" padding="compact">
      <Icon name={icon} size="md" tone="ink" />
      <View className="flex-1">
        <Text variant="label">{name}</Text>
        <Text variant="caption" tone="muted">
          {meta}
        </Text>
      </View>
      {onSignOut ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={`Logg ut ${name}`}
          onPress={onSignOut}
          hitSlop={LINK_SLOP}
        >
          <Text variant="label">Logg ut</Text>
        </UIPressable>
      ) : null}
    </Card>
  );
}

// Passord on Kontoinformasjon (PDF p19): "•••••••• · Endre", drawn like the
// fields above it.
function PasswordRow() {
  return (
    <View className="gap-2">
      <Text variant="label">Passord</Text>
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel="Passord. Endre"
        onPress={() => router.push("/settings/password" as Href)}
        press="card"
        contentClassName="min-h-target flex-row items-center gap-2 rounded-md border border-line bg-surface px-3"
      >
        <Text variant="body" className="flex-1" numberOfLines={1}>
          {"•".repeat(8)}
        </Text>
        <Text variant="label">Endre</Text>
      </UIPressable>
    </View>
  );
}

type DeviceSession = {
  id: string;
  icon: IconName;
  name: string;
  meta: string;
  current?: boolean;
};

// MOCK sessions (no session API: BLOCKED_CONTRACT_GAP); signing a device out
// only removes its row here.
const SESSIONS: DeviceSession[] = [
  {
    id: "this",
    icon: "phone-portrait-outline",
    name: "Denne enheten",
    meta: "Oslo · nå",
    current: true,
  },
  {
    id: "chrome",
    icon: "laptop-outline",
    name: "Chrome · Windows",
    meta: "Sist aktiv for 2 dager siden",
  },
];

function LinkRow({
  icon,
  label,
  href,
  value,
}: {
  icon: IconName;
  label: string;
  href: Href;
  /** The setting's state before the chevron («På», «Av»). */
  value?: string;
}) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : undefined}
      onPress={() => router.push(href)}
      contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
      press="card"
    >
      <Icon name={icon} size="md" tone="ink" />
      <Text variant="label" className="flex-1">
        {label}
      </Text>
      {value ? (
        <Text variant="label" weight="regular" tone="muted">
          {value}
        </Text>
      ) : null}
      <Icon name="chevron-forward" size="sm" tone="muted" />
    </UIPressable>
  );
}

// Kontoinformasjon (PDF p19): E-post, Telefon, Passord, Aktive økter.
// HIG review Low (0856): «Lagre endringer» turns on once E-post or Telefon
// has changed (ACCOUNT-03), and Slett konto has a link at the foot of the
// page, where account actions are looked for (ACCOUNT-02; Personvern keeps
// its row too). Whole-app review 2026-12-19 (Profil #7): the two fields are
// a draft over src/lib/accountContact.ts, which Lagre writes; the address
// and number are checked first, and leaving with changes asks.
export function AccountScreen() {
  // The saved address (else the one typed at sign-up, O6) and number.
  const saved = useAccountContact();
  const [email, setEmail] = useState(saved.email);
  const [phone, setPhone] = useState(saved.phone);
  const [tried, setTried] = useState(false);
  const changed = email.trim() !== saved.email || phone.trim() !== saved.phone;
  const leave = useConfirmLeave(changed);
  const [sessions, setSessions] = useState(SESSIONS);
  const [signOutOthers, setSignOutOthers] = useState(false);
  // One device's Logg ut asks first, as «Logg ut alle andre enheter» does
  // (controls review 2026-12-24, item 104).
  // The device stays named while the sheet slides away.
  const [oneDevice, setOneDevice] = useState<DeviceSession | null>(null);
  const [askOne, setAskOne] = useState(false);
  const others = sessions.filter((s) => !s.current);
  const twoFactor = useTwoFactor();
  return (
    <FormPage
      title="Kontoinformasjon"
      footer={
        <Button
          label="Lagre endringer"
          variant="ink"
          // Off until something changed (nothing to explain then); once on,
          // a bad address or number shows its line under the field.
          disabled={!changed}
          onPress={() => {
            if (emailError(email, true) || phoneError(phone)) {
              setTried(true);
              return;
            }
            leave.allowLeave();
            setAccountContact({ email, phone });
            goBackOr("/settings" as Href);
            showToast(confirmToast.accountSaved);
          }}
        />
      }
    >
      <Input
        label="E-post"
        type="email"
        value={email}
        onChangeText={setEmail}
        error={tried ? emailError(email, true) || undefined : undefined}
      />
      <Input
        label="Telefon"
        type="phone"
        value={phone}
        onChangeText={setPhone}
        error={tried ? phoneError(phone) || undefined : undefined}
      />
      <PasswordRow />
      <LinkRow
        icon="shield-checkmark-outline"
        label="Totrinnsbekreftelse"
        href="/two-factor"
        value={twoFactor ? "På" : "Av"}
      />
      <LinkRow
        icon="id-card-outline"
        label="Aldersverifisering"
        href="/age-verification"
      />
      <Section title="Aktive økter" className="pt-2">
        {sessions.map((s) => (
          <Session
            key={s.id}
            icon={s.icon}
            name={s.name}
            meta={s.meta}
            onSignOut={
              s.current
                ? undefined
                : () => {
                    setOneDevice(s);
                    setAskOne(true);
                  }
            }
          />
        ))}
        {others.length > 0 ? (
          // Asks first (whole-app review 2026-12-19, Profil #21); a 44 pt
          // target like every text link (item 22).
          <UIPressable
            accessibilityRole="button"
            onPress={() => setSignOutOthers(true)}
            hitSlop={LINK_SLOP}
            style={LINK_TARGET}
            feedback="dim"
            className="self-start"
          >
            <Text variant="label" tone="danger">
              Logg ut alle andre enheter
            </Text>
          </UIPressable>
        ) : null}
      </Section>
      <UIPressable
        accessibilityRole="button"
        onPress={() => router.push("/settings/delete" as Href)}
        hitSlop={LINK_SLOP}
        style={LINK_TARGET}
        feedback="dim"
        className="self-start pt-2"
      >
        <Text variant="label" tone="danger">
          Slett konto
        </Text>
      </UIPressable>
      <Sheet
        visible={signOutOthers}
        onClose={() => setSignOutOthers(false)}
        title="Logg ut alle andre enheter?"
      >
        <Text variant="label" weight="regular">
          {`${others.map((s) => s.name).join(", ")} blir logget ut. Denne enheten er fortsatt logget inn.`}
        </Text>
        <View className="mt-1 gap-2">
          <Button
            label="Logg ut andre enheter"
            variant="danger"
            onPress={() => {
              setSignOutOthers(false);
              setSessions((list) => list.filter((x) => x.current));
              showToastAfterSheet(confirmToast.otherSessionsSignedOut);
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setSignOutOthers(false)}
          />
        </View>
      </Sheet>
      <Sheet
        visible={askOne}
        onClose={() => setAskOne(false)}
        title={`Logg ut ${oneDevice?.name ?? "enheten"}?`}
      >
        <Text variant="label" weight="regular">
          {`${oneDevice?.name ?? "Enheten"} blir logget ut. Denne enheten er fortsatt logget inn.`}
        </Text>
        <View className="mt-1 gap-2">
          <Button
            label="Logg ut"
            variant="danger"
            onPress={() => {
              const id = oneDevice?.id;
              setAskOne(false);
              setSessions((list) => list.filter((x) => x.id !== id));
              showToastAfterSheet(confirmToast.sessionSignedOut);
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setAskOne(false)}
          />
        </View>
      </Sheet>
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}

// Endre passord, from Passord on Kontoinformasjon. The fields and the
// 8-character minimum follow "Lag nytt passord" (PDF p1), plus the current
// password. Controls review 2026-12-24, item 101: built like Lag nytt passord
// (reset-password): errors under their fields, return goes field to field
// and saves from the last, the mismatch shows once the second field is left
// (not from its first letter), the button always takes the tap and names
// what is missing, and «Glemt passord?» is here for whoever no longer knows
// the current one. MOCK: checked here and discarded; nothing is stored
// (BLOCKED_CONTRACT_GAP).
const PW_MIN = 8;
const PW_CURRENT = "Skriv inn passordet du har nå.";
const PW_SHORT = "Passordet må ha minst 8 tegn.";
const PW_DIFF = "Passordene er ikke like.";

export function ChangePasswordScreen() {
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const [pwLeft, setPwLeft] = useState(false);
  const [againLeft, setAgainLeft] = useState(false);
  const pwRef = useRef<TextInputInstance>(null);
  const againRef = useRef<TextInputInstance>(null);
  const currentErr = tried && !current ? PW_CURRENT : undefined;
  const shortErr =
    pw.length < PW_MIN && (tried || (pwLeft && pw.length > 0))
      ? PW_SHORT
      : undefined;
  const diffErr =
    again !== pw && (tried || (againLeft && again.length > 0))
      ? PW_DIFF
      : undefined;

  const save = () => {
    setTried(true);
    const e = !current
      ? PW_CURRENT
      : pw.length < PW_MIN
        ? PW_SHORT
        : again !== pw
          ? PW_DIFF
          : "";
    if (e) {
      AccessibilityInfo.announceForAccessibility(e);
      return;
    }
    goBackOr("/settings/account" as Href);
    showToast(confirmToast.passwordChanged);
  };

  return (
    <FormPage
      title="Endre passord"
      footer={
        <Button label="Lagre nytt passord" variant="ink" onPress={save} />
      }
    >
      <View className="gap-2">
        <Input
          label="Nåværende passord"
          type="password"
          secureTextEntry
          value={current}
          onChangeText={setCurrent}
          error={currentErr}
          returnKeyType="next"
          onSubmitEditing={() => pwRef.current?.focus()}
        />
        <UIPressable
          accessibilityRole="link"
          onPress={() => {
            setForgotEmail(signInEmail());
            router.push("/forgot-password" as Href);
          }}
          hitSlop={LINK_SLOP}
          style={LINK_TARGET}
          feedback="dim"
          className="self-start"
        >
          <Text variant="label" tone="ember">
            Glemt passord?
          </Text>
        </UIPressable>
      </View>
      <Input
        label="Nytt passord"
        type="newPassword"
        secureTextEntry
        value={pw}
        onChangeText={setPw}
        onBlur={() => setPwLeft(true)}
        error={shortErr}
        helper="Minst 8 tegn"
        helperTone={pw.length >= PW_MIN ? "success" : "muted"}
        inputRef={pwRef}
        returnKeyType="next"
        onSubmitEditing={() => againRef.current?.focus()}
      />
      <Input
        label="Bekreft passord"
        placeholder="Gjenta passordet"
        type="newPassword"
        secureTextEntry
        value={again}
        onChangeText={setAgain}
        onBlur={() => setAgainLeft(true)}
        error={diffErr}
        inputRef={againRef}
        returnKeyType="done"
        onSubmitEditing={save}
      />
    </FormPage>
  );
}

// Koblede kontoer (PDF p20).
export function LinkedAccountsScreen() {
  const me = useMyProfile();
  // "aktiv nå" follows the account switch (G-Q8), not always Utforsker.
  const activeBiz = useActiveBusinessId();
  // The business this person runs, if any (0638: a new account runs only
  // what it set up; one without a business has no row for it).
  const acct = useBusinessAccount();
  const biz = acct?.business;
  const bizActive = !!biz && activeBiz === biz.id;
  // The active account is selected with a ✓, as in Bytt konto, not a
  // disabled row (controls review 2026-12-24, item 102).
  return (
    <Page title="Koblede kontoer">
      <UIPressable
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={`${me.name}, Utforsker`}
        accessibilityState={{ selected: !bizActive }}
        onPress={switchToPersonal}
        contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
        press="card"
      >
        <Icon name="person-circle-outline" size="md" tone="ink" />
        <View className="flex-1">
          <Text variant="label">{me.name}</Text>
          <Text variant="caption" tone="muted">
            {bizActive ? "Utforsker" : "Utforsker · aktiv nå"}
          </Text>
        </View>
        {bizActive ? (
          <Text variant="caption" weight="semibold">
            Bytt til
          </Text>
        ) : (
          <Icon name="checkmark" size="md" tone="ink" />
        )}
      </UIPressable>
      {acct && biz ? (
        <UIPressable
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`${acct.title}, ${acct.kind}`}
          accessibilityHint={bizActive ? "Åpner Arbeidsflate" : undefined}
          accessibilityState={{ selected: bizActive }}
          onPress={() => {
            switchToBusiness(biz.id);
            router.push("/workspace" as Href);
          }}
          contentClassName="flex-row items-center gap-3 rounded-md border border-line bg-surface p-3"
          press="card"
        >
          <Icon name="tp-business" size="md" tone="ink" />
          <View className="flex-1">
            <Text variant="label">{acct.title}</Text>
            <Text variant="caption" tone="muted">
              {bizActive ? `${acct.kind} · aktiv nå` : acct.kind}
            </Text>
          </View>
          {bizActive ? (
            <Icon name="checkmark" size="md" tone="ink" />
          ) : (
            <Text variant="caption" weight="semibold">
              Bytt til
            </Text>
          )}
        </UIPressable>
      ) : null}
      {/* The on-screen way to switch (HIG review NAV-08, 0849): the rows
          above. Profil keeps its long hold as the quick way (user
          2026-11-26, 0537: no chip on Profil). */}
      <Text variant="caption" tone="muted">
        Har du en bedrift eller er Skaper, kan du koble kontoene her. Du bytter
        med «Bytt til», eller ved å holde inne Profil-fanen.
      </Text>
    </Page>
  );
}

// What the phone allows, above the switches (HIG review ACCOUNT-08, 0848):
// the switches choose what ThirdPlace may send, the phone decides whether
// anything shows. Not asked yet: one button asks, here in context. Turned
// off for good: only the phone's settings can turn it back on. Read again
// whenever the app comes back to the front.
function PhonePermissionCard() {
  const { permission, refresh } = useNotificationPermission();
  if (permission !== "ask" && permission !== "blocked") return null;
  const blocked = permission === "blocked";
  return (
    <Card className="gap-3">
      <View accessible className="gap-1">
        <Text variant="label">
          {blocked
            ? "Varsler er slått av for ThirdPlace"
            : "Varsler er ikke slått på ennå"}
        </Text>
        <Text variant="caption" tone="muted">
          {blocked
            ? "Slå dem på i telefonens innstillinger."
            : "Telefonen spør deg først. Valgene under gjelder når varsler er på."}
        </Text>
      </View>
      <Button
        label={blocked ? "Åpne innstillinger" : "Slå på varsler"}
        variant={blocked ? "secondary" : "ink"}
        onPress={() => {
          if (blocked) void Linking.openSettings();
          else void askNotificationPermission().then(refresh);
        }}
      />
    </Card>
  );
}

// Varsler (PDF p19): PUSH categories + STILLE TIMER. The switches keep
// their values in src/lib/notificationPrefs.ts (IJ4).
export function NotificationSettingsScreen() {
  const prefs = useNotificationPrefs();
  return (
    <Page title="Varsler" density="sections">
      <PhonePermissionCard />
      <Section title="Push" rows>
        <ToggleList
          values={prefs}
          onChange={setNotificationPref}
          items={[
            // No timing hints ("24t og 1t før", "Push holdes til
            // morgenen"): the spec sets no reminder times (review
            // 2026-11-18 IJ5).
            { label: "Opplevelser", icon: "tp-experience" },
            {
              label: "Venteliste",
              hint: "Når plass åpner seg",
              icon: "time-outline",
            },
            {
              label: "Venner",
              hint: "Betydelige handlinger fra venner",
              icon: "people-outline",
            },
            {
              label: "Chat",
              hint: "Nye meldinger",
              icon: "chatbubble-outline",
            },
            {
              label: "Anbefalinger",
              hint: "Nye matcher i nærheten",
              icon: "star-outline",
            },
          ]}
        />
      </Section>
      <Section title="Stille timer" rows>
        <ToggleList
          values={prefs}
          onChange={setNotificationPref}
          items={[{ label: "Ikke forstyrr 23–08", icon: "moon-outline" }]}
        />
      </Section>
    </Page>
  );
}

// Språk og region (PDF p19). The app is in Norwegian only: p19's other
// languages, Valuta and Tidssone changed nothing and are hidden until they
// exist (review 2026-11-18 IJ6; which languages: IJ-Q8). With one language
// the row is read-only, not a radio with nothing to choose (controls review
// 2026-12-24, item 109).
export function LanguageScreen() {
  return (
    <Page title="Språk og region" density="sections">
      <SettingsCard>
        <NavRow icon="language-outline" label="Norsk (bokmål)" />
      </SettingsCard>
    </Page>
  );
}

// Tilgjengelighet (PDF p19). Since Phase 15 each switch changes the app
// (src/lib/a11yPrefs.ts): Større tekst enlarges every Text, Reduser bevegelse
// turns animations off, Vis kun rullestolvennlige starts the map and Sveip
// with the step-free filter. p19's "Høy kontrast" and "Skjermleser-
// optimalisert" are hidden until their behaviour is defined (founder
// 2026-11-07); the phone's own screen reader works throughout.
// The phone's own reduce-motion setting (controls review 2026-12-24, item 108):
// when it is on, animations are already toned down whatever the switch says,
// and the row's hint says so.
function usePhoneReducesMotion(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => live && setOn(v),
    );
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setOn,
    );
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return on;
}

export function AccessibilitySettingsScreen() {
  const prefs = useA11yPrefs();
  const phoneReduces = usePhoneReducesMotion();
  return (
    <Page title="Tilgjengelighet" density="sections">
      <SettingsCard>
        {/* HIG review DS-09 (0857): the switch is one step; the phone's
            own text size applies on top, with no cap. */}
        <ToggleRow
          icon="text-outline"
          label="Større tekst"
          hint="Ett hakk større, i tillegg til telefonens tekststørrelse"
          value={prefs.largerText}
          onValueChange={(v) => setA11yPrefs({ largerText: v })}
        />
        <ToggleRow
          icon="pause-circle-outline"
          label="Reduser bevegelse"
          hint={
            phoneReduces
              ? "Telefonen demper allerede animasjoner"
              : "Demper animasjoner"
          }
          value={prefs.reduceMotion}
          onValueChange={(v) => setA11yPrefs({ reduceMotion: v })}
        />
        {/* HIG review DS-13 (0857): the app's few vibrations can be
            turned off here (iPhone has no system switch for them). */}
        <ToggleRow
          icon="phone-portrait-outline"
          label="Vibrasjon"
          hint="Små vibrasjoner når du lagrer, sender eller blir med"
          value={prefs.vibration}
          onValueChange={(v) => setA11yPrefs({ vibration: v })}
        />
      </SettingsCard>
      {/* Innstillinger's heading look (0865). */}
      <SettingsSection title="Kart">
        <ToggleRow
          icon="accessibility-outline"
          label="Vis kun rullestolvennlige"
          hint="Filtrerer steder automatisk"
          value={prefs.wheelchairOnly}
          onValueChange={(v) => setA11yPrefs({ wheelchairOnly: v })}
        />
      </SettingsSection>
    </Page>
  );
}

// Hjelp og støtte (PDF p20). Kept separate from safety reports and payment
// disputes (master spec §11).
export function HelpScreen() {
  const faq = [
    "Hvordan fungerer GPS-verifisering?",
    "Hva skjer når en opplevelse avlyses?",
    "Hvordan blir jeg Skaper?",
    "Refusjon og avbestilling",
  ];
  return (
    <Page title="Hjelp og støtte">
      <SettingsSection title="Vanlige spørsmål">
        {faq.map((q) => (
          // No written answers exist yet: a row opens a support case with
          // the question filled in, so it does something when tapped
          // (controls review 2026-12-24, item 107).
          <NavRow
            key={q}
            icon="help-circle-outline"
            label={q}
            onPress={() =>
              router.push({
                pathname: "/settings/support",
                params: { subject: q },
              } as Href)
            }
          />
        ))}
      </SettingsSection>
      <Button
        label="Opprett supportsak"
        variant="ink"
        // Phase 18: a short form (what it is about, what happened) before
        // the case is sent.
        onPress={() => router.push("/settings/support" as Href)}
      />
      {/* Phase 18 (screen benchmark): ideas, problems and praise. */}
      <Button
        label="Send tilbakemelding"
        variant="secondary"
        onPress={() => router.push("/settings/feedback" as Href)}
      />
    </Page>
  );
}

// Blokkerte brukere (PDF p21): the shared block list (src/lib/blocked.ts),
// so a Blokker elsewhere shows up here. Avblokkér / Angre flip the row.
export function BlockedUsersScreen() {
  const list = useBlocked();
  return (
    <Page title="Blokkerte brukere">
      {/* An empty list says so (controls review 2026-12-24, item 98). */}
      {list.length === 0 ? (
        <EmptyState
          icon="ban-outline"
          title="Ingen blokkerte brukere"
          message="Når du blokkerer noen, ser du dem her."
          fill={false}
        />
      ) : (
        <Text variant="caption" tone="muted">
          Personer du har blokkert. Du kan oppheve en blokkering her.
        </Text>
      )}
      {list.map((b) => (
        <Card
          key={b.key}
          className="flex-row items-center gap-3"
          padding="compact"
        >
          <View className="flex-1">
            <Text variant="label">{b.name}</Text>
            <Text variant="caption" tone="muted">
              {b.blocked ? b.detail : "Ikke blokkert"}
            </Text>
          </View>
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={
              b.blocked ? `Avblokkér ${b.name}` : `Blokker ${b.name} igjen`
            }
            hitSlop={LINK_SLOP}
            onPress={() => setBlocked(b.key, !b.blocked)}
          >
            <Text
              variant="caption"
              weight="semibold"
              tone={b.blocked ? "ember" : "ink"}
            >
              {b.blocked ? "Avblokkér" : "Angre"}
            </Text>
          </UIPressable>
        </Card>
      ))}
    </Page>
  );
}

// Slett konto (PDF p21/p27): reason chips + type «SLETT» to confirm.
// BLOCKED_CONTRACT_GAP: nothing is deleted; the confirm goes back and toasts.
export function DeleteAccountScreen() {
  const reasons = ["Bruker det ikke", "Personvern", "Annen app", "Annet"];
  const [reason, setReason] = useState<string | null>(null);
  const [confirm, setConfirm] = useState("");
  const confirmed = confirm.trim().toUpperCase() === "SLETT";
  return (
    <FormPage
      title="Slett konto"
      footer={
        <>
          <Button
            label="Slett kontoen min"
            variant="danger"
            // «slett» counts too: a keyboard's capital letter or a lower-case
            // word must not leave the button off with nothing said
            // (controls review 2026-12-24, item 9).
            disabled={!confirmed}
            onPress={() => {
              // Deleting ends the session like Logg ut (Phase 15).
              signOut();
              showToast(confirmToast.accountDeleted);
            }}
          />
          {/* Lighter than the delete (controls review 2026-12-24, item 103). */}
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => goBackOr("/privacy" as Href)}
          />
        </>
      }
    >
      {/* PDF p21's "permanent, kan ikke angres" and "Når du sletter
          kontoen din: …" are left out: the spec has deletion, anonymising and
          retention under legal holds, with timing the app must explain once it
          is decided (founder 2026-11-07, Phase 15). */}
      {/* One reason or none: a radio group that a second tap clears
          (controls review 2026-12-24, item 103). */}
      <Text variant="label">Hvorfor sletter du? (valgfritt)</Text>
      <View
        className="flex-row flex-wrap gap-2"
        accessibilityRole="radiogroup"
        accessibilityLabel="Hvorfor sletter du? (valgfritt)"
      >
        {reasons.map((r) => (
          <Chip
            key={r}
            label={r}
            role="radio"
            selected={reason === r}
            onPress={() => setReason((cur) => (cur === r ? null : r))}
          />
        ))}
      </View>
      <Input
        label="Skriv «SLETT» for å bekrefte"
        value={confirm}
        onChangeText={setConfirm}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={10}
      />
    </FormPage>
  );
}
