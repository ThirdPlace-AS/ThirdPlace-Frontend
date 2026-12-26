import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ScrollView,
  View,
  type TextInputInstance,
} from "react-native";

import {
  Button,
  Card,
  ChipGroup,
  dismissKeyboard,
  Divider,
  FadeSwap,
  Field,
  Icon,
  Input,
  KeyboardAvoider,
  ListRow,
  pageBody,
  Screen,
  SearchBar,
  StepContent,
  StepHeader,
  StickyFooter,
  Text,
  TextLink,
} from "@/components/ui";
import { FooterReason } from "@/features/add/FooterReason";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { showToast } from "@/components/Toast";
import { PinPreview } from "@/components/map/PinPreview";
import { confirmToast } from "@/copy";
import { checkBirthday, formatBirthdayInput } from "@/features/onboarding/age";
import { AreaField } from "@/features/add/wizardFields";
import { areaFor, places, type MockPlace } from "@/fixtures";
import { createOwnBusiness, setOrganization } from "@/fixtures/created";
import { UnderageScreen } from "@/features/onboarding/UnderageScreen";
import { switchToBusiness } from "@/lib/activeAccount";
import { updateMyProfile } from "@/lib/myProfile";
import { hasSignInReturn, rememberSignInReturn } from "@/lib/signInReturn";
import { startSession } from "@/lib/startSession";
import { emailError, isEmailShape } from "@/lib/emailShape";
import { webAddressError } from "@/lib/webAddress";
import { foldNb } from "@/lib/foldNb";
import {
  deferUntilAccount,
  markOnboarded,
  setSignupEmail,
  useSignupProgress,
} from "@/lib/signupProgress";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { useStepBack } from "@/lib/useStepBack";

// Business onboarding, per the design (PDF p3–p5). It continues the
// role step with steps 2–9: Personen bak bedriften → Finn stedet ditt → Om
// bedriften → Hvor ligger dere? → Kontakt og sosialt → Hva vil dere oppnå? →
// Stikkord → Se bedriften på kartet. Nothing is verified, charged or put on the map (BLOCKED_CONTRACT_GAP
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
//
// Business review 2026-12-25: «Finn stedet ditt» is its own step before «Om
// bedriften», whose Nettside and Telefon moved to «Kontakt og sosialt»
// (B-47); Mål and Stikkord are two steps, the goals as check rows (B-49).
// Step 1 is the shared role step.
const S_PERSON = 2;
const S_FIND = 3;
const S_ABOUT = 4;
const S_WHERE = 5;
const S_CONTACT = 6;
const S_GOALS = 7;
const S_TAGS = 8;
const S_REVIEW = 9;
const TOTAL = S_REVIEW;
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

// The app's one search fold (accents off, ø → o …), so «Bokcafe» finds
// Grünerløkka Bokcafé (phone walk 2026-12-25).
const fold = (s: string) => foldNb(s.trim());

/** The picker's category for a place's own one: the same word, or the
 *  last part of a compound («Vinbar» → Bar, «Bokcafé» → Kafé: café is
 *  spelt both ways in Norwegian, so «cafe» counts as «kafe»). */
function categoryFor(placeCategory: string): string | undefined {
  const own = fold(placeCategory).replace(/cafe$/, "kafe");
  return (
    CATEGORIES.find((c) => fold(c) === own) ??
    CATEGORIES.find((c) => own.endsWith(fold(c)))
  );
}

/** Places the map knows whose name contains the search (businesses and
 *  organisations, not city spaces), at most four. */
function placeMatches(query: string): MockPlace[] {
  const q = fold(query);
  if (q.length < 2) return [];
  return places
    .filter((p) => p.kind !== "byrom" && fold(p.name).includes(q))
    .slice(0, 4);
}

// The route's params pick the flow (Bedrift, Enterprise or another
// location). Opening the route again with other params reuses the screen, so
// each flow is keyed on them and starts fresh at its own first step (business
// review 2026-12-25 B-54: `?add=1` over an open wizard kept its step and the
// header read «5 av 2»).
export default function BusinessOnboarding() {
  const params = useLocalSearchParams<{ kind?: string; add?: string }>();
  const adding = params.add === "1";
  const enterprise = params.kind === "enterprise";
  return (
    <BusinessOnboardingFlow
      key={`${enterprise ? "enterprise" : "bedrift"}-${adding ? "add" : "new"}`}
      adding={adding}
      enterprise={enterprise}
    />
  );
}

function BusinessOnboardingFlow({
  adding,
  enterprise,
}: {
  adding: boolean;
  enterprise: boolean;
}) {
  const first = adding ? S_FIND : S_PERSON;
  const last = adding ? S_WHERE : S_REVIEW;
  // The review step's button names what comes next (B-51).
  const { accountCreated } = useSignupProgress();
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
  // «Endre» on the preview opens a step and «Tilbake til oversikten»
  // returns to it (controls review 2026-12-24, item 68).
  const [fromReview, setFromReview] = useState(false);
  // Each field's keyboard key moves on to the next one, the last says
  // Ferdig (controls review 2026-12-24, item 117).
  const orgRef = useRef<TextInputInstance>(null);
  const birthdayRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const aboutRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const contactRef = useRef<TextInputInstance>(null);
  const instaRef = useRef<TextInputInstance>(null);
  const fbRef = useRef<TextInputInstance>(null);
  const menuRef = useRef<TextInputInstance>(null);

  const fillFrom = (p: MockPlace) => {
    setName(p.name);
    setAbout(p.about || p.blurb);
    setStreet(p.address);
    // The place's area comes with it (controls review 2026-12-24, item 67:
    // the autofill left Område empty).
    setArea(areaFor(p.coord).name);
    const cat = categoryFor(p.category);
    if (cat) setCategory(cat);
    setFilledFrom(p.name);
    setFind("");
    dismissKeyboard();
    setStep(S_ABOUT);
  };
  // Instagram and Facebook show their prefix in the field (B-52), so a
  // typed or pasted «@» or facebook.com address is not doubled; the
  // business keeps the whole handle and address.
  const instaHandle = insta.trim() ? `@${insta.trim()}` : "";
  const fbAddress = fb.trim() ? `facebook.com/${fb.trim()}` : "";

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
  // The optional contact fields are checked only when filled in (walk
  // 2026-12-26: Nettside took «osloka», the contact address anything).
  const webErr = webAddressError(web);
  const contactErr =
    contact.trim() && !isEmailShape(contact)
      ? "Skriv en gyldig e-postadresse, som hei@bedrift.no." // [F]
      : "";
  const menuErr = webAddressError(menu);
  const missing =
    step === S_PERSON
      ? ownerErr || orgErr || birthdayErr || mailErr
      : step === S_ABOUT
        ? name.trim().length > 1
          ? category
            ? ""
            : "Velg en kategori." // [F]
          : "Skriv inn navnet." // [F]
        : step === S_WHERE && area === null
          ? "Velg et område." // [F]
          : step === S_CONTACT
            ? webErr || contactErr || menuErr
            : "";
  const shown = (e: string) => (tried && e ? e : undefined);

  const back = () => {
    if (fromReview) {
      setFromReview(false);
      setStep(last);
      return;
    }
    if (step === first) router.back();
    else setStep((s) => s - 1);
  };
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
    if (step === S_PERSON && age.status === "underage") {
      setBlocked(true);
      return;
    }
    if (fromReview && step < last) {
      setFromReview(false);
      setStep(last);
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
    // The optional steps stay with the business (controls review
    // 2026-12-24, item 3: they were asked for, then dropped).
    const draft = {
      name,
      category,
      about,
      street,
      area,
      web,
      phone,
      contactEmail: contact,
      instagram: instaHandle,
      facebook: fbAddress,
      menuUrl: menu,
      goals,
      tags,
    };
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
    // The account page speaks to the business (B-51).
    const nextHref = markOnboarded({
      business: { name: (orgName ?? name).trim(), enterprise },
    });
    if (nextHref === "/map") startSession();
    else router.push(nextHref);
  };
  // Kontakt, Mål and Stikkord are optional: «Hopp over» while nothing on
  // them is filled in (controls review 2026-12-24, item 3). It sits at the
  // header's right and the footer keeps «Fortsett», as in the personal
  // onboarding (user, round 30; business review 2026-12-25 B-48: the filled
  // footer button made skipping the main action). Not on a step opened from
  // the preview.
  const emptyOptional =
    !fromReview &&
    ((step === S_CONTACT &&
      [web, phone, contact, insta, fb, menu].every((v) => !v.trim())) ||
      (step === S_GOALS && goals.length === 0) ||
      (step === S_TAGS && tags.length === 0));
  // «Hvor ligger dere?» says «Fortsett» too: there is no map on it to
  // confirm (B-50). The preview's button says what comes next: the account
  // (B-51), unless it exists already.
  const cta = fromReview
    ? "Tilbake til oversikten"
    : step === S_REVIEW && !accountCreated
      ? "Lag konto"
      : "Fortsett";
  const edit = (s: number) => {
    setFromReview(true);
    setStep(s);
  };

  if (blocked) return <UnderageScreen />;

  const current = adding ? step - first : step - 1;
  const total = adding ? last - first + 1 : TOTAL;
  const placeWord = enterprise || adding ? "stedet" : "bedriften";

  return (
    <Screen>
      {/* «Hopp over» at the right while an optional step is empty. */}
      <StepHeader
        current={current}
        total={total}
        onBack={back}
        trailing={
          emptyOptional ? (
            <Button
              label="Hopp over"
              variant="ghost"
              size="sm"
              fullWidth={false}
              accessibilityLabel="Hopp over steget"
              onPress={next}
            />
          ) : null
        }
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
            {step === S_PERSON ? (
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
                  autoComplete="name"
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() =>
                    (enterprise ? orgRef : birthdayRef).current?.focus()
                  }
                />
                {enterprise ? (
                  <Input
                    label="Organisasjonsnavn"
                    placeholder="F.eks. Byens Kaffe AS"
                    value={org}
                    onChangeText={setOrg}
                    error={shown(orgErr)}
                    inputRef={orgRef}
                    autoCapitalize="words"
                    returnKeyType="next"
                    onSubmitEditing={() => birthdayRef.current?.focus()}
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
                    inputRef={birthdayRef}
                    returnKeyType="next"
                    onSubmitEditing={() => emailRef.current?.focus()}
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
                  inputRef={emailRef}
                  returnKeyType="done"
                  onSubmitEditing={next}
                />
              </Shell>
            ) : null}

            {step === S_FIND ? (
              <Shell
                title="Finn stedet ditt"
                subtitle="Finnes stedet på kartet, fyller vi inn det vi vet."
              >
                {/* The app's one search field over the places the map
                    knows; a pick fills in the next step (B-47). */}
                <SearchBar
                  placeholder="Søk etter navnet"
                  value={find}
                  onChangeText={setFind}
                  autoCapitalize="words"
                />
                <View className="gap-2">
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
                  {fold(find).length >= 2 && matches.length === 0 ? (
                    <Text variant="caption" tone="muted">
                      {`Fant ingen treff for «${find.trim()}».`}
                    </Text>
                  ) : null}
                  <ListRow
                    variant="card"
                    icon="create-outline"
                    title="Finner du den ikke? Fyll inn selv"
                    onPress={() => setStep(S_ABOUT)}
                  />
                </View>
              </Shell>
            ) : null}

            {step === S_ABOUT ? (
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
                {filledFrom ? (
                  <Text variant="caption" tone="muted">
                    {`Fylt inn fra «${filledFrom}». Se over og endre det som trengs.`}
                  </Text>
                ) : null}
                <Input
                  label={enterprise || adding ? "Stedets navn" : "Bedriftsnavn"}
                  placeholder="F.eks. Oslo Kaffebar"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => aboutRef.current?.focus()}
                />
                {/* One choice (controls review 2026-12-24, item 112). */}
                <Field label="Kategori">
                  <ChipGroup
                    label="Kategori"
                    options={CATEGORIES}
                    value={category}
                    onChange={setCategory}
                  />
                </Field>
                <Input
                  label="Beskrivelse"
                  placeholder="Hva gjør stedet deres spesielt?"
                  value={about}
                  onChangeText={setAbout}
                  multiline
                  inputRef={aboutRef}
                />
              </Shell>
            ) : null}

            {step === S_WHERE ? (
              <Shell
                title="Hvor ligger dere?"
                subtitle="Skriv inn adressen, og velg området."
              >
                <Input
                  label="Adresse"
                  placeholder="Gate og nummer"
                  value={street}
                  onChangeText={setStreet}
                  autoComplete="street-address"
                  autoCapitalize="words"
                  returnKeyType="done"
                />
                {/* One picker row with its own search (controls review
                    2026-12-24, item 67: a plain field over every chip). */}
                <AreaField label="Område" value={area} onChange={setArea} />
              </Shell>
            ) : null}

            {step === S_CONTACT ? (
              <Shell
                title="Kontakt og sosialt"
                subtitle="Hvordan kan kundene nå dere?"
              >
                {/* Every way to reach the business on one step (B-47). */}
                <Input
                  label="Nettside"
                  placeholder="bedrift.no"
                  type="url"
                  value={web}
                  onChangeText={setWeb}
                  error={shown(webErr)}
                  returnKeyType="next"
                  onSubmitEditing={() => phoneRef.current?.focus()}
                />
                <Input
                  label="Telefon"
                  placeholder="+47 …"
                  type="phone"
                  value={phone}
                  onChangeText={setPhone}
                  inputRef={phoneRef}
                  returnKeyType="next"
                  onSubmitEditing={() => contactRef.current?.focus()}
                />
                <Input
                  label="Kontakt-e-post"
                  placeholder="hei@bedrift.no"
                  type="email"
                  value={contact}
                  onChangeText={setContact}
                  error={shown(contactErr)}
                  inputRef={contactRef}
                  returnKeyType="next"
                  onSubmitEditing={() => instaRef.current?.focus()}
                />
                {/* The handle's start sits in the field (B-52). */}
                <Input
                  label="Instagram"
                  placeholder="bedrift"
                  type="handle"
                  prefix="@"
                  value={insta}
                  onChangeText={(t) => setInsta(t.replace(/^\s*@+/, ""))}
                  inputRef={instaRef}
                  returnKeyType="next"
                  onSubmitEditing={() => fbRef.current?.focus()}
                />
                <Input
                  label="Facebook"
                  placeholder="bedrift"
                  type="url"
                  prefix="facebook.com/"
                  value={fb}
                  onChangeText={(t) =>
                    setFb(
                      t.replace(
                        /^\s*(https?:\/\/)?(www\.|m\.)?facebook\.com\/+/i,
                        "",
                      ),
                    )
                  }
                  inputRef={fbRef}
                  returnKeyType="next"
                  onSubmitEditing={() => menuRef.current?.focus()}
                />
                <Input
                  label="Meny-URL"
                  placeholder="Lenke til meny"
                  type="url"
                  value={menu}
                  onChangeText={setMenu}
                  error={shown(menuErr)}
                  inputRef={menuRef}
                  returnKeyType="done"
                />
              </Shell>
            ) : null}

            {step === S_GOALS ? (
              <Shell
                title="Hva vil dere oppnå?"
                subtitle="Velg det som passer best for dere."
              >
                {/* Many-of, read as checkboxes (controls review 2026-12-24,
                    item 112); the goals are sentences, so check rows, not
                    wrapping chips (B-49). */}
                <Field label="Mål">
                  <View>
                    {GOALS.map((g, i) => (
                      <View key={g}>
                        {i > 0 ? <Divider /> : null}
                        <ListRow
                          variant="sheet"
                          title={g}
                          selected={goals.includes(g)}
                          selection="check"
                          accessibilityLabel={g}
                          onPress={() => setGoals((s) => toggle(s, g))}
                        />
                      </View>
                    ))}
                  </View>
                </Field>
              </Shell>
            ) : null}

            {step === S_TAGS ? (
              <Shell
                title="Hva kjennetegner dere?"
                subtitle="Velg det som passer best for dere."
              >
                <Field label="Stikkord">
                  <ChipGroup
                    multiple
                    label="Stikkord"
                    options={TAGS}
                    value={tags}
                    onChange={(t) => setTags((s) => toggle(s, t))}
                  />
                </Field>
              </Shell>
            ) : null}

            {step === S_REVIEW ? (
              <Shell
                title={`Se ${placeWord} på kartet`}
                // B-53: the drawn tile shows the pin, not the whole page
                // customers will see, so the line promises only the pin.
                subtitle={`Slik blir pinnen på kartet når ${placeWord} er verifisert. Under ser du alt du har fylt inn.`}
              >
                {/* Ends on the business's own pin (review PR-09, 0527). */}
                <Card className="gap-3">
                  <Text variant="caption" tone="muted">
                    Forhåndsvisning. Bare du ser den.
                  </Text>
                  {/* layout review 2026-12-24: the pin draws the name, and
                      the parts below list category and address. */}
                  <PinPreview
                    name={name.trim() || "Bedriften din"}
                    category={category}
                  />
                </Card>
                {/* Everything the steps asked for, each part with «Endre»
                    (controls review 2026-12-24, items 3 and 68). */}
                <ReviewPart
                  title={enterprise ? "Stedet" : "Bedriften"}
                  onEdit={() => edit(S_ABOUT)}
                  rows={[
                    ["Navn", name.trim()],
                    ["Kategori", category ?? ""],
                    ["Beskrivelse", about.trim()],
                  ]}
                />
                <ReviewPart
                  title="Plassering"
                  onEdit={() => edit(S_WHERE)}
                  rows={[
                    ["Adresse", street.trim()],
                    ["Område", area ?? ""],
                  ]}
                />
                <ReviewPart
                  title="Kontakt og sosialt"
                  onEdit={() => edit(S_CONTACT)}
                  rows={[
                    ["Nettside", web.trim()],
                    ["Telefon", phone.trim()],
                    ["Kontakt-e-post", contact.trim()],
                    ["Instagram", instaHandle],
                    ["Facebook", fbAddress],
                    ["Meny", menu.trim()],
                  ]}
                />
                {/* One part per step, each with its own «Endre» (B-49). */}
                <ReviewPart
                  title="Mål"
                  onEdit={() => edit(S_GOALS)}
                  rows={[["", goals.join(", ")]]}
                />
                <ReviewPart
                  title="Stikkord"
                  onEdit={() => edit(S_TAGS)}
                  rows={[["", tags.join(", ")]]}
                />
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

        {/* The search step moves on from its rows, so it has no button. */}
        {step === S_FIND ? null : (
          <StickyFooter>
            <Button
              label={adding && step === last ? "Legg til lokasjon" : cta}
              variant="ink"
              onPress={next}
            />
            {/* What is missing, under the button as every footer says it
                (design audit 2026-12-25). */}
            {tried && missing && step !== S_PERSON ? (
              <FooterReason text={missing} error />
            ) : null}
          </StickyFooter>
        )}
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

// One part of the preview: its filled-in rows and «Endre», which opens the
// step. An empty part says so.
function ReviewPart({
  title,
  rows,
  onEdit,
}: {
  title: string;
  rows: [string, string][];
  onEdit: () => void;
}) {
  const filled = rows.filter(([, v]) => v.length > 0);
  return (
    <Card className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {/* «Endre» as a text link, as the Add preview's (design audit
            2026-12-25: two looks for the same action). */}
        <TextLink
          accessibilityRole="button"
          accessibilityLabel={`Endre ${title.toLocaleLowerCase("nb")}`}
          onPress={onEdit}
          // The link keeps its 48 dp box, tucked into the card's padding:
          // at full height it pushed the title 12 below the card's top
          // padding (design audit 2026-12-25).
          className="-my-3"
        >
          <Text variant="label">Endre</Text>
        </TextLink>
      </View>
      {filled.length === 0 ? (
        <Text variant="caption" tone="muted">
          Ikke fylt ut
        </Text>
      ) : (
        // A part with one unnamed row shows its value alone.
        filled.map(([k, v]) => (
          <View key={k || "value"} className="gap-1">
            {k ? (
              <Text variant="caption" tone="muted">
                {k}
              </Text>
            ) : null}
            <Text variant="label" weight="regular">
              {v}
            </Text>
          </View>
        ))
      )}
    </Card>
  );
}
