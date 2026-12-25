import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { FlatList, Share, View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  ChipGroup,
  Divider,
  Icon,
  IconDisc,
  Input,
  ListRow,
  Pressable as UIPressable,
  SearchBar,
  Sheet,
  SheetActions,
  StarInput,
  Text,
} from "@/components/ui";
import { showToastAfterSheet } from "@/components/Toast";
import { blockedToast, confirmToast } from "@/copy";
import { blockPerson } from "@/lib/blocked";
import {
  sendMessage,
  useThreads,
  withLastSent,
  byLastSent,
} from "@/lib/chatThreads";
import { copyLink } from "@/lib/clipboard";
import { foldNb } from "@/lib/foldNb";
import { chatIcon, chatPicture } from "@/features/chat/chatPicture";
import { isMember, useJoinedChats } from "@/lib/joinedChats";
import { chats } from "@/fixtures";
import { presentation } from "@/theme";

// Shared action sheets, per the design (PDF p23): Del, Rapporter, Blokkere,
// Forlate opplevelsen, Bli med på ventelisten. BLOCKED_CONTRACT_GAP: no share
// link, moderation, block, attendance or waitlist contract exists; each
// confirm closes the sheet with a product confirmation (founder decision
// 2026-11-06). Mount each sheet only while open so its local state never
// leaks between uses.

type Base = { onClose: () => void };

// Del (p23): the item, then DM / Kopier / Mer. «DM» opens a list of your
// chats inside the sheet and puts the link in the one you pick (HIG review
// PAGES-02, 0835: it used to say «Delt i en melding» with nothing sent);
// «Kopier» copies through the clipboard or, without one, opens the system
// share sheet. Controls review 2026-12-24 items 28 and 93: a tap on a chat only
// picks it, «Send» sends (one tap used to post, so a slip of the finger
// landed in a group), with a search over your chats and their own pictures.
export function ShareSheet({
  title,
  slug,
  onClose,
}: Base & { title: string; slug: string }) {
  const [step, setStep] = useState<"main" | "dm">("main");
  const link = `thirdplace.app/${slug}`;
  const actions: { label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { label: "DM", icon: "chatbubble-outline" },
    { label: "Kopier", icon: "copy-outline" },
    { label: "Mer", icon: "share-outline" },
  ];
  if (step === "dm")
    return (
      <Sheet
        visible
        onClose={onClose}
        title="Send til"
        onBack={() => setStep("main")}
        fullHeight
      >
        {(close) => (
          <ShareToChat
            onSend={(chatId) => {
              sendMessage(chatId, `${title}: ${link}`);
              close();
              showToastAfterSheet(confirmToast.sharedInMessage);
            }}
          />
        )}
      </Sheet>
    );
  return (
    <Sheet visible onClose={onClose} title="Del">
      {(close) => (
        <View className="gap-4">
          <Card className="gap-1" padding="compact">
            <Text variant="label">{title}</Text>
            <Text variant="caption" tone="muted">
              thirdplace.app/{slug}
            </Text>
          </Card>
          <View className="flex-row gap-6">
            {actions.map((a) => (
              <UIPressable
                key={a.label}
                accessibilityRole="button"
                onPress={() => {
                  if (a.label === "DM") {
                    setStep("dm");
                    return;
                  }
                  close();
                  if (a.label === "Kopier") {
                    void copyLink(link, true);
                    return;
                  }
                  // The system share sheet, with the item link.
                  setTimeout(
                    () => void Share.share({ message: link }),
                    presentation.afterExit,
                  );
                }}
                contentClassName="items-center gap-1"
              >
                <IconDisc size="lg">
                  <Icon name={a.icon} size="md" tone="ink" />
                </IconDisc>
                <Text variant="caption">{a.label}</Text>
              </UIPressable>
            ))}
          </View>
        </View>
      )}
    </Sheet>
  );
}

// Your chats, the one you wrote in last first (as the Chat tab lists them):
// a search on top, one chat picked at a time, «Send» pinned at the foot.
function ShareToChat({ onSend }: { onSend: (chatId: string) => void }) {
  const joined = useJoinedChats();
  const threads = useThreads();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const mine = byLastSent(
    chats
      .filter((c) => c.status === "active" && isMember(c, joined))
      .map((c) => withLastSent(c, threads)),
    threads,
  );
  if (mine.length === 0)
    return (
      <Text variant="body" tone="muted" className="py-6 text-center">
        Du har ingen chatter ennå.
      </Text>
    );
  const needle = foldNb(q.trim());
  const shown = needle
    ? mine.filter((c) => foldNb(c.name).includes(needle))
    : mine;
  const pickedChat = mine.find((c) => c.id === picked);
  return (
    // No bottom padding of its own: the full-height sheet pads its foot
    // (sheets review 2026-12-24: «Send» sat 16 px high).
    <View className="flex-1 gap-3">
      <SearchBar
        size="sm"
        value={q}
        onChangeText={setQ}
        placeholder="Søk i chattene dine"
        accessibilityLabel="Søk i chattene dine"
      />
      <FlatList
        data={shown}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        accessibilityRole="radiogroup"
        accessibilityLabel="Send til"
        // Hairlines between the rows, as every pick list (Velg sted,
        // Søk brukere).
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={
          <Text variant="body" tone="muted" className="py-6 text-center">
            Ingen chatter matcher «{q.trim()}».
          </Text>
        }
        renderItem={({ item: c }) => (
          <ListRow
            variant="sheet"
            title={c.name}
            selected={picked === c.id}
            onPress={() => setPicked(c.id)}
            leading={
              <Avatar
                name={c.name}
                initials={c.initials}
                source={chatPicture(c)}
                icon={chatIcon(c)}
                size="md"
                decorative
              />
            }
          />
        )}
      />
      <View className="border-t border-line bg-background pt-3">
        <Button
          label={pickedChat ? `Send til ${pickedChat.name}` : "Send"}
          variant="ink"
          disabled={!pickedChat}
          onPress={() => {
            if (pickedChat) onSend(pickedChat.id);
          }}
        />
      </View>
    </View>
  );
}

// Long-press on a card or row (Phase 18, screen benchmark: iOS context
// menus, WhatsApp): the item's quick actions without opening it. Only the
// actions passed in show. Each closes this sheet first; anything that opens
// another sheet or leaves the screen waits for the close (Modal swap rule).
export type ItemAction = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  /** Opens another sheet or navigates: run after this sheet has closed. */
  afterClose?: boolean;
  /** Blocks, removes or leaves something: red, and listed last (HIG review
   *  PAGES-04, 0849). */
  destructive?: boolean;
};

/** The actions with the destructive ones last, each group in the order
 *  given. */
export function destructiveLast(actions: ItemAction[]): ItemAction[] {
  return [
    ...actions.filter((a) => !a.destructive),
    ...actions.filter((a) => a.destructive),
  ];
}

export function ItemActionsSheet({
  title,
  subtitle,
  actions,
  onClose,
}: Base & { title: string; subtitle?: string; actions: ItemAction[] }) {
  const ordered = destructiveLast(actions);
  const firstDanger = ordered.findIndex((a) => a.destructive);
  return (
    <Sheet visible onClose={onClose} title={title} description={subtitle}>
      {(close) => (
        <View>
          {ordered.map((a, i) => (
            <View key={a.label}>
              {/* The destructive group sits apart from the rest (sheets
                  review 2026-12-24). */}
              {i === firstDanger && i > 0 ? <Divider /> : null}
              <ListRow
                variant="sheet"
                title={a.label}
                danger={a.destructive}
                chevron={false}
                onPress={() => {
                  close();
                  if (a.afterClose)
                    setTimeout(a.onPress, presentation.afterExit);
                  else a.onPress();
                }}
                leading={
                  <IconDisc>
                    <Icon
                      name={a.icon}
                      size="md"
                      tone={a.destructive ? "danger" : "ink"}
                    />
                  </IconDisc>
                }
              />
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}

const REASONS = [
  "Upassende innhold",
  "Spam eller svindel",
  "Trakassering",
  "Falsk informasjon",
  "Annet",
] as const;

// The free text under «Annet».
const OTHER = "Annet";

// Rapporter (p23): reason picker. Whether a report is anonymous is a policy
// the spec leaves open, so the sheet does not say (Phase 15). Controls review
// 2026-12-24 item 30: the reasons are one radio group, «Annet» opens an optional
// text field, and the title names what is reported when the caller knows.
export function ReportSheet({
  onClose,
  target,
}: Base & {
  /** Who or what is reported («Anna», «meldingen fra Anna»). */
  target?: string;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  return (
    <Sheet
      visible
      onClose={onClose}
      title={target ? `Rapporter ${target}` : "Rapporter"}
      description="Hva er galt?"
    >
      {(close) => (
        <>
          {/* Plain radio rows, not five bordered cards (sheets review
              2026-12-24). */}
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Hva er galt?"
          >
            {REASONS.map((r) => (
              <ListRow
                key={r}
                variant="sheet"
                title={r}
                selected={reason === r}
                onPress={() => setReason(r)}
              />
            ))}
          </View>
          {reason === OTHER ? (
            <Input
              label="Fortell oss mer (valgfritt)"
              placeholder="Hva skjedde?"
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={500}
            />
          ) : null}
          <SheetActions>
            <Button
              label="Send rapport"
              variant="ink"
              disabled={!reason}
              onPress={() => {
                close();
                showToastAfterSheet(confirmToast.reportSent);
              }}
            />
            <Button label="Avbryt" variant="secondary" onPress={close} />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}

// Blokkere (p23).
export function BlockSheet({
  name,
  personId,
  onClose,
}: Base & {
  name: string;
  /** Adds the person to Blokkerte brukere (src/lib/blocked.ts). */
  personId?: string;
}) {
  const first = name.split(" ")[0];
  return (
    <Sheet
      visible
      onClose={onClose}
      title={`Blokkere ${first}?`}
      description={`${first} legges til under Blokkerte brukere i Personvern. Der kan du oppheve blokkeringen.`}
    >
      {(close) => (
        <SheetActions>
          {/* The confirm names who it acts on, in the danger tone (review
            2026-11-18 CMP-09). */}
          <Button
            label={`Blokker ${first}`}
            variant="danger"
            onPress={() => {
              const undo = personId ? blockPerson(personId, name) : undefined;
              close();
              showToastAfterSheet(blockedToast(first ?? name, undo));
            }}
          />
          {/* The safe choice is the quiet one; only the red button is
              filled (HIG review PAGES-05). */}
          <Button label="Avbryt" variant="secondary" onPress={close} />
        </SheetActions>
      )}
    </Sheet>
  );
}

// Forlate opplevelsen (p23). Also confirms leaving a waiting list, with its
// own words on the button.
export function LeaveSheet({
  title = "Forlate opplevelsen?",
  confirmLabel = "Forlat",
  onClose,
  onConfirm,
}: Base & { title?: string; confirmLabel?: string; onConfirm: () => void }) {
  return (
    <Sheet visible onClose={onClose} title={title}>
      {(close) => (
        <SheetActions>
          <Button
            label={confirmLabel}
            variant="danger"
            onPress={() => {
              onConfirm();
              close();
            }}
          />
          <Button label="Bli værende" variant="secondary" onPress={close} />
        </SheetActions>
      )}
    </Sheet>
  );
}

// Bli med på ventelisten (p23). No queue position or "N foran deg": the spec
// defines no waitlist order (review 2026-11-18 C3).
export function WaitlistSheet({
  onClose,
  onConfirm,
}: Base & { onConfirm: () => void }) {
  return (
    <Sheet visible onClose={onClose} title="Bli med på ventelisten?">
      {(close) => (
        <SheetActions>
          <Button
            label="Sett meg på ventelisten"
            variant="ink"
            onPress={() => {
              onConfirm();
              close();
            }}
          />
          <Button label="Avbryt" variant="secondary" onPress={close} />
        </SheetActions>
      )}
    </Sheet>
  );
}

// Betal (PDF p23): STRUCTURE ONLY. Shows the ticket line, but there is no
// processing step and no success screen: no card is used and nothing is
// charged. "Reserver plass" joins locally (master spec: no invented payment
// rules).
export function PaySheet({
  title,
  when,
  priceNok,
  onClose,
  onJoined,
}: Base & {
  title: string;
  when: string;
  priceNok: number;
  onJoined: () => void;
}) {
  return (
    <Sheet visible onClose={onClose} title="Bli med">
      {(close) => (
        <>
          {/* The ticket line inside the item's card, the price as large as
              the name (sheets review 2026-12-24: a 14 pt price floated
              under the card). */}
          <Card className="gap-3" padding="compact">
            <View className="gap-1">
              <Text variant="title">{title}</Text>
              <Text variant="caption" tone="muted">
                {when}
              </Text>
            </View>
            <Divider />
            <View className="flex-row items-center justify-between">
              <Text variant="body" tone="muted">
                Billett
              </Text>
              <Text variant="title">{priceNok} kr</Text>
            </View>
          </Card>
          <SheetActions>
            <Button
              label="Reserver plass"
              variant="ink"
              onPress={() => {
                onJoined();
                close();
              }}
            />
            <Button label="Avbryt" variant="secondary" onPress={close} />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}

// Avlyse opplevelsen (host, PDF p24–p25): reason + confirm.
// BLOCKED_CONTRACT_GAP: no one is notified and no refund happens; the
// confirm flips local state.
export function CancelSheet({
  title,
  going,
  onClose,
  onConfirm,
}: Base & { title: string; going: number; onConfirm: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <Sheet
      visible
      onClose={onClose}
      title={`Avlyse ${title}?`}
      description={`${going} er påmeldt. Du kan skrive en årsak (valgfritt).`}
    >
      {(close) => (
        <>
          <Input
            label="Årsak (vises for deltakerne)"
            placeholder="F.eks. sykdom i bandet …"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={200}
          />
          <SheetActions>
            <Button
              label="Avlys"
              variant="danger"
              onPress={() => {
                onConfirm();
                close();
              }}
            />
            <Button
              label="Behold opplevelsen"
              variant="secondary"
              onPress={close}
            />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}

// "En plass åpnet seg!" (PDF p24): a waitlist offer with a response window.
export function SpotOfferSheet({ title, onClose }: Base & { title: string }) {
  return (
    <Sheet
      visible
      onClose={onClose}
      title="En plass åpnet seg!"
      description="Vil du ta plassen?"
    >
      {(close) => (
        <>
          <Card padding="compact">
            <Text variant="title">{title}</Text>
          </Card>
          <SheetActions>
            <Button
              label="Ta plassen"
              variant="ember"
              onPress={() => {
                close();
                showToastAfterSheet(confirmToast.spotTaken);
              }}
            />
            <Button
              label="Gi den videre"
              variant="secondary"
              onPress={() => {
                close();
                showToastAfterSheet(confirmToast.spotPassed);
              }}
            />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}

const PRAISE = ["Stemningen", "Verten", "Stedet", "Folkene"];

// "Hvordan var det?" (PDF p25): post-experience rating prompt.
export function RateSheet({
  title,
  onClose,
  heading = "Hvordan var det?",
  chips = PRAISE,
  chipsLabel = "Hva var bra?",
  onSent,
}: Base & {
  title: string;
  heading?: string;
  chips?: string[];
  chipsLabel?: string;
  /** Lets the caller keep the answer locally (stars and what was good). */
  onSent?: (rating: { stars: number; liked: string[] }) => void;
}) {
  const [stars, setStars] = useState(0);
  const [liked, setLiked] = useState<string[]>([]);
  return (
    <Sheet visible onClose={onClose} title={heading} description={title}>
      {(close) => (
        <>
          {/* One choice of five, the same control as Skriv anmeldelse
              (controls review 2026-12-24 item 113). */}
          <StarInput value={stars} onChange={setStars} label={heading} />
          <View className="gap-3">
            <Text variant="title" importantForAccessibility="no">
              {chipsLabel}
            </Text>
            {/* Several can be picked: checkboxes (controls review item 112). */}
            <ChipGroup
              multiple
              label={chipsLabel}
              options={chips}
              value={liked}
              onChange={(p) =>
                setLiked((s) =>
                  s.includes(p) ? s.filter((x) => x !== p) : [...s, p],
                )
              }
            />
          </View>
          <SheetActions>
            <Button
              label="Send vurdering"
              variant="ink"
              disabled={stars === 0}
              onPress={() => {
                onSent?.({ stars, liked });
                close();
                showToastAfterSheet(confirmToast.ratingSent);
              }}
            />
            <Button label="Hopp over" variant="secondary" onPress={close} />
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}
