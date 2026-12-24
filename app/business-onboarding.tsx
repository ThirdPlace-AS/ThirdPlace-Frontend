import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, ScrollView, View } from "react-native";

import {
  Button,
  Card,
  Chip,
  dismissKeyboard,
  FadeSwap,
  Field,
  Icon,
  Input,
  KeyboardAvoider,
  ListRow,
  pageBody,
  Screen,
  StepContent,
  StepHeader,
  StickyFooter,
  Text,
} from "@/components/ui";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import { PinPreview } from "@/components/map/PinPreview";
import { AreaChips } from "@/components/pickers/AreaChips";
import { confirmToast } from "@/copy";
import { checkBirthday, formatBirthdayInput } from "@/features/onboarding/age";
import { places, type MockPlace } from "@/fixtures";
import { createOwnBusiness, setOrganization } from "@/fixtures/created";
import { UnderageScreen } from "@/features/onboarding/UnderageScreen";
import { switchToBusiness } from "@/lib/activeAccount";
import { updateMyProfile } from "@/lib/myProfile";
import { hasSignInReturn, rememberSignInReturn } from "@/lib/signInReturn";
import { startSession } from "@/lib/startSession";
import { emailError } from "@/lib/emailShape";
import {
  deferUntilAccount,
  markOnboarded,
  setSignupEmail,
} from "@/lib/signupProgress";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { useStepBack } from "@/lib/useStepBack";

// Business onboarding, per the design (PDF p3–p5). It continues the
// role step with steps 2–7: Personen bak bedriften → Om bedriften → Hvor
// ligger dere? → Kontakt og sosialt → Hva vil dere oppnå? → Se bedriften på
// kartet. Nothing is verified, charged or put on the map (BLOCKED_CONTRACT_GAP
// — no business, claim or subscription contract). Review 2026-11-18 (#17): no
// "Tillatelser" step (its switches asked the phone for nothing), the last
// button says "Fortsett" (the map does not show the business), the e-mail
// fills "Lag kontoen din".
//
// Onboarding review 2026-11-29 (0638): the business is set up as the
// person's own (createOwnBusiness, waiting on verification, not on the map),
// the account switches to it and the session lands in its Arbeidsflate,
// where «Verifiser bedriften» is the first step. The owner's name and age
// fill the personal profile. «Finn stedet ditt» fills in what the map
// already knows about a place (it claims nothing). Enterprise (`kind=
// enterprise`) names the organisation and calls this its first location;
// more are added in Lokasjoner, which reuses the place steps (`add=1`).
const TOTAL = 7;
const CATEGORIES = [
  "Kafé",
  "Bar",
  "Restaurant",
  "Butikk",
  "Kultur",
  "Verksted",
];
const GOALS = [
  "Finne samarbeidspartnere",
  "Følge konkurrenter",
  "Tiltrekke kunder",
  "Finne arrangementer å sponse",
  "Koble med lokale bedrifter",
  "Holde seg oppdatert på trender",
];
const TAGS = [
  "Spesialkaffe",
  "Brunsj",
  "Velvære",
  "Live-musikk",
  "Kortreist",
  "Vegansk",
  "Studentvennlig",
  "Hundevennlig",
];

const toggle = (l: string[], v: string) =>
  l.includes(v) ? l.filter((x) => x !== v) : [...l, v];

const fold = (s: string) => s.trim().toLocaleLowerCase("nb");

/** Places the map knows whose name contains the search (businesses and
 *  organisations, not city spaces), at most four. */
function placeMatches(query: string): MockPlace[] {
  const q = fold(query);
  if (q.length < 2) return [];
  return places
    .filter((p) => p.kind !== "byrom" && fold(p.name).includes(q))
    .slice(0, 4);
}

export default function BusinessOnboarding() {
  const params = useLocalSearchParams<{ kind?: string; add?: string }>();
  const adding = params.add === "1";
  const enterprise = params.kind === "enterprise";
  const first = adding ? 3 : 2;
  const last = adding ? 4 : TOTAL;
  const [step, setStep] = useState(first); // 1 = the shared role step
  // A step's keyboard closes with it (review 2026-11-18 O1: the numeric
  // keyboard from Fødselsdag stayed open on the next steps).
  // The button always takes the tap and names what is missing (whole-app
  // review 2026-12-19, onboarding/auth #2); the lines show once pressed.
  // Kept per step, so a new step starts without them.
  const [triedStep, setTriedStep] = useState<number | null>(null);
  const tried = triedStep === step;
  useEffect(() => {
    dismissKeyboard();
  }, [step]);
  const [owner, setOwner] = useState("");
  const [org, setOrg] = useState("");
  const [email, setEmail] = useState("");
  // The business branch skips the profile step, so it carries the 18+ gate
  // itself (TP-D-001).
  const [birthday, setBirthday] = useState("");
  const [blocked, setBlocked] = useState(false);
  const age = checkBirthday(birthday);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [about, setAbout] = useState("");
  const [web, setWeb] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [areaQuery, setAreaQuery] = useState("");
  const [street, setStreet] = useState("");
  const [contact, setContact] = useState("");
  const [insta, setInsta] = useState("");
  const [fb, setFb] = useState("");
  const [menu, setMenu] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [find, setFind] = useState("");
  const [filledFrom, setFilledFrom] = useState<string | null>(null);
  const matches = useMemo(() => placeMatches(find), [find]);

  const fillFrom = (p: MockPlace) => {
    setName(p.name);
    setAbout(p.about || p.blurb);
    setStreet(p.address);
    const cat = CATEGORIES.find((c) => fold(c) === fold(p.category));
    if (cat) setCategory(cat);
    setFilledFrom(p.name);
    setFind("");
    dismissKeyboard();
  };

  const underage =
    birthday.length === 10 && age.status === "underage" ? true : false;
  const ownerErr = owner.trim() ? "" : "Skriv inn navnet ditt."; // [F]
  const orgErr =
    enterprise && org.trim().length < 2 ? "Skriv inn organisasjonsnavnet." : ""; // [F]
  const birthdayErr =
    age.status === "ok" || age.status === "underage"
      ? ""
      : "Skriv inn fødselsdagen din som dd.mm.åååå."; // [F]
  const mailErr = emailError(email, true);
  const missing =
    step === 2
      ? ownerErr || orgErr || birthdayErr || mailErr
      : step === 3
        ? name.trim().length > 1
          ? category
            ? ""
            : "Velg en kategori." // [F]
          : "Skriv inn navnet." // [F]
        : step === 4 && area === null
          ? "Velg et område." // [F]
          : "";
  const shown = (e: string) => (tried && e ? e : undefined);

  const back = () => (step === first ? router.back() : setStep((s) => s - 1));
  // System back goes to the step before, like the header ← (0454).
  useStepBack(step > first && !blocked, back);
  // Leaving the form with anything filled in asks first (review 2026-11-18
  // H-12); the 18+ stop screen and the finish leave without asking.
  const texts = [owner, org, email, birthday, name, about, web, phone, street];
  const filled =
    [...texts, contact, insta, fb, menu].some((v) => v.trim().length > 0) ||
    category !== null ||
    area !== null ||
    goals.length > 0 ||
    tags.length > 0;
  const leave = useConfirmLeave(!blocked && filled);
  const next = () => {
    if (missing) {
      setTriedStep(step);
      AccessibilityInfo.announceForAccessibility(missing);
      return;
    }
    if (step === 2 && age.status === "underage") {
      setBlocked(true);
      return;
    }
    if (step < last) {
      setStep((s) => s + 1);
      return;
    }
    leave.allowLeave();
    if (adding) {
      createOwnBusiness({ name, category, about, street, area });
      // Lokasjoner: back to the list, which now shows it.
      router.back();
      // timer-ok: after the stack's back transition, not a sheet.
      setTimeout(() => showToast(confirmToast.locationAdded), 250);
      return;
    }
    // Nothing is written until the account exists (whole-app review
    // 2026-12-19, onboarding/auth #1): a guest who leaves keeps no business,
    // and Fortsett pressed twice after going back makes one, not two. Runs
    // after the code (or at once when the account came first).
    const ownerName = owner.trim();
    const ownerAge = age.status === "ok" ? age.age : undefined;
    const draft = { name, category, about, street, area };
    const orgName = enterprise ? org : null;
    deferUntilAccount(() => {
      const id = createOwnBusiness(draft);
      if (orgName !== null) setOrganization(orgName);
      // The owner is the person behind the account: their name and age, and
      // nothing of the demo person's (0637/0638).
      updateMyProfile({
        name: ownerName,
        ...(ownerAge !== undefined ? { age: ownerAge } : {}),
        bio: "",
        languages: "",
        interests: [],
        avatar: null,
      });
      switchToBusiness(id);
    });
    // The session lands in the business's Arbeidsflate (its «Kom i gang»
    // starts with Verifiser bedriften), unless a guest's own spot waits.
    if (!hasSignInReturn()) rememberSignInReturn("/workspace");
    setSignupEmail(email.trim());
    // As the explorer branch: the account comes last (founder 2026-11-06).
    const nextHref = markOnboarded();
    if (nextHref === "/map") startSession();
    else router.push(nextHref);
  };
  const cta = step === 4 ? "Bekreft plassering" : "Fortsett";

  if (blocked) return <UnderageScreen />;

  const placeWord = enterprise || adding ? "stedet" : "bedriften";
  const itWord = enterprise || adding ? "det" : "den";

  return (
    <Screen>
      <StepHeader
        current={adding ? step - first : step - 1}
        total={adding ? 2 : TOTAL}
        onBack={back}
      />

      {/* Edge-to-edge Android does not resize for the keyboard: the step and
          its footer move up themselves. */}
      <KeyboardAvoider>
        {/* New step: fresh scroll at its top, faded in. */}
        <FadeSwap swapKey={step} style={{ flex: 1 }}>
          <ScrollView
            contentContainerClassName={pageBody.blocks}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {step === 2 ? (
              <Shell
                title="Personen bak bedriften"
                subtitle={
                  enterprise
                    ? "Dette er deg som styrer organisasjonen. Kundene ser bare stedene."
                    : "Dette er deg som styrer bedriften. Kundene ser bare bedriften."
                }
              >
                <Input
                  label="Ditt navn"
                  placeholder="Fornavn Etternavn"
                  value={owner}
                  onChangeText={setOwner}
                  error={shown(ownerErr)}
                />
                {enterprise ? (
                  <Input
                    label="Organisasjonsnavn"
                    placeholder="F.eks. Byens Kaffe AS"
                    value={org}
                    onChangeText={setOrg}
                    error={shown(orgErr)}
                  />
                ) : null}
                <View className="gap-1">
                  <Input
                    label="Fødselsdag"
                    placeholder="dd.mm.åååå"
                    type="number"
                    value={birthday}
                    onChangeText={(t) => setBirthday(formatBirthdayInput(t))}
                    maxLength={10}
                    error={shown(birthdayErr)}
                  />
                  <Text variant="caption" tone={underage ? "danger" : "muted"}>
                    Du må være minst 18 år for å administrere en bedrift.
                  </Text>
                </View>
                <Input
                  label="E-postadresse"
                  placeholder="navn@bedrift.no"
                  type="email"
                  value={email}
                  onChangeText={setEmail}
                  error={shown(mailErr)}
                />
              </Shell>
            ) : null}

            {step === 3 ? (
              <Shell
                title={
                  adding
                    ? "Om stedet"
                    : enterprise
                      ? "Det første stedet"
                      : "Om bedriften"
                }
                subtitle={
                  enterprise && !adding
                    ? "Flere steder legger du til i Arbeidsflate under Lokasjoner."
                    : "Slik presenteres dere på kartet og i søk."
                }
              >
                <View className="gap-2">
                  <Input
                    label="Finn stedet ditt"
                    placeholder="Søk etter navnet"
                    value={find}
                    onChangeText={setFind}
                  />
                  {matches.map((p) => (
                    <ListRow
                      key={p.id}
                      variant="card"
                      title={p.name}
                      subtitle={[p.category, p.address]
                        .filter(Boolean)
                        .join(" · ")}
                      onPress={() => fillFrom(p)}
                      accessibilityLabel={`Fyll inn fra ${p.name}`}
                    />
                  ))}
                  <Text variant="caption" tone="muted">
                    {filledFrom
                      ? `Fylt inn fra «${filledFrom}». Se over og endre det som trengs.`
                      : "Finnes stedet på kartet, fyller vi inn det vi vet."}
                  </Text>
                </View>
                <Input
                  label={enterprise || adding ? "Stedets navn" : "Bedriftsnavn"}
                  placeholder="F.eks. Oslo Kaffebar"
                  value={name}
                  onChangeText={setName}
                />
                <Field label="Kategori">
                  <View className="flex-row flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                      <Chip
                        key={c}
                        label={c}
                        selected={category === c}
                        onPress={() => setCategory(c)}
                      />
                    ))}
                  </View>
                </Field>
                <Input
                  label="Beskrivelse"
                  placeholder="Hva gjør stedet deres spesielt?"
                  value={about}
                  onChangeText={setAbout}
                  multiline
                />
                {adding ? null : (
                  <>
                    <Input
                      label="Nettside"
                      placeholder="bedrift.no"
                      type="url"
                      value={web}
                      onChangeText={setWeb}
                    />
                    <Input
                      label="Telefon"
                      placeholder="+47 …"
                      type="phone"
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </>
                )}
              </Shell>
            ) : null}

            {step === 4 ? (
              <Shell
                title="Hvor ligger dere?"
                subtitle="Skriv inn adressen, og velg området."
              >
                <Input
                  label="Adresse"
                  placeholder="Gate og nummer"
                  value={street}
                  onChangeText={setStreet}
                />
                <Input
                  label="Område"
                  placeholder="Søk etter området"
                  value={areaQuery}
                  onChangeText={setAreaQuery}
                />
                <AreaChips
                  value={area || null}
                  onChange={(a) => setArea(a.name)}
                  query={areaQuery}
                />
              </Shell>
            ) : null}

            {step === 5 ? (
              <Shell
                title="Kontakt og sosialt"
                subtitle="Hvordan kan kundene nå dere?"
              >
                <Input
                  label="Kontakt-e-post"
                  placeholder="hei@bedrift.no"
                  type="email"
                  value={contact}
                  onChangeText={setContact}
                />
                <Input
                  label="Instagram"
                  placeholder="@bedrift"
                  type="handle"
                  value={insta}
                  onChangeText={setInsta}
                />
                <Input
                  label="Facebook"
                  placeholder="facebook.com/…"
                  type="url"
                  value={fb}
                  onChangeText={setFb}
                />
                <Input
                  label="Meny-URL (valgfritt)"
                  placeholder="Lenke til meny"
                  type="url"
                  value={menu}
                  onChangeText={setMenu}
                />
              </Shell>
            ) : null}

            {step === 6 ? (
              <Shell
                title="Hva vil dere oppnå?"
                subtitle="Velg det som passer best for dere."
              >
                <Field label="Mål">
                  <View className="flex-row flex-wrap gap-2">
                    {GOALS.map((g) => (
                      <Chip
                        key={g}
                        label={g}
                        selected={goals.includes(g)}
                        onPress={() => setGoals((s) => toggle(s, g))}
                      />
                    ))}
                  </View>
                </Field>
                <Field label="Stikkord">
                  <View className="flex-row flex-wrap gap-2">
                    {TAGS.map((t) => (
                      <Chip
                        key={t}
                        label={t}
                        selected={tags.includes(t)}
                        onPress={() => setTags((s) => toggle(s, t))}
                      />
                    ))}
                  </View>
                </Field>
              </Shell>
            ) : null}

            {step === 7 ? (
              <Shell
                title={`Se ${placeWord} på kartet`}
                subtitle={`Slik ser kundene ${placeWord} når ${itWord} er verifisert.`}
              >
                {/* Ends on the business's own pin (review PR-09, 0527). */}
                <Card className="gap-3">
                  <View className="flex-row items-center gap-2 self-start rounded-full border border-ember px-3 py-1">
                    <Icon name="eye-outline" size="sm" tone="ember" />
                    <Text variant="caption" weight="semibold" tone="ember">
                      Forhåndsvisning. Bare du ser den.
                    </Text>
                  </View>
                  <PinPreview
                    name={name.trim() || "Bedriften din"}
                    category={category}
                  />
                  <Text variant="body" weight="semibold">
                    {name || "Bedriften din"}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {[category, street, area].filter(Boolean).join(" · ")}
                  </Text>
                </Card>
                {/* What comes next, said plainly (not a row that looks
                    tappable before the account exists). */}
                <View className="flex-row items-start gap-3">
                  <Icon name="shield-checkmark-outline" size="md" tone="ink" />
                  <Text variant="label" weight="medium" className="flex-1">
                    Når kontoen er laget, verifiserer du {placeWord} i
                    Arbeidsflate med org.nummer eller dokumenter.
                  </Text>
                </View>
              </Shell>
            ) : null}
          </ScrollView>
        </FadeSwap>

        <StickyFooter>
          {tried && missing && step !== 2 ? (
            <Text
              variant="caption"
              tone="danger"
              accessibilityLiveRegion="polite"
              className="pb-2"
            >
              {missing}
            </Text>
          ) : null}
          <Button
            label={adding && step === last ? "Legg til lokasjon" : cta}
            variant="ink"
            onPress={next}
          />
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

// Wizard step body (design-system StepContent).
const Shell = StepContent;
