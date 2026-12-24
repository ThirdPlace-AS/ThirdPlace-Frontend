import { resetExperienceJoins } from "@/components/map/hooks/useExperienceJoin";
import { setGuestMode } from "@/components/map/hooks/useGuestMode";
import { resetCreated } from "@/fixtures/created";
import { resetAccountContact, signInEmail } from "@/lib/accountContact";
import { resetActiveAccount } from "@/lib/activeAccount";
import { resetBlocked } from "@/lib/blocked";
import { resetCollabDeal } from "@/lib/collabDeal";
import { resetFollowing } from "@/lib/following";
import { resetMyProfile } from "@/lib/myProfile";
import { parkNewAccount, resetNewAccount } from "@/lib/newAccount";
import { resetChatDrafts } from "@/lib/chatDrafts";
import { resetThreads } from "@/lib/chatThreads";
import { resetJoinedChats } from "@/lib/joinedChats";
import { resetNotificationReads } from "@/hooks/useNotificationReads";
import { resetMyRatings } from "@/lib/myRatings";
import { resetTo } from "@/lib/navigation";
import { releaseLeaveGuards, restoreLeaveGuards } from "@/lib/useConfirmLeave";
import { resetNotificationPrefs } from "@/lib/notificationPrefs";
import { resetPinnedChats } from "@/lib/pinnedChats";
import { resetPreferences } from "@/lib/preferences";
import { resetPrivacyPrefs } from "@/lib/privacyPrefs";
import { cancelReminders } from "@/lib/reminders";
import { forgetSignInReturn } from "@/lib/signInReturn";
import { resetSignupProgress } from "@/lib/signupProgress";
import { resetTwoFactor } from "@/lib/twoFactor";
import { resetComplaint } from "@/features/system/complaint";
import { clearAddDraft } from "@/features/add/draftStore";

// Long enough for the stack under Welcome to unmount before pages guard
// again.
const GUARDS_BACK_MS = 1000;

/**
 * Logg ut (and Slett konto, which ends the session the same way): a new
 * sign-up starts from the beginning and the next account starts from its own
 * profile, preferences and block list; back can't return to a signed-in
 * screen (resetTo).
 */
export function signOut() {
  // Pages with unsaved input no longer hold the session open; the stack is
  // reset on the next tick, once they have let go (phone check 2026-12-24).
  releaseLeaveGuards();
  // A new account is kept for a Logg inn with its e-mail later this session
  // (R1, phone review 2026-12-15), before anything below resets it.
  // The address saved on Kontoinformasjon, else the one typed at sign-up.
  parkNewAccount(signInEmail());
  resetAccountContact();
  resetSignupProgress();
  // The next sign-in is a returning person until a new account is made
  // (0637), with the demo follows and notices back.
  resetNewAccount();
  resetFollowing();
  resetComplaint();
  resetNotificationReads();
  resetMyProfile();
  resetActiveAccount();
  resetPreferences();
  resetBlocked();
  resetPrivacyPrefs();
  resetNotificationPrefs();
  resetPinnedChats();
  resetTwoFactor();
  resetMyRatings();
  resetCollabDeal();
  // Joins, joined chats and sent messages are the account's too (R1): the
  // next account starts without them.
  resetExperienceJoins();
  resetJoinedChats();
  resetThreads();
  resetChatDrafts();
  // What this account published leaves with it (0464: a new sign-in still
  // owned it and saw Administrer).
  resetCreated();
  // Legg til’s saved draft is the account’s too: it came back after Logg ut
  // and a new sign-in (phone check 2026-12-24).
  clearAddDraft();
  forgetSignInReturn();
  // This account's reminders leave the phone with it (D4).
  void cancelReminders();
  // The session ends here (IJ1, review 2026-11-18): until Welcome's choice,
  // the app is a guest, so a deep link to a signed-in screen (profile,
  // plans, chats) shows its guest state, not the last account.
  setGuestMode(true);
  setTimeout(() => {
    resetTo("/welcome");
    setTimeout(restoreLeaveGuards, GUARDS_BACK_MS);
  }, 0);
}
