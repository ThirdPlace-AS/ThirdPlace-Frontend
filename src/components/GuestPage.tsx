import { type ReactNode } from "react";
import { ScrollView, View } from "react-native";

import {
  Illustration,
  type IllustrationName,
} from "@/components/illustrations/Illustration";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { Button, Header, Screen, Text } from "@/components/ui";
import { resetTo } from "@/lib/navigation";
import { rememberSignInReturn } from "@/lib/signInReturn";

/**
 * An account-only page (review 2026-11-18, IJ2/IJ22/F-04): a guest, or the
 * app after Logg ut, sees the page's title, a short lock note and "Logg
 * inn", never the demo account's plans, chats or notices. Visual only, like
 * GuestLock: no authorization exists (BLOCKED_CONTRACT_GAP). Which screens
 * a guest may see is founder question A-Q3; these are the personal ones.
 * The lock shows a scene for the kind of page (user 2026-11-29, 0608: "Add
 * illustrations to the pages that the guest users can't access"), laid out
 * by LockedState. Logg inn and Opprett konto sit on the page itself (walk 4
 * 2026-12-25 #41: Logg inn opened a sheet that asked the same two again),
 * each straight to its auth page, landing back here when it ends.
 */
export function GuestPage({
  title,
  message,
  tab = false,
  illustration = "guestKey",
  children,
}: {
  title: string;
  /** The lock note, e.g. "Logg inn for å se planene dine." */
  message: string;
  /** What the page is for, e.g. "se planene dine". Unused since the
   *  sign-in sheet went (the buttons sit on the page); kept so the 40
   *  callers need no change. */
  action?: string;
  /** A tab (Chat): the large tab header, no back. */
  tab?: boolean;
  /** The scene above the note; a key on its hook by default. */
  illustration?: IllustrationName;
  /** The signed-in page. */
  children: ReactNode;
}) {
  const { isGuest } = useGuestMode();
  if (!isGuest) return <>{children}</>;
  const body = (
    <LockedState
      illustration={illustration}
      title={message}
      onSignIn={() => goToAuth("/login")}
      onCreateAccount={() => goToAuth("/register")}
    />
  );
  // A tab (Chat) keeps the large tab header, as the guest Profil tab does;
  // a page has the usual back header. Either way the body fills the rest.
  return (
    <Screen edges={tab ? ["top"] : ["top", "bottom"]}>
      {tab ? null : <Header title={title} />}
      <ScrollView contentContainerClassName="grow px-gutter pb-6">
        {tab ? <Header title={title} size="large" inset={false} /> : null}
        {body}
      </ScrollView>
    </Screen>
  );
}

// To an auth page, remembering this spot to land on afterwards (resetTo, as
// the sign-in sheet did: back cannot return to the locked page).
function goToAuth(href: "/login" | "/register") {
  rememberSignInReturn();
  resetTo(href);
}

/**
 * The locked state (user 2026-11-29, 0610: "The locked pages need a better
 * layout to use the whole page better"): the scene, the note and Logg inn,
 * centred in the space below the header, with a large scene and a
 * full-width button. Used by GuestPage and the guest Profil tab. The Profil
 * tab also offers «Opprett konto» under Logg inn (onboarding review
 * 2026-11-29, 0641: its note asks for an account).
 */
export function LockedState({
  illustration,
  title,
  message,
  onSignIn,
  onCreateAccount,
}: {
  illustration: IllustrationName;
  /** The lock note (GuestPage) or its first sentence (Profil). */
  title: string;
  /** The rest of a longer note, muted under the title. */
  message?: string;
  onSignIn: () => void;
  /** Adds «Opprett konto» under Logg inn. */
  onCreateAccount?: () => void;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-8 py-8">
      <Illustration name={illustration} width={240} />
      <View className="max-w-xs items-center gap-2">
        <Text
          variant="title"
          className="text-center"
          accessibilityRole="header"
        >
          {title}
        </Text>
        {message ? (
          <Text variant="body" tone="muted" className="text-center">
            {message}
          </Text>
        ) : null}
      </View>
      <View className="w-full gap-3">
        {/* The brand gradient, as Logg inn on the login page (HIG review
            PHONE-18: the main action in the brand colour). */}
        <Button label="Logg inn" variant="ember" fullWidth onPress={onSignIn} />
        {onCreateAccount ? (
          <Button
            label="Opprett konto"
            variant="secondary"
            fullWidth
            onPress={onCreateAccount}
          />
        ) : null}
      </View>
    </View>
  );
}
