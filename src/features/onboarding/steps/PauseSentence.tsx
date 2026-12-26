// The pause's sentence (round 46/48/50) with its tokens (prototype v67d/v67f):
// coming forward, the words it says back wait as blank slots and fill as a
// token settles onto each from just above, 40 ms apart, at most 12, once a
// run. Back to the pause, or with reduced motion, it shows at rest.
//
// The words are laid out as a centred row of measurable views (nested Text
// gives no word rects): each word its own view, punctuation kept on the word
// before it, a space's width between words. One accessible text reads the
// whole sentence; the token layer is hidden from screen readers.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, type HostInstance } from "react-native";

import { Text } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTextScale } from "@/lib/a11yPrefs";
import { useThemeColors } from "@/theme";

import { PAN_MS } from "../flow";
import { payoffRun } from "../motion/payoff";
import { rectOf, TokenFlight } from "../motion/TokenFlight";
import {
  pauseTokens,
  SAFETY_MS,
  type Rect,
  type TokenGroup,
  type TokenSpec,
} from "../motion/tokenPlan";

/** A piece of the sentence; a bold one names where its answer goes. */
export type Bit = { t: string; b?: boolean; g?: TokenGroup };

/** The sentence as words: a bold bit is one word, plain text splits at its
 *  spaces, and text with no space before it (".", ", ") stays on the word
 *  before. */
export function sentenceWords(bits: readonly Bit[]): Bit[][] {
  const words: Bit[][] = [];
  // Whether a space came since the last word ended.
  let gap = true;
  for (const bit of bits) {
    if (bit.b) {
      words.push([bit]);
      gap = false;
      continue;
    }
    for (const p of bit.t.split(/(\s+)/)) {
      if (!p) continue;
      if (/^\s+$/.test(p)) {
        gap = true;
        continue;
      }
      const last = words[words.length - 1];
      if (!gap && last) last.push({ t: p });
      else words.push([{ t: p }]);
      gap = false;
    }
  }
  return words;
}

// A space between words: Inter's at body size (about 0.28 em of 16 pt).
const SPACE = 4.5;

// The longest step change (a walk), then a frame: the words are where they rest.
const SETTLE_MS = Math.max(...Object.values(PAN_MS)) + 40;

export function PauseSentence({
  bits,
  view,
}: {
  bits: readonly Bit[];
  /** The scroll area: a word out of it shows without a token. */
  view: () => Promise<Rect | null>;
}) {
  const c = useThemeColors();
  const reduced = useReducedMotion();
  const scale = useTextScale();
  const words = useMemo(() => sentenceWords(bits), [bits]);
  const keyed = useMemo(
    () =>
      words.flatMap((w, i) =>
        w[0]?.b && w[0].g
          ? [{ key: `w${i}`, label: w[0].t, group: w[0].g }]
          : [],
      ),
    [words],
  );
  // Read once, at mount: forward, first time this run, motion allowed.
  const [plays] = useState(
    () => !reduced && !payoffRun.back && !payoffRun.pauseDone,
  );
  // The bold words showing: none while the tokens wait, all at rest.
  const [shown, setShown] = useState<ReadonlySet<string> | "all">(() =>
    plays ? new Set() : "all",
  );
  const isKeyed = useMemo(() => new Set(keyed.map((k) => k.key)), [keyed]);
  const [tokens, setTokens] = useState<readonly TokenSpec[]>([]);
  const refs = useRef(new Map<string, HostInstance | null>());

  const show = useCallback((key: string) => {
    setShown((s) => {
      if (s === "all" || s.has(key)) return s;
      return new Set(s).add(key);
    });
  }, []);

  useEffect(() => {
    if (!plays || !keyed.length) return;
    payoffRun.pauseDone = true;
    let live = true;
    // Nothing waits on the eye.
    const safe = setTimeout(() => setShown("all"), SAFETY_MS);
    const id = setTimeout(() => {
      void Promise.all([
        view(),
        ...keyed.map((k) => rectOf(refs.current.get(k.key) ?? null)),
      ]).then(([box, ...rects]) => {
        if (!live) return;
        clearTimeout(safe);
        const specs = box
          ? pauseTokens(
              keyed.map((k, i) => ({ ...k, rect: rects[i] ?? null })),
              box,
            )
          : [];
        const flying = new Set(specs.map((s) => s.key));
        // Words without a token (out of view) show now.
        setShown(
          flying.size
            ? new Set(keyed.map((k) => k.key).filter((k) => !flying.has(k)))
            : "all",
        );
        setTokens(specs);
      });
    }, SETTLE_MS);
    return () => {
      live = false;
      clearTimeout(id);
      clearTimeout(safe);
    };
  }, [plays, keyed, view]);

  const spoken = bits.map((b) => b.t).join("");
  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={spoken}
        className="flex-row flex-wrap justify-center"
        style={{ columnGap: Math.round(SPACE * scale) }}
      >
        {words.map((w, i) => {
          const key = `w${i}`;
          const blank = shown !== "all" && isKeyed.has(key) && !shown.has(key);
          return (
            <View key={key} className="flex-row">
              {w.map((s, j) =>
                s.b ? (
                  <View
                    key={j}
                    ref={(r) => {
                      refs.current.set(key, r);
                    }}
                    className="rounded-xs"
                    style={blank ? { backgroundColor: c.surfaceMuted } : null}
                  >
                    <Text
                      variant="body"
                      weight="semibold"
                      tone="ink"
                      style={blank ? { opacity: 0 } : null}
                    >
                      {s.t}
                    </Text>
                  </View>
                ) : (
                  <Text key={j} variant="body" tone="muted">
                    {s.t}
                  </Text>
                ),
              )}
            </View>
          );
        })}
      </View>
      {tokens.length ? <TokenFlight tokens={tokens} onLand={show} /> : null}
    </>
  );
}
