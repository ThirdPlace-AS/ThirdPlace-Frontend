// «Du er inne» (v69): a page after the accepted code, before the map. The
// café's door open and lit (the `welcome` drawing; Under 18 has it shut), the
// receipt of what was set up (receipt.ts), and one button to the map on the
// first place kept. No back arrow: the account is made, and system back goes
// on to the map like the button. A success haptic marks the account made
// (O1: a real local completion). Up to six tokens settle onto the
// receipt's tags, one row after another (prototype v67d/v67f); with reduced
// motion the tags show at rest.
import { type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  View,
  type ScrollViewInstance,
  type HostInstance,
} from "react-native";

import {
  Button,
  Screen,
  StickyFooter,
  Text,
  TextScaleCap,
} from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { haptics } from "@/lib/haptics";
import { resetToOverMap } from "@/lib/navigation";
import { takeSignInReturn } from "@/lib/signInReturn";
import { useStepBack } from "@/lib/useStepBack";

import { SceneView } from "./art/SceneView";
import { rectOf, TokenFlight } from "./motion/TokenFlight";
import {
  doneTokens,
  SAFETY_MS,
  type TokenGroup,
  type TokenSpec,
} from "./motion/tokenPlan";
import {
  clearReceipt,
  getReceipt,
  settleOnboarding,
  type ReceiptRow,
} from "./receipt";

// The prototype's .rcard .rr: a 92 pt label column in muted text, the value
// beside it (bold text or chips, «+N» past the row's max), a note under it
// (audit F16–F17).
const LABEL_W = 92;

// The rows whose tags take a token, and the colour of where they go.
const ROW_GROUP: Record<string, TokenGroup> = {
  Lagret: "save",
  Interesser: "int",
  "Profilen din": "prof",
  Filtre: "pref",
};
const tagKey = (row: string, tag: string) => `${row}:${tag}`;
// Every rect is where it rests one frame after the page has laid out.
const MEASURE_MS = 50;

function Row({
  row,
  first,
  hidden,
  tagRef,
}: {
  row: ReceiptRow;
  first: boolean;
  /** Tags waiting for their token. */
  hidden: ReadonlySet<string>;
  tagRef: (key: string, v: HostInstance | null) => void;
}) {
  const max = row.max ?? row.tags.length;
  const shown = row.tags.slice(0, max);
  const more = row.tags.length - shown.length;
  return (
    <View
      className={`flex-row gap-3 px-4 py-3 ${first ? "" : "border-t border-line"}`}
    >
      <Text variant="label" tone="muted" style={{ width: LABEL_W }}>
        {row.label}
      </Text>
      <View className="flex-1">
        {row.text ? (
          <Text variant="label" weight="semibold">
            {row.tags.join(", ")}
          </Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {[...shown, ...(more > 0 ? [`+${more}`] : [])].map((t) => {
              const waits = hidden.has(tagKey(row.label, t));
              return (
                <View
                  // A new view when its token lands: restyled in place, a
                  // tag lost its rounded corners on Android (emulator,
                  // 2026-12-13).
                  key={waits ? `${t}:w` : t}
                  ref={(v) => tagRef(tagKey(row.label, t), v)}
                  className="rounded-full bg-surfaceMuted px-3"
                  style={{ paddingVertical: 2, opacity: waits ? 0 : 1 }}
                >
                  <Text variant="label" weight="semibold">
                    {t}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
        {row.note ? (
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {row.note}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// The door scene takes the room the rows leave, up to 320 pt (prototype
// .doneart), so the footer never cuts a row at rest (audit F18). It gives
// way down to the prototype's short-phone floor, 96 pt, not 148: with every
// interest picked on a 360 pt phone the footer cut a row (parity audit
// 2026-12-13 item 44).
const ART_FLOOR = 96;
const ART_MAX = 320;
// The scroll area's padding (pt-1, pb-6) around the art and the rest.
const PAD_Y = 4 + 24;

// Text grows to at most twice its size here (Større tekst × the phone).
const TEXT_CAP = 2;

export default function DoneScreen() {
  const receipt = useMemo(() => getReceipt(), []);
  useEffect(() => {
    settleOnboarding();
  }, []);
  useEffect(() => {
    haptics.success();
  }, []);
  const toMap = () => {
    clearReceipt();
    const back = takeSignInReturn();
    const href: Href =
      back !== "/map"
        ? back
        : receipt?.focus
          ? // The first place opens at the peek, as the prototype's first
            // map: a third of the screen, the tab bar in view (F19).
            (`/map?focus=${receipt.focus}&peek=1` as Href)
          : "/map";
    resetToOverMap(href);
  };
  useStepBack(true, toMap);

  // The tags' tokens: placed while every tag is where it rests; the tags of
  // the token rows wait hidden from the first frame, those without a token
  // show once measured, the rest as their token lands.
  const reduced = useReducedMotion();
  const candidates = useMemo(
    () =>
      (receipt?.rows ?? [])
        .filter((r) => ROW_GROUP[r.label] && !r.text)
        .map((r) => ({
          group: ROW_GROUP[r.label] as TokenGroup,
          label: r.label,
          tags: r.tags.slice(0, r.max ?? r.tags.length),
        })),
    [receipt],
  );
  // Read once, at mount: with reduced motion every tag shows at rest.
  const [plays] = useState(() => !reduced);
  // The tags of the token rows that show: none while their tokens wait.
  const [shown, setShown] = useState<ReadonlySet<string> | "all">(() =>
    plays ? new Set() : "all",
  );
  const waits = useMemo(
    () =>
      new Set(candidates.flatMap((r) => r.tags.map((t) => tagKey(r.label, t)))),
    [candidates],
  );
  const hidden = useMemo<ReadonlySet<string>>(
    () =>
      shown === "all"
        ? new Set()
        : new Set([...waits].filter((k) => !shown.has(k))),
    [shown, waits],
  );
  const [tokens, setTokens] = useState<readonly TokenSpec[]>([]);
  const tags = useRef(new Map<string, HostInstance | null>());
  const scroll = useRef<ScrollViewInstance>(null);
  // WORKAROUND, cause unknown: in dark on Android (emulator) the page under
  // the scroll area stayed about 12 % lighter after the token run until the
  // next redraw (a scroll cleared it). Not the token layer, the tags' opacity
  // or colour, the drawing, the content style or the card's clipping (each
  // ruled out on a walk, 2026-12-13). Once the run is over the scroll content
  // mounts once more, the same as before, which paints it fresh.
  const [paint, setPaint] = useState(0);
  useEffect(() => {
    if (!plays || paint || !candidates.length) return;
    const end = tokens.length
      ? Math.max(...tokens.map((t) => t.delay + t.duration))
      : shown === "all"
        ? 0
        : null;
    if (end === null) return;
    const id = setTimeout(() => setPaint(1), end + 50);
    return () => clearTimeout(id);
  }, [plays, paint, candidates.length, tokens, shown]);
  const tagRef = useCallback((key: string, v: HostInstance | null) => {
    tags.current.set(key, v);
  }, []);
  const land = useCallback((key: string) => {
    setShown((s) => {
      if (s === "all" || s.has(key)) return s;
      return new Set(s).add(key);
    });
  }, []);
  useEffect(() => {
    if (!plays || !candidates.length) return;
    let live = true;
    const safe = setTimeout(() => setShown("all"), SAFETY_MS);
    const id = setTimeout(() => {
      const all = candidates.flatMap((r) =>
        r.tags.map((t) => tagKey(r.label, t)),
      );
      void Promise.all([
        rectOf(scroll.current as unknown as HostInstance | null),
        ...all.map((k) => rectOf(tags.current.get(k) ?? null)),
      ]).then(([box, ...rects]) => {
        if (!live) return;
        clearTimeout(safe);
        const at = new Map(all.map((k, i) => [k, rects[i] ?? null]));
        const specs = box
          ? doneTokens(
              candidates.map((r) => ({
                group: r.group,
                tags: r.tags.map((t) => {
                  const key = tagKey(r.label, t);
                  return { key, label: t, rect: at.get(key) ?? null };
                }),
              })),
              box,
            )
          : [];
        const flying = new Set(specs.map((s) => s.key));
        // Tags without a token (the «+N», below the fold) show now.
        setShown(
          flying.size ? new Set(all.filter((k) => !flying.has(k))) : "all",
        );
        setTokens(specs);
      });
    }, MEASURE_MS);
    return () => {
      live = false;
      clearTimeout(id);
      clearTimeout(safe);
    };
  }, [plays, candidates]);
  const name = receipt?.firstName ?? "";
  const [viewH, setViewH] = useState(0);
  const [restH, setRestH] = useState(0);
  const artH =
    viewH && restH
      ? Math.max(ART_FLOOR, Math.min(ART_MAX, viewH - restH - PAD_Y))
      : ART_MAX;
  return (
    <TextScaleCap.Provider value={TEXT_CAP}>
      <Screen edges={["top", "bottom"]}>
        <ScrollView
          key={paint}
          ref={scroll}
          className="flex-1"
          contentContainerClassName="px-4 pb-6 pt-1"
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        >
          <View
            importantForAccessibility="no-hide-descendants"
            className="items-center"
          >
            <SceneView
              name="welcome"
              style={{ height: artH, maxWidth: "100%" }}
            />
          </View>
          <View onLayout={(e) => setRestH(e.nativeEvent.layout.height)}>
            {/* Centred, as the prototype's #doneTitle / #doneSub (F16). */}
            <View className="gap-1 pt-1">
              <Text
                variant="display"
                accessibilityRole="header"
                className="text-center"
              >
                {name ? `Du er inne, ${name}` : "Du er inne"}
              </Text>
              <Text variant="body" tone="muted" className="text-center">
                Dette har du satt opp.
              </Text>
            </View>
            {receipt?.rows.length ? (
              <View className="mt-6 overflow-hidden rounded-md border border-line bg-surface">
                {receipt.rows.map((r, i) => (
                  <Row
                    key={r.label}
                    row={r}
                    first={i === 0}
                    hidden={hidden}
                    tagRef={tagRef}
                  />
                ))}
              </View>
            ) : null}
          </View>
        </ScrollView>
        {tokens.length ? <TokenFlight tokens={tokens} onLand={land} /> : null}
        <StickyFooter safeBottom surface border={false}>
          <Button
            label={receipt?.hasArea ? "Utforsk byen din" : "Utforsk kartet"}
            onPress={toMap}
          />
        </StickyFooter>
      </Screen>
    </TextScaleCap.Provider>
  );
}
