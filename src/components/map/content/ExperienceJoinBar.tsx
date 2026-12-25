import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import {
  LeaveSheet,
  PaySheet,
  WaitlistSheet,
} from "@/components/actions/ActionSheets";
import { SessionPicker } from "@/components/experience/ExperienceSections";
import { JoinedSheet } from "@/components/experience/JoinedSheet";
import { SignInPrompt } from "@/components/SignInPrompt";
import {
  Text,
  Button,
  LINK_SLOP,
  Pressable as UIPressable,
  useLargeText,
} from "@/components/ui";
import { chatForExperience, experienceById } from "@/fixtures";
import { isHostedByMe } from "@/fixtures/created";
import { goingLabel } from "@/lib/going";
import { joinChat } from "@/lib/joinedChats";
import { consumeMapAccept } from "@/lib/inviteParam";
import { presentation } from "@/theme/motion";

import { seatsAt, useJoinSession } from "../../experience/joinedActions";

import { useExperienceJoin } from "../hooks/useExperienceJoin";
import { useGoing } from "../hooks/useGoing";
import { useGuestMode } from "../hooks/useGuestMode";

// Pinned action bar of the experience detail sheet (PDF p6), the reference
// video's floating card: price or "Gratis", the picked time (or the next
// one) and its places left on the left, the pink join pill on the right.
// Join / waitlist / leave act on the picked time; they are local demo state
// only (BLOCKED_CONTRACT_GAP); guests get the sign-in prompt.
// Phase 16's faces of who is going sat above it until 0614 (one row, as
// in the Airbnb app); Se deltakere shows them.
// 0464: the host of an experience they published sees "Administrer" (the
// host view) instead of Bli med; onManage opens it where the bar sits.
export function ExperienceJoinBar({
  id,
  onManage,
  acceptInvite = false,
}: {
  id: string;
  onManage?: () => void;
  /** Godta on a Varsler invite (walk 4, 2026-12-25): answer it once on
   *  arrival, as a press on the primary button would. */
  acceptInvite?: boolean;
}) {
  const experience = experienceById(id);
  const [user, setUser] = useExperienceJoin(
    id,
    experience?.status === "joined" ? "joined" : "none",
  );
  const { isGuest } = useGuestMode();
  const going = useGoing(id);
  // At large text the facts and the button stack (HIG review PHONE-02,
  // 0837), as on the place's chat card.
  const large = useLargeText();
  const [promptOpen, setPromptOpen] = useState(false);
  const { session, sessions, now, when } = useJoinSession(experience);
  // The time line opens «Velg tidspunkt» (controls review 2026-12-24, item 44).
  const [timesOpen, setTimesOpen] = useState(false);
  // PDF p23: leaving, paying and joining the waitlist confirm in a sheet.
  // Phase 18: "Du er med" after joining (screen benchmark).
  const [confirm, setConfirm] = useState<
    "leave" | "leaveWaitlist" | "waitlist" | "pay" | "joined" | null
  >(null);
  // Godta: once, after the page has arrived (a sheet opened during the push
  // waits behind it). Only from no answer yet; a host, a cancelled date or a
  // viewer already in or on the waiting list sees the page as it is. A guest
  // never gets here (Varsler is locked), but would get the sign-in prompt.
  const accepted = useRef(false);
  const latest = useRef({ experience, user, isGuest, session, setUser });
  useEffect(() => {
    latest.current = { experience, user, isGuest, session, setUser };
  });
  useEffect(() => {
    if (!acceptInvite || accepted.current) return;
    accepted.current = true;
    const timer = setTimeout(() => {
      // On the map the ask lives in a store: answered once, a remount of the
      // card (down to the middle and up again) asks nothing. Cleared here,
      // not before the wait: the prop turning false would cancel this timer.
      consumeMapAccept();
      const now = latest.current;
      const exp = now.experience;
      if (!exp || now.user !== "none" || isHostedByMe(id)) return;
      if (exp.status === "cancelled") return;
      if (now.isGuest) return setPromptOpen(true);
      if (seatsAt(exp, now.session, false).left <= 0)
        return setConfirm("waitlist");
      if (exp.priceNok) return setConfirm("pay");
      setConfirm("joined");
      setTimeout(() => now.setUser("joined"), presentation.enter);
    }, presentation.enter + 200);
    return () => clearTimeout(timer);
  }, [acceptInvite, id]);
  if (!experience) return null;

  const gated = (run: () => void) => () =>
    isGuest ? setPromptOpen(true) : run();
  // «Du er med» first, the join once it has slid up (flow review 2026-12-22,
  // F5): the whole page listens to the join, and re-rendering it in the same
  // commit held the sheet back ~0.6 s after the press. The page behind the
  // scrim catches up while the sheet rests; a store write, so it lands even
  // if the page has closed by then.
  const join = () => {
    setConfirm("joined");
    setTimeout(() => setUser("joined"), presentation.enter);
  };
  // The date and time stay one unit on the card (walk 4, 2026-12-25: «søn.
  // 27. / des. 18.00» broke inside the date): non-breaking spaces, and the
  // line shrinks a little rather than wrap. The spoken label keeps `when`.
  const whenShown = when.replace(/ /g, "\u00A0");
  // Places left at the picked time (the viewer's own seat counts once joined).
  const { left } = seatsAt(experience, session, user === "joined");
  const hosting = isHostedByMe(id);
  const canPickTime = sessions.length > 0 && experience.status !== "cancelled";
  const chat = chatForExperience(id);
  const primary = (() => {
    if (hosting)
      return { label: "Administrer", action: onManage, disabled: !onManage };
    // PR-03: once joined, the card leads to the chat and Forlat sits in the
    // page's «Du er med» card; without a chat it stays here.
    if (user === "joined")
      return chat
        ? {
            label: "Til samtalen",
            // The chosen chat joins it (J2; spec §12: its own step).
            action: () => {
              joinChat(chat.id);
              router.push(`/chat/${chat.id}` as Href);
            },
          }
        : { label: "Forlat", action: () => setConfirm("leave") };
    // Leaving the waiting list asks first, as leaving does (sheets review
    // 2026-12-24: it left at once).
    if (user === "waitlisted")
      return {
        label: "Meld av venteliste",
        action: () => setConfirm("leaveWaitlist"),
      };
    if (experience.status === "cancelled")
      return { label: "Avlyst", action: undefined, disabled: true };
    if (left <= 0)
      return {
        label: "Meld på venteliste",
        action: gated(() => setConfirm("waitlist")),
      };
    if (experience.priceNok)
      return { label: "Bli med", action: gated(() => setConfirm("pay")) };
    return { label: "Bli med", action: gated(join) };
  })();

  return (
    // One row, as in the Airbnb app (user 2026-11-29, 0614: "Fix all"):
    // price, the time and its places left on the left, the pill on the
    // right. The faces of who is going moved off the bar; they stay in Se
    // deltakere, and a screen reader still hears the count here.
    <View>
      <View className={large ? "gap-3" : "flex-row items-center gap-3"}>
        <View
          className={large ? undefined : "flex-1"}
          accessible
          // One stop for a screen reader: activating it opens the times.
          accessibilityRole={canPickTime ? "button" : undefined}
          accessibilityHint={
            canPickTime ? "Velg et annet tidspunkt" : undefined
          }
          accessibilityActions={
            canPickTime ? [{ name: "activate", label: "Velg tidspunkt" }] : []
          }
          onAccessibilityAction={(e) => {
            if (canPickTime && e.nativeEvent.actionName === "activate")
              setTimesOpen(true);
          }}
          accessibilityLabel={[
            experience.priceNok ? `${experience.priceNok} kr` : "Gratis",
            user === "joined"
              ? `Du er påmeldt, ${when}`
              : user === "waitlisted"
                ? `Venteliste, ${when}`
                : when,
            goingLabel(going.count),
            user === "none" ? (left > 0 ? `${left} igjen` : "Fullt") : "",
          ]
            .filter(Boolean)
            .join(", ")}
        >
          <Text variant="title" numberOfLines={1}>
            {experience.priceNok ? `${experience.priceNok} kr` : "Gratis"}
          </Text>
          {/* Two lines stay for the longer joined and waitlist texts
              (0461); the places left get their own line (0557: beside the
              date they wrapped on a 360 dp phone). */}
          {canPickTime ? (
            <UIPressable
              onPress={() => setTimesOpen(true)}
              hitSlop={LINK_SLOP}
              className="self-start"
            >
              {/* Waitlisted: «Venteliste ·» may take a line of its own,
                  the date and time stay together on the next. */}
              <Text
                variant="caption"
                weight="semibold"
                numberOfLines={user === "waitlisted" ? 2 : 1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {/* Joined: the date only; «Du er med» above and the
                    ink «Til samtalen» say you are in, the a11y label
                    still does (phone walk 2026-12-24: it wrapped). */}
                {user === "waitlisted"
                  ? `Venteliste · ${whenShown}`
                  : whenShown}
              </Text>
            </UIPressable>
          ) : (
            // A cancelled time keeps its date whole; with no session the
            // listing's own text may run long and wraps as before.
            <Text
              variant="caption"
              tone="muted"
              numberOfLines={2}
              adjustsFontSizeToFit={session !== undefined}
              minimumFontScale={0.85}
            >
              {session ? whenShown : when}
            </Text>
          )}
          {user === "none" ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {left > 0 ? `${left} igjen` : "Fullt"}
            </Text>
          ) : null}
        </View>
        <View style={large ? undefined : { minWidth: 150 }}>
          <Button
            label={primary.label}
            rounded="full"
            variant={
              hosting
                ? "secondary"
                : user === "none"
                  ? "ember"
                  : user === "joined" && chat
                    ? "ink"
                    : "secondary"
            }
            disabled={primary.disabled}
            onPress={primary.action}
          />
        </View>

        {confirm === "leave" ? (
          <LeaveSheet
            title={`Vil du forlate «${experience.title}»?`}
            onClose={() => setConfirm(null)}
            onConfirm={() => setUser("none")}
          />
        ) : null}
        {confirm === "leaveWaitlist" ? (
          <LeaveSheet
            title="Meld av ventelisten?"
            confirmLabel="Meld av"
            onClose={() => setConfirm(null)}
            onConfirm={() => setUser("none")}
          />
        ) : null}
        {confirm === "pay" && experience.priceNok ? (
          <PaySheet
            title={experience.title}
            when={when}
            priceNok={experience.priceNok}
            onClose={() => setConfirm(null)}
            onJoined={() => {
              setUser("joined");
              // After the pay sheet has gone (one Modal at a time).
              setTimeout(() => setConfirm("joined"), presentation.afterExit);
            }}
          />
        ) : null}
        {confirm === "joined" ? (
          <JoinedSheet
            experience={experience}
            session={session}
            when={when}
            onClose={() => setConfirm(null)}
          />
        ) : null}
        {confirm === "waitlist" ? (
          <WaitlistSheet
            onClose={() => setConfirm(null)}
            onConfirm={() => setUser("waitlisted")}
          />
        ) : null}
        <SessionPicker
          exp={experience}
          sessions={sessions}
          now={now}
          visible={timesOpen}
          initial={session?.id ?? null}
          onClose={() => setTimesOpen(false)}
        />
        <SignInPrompt
          visible={promptOpen}
          onClose={() => setPromptOpen(false)}
          // "Du må ha en konto for å …": the button's words, except where
          // they don't follow "for å" ("meld på venteliste").
          action={
            primary.label === "Meld på venteliste"
              ? "melde deg på ventelisten"
              : primary.label.toLowerCase()
          }
        />
      </View>
    </View>
  );
}
