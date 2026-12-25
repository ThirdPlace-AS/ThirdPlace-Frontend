// "Ny chat" (PDF p10): Navn, Type (Åpen / Lukket / Kun invitasjon) and
// members. A page since Phase 12 H4c (a form over several fields); the
// people picker stays a sheet. "Opprett chat" puts the chat at the top of
// the list (createChat, in memory) and confirms in product voice
// (BLOCKED_CONTRACT_GAP: no chat creation contract).
// One person picked is a direct message (founder 2026-12-25, controls review
// #78): Medlemmer comes first, like a message app's «Til», and with exactly
// one person Navn and Type step aside (a DM has neither; what was typed
// stays for when a second person joins) and the button opens the thread
// with them, the one they already have if there is one (directChatFor).
import { useState } from "react";
import { router, type Href } from "expo-router";
import { View } from "react-native";

import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";
import { UserSearch } from "@/components/pickers/Pickers";
import { showToast } from "@/components/Toast";
import {
  FormPage,
  Icon,
  Pressable as UIPressable,
  Text,
  Button,
  ChipGroup,
  Input,
} from "@/components/ui";
import { confirmToast } from "@/copy";
import { CHAT_ACCESS_LABEL, type MockChatAccess } from "@/fixtures";
import { createChat, directChatFor } from "@/fixtures/created";
import { touchChat } from "@/lib/chatThreads";
import { goBackOr } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/useConfirmLeave";

// A member chip is about 36 pt tall; 4 pt above and below make 44 (HIG
// review CREATE-06), and wrapped rows sit 8 pt apart, so the areas only meet.
const MEMBER_SLOP = { top: 4, bottom: 4 } as const;
// What is missing, said under the button and on the field (HIG review
// CREATE-07), as the Legg til wizard does.
const NAME_HINT = "Gi chatten et navn.";
const ACCESS_OPTIONS = Object.keys(CHAT_ACCESS_LABEL) as MockChatAccess[];

const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? full;

export default function NewChatScreen() {
  const [name, setName] = useState("");
  const [access, setAccess] = useState<MockChatAccess>("open");
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [search, setSearch] = useState(false);
  const [tried, setTried] = useState(false);
  const direct = members.length === 1 ? members[0]! : null;
  const missing = !direct && name.trim().length === 0;
  // A name, another type or a member is input worth asking about before it
  // goes (HIG review CREATE-05, 0846; back, Android back and the iOS swipe).
  const leave = useConfirmLeave(
    name.trim().length > 0 || access !== "open" || members.length > 0,
  );
  return (
    <FormPage
      title="Ny chat"
      footer={
        <View className="gap-2">
          <Button
            label={
              direct ? `Skriv til ${firstName(direct.name)}` : "Opprett chat"
            }
            variant="ink"
            softDisabled={missing}
            accessibilityHint={missing ? NAME_HINT : undefined}
            onPress={() => {
              if (direct) {
                const id = directChatFor(direct);
                touchChat(id);
                leave.allowLeave();
                // The finished form gives way to the thread, so back from
                // it goes to the chat list, not to this form.
                router.replace(`/chat/${id}` as Href);
                return;
              }
              if (missing) {
                setTried(true);
                return;
              }
              const id = createChat({
                name,
                access,
                memberIds: members.map((m) => m.id),
              });
              touchChat(id);
              leave.allowLeave();
              goBackOr("/chat");
              showToast(confirmToast.chatCreated);
            }}
          />
          {missing && !tried ? (
            <Text variant="caption" tone="muted" className="text-center">
              {NAME_HINT}
            </Text>
          ) : null}
        </View>
      }
    >
      <View className="gap-2">
        <Text variant="label">Medlemmer</Text>
        {members.length ? (
          // One chip per member; a tap takes a wrong pick out again (HIG
          // review CREATE-06, 0846: the plain "Anna, Per" line could not).
          <View className="flex-row flex-wrap gap-2">
            {members.map((m) => (
              <UIPressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`Fjern ${m.name}`}
                hitSlop={MEMBER_SLOP}
                onPress={() =>
                  setMembers((list) => list.filter((x) => x.id !== m.id))
                }
                contentClassName="flex-row items-center gap-2 rounded-full border border-edge bg-surfaceMuted px-3 py-2"
              >
                <Text variant="caption" weight="semibold">
                  {m.name}
                </Text>
                <Icon name="close" size="sm" tone="muted" />
              </UIPressable>
            ))}
          </View>
        ) : null}
        <UIPressable
          accessibilityRole="button"
          onPress={() => setSearch(true)}
          className="self-start"
          contentClassName="flex-row items-center gap-2 rounded-full border border-line bg-surface px-3 py-2"
          press="card"
        >
          <Icon name="person-add-outline" size="sm" tone="ink" />
          <Text variant="label" weight="medium">
            Legg til
          </Text>
        </UIPressable>
        {direct ? (
          <Text variant="caption" tone="muted">
            Én person blir en direkte melding. Legg til flere for en gruppechat.
          </Text>
        ) : null}
      </View>
      {direct ? null : (
        <>
          <Input
            label="Navn"
            clearable
            placeholder="F.eks. «Løpegjengen på Løkka»"
            value={name}
            onChangeText={setName}
            maxLength={50}
            error={tried && missing ? NAME_HINT : undefined}
          />
          <View className="gap-2">
            <Text variant="label" importantForAccessibility="no">
              Type
            </Text>
            {/* One of three: a radio group (controls review 2026-12-24 item 112). */}
            <ChipGroup
              label="Type"
              options={ACCESS_OPTIONS.map((a) => CHAT_ACCESS_LABEL[a])}
              value={CHAT_ACCESS_LABEL[access]}
              onChange={(label) => {
                const next = ACCESS_OPTIONS.find(
                  (a) => CHAT_ACCESS_LABEL[a] === label,
                );
                if (next) setAccess(next);
              }}
            />
          </View>
        </>
      )}
      {search ? (
        <UserSearch
          initial={members.map((m) => m.id)}
          onDone={(picked) =>
            setMembers(picked.map((p) => ({ id: p.id, name: p.name })))
          }
          onClose={() => setSearch(false)}
        />
      ) : null}
      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}
