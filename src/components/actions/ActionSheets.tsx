import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import {
  ICON_TARGET,
  Icon,
  Text,
  Pressable as UIPressable,
  Button,
  Chip,
  Input,
  Sheet,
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
import { isMember, useJoinedChats } from "@/lib/joinedChats";
import { chats } from "@/fixtures";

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
// share sheet.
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
      >
        {(close) => (
          <ShareToChat
            onPick={(chatId) => {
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
          <View className="gap-1 rounded-md border border-line bg-surface p-3">
            <Text variant="label" weight="semibold">
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              thirdplace.app/{slug}
            </Text>
          </View>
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
                  setTimeout(() => void Share.share({ message: link }), 240);
                }}
                contentClassName="items-center gap-1"
              >
                <View className="h-12 w-12 items-center justify-center rounded-full bg-surfaceMuted">
                  <Icon name={a.icon} size="md" tone="ink" />
                </View>
                <Text variant="caption">{a.label}</Text>
              </UIPressable>
            ))}
          </View>
        </View>
      )}
    </Sheet>
  );
}

// Your chats, the one you wrote in last first (as the Chat tab lists them).
function ShareToChat({ onPick }: { onPick: (chatId: string) => void }) {
  const joined = useJoinedChats();
  const threads = useThreads();
  const mine = byLastSent(
    chats
      .filter((c) => c.status === "active" && isMember(c, joined))
      .map((c) => withLastSent(c, threads)),
    threads,
  );
  if (mine.length === 0)
    return (
      <Text variant="body" tone="muted">
        Du har ingen chatter ennå.
      </Text>
    );
  return (
    <View className="gap-1">
      {mine.map((c) => (
        <UIPressable
          key={c.id}
          accessibilityRole="button"
          accessibilityLabel={`Send til ${c.name}`}
          onPress={() => onPick(c.id)}
          contentClassName="min-h-12 flex-row items-center gap-3 py-2"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
            <Text variant="caption" weight="semibold">
              {c.initials}
            </Text>
          </View>
          <Text variant="body" className="flex-1" numberOfLines={2}>
            {c.name}
          </Text>
        </UIPressable>
      ))}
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
  return (
    <Sheet visible onClose={onClose} title={title}>
      {(close) => (
        <View className="gap-1">
          {subtitle ? (
            <Text variant="caption" tone="muted" className="pb-2">
              {subtitle}
            </Text>
          ) : null}
          {destructiveLast(actions).map((a) => (
            <UIPressable
              key={a.label}
              accessibilityRole="button"
              onPress={() => {
                close();
                if (a.afterClose) setTimeout(a.onPress, 240);
                else a.onPress();
              }}
              contentClassName="flex-row items-center gap-3 rounded-sm py-3"
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-surfaceMuted">
                <Icon
                  name={a.icon}
                  size="md"
                  tone={a.destructive ? "danger" : "ink"}
                />
              </View>
              <Text
                variant="body"
                tone={a.destructive ? "danger" : undefined}
                className="flex-1"
              >
                {a.label}
              </Text>
            </UIPressable>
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
];

// Rapporter (p23): reason picker. Whether a report is anonymous is a policy
// the spec leaves open, so the sheet does not say (Phase 15).
export function ReportSheet({ onClose }: Base) {
  const [reason, setReason] = useState<string | null>(null);
  return (
    <Sheet visible onClose={onClose} title="Rapporter">
      {(close) => (
        <View className="gap-3">
          <Text variant="caption" tone="muted">
            Hva er galt?
          </Text>
          {REASONS.map((r) => (
            <UIPressable
              key={r}
              accessibilityRole="radio"
              accessibilityState={{ checked: reason === r }}
              onPress={() => setReason(r)}
              contentClassName="flex-row items-center justify-between rounded-md border border-line bg-surface px-4 py-4"
              pressedScale={0.99}
            >
              <Text variant="label">{r}</Text>
              <View
                className={`h-5 w-5 rounded-full border-2 ${
                  reason === r ? "border-ink bg-ink" : "border-line"
                }`}
              />
            </UIPressable>
          ))}

          <Button
            label="Send rapport"
            variant="ink"
            disabled={!reason}
            onPress={() => {
              close();
              showToastAfterSheet(confirmToast.reportSent);
            }}
          />
        </View>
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
    <Sheet visible onClose={onClose} title={`Blokkere ${first}?`}>
      {(close) => (
        <View className="gap-3">
          <Text variant="caption" tone="muted">
            {first} kan ikke lenger se profilen din, sende meldinger eller finne
            deg i søk. Dere fjernes fra felles chatter.
          </Text>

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
        </View>
      )}
    </Sheet>
  );
}

// Forlate opplevelsen (p23).
export function LeaveSheet({
  title = "Forlate opplevelsen?",
  onClose,
  onConfirm,
}: Base & { title?: string; onConfirm: () => void }) {
  return (
    <Sheet visible onClose={onClose} title={title}>
      {(close) => (
        <View className="gap-3">
          <Button
            label="Forlat"
            variant="danger"
            onPress={() => {
              onConfirm();
              close();
            }}
          />
          <Button label="Bli værende" variant="secondary" onPress={close} />
        </View>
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
        <View className="gap-3">
          <Button
            label="Sett meg på ventelisten"
            variant="ink"
            onPress={() => {
              onConfirm();
              close();
            }}
          />
          <Button label="Avbryt" variant="secondary" onPress={close} />
        </View>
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
        <View className="gap-3">
          <View className="gap-1 rounded-md border border-line bg-surface p-3">
            <Text variant="label" weight="semibold">
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              {when}
            </Text>
          </View>
          <View className="flex-row justify-between px-1">
            <Text variant="caption" tone="muted">
              Billett
            </Text>
            <Text variant="label" weight="semibold">
              {priceNok} kr
            </Text>
          </View>

          <Button
            label="Reserver plass"
            variant="ink"
            onPress={() => {
              onJoined();
              close();
            }}
          />
          <Button label="Avbryt" variant="secondary" onPress={close} />
        </View>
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
    <Sheet visible onClose={onClose} title={`Avlyse ${title}?`}>
      {(close) => (
        <View className="gap-3">
          <Text variant="caption" tone="muted">
            {going} er påmeldt. Du kan skrive en årsak (valgfritt).
          </Text>
          <Input
            label="Årsak (vises for deltakerne)"
            placeholder="F.eks. sykdom i bandet …"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={200}
          />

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
        </View>
      )}
    </Sheet>
  );
}

// "En plass åpnet seg!" (PDF p24): a waitlist offer with a response window.
export function SpotOfferSheet({ title, onClose }: Base & { title: string }) {
  return (
    <Sheet visible onClose={onClose} title="En plass åpnet seg!">
      {(close) => (
        <View className="gap-3">
          <View className="gap-1 rounded-md border border-line bg-surface p-3">
            <Text variant="label" weight="semibold">
              {title}
            </Text>
          </View>
          <Text variant="caption" tone="muted">
            Vil du ta plassen?
          </Text>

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
        </View>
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
    <Sheet visible onClose={onClose} title={heading}>
      {(close) => (
        <View className="gap-3">
          <Text variant="caption" tone="muted">
            {title}
          </Text>
          {/* One choice of five: a radio group, each star 44 × 44 (HIG
              review PAGES-06, 0836; WriteReviewScreen does the same). */}
          <View className="flex-row" accessibilityRole="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityState={{ checked: n === stars }}
                accessibilityLabel={`${n} av 5 stjerner`}
                onPress={() => setStars(n)}
                style={ICON_TARGET}
              >
                <Icon
                  name={n <= stars ? "star" : "star-outline"}
                  size="xl"
                  tone={n <= stars ? "ember" : "muted"}
                />
              </Pressable>
            ))}
          </View>
          <Text variant="label" weight="semibold">
            {chipsLabel}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {chips.map((p) => (
              <Chip
                key={p}
                label={p}
                selected={liked.includes(p)}
                onPress={() =>
                  setLiked((s) =>
                    s.includes(p) ? s.filter((x) => x !== p) : [...s, p],
                  )
                }
              />
            ))}
          </View>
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
        </View>
      )}
    </Sheet>
  );
}
