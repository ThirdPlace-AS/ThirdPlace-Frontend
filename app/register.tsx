import { Image } from "expo-image";
import { Link, router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  ScrollView,
  View,
  type TextInputInstance,
  type ScrollViewInstance,
} from "react-native";

import {
  BACK_ICON,
  Button,
  Icon,
  Input,
  KeyboardAvoider,
  LINK_SLOP,
  LINK_TARGET,
  Screen,
  StickyFooter,
  Text,
  Pressable,
} from "@/components/ui";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { LogoWordmark } from "@/components/Logo";
import { reopenQuestions, useOnbDraft } from "@/features/onboarding/draft";
import { SignupBar } from "@/features/onboarding/SignupBar";
import { imagePreview, libImage } from "@/fixtures/images";
import { useKeyboardUp } from "@/hooks/useKeyboardUp";
import { resetTo } from "@/lib/navigation";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { completeOnboarding } from "@/features/onboarding/receipt";
import { startSession } from "@/lib/startSession";
import { leaveSignIn, useBackToSignInSpot } from "@/lib/useBackToSignInSpot";
import {
  getSignupEmail,
  markAccountCreated,
  startEmailSignup,
  takeEmailFocus,
  useSignupBusiness,
  useSignupProgress,
} from "@/lib/signupProgress";
import { EMAIL_MAX, PASSWORD_MAX } from "@/features/onboarding/data/limits";
import { emailError } from "@/lib/emailShape";

// Sign-up. From the welcome screen it is the last step after onboarding
// («Nesten inne», spec §2.23 round 26); from "Registrer deg" it comes first and
// onboarding follows the code. BLOCKED_CONTRACT_GAP: no auth backend, so only
// the shape of the address and the password's length are checked on the
// device, and none of the server's answers (address in use, no network, an
// error, waiting) can happen yet.

const PHOTO = libImage("group-coffee");
const PHOTO_PREVIEW = imagePreview(PHOTO);
const PHOTO_MAX = 160;
const PHOTO_MIN = 104; // under this a strip would cut the four faces
const PW_MIN = 8;

const PW_SHORT = "Passordet må ha minst 8 tegn.";

export default function Register() {
  const { onboarded } = useSignupProgress();
  // After the business sign-up the page speaks to the business, with no
  // photo of friends (business review 2026-12-25 B-51).
  const business = useSignupBusiness();
  const forBusiness = onboarded && business !== null;
  const businessTitle = business?.name.trim()
    ? `Lag kontoen for ${business.name.trim()}` // [F]
    : business?.enterprise
      ? "Lag kontoen for organisasjonen" // [F]
      : "Lag kontoen for bedriften"; // [F]
  // Opened from a guest's sign-in prompt: back returns to that spot (0582).
  useBackToSignInSpot();
  const first = useOnbDraft((s) => s.name.trim().split(/\s+/)[0] ?? "");
  const kb = useKeyboardUp();
  // Typed values stay on the device; nothing is sent.
  // Prefilled from business onboarding's e-mail (review 2026-11-18 #17).
  const [email, setEmail] = useState(getSignupEmail);
  const [password, setPassword] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [show, setShow] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const pwRef = useRef<TextInputInstance>(null);
  // The photo takes the room the form leaves (user: «Photo, shrinks to fit»).
  const [viewH, setViewH] = useState(0);
  const [formH, setFormH] = useState(0);
  const room = viewH - formH - 16 * 3;
  const photoH =
    onboarded && !forBusiness && !kb && viewH > 0 && room >= PHOTO_MIN
      ? Math.min(PHOTO_MAX, room)
      : 0;

  // With the keyboard up, both fields and their error lines are kept in
  // view where they fit: the page scrolls toward the form's end, never past
  // the top of the field being typed in (parity audit 2026-12-13 M1).
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [formY, setFormY] = useState(0);
  const [pwY, setPwY] = useState(0);
  const [focused, setFocused] = useState<"email" | "pw" | null>(null);
  useEffect(() => {
    if (!kb || !viewH || !formH) return;
    const end = formY + formH + 8 - viewH;
    const fieldTop = formY + (focused === "pw" ? pwY : 0) - 8;
    scrollRef.current?.scrollTo({
      y: Math.max(0, Math.min(end, fieldTop)),
      animated: false,
    });
  }, [kb, viewH, formH, formY, pwY, focused, emailErr, pwErr]);

  // Back after the questions: with nothing behind this page (the app reopened
  // on it from the draft), the questions open again on their last page, so
  // the answers are kept (walk 2026-12-12 M2); otherwise an ordinary back.
  const back = useCallback(() => {
    if (router.canGoBack()) router.back();
    else {
      reopenQuestions();
      router.replace("/onboarding" as Href);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (!onboarded) return undefined;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (router.canGoBack()) return false;
        back();
        return true;
      });
      return () => sub.remove();
    }, [back, onboarded]),
  );

  useFocusEffect(
    useCallback(() => {
      // «Endre e-postadresse» on the code page: the caret back in the address.
      // timer-ok: the field takes focus once the page has slid in.
      if (takeEmailFocus()) setTimeout(() => emailRef.current?.focus(), 250);
      // Leaving the page hides the password again.
      return () => setShow(false);
    }, []),
  );

  const checkEmail = emailError;
  const checkPw = (v: string, onPress: boolean) =>
    v.length >= PW_MIN || (!v && !onPress) ? "" : PW_SHORT;

  const create = () => {
    const e = checkEmail(email, true);
    const p = checkPw(password, true);
    setEmailErr(e);
    setPwErr(p);
    if (e || p) {
      (e ? emailRef : pwRef).current?.focus();
      AccessibilityInfo.announceForAccessibility(e || p);
      return;
    }
    // Kontoinformasjon shows the address typed here (O6), not the demo
    // persona's; the code page names it.
    startEmailSignup(email.trim());
    router.push({ pathname: "/verify-code", params: { mode: "email" } });
  };

  // A social sign-in creates the account without a code. After onboarding it
  // ends as the code does: the answers are written and «Du er inne» lists
  // them before the map. It went straight to the map and wrote nothing (phone
  // walk 2026-12-23).
  const social = () => {
    const nextHref = markAccountCreated();
    if (nextHref === "/map" && completeOnboarding()) {
      setGuestMode(false);
      resetTo("/onboarding-done" as Href);
    } else if (nextHref === "/map") startSession();
    else resetTo(nextHref);
  };

  const toggleShow = () => {
    const next = !show;
    setShow(next);
    AccessibilityInfo.announceForAccessibility(
      next ? "Passordet vises." : "Passordet er skjult.", // [F]
    );
  };

  return (
    <Screen edges={["top"]}>
      <KeyboardAvoider>
        {/* pt-1 puts the wordmark at Logg inn's height. */}
        <View className="flex-row items-center px-2 pt-1">
          <View className="w-11">
            {/* Shown on every entry, not only after onboarding: iOS has no
                system back (HIG review NAV-02, 0834). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tilbake"
              onPress={onboarded ? back : leaveSignIn}
              hitSlop={8}
              className="h-target w-target items-center justify-center"
            >
              <Icon name={BACK_ICON} />
            </Pressable>
          </View>
          <View className="flex-1 items-center">
            {/* The wordmark alone on the sign-in pages (user 2026-12-24). */}
            <LogoWordmark height={22} />
          </View>
          <View className="w-11" />
        </View>
        {onboarded ? (
          <View className="pb-2 pt-1">
            <SignupBar at="reg" />
          </View>
        ) : null}
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          // The gutter, so the fields line up with «Opprett konto» in the
          // footer (layout review 2026-12-24).
          contentContainerClassName="gap-4 px-gutter pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        >
          {photoH > 0 ? (
            <Image
              source={PHOTO}
              placeholder={PHOTO_PREVIEW}
              contentFit="cover"
              contentPosition={{ left: "50%", top: "58%" }}
              className="w-full rounded-md"
              style={{ height: photoH, borderRadius: 14 }}
              accessible={false}
              accessibilityIgnoresInvertColors
            />
          ) : null}
          <View
            className="gap-4"
            onLayout={(e) => {
              setFormH(e.nativeEvent.layout.height);
              setFormY(e.nativeEvent.layout.y);
            }}
          >
            <View className="gap-2">
              <Text
                variant="display"
                accessibilityRole="header"
                accessibilityLabel={
                  forBusiness
                    ? businessTitle
                    : onboarded
                      ? "Lag kontoen din"
                      : "Bli med i ThirdPlace"
                }
              >
                {forBusiness
                  ? businessTitle
                  : onboarded
                    ? first
                      ? `Nesten inne, ${first}` // [F]
                      : "Nesten inne" // [F]
                    : "Bli med i ThirdPlace"}
              </Text>
              <Text variant="body" tone="muted">
                {forBusiness
                  ? business?.enterprise
                    ? "Med kontoen styrer du organisasjonen i ThirdPlace." // [F]
                    : "Med kontoen styrer du bedriften i ThirdPlace." // [F]
                  : onboarded
                    ? "Lag en konto, så kan du bli med i grupper og chatte med folk." // [F]
                    : "Finn folk og steder i byen din."}
              </Text>
            </View>
            <Input
              inputRef={emailRef}
              label="E-postadresse"
              placeholder="navn@epost.no"
              type="email"
              maxLength={EMAIL_MAX}
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (emailErr) setEmailErr("");
              }}
              onFocus={() => setFocused("email")}
              onBlur={() => {
                setFocused(null);
                setEmailErr(checkEmail(email, false));
              }}
              returnKeyType="next"
              onSubmitEditing={() => pwRef.current?.focus()}
              error={emailErr || undefined}
              errorIcon
            />
            <View onLayout={(e) => setPwY(e.nativeEvent.layout.y)}>
              <Input
                inputRef={pwRef}
                label="Passord"
                type="newPassword"
                maxLength={PASSWORD_MAX}
                secureTextEntry={!show}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (pwErr) setPwErr("");
                }}
                onFocus={() => setFocused("pw")}
                onBlur={() => {
                  setFocused(null);
                  setPwErr(checkPw(password, false));
                }}
                returnKeyType="done"
                onSubmitEditing={create}
                error={pwErr || undefined}
                errorIcon
                helper="Minst 8 tegn"
                helperTone={password.length >= PW_MIN ? "success" : "muted"}
                trailing={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={show ? "Skjul passord" : "Vis passord"} // [F]
                    onPress={toggleShow}
                    className="h-14 justify-center px-4"
                  >
                    <Text variant="label">
                      {show ? "Skjul" : "Vis"}
                      {/* [F] */}
                    </Text>
                  </Pressable>
                }
              />
            </View>
          </View>
          <SocialAuthButtons verb="Fortsett med" onContinue={social} grid />
        </ScrollView>
        <StickyFooter safeBottom surface>
          {/* BLOCKED: the terms and privacy texts do not exist yet (F36), so
              the line names them without links to empty pages. It stays with
              the keyboard up, over the button it belongs to (audit 0683). */}
          <Text variant="caption" tone="muted" className="text-center">
            Ved å opprette konto godtar du vilkårene og personvernerklæringen
            vår.
            {/* [F] */}
          </Text>
          <Button label="Opprett konto" variant="ember" onPress={create} />
          {/* Pinned under the button, as on Logg inn (layout review
              2026-12-24); it gives way while typing, the button stays. */}
          {kb ? null : (
            <View className="flex-row flex-wrap items-center justify-center">
              <Text variant="label" weight="regular" tone="muted">
                Allerede medlem?{" "}
              </Text>
              <Link href="/login" replace asChild>
                <Pressable
                  accessibilityRole="link"
                  hitSlop={LINK_SLOP}
                  // A 44 pt tall target of its own, not only the slop (walk
                  // 2026-12-12 S7). A style, not min-h-target: NativeWind's height
                  // steps use a 14 px rem (38.5 pt), and under Link asChild the
                  // className was dropped (emulator check 0743).
                  style={LINK_TARGET}
                >
                  <Text variant="label" tone="ember">
                    Logg inn
                  </Text>
                </Pressable>
              </Link>
            </View>
          )}
        </StickyFooter>
      </KeyboardAvoider>
    </Screen>
  );
}
